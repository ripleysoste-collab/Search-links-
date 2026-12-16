import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import {
  isOriginAllowed,
  normalizeExactOrigin,
  parseAllowedOrigins,
} from './originSecurity.ts';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;

interface PendingGoogleOAuthState {
  clientProofHash: string;
  codeVerifier: string;
  rawNonce: string;
  redirectUri: string;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __botvexPendingGoogleOAuthStates?: Map<string, PendingGoogleOAuthState>;
};

const pendingStates = (globalStore.__botvexPendingGoogleOAuthStates ??=
  new Map<string, PendingGoogleOAuthState>());

function cleanEnvValue(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '').trim();
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function sha256Base64Url(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('base64url');
}

function pruneExpiredStates(now: number): void {
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) {
      pendingStates.delete(key);
    }
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
}

export function getGoogleOAuthCredentials(
  env: NodeJS.ProcessEnv = process.env,
): { clientId: string; clientSecret: string } {
  return {
    clientId: cleanEnvValue(env['GOOGLE_CLIENT_ID']),
    clientSecret: cleanEnvValue(env['GOOGLE_CLIENT_SECRET']),
  };
}

export function isDirectGoogleOAuthConfigured(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const { clientId, clientSecret } = getGoogleOAuthCredentials(env);
  return Boolean(clientId && clientSecret);
}

export function resolveGoogleOAuthRedirectOrigin(
  headers: IncomingHttpHeaders,
  rawClientOrigin?: unknown,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const allowList = parseAllowedOrigins(env);

  const appUrlOrigin = normalizeExactOrigin(cleanEnvValue(env['APP_URL']));
  const isHostedAppEnv = Boolean(
    appUrlOrigin &&
      (appUrlOrigin.endsWith('.run.app') || appUrlOrigin.includes('localhost')),
  );

  const clientOriginCandidate = normalizeExactOrigin(rawClientOrigin);
  if (
    clientOriginCandidate &&
    !isHostedAppEnv &&
    isOriginAllowed(clientOriginCandidate, allowList)
  ) {
    return clientOriginCandidate;
  }

  const headerOrigin =
    typeof headers.origin === 'string'
      ? normalizeExactOrigin(headers.origin)
      : null;
  if (
    headerOrigin &&
    !isHostedAppEnv &&
    isOriginAllowed(headerOrigin, allowList)
  ) {
    return headerOrigin;
  }

  if (appUrlOrigin) {
    return appUrlOrigin;
  }

  if (clientOriginCandidate && isOriginAllowed(clientOriginCandidate, allowList)) {
    return clientOriginCandidate;
  }

  if (headerOrigin && isOriginAllowed(headerOrigin, allowList)) {
    return headerOrigin;
  }

  const renderOrigin = normalizeExactOrigin(cleanEnvValue(env['RENDER_EXTERNAL_URL']));
  if (renderOrigin) {
    return renderOrigin;
  }

  const isProd =
    cleanEnvValue(env['NODE_ENV']).toLowerCase() === 'production';
  if (!isProd) {
    return 'http://localhost:3000';
  }

  return 'https://www.botvexapi.com';
}

