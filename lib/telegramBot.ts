import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { IncomingHttpHeaders } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import type { SupportedLocale } from './localeDetection.ts';
import { normalizeExactOrigin } from './originSecurity.ts';
import {
  getPlanDisplayName,
  hashNormalizedEmail,
  isAdminTestEmail,
  type PlanTier,
  resolveUserPlanTier,
} from './planLimits.ts';
import {
  formatDailyChatLimitReachedMessage,
  getSearchLinkIaDailyLimitForTier,
  isRawCoreKey,
  releaseDailyChatAttemptPersistent,
  reserveDailyChatAttemptPersistent,
  runSearchLinkChatTurn,
  type SearchLinkChatTurn,
} from './searchLinkChat.ts';
import {
  getSupabaseAdminClient,
  getSupabaseServerConfig,
  type SearchLinkCoreProduct,
} from './supabaseServer.ts';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface TelegramFallbackProductInput {
  id?: string;
  nombre: string;
  categoria: string;
  subcategoria?: string;
  descripcion: string;
  imagen_url?: string;
  url?: string;
}

export interface TelegramCatalogSession {
  token: string;
  userId: string;
  userEmail: string;
  planTier: PlanTier;
  isAdminAccount: boolean;
  serviceId?: string;
  serviceSlug?: string;
  apiKey?: string;
  serviceName: string;
  organizationName: string;
  locale: SupportedLocale;
  preferredReplyLanguage?: string | null;
  fallbackProducts: TelegramFallbackProductInput[];
  createdAt: number;
  expiresAt: number;
}

interface TelegramChatBinding extends TelegramCatalogSession {
  chatId: string;
  history: SearchLinkChatTurn[];
  boundAt: number;
  lastMessageAt: number;
}

export interface TelegramWebhookUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    text?: string;
    caption?: string;
    chat?: {
      id?: number | string;
      type?: string;
    };
    from?: {
      id?: number | string;
      first_name?: string;
      language_code?: string;
    };
  };
}

interface PersistedTelegramState {
  sessions: Array<[string, TelegramCatalogSession]>;
  bindings: Array<[string, TelegramChatBinding]>;
  webhookUrls: Record<string, string>;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_STORED_SESSIONS = 4000;
const MAX_STORED_BINDINGS = 4000;
const BOT_INFO_CACHE_TTL_MS = 10 * 60 * 1000;
const STATE_FILE_PATH = path.join(os.tmpdir(), 'searchlink-telegram-state.json');

const telegramSessions = new Map<string, TelegramCatalogSession>();
const telegramChatBindings = new Map<string, TelegramChatBinding>();
const registeredWebhookByTokenHash = new Map<string, string>();
const processedUpdateIds = new Map<number, number>();
const UPDATE_DEDUP_TTL_MS = 5 * 60 * 1000;
const OWNER_PLAN_CACHE_TTL_MS = 30_000;
const telegramOwnerPlanCache = new Map<
  string,
  {
    planTier: PlanTier;
    isAdminAccount: boolean;
    userEmail: string;
    expiresAt: number;
  }
>();
const chatFloodBuckets = new Map<string, { count: number; resetAt: number }>();
const CHAT_FLOOD_WINDOW_MS = 60 * 1000;
const CHAT_FLOOD_MAX_PER_MIN = 15;
let stateLoadedFromDisk = false;
let pendingPersistTimer: ReturnType<typeof setTimeout> | null = null;

async function resolveLiveTelegramOwnerPlan(
  userId: string,
  fallback: { planTier: PlanTier; isAdminAccount: boolean; userEmail?: string },
): Promise<{
  planTier: PlanTier;
  isAdminAccount: boolean;
  userEmail: string;
}> {
  const cleanUserId = (userId || '').trim();
  const safeFallbackEmail = (fallback.userEmail || '').trim();
  if (!cleanUserId) {
    return {
      planTier: fallback.planTier,
      isAdminAccount: fallback.isAdminAccount,
      userEmail: safeFallbackEmail,
    };
  }

  const now = Date.now();
  const cached = telegramOwnerPlanCache.get(cleanUserId);
  if (cached && cached.expiresAt > now) {
    return {
      planTier: cached.planTier,
      isAdminAccount: cached.isAdminAccount,
      userEmail: cached.userEmail || safeFallbackEmail,
    };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      planTier: fallback.planTier,
      isAdminAccount: fallback.isAdminAccount,
      userEmail: safeFallbackEmail,
    };
  }

  try {
    const { data, error } = await admin.auth.admin.getUserById(cleanUserId);
    if (error || !data?.user) {
      return {
        planTier: fallback.planTier,
        isAdminAccount: fallback.isAdminAccount,
        userEmail: safeFallbackEmail,
      };
    }

    const liveEmail = (data.user.email || safeFallbackEmail).trim();
    const livePlanTier = resolveUserPlanTier(
      liveEmail,
      (data.user.app_metadata ?? undefined) as Record<string, unknown> | undefined,
    );
    const liveIsAdmin = isAdminTestEmail(liveEmail);

    if (telegramOwnerPlanCache.size >= MAX_STORED_SESSIONS) {
      const oldestKey = telegramOwnerPlanCache.keys().next().value;
      if (oldestKey) telegramOwnerPlanCache.delete(oldestKey);
    }
    telegramOwnerPlanCache.set(cleanUserId, {
      planTier: livePlanTier,
      isAdminAccount: liveIsAdmin,
      userEmail: liveEmail,
      expiresAt: now + OWNER_PLAN_CACHE_TTL_MS,
    });

    return {
      planTier: livePlanTier,
      isAdminAccount: liveIsAdmin,
      userEmail: liveEmail,
    };
  } catch {
    return {
      planTier: fallback.planTier,
      isAdminAccount: fallback.isAdminAccount,
      userEmail: safeFallbackEmail,
    };
  }
}

