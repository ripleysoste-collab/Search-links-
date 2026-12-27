import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import {
  getClientIp,
  getMonthlyApiRequestsForServiceScope,
  getPlanLimitsForTier,
  resolveUserPlanTier,
  verifySupabaseBearerUser,
  type PlanTier,
} from './planLimits.ts';
import {
  blockAccountPermanently,
  listAllAccountModerationMap,
  restoreAccountFromReview,
  setAccountUnderReview,
  type AccountModerationRecord,
  type AccountModerationStatus,
} from './accountModeration.ts';
import { getModerationReasonByCode } from './moderationReasons.ts';
import { sendModerationNoticeEmail } from './resendEmail.ts';
import {
  readCorporatePausesForAdmin,
  saveCorporatePauses,
  type CorporatePausesState,
} from './corporatePauses.ts';
import {
  addSuspendedService,
  readSuspendedServicesForAdmin,
  removeSuspendedService,
  type SuspendedServiceEntry,
} from './suspendedServices.ts';
import {
  isValidVisionAgentId,
  listVisionAgentsForAdminTest,
  runSingleVisionAgentTest,
  type AdminVisionAgentInfo,
  type AdminVisionTestResult,
} from './geminiMapper.ts';
import {
  listFileBranchItems,
  resolveSafeFileBranchEntry,
  type FileBranchDefinition,
  type FileBranchItem,
} from './fileBranch.ts';
import {
  extractBearerToken,
  extractCloudApiKeyFromHeaders,
  verifyPersistentCloudApiKey,
} from './cloudApiKeyStore.ts';
import fs from 'node:fs';
import { getSupabaseAdminClient } from './supabaseServer.ts';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const ATTEMPT_DECAY_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 15 * 60 * 1000;
const VAULT_IP_DECAY_MS = 24 * 60 * 60 * 1000;
const VAULT_LOCK_STEPS_SECONDS: Record<number, number> = {
  2: 30,
  3: 120,
  4: 900,
};
const VAULT_MAX_LOCK_SECONDS = 24 * 60 * 60;
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW_STEPS = 1;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const MIN_RECOVERY_PATH_LENGTH = 100;
const MAX_RECOVERY_PATH_LENGTH = 512;
const RECOVERY_SESSION_TTL_MS = 10 * 60 * 1000;
const RECOVERY_IP_MAX_ATTEMPTS = 12;
const RECOVERY_IP_LOCK_WINDOW_MS = 15 * 60 * 1000;
const RECOVERY_IP_DECAY_MS = 15 * 60 * 1000;
const RECOVERY_TOKEN_SUBJECT = 'panel:recovery-session';
const RECOVERY_SEGMENT_PATTERN = /^[A-Za-z0-9._~/-]+$/;

let ephemeralSessionKey: Buffer | null = null;

interface AttemptState {
  count: number;
  firstFailedAt: number;
  lockedUntilMs: number;
}

interface VaultIpState {
  failedCount: number;
  lastFailedAt: number;
  lockedUntilMs: number;
}

const failedAttempts = new Map<string, AttemptState>();
const recoveryIpAttempts = new Map<string, AttemptState>();
const vaultIpAttempts = new Map<string, VaultIpState>();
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

function getConfiguredVaultAccessKey(): string {
  return cleanEnvValue(process.env.ADMIN_PANEL_ACCESS_KEY);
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
  for (const [ipKey, state] of recoveryIpAttempts.entries()) {
    const decayed = now - state.firstFailedAt > RECOVERY_IP_DECAY_MS;
    if (state.lockedUntilMs <= now && decayed) {
      recoveryIpAttempts.delete(ipKey);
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
  for (const [ipKey, state] of vaultIpAttempts.entries()) {
    if (
      state.lockedUntilMs <= now &&
      now - state.lastFailedAt > VAULT_IP_DECAY_MS
    ) {
      vaultIpAttempts.delete(ipKey);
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

export type PanelTokenKind = 'gate' | 'vault' | 'recovery';

export interface GateTokenPayload {
  uid: string;
  jti: string;
  kind: PanelTokenKind;
  iat: number;
  exp: number;
}

function buildSignedPanelToken(
  userId: string,
  now: number,
  kind: PanelTokenKind,
  ttlMs: number,
): {
  token: string;
  expiresAt: string;
  expiresInSeconds: number;
} {
  const payload: GateTokenPayload = {
    uid: userId,
    jti: crypto.randomBytes(16).toString('hex'),
    kind,
    iat: now,
    exp: now + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encoded, 'utf8')
    .digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(payload.exp).toISOString(),
    expiresInSeconds: Math.floor(ttlMs / 1000),
  };
}

export function issueGateToken(
  userId: string,
  now: number,
  kind: 'gate' | 'vault',
): {
  token: string;
  expiresAt: string;
  expiresInSeconds: number;
} {
  return buildSignedPanelToken(userId, now, kind, SESSION_TTL_MS);
}

export function extractGateTokenHeader(headers: IncomingHttpHeaders): string {
  const raw = headers['x-panel-gate-token'];
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0].trim();
  return '';
}

export function extractVaultTokenHeader(headers: IncomingHttpHeaders): string {
  const raw = headers['x-panel-vault-token'];
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0].trim();
  return '';
}

export function verifyGateToken(
  token: string,
  expectedUserId: string,
  now: number,
  expectedKind: PanelTokenKind,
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
      (decoded.kind !== 'gate' &&
        decoded.kind !== 'vault' &&
        decoded.kind !== 'recovery') ||
      typeof decoded.exp !== 'number' ||
      typeof decoded.iat !== 'number'
    ) {
      return null;
    }
    if (decoded.kind !== expectedKind) return null;
    if (decoded.uid !== expectedUserId) return null;
    if (decoded.exp <= now) return null;
    if (revokedTokens.has(decoded.jti)) return null;
    return decoded as GateTokenPayload;
  } catch {
    return null;
  }
}

