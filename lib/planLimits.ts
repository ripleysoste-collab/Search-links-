import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import {
  getSupabaseServerClient,
  getSupabaseServerConfig,
} from './supabaseServer.ts';
import {
  pushServerNotification,
  reportAntiBurstDetected,
  reportAntiBurstPersisted,
} from './serverNotificationsFeed.ts';
import { getQuotaSigningSecret } from './serverSecrets.ts';
import { getClientIp } from './clientIp.ts';

export const ADMIN_TEST_EMAIL = (process.env.ADMIN_TEST_EMAIL || '')
  .trim()
  .toLowerCase();
export const PLUS_PLAN_TEST_EMAILS = [] as const;
export const PLUS_MAX_PLAN_TEST_EMAILS = [] as const;
export const ADMIN_EXTRACT_MAX_IMAGES = 150;
export const GUEST_EXTRACT_MAX_ATTEMPTS = 3;
export const GUEST_EXTRACT_MAX_IMAGES = 10;
export const GUEST_IMAGE_BANK_MAX_ATTEMPTS = 2;
export const GUEST_IP_BLOCK_MS = 24 * 60 * 60 * 1000;
export const FREE_PLAN_MAX_IMAGES = 20;
export const FREE_PLAN_MAX_EXTRACT_PER_URL = 20;
export const FREE_PLAN_MAX_SERVICES = 3;
export const FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY = 2;
export const FREE_PLAN_MAX_API_REQUESTS_MONTHLY = 1000;
export const FREE_PLAN_MAX_REQUESTS_PER_MINUTE = 20;
export const FREE_PLAN_MAX_REQUESTS_PER_HOUR = 150;
export const FREE_PLAN_MAX_REQUESTS_PER_DAY = 400;

export const PLUS_PLAN_MAX_IMAGES = 80;
export const PLUS_PLAN_MAX_EXTRACT_PER_URL = 40;
export const PLUS_PLAN_MAX_SERVICES = 5;
export const PLUS_PLAN_MAX_IMAGE_EDITS_MONTHLY = 12;
export const PLUS_PLAN_MAX_IMAGE_EDITS_DAILY = 2;
export const PLUS_PLAN_MAX_API_REQUESTS_MONTHLY = 8000;
export const PLUS_PLAN_MAX_REQUESTS_PER_MINUTE = 60;
export const PLUS_PLAN_MAX_REQUESTS_PER_HOUR = 600;
export const PLUS_PLAN_MAX_REQUESTS_PER_DAY = 2000;

export const PLUS_MAX_PLAN_MAX_IMAGES = 160;
export const PLUS_MAX_PLAN_MAX_EXTRACT_PER_URL = 60;
export const PLUS_MAX_PLAN_MAX_SERVICES = 10;
export const PLUS_MAX_PLAN_MAX_IMAGE_EDITS_MONTHLY = 30;
export const PLUS_MAX_PLAN_MAX_IMAGE_EDITS_DAILY = 5;
export const PLUS_MAX_PLAN_MAX_API_REQUESTS_MONTHLY = 25000;
export const PLUS_MAX_PLAN_MAX_REQUESTS_PER_MINUTE = 120;
export const PLUS_MAX_PLAN_MAX_REQUESTS_PER_HOUR = 1500;
export const PLUS_MAX_PLAN_MAX_REQUESTS_PER_DAY = 5000;

export const PRO_PLAN_MAX_IMAGES = 350;
export const PRO_PLAN_MAX_EXTRACT_PER_URL = 100;
export const PRO_PLAN_MAX_SERVICES = 20;
export const PRO_PLAN_MAX_IMAGE_EDITS_MONTHLY = 75;
export const PRO_PLAN_MAX_IMAGE_EDITS_DAILY = 10;
export const PRO_PLAN_MAX_API_REQUESTS_MONTHLY = 75000;
export const PRO_PLAN_MAX_REQUESTS_PER_MINUTE = 200;
export const PRO_PLAN_MAX_REQUESTS_PER_HOUR = 3000;
export const PRO_PLAN_MAX_REQUESTS_PER_DAY = 12000;

export const PRO_MAX_PLAN_MAX_IMAGES = 600;
export const PRO_MAX_PLAN_MAX_EXTRACT_PER_URL = 150;
export const PRO_MAX_PLAN_MAX_SERVICES = 50;
export const PRO_MAX_PLAN_MAX_IMAGE_EDITS_MONTHLY = 150;
export const PRO_MAX_PLAN_MAX_IMAGE_EDITS_DAILY = 20;
export const PRO_MAX_PLAN_MAX_API_REQUESTS_MONTHLY = 150000;
export const PRO_MAX_PLAN_MAX_REQUESTS_PER_MINUTE = 300;
export const PRO_MAX_PLAN_MAX_REQUESTS_PER_HOUR = 6000;
export const PRO_MAX_PLAN_MAX_REQUESTS_PER_DAY = 25000;

export const GUEST_EXTRACT_COOKIE_NAME = 'sl_guest_ext';
export const GUEST_IMAGE_BANK_COOKIE_NAME = 'sl_guest_img_bank';

export type PlanTier = 'free' | 'plus' | 'plus_max' | 'pro' | 'pro_max';

export function isPlanTier(value: unknown): value is PlanTier {
  return (
    value === 'free' ||
    value === 'plus' ||
    value === 'plus_max' ||
    value === 'pro' ||
    value === 'pro_max'
  );
}

export function getPlanDisplayName(planTier: PlanTier): string {
  switch (planTier) {
    case 'pro_max':
      return 'Pro+';
    case 'pro':
      return 'Pro';
    case 'plus_max':
      return 'Plus+';
    case 'plus':
      return 'Plus';
    default:
      return 'Gratuito';
  }
}

export interface PlanLimitsSpec {
  maxImages: number;
  maxExtractImagesPerUrl: number;
  maxServices: number;
  maxImageEditsMonthly: number;
  maxImageEditsDaily: number;
  maxApiRequestsMonthly: number;
  maxRequestsPerMinute: number;
  maxRequestsPerHour: number;
  maxRequestsPerDay: number;
}

export const PLAN_LIMITS_BY_TIER: Record<PlanTier, PlanLimitsSpec> = {
  free: {
    maxImages: FREE_PLAN_MAX_IMAGES,
    maxExtractImagesPerUrl: FREE_PLAN_MAX_EXTRACT_PER_URL,
    maxServices: FREE_PLAN_MAX_SERVICES,
    maxImageEditsMonthly: FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY,
    maxImageEditsDaily: FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY,
    maxApiRequestsMonthly: FREE_PLAN_MAX_API_REQUESTS_MONTHLY,
    maxRequestsPerMinute: FREE_PLAN_MAX_REQUESTS_PER_MINUTE,
    maxRequestsPerHour: FREE_PLAN_MAX_REQUESTS_PER_HOUR,
    maxRequestsPerDay: FREE_PLAN_MAX_REQUESTS_PER_DAY,
  },
  plus: {
    maxImages: PLUS_PLAN_MAX_IMAGES,
    maxExtractImagesPerUrl: PLUS_PLAN_MAX_EXTRACT_PER_URL,
    maxServices: PLUS_PLAN_MAX_SERVICES,
    maxImageEditsMonthly: PLUS_PLAN_MAX_IMAGE_EDITS_MONTHLY,
    maxImageEditsDaily: PLUS_PLAN_MAX_IMAGE_EDITS_DAILY,
    maxApiRequestsMonthly: PLUS_PLAN_MAX_API_REQUESTS_MONTHLY,
    maxRequestsPerMinute: PLUS_PLAN_MAX_REQUESTS_PER_MINUTE,
    maxRequestsPerHour: PLUS_PLAN_MAX_REQUESTS_PER_HOUR,
    maxRequestsPerDay: PLUS_PLAN_MAX_REQUESTS_PER_DAY,
  },
  plus_max: {
    maxImages: PLUS_MAX_PLAN_MAX_IMAGES,
    maxExtractImagesPerUrl: PLUS_MAX_PLAN_MAX_EXTRACT_PER_URL,
    maxServices: PLUS_MAX_PLAN_MAX_SERVICES,
    maxImageEditsMonthly: PLUS_MAX_PLAN_MAX_IMAGE_EDITS_MONTHLY,
    maxImageEditsDaily: PLUS_MAX_PLAN_MAX_IMAGE_EDITS_DAILY,
    maxApiRequestsMonthly: PLUS_MAX_PLAN_MAX_API_REQUESTS_MONTHLY,
    maxRequestsPerMinute: PLUS_MAX_PLAN_MAX_REQUESTS_PER_MINUTE,
    maxRequestsPerHour: PLUS_MAX_PLAN_MAX_REQUESTS_PER_HOUR,
    maxRequestsPerDay: PLUS_MAX_PLAN_MAX_REQUESTS_PER_DAY,
  },
  pro: {
    maxImages: PRO_PLAN_MAX_IMAGES,
    maxExtractImagesPerUrl: PRO_PLAN_MAX_EXTRACT_PER_URL,
    maxServices: PRO_PLAN_MAX_SERVICES,
    maxImageEditsMonthly: PRO_PLAN_MAX_IMAGE_EDITS_MONTHLY,
    maxImageEditsDaily: PRO_PLAN_MAX_IMAGE_EDITS_DAILY,
    maxApiRequestsMonthly: PRO_PLAN_MAX_API_REQUESTS_MONTHLY,
    maxRequestsPerMinute: PRO_PLAN_MAX_REQUESTS_PER_MINUTE,
    maxRequestsPerHour: PRO_PLAN_MAX_REQUESTS_PER_HOUR,
    maxRequestsPerDay: PRO_PLAN_MAX_REQUESTS_PER_DAY,
  },
  pro_max: {
    maxImages: PRO_MAX_PLAN_MAX_IMAGES,
    maxExtractImagesPerUrl: PRO_MAX_PLAN_MAX_EXTRACT_PER_URL,
    maxServices: PRO_MAX_PLAN_MAX_SERVICES,
    maxImageEditsMonthly: PRO_MAX_PLAN_MAX_IMAGE_EDITS_MONTHLY,
    maxImageEditsDaily: PRO_MAX_PLAN_MAX_IMAGE_EDITS_DAILY,
    maxApiRequestsMonthly: PRO_MAX_PLAN_MAX_API_REQUESTS_MONTHLY,
    maxRequestsPerMinute: PRO_MAX_PLAN_MAX_REQUESTS_PER_MINUTE,
    maxRequestsPerHour: PRO_MAX_PLAN_MAX_REQUESTS_PER_HOUR,
    maxRequestsPerDay: PRO_MAX_PLAN_MAX_REQUESTS_PER_DAY,
  },
};

export const DEFAULT_SUSPEND_MESSAGE =
  'Servicio suspendido temporalmente por el propietario.';

export interface ServiceTrafficLimitRule {
  serviceId: string;
  userId: string;
  planTier: PlanTier;
  perMinuteLimit: number;
  perHourLimit: number;
  dailyLimit: number;
  antiBurstEnabled: boolean;
  quickSecuritySecret: string;
  quickSecurityEnabled: boolean;
  isSuspended: boolean;
  suspendedUntil: string | null;
  suspendMessage: string;
  updatedAt: string;
}

export interface AntiBurstSpec {
  maxPerSecond: number;
  maxIn3Seconds: number;
  identicalMaxIn5Seconds: number;
  cooldownSeconds: number;
}

export const ANTI_BURST_BY_TIER: Record<PlanTier, AntiBurstSpec> = {
  free: {
    maxPerSecond: 8,
    maxIn3Seconds: 12,
    identicalMaxIn5Seconds: 5,
    cooldownSeconds: 30,
  },
  plus: {
    maxPerSecond: 15,
    maxIn3Seconds: 25,
    identicalMaxIn5Seconds: 5,
    cooldownSeconds: 30,
  },
  plus_max: {
    maxPerSecond: 25,
    maxIn3Seconds: 40,
    identicalMaxIn5Seconds: 5,
    cooldownSeconds: 30,
  },
  pro: {
    maxPerSecond: 40,
    maxIn3Seconds: 65,
    identicalMaxIn5Seconds: 5,
    cooldownSeconds: 30,
  },
  pro_max: {
    maxPerSecond: 60,
    maxIn3Seconds: 100,
    identicalMaxIn5Seconds: 5,
    cooldownSeconds: 30,
  },
};

export interface AuthenticatedRequestUser {
  userId: string;
  email: string;
  accessToken: string;
  appMetadata?: Record<string, unknown>;
}

interface GuestExtractRecord {
  count: number;
  blockedUntil: number;
  windowStart: number;
}

interface AccountImageTracker {
  activeDbCount: number;
  ledgerCount: number;
  lastDbSyncAt: number;
  recentKeys: Set<string>;
}

interface VerifiedTokenCacheEntry {
  userId: string;
  email: string;
  appMetadata: Record<string, unknown>;
  expiresAt: number;
}

const TOKEN_CACHE_TTL_MS = 45_000;
const TOKEN_CACHE_MAX_ENTRIES = 2000;
const QUOTA_DB_CACHE_TTL_MS = 120_000;

