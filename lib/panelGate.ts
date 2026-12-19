import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { getClientIp, verifySupabaseBearerUser } from './planLimits.ts';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const ATTEMPT_DECAY_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 15 * 60 * 1000;
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW_STEPS = 1;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

let ephemeralSessionKey: Buffer | null = null;

interface AttemptState {
  count: number;
  firstFailedAt: number;
  lockedUntilMs: number;
}

const failedAttempts = new Map<string, AttemptState>();
const revokedTokens = new Map<string, number>();
const usedTotpSteps = new Map<string, number>();

function cleanEnvValue(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']|["']$/g, '').trim();
}

export function getConfiguredPanelAdminEmail(): string {
  return cleanEnvValue(process.env.ADMIN_PANEL_EMAIL).toLowerCase();
}

export function isPanelAdminEmail(email?: string | null): boolean {
  const configured = getConfiguredPanelAdminEmail();
  const clean = (email || '').trim().toLowerCase();
  return Boolean(configured && clean && clean === configured);
}

function getConfiguredPanelPassword(): string {
  return cleanEnvValue(process.env.ADMIN_PANEL_PASSWORD);
}

function decodeBase32(input: string): Buffer | null {
  const normalized = input
    .toUpperCase()
    .replace(/[\s-]+/g, '')
    .replace(/=+$/, '');
  if (!normalized) return null;

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < normalized.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(normalized[i]);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  const out = Buffer.from(bytes);
  return out.length >= 10 ? out : null;
}

function getConfiguredTotpKey(): Buffer | null {
  const raw = cleanEnvValue(process.env.ADMIN_PANEL_TOTP_SECRET);
  if (!raw) return null;
  return decodeBase32(raw);
}

function getSessionSigningKey(): Buffer {
  const envSecret = cleanEnvValue(process.env.ADMIN_PANEL_SESSION_SECRET);
  if (envSecret.length >= 16) {
    return crypto
      .createHash('sha256')
      .update(`botvex:panel-gate:session:v1:${envSecret}`, 'utf8')
      .digest();
  }
  if (!ephemeralSessionKey) {
    ephemeralSessionKey = crypto.randomBytes(32);
  }
  return ephemeralSessionKey;
}

function safeDigestEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function computeTotpCode(secret: Buffer, counterStep: number): string {
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counterStep));
  const hmac = crypto.createHmac('sha1', secret).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, '0');
}

function pruneExpiredMaps(now: number): void {
  for (const [key, state] of failedAttempts.entries()) {
    const decayed = now - state.firstFailedAt > ATTEMPT_DECAY_MS;
    if (state.lockedUntilMs <= now && decayed) {
      failedAttempts.delete(key);
    }
  }
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(jti);
    }
  }
  for (const [stepKey, exp] of usedTotpSteps.entries()) {
    if (exp <= now) {
      usedTotpSteps.delete(stepKey);
    }
  }
}

function getAttemptKey(userId: string, ip: string): string {
  return `${userId}:${ip}`;
}

function getLockState(
  userId: string,
  ip: string,
  now: number,
): { locked: boolean; lockedUntilMs: number; remainingAttempts: number } {
  const key = getAttemptKey(userId, ip);
  const existing = failedAttempts.get(key);
  if (!existing) {
    return {
      locked: false,
      lockedUntilMs: 0,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }
  if (existing.lockedUntilMs > now) {
    return {
      locked: true,
      lockedUntilMs: existing.lockedUntilMs,
      remainingAttempts: 0,
    };
  }
  if (now - existing.firstFailedAt > ATTEMPT_DECAY_MS) {
    failedAttempts.delete(key);
    return {
      locked: false,
      lockedUntilMs: 0,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }
  return {
    locked: false,
    lockedUntilMs: 0,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - existing.count),
  };
}

function recordFailedAttempt(
  userId: string,
  ip: string,
  now: number,
): { locked: boolean; lockedUntilMs: number; remainingAttempts: number } {
  const key = getAttemptKey(userId, ip);
  const current = failedAttempts.get(key);
  let next: AttemptState;
  if (
    !current ||
    (current.lockedUntilMs <= now && now - current.firstFailedAt > ATTEMPT_DECAY_MS)
  ) {
    next = { count: 1, firstFailedAt: now, lockedUntilMs: 0 };
  } else {
    next = {
      count: current.count + 1,
      firstFailedAt: current.firstFailedAt,
      lockedUntilMs: current.lockedUntilMs,
    };
  }
  if (next.count >= MAX_FAILED_ATTEMPTS) {
    next.lockedUntilMs = now + LOCKOUT_WINDOW_MS;
  }
  failedAttempts.set(key, next);
  return {
    locked: next.lockedUntilMs > now,
    lockedUntilMs: next.lockedUntilMs,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - next.count),
  };
}