export function normalizeRecoveryPathCandidate(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let candidate = cleanEnvValue(raw);
  if (!candidate) return '';

  if (/^https?:\/\//i.test(candidate)) {
    try {
      const parsed = new URL(candidate);
      candidate = parsed.pathname;
    } catch {
      return '';
    }
  } else {
    candidate = candidate.split('?')[0].split('#')[0];
  }

  candidate = candidate.replace(/^\/+|\/+$/g, '');
  if (!candidate || candidate.length > MAX_RECOVERY_PATH_LENGTH) {
    return '';
  }
  if (
    candidate.includes('..') ||
    candidate.includes('//') ||
    !RECOVERY_SEGMENT_PATTERN.test(candidate)
  ) {
    return '';
  }

  const lower = candidate.toLowerCase();
  if (
    lower === 'api' ||
    lower.startsWith('api/') ||
    lower === 'auth' ||
    lower.startsWith('auth/') ||
    lower === 'assets' ||
    lower.startsWith('assets/') ||
    lower === '_next' ||
    lower.startsWith('_next/') ||
    lower === '.well-known' ||
    lower.startsWith('.well-known/')
  ) {
    return '';
  }

  return candidate;
}

export function isValidConfiguredRecoveryPath(raw: unknown): boolean {
  const normalized = normalizeRecoveryPathCandidate(raw);
  return (
    normalized.length >= MIN_RECOVERY_PATH_LENGTH &&
    normalized.length <= MAX_RECOVERY_PATH_LENGTH
  );
}

export function getConfiguredRecoveryPath(): string {
  const normalized = normalizeRecoveryPathCandidate(
    process.env.ADMIN_PANEL_RECOVERY_PATH,
  );
  return normalized.length >= MIN_RECOVERY_PATH_LENGTH ? normalized : '';
}

export function issueRecoverySessionToken(now = Date.now()): {
  token: string;
  expiresAt: string;
  expiresInSeconds: number;
} {
  return buildSignedPanelToken(
    RECOVERY_TOKEN_SUBJECT,
    now,
    'recovery',
    RECOVERY_SESSION_TTL_MS,
  );
}

export function verifyRecoverySessionToken(
  token: string,
  now = Date.now(),
): GateTokenPayload | null {
  return verifyGateToken(token, RECOVERY_TOKEN_SUBJECT, now, 'recovery');
}

function getRecoveryIpLockState(
  ip: string,
  now: number,
): { locked: boolean; retryAfterSeconds: number } {
  const state = recoveryIpAttempts.get(ip);
  if (!state) return { locked: false, retryAfterSeconds: 0 };
  if (state.lockedUntilMs > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((state.lockedUntilMs - now) / 1000)),
    };
  }
  if (now - state.firstFailedAt > RECOVERY_IP_DECAY_MS) {
    recoveryIpAttempts.delete(ip);
  }
  return { locked: false, retryAfterSeconds: 0 };
}

function recordRecoveryIpFailure(
  ip: string,
  now: number,
): { locked: boolean; retryAfterSeconds: number } {
  const prev = recoveryIpAttempts.get(ip);
  const nextCount =
    !prev ||
    (prev.lockedUntilMs <= now && now - prev.firstFailedAt > RECOVERY_IP_DECAY_MS)
      ? 1
      : prev.count + 1;
  const firstFailedAt =
    !prev ||
    (prev.lockedUntilMs <= now && now - prev.firstFailedAt > RECOVERY_IP_DECAY_MS)
      ? now
      : prev.firstFailedAt;
  const lockedUntilMs =
    nextCount >= RECOVERY_IP_MAX_ATTEMPTS ? now + RECOVERY_IP_LOCK_WINDOW_MS : 0;

  recoveryIpAttempts.set(ip, {
    count: nextCount,
    firstFailedAt,
    lockedUntilMs,
  });

  return {
    locked: lockedUntilMs > now,
    retryAfterSeconds: lockedUntilMs > now
      ? Math.max(1, Math.ceil((lockedUntilMs - now) / 1000))
      : 0,
  };
}

