import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { resolveApiUrl } from './apiConfig';
import { hasPendingDirectGoogleCallbackInUrl } from './directGoogleOAuthClient';
import type { MappedImageMetadata } from './imageCompression';

const DEFAULT_SUPABASE_URL = 'https://nhofuamltqglrgfjucof.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_wKhXyZ7s3CtT4NcU8Nx8EQ_T9TZsxFI';

function normalizeSupabaseClientUrl(raw: string | undefined): string {
  let cleaned = (raw || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/^(?:VITE_)?SUPABASE_URL\s*=\s*/i, '')
    .trim();
  if (!cleaned) return DEFAULT_SUPABASE_URL;
  if (!/^https?:\/\//i.test(cleaned) && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to default URL
  }
  return DEFAULT_SUPABASE_URL;
}

const supabaseUrl = normalizeSupabaseClientUrl(import.meta.env.VITE_SUPABASE_URL);
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY
)
  .trim()
  .replace(/^["']|["']$/g, '')
  .replace(/^(?:VITE_)?SUPABASE_(?:PUBLISHABLE|ANON)_KEY\s*=\s*/i, '')
  .trim() || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseClientConfigured = Boolean(
  supabaseUrl && supabasePublishableKey,
);

const inProcessAuthLocks = new Map<string, Promise<unknown>>();

async function runWithInProcessLock<R>(
  name: string,
  fn: () => Promise<R>,
): Promise<R> {
  const prev = inProcessAuthLocks.get(name) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.catch(() => undefined).then(() => current);
  inProcessAuthLocks.set(name, chained);
  await prev.catch(() => undefined);
  try {
    return await fn();
  } finally {
    release();
    if (inProcessAuthLocks.get(name) === chained) {
      inProcessAuthLocks.delete(name);
    }
  }
}

async function boundedSupabaseAuthLock<R>(
  name: string,
  acquireTimeout: number,
  fn: () => Promise<R>,
): Promise<R> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.locks ||
    typeof navigator.locks.request !== 'function'
  ) {
    return runWithInProcessLock(name, fn);
  }

  const effectiveTimeoutMs =
    Number.isFinite(acquireTimeout) && acquireTimeout > 0
      ? Math.min(acquireTimeout, 1500)
      : 1500;

  let handedOffToFallback = false;
  let acquiredWebLock = false;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;

  try {
    return await new Promise<R>((resolve, reject) => {
      const triggerFallback = () => {
        if (handedOffToFallback || acquiredWebLock) return;
        handedOffToFallback = true;
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
        try {
          controller?.abort();
        } catch {
          // Ignore abort errors
        }
        runWithInProcessLock(name, fn).then(resolve, reject);
      };

      timerId = setTimeout(triggerFallback, effectiveTimeoutMs);

      const lockOptions: LockOptions = controller
        ? { mode: 'exclusive', signal: controller.signal }
        : { mode: 'exclusive', ifAvailable: true };

      navigator.locks
        .request(name, lockOptions, async (lock) => {
          if (handedOffToFallback) return undefined as unknown as R;
          acquiredWebLock = true;
          if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
          }
          if (!lock) {
            return runWithInProcessLock(name, fn);
          }
          return await fn();
        })
        .then(
          (value) => {
            if (handedOffToFallback) return;
            if (timerId !== null) {
              clearTimeout(timerId);
              timerId = null;
            }
            resolve(value);
          },
          (err) => {
            if (handedOffToFallback) return;
            if (acquiredWebLock) {
              if (timerId !== null) {
                clearTimeout(timerId);
                timerId = null;
              }
              reject(err);
              return;
            }
            triggerFallback();
          },
        );
    });
  } finally {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  }
}

export const supabase: SupabaseClient | null = isSupabaseClientConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl:
          typeof window === 'undefined'
            ? true
            : !hasPendingDirectGoogleCallbackInUrl(),
        flowType: 'pkce',
        lock: boundedSupabaseAuthLock,
      },
    })
  : null;

export async function getSupabaseAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function notifyServerCacheInvalidation(slug?: string): Promise<void> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return;
    await fetch(resolveApiUrl('/api/cache/invalidate'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(slug ? { slug } : {}),
      keepalive: true,
    });
  } catch {
    // Non-fatal: Render RAM caches also auto-expire via short TTL
  }
}

