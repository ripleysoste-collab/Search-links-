import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  getSupabaseAdminClient,
  getSupabaseServerConfig,
} from './supabaseServer.ts';
import { PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE } from './errorSanitizer.ts';

export const CLOUD_API_KEY_PREFIX = 'sl_cloud_';

interface CloudApiKeyEntry {
  userId: string;
  email: string;
  apiKey: string;
  keyHash: string;
  keyPrefix: string;
  rotatedAt: string;
}

export interface CloudApiKeySummary {
  apiKey: string;
  keyPrefix: string;
  rotatedAt: string;
}

export interface CloudApiImageRecord {
  id: string;
  r2Key: string;
  publicUrl: string;
  width: number;
  height: number;
  bytesBefore: number;
  bytesAfter: number;
  savingsPercent: number;
  createdAt: string;
}

export interface CloudApiUsageRecord {
  planTier: string;
  displayName: string;
  cloudApiEnabled: boolean;
  storageUsedBytes: number;
  storageLimitBytes: number;
  maxFileBytes: number;
  compressionsMonth: number;
  compressionsTotal: number;
  monthlyCompressionsLimit: number;
  perMinuteLimit: number;
  imagesCount: number;
  audioEnabled?: boolean;
  audioSecondsUsed?: number;
  audioSecondsTotal?: number;
  monthlyAudioSecondsLimit?: number;
  maxAudioBytes?: number;
  maxAudioSecondsPerFile?: number;
  audioPerMinuteLimit?: number;
  audioRequestsTotal?: number;
}

export function isValidCloudApiUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || '').trim(),
  );
}

export interface CloudApiPlanLimitsSpec {
  planTier: string;
  displayName: string;
  cloudApiEnabled: boolean;
  storageLimitBytes: number;
  maxFileBytes: number;
  monthlyCompressionsLimit: number;
  perMinuteLimit: number;
}

export interface CloudApiAuthDecision {
  ok: true;
  userId: string;
  planTier?: string;
  storageUsedBytes?: number;
  storageLimitBytes?: number;
  maxFileBytes?: number;
  compressionsMonth?: number;
  monthlyCompressionsLimit?: number;
  replaceTargetId?: string | null;
  replaceOldR2Key?: string | null;
}

export interface CloudApiAuthDenied {
  ok: false;
  status: number;
  code?: string;
  retryAfterSeconds?: number;
  error: string;
}

// Fallback mirror for local dev/unit tests when Supabase is not attached in env.
const keysByUserId = new Map<string, CloudApiKeyEntry>();

function createUserSupabaseClient(bearerToken: string): SupabaseClient | null {
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key || !bearerToken) return null;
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

export function extractBearerToken(headers: IncomingHttpHeaders): string {
  const rawAuth = headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return '';
  }
  return authHeader.slice(7).trim();
}

export function generateCloudApiKey(): string {
  return `${CLOUD_API_KEY_PREFIX}${crypto.randomBytes(24).toString('hex')}`;
}

export function hashCloudApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey.trim(), 'utf8').digest('hex');
}

export function buildCloudApiKeyPrefix(rawKey: string): string {
  const clean = rawKey.trim();
  if (clean.length <= 18) return clean;
  return `${clean.slice(0, 15)}…${clean.slice(-4)}`;
}

function setMemoryEntry(
  userId: string,
  email: string,
  apiKey: string,
  keyPrefix: string,
  rotatedAt: string,
): CloudApiKeySummary {
  const entry: CloudApiKeyEntry = {
    userId,
    email,
    apiKey,
    keyHash: hashCloudApiKey(apiKey),
    keyPrefix,
    rotatedAt,
  };
  keysByUserId.set(userId, entry);
  return {
    apiKey: entry.apiKey,
    keyPrefix: entry.keyPrefix,
    rotatedAt: entry.rotatedAt,
  };
}

export function getOrCreateCloudApiKey(
  userId: string,
  email: string,
  now: Date = new Date(),
): CloudApiKeySummary {
  const existing = keysByUserId.get(userId);
  if (existing) {
    if (email && existing.email !== email) {
      existing.email = email;
    }
    return {
      apiKey: existing.apiKey,
      keyPrefix: existing.keyPrefix,
      rotatedAt: existing.rotatedAt,
    };
  }
  return rotateCloudApiKey(userId, email, now);
}

export function rotateCloudApiKey(
  userId: string,
  email: string,
  now: Date = new Date(),
): CloudApiKeySummary {
  const apiKey = generateCloudApiKey();
  return setMemoryEntry(
    userId,
    email,
    apiKey,
    buildCloudApiKeyPrefix(apiKey),
    now.toISOString(),
  );
}

export async function getOrCreatePersistentCloudApiKey(input: {
  userId: string;
  email: string;
  bearerToken: string;
}): Promise<
  | { ok: true; summary: CloudApiKeySummary }
  | { ok: false; status: number; error: string }
> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return {
      ok: true,
      summary: getOrCreateCloudApiKey(input.userId, input.email),
    };
  }

  const { data: existing, error: selectErr } = await userClient
    .from('cloud_api_claves')
    .select('api_key, key_prefix, rotated_at')
    .eq('user_id', input.userId)
    .maybeSingle();

  if (selectErr) {
    console.error('[CloudAPI] getOrCreate select failed:', selectErr.message);
    return {
      ok: false,
      status: 500,
      error: PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  if (existing && typeof existing.api_key === 'string' && existing.api_key.trim()) {
    const apiKey = existing.api_key.trim();
    const keyPrefix =
      typeof existing.key_prefix === 'string' && existing.key_prefix.trim()
        ? existing.key_prefix.trim()
        : buildCloudApiKeyPrefix(apiKey);
    const rotatedAt =
      typeof existing.rotated_at === 'string' && existing.rotated_at.trim()
        ? existing.rotated_at.trim()
        : new Date().toISOString();
    return {
      ok: true,
      summary: setMemoryEntry(input.userId, input.email, apiKey, keyPrefix, rotatedAt),
    };
  }

  const freshKey = generateCloudApiKey();
  const keyHash = hashCloudApiKey(freshKey);
  const keyPrefix = buildCloudApiKeyPrefix(freshKey);
  const nowIso = new Date().toISOString();

  const { data: inserted, error: insertErr } = await userClient
    .from('cloud_api_claves')
    .upsert(
      {
        user_id: input.userId,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        api_key: freshKey,
        is_active: true,
        rotated_at: nowIso,
      },
      { onConflict: 'user_id' },
    )
    .select('api_key, key_prefix, rotated_at')
    .single();

  if (insertErr || !inserted) {
    const isPlanDenied = Boolean(
      insertErr?.message?.toLowerCase().includes('plan de pago'),
    );
    if (!isPlanDenied) {
      console.error('[CloudAPI] getOrCreate insert failed:', insertErr?.message);
    }
    return {
      ok: false,
      status: isPlanDenied ? 403 : 500,
      error: isPlanDenied
        ? 'Tu plan actual no tiene acceso a esta función.'
        : PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  return {
    ok: true,
    summary: setMemoryEntry(
      input.userId,
      input.email,
      String(inserted.api_key || freshKey),
      String(inserted.key_prefix || keyPrefix),
      String(inserted.rotated_at || nowIso),
    ),
  };
}

export async function rotatePersistentCloudApiKey(input: {
  userId: string;
  email: string;
  bearerToken: string;
}): Promise<
  | { ok: true; summary: CloudApiKeySummary }
  | { ok: false; status: number; error: string }
> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return {
      ok: true,
      summary: rotateCloudApiKey(input.userId, input.email),
    };
  }

  const freshKey = generateCloudApiKey();
  const keyHash = hashCloudApiKey(freshKey);
  const keyPrefix = buildCloudApiKeyPrefix(freshKey);
  const nowIso = new Date().toISOString();

  const { data: updated, error: upsertErr } = await userClient
    .from('cloud_api_claves')
    .upsert(
      {
        user_id: input.userId,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        api_key: freshKey,
        is_active: true,
        recent_request_timestamps: [],
        rotated_at: nowIso,
      },
      { onConflict: 'user_id' },
    )
    .select('api_key, key_prefix, rotated_at')
    .single();

  if (upsertErr || !updated) {
    const isPlanDenied = Boolean(
      upsertErr?.message?.toLowerCase().includes('plan de pago'),
    );
    if (!isPlanDenied) {
      console.error('[CloudAPI] rotate upsert failed:', upsertErr?.message);
    }
    return {
      ok: false,
      status: isPlanDenied ? 403 : 500,
      error: isPlanDenied
        ? 'Tu plan actual no tiene acceso a esta función.'
        : PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  return {
    ok: true,
    summary: setMemoryEntry(
      input.userId,
      input.email,
      String(updated.api_key || freshKey),
      String(updated.key_prefix || keyPrefix),
      String(updated.rotated_at || nowIso),
    ),
  };
}

export function extractCloudApiKeyFromHeaders(
  headers: IncomingHttpHeaders,
): string {
  const rawHeader = headers['x-cloud-api-key'];
  const cloudHeader = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '')
    .toString()
    .trim();
  if (cloudHeader.startsWith(CLOUD_API_KEY_PREFIX)) {
    return cloudHeader;
  }

  const rawAuth = headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith(CLOUD_API_KEY_PREFIX)) {
      return token;
    }
  }
  return '';
}

export function verifyCloudApiKey(
  rawKey: string,
): { userId: string; email: string } | null {
  const clean = String(rawKey || '').trim();
  if (!clean.startsWith(CLOUD_API_KEY_PREFIX)) return null;
  const providedHashBuf = Buffer.from(hashCloudApiKey(clean), 'hex');

  for (const entry of keysByUserId.values()) {
    const storedHashBuf = Buffer.from(entry.keyHash, 'hex');
    if (
      storedHashBuf.byteLength === providedHashBuf.byteLength &&
      crypto.timingSafeEqual(storedHashBuf, providedHashBuf)
    ) {
      return { userId: entry.userId, email: entry.email };
    }
  }
  return null;
}

export async function verifyPersistentCloudApiKey(
  rawKey: string,
): Promise<{
  userId: string;
  email: string;
  appMetadata?: Record<string, unknown> | null;
} | null> {
  const clean = String(rawKey || '').trim();
  if (!clean.startsWith(CLOUD_API_KEY_PREFIX)) return null;

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return verifyCloudApiKey(clean);
  }

  const keyHash = hashCloudApiKey(clean);
  const { data, error } = await admin
    .from('cloud_api_claves')
    .select('user_id, is_active')
    .eq('key_hash', keyHash)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data?.user_id) {
    return null;
  }

  const userRes = await admin.auth.admin.getUserById(String(data.user_id));
  const email = userRes.data?.user?.email?.trim().toLowerCase() || '';
  if (!email) {
    return null;
  }
  const rawAppMetadata = userRes.data?.user?.app_metadata;
  const appMetadata =
    rawAppMetadata && typeof rawAppMetadata === 'object' && !Array.isArray(rawAppMetadata)
      ? (rawAppMetadata as Record<string, unknown>)
      : null;
  return { userId: String(data.user_id), email, appMetadata };
}

