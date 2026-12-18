import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';

export interface SyncSecretRecord {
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

export type SyncSecretFetchResult =
  | { ok: true; data: SyncSecretRecord }
  | {
      ok: false;
      status: number;
      error: string;
      migrationRequired?: boolean;
    };

async function getAccessToken(): Promise<string> {
  return (await getSupabaseAccessToken()) || '';
}

export async function fetchAccountSyncSecret(): Promise<SyncSecretFetchResult> {
  const token = await getAccessToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Inicia sesión para consultar tu clave secreta.',
    };
  }

  try {
    const response = await fetch(resolveApiUrl('/api/account/sync-secret'), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const json = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!response.ok || !json || json.ok !== true) {
      return {
        ok: false,
        status: response.status,
        migrationRequired: json?.migrationRequired === true,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos cargar tu clave secreta.',
      };
    }

    return {
      ok: true,
      data: {
        secretKey: typeof json.secretKey === 'string' ? json.secretKey : '',
        keyPrefix: typeof json.keyPrefix === 'string' ? json.keyPrefix : '',
        isActive: json.isActive !== false,
        requestsCount:
          typeof json.requestsCount === 'number' ? json.requestsCount : 0,
        lastUsedAt:
          typeof json.lastUsedAt === 'string' ? json.lastUsedAt : null,
        lastScope: typeof json.lastScope === 'string' ? json.lastScope : null,
        rotatedAt:
          typeof json.rotatedAt === 'string'
            ? json.rotatedAt
            : new Date().toISOString(),
        pullEndpointPath:
          typeof json.pullEndpointPath === 'string'
            ? json.pullEndpointPath
            : '/api/v1/sync/pull',
        createdNow: json.createdNow === true,
      },
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor. Intenta de nuevo.',
    };
  }
}

export async function rotateAccountSyncSecretRequest(): Promise<SyncSecretFetchResult> {
  const token = await getAccessToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Inicia sesión para rotar tu clave secreta.',
    };
  }

  try {
    const response = await fetch(resolveApiUrl('/api/account/sync-secret/rotate'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const json = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!response.ok || !json || json.ok !== true) {
      return {
        ok: false,
        status: response.status,
        migrationRequired: json?.migrationRequired === true,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos rotar tu clave secreta.',
      };
    }

    return {
      ok: true,
      data: {
        secretKey: typeof json.secretKey === 'string' ? json.secretKey : '',
        keyPrefix: typeof json.keyPrefix === 'string' ? json.keyPrefix : '',
        isActive: json.isActive !== false,
        requestsCount:
          typeof json.requestsCount === 'number' ? json.requestsCount : 0,
        lastUsedAt:
          typeof json.lastUsedAt === 'string' ? json.lastUsedAt : null,
        lastScope: typeof json.lastScope === 'string' ? json.lastScope : null,
        rotatedAt:
          typeof json.rotatedAt === 'string'
            ? json.rotatedAt
            : new Date().toISOString(),
        pullEndpointPath:
          typeof json.pullEndpointPath === 'string'
            ? json.pullEndpointPath
            : '/api/v1/sync/pull',
        createdNow: json.createdNow === true,
      },
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor. Intenta de nuevo.',
    };
  }
}