export interface OrganizationRow {
  id: string;
  user_id: string;
  nombre: string;
  logo_url: string | null;
  logo_r2_key: string | null;
  has_completed_setup: boolean;
  created_at: string;
  updated_at: string;
}

export interface CoreServiceProductRow {
  id: string;
  servicio_id: string;
  position: number;
  nombre: string;
  categoria: string;
  subcategoria?: string | null;
  descripcion: string;
  image_url: string;
  r2_key: string | null;
  saved_percent: number;
  created_at: string;
}

export interface CoreServiceApiKeyRow {
  id: string;
  servicio_id: string;
  label: string;
  key_prefix: string;
  is_active: boolean;
  requests_count: number;
  last_used_at: string | null;
  created_at: string;
}

export interface CoreServiceRow {
  id: string;
  user_id: string;
  organizacion_id: string | null;
  public_slug: string;
  nombre: string;
  source_type: 'url' | 'files';
  source_url: string | null;
  item_count: number;
  is_active: boolean;
  snapshot_json: unknown;
  created_at: string;
  updated_at: string;
  servicio_productos: CoreServiceProductRow[];
  servicio_api_keys: CoreServiceApiKeyRow[];
}

export interface CreateCoreServiceInput {
  publicSlug: string;
  nombre: string;
  sourceType: 'url' | 'files';
  sourceUrl?: string | null;
  keyPrefix: string;
  keyHash: string;
  snapshotJson?: unknown;
  items: Array<
    MappedImageMetadata & {
      r2Key?: string;
      savedPercent?: number;
    }
  >;
}

function isMissingTableError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('relation') ||
    msg.includes('schema cache') ||
    msg.includes('could not find the table')
  );
}

export async function fetchUserOrganizationSafe(): Promise<{
  organization: OrganizationRow | null;
  tableMissing: boolean;
}> {
  if (!supabase) return { organization: null, tableMissing: false };

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { organization: null, tableMissing: false };

    const { data, error } = await supabase
      .from('organizacion')
      .select(
        'id, user_id, nombre, logo_url, logo_r2_key, has_completed_setup, created_at, updated_at',
      )
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return { organization: null, tableMissing: true };
      }
      return { organization: null, tableMissing: false };
    }

    return {
      organization: (data as OrganizationRow | null) ?? null,
      tableMissing: false,
    };
  } catch {
    return { organization: null, tableMissing: false };
  }
}

export async function upsertUserOrganization(input: {
  name: string;
  logoUrl: string | null;
  logoR2Key?: string | null;
  hasCompletedSetup: boolean;
}): Promise<{
  saved: boolean;
  organization: OrganizationRow | null;
  tableMissing?: boolean;
  reason?: string;
}> {
  if (!supabase) {
    return {
      saved: false,
      organization: null,
      reason: 'Supabase no está configurado.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      saved: false,
      organization: null,
      reason: 'Inicia sesión para guardar tu organización.',
    };
  }

  const cleanName = input.name.trim() || 'Sin nombre';

  const { data, error } = await supabase
    .from('organizacion')
    .upsert(
      {
        user_id: user.id,
        nombre: cleanName,
        logo_url: input.logoUrl,
        logo_r2_key: input.logoR2Key ?? null,
        has_completed_setup: Boolean(input.hasCompletedSetup),
      },
      { onConflict: 'user_id' },
    )
    .select(
      'id, user_id, nombre, logo_url, logo_r2_key, has_completed_setup, created_at, updated_at',
    )
    .single();

  if (error || !data) {
    return {
      saved: false,
      organization: null,
      tableMissing: isMissingTableError(error),
      reason: error?.message || 'No se pudo guardar la organización en Supabase.',
    };
  }

  void notifyServerCacheInvalidation();

  return {
    saved: true,
    organization: data as OrganizationRow,
  };
}

export async function fetchUserCoreServicesSafe(): Promise<{
  services: CoreServiceRow[];
  tableMissing: boolean;
}> {
  if (!supabase) return { services: [], tableMissing: false };

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { services: [], tableMissing: false };

    const { data, error } = await supabase
      .from('servicios')
      .select(
        'id, user_id, organizacion_id, public_slug, nombre, source_type, source_url, item_count, is_active, snapshot_json, created_at, updated_at, servicio_productos(id, servicio_id, position, nombre, categoria, subcategoria, descripcion, image_url, r2_key, saved_percent, created_at), servicio_api_keys(id, servicio_id, label, key_prefix, is_active, requests_count, last_used_at, created_at)',
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      if (isMissingTableError(error)) {
        return { services: [], tableMissing: true };
      }
      return { services: [], tableMissing: false };
    }

    const rows = Array.isArray(data) ? (data as CoreServiceRow[]) : [];

    return {
      services: rows.map((srv) => ({
        ...srv,
        servicio_productos: [
          ...(Array.isArray(srv.servicio_productos) ? srv.servicio_productos : []),
        ].sort((a, b) => a.position - b.position),
        servicio_api_keys: [
          ...(Array.isArray(srv.servicio_api_keys) ? srv.servicio_api_keys : []),
        ].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))),
      })),
      tableMissing: false,
    };
  } catch {
    return { services: [], tableMissing: false };
  }
}

