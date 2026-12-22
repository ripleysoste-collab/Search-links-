import { resolveApiUrl } from './apiConfig';
import {
  computeQuotaRetryDelayMs,
  isRetryableQuotaStatus,
} from './dashboardEntryState';
import { getSupabaseAccessToken, supabase } from './supabaseClient';

export type PlanTier = 'free' | 'plus' | 'plus_max' | 'pro' | 'pro_max';

export interface PlanLimitsSpec {
  maxImages: number;
  maxExtractImagesPerUrl: number;
  maxServices: number;
  maxImageEditsMonthly: number;
  maxImageEditsDaily: number;
  maxApiRequestsMonthly: number;
  maxRequestsPerMinute: number;
  maxRequestsPerHour: number;
  maxRequestsPerDay: number;
}

export const CLIENT_PLAN_LIMITS_BY_TIER: Record<PlanTier, PlanLimitsSpec> = {
  free: {
    maxImages: 20,
    maxExtractImagesPerUrl: 20,
    maxServices: 3,
    maxImageEditsMonthly: 2,
    maxImageEditsDaily: 2,
    maxApiRequestsMonthly: 1000,
    maxRequestsPerMinute: 20,
    maxRequestsPerHour: 150,
    maxRequestsPerDay: 400,
  },
  plus: {
    maxImages: 80,
    maxExtractImagesPerUrl: 40,
    maxServices: 5,
    maxImageEditsMonthly: 12,
    maxImageEditsDaily: 2,
    maxApiRequestsMonthly: 8000,
    maxRequestsPerMinute: 60,
    maxRequestsPerHour: 600,
    maxRequestsPerDay: 2000,
  },
  plus_max: {
    maxImages: 160,
    maxExtractImagesPerUrl: 60,
    maxServices: 10,
    maxImageEditsMonthly: 30,
    maxImageEditsDaily: 5,
    maxApiRequestsMonthly: 25000,
    maxRequestsPerMinute: 120,
    maxRequestsPerHour: 1500,
    maxRequestsPerDay: 5000,
  },
  pro: {
    maxImages: 350,
    maxExtractImagesPerUrl: 100,
    maxServices: 20,
    maxImageEditsMonthly: 75,
    maxImageEditsDaily: 10,
    maxApiRequestsMonthly: 75000,
    maxRequestsPerMinute: 200,
    maxRequestsPerHour: 3000,
    maxRequestsPerDay: 12000,
  },
  pro_max: {
    maxImages: 600,
    maxExtractImagesPerUrl: 150,
    maxServices: 50,
    maxImageEditsMonthly: 150,
    maxImageEditsDaily: 20,
    maxApiRequestsMonthly: 150000,
    maxRequestsPerMinute: 300,
    maxRequestsPerHour: 6000,
    maxRequestsPerDay: 25000,
  },
};

export interface ClientAntiBurstSpec {
  maxPerSecond: number;
  maxIn3Seconds: number;
}

export const CLIENT_ANTI_BURST_BY_TIER: Record<PlanTier, ClientAntiBurstSpec> = {
  free: { maxPerSecond: 8, maxIn3Seconds: 12 },
  plus: { maxPerSecond: 15, maxIn3Seconds: 25 },
  plus_max: { maxPerSecond: 25, maxIn3Seconds: 40 },
  pro: { maxPerSecond: 40, maxIn3Seconds: 65 },
  pro_max: { maxPerSecond: 60, maxIn3Seconds: 100 },
};

export function getClientPlanLimitsForTier(planTier: PlanTier): PlanLimitsSpec {
  return CLIENT_PLAN_LIMITS_BY_TIER[planTier] ?? CLIENT_PLAN_LIMITS_BY_TIER.free;
}

export interface ServiceTrafficLimitRule {
  serviceId: string;
  userId: string;
  planTier: PlanTier;
  perMinuteLimit: number;
  perHourLimit: number;
  dailyLimit: number;
  antiBurstEnabled: boolean;
  quickSecuritySecret: string;
  quickSecurityEnabled: boolean;
  updatedAt: string;
}

export interface ServiceTrafficLimitsResponse {
  ok: true;
  planTier: PlanTier;
  planLimits: PlanLimitsSpec;
  rule: ServiceTrafficLimitRule;
}