export async function syncTelegramUserPlanState(
  userId: string,
  planTier: PlanTier,
  userEmail = '',
): Promise<void> {
  const cleanUserId = (userId || '').trim();
  if (!cleanUserId) return;

  ensureStateLoaded();
  const cleanEmail = userEmail.trim();
  const isAdmin = cleanEmail ? isAdminTestEmail(cleanEmail) : undefined;

  telegramOwnerPlanCache.set(cleanUserId, {
    planTier,
    isAdminAccount: isAdmin ?? false,
    userEmail: cleanEmail,
    expiresAt: Date.now() + OWNER_PLAN_CACHE_TTL_MS,
  });

  let updatedMemory = false;
  for (const session of telegramSessions.values()) {
    if (session.userId !== cleanUserId) continue;
    session.planTier = planTier;
    if (cleanEmail) session.userEmail = cleanEmail;
    if (typeof isAdmin === 'boolean') session.isAdminAccount = isAdmin;
    updatedMemory = true;
  }
  for (const binding of telegramChatBindings.values()) {
    if (binding.userId !== cleanUserId) continue;
    binding.planTier = planTier;
    if (cleanEmail) binding.userEmail = cleanEmail;
    if (typeof isAdmin === 'boolean') binding.isAdminAccount = isAdmin;
    updatedMemory = true;
  }
  if (updatedMemory) {
    schedulePersistState();
  }

  const admin = getSupabaseAdminClient();
  if (!admin) return;
  try {
    const dbPatch: Record<string, unknown> = { plan_tier: planTier };
    if (typeof isAdmin === 'boolean') {
      dbPatch.is_admin_account = isAdmin;
    }
    await Promise.all([
      admin.from('telegram_bot_codigos').update(dbPatch).eq('user_id', cleanUserId),
      admin.from('telegram_bot_chats').update(dbPatch).eq('user_id', cleanUserId),
    ]);
  } catch {
    // Non-fatal
  }
}

function consumeTelegramChatFloodSlot(chatId: string): boolean {
  const now = Date.now();
  if (chatFloodBuckets.size > 5000) {
    for (const [k, entry] of chatFloodBuckets.entries()) {
      if (entry.resetAt <= now) {
        chatFloodBuckets.delete(k);
      }
    }
  }
  const existing = chatFloodBuckets.get(chatId);
  if (!existing || existing.resetAt <= now) {
    chatFloodBuckets.set(chatId, {
      count: 1,
      resetAt: now + CHAT_FLOOD_WINDOW_MS,
    });
    return true;
  }
  if (existing.count >= CHAT_FLOOD_MAX_PER_MIN) {
    return false;
  }
  existing.count += 1;
  return true;
}

let cachedBotInfo: {
  tokenHash: string;
  username: string;
  firstName: string;
  expiresAt: number;
} | null = null;