export async function createCoreServiceInSupabase(
  input: CreateCoreServiceInput,
): Promise<{
  saved: boolean;
  serviceId?: string;
  tableMissing?: boolean;
  reason?: string;
}> {
  if (!supabase) {
    return { saved: false, reason: 'Supabase no está configurado.' };
  }

  if (input.items.length === 0) {
    return { saved: false, reason: 'No hay productos para guardar.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { saved: false, reason: 'Inicia sesión para guardar el servicio.' };
  }

  const { data: orgRow } = await supabase
    .from('organizacion')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  const { data: serviceRow, error: serviceError } = await supabase
    .from('servicios')
    .insert({
      user_id: user.id,
      organizacion_id: (orgRow?.id as string | undefined) ?? null,
      public_slug: input.publicSlug,
      nombre: input.nombre.trim() || 'Servicio BotVex API',
      source_type: input.sourceType,
      source_url: input.sourceUrl || null,
      item_count: input.items.length,
      is_active: true,
      snapshot_json: input.snapshotJson ?? null,
    })
    .select('id')
    .single();

  if (serviceError || !serviceRow) {
    return {
      saved: false,
      tableMissing: isMissingTableError(serviceError),
      reason:
        serviceError?.message || 'No se pudo crear el servicio en BotVex API.',
    };
  }

  const serviceId = serviceRow.id as string;

  const productRows = input.items.map((item, idx) => ({
    servicio_id: serviceId,
    user_id: user.id,
    position: idx,
    nombre: item.nombre,
    categoria: item.categoria,
    subcategoria: item.subcategoria?.trim() || item.categoria || 'General',
    descripcion: item.descripcion,
    image_url: item.url,
    r2_key: item.r2Key || null,
    saved_percent: item.savedPercent ?? 0,
  }));

  const { error: productsError } = await supabase
    .from('servicio_productos')
    .insert(productRows);

  if (productsError) {
    return {
      saved: false,
      serviceId,
      tableMissing: isMissingTableError(productsError),
      reason: productsError.message,
    };
  }

  const { error: keyError } = await supabase.from('servicio_api_keys').insert({
    servicio_id: serviceId,
    user_id: user.id,
    label: 'Llave principal',
    key_prefix: input.keyPrefix,
    key_hash: input.keyHash,
    is_active: true,
  });

  if (keyError) {
    return {
      saved: false,
      serviceId,
      tableMissing: isMissingTableError(keyError),
      reason: keyError.message,
    };
  }

  void notifyServerCacheInvalidation(input.publicSlug);

  return { saved: true, serviceId };
}

export async function renameCoreServiceInSupabase(
  serviceId: string,
  nextName: string,
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('servicios')
    .update({ nombre: nextName.trim() || 'Servicio BotVex API' })
    .eq('id', serviceId);
  if (!error) {
    void notifyServerCacheInvalidation();
  }
  return !error;
}

export async function toggleCoreServiceActiveInSupabase(
  serviceId: string,
  isActive: boolean,
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('servicios')
    .update({ is_active: isActive })
    .eq('id', serviceId);

  if (!error && isActive) {
    const { data: keys } = await supabase
      .from('servicio_api_keys')
      .select('id, is_active, created_at')
      .eq('servicio_id', serviceId)
      .order('created_at', { ascending: false });

    if (Array.isArray(keys) && keys.length > 0 && !keys.some((k) => k.is_active)) {
      await supabase
        .from('servicio_api_keys')
        .update({ is_active: true })
        .eq('id', keys[0].id);
    }
  }

  if (!error) {
    void notifyServerCacheInvalidation();
  }
  return !error;
}

export async function rotateCoreServiceApiKeyInSupabase(input: {
  serviceId: string;
  keyPrefix: string;
  keyHash: string;
}): Promise<{ ok: boolean; reason?: string }> {
  if (!supabase) {
    return { ok: false, reason: 'Supabase no está configurado.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, reason: 'Inicia sesión para rotar la API Key.' };
  }

  await supabase
    .from('servicio_api_keys')
    .update({ is_active: false })
    .eq('servicio_id', input.serviceId)
    .eq('user_id', user.id);

  const { error } = await supabase.from('servicio_api_keys').insert({
    servicio_id: input.serviceId,
    user_id: user.id,
    label: 'Llave rotada',
    key_prefix: input.keyPrefix,
    key_hash: input.keyHash,
    is_active: true,
  });

  if (error) {
    return { ok: false, reason: error.message };
  }

  void notifyServerCacheInvalidation();

  return { ok: true };
}

export interface ExternalServerConfigRow {
  id: string;
  user_id: string;
  user_email: string | null;
  server_url: string;
  service_scope: string;
  secret_key: string;
  auto_sync_enabled: boolean;
  last_synced_at: string | null;
  last_event: string | null;
  last_remote_status: number | null;
  last_duration_ms: number | null;
  created_at: string;
  updated_at: string;
}

export async function fetchExternalServerConfigSafe(): Promise<{
  config: ExternalServerConfigRow | null;
  tableMissing: boolean;
}> {
  if (!supabase) return { config: null, tableMissing: false };

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { config: null, tableMissing: false };

    const { data, error } = await supabase
      .from('servidores_externos')
      .select(
        'id, user_id, user_email, server_url, service_scope, secret_key, auto_sync_enabled, last_synced_at, last_event, last_remote_status, last_duration_ms, created_at, updated_at',
      )
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return { config: null, tableMissing: true };
      }
      return { config: null, tableMissing: false };
    }

    return {
      config: (data as ExternalServerConfigRow | null) ?? null,
      tableMissing: false,
    };
  } catch {
    return { config: null, tableMissing: false };
  }
}