export interface ServiceTrafficMetrics {
  serviceId: string;
  totalRequests: number;
  minuteRequests: number;
  hourlyRequests: number;
  dailyRequests: number;
  monthlyServiceRequests: number;
  accountMonthlyRequests: number;
  hasMonthCounter: boolean;
  hasCountersTable: boolean;
}

export interface ServiceTrafficMetricsResponse {
  ok: true;
  planTier: PlanTier;
  planLimits: PlanLimitsSpec;
  metrics: ServiceTrafficMetrics;
}

export interface ServiceTrafficSuspendState {
  serviceId: string;
  isSuspended: boolean;
  suspendedUntil: string | null;
  remainingSeconds: number | null;
  suspendMessage: string;
  defaultMessage: string;
  sqlMigrationMissing?: boolean;
}

export interface ServiceTrafficSuspendResponse {
  ok: true;
  suspend: ServiceTrafficSuspendState;
}

export type AccountModerationStatus = 'active' | 'review' | 'blocked';

export interface AccountModerationInfo {
  status: AccountModerationStatus;
  reasonCode: string | null;
  reviewStartedAt: string | null;
  blockedAt: string | null;
  purgedAt: string | null;
}

export interface AccountQuotaSummary {
  ok: boolean;
  isAdmin: boolean;
  isPanelAdmin?: boolean;
  hasPlusAccess: boolean;
  planTier?: PlanTier;
  planLimits?: PlanLimitsSpec;
  activeImagesCount: number;
  carriedFreeImagesUsed: number;
  totalFreeImagesUsed: number;
  freeLimit: number;
  remainingFreeImages: number;
  freeEditsUsed?: number;
  freeEditsLimit?: number;
  dailyEditsUsed?: number;
  dailyEditsLimit?: number;
  totalEditsUsed?: number;
  maxServices?: number;
  moderation?: AccountModerationInfo;
}

export interface R2PurgeResponse {
  ok: true;
  deletedR2Count: number;
  clearedServicesCount: number;
  clearedLogo: boolean;
  quota: AccountQuotaSummary;
}

export interface PauseAllApisResponse {
  ok: true;
  pausedServicesCount: number;
}

export interface UnfreezeAllApisResponse {
  ok: true;
  unfrozenServicesCount: number;
}

export interface DeleteAccountResponse {
  ok: true;
  deletedR2Count: number;
  authDeleted: boolean;
  carriedPlan: PlanTier;
}

async function getRequiredAccessToken(): Promise<string> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    throw new Error('Inicia sesión nuevamente con Google para continuar.');
  }
  return token;
}

export type AccountQuotaFetchResult =
  | { ok: true; data: AccountQuotaSummary }
  | { ok: false; reason: 'unauthenticated' | 'server' };

export async function fetchAccountQuotaSummaryWithRetry(options?: {
  maxAttempts?: number;
  baseDelayMs?: number;
}): Promise<AccountQuotaFetchResult> {
  const maxAttempts = Math.max(1, options?.maxAttempts ?? 4);
  const baseDelayMs = Math.max(100, options?.baseDelayMs ?? 450);
  let didRefreshSession = false;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      let token = await getSupabaseAccessToken();
      if (!token && supabase && !didRefreshSession) {
        didRefreshSession = true;
        try {
          const { data: refreshed } = await supabase.auth.refreshSession();
          token = refreshed.session?.access_token ?? null;
        } catch {
          token = null;
        }
      }
      if (!token) {
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, computeQuotaRetryDelayMs(attempt, baseDelayMs)));
          continue;
        }
        return { ok: false, reason: 'unauthenticated' };
      }

      const response = await fetch(resolveApiUrl('/api/account/quota'), {
        method: 'GET',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });

      if (response.ok) {
        const data = (await response.json()) as AccountQuotaSummary;
        if (data?.ok) {
          return { ok: true, data };
        }
      } else if (response.status === 401 && supabase && !didRefreshSession) {
        didRefreshSession = true;
        try {
          await supabase.auth.refreshSession();
        } catch {
          // Will retry with backoff below
        }
      } else if (!isRetryableQuotaStatus(response.status)) {
        return { ok: false, reason: 'server' };
      }

      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, computeQuotaRetryDelayMs(attempt, baseDelayMs)));
      }
    } catch {
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, computeQuotaRetryDelayMs(attempt, baseDelayMs)));
      }
    }
  }

  return { ok: false, reason: 'server' };
}