function cleanEnvValue(value: string | undefined, varName?: string): string {
  let cleaned = (value || '').trim().replace(/^["']|["']$/g, '').trim();
  if (varName && cleaned) {
    cleaned = cleaned.replace(new RegExp(`^${varName}\\s*=\\s*`, 'i'), '').trim();
  }
  return cleaned;
}

function sanitizeLine(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizeLocale(raw: unknown): SupportedLocale {
  if (raw === 'en' || raw === 'pt' || raw === 'es') {
    return raw;
  }
  if (typeof raw === 'string') {
    const lower = raw.trim().toLowerCase();
    if (lower.startsWith('en')) return 'en';
    if (lower.startsWith('pt')) return 'pt';
    if (lower.startsWith('es')) return 'es';
  }
  return 'es';
}

function isPlaceholderToken(val: string): boolean {
  if (!val) return true;
  return /^(TU_|YOUR_|CHANGE_ME|REPLACE_|EXAMPLE_)/i.test(val.trim());
}

export function getTelegramBotToken(): string {
  const candidates: Array<[string | undefined, string]> = [
    [process.env.TELEGRAM_BOT_TOKEN, 'TELEGRAM_BOT_TOKEN'],
    [process.env.TELEGRAM_TOKEN, 'TELEGRAM_TOKEN'],
    [process.env.TELEGRAM_BOT_API_TOKEN, 'TELEGRAM_BOT_API_TOKEN'],
  ];
  for (const [raw, varName] of candidates) {
    const cleaned = cleanEnvValue(raw, varName);
    if (cleaned && !isPlaceholderToken(cleaned) && cleaned.includes(':')) {
      return cleaned;
    }
  }
  return '';
}

export function isTelegramBotConfigured(): boolean {
  return Boolean(getTelegramBotToken());
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex').slice(0, 24);
}

function getConfiguredWebhookSecret(botToken: string): string {
  const explicit = cleanEnvValue(
    process.env.TELEGRAM_WEBHOOK_SECRET,
    'TELEGRAM_WEBHOOK_SECRET',
  );
  if (
    explicit &&
    !isPlaceholderToken(explicit) &&
    /^[A-Za-z0-9_-]{8,256}$/.test(explicit)
  ) {
    return explicit;
  }

  const extraSalt =
    cleanEnvValue(process.env.QUOTA_SIGNING_SECRET, 'QUOTA_SIGNING_SECRET') ||
    cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY, 'SUPABASE_SERVICE_ROLE_KEY') ||
    'searchlink:telegram-webhook:v1';

  return crypto
    .createHmac('sha256', botToken)
    .update(extraSalt, 'utf8')
    .digest('hex')
    .slice(0, 48);
}

function ensureStateLoaded(): void {
  if (stateLoadedFromDisk) return;
  stateLoadedFromDisk = true;
  try {
    if (!fs.existsSync(STATE_FILE_PATH)) return;
    const raw = fs.readFileSync(STATE_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedTelegramState>;
    const now = Date.now();
    if (Array.isArray(parsed.sessions)) {
      for (const entry of parsed.sessions) {
        if (!Array.isArray(entry) || entry.length !== 2) continue;
        const [token, session] = entry;
        if (
          typeof token === 'string' &&
          session &&
          typeof session === 'object' &&
          typeof session.expiresAt === 'number' &&
          session.expiresAt > now
        ) {
          telegramSessions.set(token, session);
        }
      }
    }
    if (Array.isArray(parsed.bindings)) {
      for (const entry of parsed.bindings) {
        if (!Array.isArray(entry) || entry.length !== 2) continue;
        const [chatId, binding] = entry;
        if (typeof chatId === 'string' && binding && typeof binding === 'object') {
          telegramChatBindings.set(chatId, binding);
        }
      }
    }
    if (parsed.webhookUrls && typeof parsed.webhookUrls === 'object') {
      for (const [k, v] of Object.entries(parsed.webhookUrls)) {
        if (typeof v === 'string' && v) {
          registeredWebhookByTokenHash.set(k, v);
        }
      }
    }
  } catch {
    // Non-fatal: operate cleanly in memory if tmp state cannot be read
  }
}

function schedulePersistState(): void {
  if (pendingPersistTimer) return;
  pendingPersistTimer = setTimeout(() => {
    pendingPersistTimer = null;
    try {
      const payload: PersistedTelegramState = {
        sessions: Array.from(telegramSessions.entries()).slice(-MAX_STORED_SESSIONS),
        bindings: Array.from(telegramChatBindings.entries()).slice(-MAX_STORED_BINDINGS),
        webhookUrls: Object.fromEntries(registeredWebhookByTokenHash.entries()),
      };
      fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(payload), 'utf8');
    } catch {
      // Non-fatal on read-only filesystems
    }
  }, 400);
  if (typeof pendingPersistTimer.unref === 'function') {
    pendingPersistTimer.unref();
  }
}

export function pruneTelegramState(): void {
  ensureStateLoaded();
  const now = Date.now();
  for (const [token, session] of telegramSessions.entries()) {
    if (session.expiresAt <= now) {
      telegramSessions.delete(token);
    }
  }
  while (telegramSessions.size > MAX_STORED_SESSIONS) {
    const oldest = telegramSessions.keys().next().value;
    if (!oldest) break;
    telegramSessions.delete(oldest);
  }
  while (telegramChatBindings.size > MAX_STORED_BINDINGS) {
    const oldest = telegramChatBindings.keys().next().value;
    if (!oldest) break;
    telegramChatBindings.delete(oldest);
  }
  for (const [updateId, ts] of processedUpdateIds.entries()) {
    if (now - ts > UPDATE_DEDUP_TTL_MS) {
      processedUpdateIds.delete(updateId);
    }
  }
}

function resolvePublicHttpsOrigin(preferredOrigin?: string): string | null {
  const candidates = [
    preferredOrigin,
    cleanEnvValue(process.env.RENDER_EXTERNAL_URL, 'RENDER_EXTERNAL_URL'),
    cleanEnvValue(process.env.APP_URL, 'APP_URL'),
  ];
  for (const raw of candidates) {
    const normalized = normalizeExactOrigin(raw);
    if (!normalized) continue;
    try {
      const parsed = new URL(normalized);
      const host = parsed.hostname.toLowerCase();
      if (
        parsed.protocol === 'https:' &&
        host !== 'localhost' &&
        host !== '127.0.0.1' &&
        !host.endsWith('.local')
      ) {
        return normalized;
      }
    } catch {
      continue;
    }
  }
  return null;
}

async function callTelegramApi<T = unknown>(
  botToken: string,
  method: string,
  body?: Record<string, unknown>,
  timeoutMs = 10_000,
): Promise<{ ok: true; result: T } | { ok: false; description: string; status: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: body ? 'POST' : 'GET',
      signal: controller.signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const parsed = (await res.json().catch(() => null)) as
      | { ok?: boolean; result?: T; description?: string; error_code?: number }
      | null;
    if (!res.ok || !parsed || parsed.ok !== true) {
      return {
        ok: false,
        status: parsed?.error_code || res.status || 502,
        description: parsed?.description || 'Telegram API error',
      };
    }
    return { ok: true, result: parsed.result as T };
  } catch {
    return {
      ok: false,
      status: 502,
      description: 'Telegram API network failure',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function getTelegramBotProfile(botToken: string): Promise<
  | { ok: true; username: string; firstName: string }
  | { ok: false; error: string }
> {
  const tokenHash = hashToken(botToken);
  const now = Date.now();
  if (
    cachedBotInfo &&
    cachedBotInfo.tokenHash === tokenHash &&
    cachedBotInfo.expiresAt > now
  ) {
    return {
      ok: true,
      username: cachedBotInfo.username,
      firstName: cachedBotInfo.firstName,
    };
  }

  const configuredUsername = cleanEnvValue(
    process.env.TELEGRAM_BOT_USERNAME,
    'TELEGRAM_BOT_USERNAME',
  ).replace(/^@+/, '');

  const meRes = await callTelegramApi<{
    id?: number;
    username?: string;
    first_name?: string;
  }>(botToken, 'getMe');

  if (!meRes.ok) {
    if (configuredUsername) {
      return { ok: true, username: configuredUsername, firstName: 'Search Link' };
    }
    return {
      ok: false,
      error: 'No se pudo verificar el bot de Telegram en este momento.',
    };
  }

  const username = (meRes.result?.username || configuredUsername || '').trim();
  if (!username) {
    return {
      ok: false,
      error: 'El bot de Telegram no tiene un username público configurado.',
    };
  }

  const firstName = sanitizeLine(meRes.result?.first_name, 64) || 'Search Link';
  cachedBotInfo = {
    tokenHash,
    username,
    firstName,
    expiresAt: now + BOT_INFO_CACHE_TTL_MS,
  };

  return { ok: true, username, firstName };
}

export async function ensureTelegramWebhookRegistered(
  preferredOrigin?: string,
): Promise<{ ok: boolean; webhookUrl?: string }> {
  const botToken = getTelegramBotToken();
  if (!botToken) return { ok: false };

  const publicOrigin = resolvePublicHttpsOrigin(preferredOrigin);
  if (!publicOrigin) return { ok: false };

  const webhookUrl = `${publicOrigin}/api/telegram/webhook`;
  const tokenHash = hashToken(botToken);
  const secretToken = getConfiguredWebhookSecret(botToken);
  const cacheSig = `${webhookUrl}|${secretToken.slice(0, 8)}`;

  if (registeredWebhookByTokenHash.get(tokenHash) === cacheSig) {
    return { ok: true, webhookUrl };
  }

  const setRes = await callTelegramApi(botToken, 'setWebhook', {
    url: webhookUrl,
    secret_token: secretToken,
    allowed_updates: ['message'],
    drop_pending_updates: false,
  });

  if (!setRes.ok) {
    return { ok: false };
  }

  registeredWebhookByTokenHash.set(tokenHash, cacheSig);
  schedulePersistState();
  return { ok: true, webhookUrl };
}

export function verifyTelegramWebhookSecret(headers: IncomingHttpHeaders): boolean {
  const botToken = getTelegramBotToken();
  if (!botToken) return false;
  const rawHeader = headers['x-telegram-bot-api-secret-token'];
  const headerVal = Array.isArray(rawHeader)
    ? (rawHeader[0] || '').trim()
    : typeof rawHeader === 'string'
      ? rawHeader.trim()
      : '';
  if (!headerVal) return false;
  const expected = getConfiguredWebhookSecret(botToken);
  const a = Buffer.from(headerVal, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function sanitizeFallbackProducts(
  rawProducts: unknown,
): TelegramFallbackProductInput[] {
  if (!Array.isArray(rawProducts)) return [];
  const out: TelegramFallbackProductInput[] = [];
  for (const item of rawProducts.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const nombre = sanitizeLine(row.nombre, 100);
    if (!nombre) continue;
    const categoria = sanitizeLine(row.categoria, 50) || 'General';
    const subcategoria = sanitizeLine(row.subcategoria, 60) || categoria;
    const descripcion = sanitizeLine(row.descripcion, 240);
    const rawImg = typeof row.imagen_url === 'string' ? row.imagen_url.trim() : '';
    const rawUrl = typeof row.url === 'string' ? row.url.trim() : '';
    const safeUrl = (rawImg || rawUrl).slice(0, 1024);
    out.push({
      id: sanitizeLine(row.id, 64) || undefined,
      nombre,
      categoria,
      subcategoria,
      descripcion,
      imagen_url: safeUrl || undefined,
      url: safeUrl || undefined,
    });
  }
  return out;
}

async function fetchUserServiceFallbackFromSupabase(options: {
  accessToken: string;
  userId: string;
  serviceId?: string;
  serviceSlug?: string;
}): Promise<{
  serviceName?: string;
  organizationName?: string;
  serviceSlug?: string;
  products: TelegramFallbackProductInput[];
}> {
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key || (!options.serviceId && !options.serviceSlug)) {
    return { products: [] };
  }

  try {
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${options.accessToken}`,
        },
      },
    });

    let srvQuery = client
      .from('servicios')
      .select('id, nombre, public_slug')
      .eq('user_id', options.userId);
    if (options.serviceId) {
      srvQuery = srvQuery.eq('id', options.serviceId);
    } else if (options.serviceSlug) {
      srvQuery = srvQuery.eq('public_slug', options.serviceSlug);
    }

    const { data: srvRow } = await srvQuery.maybeSingle();
    if (!srvRow || typeof srvRow.id !== 'string') {
      return { products: [] };
    }

    const [{ data: prodRows }, { data: orgRow }] = await Promise.all([
      client
        .from('servicio_productos')
        .select('id, nombre, categoria, subcategoria, descripcion, image_url')
        .eq('servicio_id', srvRow.id)
        .order('position', { ascending: true })
        .limit(100),
      client
        .from('organizacion')
        .select('nombre')
        .eq('user_id', options.userId)
        .maybeSingle(),
    ]);

    const products: TelegramFallbackProductInput[] = (prodRows ?? [])
      .filter((p) => p && typeof p.nombre === 'string' && p.nombre.trim())
      .map((p) => {
        const cat = sanitizeLine(p.categoria, 50) || 'General';
        const sub =
          sanitizeLine((p as Record<string, unknown>).subcategoria, 60) || cat;
        const imgUrl = typeof p.image_url === 'string' ? p.image_url.trim() : '';
        return {
          id: String(p.id),
          nombre: sanitizeLine(p.nombre, 100),
          categoria: cat,
          subcategoria: sub,
          descripcion: sanitizeLine(p.descripcion, 240),
          imagen_url: imgUrl || undefined,
          url: imgUrl || undefined,
        };
      });

    return {
      serviceName:
        typeof srvRow.nombre === 'string' ? sanitizeLine(srvRow.nombre, 80) : undefined,
      serviceSlug:
        typeof srvRow.public_slug === 'string' ? srvRow.public_slug.trim() : undefined,
      organizationName:
        orgRow && typeof orgRow.nombre === 'string'
          ? sanitizeLine(orgRow.nombre, 80)
          : undefined,
      products,
    };
  } catch {
    return { products: [] };
  }
}

async function persistSessionCodeToSupabase(
  session: TelegramCatalogSession,
): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  try {
    const safeServiceUuid =
      session.serviceId && UUID_PATTERN.test(session.serviceId)
        ? session.serviceId
        : null;
    await admin.from('telegram_bot_codigos').upsert(
      {
        start_code: session.token,
        user_id: session.userId,
        servicio_id: safeServiceUuid,
        service_slug: session.serviceSlug ?? null,
        service_name: session.serviceName,
        organization_name: session.organizationName,
        locale: session.locale,
        preferred_reply_language: session.preferredReplyLanguage ?? null,
        plan_tier: session.planTier,
        is_admin_account: session.isAdminAccount,
        fallback_products: session.fallbackProducts.slice(0, 100),
        expires_at: new Date(session.expiresAt).toISOString(),
      },
      { onConflict: 'start_code' },
    );
  } catch {
    // Non-fatal if migration hasn't been executed yet
  }
}

async function fetchSessionCodeFromSupabase(
  startCode: string,
): Promise<TelegramCatalogSession | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data, error } = await admin
      .from('telegram_bot_codigos')
      .select(
        'start_code, user_id, servicio_id, service_slug, service_name, organization_name, locale, preferred_reply_language, plan_tier, is_admin_account, fallback_products, expires_at, created_at',
      )
      .eq('start_code', startCode)
      .maybeSingle();

    if (error || !data || typeof data.user_id !== 'string') return null;
    const expiresAtMs = Date.parse(String(data.expires_at || ''));
    if (!Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
      return null;
    }

    const serviceId =
      typeof data.servicio_id === 'string' ? data.servicio_id : undefined;
    const serviceSlug =
      typeof data.service_slug === 'string' ? data.service_slug : undefined;
    let fallbackProducts = sanitizeFallbackProducts(data.fallback_products);
    let serviceName = sanitizeLine(data.service_name, 80) || 'Catalog';
    let organizationName =
      sanitizeLine(data.organization_name, 80) || 'Search Link';

    if (fallbackProducts.length === 0 && (serviceId || serviceSlug)) {
      const dbCatalog = await fetchServiceProductsByAdmin({
        userId: data.user_id,
        serviceId,
        serviceSlug,
      });
      if (dbCatalog.products.length > 0) {
        fallbackProducts = dbCatalog.products;
      }
      if (dbCatalog.serviceName) serviceName = dbCatalog.serviceName;
      if (dbCatalog.organizationName) {
        organizationName = dbCatalog.organizationName;
      }
    }

    const planRaw = String(data.plan_tier || 'free');
    const fallbackPlanTier: PlanTier =
      planRaw === 'plus' ||
      planRaw === 'plus_max' ||
      planRaw === 'pro' ||
      planRaw === 'pro_max'
        ? planRaw
        : 'free';

    const liveOwner = await resolveLiveTelegramOwnerPlan(data.user_id, {
      planTier: fallbackPlanTier,
      isAdminAccount: Boolean(data.is_admin_account),
    });

    const session: TelegramCatalogSession = {
      token: String(data.start_code),
      userId: data.user_id,
      userEmail: liveOwner.userEmail,
      planTier: liveOwner.planTier,
      isAdminAccount: liveOwner.isAdminAccount,
      serviceId,
      serviceSlug,
      serviceName,
      organizationName,
      locale: normalizeLocale(data.locale),
      preferredReplyLanguage:
        typeof data.preferred_reply_language === 'string'
          ? data.preferred_reply_language
          : null,
      fallbackProducts,
      createdAt: Date.parse(String(data.created_at || '')) || Date.now(),
      expiresAt: expiresAtMs,
    };

    telegramSessions.set(session.token, session);
    schedulePersistState();
    return session;
  } catch {
    return null;
  }
}

async function fetchServiceProductsByAdmin(options: {
  userId: string;
  serviceId?: string;
  serviceSlug?: string;
}): Promise<{
  serviceName?: string;
  organizationName?: string;
  products: TelegramFallbackProductInput[];
}> {
  const admin = getSupabaseAdminClient();
  if (!admin || (!options.serviceId && !options.serviceSlug)) {
    return { products: [] };
  }
  try {
    let srvQuery = admin
      .from('servicios')
      .select('id, nombre, public_slug')
      .eq('user_id', options.userId);
    if (options.serviceId && UUID_PATTERN.test(options.serviceId)) {
      srvQuery = srvQuery.eq('id', options.serviceId);
    } else if (options.serviceSlug) {
      srvQuery = srvQuery.eq('public_slug', options.serviceSlug);
    }
    const { data: srvRow } = await srvQuery.maybeSingle();
    if (!srvRow || typeof srvRow.id !== 'string') {
      return { products: [] };
    }
    const [{ data: prodRows }, { data: orgRow }] = await Promise.all([
      admin
        .from('servicio_productos')
        .select('id, nombre, categoria, subcategoria, descripcion, image_url')
        .eq('servicio_id', srvRow.id)
        .order('position', { ascending: true })
        .limit(100),
      admin
        .from('organizacion')
        .select('nombre')
        .eq('user_id', options.userId)
        .maybeSingle(),
    ]);

    const products: TelegramFallbackProductInput[] = (prodRows ?? [])
      .filter((p) => p && typeof p.nombre === 'string' && p.nombre.trim())
      .map((p) => {
        const cat = sanitizeLine(p.categoria, 50) || 'General';
        const sub =
          sanitizeLine((p as Record<string, unknown>).subcategoria, 60) || cat;
        const imgUrl = typeof p.image_url === 'string' ? p.image_url.trim() : '';
        return {
          id: String(p.id),
          nombre: sanitizeLine(p.nombre, 100),
          categoria: cat,
          subcategoria: sub,
          descripcion: sanitizeLine(p.descripcion, 240),
          imagen_url: imgUrl || undefined,
          url: imgUrl || undefined,
        };
      });

    return {
      serviceName:
        typeof srvRow.nombre === 'string'
          ? sanitizeLine(srvRow.nombre, 80)
          : undefined,
      organizationName:
        orgRow && typeof orgRow.nombre === 'string'
          ? sanitizeLine(orgRow.nombre, 80)
          : undefined,
      products,
    };
  } catch {
    return { products: [] };
  }
}

async function persistChatBindingToSupabase(
  binding: TelegramChatBinding,
): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  try {
    const safeServiceUuid =
      binding.serviceId && UUID_PATTERN.test(binding.serviceId)
        ? binding.serviceId
        : null;
    await admin.from('telegram_bot_chats').upsert(
      {
        chat_id: binding.chatId,
        start_code: binding.token,
        user_id: binding.userId,
        servicio_id: safeServiceUuid,
        service_slug: binding.serviceSlug ?? null,
        service_name: binding.serviceName,
        organization_name: binding.organizationName,
        locale: binding.locale,
        preferred_reply_language: binding.preferredReplyLanguage ?? null,
        plan_tier: binding.planTier,
        is_admin_account: binding.isAdminAccount,
        history: binding.history.slice(-6),
        fallback_products: binding.fallbackProducts.slice(0, 100),
        bound_at: new Date(binding.boundAt).toISOString(),
        last_message_at: new Date(binding.lastMessageAt).toISOString(),
      },
      { onConflict: 'chat_id' },
    );
  } catch {
    // Non-fatal
  }
}

async function fetchChatBindingFromSupabase(
  chatId: string,
): Promise<TelegramChatBinding | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data, error } = await admin
      .from('telegram_bot_chats')
      .select(
        'chat_id, start_code, user_id, servicio_id, service_slug, service_name, organization_name, locale, preferred_reply_language, plan_tier, is_admin_account, history, fallback_products, bound_at, last_message_at',
      )
      .eq('chat_id', chatId)
      .maybeSingle();

    if (error || !data || typeof data.user_id !== 'string') return null;
    const serviceId =
      typeof data.servicio_id === 'string' ? data.servicio_id : undefined;
    const serviceSlug =
      typeof data.service_slug === 'string' ? data.service_slug : undefined;
    let fallbackProducts = sanitizeFallbackProducts(data.fallback_products);
    let serviceName = sanitizeLine(data.service_name, 80) || 'Catalog';
    let organizationName =
      sanitizeLine(data.organization_name, 80) || 'Search Link';

    if (fallbackProducts.length === 0 && (serviceId || serviceSlug)) {
      const dbCatalog = await fetchServiceProductsByAdmin({
        userId: data.user_id,
        serviceId,
        serviceSlug,
      });
      if (dbCatalog.products.length > 0) {
        fallbackProducts = dbCatalog.products;
      }
      if (dbCatalog.serviceName) serviceName = dbCatalog.serviceName;
      if (dbCatalog.organizationName) {
        organizationName = dbCatalog.organizationName;
      }
    }

    const planRaw = String(data.plan_tier || 'free');
    const fallbackPlanTier: PlanTier =
      planRaw === 'plus' ||
      planRaw === 'plus_max' ||
      planRaw === 'pro' ||
      planRaw === 'pro_max'
        ? planRaw
        : 'free';

    const liveOwner = await resolveLiveTelegramOwnerPlan(data.user_id, {
      planTier: fallbackPlanTier,
      isAdminAccount: Boolean(data.is_admin_account),
    });

    const history: SearchLinkChatTurn[] = Array.isArray(data.history)
      ? data.history
          .filter(
            (t): t is SearchLinkChatTurn =>
              Boolean(t) &&
              typeof t === 'object' &&
              ((t as Record<string, unknown>).role === 'user' ||
                (t as Record<string, unknown>).role === 'assistant') &&
              typeof (t as Record<string, unknown>).text === 'string',
          )
          .slice(-6)
      : [];

    const now = Date.now();
    const binding: TelegramChatBinding = {
      chatId: String(data.chat_id),
      token:
        typeof data.start_code === 'string' ? data.start_code : `restored_${chatId}`,
      userId: data.user_id,
      userEmail: liveOwner.userEmail,
      planTier: liveOwner.planTier,
      isAdminAccount: liveOwner.isAdminAccount,
      serviceId,
      serviceSlug,
      serviceName,
      organizationName,
      locale: normalizeLocale(data.locale),
      preferredReplyLanguage:
        typeof data.preferred_reply_language === 'string'
          ? data.preferred_reply_language
          : null,
      fallbackProducts,
      history,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
      boundAt: Date.parse(String(data.bound_at || '')) || now,
      lastMessageAt: Date.parse(String(data.last_message_at || '')) || now,
    };

    telegramChatBindings.set(binding.chatId, binding);
    schedulePersistState();
    return binding;
  } catch {
    return null;
  }
}

export async function createTelegramTestLink(input: {
  userId: string;
  userEmail: string;
  accessToken: string;
  appMetadata?: Record<string, unknown>;
  serviceId?: string;
  serviceSlug?: string;
  apiKey?: string;
  serviceName?: string;
  organizationName?: string;
  locale?: SupportedLocale;
  preferredReplyLanguage?: string | null;
  fallbackProducts?: unknown;
  requestOrigin?: string;
}): Promise<
  | {
      ok: true;
      url: string;
      botUsername: string;
      startCode: string;
      expiresAt: string;
      webhookConfigured: boolean;
    }
  | { ok: false; status: number; notConfigured?: boolean; error: string }
> {
  ensureStateLoaded();
  pruneTelegramState();

  const botToken = getTelegramBotToken();
  if (!botToken) {
    return {
      ok: false,
      status: 503,
      notConfigured: true,
      error: 'El bot de Telegram se activará al conectar el token en el servidor.',
    };
  }

  const profile = await getTelegramBotProfile(botToken);
  if (!profile.ok) {
    return {
      ok: false,
      status: 502,
      error: profile.error,
    };
  }

  const webhookStatus = await ensureTelegramWebhookRegistered(input.requestOrigin);

  const rawApiKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : '';
  const validApiKey = isRawCoreKey(rawApiKey) ? rawApiKey : undefined;
  const cleanServiceId = sanitizeLine(input.serviceId, 80) || undefined;
  const cleanServiceSlug = sanitizeLine(input.serviceSlug, 80) || undefined;
  let fallbackProducts = sanitizeFallbackProducts(input.fallbackProducts);
  let serviceName = sanitizeLine(input.serviceName, 80);
  let organizationName = sanitizeLine(input.organizationName, 80);
  let resolvedSlug = cleanServiceSlug;

  if (
    !validApiKey &&
    fallbackProducts.length === 0 &&
    (cleanServiceId || cleanServiceSlug)
  ) {
    const dbService = await fetchUserServiceFallbackFromSupabase({
      accessToken: input.accessToken,
      userId: input.userId,
      serviceId: cleanServiceId,
      serviceSlug: cleanServiceSlug,
    });
    if (dbService.products.length > 0) {
      fallbackProducts = dbService.products;
    }
    if (!serviceName && dbService.serviceName) {
      serviceName = dbService.serviceName;
    }
    if (!resolvedSlug && dbService.serviceSlug) {
      resolvedSlug = dbService.serviceSlug;
    }
    if (!organizationName && dbService.organizationName) {
      organizationName = dbService.organizationName;
    }
  }

  const startCode = `sl_${crypto.randomBytes(15).toString('base64url')}`;
  const now = Date.now();
  const planTier = resolveUserPlanTier(input.userEmail, input.appMetadata);
  const isAdminAccount = isAdminTestEmail(input.userEmail);

  const session: TelegramCatalogSession = {
    token: startCode,
    userId: input.userId,
    userEmail: input.userEmail,
    planTier,
    isAdminAccount,
    serviceId: cleanServiceId,
    serviceSlug: resolvedSlug,
    apiKey: validApiKey,
    serviceName: serviceName || 'Catálogo',
    organizationName: organizationName || 'Search Link',
    locale: normalizeLocale(input.locale),
    preferredReplyLanguage: input.preferredReplyLanguage ?? null,
    fallbackProducts,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };

  telegramSessions.set(startCode, session);
  schedulePersistState();
  await persistSessionCodeToSupabase(session);

  return {
    ok: true,
    url: `https://t.me/${profile.username}?start=${encodeURIComponent(startCode)}`,
    botUsername: profile.username,
    startCode,
    expiresAt: new Date(session.expiresAt).toISOString(),
    webhookConfigured: webhookStatus.ok,
  };
}

function buildStartWelcomeMessage(
  locale: SupportedLocale,
  serviceName?: string,
  hasBoundCatalog = false,
): string {
  const cleanName = sanitizeLine(serviceName, 80);
  if (locale === 'en') {
    if (hasBoundCatalog && cleanName) {
      return (
        `Hi! How are you? What do you need from Search Link?\n\n` +
        `You are connected to "${cleanName}". Write any product or question you have and I'll reply with photos right away.`
      );
    }
    return (
      `Hi! How are you? What do you need from Search Link?\n\n` +
      `Open your catalog in Search Link and tap "Test on Telegram" to link a live service and test it right here.`
    );
  }

  if (locale === 'pt') {
    if (hasBoundCatalog && cleanName) {
      return (
        `Olá! Tudo bem? O que você precisa da Search Link?\n\n` +
        `Você está conectado ao catálogo «${cleanName}». Escreva qual produto procura e eu respondo na hora com fotos.`
      );
    }
    return (
      `Olá! Tudo bem? O que você precisa da Search Link?\n\n` +
      `Abra seu catálogo na Search Link e toque em "Testar no Telegram" para conectar um serviço ao vivo aqui.`
    );
  }

  if (hasBoundCatalog && cleanName) {
    return (
      `¡Hola! ¿Cómo estás? ¿Qué necesitas de parte de Search Link?\n\n` +
      `Ya estás conectado con «${cleanName}». Escríbeme qué producto buscas y te responderé al instante con fotos.`
    );
  }
  return (
    `¡Hola! ¿Cómo estás? ¿Qué necesitas de parte de Search Link?\n\n` +
    `Para probar un catálogo, entra a tu panel en Search Link, pulsa "Probar en Telegram" y toca Iniciar.`
  );
}

function buildNoBoundCatalogMessage(locale: SupportedLocale): string {
  if (locale === 'en') {
    return 'No catalog is linked to this chat yet. Tap "Test on Telegram" inside Search Link to start testing your products.';
  }
  if (locale === 'pt') {
    return 'Ainda não há nenhum catálogo conectado a este chat. Toque em "Testar no Telegram" na Search Link para iniciar.';
  }
  return 'Aún no hay un catálogo conectado a este chat. Pulsa "Probar en Telegram" en Search Link y toca Iniciar para probar tus productos.';
}

async function fetchFreeChatUsedByAdmin(email?: string): Promise<number> {
  const emailHash = hashNormalizedEmail(email);
  if (!emailHash) return 0;
  const admin = getSupabaseAdminClient();
  if (!admin) return 0;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await admin
      .from('uso_historico_cuentas')
      .select('free_chat_day, free_chat_used')
      .eq('email_hash', emailHash)
      .maybeSingle();
    if (error || !data) return 0;
    if (data.free_chat_day === today && typeof data.free_chat_used === 'number') {
      return Math.max(0, Math.trunc(data.free_chat_used));
    }
    return 0;
  } catch {
    return 0;
  }
}

function resolveProductPhotoUrl(
  product: SearchLinkCoreProduct,
  publicOrigin: string | null,
): string | null {
  const raw = (product.imagen_url || product.url || '').trim();
  if (!raw || /[\s\u0000-\u001f\u007f]/.test(raw)) return null;

  let candidate = raw;
  if (candidate.startsWith('/')) {
    if (!publicOrigin) return null;
    candidate = `${publicOrigin}${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

async function sendTelegramText(
  botToken: string,
  chatId: string,
  text: string,
): Promise<boolean> {
  const cleanText = text.trim();
  if (!cleanText) return false;
  const chunks: string[] = [];
  for (let i = 0; i < cleanText.length; i += 3900) {
    chunks.push(cleanText.slice(i, i + 3900));
  }
  let allOk = true;
  for (const chunk of chunks) {
    const res = await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: chunk,
      disable_web_page_preview: true,
    });
    if (!res.ok) {
      allOk = false;
    }
  }
  return allOk;
}

async function deliverProductReplyToTelegram(options: {
  botToken: string;
  chatId: string;
  products: SearchLinkCoreProduct[];
  reply: string;
  publicOrigin: string | null;
}): Promise<void> {
  const { botToken, chatId, products, reply, publicOrigin } = options;

  const photoItems = products
    .map((prod) => ({
      prod,
      photoUrl: resolveProductPhotoUrl(prod, publicOrigin),
    }))
    .filter((entry): entry is { prod: SearchLinkCoreProduct; photoUrl: string } =>
      Boolean(entry.photoUrl),
    )
    .slice(0, 6);

  if (photoItems.length === 1) {
    const single = photoItems[0];
    const singleCaption = `${sanitizeLine(single.prod.nombre, 140)}\n\n${reply}`.slice(
      0,
      1020,
    );
    const photoRes = await callTelegramApi(botToken, 'sendPhoto', {
      chat_id: chatId,
      photo: single.photoUrl,
      caption: singleCaption,
    });
    if (photoRes.ok) {
      return;
    }
  } else if (photoItems.length > 1) {
    const media = photoItems.map((entry) => ({
      type: 'photo',
      media: entry.photoUrl,
      caption: sanitizeLine(entry.prod.nombre, 200),
    }));
    const groupRes = await callTelegramApi(botToken, 'sendMediaGroup', {
      chat_id: chatId,
      media,
    });
    if (groupRes.ok) {
      await sendTelegramText(botToken, chatId, reply);
      return;
    }
  }

  // Fallback when no public HTTPS photo URL is reachable or Telegram rejected an external URL
  if (products.length > 0) {
    const lines = products
      .slice(0, 6)
      .map((p) => `• ${sanitizeLine(p.nombre, 100)}`)
      .join('\n');
    await sendTelegramText(botToken, chatId, `${lines}\n\n${reply}`);
    return;
  }

  await sendTelegramText(botToken, chatId, reply);
}

export async function handleTelegramWebhookUpdate(
  update: TelegramWebhookUpdate,
  preferredOrigin?: string,
): Promise<void> {
  ensureStateLoaded();
  pruneTelegramState();

  const updateId =
    typeof update?.update_id === 'number' && Number.isFinite(update.update_id)
      ? Math.trunc(update.update_id)
      : null;
  if (updateId !== null) {
    const prevTs = processedUpdateIds.get(updateId);
    if (prevTs && Date.now() - prevTs < UPDATE_DEDUP_TTL_MS) {
      return;
    }
    processedUpdateIds.set(updateId, Date.now());
  }

  const botToken = getTelegramBotToken();
  if (!botToken) return;

  const msg = update?.message;
  if (!msg || !msg.chat || msg.chat.id === undefined || msg.chat.id === null) {
    return;
  }

  // Only allow private 1:1 chats so nobody can invite the bot into public groups/channels
  if (msg.chat.type && msg.chat.type !== 'private') {
    return;
  }

  const chatId = String(msg.chat.id).trim();
  if (!chatId) return;

  // Anti-flood protection per Telegram chat_id (prevents spam if someone finds @bot via Telegram search)
  if (!consumeTelegramChatFloodSlot(chatId)) {
    return;
  }

  const rawText =
    typeof msg.text === 'string'
      ? msg.text
      : typeof msg.caption === 'string'
        ? msg.caption
        : '';
  const trimmedText = rawText.trim();
  const telegramLangLocale = normalizeLocale(msg.from?.language_code);
  let existingBinding = telegramChatBindings.get(chatId);
  if (!existingBinding) {
    const restored = await fetchChatBindingFromSupabase(chatId);
    if (restored) {
      existingBinding = restored;
    }
  }

  // 1. Handle /start [code] — ALWAYS respond with automated greeting, never leave chat blank
  const startMatch = trimmedText.match(/^\/start(?:@[A-Za-z0-9_]+)?(?:\s+([A-Za-z0-9_-]{1,64}))?$/i);
  if (startMatch) {
    const startCode = (startMatch[1] || '').trim();
    if (startCode) {
      let session = telegramSessions.get(startCode);
      if (!session || session.expiresAt <= Date.now()) {
        const dbSession = await fetchSessionCodeFromSupabase(startCode);
        if (dbSession) {
          session = dbSession;
        }
      }
      if (session && session.expiresAt > Date.now()) {
        const now = Date.now();
        const binding: TelegramChatBinding = {
          ...session,
          chatId,
          history: [],
          boundAt: now,
          lastMessageAt: now,
        };
        telegramChatBindings.set(chatId, binding);
        schedulePersistState();
        void persistChatBindingToSupabase(binding);

        await sendTelegramText(
          botToken,
          chatId,
          buildStartWelcomeMessage(binding.locale, binding.serviceName, true),
        );
        return;
      }
    }

    if (existingBinding) {
      await sendTelegramText(
        botToken,
        chatId,
        buildStartWelcomeMessage(
          existingBinding.locale,
          existingBinding.serviceName,
          true,
        ),
      );
      return;
    }

    await sendTelegramText(
      botToken,
      chatId,
      buildStartWelcomeMessage(telegramLangLocale, undefined, false),
    );
    return;
  }

  // 2. Handle /help command cleanly
  if (/^\/help(?:@[A-Za-z0-9_]+)?$/i.test(trimmedText)) {
    const activeLocale = existingBinding?.locale ?? telegramLangLocale;
    const helpMsg =
      activeLocale === 'en'
        ? 'Type the name, category, or feature of any product you are looking for and I will show you matching items from the catalog.'
        : activeLocale === 'pt'
          ? 'Digite o nome, categoria ou característica de qualquer produto que você procura e eu mostrarei as opções do catálogo.'
          : 'Escribe el nombre, categoría o característica de cualquier producto que buscas y te mostraré las opciones del catálogo.';
    await sendTelegramText(botToken, chatId, helpMsg);
    return;
  }

  const activeLocale = existingBinding?.locale ?? telegramLangLocale;

  // 3. Non-text message fallback
  if (!trimmedText) {
    const textOnlyHint =
      activeLocale === 'en'
        ? 'Please write your product question in text so I can search the catalog.'
        : activeLocale === 'pt'
          ? 'Escreva sua dúvida em texto para que eu possa consultar o catálogo.'
          : 'Por favor escribe tu consulta en texto para poder buscar en el catálogo.';
    await sendTelegramText(botToken, chatId, textOnlyHint);
    return;
  }

  // 4. Require an active bound catalog session for product queries
  if (!existingBinding) {
    await sendTelegramText(botToken, chatId, buildNoBoundCatalogMessage(activeLocale));
    return;
  }

  // 5. Refresh live owner plan tier & enforce shared daily account query limit (5 / 20 / 50 / 120 / 250) backed by DB + RAM
  const liveOwner = await resolveLiveTelegramOwnerPlan(existingBinding.userId, {
    planTier: existingBinding.planTier,
    isAdminAccount: existingBinding.isAdminAccount,
    userEmail: existingBinding.userEmail,
  });
  if (
    liveOwner.planTier !== existingBinding.planTier ||
    liveOwner.isAdminAccount !== existingBinding.isAdminAccount ||
    (liveOwner.userEmail && liveOwner.userEmail !== existingBinding.userEmail)
  ) {
    existingBinding.planTier = liveOwner.planTier;
    existingBinding.isAdminAccount = liveOwner.isAdminAccount;
    if (liveOwner.userEmail) {
      existingBinding.userEmail = liveOwner.userEmail;
    }
    schedulePersistState();
    void persistChatBindingToSupabase(existingBinding);
  }

  const dailyLimit = getSearchLinkIaDailyLimitForTier(
    existingBinding.planTier,
    existingBinding.isAdminAccount,
  );
  const carriedChatUsed =
    !existingBinding.isAdminAccount && existingBinding.planTier === 'free'
      ? await fetchFreeChatUsedByAdmin(existingBinding.userEmail)
      : 0;

  const reservation = await reserveDailyChatAttemptPersistent({
    actorId: existingBinding.userId || `tg:${chatId}`,
    carriedUsed: carriedChatUsed,
    dailyLimit,
  });

  if (!reservation.allowed) {
    const limitMessage = formatDailyChatLimitReachedMessage({
      locale: existingBinding.locale,
      planTier: existingBinding.planTier,
      limit: reservation.limit,
      planDisplayName: getPlanDisplayName(existingBinding.planTier),
    });
    await sendTelegramText(botToken, chatId, limitMessage);
    return;
  }

  // 6. Typing indicator + live catalog AI reasoning
  void callTelegramApi(botToken, 'sendChatAction', {
    chat_id: chatId,
    action: 'typing',
  });

  if (
    !existingBinding.apiKey &&
    existingBinding.fallbackProducts.length === 0 &&
    (existingBinding.serviceId || existingBinding.serviceSlug)
  ) {
    const dbCatalog = await fetchServiceProductsByAdmin({
      userId: existingBinding.userId,
      serviceId: existingBinding.serviceId,
      serviceSlug: existingBinding.serviceSlug,
    });
    if (dbCatalog.products.length > 0) {
      existingBinding.fallbackProducts = dbCatalog.products;
    }
  }

  const result = await runSearchLinkChatTurn({
    message: trimmedText,
    history: existingBinding.history,
    serviceSlug: existingBinding.serviceSlug,
    apiKey: existingBinding.apiKey,
    serviceName: existingBinding.serviceName,
    organizationName: existingBinding.organizationName,
    userId: existingBinding.userId,
    locale: existingBinding.locale,
    preferredReplyLanguage: existingBinding.preferredReplyLanguage,
    fallbackProducts: existingBinding.fallbackProducts,
  });

  if (!result.ok) {
    await releaseDailyChatAttemptPersistent(reservation);
    await sendTelegramText(botToken, chatId, result.error);
    return;
  }

  existingBinding.history = [
    ...existingBinding.history,
    { role: 'user' as const, text: sanitizeLine(trimmedText, 450) },
    { role: 'assistant' as const, text: sanitizeLine(result.reply, 450) },
  ].slice(-6);
  existingBinding.lastMessageAt = Date.now();
  schedulePersistState();
  void persistChatBindingToSupabase(existingBinding);

  const publicOrigin = resolvePublicHttpsOrigin(preferredOrigin);
  await deliverProductReplyToTelegram({
    botToken,
    chatId,
    products: result.products,
    reply: result.reply,
    publicOrigin,
  });
}