const guestExtractMemory = new Map<string, GuestExtractRecord>();
const guestImageBankMemory = new Map<string, GuestExtractRecord>();
const accountImageMemory = new Map<string, AccountImageTracker>();
const verifiedTokenCache = new Map<string, VerifiedTokenCacheEntry>();
const monthlyApiCounterMemory = new Map<string, number>();
const monthlyUserServiceCounts = new Map<string, Map<string, number>>();
const minuteApiCounterMemory = new Map<string, number>();
const hourApiCounterMemory = new Map<string, number>();
const dayApiCounterMemory = new Map<string, number>();
const keyHashToServiceScope = new Map<string, string>();
const userPlanTierMemory = new Map<string, PlanTier>();
const servicePlanTierMemory = new Map<string, PlanTier>();
const serviceOwnerUserMemory = new Map<string, string>();
const serviceMetadataMemory = new Map<
  string,
  { name?: string; slug?: string }
>();
const serviceTrafficRuleMemory = new Map<string, ServiceTrafficLimitRule>();
const keyHashRuleHydrationMemory = new Map<
  string,
  { serviceId: string; expiresAt: number }
>();
const KEY_HASH_RULE_HYDRATION_TTL_MS = 30_000;

// 3-layer Anti-Burst / Anti-Loop / Smart Cooldown maps
const serviceBurstTimestamps = new Map<string, number[]>();
const serviceIdenticalQueryTimestamps = new Map<string, number[]>();
const service429StrikeTimestamps = new Map<string, number[]>();
const serviceAntiBurstCooldownUntil = new Map<string, number>();
const unauthorizedIpStrikeTimestamps = new Map<string, number[]>();
const unauthorizedIpBlockedUntil = new Map<string, number>();

const UNAUTHORIZED_STRIKE_WINDOW_MS = 60_000;
const UNAUTHORIZED_STRIKE_THRESHOLD = 6;
const UNAUTHORIZED_IP_BLOCK_MS = 10 * 60_000;
const SERVICE_429_STRIKE_WINDOW_MS = 15_000;
const SERVICE_429_STRIKE_THRESHOLD = 3;

interface DeletedAccountLedgerFallback {
  freeImagesUsed: number;
  apiMonth: string;
  apiRequestsUsed: number;
  chatDay: string;
  chatUsed: number;
  lastDeletedPlan: PlanTier;
}

const deletedEmailLedgerFallback = new Map<string, DeletedAccountLedgerFallback>();

export function hashNormalizedEmail(email?: string | null): string {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return '';
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}

export function invalidateUserImageQuotaCache(userId: string): void {
  if (!userId) return;
  accountImageMemory.delete(userId);
}

export function clearUserVerificationCacheByUserId(userId: string): void {
  if (!userId) return;
  accountImageMemory.delete(userId);
  for (const [tokenHash, entry] of verifiedTokenCache.entries()) {
    if (entry.userId === userId) {
      verifiedTokenCache.delete(tokenHash);
    }
  }
}

export function isAdminTestEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  return Boolean(ADMIN_TEST_EMAIL && clean === ADMIN_TEST_EMAIL);
}

export { getClientIp };

export function parseCookies(
  cookieHeader: string | undefined,
): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function signCookiePayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = crypto
    .createHmac('sha256', getQuotaSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedCookiePayload<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getQuotaSigningSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

function readJwtExpMs(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8'),
    ) as { exp?: number };
    return typeof payload?.exp === 'number' && Number.isFinite(payload.exp)
      ? payload.exp * 1000
      : null;
  } catch {
    return null;
  }
}

export function invalidateVerifiedTokenCacheForUser(userId: string): void {
  const cleanUserId = (userId || '').trim();
  if (!cleanUserId) return;
  for (const [tokenHash, entry] of verifiedTokenCache.entries()) {
    if (entry.userId === cleanUserId) {
      verifiedTokenCache.delete(tokenHash);
    }
  }
}

export async function verifySupabaseBearerUser(
  headers: IncomingHttpHeaders,
): Promise<AuthenticatedRequestUser | null> {
  const rawAuth = headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 20) return null;

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const now = Date.now();
  const cached = verifiedTokenCache.get(tokenHash);
  if (cached && cached.expiresAt > now) {
    return {
      userId: cached.userId,
      email: cached.email,
      accessToken: token,
      appMetadata: cached.appMetadata,
    };
  }
  if (cached) {
    verifiedTokenCache.delete(tokenHash);
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) return null;

    const appMetadata =
      data.user.app_metadata && typeof data.user.app_metadata === 'object'
        ? (data.user.app_metadata as Record<string, unknown>)
        : {};

    const jwtExpMs = readJwtExpMs(token);
    const cacheUntil = jwtExpMs
      ? Math.min(now + TOKEN_CACHE_TTL_MS, jwtExpMs - 1000)
      : now + TOKEN_CACHE_TTL_MS;

    if (cacheUntil > now) {
      if (verifiedTokenCache.size >= TOKEN_CACHE_MAX_ENTRIES) {
        const oldest = verifiedTokenCache.keys().next().value;
        if (oldest) verifiedTokenCache.delete(oldest);
      }
      verifiedTokenCache.set(tokenHash, {
        userId: data.user.id,
        email: data.user.email || '',
        appMetadata,
        expiresAt: cacheUntil,
      });
    }

    return {
      userId: data.user.id,
      email: data.user.email || '',
      accessToken: token,
      appMetadata,
    };
  } catch {
    return null;
  }
}

function normalizeGuestRecord(
  mem: GuestExtractRecord | undefined,
  cookieRec: { c?: number; b?: number; w?: number } | null,
  now: number,
): GuestExtractRecord {
  const memValid =
    mem && (mem.blockedUntil > now || now - mem.windowStart < GUEST_IP_BLOCK_MS)
      ? mem
      : { count: 0, blockedUntil: 0, windowStart: now };

  const cookieValid =
    cookieRec &&
    typeof cookieRec.c === 'number' &&
    typeof cookieRec.b === 'number' &&
    typeof cookieRec.w === 'number' &&
    (cookieRec.b > now || now - cookieRec.w < GUEST_IP_BLOCK_MS)
      ? {
          count: Math.max(0, Math.trunc(cookieRec.c)),
          blockedUntil: Math.max(0, Math.trunc(cookieRec.b)),
          windowStart: Math.max(0, Math.trunc(cookieRec.w)),
        }
      : { count: 0, blockedUntil: 0, windowStart: now };

  return {
    count: Math.max(memValid.count, cookieValid.count),
    blockedUntil: Math.max(memValid.blockedUntil, cookieValid.blockedUntil),
    windowStart: Math.min(memValid.windowStart, cookieValid.windowStart),
  };
}

function pruneGuestMemory(now: number) {
  if (guestExtractMemory.size <= 4000) return;
  for (const [k, rec] of guestExtractMemory.entries()) {
    if (rec.blockedUntil <= now && now - rec.windowStart >= GUEST_IP_BLOCK_MS) {
      guestExtractMemory.delete(k);
    }
  }
}

function getCookieSecurityAttrs(headers: IncomingHttpHeaders): string {
  const proto =
    typeof headers['x-forwarded-proto'] === 'string'
      ? headers['x-forwarded-proto']
      : '';
  const origin =
    typeof headers.origin === 'string' ? headers.origin : '';
  const isHttps =
    proto.toLowerCase().includes('https') ||
    origin.toLowerCase().startsWith('https://');
  return isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax';
}

export function inspectGuestExtractStatus(
  headers: IncomingHttpHeaders,
  remoteAddress: string | undefined,
  authenticatedUser: AuthenticatedRequestUser | null,
): {
  ipBlocked: boolean;
  attemptsUsed: number;
  clearCookieHeader?: string;
} {
  const ip = getClientIp(headers, remoteAddress);
  const cookieAttrs = getCookieSecurityAttrs(headers);
  if (authenticatedUser) {
    guestExtractMemory.delete(ip);
    return {
      ipBlocked: false,
      attemptsUsed: 0,
      clearCookieHeader: `${GUEST_EXTRACT_COOKIE_NAME}=; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=0`,
    };
  }

  const now = Date.now();
  const cookies = parseCookies(
    typeof headers.cookie === 'string' ? headers.cookie : undefined,
  );
  const cookieRec = verifySignedCookiePayload<{ c?: number; b?: number; w?: number }>(
    cookies[GUEST_EXTRACT_COOKIE_NAME],
  );
  const merged = normalizeGuestRecord(guestExtractMemory.get(ip), cookieRec, now);

  return {
    ipBlocked: merged.blockedUntil > now,
    attemptsUsed: merged.count,
  };
}

export function checkAndConsumeGuestExtractQuota(
  headers: IncomingHttpHeaders,
  remoteAddress: string | undefined,
  authenticatedUser: AuthenticatedRequestUser | null,
): {
  allowed: boolean;
  ipBlocked: boolean;
  attemptsUsed: number;
  setCookieHeader: string;
} {
  const ip = getClientIp(headers, remoteAddress);
  const cookieAttrs = getCookieSecurityAttrs(headers);

  if (authenticatedUser) {
    guestExtractMemory.delete(ip);
    return {
      allowed: true,
      ipBlocked: false,
      attemptsUsed: 0,
      setCookieHeader: `${GUEST_EXTRACT_COOKIE_NAME}=; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=0`,
    };
  }

  const now = Date.now();
  pruneGuestMemory(now);

  const cookies = parseCookies(
    typeof headers.cookie === 'string' ? headers.cookie : undefined,
  );
  const cookieRec = verifySignedCookiePayload<{ c?: number; b?: number; w?: number }>(
    cookies[GUEST_EXTRACT_COOKIE_NAME],
  );
  const current = normalizeGuestRecord(guestExtractMemory.get(ip), cookieRec, now);

  if (current.blockedUntil > now || current.count >= GUEST_EXTRACT_MAX_ATTEMPTS) {
    const blockedRecord: GuestExtractRecord = {
      count: Math.max(current.count, GUEST_EXTRACT_MAX_ATTEMPTS),
      blockedUntil: Math.max(current.blockedUntil, now + GUEST_IP_BLOCK_MS),
      windowStart: current.windowStart,
    };
    guestExtractMemory.set(ip, blockedRecord);

    const signed = signCookiePayload({
      c: blockedRecord.count,
      b: blockedRecord.blockedUntil,
      w: blockedRecord.windowStart,
    });
    const setCookieHeader = `${GUEST_EXTRACT_COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=86400`;

    return {
      allowed: false,
      ipBlocked: true,
      attemptsUsed: blockedRecord.count,
      setCookieHeader,
    };
  }

  const nextRecord: GuestExtractRecord = {
    count: current.count + 1,
    blockedUntil: 0,
    windowStart: current.windowStart,
  };
  guestExtractMemory.set(ip, nextRecord);

  const signed = signCookiePayload({
    c: nextRecord.count,
    b: nextRecord.blockedUntil,
    w: nextRecord.windowStart,
  });
  const setCookieHeader = `${GUEST_EXTRACT_COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=86400`;

  return {
    allowed: true,
    ipBlocked: false,
    attemptsUsed: nextRecord.count,
    setCookieHeader,
  };
}

export interface FreeUsageLedgerSnapshot {
  freeImagesUsed: number;
  freeApiRequestsUsed: number;
  freeChatUsed: number;
  lastDeletedPlan: PlanTier;
}

function getFallbackLedgerByEmail(email?: string | null): DeletedAccountLedgerFallback | null {
  const emailHash = hashNormalizedEmail(email);
  if (!emailHash) return null;
  return deletedEmailLedgerFallback.get(emailHash) ?? null;
}

export function recordInMemoryR2PurgeLedger(
  email: string | undefined,
  purgedImages: number,
  hasPlus: boolean,
): void {
  const emailHash = hashNormalizedEmail(email);
  if (!emailHash || hasPlus || purgedImages <= 0) return;
  const current = deletedEmailLedgerFallback.get(emailHash);
  const month = getCurrentMonthKey();
  const day = new Date().toISOString().slice(0, 10);
  if (deletedEmailLedgerFallback.size >= 5000) {
    const oldest = deletedEmailLedgerFallback.keys().next().value;
    if (oldest) deletedEmailLedgerFallback.delete(oldest);
  }
  deletedEmailLedgerFallback.set(emailHash, {
    freeImagesUsed: (current?.freeImagesUsed ?? 0) + Math.max(0, Math.trunc(purgedImages)),
    apiMonth: current?.apiMonth || month,
    apiRequestsUsed: current?.apiRequestsUsed ?? 0,
    chatDay: current?.chatDay || day,
    chatUsed: current?.chatUsed ?? 0,
    lastDeletedPlan: 'free',
  });
}

