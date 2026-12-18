import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  resolveUserPlanTier,
  verifySupabaseBearerUser,
} from './planLimits.ts';
import {
  getSupabaseAdminClient,
  getSupabaseServerConfig,
} from './supabaseServer.ts';

export const SYNC_SECRET_PREFIX = 'sl_sync_';
export const SYNC_PULL_ENDPOINT_PATH = '/api/v1/sync/pull';

const FORBIDDEN_PRODUCT_QUERY_PARAMS = new Set([
  'q',
  'search',
  'buscar',
  'producto',
  'product',
  'item',
  'imagen',
  'image',
  'categoria',
  'category',
  'subcategoria',
  'subcategory',
]);

export function generateSyncSecretKey(): string {
  return `${SYNC_SECRET_PREFIX}${crypto.randomBytes(24).toString('hex')}`;
}

export function hashSyncSecretKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey.trim(), 'utf8').digest('hex');
}

export function buildSyncSecretPrefix(rawKey: string): string {
  const clean = rawKey.trim();
  if (clean.length <= 16) return clean;
  return `${clean.slice(0, 14)}…${clean.slice(-4)}`;
}

function getBearerToken(headers: IncomingHttpHeaders): string {
  const rawAuth = headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return '';
  }
  return authHeader.slice(7).trim();
}

function getSyncKeyFromRequest(
  headers: IncomingHttpHeaders,
): string {
  const bearer = getBearerToken(headers);
  if (bearer.startsWith(SYNC_SECRET_PREFIX)) {
    return bearer;
  }

  const rawHeader = headers['x-sync-key'];
  const syncHeader = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '')
    .toString()
    .trim();
  if (syncHeader) {
    return syncHeader;
  }

  return '';
}