export function verifyPanelRecoveryAccess(input: {
  headers: IncomingHttpHeaders;
  remoteAddress?: string;
  pathname?: unknown;
  recoveryToken?: unknown;
  now?: number;
}): PanelGateApiResult<{
  matched: boolean;
  recoveryToken?: string;
  expiresAt?: string;
}> {
  const now = input.now ?? Date.now();
  pruneExpiredMaps(now);

  const configured = getConfiguredRecoveryPath();
  const clientIp = getClientIp(input.headers, input.remoteAddress);
  const ipLock = getRecoveryIpLockState(clientIp, now);
  if (ipLock.locked) {
    return {
      ok: false,
      status: 429,
      code: 'LOCKED',
      retryAfterSeconds: ipLock.retryAfterSeconds,
      error: 'Demasiados intentos.',
    };
  }

  const rawToken =
    typeof input.recoveryToken === 'string' ? input.recoveryToken.trim() : '';
  if (rawToken) {
    const tokenPayload = verifyRecoverySessionToken(rawToken, now);
    if (configured && tokenPayload) {
      recoveryIpAttempts.delete(clientIp);
      return {
        ok: true,
        matched: true,
        recoveryToken: rawToken,
        expiresAt: new Date(tokenPayload.exp).toISOString(),
      };
    }
    recordRecoveryIpFailure(clientIp, now);
    return { ok: true, matched: false };
  }

  const candidate = normalizeRecoveryPathCandidate(input.pathname);
  if (
    !configured ||
    !candidate ||
    candidate.length < MIN_RECOVERY_PATH_LENGTH ||
    !safeDigestEqual(candidate, configured)
  ) {
    recordRecoveryIpFailure(clientIp, now);
    return { ok: true, matched: false };
  }

  recoveryIpAttempts.delete(clientIp);
  const issued = issueRecoverySessionToken(now);
  return {
    ok: true,
    matched: true,
    recoveryToken: issued.token,
    expiresAt: issued.expiresAt,
  };
}

export function verifyPanelStageTokens(input: {
  headers: IncomingHttpHeaders;
  userId: string;
  now?: number;
}):
  | { ok: true; gatePayload: GateTokenPayload; vaultPayload: GateTokenPayload }
  | { ok: false; code: 'GATE_EXPIRED' | 'VAULT_EXPIRED'; error: string } {
  const now = input.now ?? Date.now();
  const gateToken = extractGateTokenHeader(input.headers);
  const gatePayload = verifyGateToken(gateToken, input.userId, now, 'gate');
  if (!gatePayload) {
    return {
      ok: false,
      code: 'GATE_EXPIRED',
      error: 'La verificación inicial expiró.',
    };
  }

  const vaultToken = extractVaultTokenHeader(input.headers);
  const vaultPayload = verifyGateToken(vaultToken, input.userId, now, 'vault');
  if (!vaultPayload || vaultPayload.jti === gatePayload.jti) {
    return {
      ok: false,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  return { ok: true, gatePayload, vaultPayload };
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
    ? verifyGateToken(token, authUser.userId, now, 'gate')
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
    const revealTotpReuse = passwordValid && totpReplayed;
    return {
      ok: false,
      status: 401,
      code: revealTotpReuse ? 'TOTP_REUSED' : 'INVALID_CREDENTIALS',
      remainingAttempts: afterFailure.remainingAttempts,
      error: revealTotpReuse
        ? 'Ese código ya fue utilizado. Espera el siguiente código de 6 dígitos.'
        : 'Contraseña o código del autenticador incorrectos.',
    };
  }

  failedAttempts.delete(getAttemptKey(authUser.userId, clientIp));
  usedTotpSteps.set(
    totpStepKey,
    now + (TOTP_WINDOW_STEPS + 2) * TOTP_STEP_SECONDS * 1000,
  );

  const issued = issueGateToken(authUser.userId, now, 'gate');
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
  const payload = verifyGateToken(token, authUser.userId, now, 'gate');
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
  const payload = verifyGateToken(token, authUser.userId, now, 'gate');
  if (payload) {
    revokedTokens.set(payload.jti, payload.exp);
  }
  const vaultToken = extractVaultTokenHeader(headers);
  const vaultPayload = verifyGateToken(vaultToken, authUser.userId, now, 'vault');
  if (vaultPayload) {
    revokedTokens.set(vaultPayload.jti, vaultPayload.exp);
  }

  return { ok: true, locked: true };
}

function getVaultIpLockState(
  ip: string,
  now: number,
): {
  locked: boolean;
  lockedUntilMs: number;
  retryAfterSeconds: number;
  failedCount: number;
  is24hLock: boolean;
} {
  const state = vaultIpAttempts.get(ip);
  if (!state) {
    return {
      locked: false,
      lockedUntilMs: 0,
      retryAfterSeconds: 0,
      failedCount: 0,
      is24hLock: false,
    };
  }
  if (state.lockedUntilMs > now) {
    return {
      locked: true,
      lockedUntilMs: state.lockedUntilMs,
      retryAfterSeconds: Math.max(1, Math.ceil((state.lockedUntilMs - now) / 1000)),
      failedCount: state.failedCount,
      is24hLock: state.failedCount >= 5,
    };
  }
  if (now - state.lastFailedAt > VAULT_IP_DECAY_MS) {
    vaultIpAttempts.delete(ip);
    return {
      locked: false,
      lockedUntilMs: 0,
      retryAfterSeconds: 0,
      failedCount: 0,
      is24hLock: false,
    };
  }
  return {
    locked: false,
    lockedUntilMs: 0,
    retryAfterSeconds: 0,
    failedCount: state.failedCount,
    is24hLock: false,
  };
}

function recordVaultIpFailure(
  ip: string,
  now: number,
): {
  locked: boolean;
  retryAfterSeconds: number;
  failedCount: number;
  is24hLock: boolean;
} {
  const prev = vaultIpAttempts.get(ip);
  const baseCount =
    prev && now - prev.lastFailedAt <= VAULT_IP_DECAY_MS
      ? prev.failedCount
      : 0;
  const nextCount = baseCount + 1;
  const lockSeconds =
    nextCount >= 5
      ? VAULT_MAX_LOCK_SECONDS
      : (VAULT_LOCK_STEPS_SECONDS[nextCount] ?? 0);
  const lockedUntilMs = lockSeconds > 0 ? now + lockSeconds * 1000 : 0;

  vaultIpAttempts.set(ip, {
    failedCount: nextCount,
    lastFailedAt: now,
    lockedUntilMs,
  });

  return {
    locked: lockSeconds > 0,
    retryAfterSeconds: lockSeconds,
    failedCount: nextCount,
    is24hLock: nextCount >= 5,
  };
}

export async function getPanelVaultStatus(
  headers: IncomingHttpHeaders,
  remoteAddress?: string,
): Promise<
  PanelGateApiResult<{
    configured: boolean;
    locked: boolean;
    retryAfterSeconds: number;
    failedCount: number;
    is24hLock: boolean;
    unlocked: boolean;
    expiresAt: string | null;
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

  const gateToken = extractGateTokenHeader(headers);
  const gatePayload = verifyGateToken(gateToken, authUser.userId, now, 'gate');
  if (!gatePayload) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'La verificación inicial expiró.',
    };
  }

  const clientIp = getClientIp(headers, remoteAddress);
  const ipState = getVaultIpLockState(clientIp, now);
  const vaultToken = extractVaultTokenHeader(headers);
  const rawVaultPayload = vaultToken
    ? verifyGateToken(vaultToken, authUser.userId, now, 'vault')
    : null;
  const vaultPayload =
    rawVaultPayload && rawVaultPayload.jti !== gatePayload.jti
      ? rawVaultPayload
      : null;

  return {
    ok: true,
    configured: getConfiguredVaultAccessKey().length === 15,
    locked: ipState.locked,
    retryAfterSeconds: ipState.retryAfterSeconds,
    failedCount: ipState.failedCount,
    is24hLock: ipState.is24hLock,
    unlocked: Boolean(vaultPayload),
    expiresAt: vaultPayload ? new Date(vaultPayload.exp).toISOString() : null,
  };
}

