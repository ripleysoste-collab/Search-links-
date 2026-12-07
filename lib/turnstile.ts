import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import {
  getClientIp,
  parseCookies,
  type AuthenticatedRequestUser,
} from './planLimits.ts';
import { getQuotaSigningSecret } from './serverSecrets.ts';

export const TURNSTILE_HUMAN_COOKIE_NAME = 'sl_turnstile_human';
export const TURNSTILE_HUMAN_TTL_SECONDS = 24 * 60 * 60;
const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function cleanEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '').trim();
}

function isUsableTurnstileValue(value: string): boolean {
  return Boolean(
    value &&
      !/^TU_/i.test(value) &&
      !/^YOUR_/i.test(value) &&
      value.length >= 10,
  );
}

export function getTurnstileSecretKey(): string {
  return cleanEnv(process.env.TURNSTILE_SECRET_KEY);
}

export function getTurnstileSiteKey(): string {
  return (
    cleanEnv(process.env.TURNSTILE_SITE_KEY) ||
    cleanEnv(process.env.VITE_TURNSTILE_SITE_KEY)
  );
}

export function getTurnstilePublicConfig(): {
  enabled: boolean;
  siteKey: string;
} {
  const secretKey = getTurnstileSecretKey();
  const siteKey = getTurnstileSiteKey();
  const enabled =
    isUsableTurnstileValue(secretKey) && isUsableTurnstileValue(siteKey);
  return {
    enabled,
    siteKey: enabled ? siteKey : '',
  };
}

export function extractTurnstileTokenFromHeaders(
  headers: IncomingHttpHeaders,
): string {
  const raw = headers['x-turnstile-token'];
  const token = Array.isArray(raw) ? raw[0] : raw;
  if (typeof token !== 'string') return '';
  const clean = token.trim();
  if (clean.length < 10 || clean.length > 4096) return '';
  return clean;
}

export function normalizeTurnstileToken(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim();
  if (clean.length < 10 || clean.length > 4096) return '';
  return clean;
}

function resolveTurnstileCookieAttrs(headers: IncomingHttpHeaders): string {
  const proto =
    typeof headers['x-forwarded-proto'] === 'string'
      ? headers['x-forwarded-proto']
      : '';
  const origin = typeof headers.origin === 'string' ? headers.origin : '';
  const isHttps =
    proto.toLowerCase().includes('https') ||
    origin.toLowerCase().startsWith('https://');
  return isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax';
}

interface HumanCookiePayload {
  u: string;
  exp: number;
}