export async function authorizeCloudApiMediaQuota(input: {
  rawKey?: string;
  userId: string;
  mode: 'binary' | 'r2';
  inputBytes: number;
  replaceImageId?: string;
  replaceR2Key?: string;
}): Promise<CloudApiAuthDecision | CloudApiAuthDenied> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true, userId: input.userId };
  }

  let keyHash = input.rawKey ? hashCloudApiKey(input.rawKey) : '';
  if (!keyHash) {
    const { data: keyRow } = await admin
      .from('cloud_api_claves')
      .select('key_hash')
      .eq('user_id', input.userId)
      .eq('is_active', true)
      .maybeSingle();
    if (!keyRow?.key_hash) {
      return {
        ok: false,
        status: 403,
        code: 'cloud_api_key_required',
        error: 'Abre Cloud API en tu cuenta para activar tu clave antes de procesar imágenes.',
      };
    }
    keyHash = String(keyRow.key_hash);
  }

  const isUuid =
    Boolean(input.replaceImageId) &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      String(input.replaceImageId),
    );
  if (input.replaceImageId && !isUuid) {
    return { ok: false, status: 400, error: 'replaceImageId inválido.' };
  }

  const { data, error } = await admin.rpc('authorize_cloud_api_request_by_key_hash', {
    p_key_hash: keyHash,
    p_mode: input.mode,
    p_input_bytes: Math.max(0, Math.trunc(input.inputBytes || 0)),
    p_replace_image_id: isUuid ? input.replaceImageId : null,
    p_replace_r2_key: input.replaceR2Key || null,
  });

  if (error || !data || typeof data !== 'object') {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo validar tu cuota de Cloud API en la base de datos.',
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 403,
      ...(typeof payload.code === 'string' ? { code: payload.code } : {}),
      ...(typeof payload.retry_after_seconds === 'number'
        ? { retryAfterSeconds: payload.retry_after_seconds }
        : {}),
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'Límite de Cloud API alcanzado.',
    };
  }

  return {
    ok: true,
    userId: String(payload.user_id || input.userId),
    planTier: typeof payload.plan_tier === 'string' ? payload.plan_tier : undefined,
    storageUsedBytes: Number(payload.storage_used_bytes) || 0,
    storageLimitBytes: Number(payload.storage_limit_bytes) || 0,
    maxFileBytes: Number(payload.max_file_bytes) || 0,
    compressionsMonth: Number(payload.compressions_month) || 0,
    monthlyCompressionsLimit: Number(payload.monthly_compressions_limit) || 0,
    replaceTargetId:
      typeof payload.replace_target_id === 'string'
        ? payload.replace_target_id
        : null,
    replaceOldR2Key:
      typeof payload.replace_old_r2_key === 'string'
        ? payload.replace_old_r2_key
        : null,
  };
}

export async function recordCloudApiMediaCompression(input: {
  userId: string;
  mode: 'binary' | 'r2';
  r2Key?: string;
  publicUrl?: string;
  width: number;
  height: number;
  bytesBefore: number;
  bytesAfter: number;
  savingsPercent: number;
  replaceImageId?: string | null;
}): Promise<{
  ok: boolean;
  status?: number;
  code?: string;
  error?: string;
  imageId?: string | null;
  replacedR2Key?: string | null;
  storageUsedBytes?: number;
  storageLimitBytes?: number;
  compressionsMonth?: number;
  monthlyCompressionsLimit?: number;
}> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true };
  }

  const { data, error } = await admin.rpc('record_cloud_api_compression_result', {
    p_user_id: input.userId,
    p_mode: input.mode,
    p_r2_key: input.r2Key || null,
    p_public_url: input.publicUrl || null,
    p_width: Math.max(0, Math.trunc(input.width || 0)),
    p_height: Math.max(0, Math.trunc(input.height || 0)),
    p_bytes_before: Math.max(0, Math.trunc(input.bytesBefore || 0)),
    p_bytes_after: Math.max(0, Math.trunc(input.bytesAfter || 0)),
    p_savings_percent: Math.max(0, Math.min(100, Number(input.savingsPercent) || 0)),
    p_replace_image_id: input.replaceImageId || null,
  });

  if (error || !data || typeof data !== 'object') {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo registrar el uso de Cloud API en la base de datos.',
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 413,
      code: typeof payload.code === 'string' ? payload.code : undefined,
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'No se pudo guardar la imagen en tu cuota.',
    };
  }

  return {
    ok: true,
    imageId: typeof payload.image_id === 'string' ? payload.image_id : null,
    replacedR2Key:
      typeof payload.replaced_r2_key === 'string'
        ? payload.replaced_r2_key
        : null,
    storageUsedBytes: Number(payload.storage_used_bytes) || 0,
    storageLimitBytes: Number(payload.storage_limit_bytes) || 0,
    compressionsMonth: Number(payload.compressions_month) || 0,
    monthlyCompressionsLimit: Number(payload.monthly_compressions_limit) || 0,
  };
}