interface GateTokenPayload {
  uid: string;
  jti: string;
  iat: number;
  exp: number;
}

function issueGateToken(userId: string, now: number): {
  token: string;
  expiresAt: string;
  expiresInSeconds: number;
} {
  const payload: GateTokenPayload = {
    uid: userId,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encoded, 'utf8')
    .digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(payload.exp).toISOString(),
    expiresInSeconds: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export function extractGateTokenHeader(headers: IncomingHttpHeaders): string {
  const raw = headers['x-panel-gate-token'];
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0].trim();
  return '';
}

function verifyGateToken(
  token: string,
  expectedUserId: string,
  now: number,
): GateTokenPayload | null {
  if (!token || token.length > 1024) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encoded, 'utf8')
    .digest('base64url');
  if (!safeDigestEqual(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as Partial<GateTokenPayload>;
    if (
      typeof decoded.uid !== 'string' ||
      typeof decoded.jti !== 'string' ||
      typeof decoded.exp !== 'number' ||
      typeof decoded.iat !== 'number'
    ) {
      return null;
    }
    if (decoded.uid !== expectedUserId) return null;
    if (decoded.exp <= now) return null;
    if (revokedTokens.has(decoded.jti)) return null;
    return decoded as GateTokenPayload;
  } catch {
    return null;
  }
}

export type PanelGateApiResult<T> =
  | ({ ok: true } & T)
  | {
      ok: false;
      status: number;
      error: string;
      code?: string;
      retryAfterSeconds?: number;
      remainingAttempts?: number;
      missingVars?: string[];
    };

export async function getPanelGateStatus(
  headers: IncomingHttpHeaders,
  remoteAddress?: string,
): Promise<
  PanelGateApiResult<{
    eligible: true;
    passwordConfigured: boolean;
    totpConfigured: boolean;
    ready: boolean;
    missingVars: string[];
    unlocked: boolean;
    expiresAt: string | null;
    locked: boolean;
    retryAfterSeconds: number;
    remainingAttempts: number;
  }>
> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const passwordConfigured = Boolean(getConfiguredPanelPassword());
  const totpConfigured = Boolean(getConfiguredTotpKey());
  const missingVars: string[] = [];
  if (!passwordConfigured) missingVars.push('ADMIN_PANEL_PASSWORD');
  if (!totpConfigured) missingVars.push('ADMIN_PANEL_TOTP_SECRET');

  const clientIp = getClientIp(headers, remoteAddress);
  const lockState = getLockState(authUser.userId, clientIp, now);
  const token = extractGateTokenHeader(headers);
  const verifiedPayload = token
    ? verifyGateToken(token, authUser.userId, now)
    : null;

  return {
    ok: true,
    eligible: true,
    passwordConfigured,
    totpConfigured,
    ready: missingVars.length === 0,
    missingVars,
    unlocked: Boolean(verifiedPayload),
    expiresAt: verifiedPayload ? new Date(verifiedPayload.exp).toISOString() : null,
    locked: lockState.locked,
    retryAfterSeconds: lockState.locked
      ? Math.max(1, Math.ceil((lockState.lockedUntilMs - now) / 1000))
      : 0,
    remainingAttempts: lockState.remainingAttempts,
  };
}

export async function unlockPanelGate(input: {
  headers: IncomingHttpHeaders;
  remoteAddress?: string;
  password: unknown;
  totpCode: unknown;
}): Promise<
  PanelGateApiResult<{
    gateToken: string;
    expiresAt: string;
    expiresInSeconds: number;
  }>
> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const configuredPassword = getConfiguredPanelPassword();
  const totpKey = getConfiguredTotpKey();
  const missingVars: string[] = [];
  if (!configuredPassword) missingVars.push('ADMIN_PANEL_PASSWORD');
  if (!totpKey) missingVars.push('ADMIN_PANEL_TOTP_SECRET');
  if (missingVars.length > 0) {
    return {
      ok: false,
      status: 503,
      code: 'NOT_CONFIGURED',
      missingVars,
      error:
        'Faltan variables privadas en el servidor para habilitar el doble filtro.',
    };
  }

  const clientIp = getClientIp(input.headers, input.remoteAddress);
  const currentLock = getLockState(authUser.userId, clientIp, now);
  if (currentLock.locked) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((currentLock.lockedUntilMs - now) / 1000),
    );
    return {
      ok: false,
      status: 429,
      code: 'LOCKED',
      retryAfterSeconds,
      remainingAttempts: 0,
      error: 'Demasiados intentos fallidos. Espera antes de volver a intentar.',
    };
  }

  const suppliedPassword =
    typeof input.password === 'string' ? input.password : '';
  const suppliedTotp =
    typeof input.totpCode === 'string'
      ? input.totpCode.replace(/\s+/g, '')
      : '';

  const passwordValid =
    suppliedPassword.length > 0 &&
    safeDigestEqual(suppliedPassword, configuredPassword);

  let matchedStep: number | null = null;
  if (/^\d{6}$/.test(suppliedTotp) && totpKey) {
    const currentStep = Math.floor(now / 1000 / TOTP_STEP_SECONDS);
    for (let offset = -TOTP_WINDOW_STEPS; offset <= TOTP_WINDOW_STEPS; offset++) {
      const candidateStep = currentStep + offset;
      const expected = computeTotpCode(totpKey, candidateStep);
      if (safeDigestEqual(suppliedTotp, expected)) {
        matchedStep = candidateStep;
        break;
      }
    }
  }

  const totpStepKey =
    matchedStep !== null ? `${authUser.userId}:${matchedStep}` : '';
  const totpReplayed =
    matchedStep !== null && usedTotpSteps.has(totpStepKey);

  if (!passwordValid || matchedStep === null || totpReplayed) {
    const afterFailure = recordFailedAttempt(authUser.userId, clientIp, now);
    if (afterFailure.locked) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((afterFailure.lockedUntilMs - now) / 1000),
      );
      return {
        ok: false,
        status: 429,
        code: 'LOCKED',
        retryAfterSeconds,
        remainingAttempts: 0,
        error:
          'Demasiados intentos fallidos. Acceso bloqueado temporalmente por 15 minutos.',
      };
    }
    return {
      ok: false,
      status: 401,
      code: totpReplayed ? 'TOTP_REUSED' : 'INVALID_CREDENTIALS',
      remainingAttempts: afterFailure.remainingAttempts,
      error: totpReplayed
        ? 'Ese código ya fue utilizado. Espera el siguiente código de 6 dígitos.'
        : 'Contraseña o código del autenticador incorrectos.',
    };
  }

  failedAttempts.delete(getAttemptKey(authUser.userId, clientIp));
  usedTotpSteps.set(
    totpStepKey,
    now + (TOTP_WINDOW_STEPS + 2) * TOTP_STEP_SECONDS * 1000,
  );

  const issued = issueGateToken(authUser.userId, now);
  return {
    ok: true,
    gateToken: issued.token,
    expiresAt: issued.expiresAt,
    expiresInSeconds: issued.expiresInSeconds,
  };
}

export async function verifyPanelGateSession(
  headers: IncomingHttpHeaders,
): Promise<
  PanelGateApiResult<{
    unlocked: true;
    expiresAt: string;
    email: string;
  }>
> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const token = extractGateTokenHeader(headers);
  const payload = verifyGateToken(token, authUser.userId, now);
  if (!payload) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'La sesión protegida expiró o fue bloqueada.',
    };
  }

  return {
    ok: true,
    unlocked: true,
    expiresAt: new Date(payload.exp).toISOString(),
    email: authUser.email,
  };
}

export async function lockPanelGateSession(
  headers: IncomingHttpHeaders,
): Promise<PanelGateApiResult<{ locked: true }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const token = extractGateTokenHeader(headers);
  const payload = verifyGateToken(token, authUser.userId, now);
  if (payload) {
    revokedTokens.set(payload.jti, payload.exp);
  }

  return { ok: true, locked: true };
}