export async function upsertExternalServerConfigSafe(input: {
  serverUrl: string;
  serviceScope: string;
  secretKey: string;
  autoSyncEnabled: boolean;
  lastSyncedAt?: string | null;
  lastEvent?: string | null;
}): Promise<{ saved: boolean; tableMissing?: boolean }> {
  if (!supabase) return { saved: false };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { saved: false };

  const { error } = await supabase.from('servidores_externos').upsert(
    {
      user_id: user.id,
      user_email: user.email ?? null,
      server_url: input.serverUrl.trim(),
      service_scope: input.serviceScope.trim() || 'all',
      secret_key: input.secretKey.trim(),
      auto_sync_enabled: Boolean(input.autoSyncEnabled),
      last_synced_at: input.lastSyncedAt ?? null,
      last_event: input.lastEvent ?? null,
    },
    { onConflict: 'user_id' },
  );

  if (error) {
    return {
      saved: false,
      tableMissing: isMissingTableError(error),
    };
  }

  return { saved: true };
}

export interface WelcomeSurveyStatusResult {
  completed: boolean;
  checked: boolean;
}

export async function fetchMyWelcomeSurveyStatusSafe(): Promise<WelcomeSurveyStatusResult> {
  if (!supabase) {
    return { completed: true, checked: false };
  }

  try {
    const { data, error } = await supabase.rpc('get_my_welcome_survey_status');
    if (error || !data || typeof data !== 'object') {
      return { completed: true, checked: false };
    }
    const payload = data as { completed?: unknown };
    return {
      completed: Boolean(payload.completed),
      checked: true,
    };
  } catch {
    return { completed: true, checked: false };
  }
}

export async function submitMyWelcomeSurveySafe(codes: {
  c1: number;
  c2: number;
  c3: number;
  c4: number;
}): Promise<{ ok: boolean; reason?: string }> {
  if (!supabase) {
    return { ok: false, reason: 'Supabase no está configurado.' };
  }

  try {
    const { data, error } = await supabase.rpc('submit_my_welcome_survey', {
      p_codigo_p1: codes.c1,
      p_codigo_p2: codes.c2,
      p_codigo_p3: codes.c3,
      p_codigo_p4: codes.c4,
    });
    if (error) {
      return { ok: false, reason: error.message };
    }
    const payload = (data ?? {}) as { ok?: unknown };
    return { ok: Boolean(payload.ok ?? true) };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Error de red.',
    };
  }
}