export async function deleteCloudApiStoredImage(input: {
  userId: string;
  imageId?: string;
  r2Key?: string;
}): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  deletedId?: string;
  deletedR2Key?: string;
  freedBytes?: number;
  storageUsedBytes?: number;
  storageLimitBytes?: number;
}> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 503,
      error: 'Base de datos no configurada para eliminación persistente.',
    };
  }

  const isUuid =
    Boolean(input.imageId) &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      String(input.imageId),
    );
  if (input.imageId && !isUuid) {
    return { ok: false, status: 400, error: 'imageId inválido.' };
  }

  const { data, error } = await admin.rpc('delete_cloud_api_image', {
    p_user_id: input.userId,
    p_image_id: isUuid ? input.imageId : null,
    p_r2_key: input.r2Key ? input.r2Key.trim() : null,
  });

  if (error || !data || typeof data !== 'object') {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo eliminar la imagen en la base de datos.',
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 404,
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'Imagen no encontrada en tu cuenta.',
    };
  }

  return {
    ok: true,
    status: 200,
    deletedId: typeof payload.deleted_id === 'string' ? payload.deleted_id : undefined,
    deletedR2Key:
      typeof payload.deleted_r2_key === 'string'
        ? payload.deleted_r2_key
        : undefined,
    freedBytes: Number(payload.freed_bytes) || 0,
    storageUsedBytes: Number(payload.storage_used_bytes) || 0,
    storageLimitBytes: Number(payload.storage_limit_bytes) || 0,
  };
}

export async function listPersistentCloudApiImages(input: {
  userId: string;
  bearerToken: string;
}): Promise<
  | {
      ok: true;
      images: CloudApiImageRecord[];
      storageUsedBytes: number;
      storageLimitBytes: number;
    }
  | { ok: false; status: number; error: string }
> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return {
      ok: true,
      images: [],
      storageUsedBytes: 0,
      storageLimitBytes: 0,
    };
  }

  const [imagesRes, usageRes] = await Promise.all([
    userClient
      .from('cloud_api_imagenes')
      .select(
        'id, r2_key, public_url, width, height, bytes_before, bytes_after, savings_percent, created_at',
      )
      .eq('user_id', input.userId)
      .order('created_at', { ascending: false })
      .limit(500),
    userClient.rpc('get_my_cloud_api_usage'),
  ]);

  if (imagesRes.error) {
    console.error('[CloudAPI] list images failed:', imagesRes.error.message);
    return {
      ok: false,
      status: 500,
      error: PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  const images: CloudApiImageRecord[] = Array.isArray(imagesRes.data)
    ? imagesRes.data
        .filter((row) => row && typeof row.id === 'string' && typeof row.public_url === 'string')
        .map((row) => ({
          id: String(row.id),
          r2Key: String(row.r2_key || ''),
          publicUrl: String(row.public_url || ''),
          width: Number(row.width) || 0,
          height: Number(row.height) || 0,
          bytesBefore: Number(row.bytes_before) || 0,
          bytesAfter: Number(row.bytes_after) || 0,
          savingsPercent: Number(row.savings_percent) || 0,
          createdAt: String(row.created_at || ''),
        }))
    : [];

  const usagePayload =
    usageRes.data && typeof usageRes.data === 'object'
      ? (usageRes.data as Record<string, unknown>)
      : null;
  const computedUsed = images.reduce(
    (sum, item) => sum + (Number.isFinite(item.bytesAfter) ? item.bytesAfter : 0),
    0,
  );

  return {
    ok: true,
    images,
    storageUsedBytes:
      usagePayload?.ok === true && typeof usagePayload.storage_used_bytes === 'number'
        ? usagePayload.storage_used_bytes
        : computedUsed,
    storageLimitBytes:
      usagePayload?.ok === true && typeof usagePayload.storage_limit_bytes === 'number'
        ? usagePayload.storage_limit_bytes
        : 0,
  };
}

export async function deletePersistentCloudApiImage(input: {
  userId: string;
  bearerToken: string;
  imageId: string;
}): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  deletedId?: string;
  deletedR2Key?: string;
  freedBytes?: number;
  storageUsedBytes?: number;
  storageLimitBytes?: number;
}> {
  const cleanId = String(input.imageId || '').trim();
  if (!isValidCloudApiUuid(cleanId)) {
    return { ok: false, status: 400, error: 'Identificador de imagen inválido.' };
  }

  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return {
      ok: false,
      status: 503,
      error: 'Base de datos no configurada para eliminar imágenes.',
    };
  }

  const { data, error } = await userClient.rpc('delete_my_cloud_api_image', {
    p_image_id: cleanId,
  });

  if (error || !data || typeof data !== 'object') {
    console.error('[CloudAPI] delete image failed:', error?.message);
    return {
      ok: false,
      status: 500,
      error: PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 404,
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'Imagen no encontrada en tu cuenta.',
    };
  }

  return {
    ok: true,
    status: 200,
    deletedId: typeof payload.deleted_id === 'string' ? payload.deleted_id : cleanId,
    deletedR2Key:
      typeof payload.deleted_r2_key === 'string'
        ? payload.deleted_r2_key
        : undefined,
    freedBytes: Number(payload.freed_bytes) || 0,
    storageUsedBytes: Number(payload.storage_used_bytes) || 0,
    storageLimitBytes: Number(payload.storage_limit_bytes) || 0,
  };
}

export async function getPersistentCloudApiUsage(input: {
  userId: string;
  bearerToken: string;
}): Promise<
  | { ok: true; usage: CloudApiUsageRecord | null }
  | { ok: false; status: number; error: string }
> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return {
      ok: true,
      usage: null,
    };
  }

  const { data, error } = await userClient.rpc('get_my_cloud_api_usage');
  if (error || !data || typeof data !== 'object') {
    console.error('[CloudAPI] get usage failed:', error?.message);
    return {
      ok: false,
      status: 500,
      error: PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 403,
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'No se pudo consultar tu plan de Cloud API.',
    };
  }

  return {
    ok: true,
    usage: {
      planTier: String(payload.plan_tier || 'free'),
      displayName: String(payload.display_name || 'Gratuito'),
      cloudApiEnabled: Boolean(payload.cloud_api_enabled),
      storageUsedBytes: Math.max(0, Number(payload.storage_used_bytes) || 0),
      storageLimitBytes: Math.max(0, Number(payload.storage_limit_bytes) || 0),
      maxFileBytes: Math.max(0, Number(payload.max_file_bytes) || 0),
      compressionsMonth: Math.max(0, Number(payload.compressions_month) || 0),
      compressionsTotal: Math.max(0, Number(payload.compressions_total) || 0),
      monthlyCompressionsLimit: Math.max(
        0,
        Number(payload.monthly_compressions_limit) || 0,
      ),
      perMinuteLimit: Math.max(0, Number(payload.per_minute_limit) || 0),
      imagesCount: Math.max(0, Number(payload.images_count) || 0),
    },
  };
}

export interface CloudApiAudioQuotaDecision {
  ok: true;
  userId: string;
  planTier?: string;
  audioSecondsMonth?: number;
  monthlyAudioSecondsLimit?: number;
  maxAudioBytes?: number;
  maxAudioSecondsPerFile?: number;
  audioPerMinuteLimit?: number;
}

export interface CloudApiAudioUsageSummary {
  audioEnabled: boolean;
  audioSecondsUsed: number;
  audioSecondsTotal: number;
  monthlyAudioSecondsLimit: number;
  maxAudioBytes: number;
  maxAudioSecondsPerFile: number;
  audioPerMinuteLimit: number;
  audioRequestsTotal: number;
}

export async function authorizeCloudApiAudioQuota(input: {
  rawKey?: string;
  userId: string;
  inputBytes: number;
}): Promise<CloudApiAudioQuotaDecision | CloudApiAuthDenied> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true, userId: input.userId };
  }

  let keyHash = input.rawKey ? hashCloudApiKey(input.rawKey) : '';
  if (!keyHash) {
    const { data: keyRow } = await admin
      .from('cloud_api_claves')
      .select('key_hash')
      .eq('user_id', input.userId)
      .eq('is_active', true)
      .maybeSingle();
    if (!keyRow?.key_hash) {
      return {
        ok: false,
        status: 403,
        code: 'cloud_api_key_required',
        error: 'Abre Cloud API en tu cuenta para activar tu clave antes de procesar audio.',
      };
    }
    keyHash = String(keyRow.key_hash);
  }

  const { data, error } = await admin.rpc('authorize_cloud_api_audio_by_key_hash', {
    p_key_hash: keyHash,
    p_input_bytes: Math.max(0, Math.trunc(input.inputBytes || 0)),
  });

  if (error) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo validar tu cuota de audio en la base de datos.',
    };
  }

  if (!data || typeof data !== 'object') {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo validar tu cuota de audio en la base de datos.',
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 403,
      ...(typeof payload.code === 'string' ? { code: payload.code } : {}),
      ...(typeof payload.retry_after_seconds === 'number'
        ? { retryAfterSeconds: payload.retry_after_seconds }
        : {}),
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'Límite de audio de Cloud API alcanzado.',
    };
  }

  return {
    ok: true,
    userId: String(payload.user_id || input.userId),
    planTier: typeof payload.plan_tier === 'string' ? payload.plan_tier : undefined,
    audioSecondsMonth: Number(payload.audio_seconds_month) || 0,
    monthlyAudioSecondsLimit: Number(payload.monthly_audio_seconds_limit) || 0,
    maxAudioBytes: Number(payload.max_audio_bytes) || 0,
    maxAudioSecondsPerFile: Number(payload.max_audio_seconds_per_file) || 0,
    audioPerMinuteLimit: Number(payload.audio_per_minute_limit) || 0,
  };
}

export async function recordCloudApiAudioUsage(input: {
  userId: string;
  seconds: number;
}): Promise<{
  ok: boolean;
  audioSecondsUsed?: number;
  audioSecondsTotal?: number;
  monthlyAudioSecondsLimit?: number;
}> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true };
  }

  const { data, error } = await admin.rpc('record_cloud_api_audio_result', {
    p_user_id: input.userId,
    p_seconds: Math.max(0, Number(input.seconds) || 0),
  });

  if (error || !data || typeof data !== 'object') {
    return { ok: true };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return { ok: true };
  }

  return {
    ok: true,
    audioSecondsUsed: Math.max(0, Number(payload.audio_seconds_month) || 0),
    audioSecondsTotal: Math.max(0, Number(payload.audio_seconds_total) || 0),
    monthlyAudioSecondsLimit: Math.max(
      0,
      Number(payload.monthly_audio_seconds_limit) || 0,
    ),
  };
}

export async function getPersistentCloudApiAudioUsage(input: {
  userId: string;
  bearerToken: string;
}): Promise<CloudApiAudioUsageSummary | null> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return null;
  }

  const { data, error } = await userClient.rpc('get_my_cloud_api_audio_usage');
  if (error || !data || typeof data !== 'object') {
    return null;
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return null;
  }

  return {
    audioEnabled: Boolean(payload.audio_enabled),
    audioSecondsUsed: Math.max(0, Number(payload.audio_seconds_month) || 0),
    audioSecondsTotal: Math.max(0, Number(payload.audio_seconds_total) || 0),
    monthlyAudioSecondsLimit: Math.max(
      0,
      Number(payload.monthly_audio_seconds_limit) || 0,
    ),
    maxAudioBytes: Math.max(0, Number(payload.max_audio_bytes) || 0),
    maxAudioSecondsPerFile: Math.max(
      0,
      Number(payload.max_audio_seconds_per_file) || 0,
    ),
    audioPerMinuteLimit: Math.max(0, Number(payload.audio_per_minute_limit) || 0),
    audioRequestsTotal: Math.max(0, Number(payload.audio_requests_total) || 0),
  };
}

