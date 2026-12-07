import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';

export interface TurnstileConfig {
  enabled: boolean;
  siteKey: string;
}

const ENV_VITE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

let cachedConfig: TurnstileConfig | null = null;
let cachedAt = 0;
let inFlightConfigPromise: Promise<TurnstileConfig> | null = null;
const CONFIG_TTL_MS = 60_000;

export async function fetchTurnstileConfig(
  forceRefresh = false,
): Promise<TurnstileConfig> {
  const now = Date.now();
  if (!forceRefresh && cachedConfig && now - cachedAt < CONFIG_TTL_MS) {
    return cachedConfig;
  }
  if (!forceRefresh && inFlightConfigPromise) {
    return inFlightConfigPromise;
  }

  inFlightConfigPromise = (async () => {
    try {
      const response = await fetch(resolveApiUrl('/api/turnstile/config'), {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) {
        return { enabled: false, siteKey: '' };
      }
      const payload = (await response.json().catch(() => ({}))) as {
        enabled?: boolean;
        siteKey?: string;
      };
      const enabled = Boolean(payload?.enabled);
      const siteKey =
        typeof payload?.siteKey === 'string' && payload.siteKey.trim()
          ? payload.siteKey.trim()
          : ENV_VITE_SITE_KEY;

      const resolved: TurnstileConfig = {
        enabled: Boolean(enabled && siteKey),
        siteKey: enabled && siteKey ? siteKey : '',
      };
      cachedConfig = resolved;
      cachedAt = Date.now();
      return resolved;
    } catch {
      return cachedConfig ?? { enabled: false, siteKey: '' };
    } finally {
      inFlightConfigPromise = null;
    }
  })();

  return inFlightConfigPromise;
}

export async function verifyTurnstileOnServer(params: {
  token: string;
  mode: 'auth' | 'image-bank';
}): Promise<{
  ok: boolean;
  verified: boolean;
  botDetected?: boolean;
  error?: string;
}> {
  const token = params.token.trim();
  if (!token) {
    return {
      ok: false,
      verified: false,
      botDetected: false,
      error: 'Completa la verificación humana antes de continuar.',
    };
  }

  const accessToken = await getSupabaseAccessToken().catch(() => null);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Turnstile-Token': token,
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(resolveApiUrl('/api/turnstile/verify'), {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers,
    body: JSON.stringify({
      token,
      mode: params.mode,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    verified?: boolean;
    botDetected?: boolean;
    error?: string;
  };

  if (!response.ok || !payload?.verified) {
    return {
      ok: false,
      verified: false,
      botDetected: Boolean(payload?.botDetected),
      error:
        typeof payload?.error === 'string' && payload.error.trim()
          ? payload.error
          : undefined,
    };
  }

  return {
    ok: true,
    verified: true,
    botDetected: false,
  };
}