export async function unlockPanelVault(input: {
  headers: IncomingHttpHeaders;
  remoteAddress?: string;
  accessKey: unknown;
}): Promise<
  PanelGateApiResult<{
    vaultToken: string;
    expiresAt: string;
    expiresInSeconds: number;
  }> & { is24hLock?: boolean; failedCount?: number }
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

  const gateToken = extractGateTokenHeader(input.headers);
  const gatePayload = verifyGateToken(gateToken, authUser.userId, now, 'gate');
  if (!gatePayload) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'La verificación inicial expiró.',
    };
  }

  const configuredKey = getConfiguredVaultAccessKey();
  if (configuredKey.length !== 15) {
    return {
      ok: false,
      status: 503,
      code: 'NOT_CONFIGURED',
      missingVars: ['ADMIN_PANEL_ACCESS_KEY'],
      error: 'Configura ADMIN_PANEL_ACCESS_KEY (15 caracteres) en el servidor.',
    };
  }

  const clientIp = getClientIp(input.headers, input.remoteAddress);
  const currentLock = getVaultIpLockState(clientIp, now);
  if (currentLock.locked) {
    return {
      ok: false,
      status: 429,
      code: 'LOCKED',
      retryAfterSeconds: currentLock.retryAfterSeconds,
      failedCount: currentLock.failedCount,
      is24hLock: currentLock.is24hLock,
      error: currentLock.is24hLock
        ? 'IP bloqueada por 24 horas.'
        : 'IP bloqueada temporalmente.',
    };
  }

  const suppliedKey =
    typeof input.accessKey === 'string' ? input.accessKey.trim() : '';
  const valid =
    suppliedKey.length === 15 && safeDigestEqual(suppliedKey, configuredKey);

  if (!valid) {
    const after = recordVaultIpFailure(clientIp, now);
    if (after.locked) {
      return {
        ok: false,
        status: 429,
        code: 'LOCKED',
        retryAfterSeconds: after.retryAfterSeconds,
        failedCount: after.failedCount,
        is24hLock: after.is24hLock,
        error: after.is24hLock
          ? 'IP bloqueada por 24 horas.'
          : 'IP bloqueada temporalmente.',
      };
    }
    return {
      ok: false,
      status: 401,
      code: 'INVALID_ACCESS_KEY',
      failedCount: after.failedCount,
      remainingAttempts: Math.max(0, 2 - after.failedCount),
      error: 'Clave incorrecta.',
    };
  }

  vaultIpAttempts.delete(clientIp);
  const issued = issueGateToken(authUser.userId, now, 'vault');
  return {
    ok: true,
    vaultToken: issued.token,
    expiresAt: issued.expiresAt,
    expiresInSeconds: issued.expiresInSeconds,
  };
}

