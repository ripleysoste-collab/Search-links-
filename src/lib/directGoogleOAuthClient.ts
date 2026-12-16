import type { SupabaseClient } from '@supabase/supabase-js';
import { resolveApiUrl } from './apiConfig';

const DIRECT_GOOGLE_STORAGE_KEY = 'botvex_direct_google_oauth_v1';
const PENDING_STATE_TTL_MS = 10 * 60 * 1000;

interface StoredDirectGooglePendingState {
  state: string;
  clientProof: string;
  redirectUri: string;
  createdAt: number;
}

const memoryPendingStates = new Map<string, StoredDirectGooglePendingState>();
const inflightStateExchanges = new Map<
  string,
  Promise<DirectGoogleCallbackResult>
>();

export type DirectGoogleCallbackResult =
  | { handled: false }
  | { handled: true; ok: true }
  | { handled: true; ok: false; error: string };

function generateRandomHex(bytesLength = 24): string {
  const bytes = new Uint8Array(bytesLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function readStoredPendingMap(): Record<string, StoredDirectGooglePendingState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(DIRECT_GOOGLE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredDirectGooglePendingState>;
    if (!parsed || typeof parsed !== 'object') return {};
    const now = Date.now();
    const cleaned: Record<string, StoredDirectGooglePendingState> = {};
    for (const [key, entry] of Object.entries(parsed)) {
      if (
        entry &&
        typeof entry.state === 'string' &&
        typeof entry.clientProof === 'string' &&
        typeof entry.createdAt === 'number' &&
        now - entry.createdAt <= PENDING_STATE_TTL_MS
      ) {
        cleaned[key] = entry;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function writeStoredPendingMap(
  entries: Record<string, StoredDirectGooglePendingState>,
): void {
  if (typeof window === 'undefined') return;
  try {
    const keys = Object.keys(entries);
    if (keys.length === 0) {
      window.sessionStorage.removeItem(DIRECT_GOOGLE_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(
      DIRECT_GOOGLE_STORAGE_KEY,
      JSON.stringify(entries),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function savePendingState(entry: StoredDirectGooglePendingState): void {
  memoryPendingStates.set(entry.state, entry);
  const stored = readStoredPendingMap();
  stored[entry.state] = entry;
  writeStoredPendingMap(stored);
}

function peekPendingState(state: string): StoredDirectGooglePendingState | null {
  const inMem = memoryPendingStates.get(state);
  if (inMem && Date.now() - inMem.createdAt <= PENDING_STATE_TTL_MS) {
    return inMem;
  }
  const stored = readStoredPendingMap();
  return stored[state] ?? null;
}

function consumePendingState(state: string): StoredDirectGooglePendingState | null {
  const found = peekPendingState(state);
  memoryPendingStates.delete(state);
  const stored = readStoredPendingMap();
  if (stored[state]) {
    delete stored[state];
    writeStoredPendingMap(stored);
  }
  return found;
}

export function hasPendingDirectGoogleCallbackInUrl(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
): boolean {
  if (!search) return false;
  const params = new URLSearchParams(search.replace(/^\?/, ''));
  const state = params.get('state')?.trim() || '';
  if (!state) return false;
  if (!params.get('code') && !params.get('error')) return false;
  return Boolean(peekPendingState(state));
}

export async function startDirectGoogleOAuthRequest(): Promise<
  | { enabled: false }
  | { enabled: true; ok: true; url: string }
  | { enabled: true; ok: false; error: string }
> {
  try {
    const clientProof = generateRandomHex(24);
    const response = await fetch(resolveApiUrl('/api/auth/google/start'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        origin: typeof window !== 'undefined' ? window.location.origin : '',
        clientProof,
      }),
    });

    if (response.status === 503 || response.status === 404) {
      return { enabled: false };
    }

    const payload = (await response.json().catch(() => null)) as {
      enabled?: boolean;
      ok?: boolean;
      url?: string;
      state?: string;
      redirectUri?: string;
      error?: string;
    } | null;

    if (payload?.enabled === false) {
      return { enabled: false };
    }

    if (
      !response.ok ||
      !payload?.ok ||
      typeof payload.url !== 'string' ||
      typeof payload.state !== 'string'
    ) {
      return {
        enabled: true,
        ok: false,
        error:
          payload?.error ||
          'No se pudo iniciar el acceso con Google. Inténtalo nuevamente.',
      };
    }

    savePendingState({
      state: payload.state,
      clientProof,
      redirectUri: payload.redirectUri || '',
      createdAt: Date.now(),
    });

    return {
      enabled: true,
      ok: true,
      url: payload.url,
    };
  } catch {
    return { enabled: false };
  }
}

export async function completeDirectGoogleOAuthFromUrlParams(
  search: string,
  hash: string,
  supabaseClient: SupabaseClient | null,
): Promise<DirectGoogleCallbackResult> {
  const queryParams = new URLSearchParams((search || '').replace(/^\?/, ''));
  const hashParams = new URLSearchParams((hash || '').replace(/^#/, ''));
  const state = (queryParams.get('state') || hashParams.get('state') || '').trim();

  if (!state) {
    return { handled: false };
  }

  const inflight = inflightStateExchanges.get(state);
  if (inflight) {
    return inflight;
  }

  const pending = consumePendingState(state);
  if (!pending) {
    return { handled: false };
  }

  const runExchange = async (): Promise<DirectGoogleCallbackResult> => {
    const oauthError =
      queryParams.get('error_description') ||
      hashParams.get('error_description') ||
      queryParams.get('error') ||
      hashParams.get('error');

    if (oauthError) {
      return {
        handled: true,
        ok: false,
        error: oauthError,
      };
    }

    const code = (queryParams.get('code') || '').trim();
    if (!code) {
      return {
        handled: true,
        ok: false,
        error: 'Google no devolvió el código de autorización.',
      };
    }

    if (!supabaseClient) {
      return {
        handled: true,
        ok: false,
        error: 'Supabase no está configurado en este entorno.',
      };
    }

    try {
      const response = await fetch(resolveApiUrl('/api/auth/google/exchange'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code,
          state,
          clientProof: pending.clientProof,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        idToken?: string;
        nonce?: string;
        error?: string;
      } | null;

      if (
        !response.ok ||
        !payload?.ok ||
        typeof payload.idToken !== 'string' ||
        typeof payload.nonce !== 'string'
      ) {
        return {
          handled: true,
          ok: false,
          error:
            payload?.error ||
            'No se pudo validar tu cuenta de Google. Inténtalo de nuevo.',
        };
      }

      const { error: signInError } = await supabaseClient.auth.signInWithIdToken({
        provider: 'google',
        token: payload.idToken,
        nonce: payload.nonce,
      });

      if (signInError) {
        return {
          handled: true,
          ok: false,
          error: signInError.message,
        };
      }

      return { handled: true, ok: true };
    } catch {
      return {
        handled: true,
        ok: false,
        error: 'Error de red al conectar tu cuenta de Google.',
      };
    }
  };

  const promise = runExchange().finally(() => {
    inflightStateExchanges.delete(state);
  });
  inflightStateExchanges.set(state, promise);
  return promise;
}
