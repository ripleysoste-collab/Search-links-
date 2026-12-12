import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  buildAntiBurstQuerySignature,
  checkAndConsumeServiceTraffic,
  checkAndRecordAntiBurstProtection,
  checkAntiBurstCooldownOnly,
  checkPreResolutionServiceTraffic,
  checkServiceSuspensionInMemory,
  checkUnauthorizedIpBlock,
  clearUserPlanTierAndServiceCaches,
  getServiceTrafficLimitRule,
  hasFreshKeyHashTrafficHydration,
  hydrateServiceTrafficLimitRuleFromDb,
  invalidateServiceLimitHydrationCache,
  isPlanTier,
  markKeyHashRuleHydrated,
  markQuickSecurityEnabledForKeyHash,
  type PlanTier,
  recordServiceRateLimitStrike,
  recordUnauthorizedIpAttempt,
  registerKeyHashServiceScope,
  registerServiceMetadata,
  registerServicePlanTier,
  registerUserPlanTier,
  resolveCachedUserPlanTier,
  resolveServiceMetadata,
  resolveServiceOwnerUserId,
  resolveServicePlanTier,
  resolveUserPlanTier,
  syncAntiBurstCooldownFromDb,
  syncAntiBurstEnabledFromDb,
  syncServiceSuspensionFromDb,
  syncWindowCountersFromDb,
  verifyQuickSecuritySignature,
} from './planLimits.ts';
import {
  classifyTrafficRejectionMessage,
  markServiceAlreadyHadRequests,
  notifyServiceFirstApiRequestOnce,
  pushServerNotification,
  reportAntiBurstDetected,
  reportAntiBurstPersisted,
} from './serverNotificationsFeed.ts';

let cachedServerClient: SupabaseClient | null = null;

const DEFAULT_SUPABASE_URL = 'https://nhofuamltqglrgfjucof.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_wKhXyZ7s3CtT4NcU8Nx8EQ_T9TZsxFI';

const CORE_CATALOG_CACHE_TTL_MS = 120_000;
const CORE_CATALOG_CACHE_MAX_ENTRIES = 1000;

interface CachedCoreCatalogEntry {
  expiresAt: number;
  keyHash: string;
  slug: string;
  scopeId: string;
  data: SearchLinkCoreResponse | PublicCatalogResult;
}

const coreCatalogCache = new Map<string, CachedCoreCatalogEntry>();

const EXTERNAL_SERVER_STATUS_TTL_MS = 30_000;
const EXTERNAL_SERVER_CACHE_MAX_ENTRIES = 2000;
const externalServerStatusCache = new Map<
  string,
  { active: boolean; expiresAt: number }
>();
const inFlightExternalServerChecks = new Map<string, Promise<boolean>>();
const externalServerOwnerPlanCache = new Map<
  string,
  { tier: PlanTier; expiresAt: number }
>();

export function pruneSupabaseServerCaches(): void {
  const now = Date.now();
  for (const [k, entry] of coreCatalogCache.entries()) {
    if (entry.expiresAt <= now) {
      coreCatalogCache.delete(k);
    }
  }
  for (const [k, entry] of externalServerStatusCache.entries()) {
    if (entry.expiresAt <= now) {
      externalServerStatusCache.delete(k);
    }
  }
  for (const [k, entry] of externalServerOwnerPlanCache.entries()) {
    if (entry.expiresAt <= now) {
      externalServerOwnerPlanCache.delete(k);
    }
  }
}

async function resolveLiveOwnerPlanTierWithAdmin(
  admin: SupabaseClient,
  ownerUserId: string,
  options?: { bypassCache?: boolean },
): Promise<PlanTier | null> {
  const cleanId = (ownerUserId || '').trim();
  if (!cleanId) return null;

  const now = Date.now();
  if (!options?.bypassCache) {
    const cached = externalServerOwnerPlanCache.get(cleanId);
    if (cached && cached.expiresAt > now) {
      return cached.tier;
    }
  }

  try {
    const { data, error } = await admin.auth.admin.getUserById(cleanId);
    if (error || !data?.user) {
      return null;
    }
    const tier = resolveUserPlanTier(
      data.user.email,
      (data.user.app_metadata ?? undefined) as Record<string, unknown> | undefined,
    );
    if (externalServerOwnerPlanCache.size >= EXTERNAL_SERVER_CACHE_MAX_ENTRIES) {
      const oldestKey = externalServerOwnerPlanCache.keys().next().value;
      if (oldestKey) externalServerOwnerPlanCache.delete(oldestKey);
    }
    externalServerOwnerPlanCache.set(cleanId, {
      tier,
      expiresAt: now + EXTERNAL_SERVER_STATUS_TTL_MS,
    });
    registerUserPlanTier(cleanId, tier);
    return tier;
  } catch {
    return null;
  }
}

export function invalidateExternalServerStatusCacheForKeyHashes(
  keyHashes: string[],
): void {
  for (const rawHash of keyHashes) {
    const normalized = rawHash.trim();
    if (!normalized) continue;
    externalServerStatusCache.delete(normalized);
  }
}

export async function invalidateUserServiceRuntimeCaches(
  userId: string,
): Promise<void> {
  const cleanUserId = (userId || '').trim();
  if (!cleanUserId) return;

  externalServerOwnerPlanCache.delete(cleanUserId);

  const ownedServiceIds: string[] = [];
  const ownedSlugs: string[] = [];
  const ownedKeyHashes: string[] = [];

  const admin = getSupabaseAdminClient();
  if (admin) {
    try {
      const [{ data: srvRows }, { data: keyRows }] = await Promise.all([
        admin
          .from('servicios')
          .select('id, public_slug')
          .eq('user_id', cleanUserId),
        admin
          .from('servicio_api_keys')
          .select('key_hash')
          .eq('user_id', cleanUserId),
      ]);

      for (const srv of srvRows ?? []) {
        if (typeof srv.id === 'string' && srv.id.trim()) {
          ownedServiceIds.push(srv.id.trim());
        }
        if (typeof srv.public_slug === 'string' && srv.public_slug.trim()) {
          ownedSlugs.push(srv.public_slug.trim());
        }
      }
      for (const keyRow of keyRows ?? []) {
        if (typeof keyRow.key_hash === 'string' && keyRow.key_hash.trim()) {
          ownedKeyHashes.push(keyRow.key_hash.trim());
        }
      }
    } catch {
      // Non-fatal: still clear in-memory caches for any known entries below
    }
  }

  invalidateExternalServerStatusCacheForKeyHashes(ownedKeyHashes);
  for (const slug of ownedSlugs) {
    invalidateCoreCatalogCache({ slug });
  }
  for (const keyHash of ownedKeyHashes) {
    invalidateCoreCatalogCache({ keyHash });
  }
  clearUserPlanTierAndServiceCaches(cleanUserId, ownedServiceIds);
}

export function markExternalServerActiveForKeyHashes(
  keyHashes: string[],
  active = true,
): void {
  const expiresAt = Date.now() + EXTERNAL_SERVER_STATUS_TTL_MS;
  for (const rawHash of keyHashes) {
    const normalized = rawHash.trim();
    if (!normalized) continue;
    if (externalServerStatusCache.size >= EXTERNAL_SERVER_CACHE_MAX_ENTRIES) {
      const oldestKey = externalServerStatusCache.keys().next().value;
      if (oldestKey) externalServerStatusCache.delete(oldestKey);
    }
    externalServerStatusCache.set(normalized, {
      active,
      expiresAt: active ? Date.now() + 24 * 60 * 60 * 1000 : expiresAt,
    });
    if (active) {
      invalidateCoreCatalogCache({ keyHash: normalized });
    }
  }
}

function isServiceCoveredByExternalScope(options: {
  serviceScope: string;
  externalCreatedAt: string | null;
  serviceId: string;
  serviceCreatedAt: string | null;
}): boolean {
  const scope = (options.serviceScope || '').trim();
  if (!scope) return false;
  if (scope === 'all') return true;
  if (scope === 'new') {
    const extMs = options.externalCreatedAt
      ? Date.parse(options.externalCreatedAt)
      : NaN;
    const srvMs = options.serviceCreatedAt
      ? Date.parse(options.serviceCreatedAt)
      : NaN;
    if (!Number.isFinite(extMs) || !Number.isFinite(srvMs)) {
      return false;
    }
    return srvMs >= extMs;
  }
  return options.serviceId === scope;
}

