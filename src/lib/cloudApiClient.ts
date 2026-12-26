import { getSupabaseAccessToken } from './supabaseClient';
import { resolveApiUrl } from './apiConfig';
import {
  formatCloudAudioSeconds,
  formatCloudImageBytes,
  formatCloudStorageLimit,
  getCloudApiFallbackUsage,
  getNextCloudApiUpgradePlanId,
  isCloudApiImageUuid,
  normalizeCloudApiPlanTier,
  type CloudApiImageItem,
  type CloudApiPlanTier,
  type CloudApiUpgradePlanId,
  type CloudApiUsageSummary,
} from './cloudApiHelpers';

export {
  formatCloudAudioSeconds,
  formatCloudImageBytes,
  formatCloudStorageLimit,
  getCloudApiFallbackUsage,
  getNextCloudApiUpgradePlanId,
  isCloudApiImageUuid,
  normalizeCloudApiPlanTier,
  type CloudApiImageItem,
  type CloudApiPlanTier,
  type CloudApiUpgradePlanId,
  type CloudApiUsageSummary,
};

export interface CloudApiKeyRecord {
  apiKey: string;
  keyPrefix: string;
  rotatedAt: string;
  workerConfigured: boolean;
  r2Configured: boolean;
}

export interface CloudApiKeyResult {
  ok: boolean;
  data?: CloudApiKeyRecord;
  error?: string;
}

export interface CloudApiImagesResult {
  ok: boolean;
  images?: CloudApiImageItem[];
  storageUsedBytes?: number;
  storageLimitBytes?: number;
  error?: string;
}

export interface DeleteCloudApiImageResult {
  ok: boolean;
  deletedId?: string;
  freedBytes?: number;
  storageUsedBytes?: number;
  storageLimitBytes?: number;
  error?: string;
}

export interface CloudApiUsageResult {
  ok: boolean;
  usage?: CloudApiUsageSummary | null;
  error?: string;
}

async function callCloudApiKeyEndpoint(
  path: string,
  method: 'GET' | 'POST',
): Promise<CloudApiKeyResult> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: '' };
  }

  try {
    const response = await fetch(resolveApiUrl(path), {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      apiKey?: string;
      keyPrefix?: string;
      rotatedAt?: string;
      workerConfigured?: boolean;
      r2Configured?: boolean;
      error?: string;
    } | null;

    if (!response.ok || !payload?.ok || !payload.apiKey) {
      return {
        ok: false,
        error: payload?.error || '',
      };
    }

    return {
      ok: true,
      data: {
        apiKey: payload.apiKey,
        keyPrefix: payload.keyPrefix || '',
        rotatedAt: payload.rotatedAt || '',
        workerConfigured: Boolean(payload.workerConfigured),
        r2Configured: Boolean(payload.r2Configured),
      },
    };
  } catch {
    return {
      ok: false,
      error: '',
    };
  }
}

export function fetchCloudApiKey(): Promise<CloudApiKeyResult> {
  return callCloudApiKeyEndpoint('/api/account/cloud-api-key', 'GET');
}

export function rotateCloudApiKeyRequest(): Promise<CloudApiKeyResult> {
  return callCloudApiKeyEndpoint('/api/account/cloud-api-key/rotate', 'POST');
}

export async function fetchCloudApiUsage(): Promise<CloudApiUsageResult> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: '' };
  }

  try {
    const response = await fetch(resolveApiUrl('/api/account/cloud-api/usage'), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      usage?: CloudApiUsageSummary | null;
      error?: string;
    } | null;

    if (!response.ok || !payload?.ok) {
      return {
        ok: false,
        error: payload?.error || '',
      };
    }

    return {
      ok: true,
      usage: payload.usage ?? null,
    };
  } catch {
    return { ok: false, error: '' };
  }
}

export async function fetchCloudApiImages(): Promise<CloudApiImagesResult> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: '' };
  }

  try {
    const response = await fetch(resolveApiUrl('/api/account/cloud-api/images'), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      images?: CloudApiImageItem[];
      storageUsedBytes?: number;
      storageLimitBytes?: number;
      error?: string;
    } | null;

    if (!response.ok || !payload?.ok) {
      return {
        ok: false,
        error: payload?.error || '',
      };
    }

    return {
      ok: true,
      images: Array.isArray(payload.images) ? payload.images : [],
      storageUsedBytes: Number(payload.storageUsedBytes) || 0,
      storageLimitBytes: Number(payload.storageLimitBytes) || 0,
    };
  } catch {
    return { ok: false, error: '' };
  }
}

export async function deleteCloudApiImageRequest(
  imageId: string,
): Promise<DeleteCloudApiImageResult> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: '' };
  }

  try {
    const response = await fetch(
      resolveApiUrl(`/api/account/cloud-api/images/${encodeURIComponent(imageId)}`),
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      deletedId?: string;
      freedBytes?: number;
      storageUsedBytes?: number;
      storageLimitBytes?: number;
      error?: string;
    } | null;

    if (!response.ok || !payload?.ok) {
      return {
        ok: false,
        error: payload?.error || '',
      };
    }

    return {
      ok: true,
      deletedId: payload.deletedId || imageId,
      freedBytes: Number(payload.freedBytes) || 0,
      storageUsedBytes: Number(payload.storageUsedBytes) || 0,
      storageLimitBytes: Number(payload.storageLimitBytes) || 0,
    };
  } catch {
    return { ok: false, error: '' };
  }
}