export function recordInMemoryDeletedAccountLedger(input: {
  email?: string | null;
  hasPlus: boolean;
  planTier?: PlanTier;
  activeImages: number;
  apiMonth: string;
  apiRequests: number;
  chatDay: string;
  chatUsed: number;
}): void {
  const emailHash = hashNormalizedEmail(input.email);
  if (!emailHash) return;
  const resolvedDeletedPlan: PlanTier =
    input.planTier && input.planTier !== 'free'
      ? input.planTier
      : input.hasPlus
        ? 'plus'
        : 'free';
  if (input.hasPlus || resolvedDeletedPlan !== 'free') {
    deletedEmailLedgerFallback.set(emailHash, {
      freeImagesUsed: 0,
      apiMonth: input.apiMonth,
      apiRequestsUsed: 0,
      chatDay: input.chatDay,
      chatUsed: 0,
      lastDeletedPlan: resolvedDeletedPlan,
    });
    return;
  }

  const prev = deletedEmailLedgerFallback.get(emailHash);
  const prevApi =
    prev && prev.apiMonth === input.apiMonth ? prev.apiRequestsUsed : 0;
  const prevChat =
    prev && prev.chatDay === input.chatDay ? prev.chatUsed : 0;

  if (deletedEmailLedgerFallback.size >= 5000) {
    const oldest = deletedEmailLedgerFallback.keys().next().value;
    if (oldest) deletedEmailLedgerFallback.delete(oldest);
  }
  deletedEmailLedgerFallback.set(emailHash, {
    freeImagesUsed:
      (prev?.freeImagesUsed ?? 0) + Math.max(0, Math.trunc(input.activeImages)),
    apiMonth: input.apiMonth,
    apiRequestsUsed: prevApi + Math.max(0, Math.trunc(input.apiRequests)),
    chatDay: input.chatDay,
    chatUsed: Math.max(prevChat, Math.max(0, Math.trunc(input.chatUsed))),
    lastDeletedPlan: 'free',
  });
}

export async function fetchUserFreeUsageLedger(
  user: AuthenticatedRequestUser,
): Promise<FreeUsageLedgerSnapshot> {
  const fallback = getFallbackLedgerByEmail(user.email);
  const month = getCurrentMonthKey();
  const day = new Date().toISOString().slice(0, 10);

  const fallbackResult: FreeUsageLedgerSnapshot = {
    freeImagesUsed: fallback?.freeImagesUsed ?? 0,
    freeApiRequestsUsed:
      fallback && fallback.apiMonth === month ? fallback.apiRequestsUsed : 0,
    freeChatUsed:
      fallback && fallback.chatDay === day ? fallback.chatUsed : 0,
    lastDeletedPlan: fallback?.lastDeletedPlan ?? 'free',
  };

  const { url, key } = getSupabaseServerConfig();
  if (!url || !key) return fallbackResult;

  try {
    const userClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${user.accessToken}`,
        },
      },
    });
    const { data, error } = await userClient.rpc('get_my_free_usage_ledger');
    if (error || !data || typeof data !== 'object') {
      return fallbackResult;
    }
    const row = data as Record<string, unknown>;
    const dbImages =
      typeof row.free_images_used === 'number' && Number.isFinite(row.free_images_used)
        ? Math.max(0, Math.trunc(row.free_images_used))
        : 0;
    const dbApi =
      typeof row.free_api_requests_used === 'number' &&
      Number.isFinite(row.free_api_requests_used)
        ? Math.max(0, Math.trunc(row.free_api_requests_used))
        : 0;
    const dbChat =
      typeof row.free_chat_used === 'number' && Number.isFinite(row.free_chat_used)
        ? Math.max(0, Math.trunc(row.free_chat_used))
        : 0;
    const plan: PlanTier = isPlanTier(row.last_deleted_plan)
      ? row.last_deleted_plan
      : 'free';

    return {
      freeImagesUsed:
        plan !== 'free' && dbImages === 0
          ? dbImages
          : Math.max(dbImages, fallbackResult.freeImagesUsed),
      freeApiRequestsUsed: Math.max(dbApi, fallbackResult.freeApiRequestsUsed),
      freeChatUsed: Math.max(dbChat, fallbackResult.freeChatUsed),
      lastDeletedPlan: plan,
    };
  } catch {
    return fallbackResult;
  }
}

export async function fetchUserActiveDbImageCount(
  user: AuthenticatedRequestUser,
): Promise<number> {
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key) return 0;

  try {
    const userClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${user.accessToken}`,
        },
      },
    });
    const [servicesRes, productsRes] = await Promise.all([
      userClient
        .from('servicios')
        .select('item_count')
        .eq('user_id', user.userId),
      userClient
        .from('servicio_productos')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.userId),
    ]);

    const itemCountSum =
      !servicesRes.error && Array.isArray(servicesRes.data)
        ? servicesRes.data.reduce((sum, row) => {
            const count =
              typeof row?.item_count === 'number' &&
              Number.isFinite(row.item_count)
                ? Math.max(0, Math.trunc(row.item_count))
                : 0;
            return sum + count;
          }, 0)
        : 0;

    const actualProductsCount =
      !productsRes.error &&
      typeof productsRes.count === 'number' &&
      Number.isFinite(productsRes.count)
        ? Math.max(0, Math.trunc(productsRes.count))
        : 0;

    return Math.max(itemCountSum, actualProductsCount);
  } catch {
    return 0;
  }
}

