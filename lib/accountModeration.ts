import { clearUserEditQuotaMemory } from './imageEditQueue.ts';
import {
  clearUserVerificationCacheByUserId,
  invalidateServiceTrafficLimitRuleMemory,
} from './planLimits.ts';
import { deleteImagesFromR2, isValidMediaKey } from './r2Storage.ts';
import {
  getSupabaseAdminClient,
  invalidateCoreCatalogCache,
  markExternalServerActiveForKeyHashes,
} from './supabaseServer.ts';

export type AccountModerationStatus = 'active' | 'review' | 'blocked';

export interface AccountModerationRecord {
  status: AccountModerationStatus;
  reasonCode: string | null;
  reviewStartedAt: string | null;
  blockedAt: string | null;
  purgedAt: string | null;
}

const ACTIVE_RECORD: AccountModerationRecord = {
  status: 'active',
  reasonCode: null,
  reviewStartedAt: null,
  blockedAt: null,
  purgedAt: null,
};

const MODERATION_CACHE_TTL_MS = 5000;
const MODERATION_CACHE_MAX = 2000;

const moderationCacheByUserId = new Map<
  string,
  { expiresAt: number; record: AccountModerationRecord }
>();
const moderationCacheByEmail = new Map<
  string,
  { expiresAt: number; record: AccountModerationRecord }
>();

function normalizeEmail(email: string | null | undefined): string {
  return (email || '').trim().toLowerCase();
}

function mapRowToRecord(row: Record<string, unknown>): AccountModerationRecord {
  const rawStatus =
    typeof row.status === 'string' ? row.status.trim().toLowerCase() : '';
  const status: AccountModerationStatus =
    rawStatus === 'blocked'
      ? 'blocked'
      : rawStatus === 'review'
        ? 'review'
        : 'active';

  return {
    status,
    reasonCode:
      typeof row.reason_code === 'string' && row.reason_code.trim()
        ? row.reason_code.trim()
        : null,
    reviewStartedAt:
      typeof row.review_started_at === 'string' ? row.review_started_at : null,
    blockedAt: typeof row.blocked_at === 'string' ? row.blocked_at : null,
    purgedAt: typeof row.purged_at === 'string' ? row.purged_at : null,
  };
}

function writeCache(
  userId: string,
  email: string,
  record: AccountModerationRecord,
): void {
  const expiresAt = Date.now() + MODERATION_CACHE_TTL_MS;
  if (moderationCacheByUserId.size > MODERATION_CACHE_MAX) {
    moderationCacheByUserId.clear();
  }
  if (moderationCacheByEmail.size > MODERATION_CACHE_MAX) {
    moderationCacheByEmail.clear();
  }
  if (userId) moderationCacheByUserId.set(userId, { expiresAt, record });
  if (email) moderationCacheByEmail.set(email, { expiresAt, record });
}

