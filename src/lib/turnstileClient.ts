import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';

export interface TurnstileConfig {
  enabled: boolean;
  siteKey: string;
}

export interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact' | 'flexible';
  language?: string;
  callback?: (token: string) => void;
  'error-callback'?: (errorCode?: string) => void;
  'expired-callback'?: () => void;
  'timeout-callback'?: () => void;
}

export interface TurnstileGlobal {
  ready?: (callback: () => void) => void;
  render: (
    container: HTMLElement,
    options: TurnstileRenderOptions,
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileGlobal;
  }
}

const ENV_VITE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();
const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let cachedConfig: TurnstileConfig | null = null;
let cachedAt = 0;
let inFlightConfigPromise: Promise<TurnstileConfig> | null = null;
const CONFIG_TTL_MS = 60_000;

export function seedTurnstileConfigCache(config: TurnstileConfig): void {
  const siteKey = config.siteKey.trim() || ENV_VITE_SITE_KEY;
  const enabled = Boolean(config.enabled && siteKey);
  cachedConfig = {
    enabled,
    siteKey: enabled ? siteKey : '',
  };
  cachedAt = Date.now();
  if (enabled) {
    void preloadTurnstileScript().catch(() => {});
  }
}

let turnstileScriptPromise: Promise<TurnstileGlobal> | null = null;

function removeStuckTurnstileScripts(): void {
  if (typeof document === 'undefined') return;
  const scripts = document.querySelectorAll<HTMLScriptElement>(
    'script[data-searchlink-turnstile="true"], script[src*="challenges.cloudflare.com/turnstile"]',
  );
  scripts.forEach((scriptEl) => {
    try {
      scriptEl.remove();
    } catch {
      // Ignore DOM removal errors
    }
  });
}

export function preloadTurnstileScript(): Promise<TurnstileGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available'));
  }

  if (window.turnstile && typeof window.turnstile.render === 'function') {
    return Promise.resolve(window.turnstile);
  }

  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise<TurnstileGlobal>((resolve, reject) => {
    let settled = false;
    let pollTimer: number | null = null;
    let timeoutTimer: number | null = null;

    const cleanupTimers = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      if (timeoutTimer !== null) {
        window.clearTimeout(timeoutTimer);
        timeoutTimer = null;
      }
    };

    const fail = (reason: string) => {
      if (settled) return;
      settled = true;
      cleanupTimers();
      turnstileScriptPromise = null;
      removeStuckTurnstileScripts();
      reject(new Error(reason));
    };

    const succeed = (api: TurnstileGlobal) => {
      if (settled) return;
      settled = true;
      cleanupTimers();
      resolve(api);
    };

    const waitForTurnstileGlobal = () => {
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        succeed(window.turnstile);
        return;
      }
      if (pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        if (window.turnstile && typeof window.turnstile.render === 'function') {
          succeed(window.turnstile);
        }
      }, 40);
    };

    timeoutTimer = window.setTimeout(() => {
      fail('Turnstile script load timed out');
    }, 8_000);

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-searchlink-turnstile="true"], script[src*="challenges.cloudflare.com/turnstile"]',
    );

    if (existing) {
      // Poll immediately in case the script already finished loading before listener attached
      waitForTurnstileGlobal();
      existing.addEventListener('load', waitForTurnstileGlobal, { once: true });
      existing.addEventListener(
        'error',
        () => fail('Turnstile script failed to load'),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-searchlink-turnstile', 'true');
    script.onload = waitForTurnstileGlobal;
    script.onerror = () => fail('Turnstile script failed to load');
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

export async function fetchTurnstileConfig(
  forceRefresh = false,
): Promise<TurnstileConfig> {
  const now = Date.now();
  if (!forceRefresh && cachedConfig && now - cachedAt < CONFIG_TTL_MS) {
    if (cachedConfig.enabled) {
      void preloadTurnstileScript().catch(() => {});
    }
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
      if (resolved.enabled) {
        void preloadTurnstileScript().catch(() => {});
      }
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