export async function fetchUserActiveDbServicesCount(
  user: AuthenticatedRequestUser,
): Promise<number> {
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key) return 0;

  try {
    const userClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${user.accessToken}`,
        },
      },
    });
    const { count, error } = await userClient
      .from('servicios')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.userId);

    if (error || typeof count !== 'number' || !Number.isFinite(count)) {
      return 0;
    }
    return Math.max(0, Math.trunc(count));
  } catch {
    return 0;
  }
}

export async function checkAccountCatalogImageQuota(
  user: AuthenticatedRequestUser,
  planTier: PlanTier,
  candidateKey?: string,
): Promise<{
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
}> {
  if (isAdminTestEmail(user.email)) {
    return {
      allowed: true,
      used: 0,
      limit: ADMIN_EXTRACT_MAX_IMAGES,
      remaining: ADMIN_EXTRACT_MAX_IMAGES,
    };
  }

  const limit = getPlanLimitsForTier(planTier).maxImages;
  const now = Date.now();
  let tracker = accountImageMemory.get(user.userId);
  if (!tracker || now - tracker.lastDbSyncAt > QUOTA_DB_CACHE_TTL_MS) {
    const [activeDbCount, ledger] = await Promise.all([
      fetchUserActiveDbImageCount(user),
      planTier === 'free'
        ? fetchUserFreeUsageLedger(user)
        : Promise.resolve({ freeImagesUsed: 0 }),
    ]);
    tracker = {
      activeDbCount,
      ledgerCount: ledger.freeImagesUsed,
      lastDbSyncAt: now,
      recentKeys: tracker?.recentKeys ?? new Set<string>(),
    };
    accountImageMemory.set(user.userId, tracker);
  }

  // Paid plans only count active images + recent uncommitted keys (never purged history)
  const baseCount =
    planTier === 'free'
      ? tracker.activeDbCount + tracker.ledgerCount
      : tracker.activeDbCount;

  const effectiveUsed = Math.max(
    baseCount,
    baseCount + tracker.recentKeys.size,
  );
  const alreadyTracked = Boolean(candidateKey && tracker.recentKeys.has(candidateKey));

  return {
    allowed: alreadyTracked || effectiveUsed < limit,
    used: effectiveUsed,
    limit,
    remaining: Math.max(0, limit - effectiveUsed),
  };
}

export async function checkFreeAccountImageQuota(
  user: AuthenticatedRequestUser,
  candidateKey?: string,
): Promise<{
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
}> {
  return checkAccountCatalogImageQuota(user, 'free', candidateKey);
}

export function isImageKeyTrackedForUser(
  userId: string,
  uniqueKey?: string | null,
): boolean {
  if (!userId || !uniqueKey) return false;
  const tracker = accountImageMemory.get(userId);
  return Boolean(tracker?.recentKeys.has(uniqueKey));
}

export function markFreeAccountImageConsumed(
  user: AuthenticatedRequestUser,
  uniqueKey: string,
): void {
  if (isAdminTestEmail(user.email) || !uniqueKey) return;
  let tracker = accountImageMemory.get(user.userId);
  if (!tracker) {
    tracker = {
      activeDbCount: 0,
      ledgerCount: 0,
      lastDbSyncAt: 0,
      recentKeys: new Set<string>(),
    };
    accountImageMemory.set(user.userId, tracker);
  }
  tracker.recentKeys.add(uniqueKey);
}

export function unmarkFreeAccountImageConsumed(
  userId: string,
  uniqueKey: string,
): void {
  if (!userId || !uniqueKey) return;
  const tracker = accountImageMemory.get(userId);
  if (!tracker) return;
  tracker.recentKeys.delete(uniqueKey);
}

export function getPlanLimitsForTier(planTier: PlanTier): PlanLimitsSpec {
  return PLAN_LIMITS_BY_TIER[planTier] ?? PLAN_LIMITS_BY_TIER.free;
}

export function resolveUserPlanTier(
  email?: string | null,
  appMetadata?: Record<string, unknown> | null,
): PlanTier {
  const rawPlan =
    typeof appMetadata?.plan === 'string'
      ? appMetadata.plan.trim().toLowerCase()
      : '';
  const rawTier =
    typeof appMetadata?.tier === 'string'
      ? appMetadata.tier.trim().toLowerCase()
      : '';
  const candidate = rawPlan || rawTier;

  if (
    candidate === 'pro_max' ||
    candidate === 'pro+' ||
    candidate === 'pro-max' ||
    candidate === 'pro_mas'
  ) {
    return 'pro_max';
  }
  if (candidate === 'pro') {
    return 'pro';
  }
  if (
    candidate === 'plus_max' ||
    candidate === 'plus+' ||
    candidate === 'plus-max' ||
    candidate === 'plus_mas' ||
    candidate === 'max'
  ) {
    return 'plus_max';
  }
  if (candidate === 'plus') {
    return 'plus';
  }
  if (candidate === 'free' || candidate === 'gratuito') {
    return 'free';
  }

  const cleanEmail = (email || '').trim().toLowerCase();
  const parseEnvEmails = (envVal?: string) =>
    (envVal || '')
      .trim()
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean);

  if (cleanEmail && parseEnvEmails(process.env.PRO_MAX_PLAN_EMAILS).includes(cleanEmail)) {
    return 'pro_max';
  }
  if (cleanEmail && parseEnvEmails(process.env.PRO_PLAN_EMAILS).includes(cleanEmail)) {
    return 'pro';
  }

  if (
    cleanEmail &&
    (PLUS_MAX_PLAN_TEST_EMAILS as readonly string[]).includes(cleanEmail)
  ) {
    return 'plus_max';
  }

  if (cleanEmail && parseEnvEmails(process.env.PLUS_MAX_PLAN_EMAILS).includes(cleanEmail)) {
    return 'plus_max';
  }

  if (cleanEmail && isAdminTestEmail(cleanEmail)) {
    return 'pro_max';
  }

  if (
    cleanEmail &&
    (PLUS_PLAN_TEST_EMAILS as readonly string[]).includes(cleanEmail)
  ) {
    return 'plus';
  }

  if (cleanEmail && parseEnvEmails(process.env.PLUS_PLAN_EMAILS).includes(cleanEmail)) {
    return 'plus';
  }

  return 'free';
}

export function resolveCachedUserPlanTier(userId?: string | null): PlanTier | null {
  const clean = (userId || '').trim();
  if (!clean) return null;
  return userPlanTierMemory.get(clean) ?? null;
}

export function registerUserPlanTier(userId: string, planTier: PlanTier): void {
  if (!userId) return;
  if (userPlanTierMemory.size >= 10000) {
    const oldest = userPlanTierMemory.keys().next().value;
    if (oldest) userPlanTierMemory.delete(oldest);
  }
  userPlanTierMemory.set(userId, planTier);
}

export function registerServicePlanTier(
  serviceId: string,
  planTier: PlanTier,
  userId?: string,
): void {
  if (!serviceId) return;
  if (servicePlanTierMemory.size >= 10000) {
    const oldest = servicePlanTierMemory.keys().next().value;
    if (oldest) servicePlanTierMemory.delete(oldest);
  }
  servicePlanTierMemory.set(serviceId, planTier);
  if (userId) {
    if (serviceOwnerUserMemory.size >= 10000) {
      const oldest = serviceOwnerUserMemory.keys().next().value;
      if (oldest) serviceOwnerUserMemory.delete(oldest);
    }
    serviceOwnerUserMemory.set(serviceId, userId);
    registerUserPlanTier(userId, planTier);
  }
}

export function registerServiceMetadata(
  serviceId: string,
  meta: { userId?: string; name?: string; slug?: string },
): void {
  const cleanId = serviceId.trim();
  if (!cleanId) return;
  if (meta.userId && meta.userId.trim()) {
    if (serviceOwnerUserMemory.size >= 10000) {
      const oldest = serviceOwnerUserMemory.keys().next().value;
      if (oldest) serviceOwnerUserMemory.delete(oldest);
    }
    serviceOwnerUserMemory.set(cleanId, meta.userId.trim());
  }
  const existing = serviceMetadataMemory.get(cleanId) || {};
  const nextName = meta.name?.trim() || existing.name;
  const nextSlug = meta.slug?.trim() || existing.slug;
  if (nextName || nextSlug) {
    if (serviceMetadataMemory.size >= 10000 && !serviceMetadataMemory.has(cleanId)) {
      const oldest = serviceMetadataMemory.keys().next().value;
      if (oldest) serviceMetadataMemory.delete(oldest);
    }
    serviceMetadataMemory.set(cleanId, { name: nextName, slug: nextSlug });
  }
}

export function resolveServiceOwnerUserId(scopeId: string): string | null {
  const cleanId = scopeId.trim();
  if (!cleanId) return null;
  const direct = serviceOwnerUserMemory.get(cleanId);
  if (direct) return direct;
  const rule = serviceTrafficRuleMemory.get(cleanId);
  return rule?.userId?.trim() || null;
}

export function resolveServiceMetadata(scopeId: string): {
  serviceName?: string;
  serviceSlug?: string;
} {
  const meta = serviceMetadataMemory.get(scopeId.trim());
  return {
    serviceName: meta?.name,
    serviceSlug: meta?.slug,
  };
}

export function resolveServicePlanTier(scopeId: string): PlanTier {
  const direct = servicePlanTierMemory.get(scopeId);
  if (direct) return direct;
  const ownerId = serviceOwnerUserMemory.get(scopeId);
  if (ownerId) {
    const userTier = userPlanTierMemory.get(ownerId);
    if (userTier) return userTier;
  }
  return 'free';
}

export function generateQuickSecuritySecret(): string {
  return `sl_core_${crypto.randomBytes(19).toString('hex')}`; // 46 chars total
}

function clampRuleLimit(value: number, maxLimit: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  const truncated = Math.trunc(value);
  if (truncated < 1) return 1;
  return Math.min(truncated, maxLimit);
}

export function promoteUpgradedDefaultTrafficLimits(
  planTier: PlanTier,
  perMinuteLimit: number,
  perHourLimit: number,
  dailyLimit: number,
): {
  perMinuteLimit: number;
  perHourLimit: number;
  dailyLimit: number;
  upgraded: boolean;
} {
  const limits = getPlanLimitsForTier(planTier);
  const minute = Number.isFinite(perMinuteLimit) ? Math.trunc(perMinuteLimit) : 0;
  const hour = Number.isFinite(perHourLimit) ? Math.trunc(perHourLimit) : 0;
  const day = Number.isFinite(dailyLimit) ? Math.trunc(dailyLimit) : 0;

  const isExactFreeDefaults =
    minute === FREE_PLAN_MAX_REQUESTS_PER_MINUTE &&
    hour === FREE_PLAN_MAX_REQUESTS_PER_HOUR &&
    day === FREE_PLAN_MAX_REQUESTS_PER_DAY;
  const isExactPlusDefaults =
    minute === PLUS_PLAN_MAX_REQUESTS_PER_MINUTE &&
    hour === PLUS_PLAN_MAX_REQUESTS_PER_HOUR &&
    day === PLUS_PLAN_MAX_REQUESTS_PER_DAY;
  const isExactPlusMaxDefaults =
    minute === PLUS_MAX_PLAN_MAX_REQUESTS_PER_MINUTE &&
    hour === PLUS_MAX_PLAN_MAX_REQUESTS_PER_HOUR &&
    day === PLUS_MAX_PLAN_MAX_REQUESTS_PER_DAY;
  const isExactProDefaults =
    minute === PRO_PLAN_MAX_REQUESTS_PER_MINUTE &&
    hour === PRO_PLAN_MAX_REQUESTS_PER_HOUR &&
    day === PRO_PLAN_MAX_REQUESTS_PER_DAY;

  if (
    (planTier !== 'free' && isExactFreeDefaults) ||
    ((planTier === 'plus_max' || planTier === 'pro' || planTier === 'pro_max') &&
      isExactPlusDefaults) ||
    ((planTier === 'pro' || planTier === 'pro_max') && isExactPlusMaxDefaults) ||
    (planTier === 'pro_max' && isExactProDefaults)
  ) {
    return {
      perMinuteLimit: limits.maxRequestsPerMinute,
      perHourLimit: limits.maxRequestsPerHour,
      dailyLimit: limits.maxRequestsPerDay,
      upgraded: true,
    };
  }

  return {
    perMinuteLimit: clampRuleLimit(
      perMinuteLimit,
      limits.maxRequestsPerMinute,
      limits.maxRequestsPerMinute,
    ),
    perHourLimit: clampRuleLimit(
      perHourLimit,
      limits.maxRequestsPerHour,
      limits.maxRequestsPerHour,
    ),
    dailyLimit: clampRuleLimit(
      dailyLimit,
      limits.maxRequestsPerDay,
      limits.maxRequestsPerDay,
    ),
    upgraded: false,
  };
}

export function normalizeSuspensionState(
  isSuspended?: boolean,
  suspendedUntil?: string | null,
  suspendMessage?: string | null,
): {
  isSuspended: boolean;
  suspendedUntil: string | null;
  suspendMessage: string;
} {
  if (!isSuspended) {
    return {
      isSuspended: false,
      suspendedUntil: null,
      suspendMessage: '',
    };
  }
  const cleanMsg = (suspendMessage || '').trim();
  const rawUntil = (suspendedUntil || '').trim();
  if (!rawUntil) {
    return {
      isSuspended: true,
      suspendedUntil: null,
      suspendMessage: cleanMsg,
    };
  }
  const parsedMs = Date.parse(rawUntil);
  if (!Number.isFinite(parsedMs) || parsedMs <= Date.now()) {
    return {
      isSuspended: false,
      suspendedUntil: null,
      suspendMessage: '',
    };
  }
  return {
    isSuspended: true,
    suspendedUntil: new Date(parsedMs).toISOString(),
    suspendMessage: cleanMsg,
  };
}

export function getServiceTrafficLimitRule(
  serviceId: string,
  userId: string,
  planTier: PlanTier,
): ServiceTrafficLimitRule {
  registerServicePlanTier(serviceId, planTier, userId);
  const limits = getPlanLimitsForTier(planTier);
  const isFree = planTier === 'free';
  const existing = serviceTrafficRuleMemory.get(serviceId);
  if (!existing) {
    const generatedRule: ServiceTrafficLimitRule = {
      serviceId,
      userId,
      planTier,
      perMinuteLimit: limits.maxRequestsPerMinute,
      perHourLimit: limits.maxRequestsPerHour,
      dailyLimit: limits.maxRequestsPerDay,
      antiBurstEnabled: isFree ? true : false,
      quickSecuritySecret: isFree ? '' : generateQuickSecuritySecret(),
      quickSecurityEnabled: false,
      isSuspended: false,
      suspendedUntil: null,
      suspendMessage: '',
      updatedAt: '',
    };
    if (serviceTrafficRuleMemory.size >= 10000) {
      const oldest = serviceTrafficRuleMemory.keys().next().value;
      if (oldest) serviceTrafficRuleMemory.delete(oldest);
    }
    serviceTrafficRuleMemory.set(serviceId, generatedRule);
    return generatedRule;
  }
  const secret = isFree ? '' : existing.quickSecuritySecret || generateQuickSecuritySecret();
  const resolvedAntiBurst = isFree
    ? true
    : existing.planTier === 'free' && !existing.quickSecuritySecret
      ? false
      : Boolean(existing.antiBurstEnabled);
  const resolvedQuickSecurityEnabled = isFree
    ? false
    : Boolean(existing.quickSecurityEnabled);
  const promotedLimits =
    existing.planTier !== planTier
      ? promoteUpgradedDefaultTrafficLimits(
          planTier,
          existing.perMinuteLimit,
          existing.perHourLimit,
          existing.dailyLimit,
        )
      : {
          perMinuteLimit: clampRuleLimit(
            existing.perMinuteLimit,
            limits.maxRequestsPerMinute,
            limits.maxRequestsPerMinute,
          ),
          perHourLimit: clampRuleLimit(
            existing.perHourLimit,
            limits.maxRequestsPerHour,
            limits.maxRequestsPerHour,
          ),
          dailyLimit: clampRuleLimit(
            existing.dailyLimit,
            limits.maxRequestsPerDay,
            limits.maxRequestsPerDay,
          ),
          upgraded: false,
        };
  const normalizedSuspend = normalizeSuspensionState(
    existing.isSuspended,
    existing.suspendedUntil,
    existing.suspendMessage,
  );
  if (
    existing.planTier !== planTier ||
    promotedLimits.upgraded ||
    existing.quickSecuritySecret !== secret ||
    existing.antiBurstEnabled !== resolvedAntiBurst ||
    existing.quickSecurityEnabled !== resolvedQuickSecurityEnabled ||
    normalizedSuspend.isSuspended !== existing.isSuspended ||
    normalizedSuspend.suspendedUntil !== existing.suspendedUntil
  ) {
    serviceTrafficRuleMemory.set(serviceId, {
      ...existing,
      planTier,
      perMinuteLimit: promotedLimits.perMinuteLimit,
      perHourLimit: promotedLimits.perHourLimit,
      dailyLimit: promotedLimits.dailyLimit,
      antiBurstEnabled: resolvedAntiBurst,
      quickSecuritySecret: secret,
      quickSecurityEnabled: resolvedQuickSecurityEnabled,
      ...normalizedSuspend,
    });
  }
  return {
    serviceId,
    userId,
    planTier,
    perMinuteLimit: promotedLimits.perMinuteLimit,
    perHourLimit: promotedLimits.perHourLimit,
    dailyLimit: promotedLimits.dailyLimit,
    antiBurstEnabled: resolvedAntiBurst,
    quickSecuritySecret: secret,
    quickSecurityEnabled: resolvedQuickSecurityEnabled,
    ...normalizedSuspend,
    updatedAt: existing.updatedAt,
  };
}

export function saveServiceTrafficLimitRule(input: {
  serviceId: string;
  userId: string;
  planTier: PlanTier;
  perMinuteLimit: number;
  perHourLimit: number;
  dailyLimit: number;
  antiBurstEnabled?: boolean;
  quickSecuritySecret?: string;
  quickSecurityEnabled?: boolean;
  isSuspended?: boolean;
  suspendedUntil?: string | null;
  suspendMessage?: string;
}): ServiceTrafficLimitRule {
  registerServicePlanTier(input.serviceId, input.planTier, input.userId);
  const limits = getPlanLimitsForTier(input.planTier);
  const isFree = input.planTier === 'free';
  const existing = serviceTrafficRuleMemory.get(input.serviceId);
  const resolvedSecret = isFree
    ? ''
    : (input.quickSecuritySecret || '').trim() ||
      existing?.quickSecuritySecret ||
      generateQuickSecuritySecret();
  const resolvedAntiBurst = isFree
    ? true
    : typeof input.antiBurstEnabled === 'boolean'
      ? input.antiBurstEnabled
      : Boolean(existing?.antiBurstEnabled);
  const resolvedQuickSecurityEnabled = isFree
    ? false
    : typeof input.quickSecurityEnabled === 'boolean'
      ? input.quickSecurityEnabled
      : Boolean(existing?.quickSecurityEnabled);
  const normalizedSuspend = normalizeSuspensionState(
    typeof input.isSuspended === 'boolean'
      ? input.isSuspended
      : existing?.isSuspended,
    input.suspendedUntil !== undefined
      ? input.suspendedUntil
      : existing?.suspendedUntil,
    input.suspendMessage !== undefined
      ? input.suspendMessage
      : existing?.suspendMessage,
  );
  const rule: ServiceTrafficLimitRule = {
    serviceId: input.serviceId,
    userId: input.userId,
    planTier: input.planTier,
    perMinuteLimit: clampRuleLimit(
      input.perMinuteLimit,
      limits.maxRequestsPerMinute,
      limits.maxRequestsPerMinute,
    ),
    perHourLimit: clampRuleLimit(
      input.perHourLimit,
      limits.maxRequestsPerHour,
      limits.maxRequestsPerHour,
    ),
    dailyLimit: clampRuleLimit(
      input.dailyLimit,
      limits.maxRequestsPerDay,
      limits.maxRequestsPerDay,
    ),
    antiBurstEnabled: resolvedAntiBurst,
    quickSecuritySecret: resolvedSecret,
    quickSecurityEnabled: resolvedQuickSecurityEnabled,
    ...normalizedSuspend,
    updatedAt: new Date().toISOString(),
  };

  if (serviceTrafficRuleMemory.size >= 10000) {
    const oldest = serviceTrafficRuleMemory.keys().next().value;
    if (oldest) serviceTrafficRuleMemory.delete(oldest);
  }
  serviceTrafficRuleMemory.set(input.serviceId, rule);
  if (!rule.antiBurstEnabled) {
    serviceAntiBurstCooldownUntil.delete(input.serviceId);
    service429StrikeTimestamps.delete(input.serviceId);
  }
  return rule;
}

export function registerKeyHashServiceScope(
  keyHash: string,
  serviceId: string,
): void {
  const cleanHash = keyHash.trim();
  const cleanService = serviceId.trim();
  if (!cleanHash || !cleanService) return;
  if (keyHashToServiceScope.size >= 10000) {
    const oldestKey = keyHashToServiceScope.keys().next().value;
    if (oldestKey) keyHashToServiceScope.delete(oldestKey);
  }
  keyHashToServiceScope.set(cleanHash, cleanService);
}

export function hasFreshKeyHashTrafficHydration(keyHash: string): boolean {
  const cleanHash = keyHash.trim();
  if (!cleanHash) return false;
  const entry = keyHashRuleHydrationMemory.get(cleanHash);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    keyHashRuleHydrationMemory.delete(cleanHash);
    return false;
  }
  return true;
}

export function markKeyHashRuleHydrated(
  keyHash: string,
  serviceId: string,
): void {
  const cleanHash = keyHash.trim();
  const cleanService = serviceId.trim();
  if (!cleanHash || !cleanService) return;
  if (keyHashRuleHydrationMemory.size >= 10000) {
    const oldest = keyHashRuleHydrationMemory.keys().next().value;
    if (oldest) keyHashRuleHydrationMemory.delete(oldest);
  }
  keyHashRuleHydrationMemory.set(cleanHash, {
    serviceId: cleanService,
    expiresAt: Date.now() + KEY_HASH_RULE_HYDRATION_TTL_MS,
  });
}

export function invalidateServiceLimitHydrationCache(serviceId?: string): void {
  const target = serviceId?.trim();
  if (!target) {
    keyHashRuleHydrationMemory.clear();
    return;
  }
  for (const [hash, entry] of keyHashRuleHydrationMemory.entries()) {
    if (entry.serviceId === target) {
      keyHashRuleHydrationMemory.delete(hash);
    }
  }
}

export function hydrateServiceTrafficLimitRuleFromDb(input: {
  serviceId: string;
  userId?: string;
  planTier?: PlanTier;
  perMinuteLimit: number;
  perHourLimit: number;
  dailyLimit: number;
  antiBurstEnabled?: boolean;
  quickSecuritySecret?: string;
  quickSecurityEnabled?: boolean;
  isSuspended?: boolean;
  suspendedUntil?: string | null;
  suspendMessage?: string;
  updatedAt?: string;
}): ServiceTrafficLimitRule {
  const resolvedTier = input.planTier ?? resolveServicePlanTier(input.serviceId);
  registerServicePlanTier(input.serviceId, resolvedTier, input.userId);
  const limits = getPlanLimitsForTier(resolvedTier);
  const isFree = resolvedTier === 'free';
  const existing = serviceTrafficRuleMemory.get(input.serviceId);
  const resolvedSecret = isFree
    ? ''
    : (input.quickSecuritySecret || '').trim() ||
      existing?.quickSecuritySecret ||
      generateQuickSecuritySecret();
  const resolvedAntiBurst = isFree
    ? true
    : typeof input.antiBurstEnabled === 'boolean'
      ? input.antiBurstEnabled
      : Boolean(existing?.antiBurstEnabled);
  const resolvedQuickSecurityEnabled = isFree
    ? false
    : typeof input.quickSecurityEnabled === 'boolean'
      ? input.quickSecurityEnabled
      : Boolean(existing?.quickSecurityEnabled);
  const normalizedSuspend = normalizeSuspensionState(
    typeof input.isSuspended === 'boolean'
      ? input.isSuspended
      : existing?.isSuspended,
    input.suspendedUntil !== undefined
      ? input.suspendedUntil
      : existing?.suspendedUntil,
    input.suspendMessage !== undefined
      ? input.suspendMessage
      : existing?.suspendMessage,
  );

  const promotedLimits = promoteUpgradedDefaultTrafficLimits(
    resolvedTier,
    input.perMinuteLimit,
    input.perHourLimit,
    input.dailyLimit,
  );

  const rule: ServiceTrafficLimitRule = {
    serviceId: input.serviceId,
    userId: input.userId || existing?.userId || '',
    planTier: resolvedTier,
    perMinuteLimit: promotedLimits.perMinuteLimit,
    perHourLimit: promotedLimits.perHourLimit,
    dailyLimit: promotedLimits.dailyLimit,
    antiBurstEnabled: resolvedAntiBurst,
    quickSecuritySecret: resolvedSecret,
    quickSecurityEnabled: resolvedQuickSecurityEnabled,
    ...normalizedSuspend,
    updatedAt: input.updatedAt || existing?.updatedAt || '',
  };

  if (serviceTrafficRuleMemory.size >= 10000) {
    const oldest = serviceTrafficRuleMemory.keys().next().value;
    if (oldest) serviceTrafficRuleMemory.delete(oldest);
  }
  serviceTrafficRuleMemory.set(input.serviceId, rule);
  if (!rule.antiBurstEnabled) {
    serviceAntiBurstCooldownUntil.delete(input.serviceId);
    service429StrikeTimestamps.delete(input.serviceId);
  }
  return rule;
}

export function markQuickSecurityEnabledForKeyHash(keyHash: string): string | null {
  const scopeId = keyHashToServiceScope.get(keyHash.trim());
  if (!scopeId) return null;
  if (resolveServicePlanTier(scopeId) === 'free') return null;
  const existing = serviceTrafficRuleMemory.get(scopeId);
  if (existing && !existing.quickSecurityEnabled) {
    serviceTrafficRuleMemory.set(scopeId, {
      ...existing,
      quickSecurityEnabled: true,
    });
  }
  return scopeId;
}

export function syncServiceSuspensionFromDb(input: {
  serviceId: string;
  isSuspended: boolean;
  suspendedUntil?: string | null;
  suspendMessage?: string | null;
}): void {
  const cleanId = input.serviceId.trim();
  if (!cleanId) return;
  const normalized = normalizeSuspensionState(
    input.isSuspended,
    input.suspendedUntil,
    input.suspendMessage,
  );
  const existing = serviceTrafficRuleMemory.get(cleanId);
  if (existing) {
    serviceTrafficRuleMemory.set(cleanId, {
      ...existing,
      ...normalized,
    });
    return;
  }
  if (!normalized.isSuspended) return;

  const tier = resolveServicePlanTier(cleanId);
  const limits = getPlanLimitsForTier(tier);
  if (serviceTrafficRuleMemory.size >= 10000) {
    const oldest = serviceTrafficRuleMemory.keys().next().value;
    if (oldest) serviceTrafficRuleMemory.delete(oldest);
  }
  serviceTrafficRuleMemory.set(cleanId, {
    serviceId: cleanId,
    userId: serviceOwnerUserMemory.get(cleanId) || '',
    planTier: tier,
    perMinuteLimit: limits.maxRequestsPerMinute,
    perHourLimit: limits.maxRequestsPerHour,
    dailyLimit: limits.maxRequestsPerDay,
    antiBurstEnabled: false,
    quickSecuritySecret: '',
    quickSecurityEnabled: false,
    ...normalized,
    updatedAt: '',
  });
}

export function checkServiceSuspensionInMemory(keyHash: string):
  | { suspended: false }
  | { suspended: true; status: 503; retryAfterSeconds?: number; error: string } {
  const scopeId = keyHashToServiceScope.get(keyHash.trim());
  if (!scopeId) return { suspended: false };
  const rule = serviceTrafficRuleMemory.get(scopeId);
  if (!rule || !rule.isSuspended) return { suspended: false };

  const normalized = normalizeSuspensionState(
    rule.isSuspended,
    rule.suspendedUntil,
    rule.suspendMessage,
  );
  if (!normalized.isSuspended) {
    serviceTrafficRuleMemory.set(scopeId, {
      ...rule,
      ...normalized,
    });
    return { suspended: false };
  }

  let retryAfterSeconds: number | undefined;
  if (normalized.suspendedUntil) {
    const untilMs = Date.parse(normalized.suspendedUntil);
    if (Number.isFinite(untilMs) && untilMs > Date.now()) {
      retryAfterSeconds = Math.max(1, Math.ceil((untilMs - Date.now()) / 1000));
    }
  }

  return {
    suspended: true,
    status: 503,
    retryAfterSeconds,
    error: normalized.suspendMessage || DEFAULT_SUSPEND_MESSAGE,
  };
}

export function syncAntiBurstEnabledFromDb(
  serviceId: string,
  antiBurstEnabled: boolean,
): void {
  const cleanId = serviceId.trim();
  if (!cleanId) return;
  const tier = resolveServicePlanTier(cleanId);
  const effectiveAntiBurst = tier === 'free' ? true : antiBurstEnabled;
  const existing = serviceTrafficRuleMemory.get(cleanId);
  if (existing) {
    if (existing.antiBurstEnabled !== effectiveAntiBurst) {
      serviceTrafficRuleMemory.set(cleanId, {
        ...existing,
        antiBurstEnabled: effectiveAntiBurst,
      });
    }
  } else if (effectiveAntiBurst) {
    const limits = getPlanLimitsForTier(tier);
    serviceTrafficRuleMemory.set(cleanId, {
      serviceId: cleanId,
      userId: serviceOwnerUserMemory.get(cleanId) || '',
      planTier: tier,
      perMinuteLimit: limits.maxRequestsPerMinute,
      perHourLimit: limits.maxRequestsPerHour,
      dailyLimit: limits.maxRequestsPerDay,
      antiBurstEnabled: true,
      quickSecuritySecret: '',
      quickSecurityEnabled: false,
      isSuspended: false,
      suspendedUntil: null,
      suspendMessage: '',
      updatedAt: '',
    });
  }
  if (!effectiveAntiBurst) {
    serviceAntiBurstCooldownUntil.delete(cleanId);
    service429StrikeTimestamps.delete(cleanId);
  }
}

export function syncAntiBurstCooldownFromDb(
  serviceId: string,
  retryAfterSeconds?: number,
): void {
  const cleanId = serviceId.trim();
  if (!cleanId || !retryAfterSeconds || retryAfterSeconds < 10) return;
  if (serviceAntiBurstCooldownUntil.size >= 5000) {
    const oldest = serviceAntiBurstCooldownUntil.keys().next().value;
    if (oldest) serviceAntiBurstCooldownUntil.delete(oldest);
  }
  serviceAntiBurstCooldownUntil.set(
    cleanId,
    Date.now() + Math.trunc(retryAfterSeconds) * 1000,
  );
}

export function checkAntiBurstCooldownOnly(keyHash: string):
  | { blocked: false }
  | { blocked: true; status: 429; retryAfterSeconds: number; error: string } {
  const scopeId = keyHashToServiceScope.get(keyHash);
  if (!scopeId) return { blocked: false };
  const tier = resolveServicePlanTier(scopeId);
  const rule = serviceTrafficRuleMemory.get(scopeId);
  if (tier !== 'free' && rule && !rule.antiBurstEnabled) return { blocked: false };

  const cooldownUntil = serviceAntiBurstCooldownUntil.get(scopeId);
  if (!cooldownUntil) return { blocked: false };

  const now = Date.now();
  if (cooldownUntil <= now) {
    serviceAntiBurstCooldownUntil.delete(scopeId);
    return { blocked: false };
  }

  const retryAfterSeconds = Math.max(1, Math.ceil((cooldownUntil - now) / 1000));
  const ownerId = resolveServiceOwnerUserId(scopeId);
  const meta = resolveServiceMetadata(scopeId);
  if (ownerId) {
    reportAntiBurstPersisted({
      userId: ownerId,
      serviceId: scopeId,
      serviceName: meta.serviceName,
      serviceSlug: meta.serviceSlug,
      cooldownSeconds: retryAfterSeconds,
    });
  }
  return {
    blocked: true,
    status: 429,
    retryAfterSeconds,
    error: `Bloqueo anti-ráfagas en enfriamiento (${retryAfterSeconds}s) por peticiones insistentes.`,
  };
}

export function buildAntiBurstQuerySignature(input: {
  slug?: string;
  query?: string;
  categoria?: string;
  subcategoria?: string;
}): string {
  return `${(input.slug || '').trim().toLowerCase()}|${(input.query || '').trim().toLowerCase()}|${(input.categoria || '').trim().toLowerCase()}|${(input.subcategoria || '').trim().toLowerCase()}`;
}

export function invalidateServiceTrafficLimitRuleMemory(
  serviceId?: string,
): void {
  const target = serviceId?.trim();
  if (!target) {
    serviceTrafficRuleMemory.clear();
    keyHashRuleHydrationMemory.clear();
    serviceBurstTimestamps.clear();
    serviceAntiBurstCooldownUntil.clear();
    service429StrikeTimestamps.clear();
    return;
  }
  serviceTrafficRuleMemory.delete(target);
  serviceBurstTimestamps.delete(target);
  serviceAntiBurstCooldownUntil.delete(target);
  service429StrikeTimestamps.delete(target);
  invalidateServiceLimitHydrationCache(target);
}

export function clearUserPlanTierAndServiceCaches(
  userId: string,
  ownedServiceIds: string[] = [],
): void {
  const cleanUserId = (userId || '').trim();
  if (!cleanUserId) return;

  userPlanTierMemory.delete(cleanUserId);

  const targetServiceIds = new Set<string>();
  for (const id of ownedServiceIds) {
    const clean = (id || '').trim();
    if (clean) targetServiceIds.add(clean);
  }
  for (const [serviceId, ownerId] of serviceOwnerUserMemory.entries()) {
    if (ownerId === cleanUserId) {
      targetServiceIds.add(serviceId);
    }
  }
  for (const [serviceId, rule] of serviceTrafficRuleMemory.entries()) {
    if (rule.userId === cleanUserId) {
      targetServiceIds.add(serviceId);
    }
  }

  for (const serviceId of targetServiceIds) {
    servicePlanTierMemory.delete(serviceId);
    invalidateServiceTrafficLimitRuleMemory(serviceId);
    for (const [keyHash, mappedServiceId] of keyHashToServiceScope.entries()) {
      if (mappedServiceId === serviceId) {
        keyHashRuleHydrationMemory.delete(keyHash);
      }
    }
  }
}

function pruneTimestampArray(
  map: Map<string, number[]>,
  key: string,
  windowMs: number,
  now: number,
): number[] {
  const existing = map.get(key);
  if (!existing || existing.length === 0) return [];
  const cutoff = now - windowMs;
  const fresh = existing.filter((ts) => ts > cutoff);
  if (fresh.length === 0) {
    map.delete(key);
  } else if (fresh.length !== existing.length) {
    map.set(key, fresh);
  }
  return fresh;
}

function appendBoundedTimestamp(
  map: Map<string, number[]>,
  key: string,
  now: number,
  windowMs: number,
  maxEntries = 5000,
): number[] {
  if (map.size >= maxEntries && !map.has(key)) {
    const oldest = map.keys().next().value;
    if (oldest) map.delete(oldest);
  }
  const fresh = pruneTimestampArray(map, key, windowMs, now);
  fresh.push(now);
  map.set(key, fresh);
  return fresh;
}

export function checkUnauthorizedIpBlock(clientIp?: string | null):
  | { blocked: false }
  | { blocked: true; retryAfterSeconds: number; error: string } {
  const cleanIp = (clientIp || '').trim();
  if (!cleanIp || cleanIp === 'local') return { blocked: false };

  const blockedUntil = unauthorizedIpBlockedUntil.get(cleanIp);
  if (!blockedUntil) return { blocked: false };

  const now = Date.now();
  if (blockedUntil <= now) {
    unauthorizedIpBlockedUntil.delete(cleanIp);
    return { blocked: false };
  }

  const retryAfterSeconds = Math.max(1, Math.ceil((blockedUntil - now) / 1000));
  return {
    blocked: true,
    retryAfterSeconds,
    error: `IP bloqueada temporalmente por intentos no autorizados repetidos. Intenta de nuevo en ${retryAfterSeconds}s.`,
  };
}

export function recordUnauthorizedIpAttempt(clientIp?: string | null): void {
  const cleanIp = (clientIp || '').trim();
  if (!cleanIp || cleanIp === 'local') return;

  const now = Date.now();
  const strikes = appendBoundedTimestamp(
    unauthorizedIpStrikeTimestamps,
    cleanIp,
    now,
    UNAUTHORIZED_STRIKE_WINDOW_MS,
  );

  if (strikes.length >= UNAUTHORIZED_STRIKE_THRESHOLD) {
    if (unauthorizedIpBlockedUntil.size >= 5000) {
      const oldest = unauthorizedIpBlockedUntil.keys().next().value;
      if (oldest) unauthorizedIpBlockedUntil.delete(oldest);
    }
    unauthorizedIpBlockedUntil.set(cleanIp, now + UNAUTHORIZED_IP_BLOCK_MS);
    unauthorizedIpStrikeTimestamps.delete(cleanIp);
  }
}

export function recordServiceRateLimitStrike(keyHash: string): void {
  const scopeId = keyHashToServiceScope.get(keyHash);
  if (!scopeId) return;
  const tier = resolveServicePlanTier(scopeId);
  const rule = serviceTrafficRuleMemory.get(scopeId);
  if (tier !== 'free' && !rule?.antiBurstEnabled) return;

  const spec = ANTI_BURST_BY_TIER[tier] ?? ANTI_BURST_BY_TIER.free;
  const now = Date.now();

  const strikes = appendBoundedTimestamp(
    service429StrikeTimestamps,
    scopeId,
    now,
    SERVICE_429_STRIKE_WINDOW_MS,
  );
  if (strikes.length >= SERVICE_429_STRIKE_THRESHOLD) {
    if (serviceAntiBurstCooldownUntil.size >= 5000) {
      const oldest = serviceAntiBurstCooldownUntil.keys().next().value;
      if (oldest) serviceAntiBurstCooldownUntil.delete(oldest);
    }
    serviceAntiBurstCooldownUntil.set(
      scopeId,
      now + spec.cooldownSeconds * 1000,
    );
    service429StrikeTimestamps.delete(scopeId);

    const ownerId = resolveServiceOwnerUserId(scopeId);
    const meta = resolveServiceMetadata(scopeId);
    if (ownerId) {
      reportAntiBurstPersisted({
        userId: ownerId,
        serviceId: scopeId,
        serviceName: meta.serviceName,
        serviceSlug: meta.serviceSlug,
        cooldownSeconds: spec.cooldownSeconds,
      });
    }
  }
}

export function checkAndRecordAntiBurstProtection(input: {
  keyHash: string;
  slug?: string;
  query?: string;
  categoria?: string;
  subcategoria?: string;
  enforceTrafficRules?: boolean;
}):
  | { allowed: true }
  | { allowed: false; status: 429; retryAfterSeconds: number; error: string } {
  if (!input.enforceTrafficRules) return { allowed: true };

  const scopeId = keyHashToServiceScope.get(input.keyHash);
  if (!scopeId) return { allowed: true };

  const tier = resolveServicePlanTier(scopeId);
  const rule = serviceTrafficRuleMemory.get(scopeId);
  if (tier !== 'free' && (!rule || !rule.antiBurstEnabled)) return { allowed: true };

  const spec = ANTI_BURST_BY_TIER[tier] ?? ANTI_BURST_BY_TIER.free;
  const now = Date.now();
  const ownerId = resolveServiceOwnerUserId(scopeId);
  const meta = resolveServiceMetadata(scopeId);

  // Capa 3A: Enfriamiento activo por insistencia repetida tras 429
  const cooldownUntil = serviceAntiBurstCooldownUntil.get(scopeId);
  if (cooldownUntil && cooldownUntil > now) {
    const retryAfterSeconds = Math.max(1, Math.ceil((cooldownUntil - now) / 1000));
    if (ownerId) {
      reportAntiBurstPersisted({
        userId: ownerId,
        serviceId: scopeId,
        serviceName: meta.serviceName,
        serviceSlug: meta.serviceSlug,
        cooldownSeconds: retryAfterSeconds,
      });
    }
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds,
      error: `Bloqueo anti-ráfagas en enfriamiento (${retryAfterSeconds}s) por peticiones insistentes.`,
    };
  }
  if (cooldownUntil) {
    serviceAntiBurstCooldownUntil.delete(scopeId);
  }

  // Capa 1: Ráfaga por segundo y ventana de 3 segundos
  const burstRecent = pruneTimestampArray(
    serviceBurstTimestamps,
    scopeId,
    3000,
    now,
  );
  const oneSecCutoff = now - 1000;
  const inLast1Sec = burstRecent.filter((ts) => ts > oneSecCutoff).length;

  if (inLast1Sec >= spec.maxPerSecond || burstRecent.length >= spec.maxIn3Seconds) {
    if (ownerId) {
      reportAntiBurstDetected({
        userId: ownerId,
        serviceId: scopeId,
        serviceName: meta.serviceName,
        serviceSlug: meta.serviceSlug,
        decision: 'speed_pause',
      });
    }
    recordServiceRateLimitStrike(input.keyHash);
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds: 3,
      error: `Bloqueo anti-ráfagas activado: máximo ${spec.maxPerSecond} peticiones por segundo (${spec.maxIn3Seconds} cada 3s) en tu plan.`,
    };
  }

  // Capa 2: Detector de bucle idéntico (mismo slug + q + categoría >5 veces en 5s)
  const signature = `${scopeId}|${buildAntiBurstQuerySignature(input)}`;
  const identicalRecent = pruneTimestampArray(
    serviceIdenticalQueryTimestamps,
    signature,
    5000,
    now,
  );
  if (identicalRecent.length >= spec.identicalMaxIn5Seconds) {
    if (ownerId) {
      reportAntiBurstDetected({
        userId: ownerId,
        serviceId: scopeId,
        serviceName: meta.serviceName,
        serviceSlug: meta.serviceSlug,
        decision: 'identical_loop',
      });
    }
    recordServiceRateLimitStrike(input.keyHash);
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds: 5,
      error:
        'Bloqueo anti-ráfagas: se detectó un bucle de peticiones idénticas repetidas.',
    };
  }

  // Registrar marca de tiempo solo cuando supera todas las capas anti-ráfaga
  appendBoundedTimestamp(serviceBurstTimestamps, scopeId, now, 3000);
  appendBoundedTimestamp(serviceIdenticalQueryTimestamps, signature, now, 5000);

  return { allowed: true };
}

export function getCurrentMonthKey(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}

export function getCurrentDayKey(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function getCurrentHourKey(): string {
  return new Date().toISOString().slice(0, 13); // YYYY-MM-DDTHH
}

function getCurrentMinuteKey(): string {
  return new Date().toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
}

function pruneWindowCounterMap(map: Map<string, number>, activePrefix: string) {
  if (map.size <= 10000) return;
  for (const key of map.keys()) {
    if (!key.startsWith(`${activePrefix}:`)) {
      map.delete(key);
    }
  }
}

export function isMonthlyApiQuotaExceeded(keyHash: string): boolean {
  const scopeId = keyHashToServiceScope.get(keyHash);
  if (!scopeId) return false;
  const tier = resolveServicePlanTier(scopeId);
  const limit = getPlanLimitsForTier(tier).maxApiRequestsMonthly;
  const month = getCurrentMonthKey();
  const used = monthlyApiCounterMemory.get(`${month}:${scopeId}`) ?? 0;
  return used >= limit;
}

function verifyDirectSecretHeader(
  secret: string,
  providedHeader: string,
): boolean {
  const normalizedSecret = secret.trim();
  const normalizedProvided = providedHeader.trim();
  if (!normalizedSecret || !normalizedProvided) return false;
  const a = crypto.createHash('sha256').update(normalizedProvided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(normalizedSecret, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyHmacSignatureValue(input: {
  secret: string;
  signatureHeader: string;
  timestampHeader?: string | null;
  rawBody: string;
}): boolean {
  const rawSig = input.signatureHeader.trim();
  if (!rawSig || !input.secret) return false;

  const extractedHex = rawSig.toLowerCase().startsWith('sha256=')
    ? rawSig.slice(7).trim().toLowerCase()
    : rawSig.toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(extractedHex)) {
    return false;
  }

  const timestamp = (input.timestampHeader || '').trim();
  let signedPayload = input.rawBody;
  if (timestamp) {
    const parsedTs = Number(timestamp);
    if (!Number.isFinite(parsedTs)) return false;
    const nowSec = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSec - parsedTs) > 300) {
      return false;
    }
    signedPayload = `${timestamp}.${input.rawBody}`;
  }

  const expectedHex = crypto
    .createHmac('sha256', input.secret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const a = Buffer.from(extractedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyQuickSecuritySignature(input: {
  keyHash: string;
  httpMethod?: string;
  signatureHeader?: string | null;
  timestampHeader?: string | null;
  rawBody?: string;
  enforceTrafficRules?: boolean;
}):
  | { allowed: true; shouldArm?: boolean; serviceId?: string }
  | { allowed: false; status: 403; error: string } {
  if (!input.enforceTrafficRules) return { allowed: true };

  const scopeId = keyHashToServiceScope.get(input.keyHash);
  if (!scopeId) return { allowed: true };

  if (resolveServicePlanTier(scopeId) === 'free') {
    return { allowed: true };
  }

  const rule = serviceTrafficRuleMemory.get(scopeId);
  if (!rule || rule.planTier === 'free' || !rule.quickSecuritySecret) {
    return { allowed: true };
  }

  const method = (input.httpMethod || 'GET').toUpperCase();
  const sigHeader = (input.signatureHeader || '').trim();
  const rawBody = input.rawBody ?? '';

  const matchesDirectSecret =
    Boolean(sigHeader) &&
    verifyDirectSecretHeader(rule.quickSecuritySecret, sigHeader);
  const matchesHmacSignature =
    Boolean(sigHeader) &&
    method === 'POST' &&
    verifyHmacSignatureValue({
      secret: rule.quickSecuritySecret,
      signatureHeader: sigHeader,
      timestampHeader: input.timestampHeader,
      rawBody,
    });

  if (rule.quickSecurityEnabled) {
    if (!sigHeader) {
      return {
        allowed: false,
        status: 403,
        error:
          'Acceso bloqueado por Seguridad rápida: falta la cabecera X-SearchLink-Signature con tu clave secreta o firma.',
      };
    }
    if (matchesDirectSecret || matchesHmacSignature) {
      return { allowed: true, serviceId: scopeId };
    }
    if (
      method !== 'POST' &&
      /^(sha256=)?[0-9a-f]{64}$/i.test(sigHeader)
    ) {
      return {
        allowed: false,
        status: 403,
        error:
          'Acceso bloqueado por Seguridad rápida: las firmas HMAC sha256= requieren POST, o envía tu clave secreta sl_core_... directamente en la cabecera X-SearchLink-Signature.',
      };
    }
    return {
      allowed: false,
      status: 403,
      error:
        'Acceso bloqueado por Seguridad rápida: la clave o firma enviada en X-SearchLink-Signature no coincide.',
    };
  }

  // Todavía no se ha activado Seguridad rápida: en espera, si llega la clave secreta
  // o una firma HMAC-SHA256 válida por POST en X-SearchLink-Signature, se activa automáticamente.
  if (!sigHeader) {
    return { allowed: true };
  }
  if (matchesDirectSecret || matchesHmacSignature) {
    return { allowed: true, shouldArm: true, serviceId: scopeId };
  }
  if (
    method !== 'POST' &&
    /^(sha256=)?[0-9a-f]{64}$/i.test(sigHeader)
  ) {
    return {
      allowed: false,
      status: 403,
      error:
        'Acceso bloqueado por Seguridad rápida: las firmas HMAC sha256= requieren método POST, o envía tu clave secreta sl_core_... directamente en X-SearchLink-Signature.',
    };
  }
  return {
    allowed: false,
    status: 403,
    error:
      'Acceso bloqueado por Seguridad rápida: la clave o firma enviada en X-SearchLink-Signature es inválida.',
  };
}

function updateUserMonthlyServiceCount(
  ownerId: string | null,
  month: string,
  scopeId: string,
  count: number,
): number {
  if (!ownerId) return count;
  const userMonthKey = `${month}:${ownerId}`;
  let perService = monthlyUserServiceCounts.get(userMonthKey);
  if (!perService) {
    if (monthlyUserServiceCounts.size >= 10000) {
      for (const k of monthlyUserServiceCounts.keys()) {
        if (!k.startsWith(`${month}:`)) {
          monthlyUserServiceCounts.delete(k);
        }
      }
    }
    perService = new Map<string, number>();
    monthlyUserServiceCounts.set(userMonthKey, perService);
  }
  perService.set(scopeId, count);
  let total = 0;
  for (const val of perService.values()) {
    total += val;
  }
  return total;
}

function getUserMonthlyTotalRequests(
  ownerId: string | null,
  month: string,
  scopeId: string,
  currentServiceCount: number,
): number {
  if (!ownerId) return currentServiceCount;
  const perService = monthlyUserServiceCounts.get(`${month}:${ownerId}`);
  if (!perService) return currentServiceCount;
  let total = 0;
  for (const [id, val] of perService.entries()) {
    total += id === scopeId ? Math.max(val, currentServiceCount) : val;
  }
  return perService.has(scopeId) ? total : total + currentServiceCount;
}

export function syncWindowCountersFromDb(input: {
  serviceId: string;
  usedMinute?: number;
  usedHour?: number;
  usedDay?: number;
  usedMonth?: number;
}): void {
  const scopeId = input.serviceId.trim();
  if (!scopeId) return;

  const month = getCurrentMonthKey();
  const day = getCurrentDayKey();
  const hour = getCurrentHourKey();
  const minute = getCurrentMinuteKey();

  if (typeof input.usedMonth === 'number' && Number.isFinite(input.usedMonth)) {
    const cleanMonth = Math.max(0, Math.trunc(input.usedMonth));
    monthlyApiCounterMemory.set(`${month}:${scopeId}`, cleanMonth);
    updateUserMonthlyServiceCount(
      resolveServiceOwnerUserId(scopeId),
      month,
      scopeId,
      cleanMonth,
    );
  }
  if (typeof input.usedDay === 'number' && Number.isFinite(input.usedDay)) {
    dayApiCounterMemory.set(
      `${day}:${scopeId}`,
      Math.max(0, Math.trunc(input.usedDay)),
    );
  }
  if (typeof input.usedHour === 'number' && Number.isFinite(input.usedHour)) {
    hourApiCounterMemory.set(
      `${hour}:${scopeId}`,
      Math.max(0, Math.trunc(input.usedHour)),
    );
  }
  if (typeof input.usedMinute === 'number' && Number.isFinite(input.usedMinute)) {
    minuteApiCounterMemory.set(
      `${minute}:${scopeId}`,
      Math.max(0, Math.trunc(input.usedMinute)),
    );
  }
}

export function readInMemoryServiceTrafficSnapshot(serviceId: string): {
  minuteRequests: number;
  hourlyRequests: number;
  dailyRequests: number;
  monthlyServiceRequests: number;
} {
  const scopeId = serviceId.trim();
  if (!scopeId) {
    return {
      minuteRequests: 0,
      hourlyRequests: 0,
      dailyRequests: 0,
      monthlyServiceRequests: 0,
    };
  }
  const month = getCurrentMonthKey();
  const day = getCurrentDayKey();
  const hour = getCurrentHourKey();
  const minute = getCurrentMinuteKey();

  return {
    minuteRequests: minuteApiCounterMemory.get(`${minute}:${scopeId}`) ?? 0,
    hourlyRequests: hourApiCounterMemory.get(`${hour}:${scopeId}`) ?? 0,
    dailyRequests: dayApiCounterMemory.get(`${day}:${scopeId}`) ?? 0,
    monthlyServiceRequests: monthlyApiCounterMemory.get(`${month}:${scopeId}`) ?? 0,
  };
}

export function checkPreResolutionServiceTraffic(input: {
  keyHash: string;
  httpMethod?: string;
  signatureHeader?: string | null;
  timestampHeader?: string | null;
  rawBody?: string;
  enforceTrafficRules?: boolean;
}):
  | { allowed: true }
  | { allowed: false; status: 403 | 429 | 503; retryAfterSeconds?: number; error: string } {
  const scopeId = keyHashToServiceScope.get(input.keyHash);
  if (!scopeId) return { allowed: true };

  if (input.enforceTrafficRules) {
    const suspended = checkServiceSuspensionInMemory(input.keyHash);
    if (suspended.suspended) {
      return {
        allowed: false,
        status: 503,
        retryAfterSeconds: suspended.retryAfterSeconds,
        error: suspended.error,
      };
    }
  }

  const tier = resolveServicePlanTier(scopeId);
  const tierLimits = getPlanLimitsForTier(tier);
  const rule = serviceTrafficRuleMemory.get(scopeId);

  const sigCheck = verifyQuickSecuritySignature(input);
  if (!sigCheck.allowed) {
    return sigCheck;
  }

  const perMinuteCap = rule
    ? Math.min(rule.perMinuteLimit, tierLimits.maxRequestsPerMinute)
    : tierLimits.maxRequestsPerMinute;
  const perHourCap = rule
    ? Math.min(rule.perHourLimit, tierLimits.maxRequestsPerHour)
    : tierLimits.maxRequestsPerHour;
  const perDayCap = rule
    ? Math.min(rule.dailyLimit, tierLimits.maxRequestsPerDay)
    : tierLimits.maxRequestsPerDay;

  const month = getCurrentMonthKey();
  const day = getCurrentDayKey();
  const hour = getCurrentHourKey();
  const minute = getCurrentMinuteKey();

  const ownerId = resolveServiceOwnerUserId(scopeId);
  const meta = resolveServiceMetadata(scopeId);

  const serviceMonthUsed = monthlyApiCounterMemory.get(`${month}:${scopeId}`) ?? 0;
  const userMonthUsed = getUserMonthlyTotalRequests(
    ownerId,
    month,
    scopeId,
    serviceMonthUsed,
  );
  if (Math.max(serviceMonthUsed, userMonthUsed) >= tierLimits.maxApiRequestsMonthly) {
    if (input.enforceTrafficRules && ownerId) {
      pushServerNotification({
        userId: ownerId,
        category: 'traffic_limit_month',
        dedupeKey: `limit_month:${scopeId}:${month}`,
        dedupeCooldownMs: 12 * 60 * 60 * 1000,
        meta: {
          serviceId: scopeId,
          serviceName: meta.serviceName,
          serviceSlug: meta.serviceSlug,
          limitValue: tierLimits.maxApiRequestsMonthly,
        },
      });
    }
    return {
      allowed: false,
      status: 429,
      error: `Límite mensual alcanzado: tu plan incluye hasta ${tierLimits.maxApiRequestsMonthly.toLocaleString('es-ES')} peticiones API por mes.`,
    };
  }
  if ((dayApiCounterMemory.get(`${day}:${scopeId}`) ?? 0) >= perDayCap) {
    if (input.enforceTrafficRules && ownerId) {
      pushServerNotification({
        userId: ownerId,
        category: 'traffic_limit_day',
        dedupeKey: `limit_day:${scopeId}:${day}`,
        dedupeCooldownMs: 6 * 60 * 60 * 1000,
        meta: {
          serviceId: scopeId,
          serviceName: meta.serviceName,
          serviceSlug: meta.serviceSlug,
          limitValue: perDayCap,
        },
      });
    }
    return {
      allowed: false,
      status: 429,
      error: `Límite diario alcanzado (${perDayCap} peticiones/día).`,
    };
  }
  if ((hourApiCounterMemory.get(`${hour}:${scopeId}`) ?? 0) >= perHourCap) {
    if (input.enforceTrafficRules && ownerId) {
      pushServerNotification({
        userId: ownerId,
        category: 'traffic_limit_hour',
        dedupeKey: `limit_hour:${scopeId}:${hour}`,
        dedupeCooldownMs: 55 * 60 * 1000,
        meta: {
          serviceId: scopeId,
          serviceName: meta.serviceName,
          serviceSlug: meta.serviceSlug,
          limitValue: perHourCap,
        },
      });
    }
    return {
      allowed: false,
      status: 429,
      error: `Límite por hora alcanzado (${perHourCap} peticiones/h).`,
    };
  }
  if ((minuteApiCounterMemory.get(`${minute}:${scopeId}`) ?? 0) >= perMinuteCap) {
    return {
      allowed: false,
      status: 429,
      error: `Límite por minuto alcanzado (${perMinuteCap} peticiones/min).`,
    };
  }

  return { allowed: true };
}

export function checkAndConsumeServiceTraffic(input: {
  scopeId: string;
  keyHash: string;
  dbMonthlyRequestsHint?: number;
  httpMethod?: string;
  signatureHeader?: string | null;
  timestampHeader?: string | null;
  rawBody?: string;
  enforceTrafficRules?: boolean;
}):
  | { allowed: true; used: number; limit: number }
  | {
      allowed: false;
      status: 403 | 429 | 503;
      retryAfterSeconds?: number;
      error: string;
      used: number;
      limit: number;
    } {
  const { scopeId, keyHash } = input;
  if (keyHashToServiceScope.size >= 10000) {
    const oldestKey = keyHashToServiceScope.keys().next().value;
    if (oldestKey) keyHashToServiceScope.delete(oldestKey);
  }
  keyHashToServiceScope.set(keyHash, scopeId);

  const tier = resolveServicePlanTier(scopeId);
  const tierLimits = getPlanLimitsForTier(tier);
  const rule = serviceTrafficRuleMemory.get(scopeId);

  if (input.enforceTrafficRules) {
    const suspended = checkServiceSuspensionInMemory(keyHash);
    if (suspended.suspended) {
      return {
        allowed: false,
        status: 503,
        retryAfterSeconds: suspended.retryAfterSeconds,
        error: suspended.error,
        used: 0,
        limit: tierLimits.maxApiRequestsMonthly,
      };
    }
  }

  const sigCheck = verifyQuickSecuritySignature({
    keyHash,
    httpMethod: input.httpMethod,
    signatureHeader: input.signatureHeader,
    timestampHeader: input.timestampHeader,
    rawBody: input.rawBody,
    enforceTrafficRules: input.enforceTrafficRules,
  });
  if (!sigCheck.allowed) {
    return {
      allowed: false,
      status: sigCheck.status,
      error: sigCheck.error,
      used: 0,
      limit: tierLimits.maxApiRequestsMonthly,
    };
  }

  const perMinuteCap = rule
    ? Math.min(rule.perMinuteLimit, tierLimits.maxRequestsPerMinute)
    : tierLimits.maxRequestsPerMinute;
  const perHourCap = rule
    ? Math.min(rule.perHourLimit, tierLimits.maxRequestsPerHour)
    : tierLimits.maxRequestsPerHour;
  const perDayCap = rule
    ? Math.min(rule.dailyLimit, tierLimits.maxRequestsPerDay)
    : tierLimits.maxRequestsPerDay;

  const month = getCurrentMonthKey();
  const day = getCurrentDayKey();
  const hour = getCurrentHourKey();
  const minute = getCurrentMinuteKey();

  const monthKey = `${month}:${scopeId}`;
  const dayKey = `${day}:${scopeId}`;
  const hourKey = `${hour}:${scopeId}`;
  const minuteKey = `${minute}:${scopeId}`;

  const ownerId = resolveServiceOwnerUserId(scopeId);
  const meta = resolveServiceMetadata(scopeId);

  const currentMonth = Math.max(
    monthlyApiCounterMemory.get(monthKey) ?? 0,
    Math.max(0, Math.trunc(input.dbMonthlyRequestsHint ?? 0)),
  );
  const effectiveUserMonth = getUserMonthlyTotalRequests(
    ownerId,
    month,
    scopeId,
    currentMonth,
  );
  if (Math.max(currentMonth, effectiveUserMonth) >= tierLimits.maxApiRequestsMonthly) {
    monthlyApiCounterMemory.set(monthKey, currentMonth);
    updateUserMonthlyServiceCount(ownerId, month, scopeId, currentMonth);
    if (input.enforceTrafficRules && ownerId) {
      pushServerNotification({
        userId: ownerId,
        category: 'traffic_limit_month',
        dedupeKey: `limit_month:${scopeId}:${month}`,
        dedupeCooldownMs: 12 * 60 * 60 * 1000,
        meta: {
          serviceId: scopeId,
          serviceName: meta.serviceName,
          serviceSlug: meta.serviceSlug,
          limitValue: tierLimits.maxApiRequestsMonthly,
        },
      });
    }
    return {
      allowed: false,
      status: 429,
      error: `Límite mensual alcanzado: tu plan incluye hasta ${tierLimits.maxApiRequestsMonthly.toLocaleString('es-ES')} peticiones API por mes.`,
      used: Math.max(currentMonth, effectiveUserMonth),
      limit: tierLimits.maxApiRequestsMonthly,
    };
  }

  const currentDay = dayApiCounterMemory.get(dayKey) ?? 0;
  if (currentDay >= perDayCap) {
    if (input.enforceTrafficRules && ownerId) {
      pushServerNotification({
        userId: ownerId,
        category: 'traffic_limit_day',
        dedupeKey: `limit_day:${scopeId}:${day}`,
        dedupeCooldownMs: 6 * 60 * 60 * 1000,
        meta: {
          serviceId: scopeId,
          serviceName: meta.serviceName,
          serviceSlug: meta.serviceSlug,
          limitValue: perDayCap,
        },
      });
    }
    return {
      allowed: false,
      status: 429,
      error: `Límite diario alcanzado (${perDayCap} peticiones/día).`,
      used: Math.max(currentMonth, effectiveUserMonth),
      limit: tierLimits.maxApiRequestsMonthly,
    };
  }

  const currentHour = hourApiCounterMemory.get(hourKey) ?? 0;
  if (currentHour >= perHourCap) {
    if (input.enforceTrafficRules && ownerId) {
      pushServerNotification({
        userId: ownerId,
        category: 'traffic_limit_hour',
        dedupeKey: `limit_hour:${scopeId}:${hour}`,
        dedupeCooldownMs: 55 * 60 * 1000,
        meta: {
          serviceId: scopeId,
          serviceName: meta.serviceName,
          serviceSlug: meta.serviceSlug,
          limitValue: perHourCap,
        },
      });
    }
    return {
      allowed: false,
      status: 429,
      error: `Límite por hora alcanzado (${perHourCap} peticiones/h).`,
      used: Math.max(currentMonth, effectiveUserMonth),
      limit: tierLimits.maxApiRequestsMonthly,
    };
  }

  const currentMinute = minuteApiCounterMemory.get(minuteKey) ?? 0;
  if (currentMinute >= perMinuteCap) {
    return {
      allowed: false,
      status: 429,
      error: `Límite por minuto alcanzado (${perMinuteCap} peticiones/min).`,
      used: Math.max(currentMonth, effectiveUserMonth),
      limit: tierLimits.maxApiRequestsMonthly,
    };
  }

  const nextMonth = currentMonth + 1;
  monthlyApiCounterMemory.set(monthKey, nextMonth);
  const nextUserMonth = updateUserMonthlyServiceCount(
    ownerId,
    month,
    scopeId,
    nextMonth,
  );
  dayApiCounterMemory.set(dayKey, currentDay + 1);
  hourApiCounterMemory.set(hourKey, currentHour + 1);
  minuteApiCounterMemory.set(minuteKey, currentMinute + 1);

  pruneWindowCounterMap(monthlyApiCounterMemory, month);
  pruneWindowCounterMap(dayApiCounterMemory, day);
  pruneWindowCounterMap(hourApiCounterMemory, hour);
  pruneWindowCounterMap(minuteApiCounterMemory, minute);

  return {
    allowed: true,
    used: Math.max(nextMonth, nextUserMonth),
    limit: tierLimits.maxApiRequestsMonthly,
  };
}

export function recordAndCheckMonthlyApiQuota(
  scopeId: string,
  keyHash: string,
  dbRequestsHint = 0,
): { allowed: boolean; used: number; limit: number } {
  const res = checkAndConsumeServiceTraffic({
    scopeId,
    keyHash,
    dbMonthlyRequestsHint: dbRequestsHint,
  });
  return {
    allowed: res.allowed,
    used: res.used,
    limit: res.limit,
  };
}

export function getMonthlyApiRequestsForServiceScope(scopeId: string): number {
  const month = getCurrentMonthKey();
  return monthlyApiCounterMemory.get(`${month}:${scopeId}`) ?? 0;
}

function pruneGuestImageBankMemory(now: number) {
  if (guestImageBankMemory.size <= 4000) return;
  for (const [k, rec] of guestImageBankMemory.entries()) {
    if (rec.blockedUntil <= now && now - rec.windowStart >= GUEST_IP_BLOCK_MS) {
      guestImageBankMemory.delete(k);
    }
  }
}

export function inspectGuestImageBankStatus(
  headers: IncomingHttpHeaders,
  remoteAddress: string | undefined,
  authenticatedUser: AuthenticatedRequestUser | null,
): {
  ipBlocked: boolean;
  attemptsUsed: number;
  clearCookieHeader?: string;
} {
  const ip = getClientIp(headers, remoteAddress);
  const cookieAttrs = getCookieSecurityAttrs(headers);
  if (authenticatedUser) {
    guestImageBankMemory.delete(ip);
    return {
      ipBlocked: false,
      attemptsUsed: 0,
      clearCookieHeader: `${GUEST_IMAGE_BANK_COOKIE_NAME}=; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=0`,
    };
  }

  const now = Date.now();
  const cookies = parseCookies(
    typeof headers.cookie === 'string' ? headers.cookie : undefined,
  );
  const cookieRec = verifySignedCookiePayload<{ c?: number; b?: number; w?: number }>(
    cookies[GUEST_IMAGE_BANK_COOKIE_NAME],
  );
  const merged = normalizeGuestRecord(guestImageBankMemory.get(ip), cookieRec, now);

  return {
    ipBlocked: merged.blockedUntil > now,
    attemptsUsed: merged.count,
  };
}

export function checkAndBlockExhaustedGuestImageBank(
  headers: IncomingHttpHeaders,
  remoteAddress: string | undefined,
  authenticatedUser: AuthenticatedRequestUser | null,
): {
  allowed: boolean;
  ipBlocked: boolean;
  setCookieHeader?: string;
} {
  const ip = getClientIp(headers, remoteAddress);
  const cookieAttrs = getCookieSecurityAttrs(headers);

  if (authenticatedUser) {
    guestImageBankMemory.delete(ip);
    return {
      allowed: true,
      ipBlocked: false,
      setCookieHeader: `${GUEST_IMAGE_BANK_COOKIE_NAME}=; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=0`,
    };
  }

  const now = Date.now();
  pruneGuestImageBankMemory(now);

  const cookies = parseCookies(
    typeof headers.cookie === 'string' ? headers.cookie : undefined,
  );
  const cookieRec = verifySignedCookiePayload<{ c?: number; b?: number; w?: number }>(
    cookies[GUEST_IMAGE_BANK_COOKIE_NAME],
  );
  const current = normalizeGuestRecord(guestImageBankMemory.get(ip), cookieRec, now);

  if (current.blockedUntil > now || current.count >= GUEST_IMAGE_BANK_MAX_ATTEMPTS) {
    const blockedRecord: GuestExtractRecord = {
      count: Math.max(current.count, GUEST_IMAGE_BANK_MAX_ATTEMPTS),
      blockedUntil: Math.max(current.blockedUntil, now + GUEST_IP_BLOCK_MS),
      windowStart: current.windowStart,
    };
    guestImageBankMemory.set(ip, blockedRecord);

    const signed = signCookiePayload({
      c: blockedRecord.count,
      b: blockedRecord.blockedUntil,
      w: blockedRecord.windowStart,
    });
    const setCookieHeader = `${GUEST_IMAGE_BANK_COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=86400`;

    return {
      allowed: false,
      ipBlocked: true,
      setCookieHeader,
    };
  }

  return {
    allowed: true,
    ipBlocked: false,
  };
}

export function consumeGuestImageBankAttempt(
  headers: IncomingHttpHeaders,
  remoteAddress: string | undefined,
  authenticatedUser: AuthenticatedRequestUser | null,
): {
  attemptsUsed: number;
  setCookieHeader?: string;
} {
  if (authenticatedUser) {
    return { attemptsUsed: 0 };
  }

  const ip = getClientIp(headers, remoteAddress);
  const cookieAttrs = getCookieSecurityAttrs(headers);
  const now = Date.now();
  pruneGuestImageBankMemory(now);

  const cookies = parseCookies(
    typeof headers.cookie === 'string' ? headers.cookie : undefined,
  );
  const cookieRec = verifySignedCookiePayload<{ c?: number; b?: number; w?: number }>(
    cookies[GUEST_IMAGE_BANK_COOKIE_NAME],
  );
  const current = normalizeGuestRecord(guestImageBankMemory.get(ip), cookieRec, now);

  const nextRecord: GuestExtractRecord = {
    count: current.count + 1,
    blockedUntil: 0,
    windowStart: current.windowStart,
  };
  guestImageBankMemory.set(ip, nextRecord);

  const signed = signCookiePayload({
    c: nextRecord.count,
    b: nextRecord.blockedUntil,
    w: nextRecord.windowStart,
  });
  const setCookieHeader = `${GUEST_IMAGE_BANK_COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=86400`;

  return {
    attemptsUsed: nextRecord.count,
    setCookieHeader,
  };
}

export function prunePlanLimitsMemoryCaches(): void {
  const now = Date.now();

  for (const [k, v] of verifiedTokenCache.entries()) {
    if (v.expiresAt <= now) verifiedTokenCache.delete(k);
  }
  for (const [k, v] of keyHashRuleHydrationMemory.entries()) {
    if (v.expiresAt <= now) keyHashRuleHydrationMemory.delete(k);
  }
  for (const [k, rec] of guestExtractMemory.entries()) {
    if (rec.blockedUntil <= now && now - rec.windowStart >= GUEST_IP_BLOCK_MS) {
      guestExtractMemory.delete(k);
    }
  }
  for (const [k, rec] of guestImageBankMemory.entries()) {
    if (rec.blockedUntil <= now && now - rec.windowStart >= GUEST_IP_BLOCK_MS) {
      guestImageBankMemory.delete(k);
    }
  }
  for (const [k, until] of serviceAntiBurstCooldownUntil.entries()) {
    if (until <= now) serviceAntiBurstCooldownUntil.delete(k);
  }
  for (const [k, until] of unauthorizedIpBlockedUntil.entries()) {
    if (until <= now) unauthorizedIpBlockedUntil.delete(k);
  }

  const pruneTimestampArrays = (map: Map<string, number[]>, windowMs: number) => {
    const cutoff = now - windowMs;
    for (const [k, list] of map.entries()) {
      const fresh = list.filter((ts) => ts >= cutoff);
      if (fresh.length === 0) {
        map.delete(k);
      } else if (fresh.length !== list.length) {
        map.set(k, fresh);
      }
    }
  };
  pruneTimestampArrays(serviceBurstTimestamps, 10_000);
  pruneTimestampArrays(serviceIdenticalQueryTimestamps, 10_000);
  pruneTimestampArrays(service429StrikeTimestamps, SERVICE_429_STRIKE_WINDOW_MS);
  pruneTimestampArrays(unauthorizedIpStrikeTimestamps, UNAUTHORIZED_STRIKE_WINDOW_MS);

  const prunePrefixCounters = (map: Map<string, number>, activePrefix: string) => {
    const prefix = `${activePrefix}:`;
    for (const k of map.keys()) {
      if (!k.startsWith(prefix)) {
        map.delete(k);
      }
    }
  };
  prunePrefixCounters(minuteApiCounterMemory, getCurrentMinuteKey());
  prunePrefixCounters(hourApiCounterMemory, getCurrentHourKey());
  prunePrefixCounters(dayApiCounterMemory, getCurrentDayKey());
  prunePrefixCounters(monthlyApiCounterMemory, getCurrentMonthKey());
}