export interface PanelUserSummaryItem {
  id: string;
  email: string;
  displayName: string;
  planTier: PlanTier;
  createdAt: string | null;
  moderationStatus: AccountModerationStatus;
  reasonCode: string | null;
  reviewStartedAt: string | null;
  blockedAt: string | null;
  hasRefund: boolean;
  refundedAt: string | null;
}

const USERS_PAGE_SIZE = 15;

export async function listPanelUsers(input: {
  headers: IncomingHttpHeaders;
  page?: number;
}): Promise<
  PanelGateApiResult<{
    users: PanelUserSummaryItem[];
    page: number;
    perPage: number;
    total: number | null;
    hasMore: boolean;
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

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  const safePage =
    typeof input.page === 'number' && Number.isFinite(input.page)
      ? Math.max(1, Math.min(10000, Math.floor(input.page)))
      : 1;

  try {
    const [{ data, error }, moderationMap] = await Promise.all([
      admin.auth.admin.listUsers({
        page: safePage,
        perPage: USERS_PAGE_SIZE,
      }),
      listAllAccountModerationMap(),
    ]);
    if (error || !data) {
      return {
        ok: false,
        status: 500,
        error: 'No se pudo consultar la lista de usuarios.',
      };
    }

    const rawUsers = Array.isArray(data.users) ? data.users : [];
    const total =
      typeof (data as { total?: unknown }).total === 'number'
        ? (data as { total: number }).total
        : null;
    const nextPage =
      typeof (data as { nextPage?: unknown }).nextPage === 'number'
        ? (data as { nextPage: number | null }).nextPage
        : null;

    const users: PanelUserSummaryItem[] = rawUsers.map((u) => {
      const email = typeof u.email === 'string' ? u.email : '';
      const normalizedEmail = email.trim().toLowerCase();
      const meta =
        u.user_metadata && typeof u.user_metadata === 'object'
          ? (u.user_metadata as Record<string, unknown>)
          : {};
      const appMeta =
        u.app_metadata && typeof u.app_metadata === 'object'
          ? (u.app_metadata as Record<string, unknown>)
          : {};
      const fullName =
        (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
        (typeof meta.name === 'string' && meta.name.trim()) ||
        email.split('@')[0] ||
        'Usuario';

      const mod =
        moderationMap.byUserId.get(u.id) ||
        moderationMap.byEmail.get(normalizedEmail) ||
        null;

      const planTier = resolveUserPlanTier(email, appMeta);
      const billingMeta =
        appMeta.billing && typeof appMeta.billing === 'object'
          ? (appMeta.billing as Record<string, unknown>)
          : null;
      const billingStatus =
        typeof billingMeta?.status === 'string'
          ? billingMeta.status.trim().toLowerCase()
          : '';
      const hasRefund =
        planTier === 'free' &&
        (billingStatus === 'refunded' || billingStatus === 'disputed');
      const refundedAt =
        hasRefund && typeof billingMeta?.lastEventAt === 'string'
          ? billingMeta.lastEventAt
          : null;

      return {
        id: u.id,
        email,
        displayName: fullName,
        planTier,
        createdAt: typeof u.created_at === 'string' ? u.created_at : null,
        moderationStatus: mod ? mod.status : 'active',
        reasonCode: mod?.reasonCode ?? null,
        reviewStartedAt: mod?.reviewStartedAt ?? null,
        blockedAt: mod?.blockedAt ?? null,
        hasRefund,
        refundedAt,
      };
    });

    const hasMore =
      nextPage !== null
        ? nextPage > safePage
        : total !== null
          ? safePage * USERS_PAGE_SIZE < total
          : rawUsers.length === USERS_PAGE_SIZE;

    return {
      ok: true,
      users,
      page: safePage,
      perPage: USERS_PAGE_SIZE,
      total,
      hasMore,
    };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'Error al consultar usuarios.',
    };
  }
}

export async function applyPanelModerationAction(input: {
  headers: IncomingHttpHeaders;
  userId: unknown;
  email: unknown;
  action: unknown;
  reasonCode?: unknown;
}): Promise<
  PanelGateApiResult<{
    userId: string;
    email: string;
    moderation: AccountModerationRecord;
    deletedR2Count?: number;
    emailSent?: boolean;
    emailError?: string;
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

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  const targetUserId = typeof input.userId === 'string' ? input.userId.trim() : '';
  const targetEmail =
    typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const action =
    typeof input.action === 'string' ? input.action.trim().toLowerCase() : '';
  const reasonCodeRaw =
    typeof input.reasonCode === 'string' ? input.reasonCode.trim() : '';

  if (!targetUserId || !targetEmail) {
    return { ok: false, status: 400, error: 'Falta el usuario o correo.' };
  }

  if (isPanelAdminEmail(targetEmail) || targetUserId === authUser.userId) {
    return {
      ok: false,
      status: 400,
      error: 'No puedes moderar la cuenta administrativa principal.',
    };
  }

  if (action === 'restore') {
    const result = await restoreAccountFromReview({
      userId: targetUserId,
      email: targetEmail,
    });
    if (!result.ok) return result;

    if (result.previousStatus === 'review') {
      const emailResult = await sendModerationNoticeEmail({
        toEmail: targetEmail,
        kind: 'restored',
        occurredAtIso: new Date().toISOString(),
      });
      return {
        ...result,
        emailSent: emailResult.sent,
        ...(emailResult.error ? { emailError: emailResult.error } : {}),
      };
    }

    return result;
  }

  if (action === 'review' || action === 'block') {
    const reasonDef = getModerationReasonByCode(reasonCodeRaw);
    if (!reasonDef || reasonDef.kind !== action) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_REASON',
        error: 'Selecciona un motivo válido en el Centro de motivos.',
      };
    }

    const result =
      action === 'review'
        ? await setAccountUnderReview({
            userId: targetUserId,
            email: targetEmail,
            adminEmail: authUser.email,
            reasonCode: reasonDef.code,
          })
        : await blockAccountPermanently({
            userId: targetUserId,
            email: targetEmail,
            adminEmail: authUser.email,
            reasonCode: reasonDef.code,
          });

    if (!result.ok) {
      return result;
    }

    const occurredAtIso =
      action === 'block'
        ? result.moderation.blockedAt || new Date().toISOString()
        : result.moderation.reviewStartedAt || new Date().toISOString();

    const emailResult = await sendModerationNoticeEmail({
      toEmail: targetEmail,
      kind: action,
      occurredAtIso,
      reason: reasonDef,
      afterReview: action === 'block' && result.previousStatus === 'review',
    });

    return {
      ...result,
      emailSent: emailResult.sent,
      ...(emailResult.error ? { emailError: emailResult.error } : {}),
    };
  }

  return {
    ok: false,
    status: 400,
    error: 'Acción inválida. Usa review, restore o block.',
  };
}