export async function fetchAccountQuotaSummary(): Promise<AccountQuotaSummary | null> {
  const result = await fetchAccountQuotaSummaryWithRetry({
    maxAttempts: 2,
    baseDelayMs: 300,
  });
  return result.ok ? result.data : null;
}

let lastQuotaCache: {
  userId: string;
  summary: AccountQuotaSummary;
  fetchedAtMs: number;
} | null = null;

export function cacheAccountQuotaSummary(
  userId: string,
  summary: AccountQuotaSummary,
): void {
  if (!userId || !summary?.ok) return;
  lastQuotaCache = {
    userId,
    summary,
    fetchedAtMs: Date.now(),
  };
}

export function getCachedAccountQuotaSummary(
  userId: string,
  maxAgeMs = 15_000,
): { summary: AccountQuotaSummary; ageMs: number } | null {
  if (!userId || !lastQuotaCache || lastQuotaCache.userId !== userId) {
    return null;
  }
  const ageMs = Date.now() - lastQuotaCache.fetchedAtMs;
  if (ageMs < 0 || ageMs > maxAgeMs) {
    return null;
  }
  return { summary: lastQuotaCache.summary, ageMs };
}

export function clearCachedAccountQuotaSummary(): void {
  lastQuotaCache = null;
}

export type BrowserEndpointResolutionClientResult =
  | { ok: true; status: 200; data: unknown }
  | { ok: false; status: 404 | 503; suspendMessage?: string; error?: string };

export async function fetchBrowserEndpointResolution(
  slug: string,
  search = '',
): Promise<BrowserEndpointResolutionClientResult> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return { ok: false, status: 404 };
  }

  try {
    const token = await getSupabaseAccessToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const cleanSearch = search && search.startsWith('?') ? search : search ? `?${search}` : '';
    const response = await fetch(
      resolveApiUrl(
        `/api/v1/browser-endpoint/${encodeURIComponent(cleanSlug)}${cleanSearch}`,
      ),
      {
        method: 'GET',
        credentials: 'include',
        headers,
        cache: 'no-store',
      },
    );
    if (!response.ok) {
      return { ok: false, status: 404 };
    }
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      status?: number;
      suspendMessage?: string;
      error?: string;
      data?: unknown;
    } | null;

    if (!payload) {
      return { ok: false, status: 404 };
    }

    if (payload.ok && payload.status === 200) {
      return { ok: true, status: 200, data: payload.data };
    }

    const status = payload.status === 503 ? 503 : 404;

    return {
      ok: false,
      status,
      suspendMessage:
        typeof payload.suspendMessage === 'string'
          ? payload.suspendMessage
          : undefined,
      error: typeof payload.error === 'string' ? payload.error : undefined,
    };
  } catch {
    return { ok: false, status: 404 };
  }
}

export async function fetchServiceTrafficLimits(
  serviceId: string,
): Promise<ServiceTrafficLimitsResponse | null> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token || !serviceId.trim()) return null;
    const response = await fetch(
      resolveApiUrl(
        `/api/account/services/traffic-limits?serviceId=${encodeURIComponent(serviceId.trim())}`,
      ),
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as ServiceTrafficLimitsResponse;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function fetchServiceTrafficMetrics(
  serviceId: string,
): Promise<ServiceTrafficMetricsResponse | null> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token || !serviceId.trim()) return null;
    const response = await fetch(
      resolveApiUrl(
        `/api/account/services/traffic-metrics?serviceId=${encodeURIComponent(serviceId.trim())}`,
      ),
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as ServiceTrafficMetricsResponse;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function saveServiceTrafficLimits(input: {
  serviceId: string;
  perMinuteLimit?: number;
  perHourLimit?: number;
  dailyLimit?: number;
  antiBurstEnabled?: boolean;
  quickSecurityEnabled?: boolean;
}): Promise<ServiceTrafficLimitsResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(
    resolveApiUrl('/api/account/services/traffic-limits'),
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
  const data = (await response.json().catch(() => ({}))) as Partial<ServiceTrafficLimitsResponse> & {
    error?: string;
  };
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || 'No se pudieron guardar los límites de tráfico.');
  }
  return data as ServiceTrafficLimitsResponse;
}