export function invalidateAccountModerationCache(
  userId?: string | null,
  email?: string | null,
): void {
  const cleanId = (userId || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (cleanId) moderationCacheByUserId.delete(cleanId);
  if (cleanEmail) moderationCacheByEmail.delete(cleanEmail);
}

function extractSafeMediaKey(
  rawKey: unknown,
  rawUrl: unknown,
): string | null {
  if (typeof rawKey === 'string') {
    const cleaned = rawKey.trim();
    if (cleaned && isValidMediaKey(cleaned)) return cleaned;
  }
  if (typeof rawUrl === 'string' && rawUrl.trim()) {
    try {
      const parsed = new URL(rawUrl.trim(), 'http://localhost');
      const queryKey = parsed.searchParams.get('k')?.trim() || '';
      if (queryKey && isValidMediaKey(queryKey)) return queryKey;
      const pathKey = parsed.pathname.replace(/^\/+/, '').trim();
      if (pathKey && isValidMediaKey(pathKey)) return pathKey;
    } catch {
      return null;
    }
  }
  return null;
}

export async function getAccountModerationForUser(input: {
  userId?: string | null;
  email?: string | null;
  skipCache?: boolean;
}): Promise<AccountModerationRecord> {
  const cleanId = (input.userId || '').trim();
  const cleanEmail = normalizeEmail(input.email);
  if (!cleanId && !cleanEmail) return ACTIVE_RECORD;

  const now = Date.now();
  if (!input.skipCache) {
    if (cleanId) {
      const cached = moderationCacheByUserId.get(cleanId);
      if (cached && cached.expiresAt > now) return cached.record;
    }
    if (cleanEmail) {
      const cached = moderationCacheByEmail.get(cleanEmail);
      if (cached && cached.expiresAt > now) return cached.record;
    }
  }

  const admin = getSupabaseAdminClient();
  if (!admin) return ACTIVE_RECORD;

  try {
    let row: Record<string, unknown> | null = null;

    if (cleanId) {
      const { data } = await admin
        .from('account_moderation')
        .select('user_id, email, status, reason_code, review_started_at, blocked_at, purged_at')
        .eq('user_id', cleanId)
        .maybeSingle();
      if (data && typeof data === 'object') {
        row = data as Record<string, unknown>;
      }
    }

    if (!row && cleanEmail) {
      const { data } = await admin
        .from('account_moderation')
        .select('user_id, email, status, reason_code, review_started_at, blocked_at, purged_at')
        .eq('email', cleanEmail)
        .maybeSingle();
      if (data && typeof data === 'object') {
        row = data as Record<string, unknown>;
      }
    }

    const record = row ? mapRowToRecord(row) : ACTIVE_RECORD;
    writeCache(cleanId, cleanEmail, record);
    return record;
  } catch {
    return ACTIVE_RECORD;
  }
}

export async function listAllAccountModerationMap(): Promise<{
  byUserId: Map<string, AccountModerationRecord>;
  byEmail: Map<string, AccountModerationRecord>;
}> {
  const byUserId = new Map<string, AccountModerationRecord>();
  const byEmail = new Map<string, AccountModerationRecord>();

  const admin = getSupabaseAdminClient();
  if (!admin) return { byUserId, byEmail };

  try {
    const { data, error } = await admin
      .from('account_moderation')
      .select('user_id, email, status, reason_code, review_started_at, blocked_at, purged_at');
    if (error || !Array.isArray(data)) return { byUserId, byEmail };

    for (const raw of data) {
      if (!raw || typeof raw !== 'object') continue;
      const row = raw as Record<string, unknown>;
      const record = mapRowToRecord(row);
      if (record.status === 'active') continue;
      if (typeof row.user_id === 'string' && row.user_id.trim()) {
        byUserId.set(row.user_id.trim(), record);
      }
      if (typeof row.email === 'string' && row.email.trim()) {
        byEmail.set(normalizeEmail(row.email), record);
      }
    }
  } catch {
    // Non-fatal fallback
  }

  return { byUserId, byEmail };
}

export type ModerationMutationResult =
  | {
      ok: true;
      userId: string;
      email: string;
      moderation: AccountModerationRecord;
      previousStatus?: AccountModerationStatus;
      deletedR2Count?: number;
    }
  | { ok: false; status: number; code?: string; error: string };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setAccountUnderReview(input: {
  userId: string;
  email: string;
  adminEmail: string;
  reasonCode?: string | null;
}): Promise<ModerationMutationResult> {
  const cleanId = (input.userId || '').trim();
  const cleanEmail = normalizeEmail(input.email);
  if (!UUID_REGEX.test(cleanId) || !cleanEmail) {
    return { ok: false, status: 400, error: 'Datos de cuenta inválidos.' };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  const existing = await getAccountModerationForUser({
    userId: cleanId,
    email: cleanEmail,
    skipCache: true,
  });
  if (existing.status === 'blocked') {
    return {
      ok: false,
      status: 409,
      code: 'ALREADY_BLOCKED',
      error: 'Esta cuenta ya está bloqueada definitivamente.',
    };
  }

  const nowIso = new Date().toISOString();
  const reviewStartedAt =
    existing.status === 'review' && existing.reviewStartedAt
      ? existing.reviewStartedAt
      : nowIso;

  const nextReasonCode =
    typeof input.reasonCode === 'string' && input.reasonCode.trim()
      ? input.reasonCode.trim()
      : existing.reasonCode;

  const { error } = await admin.from('account_moderation').upsert(
    {
      user_id: cleanId,
      email: cleanEmail,
      status: 'review',
      reason_code: nextReasonCode || null,
      review_started_at: reviewStartedAt,
      blocked_at: null,
      purged_at: null,
      updated_by_email: normalizeEmail(input.adminEmail) || null,
      updated_at: nowIso,
    },
    { onConflict: 'user_id' },
  );

  if (error) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo poner la cuenta en revisión.',
    };
  }

  const record: AccountModerationRecord = {
    status: 'review',
    reasonCode: nextReasonCode || null,
    reviewStartedAt,
    blockedAt: null,
    purgedAt: null,
  };
  invalidateAccountModerationCache(cleanId, cleanEmail);
  writeCache(cleanId, cleanEmail, record);

  return {
    ok: true,
    userId: cleanId,
    email: cleanEmail,
    moderation: record,
  };
}