async function checkExternalServerSelectiveWithAdmin(
  admin: SupabaseClient,
  keyHash: string,
): Promise<boolean | null> {
  try {
    const { data: keyRow, error: keyErr } = await admin
      .from('servicio_api_keys')
      .select('servicio_id, user_id')
      .eq('key_hash', keyHash)
      .eq('is_active', true)
      .maybeSingle();

    if (keyErr) return null;
    if (!keyRow || typeof keyRow.servicio_id !== 'string') return false;

    const { data: srvRow, error: srvErr } = await admin
      .from('servicios')
      .select('id, user_id, created_at')
      .eq('id', keyRow.servicio_id)
      .maybeSingle();

    if (srvErr) return null;
    if (!srvRow) return false;

    const ownerUserId =
      (typeof keyRow.user_id === 'string' && keyRow.user_id) ||
      (typeof srvRow.user_id === 'string' && srvRow.user_id) ||
      '';
    if (!ownerUserId) return false;

    const ownerTier = await resolveLiveOwnerPlanTierWithAdmin(admin, ownerUserId);
    if (ownerTier === 'free') {
      return false;
    }

    const { data: extRow, error: extErr } = await admin
      .from('servidores_externos')
      .select('service_scope, auto_sync_enabled, created_at')
      .eq('user_id', ownerUserId)
      .maybeSingle();

    if (extErr) return null;
    if (!extRow || !extRow.auto_sync_enabled) return false;

    return isServiceCoveredByExternalScope({
      serviceScope:
        typeof extRow.service_scope === 'string' ? extRow.service_scope : '',
      externalCreatedAt:
        typeof extRow.created_at === 'string' ? extRow.created_at : null,
      serviceId: String(srvRow.id),
      serviceCreatedAt:
        typeof srvRow.created_at === 'string' ? srvRow.created_at : null,
    });
  } catch {
    return null;
  }
}

async function isExternalServerActiveForKeyHash(
  supabase: SupabaseClient,
  keyHash: string,
): Promise<boolean> {
  const now = Date.now();
  const cached = externalServerStatusCache.get(keyHash);
  if (cached && cached.expiresAt > now) {
    return cached.active;
  }

  const inFlight = inFlightExternalServerChecks.get(keyHash);
  if (inFlight) {
    return inFlight;
  }

  const task = (async (): Promise<boolean> => {
    let isActive = false;
    let resolved = false;

    const admin = getSupabaseAdminClient();
    if (admin) {
      const adminCheck = await checkExternalServerSelectiveWithAdmin(admin, keyHash);
      if (typeof adminCheck === 'boolean') {
        isActive = adminCheck;
        resolved = true;
      }
    }

    if (!resolved) {
      try {
        const { data, error } = await supabase.rpc(
          'check_external_server_by_key_hash',
          { p_key_hash: keyHash },
        );
        if (error) {
          // Gracefully allow until servidores_externos SQL migration is executed
          return false;
        }
        isActive = data === true;
      } catch {
        return false;
      }
    }

    if (externalServerStatusCache.size >= EXTERNAL_SERVER_CACHE_MAX_ENTRIES) {
      const oldestKey = externalServerStatusCache.keys().next().value;
      if (oldestKey) externalServerStatusCache.delete(oldestKey);
    }
    externalServerStatusCache.set(keyHash, {
      active: isActive,
      expiresAt: Date.now() + EXTERNAL_SERVER_STATUS_TTL_MS,
    });
    return isActive;
  })().finally(() => {
    inFlightExternalServerChecks.delete(keyHash);
  });

  inFlightExternalServerChecks.set(keyHash, task);
  return task;
}

export function invalidateCoreCatalogCache(filter?: {
  slug?: string;
  keyHash?: string;
}): void {
  if (!filter || (!filter.slug && !filter.keyHash)) {
    coreCatalogCache.clear();
    return;
  }
  const targetSlug = filter.slug?.trim().toLowerCase();
  const targetKeyHash = filter.keyHash?.trim();

  for (const [cacheKey, entry] of coreCatalogCache.entries()) {
    if (
      (targetKeyHash && entry.keyHash === targetKeyHash) ||
      (targetSlug && entry.slug === targetSlug)
    ) {
      coreCatalogCache.delete(cacheKey);
    }
  }
}

export const SEARCH_LINK_CORE_NAME = 'Search Link Core';
export const SEARCH_LINK_CORE_VERSION = '1.0';

function cleanEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '').trim();
}

function normalizeSupabaseUrl(raw: string | undefined): string {
  let cleaned = cleanEnv(raw).replace(/^(?:VITE_)?SUPABASE_URL\s*=\s*/i, '').trim();
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned) && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to default below
  }
  return '';
}

function normalizeSupabaseKey(raw: string | undefined): string {
  return cleanEnv(raw)
    .replace(/^(?:VITE_)?SUPABASE_(?:PUBLISHABLE|ANON)_KEY\s*=\s*/i, '')
    .trim();
}

export function getSupabaseServerConfig(): { url: string; key: string } {
  const url =
    normalizeSupabaseUrl(process.env.SUPABASE_URL) ||
    normalizeSupabaseUrl(process.env.VITE_SUPABASE_URL) ||
    DEFAULT_SUPABASE_URL;
  const key =
    normalizeSupabaseKey(process.env.SUPABASE_PUBLISHABLE_KEY) ||
    normalizeSupabaseKey(process.env.SUPABASE_ANON_KEY) ||
    normalizeSupabaseKey(process.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
    DEFAULT_SUPABASE_PUBLISHABLE_KEY;

  return { url, key };
}

let cachedAdminClient: SupabaseClient | null = null;
let cachedAdminSignature = '';

export function getSupabaseServerClient(): SupabaseClient | null {
  if (cachedServerClient) return cachedServerClient;
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key) return null;

  cachedServerClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedServerClient;
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const { url } = getSupabaseServerConfig();
  const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY)
    .replace(/^SUPABASE_SERVICE_ROLE_KEY\s*=\s*/i, '')
    .trim();
  if (!url || !serviceRoleKey || /^TU_/i.test(serviceRoleKey)) return null;
  const sig = `${url}:${serviceRoleKey.slice(0, 16)}`;
  if (!cachedAdminClient || cachedAdminSignature !== sig) {
    cachedAdminClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedAdminSignature = sig;
  }
  return cachedAdminClient;
}

export function getPrivilegedSupabaseServerClient(): SupabaseClient | null {
  return getSupabaseAdminClient() ?? getSupabaseServerClient();
}

export interface SearchLinkCoreProduct {
  id: string;
  nombre: string;
  categoria: string;
  subcategoria: string;
  descripcion: string;
  imagen_url: string;
  url: string;
  ahorro_porcentaje?: number;
}

export interface SearchLinkCoreResponse {
  system: string;
  version: string;
  organizacion: {
    nombre: string;
    logo_url: string | null;
  };
  servicio: {
    id: string;
    slug: string;
    nombre: string;
    origen: string;
    origen_url: string | null;
    creado_en: string;
  };
  filtros: {
    q: string | null;
    categoria: string | null;
    subcategoria: string | null;
    categorias_disponibles: string[];
    subcategorias_disponibles: string[];
  };
  paginacion: {
    total: number;
    devueltos: number;
    limit: number;
    offset: number;
  };
  total_productos: number;
  productos: SearchLinkCoreProduct[];
}

export interface PublicCatalogResult {
  total_productos: number;
  productos: Array<{
    nombre: string;
    categoria: string;
    subcategoria?: string;
    descripcion: string;
    url: string;
  }>;
  catalogos: Array<{
    id: string;
    titulo: string;
    tipo: string;
    origen_url: string | null;
    creado_en: string;
    items: Array<{
      nombre: string;
      categoria: string;
      subcategoria?: string;
      descripcion: string;
      url: string;
    }>;
  }>;
}