export async function rotateQuickSecuritySecret(
  serviceId: string,
): Promise<ServiceTrafficLimitsResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(
    resolveApiUrl('/api/account/services/traffic-limits/rotate-secret'),
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ serviceId: serviceId.trim() }),
    },
  );
  const data = (await response.json().catch(() => ({}))) as Partial<ServiceTrafficLimitsResponse> & {
    error?: string;
  };
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || 'No se pudo rotar la clave secreta.');
  }
  return data as ServiceTrafficLimitsResponse;
}

export async function fetchServiceTrafficSuspend(
  serviceId: string,
): Promise<ServiceTrafficSuspendResponse | null> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token || !serviceId.trim()) return null;
    const response = await fetch(
      resolveApiUrl(
        `/api/account/services/traffic-suspend?serviceId=${encodeURIComponent(serviceId.trim())}`,
      ),
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as ServiceTrafficSuspendResponse;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function saveServiceTrafficSuspend(input: {
  serviceId: string;
  isSuspended: boolean;
  autoResumeEnabled?: boolean;
  durationSeconds?: number | null;
  customMessageEnabled?: boolean;
  suspendMessage?: string;
  preserveTimer?: boolean;
  preserveMessage?: boolean;
}): Promise<ServiceTrafficSuspendResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(
    resolveApiUrl('/api/account/services/traffic-suspend'),
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
  const data = (await response.json().catch(() => ({}))) as Partial<ServiceTrafficSuspendResponse> & {
    error?: string;
  };
  if (!response.ok || !data?.ok) {
    throw new Error(
      data?.error || 'No se pudo actualizar la suspensión del servicio.',
    );
  }
  return data as ServiceTrafficSuspendResponse;
}

export async function requestPurgeAllR2Images(): Promise<R2PurgeResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(resolveApiUrl('/api/account/r2-purge'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  const data = (await response.json().catch(() => ({}))) as Partial<R2PurgeResponse> & {
    error?: string;
  };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'No se pudieron borrar las imágenes de R2.');
  }
  return data as R2PurgeResponse;
}

export interface DeleteCoreServiceResponse {
  ok: true;
  deletedR2Count: number;
}

export async function requestDeleteCoreService(
  serviceId: string,
): Promise<DeleteCoreServiceResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(resolveApiUrl('/api/account/services/delete'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ serviceId }),
  });
  const data = (await response.json().catch(() => ({}))) as Partial<DeleteCoreServiceResponse> & {
    error?: string;
  };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'No se pudo eliminar el servicio.');
  }
  return data as DeleteCoreServiceResponse;
}

export interface DeleteServiceProductImageResponse {
  ok: true;
  deletedProductId: string;
  remainingCount: number | null;
  deletedR2: boolean;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sanitizeDownloadFilenameBase(raw: string): string {
  const cleaned = raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || 'imagen-producto';
}

function extensionFromMimeType(mime: string | null | undefined): string {
  const lower = (mime || '').toLowerCase();
  if (lower.includes('png')) return 'png';
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  if (lower.includes('avif')) return 'avif';
  if (lower.includes('gif')) return 'gif';
  return 'webp';
}

function triggerBlobBrowserDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1500);
  }
}

export async function requestDeleteServiceProductImage(input: {
  serviceId: string;
  productId: string;
  productPosition?: number | null;
}): Promise<DeleteServiceProductImageResponse> {
  const cleanServiceId = input.serviceId.trim();
  const cleanProductId = input.productId.trim();

  // If the service or product exists only in local unpersisted browser state,
  // allow clean local removal without failing on non-UUID IDs.
  if (!UUID_REGEX.test(cleanServiceId) || !UUID_REGEX.test(cleanProductId)) {
    return {
      ok: true,
      deletedProductId: cleanProductId,
      remainingCount: null,
      deletedR2: false,
    };
  }

  const token = await getRequiredAccessToken();
  const response = await fetch(
    resolveApiUrl('/api/account/services/images/delete'),
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        serviceId: cleanServiceId,
        productId: cleanProductId,
        ...(typeof input.productPosition === 'number'
          ? { productPosition: input.productPosition }
          : {}),
      }),
    },
  );
  const data = (await response.json().catch(() => ({}))) as Partial<DeleteServiceProductImageResponse> & {
    error?: string;
  };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'No se pudo eliminar la imagen.');
  }
  return data as DeleteServiceProductImageResponse;
}