export interface PanelUserDetail {
  id: string;
  email: string;
  displayName: string;
  planTier: PlanTier;
  createdAt: string | null;
  orgLogoUrl: string | null;
  activeServicesCount: number;
  apiRequestsLimit: number;
  apiRequestsUsed: number;
  apiRequestsRemaining: number;
  imagesLimit: number;
  imagesUsed: number;
  imagesRemaining: number;
}

const DETAIL_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeLogoUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function getPanelUserDetail(input: {
  headers: IncomingHttpHeaders;
  userId: unknown;
}): Promise<PanelGateApiResult<{ detail: PanelUserDetail }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  const targetUserId = typeof input.userId === 'string' ? input.userId.trim() : '';
  if (!DETAIL_UUID_REGEX.test(targetUserId)) {
    return { ok: false, status: 400, error: 'ID de usuario inválido.' };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  try {
    const [
      { data: userData, error: userErr },
      { data: orgRow },
      { data: serviceRows },
      { data: keyRows },
      { count: productCount },
    ] = await Promise.all([
      admin.auth.admin.getUserById(targetUserId),
      admin
        .from('organizacion')
        .select('logo_url')
        .eq('user_id', targetUserId)
        .maybeSingle(),
      admin
        .from('servicios')
        .select('id, is_active, item_count')
        .eq('user_id', targetUserId),
      admin
        .from('servicio_api_keys')
        .select('servicio_id, requests_count')
        .eq('user_id', targetUserId),
      admin
        .from('servicio_productos')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', targetUserId),
    ]);

    if (userErr || !userData?.user) {
      return { ok: false, status: 404, error: 'Usuario no encontrado.' };
    }

    const u = userData.user;
    const email = typeof u.email === 'string' ? u.email : '';
    const meta =
      u.user_metadata && typeof u.user_metadata === 'object'
        ? (u.user_metadata as Record<string, unknown>)
        : {};
    const appMeta =
      u.app_metadata && typeof u.app_metadata === 'object'
        ? (u.app_metadata as Record<string, unknown>)
        : {};
    const displayName =
      (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta.name === 'string' && meta.name.trim()) ||
      email.split('@')[0] ||
      'Usuario';

    const planTier = resolveUserPlanTier(email, appMeta);
    const limits = getPlanLimitsForTier(planTier);

    const servicesList = Array.isArray(serviceRows) ? serviceRows : [];
    const activeServicesCount = servicesList.filter(
      (srv) => srv?.is_active !== false,
    ).length;

    const serviceItemsSum = servicesList.reduce((sum, srv) => {
      const c =
        typeof srv?.item_count === 'number' && Number.isFinite(srv.item_count)
          ? Math.max(0, Math.trunc(srv.item_count))
          : 0;
      return sum + c;
    }, 0);
    const safeProdCount =
      typeof productCount === 'number' && Number.isFinite(productCount)
        ? Math.max(0, Math.trunc(productCount))
        : 0;
    const imagesUsed = Math.max(serviceItemsSum, safeProdCount);
    const imagesLimit = limits.maxImages;
    const imagesRemaining = Math.max(0, imagesLimit - imagesUsed);

    const keysList = Array.isArray(keyRows) ? keyRows : [];
    let dbRequestsSum = 0;
    for (const k of keysList) {
      if (
        typeof k?.requests_count === 'number' &&
        Number.isFinite(k.requests_count)
      ) {
        dbRequestsSum += Math.max(0, Math.trunc(k.requests_count));
      }
    }
    let memRequestsSum = 0;
    for (const srv of servicesList) {
      if (typeof srv?.id === 'string' && srv.id) {
        memRequestsSum += getMonthlyApiRequestsForServiceScope(srv.id);
      }
    }
    const apiRequestsUsed = Math.max(dbRequestsSum, memRequestsSum);
    const apiRequestsLimit = limits.maxApiRequestsMonthly;
    const apiRequestsRemaining = Math.max(0, apiRequestsLimit - apiRequestsUsed);

    return {
      ok: true,
      detail: {
        id: u.id,
        email,
        displayName,
        planTier,
        createdAt: typeof u.created_at === 'string' ? u.created_at : null,
        orgLogoUrl: sanitizeLogoUrl(orgRow?.logo_url),
        activeServicesCount,
        apiRequestsLimit,
        apiRequestsUsed,
        apiRequestsRemaining,
        imagesLimit,
        imagesUsed,
        imagesRemaining,
      },
    };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo cargar el detalle del usuario.',
    };
  }
}