export interface SearchLinkCoreQueryInput {
  apiKey: string;
  slug?: string;
  query?: string;
  categoria?: string;
  subcategoria?: string;
  limit?: number;
  offset?: number;
  bypassExternalServerCheck?: boolean;
  enforceTrafficRules?: boolean;
  clientIp?: string | null;
  httpMethod?: string;
  signatureHeader?: string | null;
  timestampHeader?: string | null;
  rawBody?: string;
}

function sha256HexServer(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function getHeaderSingle(
  headers: IncomingHttpHeaders,
  name: string,
): string {
  const raw = headers[name.toLowerCase()];
  if (Array.isArray(raw)) return (raw[0] || '').trim();
  return typeof raw === 'string' ? raw.trim() : '';
}

function pickBodyString(
  body: Record<string, unknown> | null,
  keys: string[],
): string {
  if (!body) return '';
  for (const key of keys) {
    const val = body[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
}

function pickBodyNumber(
  body: Record<string, unknown> | null,
  keys: string[],
): number | null {
  if (!body) return null;
  for (const key of keys) {
    const val = body[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
    if (typeof val === 'string' && val.trim()) {
      const parsed = Number(val.trim());
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

export function extractCoreRequestParams(
  rawUrl: string | undefined,
  headers: IncomingHttpHeaders,
  slugOverride?: string,
  options?: {
    method?: string;
    body?: Record<string, unknown> | null;
    rawBody?: string;
  },
): SearchLinkCoreQueryInput {
  const rawAuth = getHeaderSingle(headers, 'authorization');
  const bearerKey = rawAuth.toLowerCase().startsWith('bearer ')
    ? rawAuth.slice(7).trim()
    : '';
  const headerKey = getHeaderSingle(headers, 'x-api-key');

  let parsedUrl: URL | null = null;
  try {
    parsedUrl = new URL(rawUrl || '/', 'http://localhost');
  } catch {
    parsedUrl = null;
  }

  const bodyObj = options?.body ?? null;
  const bodyKey = pickBodyString(bodyObj, ['key', 'apiKey', 'api_key']);
  const queryKey = (
    parsedUrl?.searchParams.get('key') ||
    parsedUrl?.searchParams.get('apiKey') ||
    parsedUrl?.searchParams.get('api_key') ||
    ''
  ).trim();

  const bodyLimit = pickBodyNumber(bodyObj, ['limit']);
  const rawLimit =
    bodyLimit !== null
      ? bodyLimit
      : Number(parsedUrl?.searchParams.get('limit') || '50');
  const bodyOffset = pickBodyNumber(bodyObj, ['offset']);
  const rawOffset =
    bodyOffset !== null
      ? bodyOffset
      : Number(parsedUrl?.searchParams.get('offset') || '0');

  const query = (
    pickBodyString(bodyObj, ['q', 'search', 'buscar']) ||
    parsedUrl?.searchParams.get('q') ||
    parsedUrl?.searchParams.get('search') ||
    parsedUrl?.searchParams.get('buscar') ||
    ''
  ).trim();

  const categoria = (
    pickBodyString(bodyObj, ['categoria', 'category']) ||
    parsedUrl?.searchParams.get('categoria') ||
    parsedUrl?.searchParams.get('category') ||
    ''
  ).trim();

  const subcategoria = (
    pickBodyString(bodyObj, ['subcategoria', 'subcategory']) ||
    parsedUrl?.searchParams.get('subcategoria') ||
    parsedUrl?.searchParams.get('subcategory') ||
    ''
  ).trim();

  const rawSlug = (
    slugOverride ||
    pickBodyString(bodyObj, ['slug', 'service']) ||
    parsedUrl?.searchParams.get('slug') ||
    parsedUrl?.searchParams.get('service') ||
    ''
  ).trim();

  return {
    apiKey: bearerKey || headerKey || bodyKey || queryKey,
    slug: rawSlug || undefined,
    query: query || undefined,
    categoria: categoria || undefined,
    subcategoria: subcategoria || undefined,
    limit: Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100)
      : 50,
    offset: Number.isFinite(rawOffset)
      ? Math.max(Math.trunc(rawOffset), 0)
      : 0,
    httpMethod: (options?.method || 'GET').toUpperCase(),
    signatureHeader:
      getHeaderSingle(headers, 'x-searchlink-signature') ||
      getHeaderSingle(headers, 'x-searchlink-secret') ||
      getHeaderSingle(headers, 'x-quick-security-secret') ||
      null,
    timestampHeader: getHeaderSingle(headers, 'x-searchlink-timestamp') || null,
    rawBody: options?.rawBody ?? '',
  };
}

const inFlightRuleHydrations = new Map<string, Promise<void>>();

async function ensureServiceTrafficRuleHydrated(
  supabase: SupabaseClient,
  keyHash: string,
): Promise<void> {
  if (!keyHash || hasFreshKeyHashTrafficHydration(keyHash)) {
    return;
  }

  const existingPromise = inFlightRuleHydrations.get(keyHash);
  if (existingPromise) {
    await existingPromise;
    return;
  }

  const hydrationPromise = (async () => {
    try {
      const { data, error } = await supabase.rpc(
        'get_service_traffic_limits_by_key_hash',
        { p_key_hash: keyHash },
      );

    if (!error) {
      if (data && typeof data === 'object') {
        const row = data as Record<string, unknown>;
        const servicioId =
          typeof row.servicio_id === 'string' ? row.servicio_id.trim() : '';
        if (servicioId) {
          registerKeyHashServiceScope(keyHash, servicioId);

          const rawPlan =
            typeof row.plan_tier === 'string' ? row.plan_tier.trim() : '';
          const sqlPlanTier: PlanTier | undefined = isPlanTier(rawPlan)
            ? rawPlan
            : undefined;
          let resolvedOwnerUid = resolveServiceOwnerUserId(servicioId) || '';
          let effectivePlanTier: PlanTier | undefined = sqlPlanTier;

          const adminForOwner = getSupabaseAdminClient();
          if (adminForOwner) {
            if (!resolvedOwnerUid) {
              const { data: srvOwnerRow } = await adminForOwner
                .from('servicios')
                .select('user_id, nombre, public_slug')
                .eq('id', servicioId)
                .maybeSingle();
              if (srvOwnerRow && typeof srvOwnerRow.user_id === 'string') {
                resolvedOwnerUid = srvOwnerRow.user_id.trim();
                registerServiceMetadata(servicioId, {
                  userId: resolvedOwnerUid,
                  name:
                    typeof srvOwnerRow.nombre === 'string'
                      ? srvOwnerRow.nombre
                      : undefined,
                  slug:
                    typeof srvOwnerRow.public_slug === 'string'
                      ? srvOwnerRow.public_slug
                      : undefined,
                });
              }
            }
            if (resolvedOwnerUid) {
              const liveTier = await resolveLiveOwnerPlanTierWithAdmin(
                adminForOwner,
                resolvedOwnerUid,
                { bypassCache: true },
              );
              if (liveTier) {
                effectivePlanTier = liveTier;
              }
            }
          }

          if (!effectivePlanTier && resolvedOwnerUid) {
            effectivePlanTier = resolveCachedUserPlanTier(resolvedOwnerUid) ?? undefined;
          }

          if (effectivePlanTier) {
            registerServicePlanTier(
              servicioId,
              effectivePlanTier,
              resolvedOwnerUid || undefined,
            );
          }

          if (row.has_rule === true) {
            hydrateServiceTrafficLimitRuleFromDb({
              serviceId: servicioId,
              userId: resolvedOwnerUid || undefined,
              planTier: effectivePlanTier ?? resolveServicePlanTier(servicioId),
              perMinuteLimit: Number(row.per_minute_limit),
              perHourLimit: Number(row.per_hour_limit),
              dailyLimit: Number(row.daily_limit),
              antiBurstEnabled: row.anti_burst_enabled === true,
              quickSecuritySecret:
                typeof row.quick_security_secret === 'string'
                  ? row.quick_security_secret
                  : undefined,
              quickSecurityEnabled: row.quick_security_enabled === true,
              isSuspended: row.is_suspended === true,
              suspendedUntil:
                typeof row.suspended_until === 'string'
                  ? row.suspended_until
                  : null,
              suspendMessage:
                typeof row.suspend_message === 'string'
                  ? row.suspend_message
                  : '',
              updatedAt:
                typeof row.updated_at === 'string' ? row.updated_at : '',
            });
          } else {
            syncServiceSuspensionFromDb({
              serviceId: servicioId,
              isSuspended: row.is_suspended === true,
              suspendedUntil:
                typeof row.suspended_until === 'string'
                  ? row.suspended_until
                  : null,
              suspendMessage:
                typeof row.suspend_message === 'string'
                  ? row.suspend_message
                  : '',
            });
          }

          markKeyHashRuleHydrated(keyHash, servicioId);

          if (!resolveServiceOwnerUserId(servicioId)) {
            const admin = getSupabaseAdminClient();
            if (admin) {
              const [{ data: srvRow }, { data: keyRows }] = await Promise.all([
                admin
                  .from('servicios')
                  .select('user_id, nombre, public_slug')
                  .eq('id', servicioId)
                  .maybeSingle(),
                admin
                  .from('servicio_api_keys')
                  .select('requests_count')
                  .eq('servicio_id', servicioId),
              ]);
              const ownerUid =
                srvRow && typeof srvRow.user_id === 'string'
                  ? srvRow.user_id.trim()
                  : '';
              if (ownerUid || srvRow) {
                registerServiceMetadata(servicioId, {
                  userId: ownerUid,
                  name:
                    srvRow && typeof srvRow.nombre === 'string'
                      ? srvRow.nombre
                      : undefined,
                  slug:
                    srvRow && typeof srvRow.public_slug === 'string'
                      ? srvRow.public_slug
                      : undefined,
                });
              }
              const priorCount = Array.isArray(keyRows)
                ? keyRows.reduce(
                    (sum, k) => sum + (Number(k.requests_count) || 0),
                    0,
                  )
                : 0;
              if (priorCount > 0) {
                markServiceAlreadyHadRequests(servicioId);
              }
            }
          }
        }
      }
      return;
    }

    // Fallback when RPC hasn't been deployed yet, if admin client is configured
    const admin = getSupabaseAdminClient();
    if (!admin) return;

    const { data: keyRow } = await admin
      .from('servicio_api_keys')
      .select('servicio_id, user_id')
      .eq('key_hash', keyHash)
      .eq('is_active', true)
      .maybeSingle();

    const servicioId =
      keyRow && typeof keyRow.servicio_id === 'string'
        ? keyRow.servicio_id.trim()
        : '';
    if (!servicioId) return;

    registerKeyHashServiceScope(keyHash, servicioId);

    const [{ data: srvRow }, { data: limitRow }] = await Promise.all([
      admin
        .from('servicios')
        .select('user_id, is_active, nombre, public_slug')
        .eq('id', servicioId)
        .maybeSingle(),
      admin
        .from('servicio_limites')
        .select(
          'user_id, per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled, is_suspended, suspended_until, suspend_message, updated_at',
        )
        .eq('servicio_id', servicioId)
        .maybeSingle(),
    ]);

    if (srvRow && srvRow.is_active === false) return;

    const ownerUserId =
      (keyRow && typeof keyRow.user_id === 'string' && keyRow.user_id) ||
      (srvRow && typeof srvRow.user_id === 'string' && srvRow.user_id) ||
      '';
    if (ownerUserId || srvRow) {
      registerServiceMetadata(servicioId, {
        userId: ownerUserId,
        name:
          srvRow && typeof srvRow.nombre === 'string' ? srvRow.nombre : undefined,
        slug:
          srvRow && typeof srvRow.public_slug === 'string'
            ? srvRow.public_slug
            : undefined,
      });
    }

    let resolvedTier: PlanTier | undefined;
    if (ownerUserId) {
      const { data: userRes } = await admin.auth.admin.getUserById(ownerUserId);
      if (userRes?.user) {
        resolvedTier = resolveUserPlanTier(
          userRes.user.email,
          userRes.user.app_metadata as Record<string, unknown> | undefined,
        );
        registerServicePlanTier(servicioId, resolvedTier, ownerUserId);
      }
    }

    if (limitRow) {
      hydrateServiceTrafficLimitRuleFromDb({
        serviceId: servicioId,
        userId:
          typeof limitRow.user_id === 'string' ? limitRow.user_id : ownerUserId,
        planTier: resolvedTier ?? resolveServicePlanTier(servicioId),
        perMinuteLimit: Number(limitRow.per_minute_limit),
        perHourLimit: Number(limitRow.per_hour_limit),
        dailyLimit: Number(limitRow.daily_limit),
        antiBurstEnabled: limitRow.anti_burst_enabled === true,
        quickSecuritySecret:
          typeof limitRow.quick_security_secret === 'string'
            ? limitRow.quick_security_secret
            : undefined,
        quickSecurityEnabled: limitRow.quick_security_enabled === true,
        isSuspended: limitRow.is_suspended === true,
        suspendedUntil:
          typeof limitRow.suspended_until === 'string'
            ? limitRow.suspended_until
            : null,
        suspendMessage:
          typeof limitRow.suspend_message === 'string'
            ? limitRow.suspend_message
            : '',
        updatedAt:
          typeof limitRow.updated_at === 'string' ? limitRow.updated_at : '',
      });
    }

      markKeyHashRuleHydrated(keyHash, servicioId);
    } catch {
      // Non-fatal fallback if servicio_limites.sql hasn't been executed yet
    } finally {
      inFlightRuleHydrations.delete(keyHash);
    }
  })();

  inFlightRuleHydrations.set(keyHash, hydrationPromise);
  await hydrationPromise;
}

async function armQuickSecurityInSupabase(
  supabase: SupabaseClient,
  keyHash: string,
  serviceId?: string,
): Promise<void> {
  const armedScope = markQuickSecurityEnabledForKeyHash(keyHash) || serviceId;
  if (armedScope) {
    invalidateServiceLimitHydrationCache(armedScope);
    const ownerId = resolveServiceOwnerUserId(armedScope);
    const meta = resolveServiceMetadata(armedScope);
    if (ownerId) {
      pushServerNotification({
        userId: ownerId,
        category: 'traffic_quick_security',
        dedupeKey: `quick_sec_armed:${armedScope}`,
        dedupeCooldownMs: 24 * 60 * 60 * 1000,
        meta: {
          serviceId: armedScope,
          serviceName: meta.serviceName,
          serviceSlug: meta.serviceSlug,
        },
      });
    }
  }

  try {
    const { error } = await supabase.rpc('arm_service_quick_security_by_key_hash', {
      p_key_hash: keyHash,
    });
    if (!error) return;
  } catch {
    // Fall back to admin client if available
  }

  const admin = getSupabaseAdminClient();
  if (!admin || !armedScope) return;
  if (resolveServicePlanTier(armedScope) === 'free') return;
  try {
    const { data: updatedRows } = await admin
      .from('servicio_limites')
      .update({ quick_security_enabled: true })
      .eq('servicio_id', armedScope)
      .select('servicio_id');

    if (!updatedRows || updatedRows.length === 0) {
      const ownerId = resolveServiceOwnerUserId(armedScope);
      if (ownerId) {
        const tier = resolveServicePlanTier(armedScope);
        const currentRule = getServiceTrafficLimitRule(armedScope, ownerId, tier);
        await admin.from('servicio_limites').upsert(
          {
            servicio_id: armedScope,
            user_id: ownerId,
            per_minute_limit: currentRule.perMinuteLimit,
            per_hour_limit: currentRule.perHourLimit,
            daily_limit: currentRule.dailyLimit,
            anti_burst_enabled: currentRule.antiBurstEnabled,
            quick_security_secret: currentRule.quickSecuritySecret,
            quick_security_enabled: tier !== 'free',
          },
          { onConflict: 'servicio_id' },
        );
      }
    }
  } catch {
    // Non-fatal fallback
  }
}

type DbTrafficConsumeResult =
  | { handled: false }
  | {
      handled: true;
      validKey: boolean;
      allowed: boolean;
      status?: number;
      retryAfterSeconds?: number;
      error?: string;
    };

let consumeTrafficSupportsQuerySig: boolean | null = null;
let consumeTrafficRetryCheckAt = 0;

async function consumeServiceTrafficInSupabase(
  supabase: SupabaseClient,
  keyHash: string,
  enforceLimits: boolean,
  querySignature = '',
): Promise<DbTrafficConsumeResult> {
  try {
    const now = Date.now();
    const shouldTryQuerySig =
      consumeTrafficSupportsQuerySig !== false || now >= consumeTrafficRetryCheckAt;

    let { data, error } = await supabase.rpc(
      'consume_service_traffic_by_key_hash',
      shouldTryQuerySig
        ? {
            p_key_hash: keyHash,
            p_enforce_limits: enforceLimits,
            p_query_signature: querySignature,
          }
        : {
            p_key_hash: keyHash,
            p_enforce_limits: enforceLimits,
          },
    );

    if (
      error &&
      shouldTryQuerySig &&
      (error.code === 'PGRST202' ||
        error.message?.includes('consume_service_traffic_by_key_hash'))
    ) {
      consumeTrafficSupportsQuerySig = false;
      consumeTrafficRetryCheckAt = now + 60_000;
      const legacyRes = await supabase.rpc('consume_service_traffic_by_key_hash', {
        p_key_hash: keyHash,
        p_enforce_limits: enforceLimits,
      });
      data = legacyRes.data;
      error = legacyRes.error;
    } else if (!error && shouldTryQuerySig) {
      consumeTrafficSupportsQuerySig = true;
    }

    if (error || !data || typeof data !== 'object') {
      if (error) {
        console.error(
          '[SearchLink] consume_service_traffic_by_key_hash error:',
          error.code || 'unknown',
          error.message,
        );
      }
      return { handled: false };
    }

    const row = data as Record<string, unknown>;
    if (row.valid_key === false) {
      invalidateCoreCatalogCache({ keyHash });
      return { handled: true, validKey: false, allowed: true };
    }

    const servicioId =
      typeof row.servicio_id === 'string' ? row.servicio_id.trim() : '';
    const rawPlan =
      typeof row.plan_tier === 'string' ? row.plan_tier.trim() : '';
    if (servicioId) {
      registerKeyHashServiceScope(keyHash, servicioId);
      const cachedOwnerId = resolveServiceOwnerUserId(servicioId);
      const freshHydrated = hasFreshKeyHashTrafficHydration(keyHash);
      const cachedOwnerTier =
        freshHydrated && cachedOwnerId
          ? resolveCachedUserPlanTier(cachedOwnerId)
          : null;
      if (cachedOwnerTier) {
        registerServicePlanTier(servicioId, cachedOwnerTier, cachedOwnerId || undefined);
      } else if (isPlanTier(rawPlan)) {
        registerServicePlanTier(servicioId, rawPlan, cachedOwnerId || undefined);
      }
      if (typeof row.anti_burst_enabled === 'boolean') {
        syncAntiBurstEnabledFromDb(servicioId, row.anti_burst_enabled);
      }
      if (typeof row.is_suspended === 'boolean') {
        syncServiceSuspensionFromDb({
          serviceId: servicioId,
          isSuspended: row.is_suspended,
          suspendedUntil:
            typeof row.suspended_until === 'string' ? row.suspended_until : null,
          suspendMessage:
            typeof row.suspend_message === 'string' ? row.suspend_message : '',
        });
      }
      syncWindowCountersFromDb({
        serviceId: servicioId,
        usedMinute:
          typeof row.used_minute === 'number' ? row.used_minute : undefined,
        usedHour: typeof row.used_hour === 'number' ? row.used_hour : undefined,
        usedDay: typeof row.used_day === 'number' ? row.used_day : undefined,
        usedMonth:
          typeof row.used_month === 'number' ? row.used_month : undefined,
      });
    }

    if (row.allowed === false) {
      const status = typeof row.status === 'number' ? row.status : 429;
      const retryAfter =
        typeof row.retry_after_seconds === 'number' &&
        Number.isFinite(row.retry_after_seconds) &&
        row.retry_after_seconds > 0
          ? Math.trunc(row.retry_after_seconds)
          : undefined;
      if (servicioId && status !== 503 && retryAfter && retryAfter >= 10) {
        syncAntiBurstCooldownFromDb(servicioId, retryAfter);
      }
      const errorMessage =
        typeof row.error === 'string' && row.error.trim()
          ? row.error
          : status === 503
            ? 'Servicio suspendido temporalmente por el propietario.'
            : 'Límite de tráfico alcanzado.';

      if (enforceLimits && servicioId) {
        const ownerId = resolveServiceOwnerUserId(servicioId);
        const meta = resolveServiceMetadata(servicioId);
        if (ownerId) {
          const kind = classifyTrafficRejectionMessage(errorMessage, status);
          const nowIso = new Date().toISOString();
          if (kind === 'month') {
            pushServerNotification({
              userId: ownerId,
              category: 'traffic_limit_month',
              dedupeKey: `limit_month:${servicioId}:${nowIso.slice(0, 7)}`,
              dedupeCooldownMs: 12 * 60 * 60 * 1000,
              meta: {
                serviceId: servicioId,
                serviceName: meta.serviceName,
                serviceSlug: meta.serviceSlug,
                limitValue:
                  typeof row.limit_month === 'number' ? row.limit_month : undefined,
              },
            });
          } else if (kind === 'day') {
            pushServerNotification({
              userId: ownerId,
              category: 'traffic_limit_day',
              dedupeKey: `limit_day:${servicioId}:${nowIso.slice(0, 10)}`,
              dedupeCooldownMs: 6 * 60 * 60 * 1000,
              meta: {
                serviceId: servicioId,
                serviceName: meta.serviceName,
                serviceSlug: meta.serviceSlug,
              },
            });
          } else if (kind === 'hour') {
            pushServerNotification({
              userId: ownerId,
              category: 'traffic_limit_hour',
              dedupeKey: `limit_hour:${servicioId}:${nowIso.slice(0, 13)}`,
              dedupeCooldownMs: 55 * 60 * 1000,
              meta: {
                serviceId: servicioId,
                serviceName: meta.serviceName,
                serviceSlug: meta.serviceSlug,
              },
            });
          } else if (kind === 'burst_speed' || kind === 'burst_loop') {
            reportAntiBurstDetected({
              userId: ownerId,
              serviceId: servicioId,
              serviceName: meta.serviceName,
              serviceSlug: meta.serviceSlug,
              decision: kind === 'burst_loop' ? 'identical_loop' : 'speed_pause',
            });
          } else if (kind === 'burst_cooldown') {
            reportAntiBurstPersisted({
              userId: ownerId,
              serviceId: servicioId,
              serviceName: meta.serviceName,
              serviceSlug: meta.serviceSlug,
              cooldownSeconds: retryAfter,
            });
          }
          // NOTE: kind === 'minute' is intentionally ignored (no per-minute notifications).
        }
      }

      return {
        handled: true,
        validKey: true,
        allowed: false,
        status,
        retryAfterSeconds: retryAfter,
        error: errorMessage,
      };
    }

    if (enforceLimits && servicioId) {
      const usedMonth =
        typeof row.used_month === 'number' ? Math.trunc(row.used_month) : undefined;
      const usedDay =
        typeof row.used_day === 'number' ? Math.trunc(row.used_day) : undefined;
      const usedHour =
        typeof row.used_hour === 'number' ? Math.trunc(row.used_hour) : undefined;
      if (usedMonth === 1 && usedDay === 1 && usedHour === 1) {
        const ownerId = resolveServiceOwnerUserId(servicioId);
        const meta = resolveServiceMetadata(servicioId);
        if (ownerId) {
          notifyServiceFirstApiRequestOnce({
            userId: ownerId,
            serviceId: servicioId,
            serviceName: meta.serviceName,
            serviceSlug: meta.serviceSlug,
          });
        }
      } else if (usedMonth && usedMonth > 1) {
        markServiceAlreadyHadRequests(servicioId);
      }
    }

    return {
      handled: true,
      validKey: true,
      allowed: true,
    };
  } catch (err) {
    console.error('[SearchLink] consumeServiceTrafficInSupabase exception:', err);
    return { handled: false };
  }
}

async function recordServiceApiKeyCacheHitInSupabase(
  supabase: SupabaseClient,
  keyHash: string,
): Promise<void> {
  if (!keyHash) return;
  try {
    const { data, error } = await supabase.rpc(
      'record_service_api_key_hit_by_key_hash',
      { p_key_hash: keyHash },
    );
    if (!error && data === false) {
      invalidateCoreCatalogCache({ keyHash });
    }
  } catch {
    // Gracefully ignore if SQL migration has not been applied yet
  }
}

export async function resolveSearchLinkCoreEndpoint(
  params: SearchLinkCoreQueryInput,
): Promise<
  | {
      ok: true;
      data: SearchLinkCoreResponse | PublicCatalogResult;
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  if (params.enforceTrafficRules) {
    const ipBlock = checkUnauthorizedIpBlock(params.clientIp);
    if (ipBlock.blocked) {
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: ipBlock.retryAfterSeconds,
        error: ipBlock.error,
      };
    }
  }

  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    if (params.enforceTrafficRules) {
      recordUnauthorizedIpAttempt(params.clientIp);
    }
    return {
      ok: false,
      status: 401,
      error:
        'Falta la API Key de BotVex API. Envíala en ?key=tu_llave, header x-api-key o Authorization: Bearer tu_llave.',
    };
  }

  const supabase = getPrivilegedSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      status: 500,
      error: 'Faltan SUPABASE_URL o SUPABASE_PUBLISHABLE_KEY en el servidor.',
    };
  }

  const keyHash = sha256HexServer(trimmedKey);
  if (!params.bypassExternalServerCheck) {
    const externalActive = await isExternalServerActiveForKeyHash(
      supabase,
      keyHash,
    );
    if (externalActive) {
      invalidateCoreCatalogCache({ keyHash });
      return {
        ok: false,
        status: 403,
        error:
          'Este servicio está conectado a un servidor externo. Las peticiones de catálogo deben realizarse directamente a tu propio servidor.',
      };
    }
  }

  let trafficConsumedByDbRpc = false;

  if (params.enforceTrafficRules) {
    await ensureServiceTrafficRuleHydrated(supabase, keyHash);

    const suspendedCheck = checkServiceSuspensionInMemory(keyHash);
    if (suspendedCheck.suspended) {
      return {
        ok: false,
        status: 503,
        retryAfterSeconds: suspendedCheck.retryAfterSeconds,
        error: suspendedCheck.error,
      };
    }

    const sigCheck = verifyQuickSecuritySignature({
      keyHash,
      httpMethod: params.httpMethod,
      signatureHeader: params.signatureHeader,
      timestampHeader: params.timestampHeader,
      rawBody: params.rawBody,
      enforceTrafficRules: true,
    });
    if (!sigCheck.allowed) {
      recordUnauthorizedIpAttempt(params.clientIp);
      return {
        ok: false,
        status: sigCheck.status,
        error: sigCheck.error,
      };
    }
    if (sigCheck.shouldArm) {
      await armQuickSecurityInSupabase(supabase, keyHash, sigCheck.serviceId);
    }

    const activeCooldown = checkAntiBurstCooldownOnly(keyHash);
    if (activeCooldown.blocked) {
      return {
        ok: false,
        status: activeCooldown.status,
        retryAfterSeconds: activeCooldown.retryAfterSeconds,
        error: activeCooldown.error,
      };
    }

    const dbTraffic = await consumeServiceTrafficInSupabase(
      supabase,
      keyHash,
      true,
      buildAntiBurstQuerySignature({
        slug: params.slug,
        query: params.query,
        categoria: params.categoria,
        subcategoria: params.subcategoria,
      }),
    );
    if (dbTraffic.handled) {
      if (!dbTraffic.allowed) {
        const dbStatus = dbTraffic.status ?? 429;
        if (dbStatus !== 503) {
          recordServiceRateLimitStrike(keyHash);
        }
        return {
          ok: false,
          status: dbStatus,
          retryAfterSeconds: dbTraffic.retryAfterSeconds,
          error: dbTraffic.error || 'Límite de tráfico alcanzado.',
        };
      }
      if (dbTraffic.validKey) {
        trafficConsumedByDbRpc = true;
      }
    } else {
      const antiBurst = checkAndRecordAntiBurstProtection({
        keyHash,
        slug: params.slug,
        query: params.query,
        categoria: params.categoria,
        subcategoria: params.subcategoria,
        enforceTrafficRules: true,
      });
      if (!antiBurst.allowed) {
        return {
          ok: false,
          status: antiBurst.status,
          retryAfterSeconds: antiBurst.retryAfterSeconds,
          error: antiBurst.error,
        };
      }

      const preCheck = checkPreResolutionServiceTraffic({
        keyHash,
        httpMethod: params.httpMethod,
        signatureHeader: params.signatureHeader,
        timestampHeader: params.timestampHeader,
        rawBody: params.rawBody,
        enforceTrafficRules: params.enforceTrafficRules,
      });
      if (!preCheck.allowed) {
        if (preCheck.status !== 503) {
          recordServiceRateLimitStrike(keyHash);
        }
        return {
          ok: false,
          status: preCheck.status,
          retryAfterSeconds: preCheck.retryAfterSeconds,
          error: preCheck.error,
        };
      }
    }
  }

  const safeSlug = params.slug?.trim() || '';
  const safeQuery = params.query?.trim() || '';
  const safeCategoria = params.categoria?.trim() || '';
  const safeSubcategoria = params.subcategoria?.trim() || '';
  const safeLimit =
    typeof params.limit === 'number' && Number.isFinite(params.limit)
      ? Math.min(Math.max(Math.trunc(params.limit), 1), 100)
      : 50;
  const safeOffset =
    typeof params.offset === 'number' && Number.isFinite(params.offset)
      ? Math.max(Math.trunc(params.offset), 0)
      : 0;

  const cacheKey = `${keyHash}|${safeSlug.toLowerCase()}|${safeQuery.toLowerCase()}|${safeCategoria.toLowerCase()}|${safeSubcategoria.toLowerCase()}|${safeLimit}|${safeOffset}`;
  const now = Date.now();
  const cached = coreCatalogCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    if (!trafficConsumedByDbRpc) {
      const traffic = checkAndConsumeServiceTraffic({
        scopeId: cached.scopeId,
        keyHash,
        httpMethod: params.httpMethod,
        signatureHeader: params.signatureHeader,
        timestampHeader: params.timestampHeader,
        rawBody: params.rawBody,
        enforceTrafficRules: params.enforceTrafficRules,
      });
      if (!traffic.allowed) {
        return {
          ok: false,
          status: traffic.status,
          retryAfterSeconds: traffic.retryAfterSeconds,
          error: traffic.error,
        };
      }
    }
    void recordServiceApiKeyCacheHitInSupabase(supabase, keyHash);
    return {
      ok: true,
      data: cached.data,
    };
  }
  if (cached) {
    coreCatalogCache.delete(cacheKey);
  }

  const { data, error } = await supabase.rpc('search_link_core_resolve', {
    p_key_hash: keyHash,
    p_slug: safeSlug || null,
    p_query: safeQuery || null,
    p_categoria: safeCategoria || null,
    p_limit: safeLimit,
    p_offset: safeOffset,
    p_subcategoria: safeSubcategoria || null,
  });

  if (error) {
    const isMissingCoreRpc =
      error.code === 'PGRST202' ||
      error.message.includes('search_link_core_resolve');

    if (isMissingCoreRpc && !params.slug) {
      // Optional backward compatibility with legacy get_catalog_by_api_key if present
      const legacy = await fetchCatalogByApiKey(trimmedKey);
      if (legacy.ok) {
        const legacyScope = `legacy:${keyHash.slice(0, 16)}`;
        const traffic = checkAndConsumeServiceTraffic({
          scopeId: legacyScope,
          keyHash,
          httpMethod: params.httpMethod,
          signatureHeader: params.signatureHeader,
          timestampHeader: params.timestampHeader,
          rawBody: params.rawBody,
          enforceTrafficRules: params.enforceTrafficRules,
        });
        if (!traffic.allowed) {
          return {
            ok: false,
            status: traffic.status,
            error: traffic.error,
          };
        }
        return legacy;
      }
    }

    return {
      ok: false,
      status: isMissingCoreRpc ? 503 : 500,
      error: isMissingCoreRpc
        ? 'El motor BotVex API no está disponible en este momento.'
        : 'Ocurrió un error interno al consultar el catálogo.',
    };
  }

  const record = data as
    | (SearchLinkCoreResponse & { error?: string; status?: number })
    | null;

  if (!record) {
    if (params.enforceTrafficRules) {
      recordUnauthorizedIpAttempt(params.clientIp);
    }
    return {
      ok: false,
      status: 401,
      error: 'API Key inválida, pausada o servicio no encontrado.',
    };
  }

  if (record.error) {
    if (
      params.enforceTrafficRules &&
      (record.status === 401 || record.status === 403 || !record.status)
    ) {
      recordUnauthorizedIpAttempt(params.clientIp);
    }
    return {
      ok: false,
      status: typeof record.status === 'number' ? record.status : 401,
      error: record.error,
    };
  }

  const catalogosList = (record as unknown as Partial<PublicCatalogResult>)
    .catalogos;
  const scopeId =
    record.servicio?.id ||
    (Array.isArray(catalogosList) && catalogosList[0]?.id) ||
    `key:${keyHash.slice(0, 16)}`;

  if (record.servicio?.id) {
    registerServiceMetadata(record.servicio.id, {
      name: record.servicio.nombre,
      slug: record.servicio.slug,
    });
    const admin = getSupabaseAdminClient();
    if (admin) {
      try {
        const { data: srvOwner } = await admin
          .from('servicios')
          .select('user_id')
          .eq('id', record.servicio.id)
          .maybeSingle();
        if (srvOwner && typeof srvOwner.user_id === 'string' && srvOwner.user_id) {
          registerServiceMetadata(record.servicio.id, {
            userId: srvOwner.user_id,
            name: record.servicio.nombre,
            slug: record.servicio.slug,
          });
          const { data: userRes } = await admin.auth.admin.getUserById(srvOwner.user_id);
          if (userRes?.user) {
            const resolvedTier = resolveUserPlanTier(
              userRes.user.email,
              userRes.user.app_metadata as Record<string, unknown> | undefined,
            );
            registerServicePlanTier(record.servicio.id, resolvedTier, srvOwner.user_id);
          }
        }
      } catch {
        // Ignore admin lookup errors gracefully
      }
    }
  }

  let carriedMonthlyApiHint = 0;
  try {
    const { data: ledgerApiCount, error: ledgerApiErr } = await supabase.rpc(
      'get_monthly_api_usage_by_key_hash',
      { p_key_hash: keyHash },
    );
    if (
      !ledgerApiErr &&
      typeof ledgerApiCount === 'number' &&
      Number.isFinite(ledgerApiCount)
    ) {
      carriedMonthlyApiHint = Math.max(0, Math.trunc(ledgerApiCount));
    }
  } catch {
    carriedMonthlyApiHint = 0;
  }

  if (!trafficConsumedByDbRpc) {
    const traffic = checkAndConsumeServiceTraffic({
      scopeId,
      keyHash,
      dbMonthlyRequestsHint: carriedMonthlyApiHint,
      httpMethod: params.httpMethod,
      signatureHeader: params.signatureHeader,
      timestampHeader: params.timestampHeader,
      rawBody: params.rawBody,
      enforceTrafficRules: params.enforceTrafficRules,
    });
    if (!traffic.allowed) {
      return {
        ok: false,
        status: traffic.status,
        retryAfterSeconds: traffic.retryAfterSeconds,
        error: traffic.error,
      };
    }
  }

  if (coreCatalogCache.size >= CORE_CATALOG_CACHE_MAX_ENTRIES) {
    const oldestKey = coreCatalogCache.keys().next().value;
    if (oldestKey) coreCatalogCache.delete(oldestKey);
  }
  coreCatalogCache.set(cacheKey, {
    expiresAt: now + CORE_CATALOG_CACHE_TTL_MS,
    keyHash,
    slug: (record.servicio?.slug || safeSlug).toLowerCase(),
    scopeId,
    data: record,
  });

  return {
    ok: true,
    data: record,
  };
}

async function fetchCatalogByApiKey(
  rawApiKey: string,
): Promise<
  | { ok: true; data: PublicCatalogResult }
  | { ok: false; status: number; error: string }
> {
  const trimmedKey = rawApiKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      status: 401,
      error: 'Falta la API Key (envía ?key=tu_llave o Authorization: Bearer tu_llave).',
    };
  }

  const supabase = getPrivilegedSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      status: 500,
      error: 'Faltan SUPABASE_URL o SUPABASE_PUBLISHABLE_KEY en el servidor.',
    };
  }

  const { data, error } = await supabase.rpc('get_catalog_by_api_key', {
    p_api_key: trimmedKey,
  });

  if (error) {
    return {
      ok: false,
      status: 500,
      error: 'Ocurrió un error interno al consultar el catálogo.',
    };
  }

  if (!data) {
    return {
      ok: false,
      status: 401,
      error: 'API Key inválida o revocada.',
    };
  }

  return {
    ok: true,
    data: data as PublicCatalogResult,
  };
}