export function buildUserTurnstileCookieHeader(
  headers: IncomingHttpHeaders,
  userId: string,
): string {
  const payload: HumanCookiePayload = {
    u: userId,
    exp: Date.now() + TURNSTILE_HUMAN_TTL_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = crypto
    .createHmac('sha256', getQuotaSigningSecret())
    .update(`ts:${encoded}`)
    .digest('base64url');
  const signed = `${encoded}.${sig}`;
  const attrs = resolveTurnstileCookieAttrs(headers);
  return `${TURNSTILE_HUMAN_COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; ${attrs}; Max-Age=${TURNSTILE_HUMAN_TTL_SECONDS}`;
}

export function buildClearTurnstileCookieHeader(
  headers: IncomingHttpHeaders,
): string {
  const attrs = resolveTurnstileCookieAttrs(headers);
  return `${TURNSTILE_HUMAN_COOKIE_NAME}=; Path=/; HttpOnly; ${attrs}; Max-Age=0`;
}

export function hasValidUserTurnstileCookie(
  headers: IncomingHttpHeaders,
  userId: string | undefined | null,
): boolean {
  const cleanUserId = (userId || '').trim();
  if (!cleanUserId) return false;

  const cookies = parseCookies(
    typeof headers.cookie === 'string' ? headers.cookie : undefined,
  );
  const raw = cookies[TURNSTILE_HUMAN_COOKIE_NAME];
  if (!raw) return false;

  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return false;
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getQuotaSigningSecret())
    .update(`ts:${encoded}`)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as Partial<HumanCookiePayload>;
    if (
      typeof parsed?.u === 'string' &&
      parsed.u === cleanUserId &&
      typeof parsed?.exp === 'number' &&
      Number.isFinite(parsed.exp) &&
      parsed.exp > Date.now()
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

interface CloudflareSiteverifyResponse {
  success?: boolean;
  action?: string;
  hostname?: string;
  'error-codes'?: string[];
}

export async function verifyTurnstileToken(params: {
  token: string;
  remoteIp?: string;
  expectedAction?: string;
}): Promise<{
  verified: boolean;
  botDetected: boolean;
  errorCodes: string[];
}> {
  const secretKey = getTurnstileSecretKey();
  if (!isUsableTurnstileValue(secretKey)) {
    return {
      verified: false,
      botDetected: false,
      errorCodes: ['missing-input-secret'],
    };
  }

  const token = normalizeTurnstileToken(params.token);
  if (!token) {
    return {
      verified: false,
      botDetected: false,
      errorCodes: ['missing-input-response'],
    };
  }

  const form = new URLSearchParams();
  form.set('secret', secretKey);
  form.set('response', token);
  if (
    params.remoteIp &&
    params.remoteIp !== 'unknown' &&
    params.remoteIp.length <= 64
  ) {
    form.set('remoteip', params.remoteIp);
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: form.toString(),
      signal: AbortSignal.timeout(7_000),
    });

    if (!response.ok) {
      return {
        verified: false,
        botDetected: false,
        errorCodes: [`http-${response.status}`],
      };
    }

    const payload = (await response.json()) as CloudflareSiteverifyResponse;
    const errorCodes = Array.isArray(payload['error-codes'])
      ? payload['error-codes'].filter(
          (code): code is string => typeof code === 'string',
        )
      : [];

    if (payload.success !== true) {
      return {
        verified: false,
        botDetected: true,
        errorCodes,
      };
    }

    if (
      params.expectedAction &&
      typeof payload.action === 'string' &&
      payload.action.trim() &&
      payload.action.trim() !== params.expectedAction
    ) {
      return {
        verified: false,
        botDetected: true,
        errorCodes: ['action-mismatch'],
      };
    }

    return {
      verified: true,
      botDetected: false,
      errorCodes: [],
    };
  } catch {
    return {
      verified: false,
      botDetected: false,
      errorCodes: ['verification-request-failed'],
    };
  }
}

export async function ensureImageBankTurnstileAccess(params: {
  headers: IncomingHttpHeaders;
  remoteAddress?: string;
  authUser: AuthenticatedRequestUser | null;
}): Promise<{
  allowed: boolean;
  status: number;
  turnstileRequired: boolean;
  botDetected: boolean;
  setCookieHeader?: string;
}> {
  const config = getTurnstilePublicConfig();
  if (!config.enabled) {
    return {
      allowed: true,
      status: 200,
      turnstileRequired: false,
      botDetected: false,
    };
  }

  const { authUser, headers, remoteAddress } = params;

  // Logged-in users verify once per 24 hours via a signed HttpOnly cookie bound to userId.
  if (authUser && hasValidUserTurnstileCookie(headers, authUser.userId)) {
    return {
      allowed: true,
      status: 200,
      turnstileRequired: false,
      botDetected: false,
    };
  }

  // Guests ALWAYS require a fresh single-use Turnstile token per search (never persisted).
  const token = extractTurnstileTokenFromHeaders(headers);
  if (!token) {
    return {
      allowed: false,
      status: 403,
      turnstileRequired: true,
      botDetected: false,
    };
  }

  const clientIp = getClientIp(headers, remoteAddress);
  const check = await verifyTurnstileToken({
    token,
    remoteIp: clientIp,
    expectedAction: 'image_bank',
  });

  if (!check.verified) {
    return {
      allowed: false,
      status: 403,
      turnstileRequired: true,
      botDetected: check.botDetected,
    };
  }

  return {
    allowed: true,
    status: 200,
    turnstileRequired: false,
    botDetected: false,
    setCookieHeader: authUser
      ? buildUserTurnstileCookieHeader(headers, authUser.userId)
      : undefined,
  };
}