export async function getPanelCorporatePauses(input: {
  headers: IncomingHttpHeaders;
}): Promise<
  PanelGateApiResult<{ pauses: CorporatePausesState; tableReady: boolean }>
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

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  return readCorporatePausesForAdmin();
}

export async function savePanelCorporatePauses(input: {
  headers: IncomingHttpHeaders;
  pauseStorage: unknown;
  pauseUrl: unknown;
  storageResumeAt?: unknown;
  urlResumeAt?: unknown;
}): Promise<PanelGateApiResult<{ pauses: CorporatePausesState }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  return saveCorporatePauses({
    pauseStorage: input.pauseStorage,
    pauseUrl: input.pauseUrl,
    storageResumeAt: input.storageResumeAt,
    urlResumeAt: input.urlResumeAt,
    adminEmail: authUser.email,
  });
}

export async function getPanelSuspendedServices(input: {
  headers: IncomingHttpHeaders;
}): Promise<
  PanelGateApiResult<{ items: SuspendedServiceEntry[]; tableReady: boolean }>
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

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  return readSuspendedServicesForAdmin();
}

export async function addPanelSuspendedService(input: {
  headers: IncomingHttpHeaders;
  url: unknown;
}): Promise<PanelGateApiResult<{ items: SuspendedServiceEntry[] }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  return addSuspendedService({
    rawUrl: input.url,
    adminEmail: authUser.email,
  });
}

export async function removePanelSuspendedService(input: {
  headers: IncomingHttpHeaders;
  targetKey: unknown;
}): Promise<PanelGateApiResult<{ items: SuspendedServiceEntry[] }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  return removeSuspendedService({
    targetKey: input.targetKey,
  });
}

const AI_TEST_ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const AI_TEST_MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export async function getPanelAiTestModels(input: {
  headers: IncomingHttpHeaders;
}): Promise<PanelGateApiResult<{ models: AdminVisionAgentInfo[] }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  return {
    ok: true,
    models: listVisionAgentsForAdminTest(),
  };
}

export async function runPanelAiVisionTest(input: {
  headers: IncomingHttpHeaders;
  agentId: unknown;
  dataBase64: unknown;
  mimeType: unknown;
}): Promise<PanelGateApiResult<{ result: AdminVisionTestResult }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  const rawAgentId =
    typeof input.agentId === 'string' ? input.agentId.trim() : '';
  if (!isValidVisionAgentId(rawAgentId)) {
    return {
      ok: false,
      status: 400,
      error: 'Modelo de IA no válido.',
    };
  }

  const rawData =
    typeof input.dataBase64 === 'string' ? input.dataBase64.trim() : '';
  if (!rawData) {
    return {
      ok: false,
      status: 400,
      error: 'Selecciona una imagen válida para probar.',
    };
  }

  let cleanMime =
    typeof input.mimeType === 'string'
      ? input.mimeType.trim().toLowerCase()
      : '';
  let cleanBase64 = rawData;
  if (rawData.startsWith('data:')) {
    const commaIdx = rawData.indexOf(',');
    if (commaIdx === -1) {
      return {
        ok: false,
        status: 400,
        error: 'Formato de imagen inválido.',
      };
    }
    const header = rawData.slice(5, commaIdx);
    const detectedMime = header.split(';')[0]?.trim().toLowerCase() || '';
    if (!cleanMime && detectedMime) {
      cleanMime = detectedMime;
    }
    cleanBase64 = rawData.slice(commaIdx + 1).trim();
  }

  if (cleanMime === 'image/jpg') {
    cleanMime = 'image/jpeg';
  }
  if (!AI_TEST_ALLOWED_MIME_TYPES.has(cleanMime)) {
    return {
      ok: false,
      status: 400,
      error: 'Formato no compatible. Usa JPG, PNG, WebP o GIF.',
    };
  }

  const compactBase64 = cleanBase64.replace(/\s+/g, '');
  if (!compactBase64 || !/^[A-Za-z0-9+/=]+$/.test(compactBase64)) {
    return {
      ok: false,
      status: 400,
      error: 'Los datos de la imagen están dañados.',
    };
  }

  const decoded = Buffer.from(compactBase64, 'base64');
  if (decoded.byteLength === 0) {
    return {
      ok: false,
      status: 400,
      error: 'La imagen seleccionada está vacía.',
    };
  }
  if (decoded.byteLength > AI_TEST_MAX_IMAGE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: 'La imagen supera el máximo de 8 MB permitido para pruebas.',
    };
  }

  const result = await runSingleVisionAgentTest({
    agentId: rawAgentId,
    dataBase64: decoded.toString('base64'),
    mimeType: cleanMime,
  });

  return {
    ok: true,
    result,
  };
}