export interface CloudApiTextQuotaDecision {
  ok: true;
  userId: string;
  planTier?: string;
  textTokensMonth?: number;
  monthlyTextTokensLimit?: number;
  maxTextOutputTokens?: number;
  textPerMinuteLimit?: number;
}

export interface CloudApiTextUsageSummary {
  textEnabled: boolean;
  textTokensUsed: number;
  textTokensTotal: number;
  monthlyTextTokensLimit: number;
  maxTextOutputTokens: number;
  textPerMinuteLimit: number;
  textRequestsTotal: number;
}

export async function authorizeCloudApiTextQuota(input: {
  rawKey?: string;
  userId: string;
  estimatedInputTokens: number;
}): Promise<CloudApiTextQuotaDecision | CloudApiAuthDenied> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true, userId: input.userId };
  }

  let keyHash = input.rawKey ? hashCloudApiKey(input.rawKey) : '';
  if (!keyHash) {
    const { data: keyRow } = await admin
      .from('cloud_api_claves')
      .select('key_hash')
      .eq('user_id', input.userId)
      .eq('is_active', true)
      .maybeSingle();
    if (!keyRow?.key_hash) {
      return {
        ok: false,
        status: 403,
        code: 'cloud_api_key_required',
        error: 'Abre Cloud API en tu cuenta para activar tu clave antes de generar texto.',
      };
    }
    keyHash = String(keyRow.key_hash);
  }

  const { data, error } = await admin.rpc('authorize_cloud_api_text_by_key_hash', {
    p_key_hash: keyHash,
    p_estimated_input_tokens: Math.max(0, Math.trunc(input.estimatedInputTokens || 0)),
  });

  if (error) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo validar tu cuota de texto en la base de datos.',
    };
  }

  if (!data || typeof data !== 'object') {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo validar tu cuota de texto en la base de datos.',
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 403,
      ...(typeof payload.code === 'string' ? { code: payload.code } : {}),
      ...(typeof payload.retry_after_seconds === 'number'
        ? { retryAfterSeconds: payload.retry_after_seconds }
        : {}),
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'Límite de tokens de texto de Cloud API alcanzado.',
    };
  }

  return {
    ok: true,
    userId: String(payload.user_id || input.userId),
    planTier: typeof payload.plan_tier === 'string' ? payload.plan_tier : undefined,
    textTokensMonth: Number(payload.text_tokens_month) || 0,
    monthlyTextTokensLimit: Number(payload.monthly_text_tokens_limit) || 0,
    maxTextOutputTokens: Number(payload.max_text_output_tokens) || 1000,
    textPerMinuteLimit: Number(payload.text_per_minute_limit) || 0,
  };
}

export async function recordCloudApiTextUsage(input: {
  userId: string;
  promptTokens: number;
  completionTokens: number;
}): Promise<{
  ok: boolean;
  textTokensUsed?: number;
  textTokensTotal?: number;
  monthlyTextTokensLimit?: number;
}> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true };
  }

  const { data, error } = await admin.rpc('record_cloud_api_text_result', {
    p_user_id: input.userId,
    p_prompt_tokens: Math.max(0, Math.trunc(input.promptTokens || 0)),
    p_completion_tokens: Math.max(0, Math.trunc(input.completionTokens || 0)),
  });

  if (error || !data || typeof data !== 'object') {
    return { ok: true };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return { ok: true };
  }

  return {
    ok: true,
    textTokensUsed: Math.max(0, Number(payload.text_tokens_month) || 0),
    textTokensTotal: Math.max(0, Number(payload.text_tokens_total) || 0),
    monthlyTextTokensLimit: Math.max(
      0,
      Number(payload.monthly_text_tokens_limit) || 0,
    ),
  };
}

export async function getPersistentCloudApiTextUsage(input: {
  userId: string;
  bearerToken: string;
}): Promise<CloudApiTextUsageSummary | null> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return null;
  }

  const { data, error } = await userClient.rpc('get_my_cloud_api_text_usage');
  if (error || !data || typeof data !== 'object') {
    return null;
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return null;
  }

  return {
    textEnabled: Boolean(payload.text_enabled),
    textTokensUsed: Math.max(0, Number(payload.text_tokens_month) || 0),
    textTokensTotal: Math.max(0, Number(payload.text_tokens_total) || 0),
    monthlyTextTokensLimit: Math.max(
      0,
      Number(payload.monthly_text_tokens_limit) || 0,
    ),
    maxTextOutputTokens: Math.max(
      0,
      Number(payload.max_text_output_tokens) || 1000,
    ),
    textPerMinuteLimit: Math.max(0, Number(payload.text_per_minute_limit) || 0),
    textRequestsTotal: Math.max(0, Number(payload.text_requests_total) || 0),
  };
}

export interface CloudApiBotInstructionsRecord {
  instructions: string;
  visionInstructions: string;
  updatedAt: string | null;
  visionUpdatedAt: string | null;
}

export async function getPersistentCloudApiBotInstructions(input: {
  userId: string;
  bearerToken: string;
}): Promise<
  | { ok: true; data: CloudApiBotInstructionsRecord }
  | { ok: false; status: number; code?: string; error: string }
> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return {
      ok: true,
      data: {
        instructions: '',
        visionInstructions: '',
        updatedAt: null,
        visionUpdatedAt: null,
      },
    };
  }

  const { data, error } = await userClient.rpc(
    'get_my_cloud_api_bot_instructions',
  );
  if (error) {
    const lowerMsg = String(error.message || '').toLowerCase();
    if (
      lowerMsg.includes('could not find the function') ||
      lowerMsg.includes('does not exist')
    ) {
      return {
        ok: true,
        data: {
          instructions: '',
          visionInstructions: '',
          updatedAt: null,
          visionUpdatedAt: null,
        },
      };
    }
    console.error('[CloudAPI] get bot instructions failed:', error.message);
    return {
      ok: false,
      status: 500,
      error: PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  const payload =
    data && typeof data === 'object'
      ? (data as Record<string, unknown>)
      : null;
  if (!payload || payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload?.status) || 500,
      error:
        typeof payload?.error === 'string'
          ? payload.error
          : 'No se pudieron cargar las instrucciones del bot.',
    };
  }

  return {
    ok: true,
    data: {
      instructions:
        typeof payload.instructions === 'string' ? payload.instructions : '',
      visionInstructions:
        typeof payload.vision_instructions === 'string'
          ? payload.vision_instructions
          : '',
      updatedAt:
        typeof payload.updated_at === 'string' ? payload.updated_at : null,
      visionUpdatedAt:
        typeof payload.vision_updated_at === 'string'
          ? payload.vision_updated_at
          : null,
    },
  };
}

function sanitizeInstructionText(raw: string): string {
  return String(raw || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

export async function savePersistentCloudApiBotInstructions(input: {
  userId: string;
  bearerToken: string;
  instructions: string;
  visionInstructions?: string;
}): Promise<
  | { ok: true; data: CloudApiBotInstructionsRecord }
  | { ok: false; status: number; code?: string; error: string }
> {
  const cleanText = sanitizeInstructionText(input.instructions);
  const hasVision = typeof input.visionInstructions === 'string';
  const cleanVision = hasVision
    ? sanitizeInstructionText(input.visionInstructions || '')
    : '';

  if (cleanText.length > 1000) {
    return {
      ok: false,
      status: 400,
      code: 'instructions_too_long',
      error: 'Las instrucciones de texto no pueden superar los 1000 caracteres.',
    };
  }

  if (hasVision && cleanVision.length > 1000) {
    return {
      ok: false,
      status: 400,
      code: 'vision_instructions_too_long',
      error: 'Las instrucciones de visión no pueden superar los 1000 caracteres.',
    };
  }

  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return {
      ok: false,
      status: 503,
      error: 'Base de datos no configurada para guardar instrucciones.',
    };
  }

  const rpcName = hasVision
    ? 'save_my_cloud_api_all_instructions'
    : 'save_my_cloud_api_bot_instructions';
  const rpcArgs = hasVision
    ? {
        p_text_instructions: cleanText,
        p_vision_instructions: cleanVision,
      }
    : { p_instructions: cleanText };

  const { data, error } = await userClient.rpc(rpcName, rpcArgs);
  if (error) {
    const lowerMsg = String(error.message || '').toLowerCase();
    if (
      lowerMsg.includes('could not find the function') ||
      lowerMsg.includes('does not exist')
    ) {
      return {
        ok: false,
        status: 503,
        code: 'migration_required',
        error:
          'Ejecuta el archivo SQL de instrucciones del bot en Supabase antes de guardar.',
      };
    }
    console.error('[CloudAPI] save bot instructions failed:', error.message);
    return {
      ok: false,
      status: 500,
      error: PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
    };
  }

  const payload =
    data && typeof data === 'object'
      ? (data as Record<string, unknown>)
      : null;
  if (!payload || payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload?.status) || 500,
      code: typeof payload?.code === 'string' ? payload.code : undefined,
      error:
        typeof payload?.error === 'string'
          ? payload.error
          : 'No se pudieron guardar las instrucciones del bot.',
    };
  }

  return {
    ok: true,
    data: {
      instructions:
        typeof payload.instructions === 'string'
          ? payload.instructions
          : cleanText,
      visionInstructions:
        typeof payload.vision_instructions === 'string'
          ? payload.vision_instructions
          : cleanVision,
      updatedAt:
        typeof payload.updated_at === 'string' ? payload.updated_at : null,
      visionUpdatedAt:
        typeof payload.vision_updated_at === 'string'
          ? payload.vision_updated_at
          : null,
    },
  };
}

export async function getCloudApiBotInstructionsByUserId(
  userId: string,
): Promise<string> {
  const admin = getSupabaseAdminClient();
  if (!admin || !userId) return '';

  const { data, error } = await admin.rpc(
    'get_cloud_api_bot_instructions_by_user_id',
    { p_user_id: userId },
  );
  if (error || !data || typeof data !== 'object') {
    return '';
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true || typeof payload.instructions !== 'string') {
    return '';
  }
  return payload.instructions.trim().slice(0, 1000);
}

export async function getCloudApiVisionInstructionsByUserId(
  userId: string,
): Promise<string> {
  const admin = getSupabaseAdminClient();
  if (!admin || !userId) return '';

  const { data, error } = await admin.rpc(
    'get_cloud_api_vision_instructions_by_user_id',
    { p_user_id: userId },
  );
  if (error || !data || typeof data !== 'object') {
    return '';
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true || typeof payload.vision_instructions !== 'string') {
    return '';
  }
  return payload.vision_instructions.trim().slice(0, 1000);
}

export interface CloudApiVisionQuotaDecision {
  ok: true;
  userId: string;
  planTier?: string;
  visionImagesMonth?: number;
  monthlyVisionImagesLimit?: number;
  maxVisionFileBytes?: number;
  maxVisionOutputTokens?: number;
  visionPerMinuteLimit?: number;
}