export async function downloadServiceProductImage(input: {
  serviceId: string;
  productId: string;
  fallbackUrl?: string;
  filenameBase?: string;
}): Promise<void> {
  const cleanServiceId = input.serviceId.trim();
  const cleanProductId = input.productId.trim();
  const safeBase = sanitizeDownloadFilenameBase(
    input.filenameBase || cleanProductId,
  );

  if (UUID_REGEX.test(cleanServiceId) && UUID_REGEX.test(cleanProductId)) {
    const token = await getRequiredAccessToken();
    const response = await fetch(
      resolveApiUrl(
        `/api/account/services/images/download?serviceId=${encodeURIComponent(cleanServiceId)}&productId=${encodeURIComponent(cleanProductId)}`,
      ),
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      },
    );
    if (!response.ok) {
      const errData = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(errData.error || 'No se pudo descargar la imagen.');
    }
    const blob = await response.blob();
    const ext = extensionFromMimeType(
      blob.type || response.headers.get('Content-Type'),
    );
    triggerBlobBrowserDownload(blob, `${safeBase}.${ext}`);
    return;
  }

  const rawFallback = (input.fallbackUrl || '').trim();
  if (!rawFallback) {
    throw new Error('No se pudo descargar la imagen.');
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawFallback, window.location.origin);
  } catch {
    throw new Error('No se pudo descargar la imagen.');
  }
  if (
    parsedUrl.protocol !== 'https:' &&
    parsedUrl.protocol !== 'http:' &&
    parsedUrl.protocol !== 'blob:'
  ) {
    throw new Error('No se pudo descargar la imagen.');
  }
  const response = await fetch(parsedUrl.toString(), { mode: 'cors' });
  if (!response.ok) {
    throw new Error('No se pudo descargar la imagen.');
  }
  const blob = await response.blob();
  const ext = extensionFromMimeType(
    blob.type || response.headers.get('Content-Type'),
  );
  triggerBlobBrowserDownload(blob, `${safeBase}.${ext}`);
}

export async function requestPauseAllApis(): Promise<PauseAllApisResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(resolveApiUrl('/api/account/pause-all-apis'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  const data = (await response.json().catch(() => ({}))) as Partial<PauseAllApisResponse> & {
    error?: string;
  };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'No se pudieron pausar las APIs activas.');
  }
  return data as PauseAllApisResponse;
}

export async function requestUnfreezeAllApis(): Promise<UnfreezeAllApisResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(resolveApiUrl('/api/account/unfreeze-all-apis'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  const data = (await response.json().catch(() => ({}))) as Partial<UnfreezeAllApisResponse> & {
    error?: string;
  };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'No se pudieron descongelar las APIs.');
  }
  return data as UnfreezeAllApisResponse;
}

export async function requestClearBrowserData(): Promise<void> {
  const token = await getSupabaseAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(resolveApiUrl('/api/account/clear-browser-data'), {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    throw new Error('No se pudieron limpiar las cookies de navegación.');
  }
}

export async function requestDeleteAccountPermanently(): Promise<DeleteAccountResponse> {
  const token = await getRequiredAccessToken();
  const response = await fetch(resolveApiUrl('/api/account/delete'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  const data = (await response.json().catch(() => ({}))) as Partial<DeleteAccountResponse> & {
    error?: string;
  };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'No se pudo borrar definitivamente la cuenta.');
  }
  return data as DeleteAccountResponse;
}

export function wipeAllClientBrowsingStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.clear();
  } catch {
    // Ignore storage errors
  }
  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore storage errors
  }
  try {
    const rawCookies = document.cookie ? document.cookie.split(';') : [];
    for (const cookie of rawCookies) {
      const eqIdx = cookie.indexOf('=');
      const name = (eqIdx > -1 ? cookie.slice(0, eqIdx) : cookie).trim();
      if (!name) continue;
      document.cookie = `${name}=; Path=/; Max-Age=0`;
    }
  } catch {
    // Ignore cookie access errors
  }
}

export function wipeAccountLocalStorageEntries(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`searchlink_org_${userId}`);
    window.localStorage.removeItem(`searchlink_services_${userId}`);
    window.localStorage.removeItem(`searchlink_agency_conn_${userId}`);
    window.localStorage.removeItem(`searchlink_active_job_${userId}`);
    window.localStorage.removeItem('sl_image_bank_saved_v1');
    window.localStorage.removeItem('botvex_account_created_v1');

    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (key.includes(userId) || key.startsWith('sb-')) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore storage errors
  }
}