export async function getPanelFileBranchItems(input: {
  headers: IncomingHttpHeaders;
}): Promise<PanelGateApiResult<{ files: FileBranchItem[] }>> {
  const now = Date.now();
  pruneExpiredMaps(now);

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  if (!isPanelAdminEmail(authUser.email)) {
    return { ok: false, status: 403, error: 'Acceso no autorizado.' };
  }

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  return {
    ok: true,
    files: listFileBranchItems(),
  };
}

export async function resolvePanelFileBranchDownload(input: {
  headers: IncomingHttpHeaders;
  fileId: unknown;
}): Promise<
  PanelGateApiResult<{
    entry: FileBranchDefinition;
    resolvedPath: string;
    sizeBytes: number;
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

  const stageCheck = verifyPanelStageTokens({
    headers: input.headers,
    userId: authUser.userId,
    now,
  });
  if (!stageCheck.ok) {
    return {
      ok: false,
      status: 401,
      code: stageCheck.code,
      error: stageCheck.error,
    };
  }

  const resolved = resolveSafeFileBranchEntry(input.fileId);
  if (!resolved) {
    return {
      ok: false,
      status: 404,
      error: 'Archivo no encontrado.',
    };
  }

  try {
    const stat = fs.statSync(resolved.resolvedPath);
    if (!stat.isFile()) {
      return { ok: false, status: 404, error: 'Archivo no disponible.' };
    }
    return {
      ok: true,
      entry: resolved.entry,
      resolvedPath: resolved.resolvedPath,
      sizeBytes: stat.size,
    };
  } catch {
    return {
      ok: false,
      status: 404,
      error: 'Archivo no disponible en el servidor.',
    };
  }
}

export async function authorizeCloudApiAccount(input: {
  headers: IncomingHttpHeaders;
}): Promise<
  | { ok: true; userId: string; email: string; bearerToken: string }
  | { ok: false; status: number; code?: string; error: string }
> {
  const authUser = await verifySupabaseBearerUser(input.headers);
  const bearerToken = extractBearerToken(input.headers);
  if (!authUser || !bearerToken) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }
  return {
    ok: true,
    userId: authUser.userId,
    email: authUser.email,
    bearerToken,
  };
}

export async function authorizeCloudApiMediaApi(input: {
  headers: IncomingHttpHeaders;
}): Promise<
  | { ok: true; userId: string; email: string; cloudApiKey?: string }
  | { ok: false; status: number; code?: string; error: string }
> {
  const cloudApiKey = extractCloudApiKeyFromHeaders(input.headers);
  if (cloudApiKey) {
    const matched = await verifyPersistentCloudApiKey(cloudApiKey);
    if (!matched) {
      return { ok: false, status: 401, error: 'Clave de Cloud API inválida.' };
    }
    return {
      ok: true,
      userId: matched.userId,
      email: matched.email,
      cloudApiKey,
    };
  }

  const authUser = await verifySupabaseBearerUser(input.headers);
  if (!authUser) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }

  return {
    ok: true,
    userId: authUser.userId,
    email: authUser.email,
  };
}

/**
 * Authorizes Cloud API Audio endpoints for all plans (Free trial through Pro+),
 * enforced by atomic quota limits in Supabase (public.cloud_api_planes).
 */
export async function authorizeCloudApiAudioApi(input: {
  headers: IncomingHttpHeaders;
}): Promise<
  | { ok: true; userId: string; email: string; cloudApiKey?: string }
  | { ok: false; status: number; code?: string; error: string }
> {
  return authorizeCloudApiMediaApi(input);
}

/**
 * Preview guard for Cloud API Text endpoints: restricted strictly to panel admin accounts
 * until testing is complete and the feature is launched globally.
 */
export async function authorizeCloudApiTextApi(input: {
  headers: IncomingHttpHeaders;
}): Promise<
  | { ok: true; userId: string; email: string; cloudApiKey?: string }
  | { ok: false; status: number; code?: string; error: string }
> {
  const baseAuth = await authorizeCloudApiMediaApi(input);
  if (!baseAuth.ok) {
    return baseAuth;
  }
  if (!isPanelAdminEmail(baseAuth.email)) {
    return {
      ok: false,
      status: 403,
      code: 'text_preview_restricted',
      error: 'La función de texto de Cloud API aún está en pruebas internas.',
    };
  }
  return baseAuth;
}

/**
 * Preview guard for Cloud API Vision endpoints: restricted strictly to panel admin accounts
 * until testing and audit are complete.
 */
export async function authorizeCloudApiVisionApi(input: {
  headers: IncomingHttpHeaders;
}): Promise<
  | { ok: true; userId: string; email: string; cloudApiKey?: string }
  | { ok: false; status: number; code?: string; error: string }
> {
  const baseAuth = await authorizeCloudApiMediaApi(input);
  if (!baseAuth.ok) {
    return baseAuth;
  }
  if (!isPanelAdminEmail(baseAuth.email)) {
    return {
      ok: false,
      status: 403,
      code: 'vision_preview_restricted',
      error: 'La función de visión de Cloud API aún está en pruebas internas.',
    };
  }
  return baseAuth;
}