export interface CloudApiVisionUsageSummary {
  visionEnabled: boolean;
  visionImagesUsed: number;
  visionImagesTotal: number;
  monthlyVisionImagesLimit: number;
  maxVisionFileBytes: number;
  maxVisionOutputTokens: number;
  visionPerMinuteLimit: number;
  visionTokensUsed: number;
  visionTokensTotal: number;
}

export async function authorizeCloudApiVisionQuota(input: {
  rawKey?: string;
  userId: string;
  fileBytes?: number;
}): Promise<CloudApiVisionQuotaDecision | CloudApiAuthDenied> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true, userId: input.userId };
  }

  let keyHash = input.rawKey ? hashCloudApiKey(input.rawKey) : '';
  if (!keyHash) {
    const { data: keyRow } = await admin
      .from('cloud_api_claves')
      .select('key_hash')
      .eq('user_id', input.userId)
      .eq('is_active', true)
      .maybeSingle();
    if (!keyRow?.key_hash) {
      return {
        ok: false,
        status: 403,
        code: 'cloud_api_key_required',
        error: 'Abre Cloud API en tu cuenta para activar tu clave antes de analizar imágenes.',
      };
    }
    keyHash = String(keyRow.key_hash);
  }

  const { data, error } = await admin.rpc('authorize_cloud_api_vision_by_key_hash', {
    p_key_hash: keyHash,
    p_file_bytes: Math.max(0, Math.trunc(input.fileBytes || 0)),
  });

  if (error) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo validar tu cuota de visión en la base de datos.',
    };
  }

  if (!data || typeof data !== 'object') {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo validar tu cuota de visión en la base de datos.',
    };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return {
      ok: false,
      status: Number(payload.status) || 403,
      ...(typeof payload.code === 'string' ? { code: payload.code } : {}),
      ...(typeof payload.retry_after_seconds === 'number'
        ? { retryAfterSeconds: payload.retry_after_seconds }
        : {}),
      error:
        typeof payload.error === 'string'
          ? payload.error
          : 'Límite de visión de Cloud API alcanzado.',
    };
  }

  return {
    ok: true,
    userId: String(payload.user_id || input.userId),
    planTier: typeof payload.plan_tier === 'string' ? payload.plan_tier : undefined,
    visionImagesMonth: Number(payload.vision_images_month) || 0,
    monthlyVisionImagesLimit: Number(payload.monthly_vision_images_limit) || 0,
    maxVisionFileBytes: Number(payload.max_vision_file_bytes) || 4_194_304,
    maxVisionOutputTokens: Number(payload.max_vision_output_tokens) || 800,
    visionPerMinuteLimit: Number(payload.vision_per_minute_limit) || 0,
  };
}

export async function recordCloudApiVisionUsage(input: {
  userId: string;
  promptTokens: number;
  completionTokens: number;
}): Promise<{
  ok: boolean;
  visionImagesUsed?: number;
  visionImagesTotal?: number;
  monthlyVisionImagesLimit?: number;
  visionTokensUsed?: number;
  visionTokensTotal?: number;
}> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true };
  }

  const { data, error } = await admin.rpc('record_cloud_api_vision_result', {
    p_user_id: input.userId,
    p_prompt_tokens: Math.max(0, Math.trunc(input.promptTokens || 0)),
    p_completion_tokens: Math.max(0, Math.trunc(input.completionTokens || 0)),
  });

  if (error || !data || typeof data !== 'object') {
    return { ok: true };
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return { ok: true };
  }

  return {
    ok: true,
    visionImagesUsed: Math.max(0, Number(payload.vision_images_month) || 0),
    visionImagesTotal: Math.max(0, Number(payload.vision_images_total) || 0),
    monthlyVisionImagesLimit: Math.max(
      0,
      Number(payload.monthly_vision_images_limit) || 0,
    ),
    visionTokensUsed: Math.max(0, Number(payload.vision_tokens_month) || 0),
    visionTokensTotal: Math.max(0, Number(payload.vision_tokens_total) || 0),
  };
}

export async function getPersistentCloudApiVisionUsage(input: {
  userId: string;
  bearerToken: string;
}): Promise<CloudApiVisionUsageSummary | null> {
  const userClient = createUserSupabaseClient(input.bearerToken);
  if (!userClient) {
    return null;
  }

  const { data, error } = await userClient.rpc('get_my_cloud_api_vision_usage');
  if (error || !data || typeof data !== 'object') {
    return null;
  }

  const payload = data as Record<string, unknown>;
  if (payload.ok !== true) {
    return null;
  }

  return {
    visionEnabled: Boolean(payload.vision_enabled),
    visionImagesUsed: Math.max(0, Number(payload.vision_images_month) || 0),
    visionImagesTotal: Math.max(0, Number(payload.vision_images_total) || 0),
    monthlyVisionImagesLimit: Math.max(
      0,
      Number(payload.monthly_vision_images_limit) || 0,
    ),
    maxVisionFileBytes: Math.max(
      0,
      Number(payload.max_vision_file_bytes) || 4_194_304,
    ),
    maxVisionOutputTokens: Math.max(
      0,
      Number(payload.max_vision_output_tokens) || 800,
    ),
    visionPerMinuteLimit: Math.max(0, Number(payload.vision_per_minute_limit) || 0),
    visionTokensUsed: Math.max(0, Number(payload.vision_tokens_month) || 0),
    visionTokensTotal: Math.max(0, Number(payload.vision_tokens_total) || 0),
  };
}

export function clearCloudApiKeyStoreForTests(): void {
  keysByUserId.clear();
}

