import { getSupabaseAccessToken } from './supabaseClient';
import { resolveApiUrl } from './apiConfig';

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

async function callCloudApiKeyEndpoint(
  path: string,
  method: 'GET' | 'POST',
): Promise<CloudApiKeyResult> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: 'Inicia sesión para continuar.' };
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
        error: payload?.error || 'No se pudo cargar la clave de Cloud API.',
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
      error: 'Error de red al consultar Cloud API.',
    };
  }
}

export function fetchCloudApiKey(): Promise<CloudApiKeyResult> {
  return callCloudApiKeyEndpoint('/api/account/cloud-api-key', 'GET');
}

export function rotateCloudApiKeyRequest(): Promise<CloudApiKeyResult> {
  return callCloudApiKeyEndpoint('/api/account/cloud-api-key/rotate', 'POST');
}