export function getSearchLinkCoreManifest(origin?: string) {
  const base = origin ? origin.replace(/\/+$/, '') : '';
  return {
    ok: true,
    system: SEARCH_LINK_CORE_NAME,
    version: SEARCH_LINK_CORE_VERSION,
    status: 'operational',
    auth_methods: [
      'Authorization: Bearer <api_key>',
      'x-api-key: <api_key>',
      '?key=<api_key>',
    ],
    quick_security: {
      method: 'POST',
      header: 'X-SearchLink-Signature',
      algorithm: 'HMAC-SHA256',
    },
    endpoints: {
      service_catalog: `${base}/api/v1/services/{slug}`,
      universal_catalog: `${base}/api/v1/catalog`,
      core_manifest: `${base}/api/v1/core`,
    },
    query_parameters: {
      q: 'Búsqueda por nombre, categoría, subcategoría o descripción',
      categoria: 'Filtro exacto/parcial por categoría general',
      subcategoria: 'Filtro exacto/parcial por subcategoría específica',
      limit: 'Cantidad de resultados (1-100, defecto 50)',
      offset: 'Desplazamiento para paginación (defecto 0)',
    },
  };
}

function foldTaxonomyFilterValue(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function getSpanishFilterStem(folded: string): string {
  if (!folded) return '';
  if (folded.length >= 5 && folded.endsWith('es')) return folded.slice(0, -2);
  if (folded.length >= 4 && folded.endsWith('s')) return folded.slice(0, -1);
  return folded;
}

export interface BrowserEndpointResolutionInput {
  slug: string;
  apiKey?: string;
  accessToken?: string;
  query?: string;
  categoria?: string;
  subcategoria?: string;
  limit?: number;
  offset?: number;
}

export type BrowserEndpointResolutionResult =
  | {
      ok: true;
      status: 200;
      data: SearchLinkCoreResponse | PublicCatalogResult | Record<string, unknown>;
    }
  | {
      ok: false;
      status: 404 | 503;
      suspendMessage?: string;
      error?: string;
    };

export async function resolveBrowserEndpointAccess(
  input: BrowserEndpointResolutionInput,
): Promise<BrowserEndpointResolutionResult> {
  const cleanSlug = (input.slug || '').trim().toLowerCase();
  if (!cleanSlug) {
    return { ok: false, status: 404 };
  }

  const trimmedApiKey = (input.apiKey || '').trim();
  const cleanToken = (input.accessToken || '').trim();
  if (!trimmedApiKey && !cleanToken) {
    return { ok: false, status: 404 };
  }

  const safeQuery = (input.query || '').trim();
  const safeCategoria = (input.categoria || '').trim();
  const safeSubcategoria = (input.subcategoria || '').trim();
  const safeLimit =
    typeof input.limit === 'number' && Number.isFinite(input.limit)
      ? Math.min(Math.max(Math.trunc(input.limit), 1), 100)
      : 50;
  const safeOffset =
    typeof input.offset === 'number' && Number.isFinite(input.offset)
      ? Math.max(Math.trunc(input.offset), 0)
      : 0;

  if (trimmedApiKey) {
    const keyRes = await resolveSearchLinkCoreEndpoint({
      apiKey: trimmedApiKey,
      slug: cleanSlug,
      query: safeQuery || undefined,
      categoria: safeCategoria || undefined,
      subcategoria: safeSubcategoria || undefined,
      limit: safeLimit,
      offset: safeOffset,
      enforceTrafficRules: true,
    });
    if (!keyRes.ok) {
      if (keyRes.status === 503) {
        return {
          ok: false,
          status: 503,
          suspendMessage: keyRes.error,
        };
      }
      if (keyRes.status === 429) {
        return {
          ok: true,
          status: 200,
          data: {
            ok: false,
            system: SEARCH_LINK_CORE_NAME,
            version: SEARCH_LINK_CORE_VERSION,
            error: keyRes.error,
          },
        };
      }
      return { ok: false, status: 404 };
    }
    return {
      ok: true,
      status: 200,
      data: {
        ok: true,
        ...keyRes.data,
      },
    };
  }

  const { url, key } = getSupabaseServerConfig();
  if (!url || !key) {
    return { ok: false, status: 404 };
  }

  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${cleanToken}`,
      },
    },
  });

  const { data: accessData, error: accessErr } = await client.rpc(
    'resolve_browser_service_access',
    {
      p_slug: cleanSlug,
      p_key_hash: null,
    },
  );

  if (accessErr || !accessData || typeof accessData !== 'object') {
    return { ok: false, status: 404 };
  }

  const row = accessData as Record<string, unknown>;
  const resolvedStatus = Number(row.status) || 404;

  if (resolvedStatus === 503 || (row.has_access === true && row.is_suspended === true)) {
    const suspendMessage =
      typeof row.suspend_message === 'string'
        ? row.suspend_message.trim()
        : '';
    return {
      ok: false,
      status: 503,
      suspendMessage: suspendMessage || undefined,
    };
  }

  if (resolvedStatus !== 200 || row.exists !== true || row.has_access !== true) {
    return { ok: false, status: 404 };
  }

  const serviceId = typeof row.service_id === 'string' ? row.service_id : '';
  if (!serviceId) {
    return { ok: false, status: 404 };
  }

  const [{ data: srvRow }, { data: prodRows }] = await Promise.all([
    client
      .from('servicios')
      .select('id, user_id, organizacion_id, public_slug, nombre, source_type, source_url, created_at')
      .eq('id', serviceId)
      .maybeSingle(),
    client
      .from('servicio_productos')
      .select('id, nombre, categoria, subcategoria, descripcion, image_url, saved_percent, position')
      .eq('servicio_id', serviceId)
      .order('position', { ascending: true }),
  ]);

  if (!srvRow) {
    return { ok: false, status: 404 };
  }

  const { data: orgRow } = await client
    .from('organizacion')
    .select('nombre, logo_url')
    .eq('user_id', srvRow.user_id)
    .maybeSingle();

  const allProducts: SearchLinkCoreProduct[] = (prodRows ?? []).map((p) => {
    const cat = typeof p.categoria === 'string' && p.categoria.trim() ? p.categoria.trim() : 'General';
    const rawSub = (p as Record<string, unknown>).subcategoria;
    const subcat =
      typeof rawSub === 'string' && rawSub.trim() ? rawSub.trim() : cat;
    return {
      id: String(p.id),
      nombre: typeof p.nombre === 'string' ? p.nombre : '',
      categoria: cat,
      subcategoria: subcat,
      descripcion: typeof p.descripcion === 'string' ? p.descripcion : '',
      imagen_url: typeof p.image_url === 'string' ? p.image_url : '',
      url: typeof p.image_url === 'string' ? p.image_url : '',
      ahorro_porcentaje:
        typeof p.saved_percent === 'number' ? p.saved_percent : 0,
    };
  });

  const categoriesSet = new Set<string>();
  const subcategoriesSet = new Set<string>();
  const foldedCatFilter = foldTaxonomyFilterValue(safeCategoria);
  const stemCatFilter = getSpanishFilterStem(foldedCatFilter);
  const foldedSubFilter = foldTaxonomyFilterValue(safeSubcategoria);
  const stemSubFilter = getSpanishFilterStem(foldedSubFilter);
  const foldedQueryFilter = foldTaxonomyFilterValue(safeQuery);

  for (const prod of allProducts) {
    const c = prod.categoria.trim();
    if (c) categoriesSet.add(c);
    const matchesCatForSubList =
      !foldedCatFilter ||
      foldTaxonomyFilterValue(prod.categoria).includes(foldedCatFilter) ||
      (stemCatFilter && foldTaxonomyFilterValue(prod.categoria).includes(stemCatFilter));
    const s = prod.subcategoria.trim();
    if (s && matchesCatForSubList) {
      subcategoriesSet.add(s);
    }
  }
  const categoriasDisponibles = Array.from(categoriesSet).sort((a, b) =>
    a.localeCompare(b),
  );
  const subcategoriasDisponibles = Array.from(subcategoriesSet).sort((a, b) =>
    a.localeCompare(b),
  );

  const filteredProducts = allProducts.filter((prod) => {
    if (foldedCatFilter) {
      const catFolded = foldTaxonomyFilterValue(prod.categoria);
      if (
        !catFolded.includes(foldedCatFilter) &&
        !(stemCatFilter && catFolded.includes(stemCatFilter))
      ) {
        return false;
      }
    }
    if (foldedSubFilter) {
      const subFolded = foldTaxonomyFilterValue(prod.subcategoria);
      if (
        !subFolded.includes(foldedSubFilter) &&
        !(stemSubFilter && subFolded.includes(stemSubFilter))
      ) {
        return false;
      }
    }
    if (foldedQueryFilter) {
      const hay = foldTaxonomyFilterValue(
        `${prod.nombre} ${prod.categoria} ${prod.subcategoria} ${prod.descripcion}`,
      );
      if (!hay.includes(foldedQueryFilter)) return false;
    }
    return true;
  });

  const pagedProducts = filteredProducts.slice(
    safeOffset,
    safeOffset + safeLimit,
  );

  const payload: SearchLinkCoreResponse & { ok: true } = {
    ok: true,
    system: SEARCH_LINK_CORE_NAME,
    version: SEARCH_LINK_CORE_VERSION,
    organizacion: {
      nombre:
        orgRow && typeof orgRow.nombre === 'string' && orgRow.nombre.trim()
          ? orgRow.nombre
          : 'BotVex API',
      logo_url:
        orgRow && typeof orgRow.logo_url === 'string' ? orgRow.logo_url : null,
    },
    servicio: {
      id: String(srvRow.id),
      slug:
        typeof srvRow.public_slug === 'string' ? srvRow.public_slug : cleanSlug,
      nombre: typeof srvRow.nombre === 'string' ? srvRow.nombre : '',
      origen: typeof srvRow.source_type === 'string' ? srvRow.source_type : 'url',
      origen_url:
        typeof srvRow.source_url === 'string' ? srvRow.source_url : null,
      creado_en:
        typeof srvRow.created_at === 'string'
          ? srvRow.created_at
          : new Date().toISOString(),
    },
    filtros: {
      q: safeQuery || null,
      categoria: safeCategoria || null,
      subcategoria: safeSubcategoria || null,
      categorias_disponibles: categoriasDisponibles,
      subcategorias_disponibles: subcategoriasDisponibles,
    },
    paginacion: {
      total: filteredProducts.length,
      devueltos: pagedProducts.length,
      limit: safeLimit,
      offset: safeOffset,
    },
    total_productos: allProducts.length,
    productos: pagedProducts,
  };

  return {
    ok: true,
    status: 200,
    data: payload,
  };
}