export function startDirectGoogleOAuthSession(input: {
  clientProof: unknown;
  clientOrigin?: unknown;
  headers: IncomingHttpHeaders;
  env?: NodeJS.ProcessEnv;
}):
  | {
      ok: true;
      authUrl: string;
      state: string;
      redirectUri: string;
    }
  | { ok: false; status: number; error: string } {
  const env = input.env ?? process.env;
  const { clientId, clientSecret } = getGoogleOAuthCredentials(env);
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      status: 503,
      error: 'Direct Google OAuth is not configured.',
    };
  }

  const clientProof =
    typeof input.clientProof === 'string' ? input.clientProof.trim() : '';
  if (clientProof.length < 16 || clientProof.length > 256) {
    return {
      ok: false,
      status: 400,
      error: 'Solicitud de inicio de sesión inválida.',
    };
  }

  const origin = resolveGoogleOAuthRedirectOrigin(
    input.headers,
    input.clientOrigin,
    env,
  );
  const redirectUri = `${origin}/auth/callback`;

  const now = Date.now();
  pruneExpiredStates(now);

  const state = crypto.randomBytes(24).toString('hex');
  const rawNonce = crypto.randomBytes(24).toString('hex');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = sha256Base64Url(codeVerifier);
  const hashedNonce = sha256Hex(rawNonce);

  pendingStates.set(state, {
    clientProofHash: sha256Hex(clientProof),
    codeVerifier,
    rawNonce,
    redirectUri,
    expiresAt: now + STATE_TTL_MS,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce: hashedNonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
    access_type: 'online',
  });

  return {
    ok: true,
    authUrl: `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`,
    state,
    redirectUri,
  };
}

export async function exchangeDirectGoogleOAuthCode(
  input: {
    code: unknown;
    state: unknown;
    clientProof: unknown;
    env?: NodeJS.ProcessEnv;
  },
  fetchFn: typeof fetch = fetch,
): Promise<
  | {
      ok: true;
      idToken: string;
      nonce: string;
    }
  | { ok: false; status: number; error: string }
> {
  const env = input.env ?? process.env;
  const { clientId, clientSecret } = getGoogleOAuthCredentials(env);
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      status: 400,
      error: 'Direct Google OAuth is not configured.',
    };
  }

  const code = typeof input.code === 'string' ? input.code.trim() : '';
  const state = typeof input.state === 'string' ? input.state.trim() : '';
  const clientProof =
    typeof input.clientProof === 'string' ? input.clientProof.trim() : '';

  if (!code || !state || clientProof.length < 16) {
    return {
      ok: false,
      status: 400,
      error: 'Faltan parámetros para completar el inicio de sesión con Google.',
    };
  }

  const entry = pendingStates.get(state);
  if (!entry) {
    return {
      ok: false,
      status: 400,
      error: 'La sesión de Google expiró o ya fue utilizada. Inténtalo de nuevo.',
    };
  }

  // Enforce single-use regardless of downstream outcome
  pendingStates.delete(state);

  if (entry.expiresAt <= Date.now()) {
    return {
      ok: false,
      status: 400,
      error: 'La sesión de Google expiró. Inténtalo nuevamente.',
    };
  }

  const expectedBuf = Buffer.from(entry.clientProofHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(clientProof), 'utf8');
  const proofValid =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);

  if (!proofValid) {
    return {
      ok: false,
      status: 403,
      error: 'Validación de sesión inválida. Recarga la página e inténtalo de nuevo.',
    };
  }

  try {
    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: entry.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: entry.codeVerifier,
    });

    const tokenResponse = await fetchFn(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
    });

    const rawText = await tokenResponse.text();
    let parsed: { id_token?: unknown; error?: unknown; error_description?: unknown } | null =
      null;
    try {
      parsed = JSON.parse(rawText) as {
        id_token?: unknown;
        error?: unknown;
        error_description?: unknown;
      };
    } catch {
      parsed = null;
    }

    if (!tokenResponse.ok || !parsed || typeof parsed.id_token !== 'string' || !parsed.id_token) {
      const detail =
        typeof parsed?.error_description === 'string' && parsed.error_description.trim()
          ? parsed.error_description.trim()
          : typeof parsed?.error === 'string' && parsed.error.trim()
            ? parsed.error.trim()
            : 'No se pudo verificar la respuesta de Google.';
      return {
        ok: false,
        status: 400,
        error: detail,
      };
    }

    return {
      ok: true,
      idToken: parsed.id_token,
      nonce: entry.rawNonce,
    };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'Error de conexión al validar el acceso con Google.',
    };
  }
}

export function clearPendingGoogleOAuthStatesForTest(): void {
  pendingStates.clear();
}