export async function restoreAccountFromReview(input: {
  userId: string;
  email: string;
}): Promise<ModerationMutationResult> {
  const cleanId = (input.userId || '').trim();
  const cleanEmail = normalizeEmail(input.email);
  if (!UUID_REGEX.test(cleanId) || !cleanEmail) {
    return { ok: false, status: 400, error: 'Datos de cuenta inválidos.' };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  const existing = await getAccountModerationForUser({
    userId: cleanId,
    email: cleanEmail,
    skipCache: true,
  });
  if (existing.status === 'blocked') {
    return {
      ok: false,
      status: 409,
      code: 'ALREADY_BLOCKED',
      error: 'Una cuenta bloqueada definitivamente no se puede reactivar.',
    };
  }

  const { error } = await admin
    .from('account_moderation')
    .delete()
    .eq('user_id', cleanId)
    .neq('status', 'blocked');

  if (error) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo quitar la revisión de la cuenta.',
    };
  }

  invalidateAccountModerationCache(cleanId, cleanEmail);
  writeCache(cleanId, cleanEmail, ACTIVE_RECORD);

  return {
    ok: true,
    userId: cleanId,
    email: cleanEmail,
    moderation: ACTIVE_RECORD,
    previousStatus: existing.status,
  };
}

export async function blockAccountPermanently(input: {
  userId: string;
  email: string;
  adminEmail: string;
  reasonCode?: string | null;
}): Promise<ModerationMutationResult> {
  const cleanId = (input.userId || '').trim();
  const cleanEmail = normalizeEmail(input.email);
  if (!UUID_REGEX.test(cleanId) || !cleanEmail) {
    return { ok: false, status: 400, error: 'Datos de cuenta inválidos.' };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  const existing = await getAccountModerationForUser({
    userId: cleanId,
    email: cleanEmail,
    skipCache: true,
  });

  const nowIso = new Date().toISOString();
  const blockedAt =
    existing.status === 'blocked' && existing.blockedAt
      ? existing.blockedAt
      : nowIso;
  const reviewStartedAt = existing.reviewStartedAt || null;

  const nextReasonCode =
    typeof input.reasonCode === 'string' && input.reasonCode.trim()
      ? input.reasonCode.trim()
      : existing.reasonCode;

  // 1. Cut off access immediately by persisting the permanent tombstone first.
  const { error: upsertError } = await admin.from('account_moderation').upsert(
    {
      user_id: cleanId,
      email: cleanEmail,
      status: 'blocked',
      reason_code: nextReasonCode || null,
      review_started_at: reviewStartedAt,
      blocked_at: blockedAt,
      updated_by_email: normalizeEmail(input.adminEmail) || null,
      updated_at: nowIso,
    },
    { onConflict: 'user_id' },
  );

  if (upsertError) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo bloquear la cuenta en la base de datos.',
    };
  }

  // Immediately poison local cache so every parallel request sees 'blocked'.
  const blockedPendingPurge: AccountModerationRecord = {
    status: 'blocked',
    reasonCode: nextReasonCode || null,
    reviewStartedAt,
    blockedAt,
    purgedAt: existing.purgedAt,
  };
  invalidateAccountModerationCache(cleanId, cleanEmail);
  writeCache(cleanId, cleanEmail, blockedPendingPurge);

  // 2. Collect all R2 keys, API key hashes, and service IDs for complete wipe.
  const [
    { data: orgRow },
    { data: serviceRows },
    { data: productRows },
    { data: keyRows },
  ] = await Promise.all([
    admin
      .from('organizacion')
      .select('id, logo_url, logo_r2_key')
      .eq('user_id', cleanId)
      .maybeSingle(),
    admin.from('servicios').select('id').eq('user_id', cleanId),
    admin
      .from('servicio_productos')
      .select('id, r2_key, image_url')
      .eq('user_id', cleanId),
    admin
      .from('servicio_api_keys')
      .select('id, key_hash')
      .eq('user_id', cleanId),
  ]);

  const r2Keys: string[] = [];
  const logoKey = extractSafeMediaKey(orgRow?.logo_r2_key, orgRow?.logo_url);
  if (logoKey) r2Keys.push(logoKey);

  const productsList = Array.isArray(productRows) ? productRows : [];
  for (const prod of productsList) {
    const key = extractSafeMediaKey(prod?.r2_key, prod?.image_url);
    if (key) r2Keys.push(key);
  }

  const servicesList = Array.isArray(serviceRows) ? serviceRows : [];
  const keysList = Array.isArray(keyRows) ? keyRows : [];
  const keyHashes: string[] = [];
  for (const k of keysList) {
    if (typeof k?.key_hash === 'string' && k.key_hash.trim()) {
      keyHashes.push(k.key_hash.trim());
    }
  }

  // 3. Delete all files owned by the user from Cloudflare R2.
  const deletedR2Count = await deleteImagesFromR2(r2Keys);

  // 4. Delete all operational database records (preserve account_moderation tombstone & auth email record).
  await admin.from('servicio_api_keys').delete().eq('user_id', cleanId);
  await admin.from('servicio_productos').delete().eq('user_id', cleanId);
  await admin.from('servicios').delete().eq('user_id', cleanId);
  await admin.from('organizacion').delete().eq('user_id', cleanId);
  await admin
    .from('servidores_externos')
    .delete()
    .eq('user_id', cleanId)
    .then(() => undefined, () => undefined);
  await admin
    .from('mapping_jobs')
    .delete()
    .eq('user_id', cleanId)
    .then(() => undefined, () => undefined);

  // 5. Invalidate API key, traffic limit, catalog, and JWT caches immediately.
  if (keyHashes.length > 0) {
    markExternalServerActiveForKeyHashes(keyHashes, false);
  }
  for (const srv of servicesList) {
    if (typeof srv?.id === 'string' && srv.id) {
      invalidateServiceTrafficLimitRuleMemory(srv.id);
    }
  }
  invalidateCoreCatalogCache();
  clearUserVerificationCacheByUserId(cleanId);
  clearUserEditQuotaMemory(cleanId);

  // 6. Stamp purge completion time on the permanent tombstone.
  const purgedAt = new Date().toISOString();
  await admin
    .from('account_moderation')
    .update({ purged_at: purgedAt, updated_at: purgedAt })
    .eq('user_id', cleanId);

  const finalRecord: AccountModerationRecord = {
    status: 'blocked',
    reasonCode: nextReasonCode || null,
    reviewStartedAt,
    blockedAt,
    purgedAt,
  };
  invalidateAccountModerationCache(cleanId, cleanEmail);
  writeCache(cleanId, cleanEmail, finalRecord);

  return {
    ok: true,
    userId: cleanId,
    email: cleanEmail,
    moderation: finalRecord,
    previousStatus: existing.status,
    deletedR2Count,
  };
}