function createUserSupabaseClient(bearerToken: string): SupabaseClient | null {
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${bearerToken}`,
      },
    },
  });
}

function isMissingMigrationError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = (error.code || '').toUpperCase();
  const msg = (error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    code === '42P01' ||
    code === '42883' ||
    msg.includes('claves_sincronizacion') && (msg.includes('does not exist') || msg.includes('schema cache')) ||
    msg.includes('pull_sync_catalog_by_key_hash') && (msg.includes('does not exist') || msg.includes('schema cache'))
  );
}

export interface AccountSyncSecretData {
  ok: true;
  secretKey: string;
  keyPrefix: string;
  isActive: boolean;
  requestsCount: number;
  lastUsedAt: string | null;
  lastScope: string | null;
  rotatedAt: string;
  pullEndpointPath: string;
  createdNow?: boolean;
}

export type AccountSyncSecretResult =
  | AccountSyncSecretData
  | {
      ok: false;
      status: number;
      error: string;
      migrationRequired?: boolean;
    };

function mapRowToResponse(
  row: Record<string, unknown>,
  createdNow = false,
): AccountSyncSecretData {
  const secretKey = typeof row.secret_key === 'string' ? row.secret_key : '';
  return {
    ok: true,
    secretKey,
    keyPrefix:
      typeof row.key_prefix === 'string' && row.key_prefix.trim()
        ? row.key_prefix.trim()
        : buildSyncSecretPrefix(secretKey),
    isActive: row.is_active !== false,
    requestsCount:
      typeof row.requests_count === 'number' && Number.isFinite(row.requests_count)
        ? Math.max(0, Math.trunc(row.requests_count))
        : 0,
    lastUsedAt:
      typeof row.last_used_at === 'string' && row.last_used_at.trim()
        ? row.last_used_at.trim()
        : null,
    lastScope:
      typeof row.last_scope === 'string' && row.last_scope.trim()
        ? row.last_scope.trim()
        : null,
    rotatedAt:
      typeof row.rotated_at === 'string' && row.rotated_at.trim()
        ? row.rotated_at.trim()
        : new Date().toISOString(),
    pullEndpointPath: SYNC_PULL_ENDPOINT_PATH,
    ...(createdNow ? { createdNow: true } : {}),
  };
}

export async function getOrCreateAccountSyncSecret(
  headers: IncomingHttpHeaders,
): Promise<AccountSyncSecretResult> {
  const authUser = await verifySupabaseBearerUser(headers);
  const bearerToken = getBearerToken(headers);

  if (!authUser || !bearerToken) {
    return {
      ok: false,
      status: 401,
      error: 'Inicia sesión con Google para consultar tu clave secreta.',
    };
  }

  if (resolveUserPlanTier(authUser.email, authUser.appMetadata) === 'free') {
    return {
      ok: false,
      status: 403,
      error: 'La clave secreta es una función premium disponible desde el plan Plus.',
    };
  }

  const userClient = createUserSupabaseClient(bearerToken);
  if (!userClient) {
    return {
      ok: false,
      status: 503,
      error: 'El servicio de base de datos no está disponible en este momento.',
    };
  }

  const { data: existing, error: selectErr } = await userClient
    .from('claves_sincronizacion')
    .select(
      'secret_key, key_prefix, is_active, requests_count, last_used_at, last_scope, rotated_at',
    )
    .eq('user_id', authUser.userId)
    .maybeSingle();

  if (selectErr) {
    if (isMissingMigrationError(selectErr)) {
      return {
        ok: false,
        status: 503,
        migrationRequired: true,
        error:
          'Falta ejecutar el script supabase/claves_sincronizacion.sql en Supabase para activar la clave secreta.',
      };
    }
    return {
      ok: false,
      status: 500,
      error: 'No pudimos consultar tu clave secreta en este momento.',
    };
  }

  if (existing && typeof existing.secret_key === 'string' && existing.secret_key.trim()) {
    return mapRowToResponse(existing as Record<string, unknown>, false);
  }

  const freshKey = generateSyncSecretKey();
  const keyHash = hashSyncSecretKey(freshKey);
  const keyPrefix = buildSyncSecretPrefix(freshKey);
  const nowIso = new Date().toISOString();

  const { data: inserted, error: insertErr } = await userClient
    .from('claves_sincronizacion')
    .upsert(
      {
        user_id: authUser.userId,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        secret_key: freshKey,
        is_active: true,
        rotated_at: nowIso,
      },
      { onConflict: 'user_id' },
    )
    .select(
      'secret_key, key_prefix, is_active, requests_count, last_used_at, last_scope, rotated_at',
    )
    .single();

  if (insertErr || !inserted) {
    if (isMissingMigrationError(insertErr)) {
      return {
        ok: false,
        status: 503,
        migrationRequired: true,
        error:
          'Falta ejecutar el script supabase/claves_sincronizacion.sql en Supabase para activar la clave secreta.',
      };
    }
    return {
      ok: false,
      status: 500,
      error: 'No pudimos generar tu clave secreta. Intenta de nuevo.',
    };
  }

  return mapRowToResponse(inserted as Record<string, unknown>, true);
}

export async function rotateAccountSyncSecret(
  headers: IncomingHttpHeaders,
): Promise<AccountSyncSecretResult> {
  const authUser = await verifySupabaseBearerUser(headers);
  const bearerToken = getBearerToken(headers);

  if (!authUser || !bearerToken) {
    return {
      ok: false,
      status: 401,
      error: 'Inicia sesión con Google para rotar tu clave secreta.',
    };
  }

  if (resolveUserPlanTier(authUser.email, authUser.appMetadata) === 'free') {
    return {
      ok: false,
      status: 403,
      error: 'La clave secreta es una función premium disponible desde el plan Plus.',
    };
  }

  const userClient = createUserSupabaseClient(bearerToken);
  if (!userClient) {
    return {
      ok: false,
      status: 503,
      error: 'El servicio de base de datos no está disponible en este momento.',
    };
  }

  const freshKey = generateSyncSecretKey();
  const keyHash = hashSyncSecretKey(freshKey);
  const keyPrefix = buildSyncSecretPrefix(freshKey);
  const nowIso = new Date().toISOString();

  const { data: updated, error: upsertErr } = await userClient
    .from('claves_sincronizacion')
    .upsert(
      {
        user_id: authUser.userId,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        secret_key: freshKey,
        is_active: true,
        recent_pull_timestamps: [],
        last_identical_sig: null,
        last_identical_at: null,
        rotated_at: nowIso,
      },
      { onConflict: 'user_id' },
    )
    .select(
      'secret_key, key_prefix, is_active, requests_count, last_used_at, last_scope, rotated_at',
    )
    .single();

  if (upsertErr || !updated) {
    if (isMissingMigrationError(upsertErr)) {
      return {
        ok: false,
        status: 503,
        migrationRequired: true,
        error:
          'Falta ejecutar el script supabase/claves_sincronizacion.sql en Supabase para rotar la clave secreta.',
      };
    }
    return {
      ok: false,
      status: 500,
      error: 'No pudimos rotar tu clave secreta. Intenta de nuevo.',
    };
  }

  return mapRowToResponse(updated as Record<string, unknown>, true);
}

export interface SyncPullSuccess {
  ok: true;
  status: 200;
  meta: {
    requests_deducted: number;
    used_month: number;
    limit_month: number;
  };
  payload: Record<string, unknown>;
}

export type SyncPullResult =
  | SyncPullSuccess
  | {
      ok: false;
      status: number;
      retryAfterSeconds?: number;
      error: string;
    };

export async function executeSyncPullRequest(input: {
  headers: IncomingHttpHeaders;
  url?: string;
  body?: Record<string, unknown> | null;
}): Promise<SyncPullResult> {
  const rawKey = getSyncKeyFromRequest(input.headers);
  if (!rawKey || !rawKey.startsWith(SYNC_SECRET_PREFIX) || rawKey.length < 24) {
    return {
      ok: false,
      status: 401,
      error:
        'Falta o es inválida la clave secreta de sincronización (usa Authorization: Bearer sl_sync_... o x-sync-key).',
    };
  }

  const parsedUrl = new URL(input.url || SYNC_PULL_ENDPOINT_PATH, 'http://localhost');
  for (const key of parsedUrl.searchParams.keys()) {
    if (FORBIDDEN_PRODUCT_QUERY_PARAMS.has(key.toLowerCase())) {
      return {
        ok: false,
        status: 400,
        error:
          'La clave secreta de sincronización solo permite descargar servicios completos o todos (?scope=all o ?slug=tu-servicio), no consultas por producto.',
      };
    }
  }

  if (input.body && typeof input.body === 'object') {
    for (const key of Object.keys(input.body)) {
      if (FORBIDDEN_PRODUCT_QUERY_PARAMS.has(key.toLowerCase())) {
        return {
          ok: false,
          status: 400,
          error:
            'La clave secreta de sincronización solo permite descargar servicios completos o todos, no consultas por producto.',
        };
      }
    }
  }

  const rawBodyScope =
    input.body && typeof input.body.scope === 'string' ? input.body.scope : '';
  const rawBodySlug =
    input.body && typeof input.body.slug === 'string'
      ? input.body.slug
      : input.body && typeof input.body.serviceId === 'string'
        ? input.body.serviceId
        : '';

  const requestedRef = (
    parsedUrl.searchParams.get('slug') ||
    parsedUrl.searchParams.get('service') ||
    parsedUrl.searchParams.get('serviceId') ||
    rawBodySlug ||
    ''
  )
    .trim()
    .slice(0, 160);

  const requestedScope = (
    parsedUrl.searchParams.get('scope') ||
    rawBodyScope ||
    (requestedRef ? 'single' : 'all')
  )
    .trim()
    .toLowerCase();

  if (requestedScope !== 'all' && requestedScope !== 'single' && !requestedRef) {
    return {
      ok: false,
      status: 400,
      error: 'Alcance inválido. Usa ?scope=all o ?slug=tu-servicio.',
    };
  }

  if (requestedScope === 'single' && !requestedRef) {
    return {
      ok: false,
      status: 400,
      error: 'Indica el slug o ID del servicio que deseas recuperar (?slug=tu-servicio).',
    };
  }

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    return {
      ok: false,
      status: 503,
      error:
        'El servidor no tiene configurada SUPABASE_SERVICE_ROLE_KEY para procesar recuperaciones remotas.',
    };
  }

  const keyHash = hashSyncSecretKey(rawKey);
  const { data, error } = await adminClient.rpc('pull_sync_catalog_by_key_hash', {
    p_key_hash: keyHash,
    p_scope: requestedRef ? 'single' : 'all',
    p_service_ref: requestedRef || null,
  });

  if (error) {
    if (isMissingMigrationError(error)) {
      return {
        ok: false,
        status: 503,
        error:
          'La función de sincronización aún no está activada en la base de datos (ejecuta supabase/claves_sincronizacion.sql).',
      };
    }
    return {
      ok: false,
      status: 500,
      error: 'Error interno al recuperar los servicios sincronizados.',
    };
  }

  const record = (data && typeof data === 'object' ? data : null) as Record<
    string,
    unknown
  > | null;
  if (!record) {
    return {
      ok: false,
      status: 500,
      error: 'Respuesta inesperada al recuperar el catálogo.',
    };
  }

  if (record.ok !== true) {
    const status =
      typeof record.status === 'number' && Number.isFinite(record.status)
        ? Math.trunc(record.status)
        : 401;
    const retryAfterSeconds =
      typeof record.retry_after_seconds === 'number' &&
      Number.isFinite(record.retry_after_seconds)
        ? Math.max(1, Math.trunc(record.retry_after_seconds))
        : undefined;
    return {
      ok: false,
      status,
      ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
      error:
        typeof record.error === 'string' && record.error.trim()
          ? record.error.trim()
          : 'No se pudo autorizar la recuperación del catálogo.',
    };
  }

  const payload =
    record.payload && typeof record.payload === 'object'
      ? (record.payload as Record<string, unknown>)
      : {};

  return {
    ok: true,
    status: 200,
    meta: {
      requests_deducted:
        typeof record.requests_deducted === 'number'
          ? Math.max(0, Math.trunc(record.requests_deducted))
          : 0,
      used_month:
        typeof record.used_month === 'number'
          ? Math.max(0, Math.trunc(record.used_month))
          : 0,
      limit_month:
        typeof record.limit_month === 'number'
          ? Math.max(0, Math.trunc(record.limit_month))
          : 0,
    },
    payload,
  };
}
