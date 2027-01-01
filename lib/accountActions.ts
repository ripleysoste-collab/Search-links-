import type { IncomingHttpHeaders } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { sanitizePublicErrorMessage } from './errorSanitizer.ts';
import { hasImageBankPlusAccess } from './imageBank.ts';
import {
  clearUserEditQuotaMemory,
  countUserImageEdits,
  getUserTotalImageEdits,
} from './imageEditQueue.ts';
import {
  getAccountModerationForUser,
  type AccountModerationRecord,
} from './accountModeration.ts';
import { isPanelAdminEmail } from './panelGate.ts';
import {
  clearUserVerificationCacheByUserId,
  DEFAULT_SUSPEND_MESSAGE,
  fetchUserActiveDbImageCount,
  fetchUserFreeUsageLedger,
  FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY,
  FREE_PLAN_MAX_SERVICES,
  generateQuickSecuritySecret,
  getCurrentMonthKey,
  getMonthlyApiRequestsForServiceScope,
  getPlanLimitsForTier,
  getServiceTrafficLimitRule,
  GUEST_EXTRACT_COOKIE_NAME,
  GUEST_IMAGE_BANK_COOKIE_NAME,
  hydrateServiceTrafficLimitRuleFromDb,
  invalidateServiceLimitHydrationCache,
  invalidateServiceTrafficLimitRuleMemory,
  invalidateUserImageQuotaCache,
  isAdminTestEmail,
  isPlanTier,
  normalizeSuspensionState,
  type PlanLimitsSpec,
  type PlanTier,
  promoteUpgradedDefaultTrafficLimits,
  readInMemoryServiceTrafficSnapshot,
  recordInMemoryDeletedAccountLedger,
  recordInMemoryR2PurgeLedger,
  registerUserPlanTier,
  resolveUserPlanTier,
  saveServiceTrafficLimitRule,
  type ServiceTrafficLimitRule,
  syncServiceSuspensionFromDb,
  unmarkFreeAccountImageConsumed,
  type AuthenticatedRequestUser,
} from './planLimits.ts';
import {
  deleteImageFromR2,
  deleteImagesFromR2,
  isR2Configured,
  isValidMediaKey,
  readImageFromR2,
} from './r2Storage.ts';
import { fetchProxiedImage } from './imageProxy.ts';
import { triggerServerAgencyAutoSyncOnServiceUpdated } from './agencySync.ts';
import {
  checkDailyLimit,
  getTodayUtcDateString,
  SEARCH_LINK_IA_COOKIE_NAME,
} from './searchLinkChat.ts';
import {
  getSupabaseAdminClient,
  getSupabaseServerConfig,
  invalidateCoreCatalogCache,
  markExternalServerActiveForKeyHashes,
} from './supabaseServer.ts';
import { cancelAllCreemSubscriptionsForDeletedAccount } from './creemBilling.ts';

function createAuthenticatedUserClient(accessToken: string) {
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

function extractSafeMediaKey(
  rawKey: unknown,
  rawUrl: unknown,
): string | null {
  if (typeof rawKey === 'string') {
    const cleaned = rawKey.trim();
    if (cleaned && isValidMediaKey(cleaned)) {
      return cleaned;
    }
  }
  if (typeof rawUrl === 'string' && rawUrl.trim()) {
    const trimmed = rawUrl.trim();
    try {
      const parsed = new URL(trimmed, 'http://localhost');
      const queryKey = parsed.searchParams.get('k')?.trim() || '';
      if (queryKey && isValidMediaKey(queryKey)) {
        return queryKey;
      }
      const pathKey = parsed.pathname.replace(/^\/+/, '').trim();
      if (pathKey && isValidMediaKey(pathKey)) {
        return pathKey;
      }
    } catch {
      return null;
    }
  }
  return null;
}

const lastSyncedImagesByUser = new Map<string, number>();

export function clearAccountQuotaSyncCache(userId: string): void {
  const cleanId = (userId || '').trim();
  if (!cleanId) return;
  lastSyncedImagesByUser.delete(cleanId);
}

export async function syncAccountQuotaImagesCounter(
  authUser: AuthenticatedRequestUser,
  totalConsumedImages: number,
): Promise<void> {
  const safeCount = Math.max(0, Math.trunc(totalConsumedImages));
  const prevSynced = lastSyncedImagesByUser.get(authUser.userId);
  if (prevSynced === safeCount) return;

  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) return;

  try {
    const { error } = await userClient.rpc('sync_my_quota_images_total', {
      p_images_consumed: safeCount,
    });
    if (!error) {
      lastSyncedImagesByUser.set(authUser.userId, safeCount);
    }
  } catch {
    // Non-fatal if migration not executed yet
  }
}

export interface UserQuotaSummary {
  ok: true;
  isAdmin: boolean;
  isPanelAdmin: boolean;
  hasPlusAccess: boolean;
  planTier: PlanTier;
  planLimits: PlanLimitsSpec;
  activeImagesCount: number;
  carriedFreeImagesUsed: number;
  totalFreeImagesUsed: number;
  freeLimit: number;
  remainingFreeImages: number;
  freeEditsUsed: number;
  freeEditsLimit: number;
  dailyEditsUsed: number;
  dailyEditsLimit: number;
  totalEditsUsed: number;
  maxServices: number;
  moderation: AccountModerationRecord;
}

export async function getUserQuotaSummary(
  authUser: AuthenticatedRequestUser,
): Promise<UserQuotaSummary> {
  const isAdmin = isAdminTestEmail(authUser.email);
  const isPanelAdmin = isPanelAdminEmail(authUser.email);
  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const planLimits = getPlanLimitsForTier(planTier);
  registerUserPlanTier(authUser.userId, planTier);
  const hasPlusAccess =
    planTier !== 'free' ||
    hasImageBankPlusAccess(authUser.email, authUser.appMetadata);
  const [activeImagesCount, ledger, editCounts, totalEditsUsed, moderation] =
    await Promise.all([
      fetchUserActiveDbImageCount(authUser),
      !isAdmin && planTier === 'free'
        ? fetchUserFreeUsageLedger(authUser)
        : Promise.resolve({ freeImagesUsed: 0, freeChatUsed: 0 }),
      countUserImageEdits(authUser),
      getUserTotalImageEdits(authUser),
      isPanelAdmin
        ? Promise.resolve<AccountModerationRecord>({
            status: 'active',
            reasonCode: null,
            reviewStartedAt: null,
            blockedAt: null,
            purgedAt: null,
          })
        : getAccountModerationForUser({
            userId: authUser.userId,
            email: authUser.email,
          }),
    ]);
  const carriedFreeImagesUsed =
    !isAdmin && planTier === 'free' ? ledger.freeImagesUsed : 0;
  const totalFreeImagesUsed =
    !isAdmin && planTier === 'free'
      ? activeImagesCount + carriedFreeImagesUsed
      : activeImagesCount;
  const freeLimit = isAdmin ? 50 : planLimits.maxImages;
  const remainingFreeImages = Math.max(0, freeLimit - totalFreeImagesUsed);

  void syncAccountQuotaImagesCounter(authUser, totalFreeImagesUsed);

  return {
    ok: true,
    isAdmin,
    isPanelAdmin,
    hasPlusAccess,
    planTier,
    planLimits,
    activeImagesCount,
    carriedFreeImagesUsed,
    totalFreeImagesUsed,
    freeLimit,
    remainingFreeImages,
    freeEditsUsed: editCounts.monthlyUsed,
    freeEditsLimit:
      planTier === 'free'
        ? FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY
        : planLimits.maxImageEditsMonthly,
    dailyEditsUsed: editCounts.dailyUsed,
    dailyEditsLimit:
      planTier === 'free'
        ? FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY
        : planLimits.maxImageEditsDaily,
    totalEditsUsed,
    maxServices:
      planTier === 'free' ? FREE_PLAN_MAX_SERVICES : planLimits.maxServices,
    moderation,
  };
}

export async function purgeAllUserR2Images(
  authUser: AuthenticatedRequestUser,
): Promise<
  | {
      ok: true;
      deletedR2Count: number;
      clearedServicesCount: number;
      clearedLogo: boolean;
      quota: UserQuotaSummary;
    }
  | { ok: false; status: number; error: string }
> {
  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración de Supabase no disponible en el servidor.',
    };
  }

  const [
    { data: orgRow },
    { data: serviceRows },
    { data: productRows },
    { data: keyRows },
  ] = await Promise.all([
    userClient
      .from('organizacion')
      .select('id, logo_url, logo_r2_key')
      .eq('user_id', authUser.userId)
      .maybeSingle(),
    userClient
      .from('servicios')
      .select('id, public_slug, item_count')
      .eq('user_id', authUser.userId),
    userClient
      .from('servicio_productos')
      .select('id, servicio_id, r2_key, image_url')
      .eq('user_id', authUser.userId),
    userClient
      .from('servicio_api_keys')
      .select('key_hash')
      .eq('user_id', authUser.userId),
  ]);

  const r2Keys: string[] = [];
  const logoKey = extractSafeMediaKey(orgRow?.logo_r2_key, orgRow?.logo_url);
  if (logoKey) {
    r2Keys.push(logoKey);
  }

  const servicesList = Array.isArray(serviceRows) ? serviceRows : [];
  const productsList = Array.isArray(productRows) ? productRows : [];
  const keyHashes = (Array.isArray(keyRows) ? keyRows : [])
    .map((k) => (typeof k?.key_hash === 'string' ? k.key_hash.trim() : ''))
    .filter(Boolean);

  let catalogKeysCount = 0;
  for (const prod of productsList) {
    const key = extractSafeMediaKey(prod?.r2_key, prod?.image_url);
    if (key) {
      r2Keys.push(key);
      catalogKeysCount++;
    }
  }

  const serviceItemsSum = servicesList.reduce((sum, srv) => {
    const c =
      typeof srv?.item_count === 'number' && Number.isFinite(srv.item_count)
        ? Math.max(0, Math.trunc(srv.item_count))
        : 0;
    return sum + c;
  }, 0);

  const purgedCatalogImages = Math.max(
    serviceItemsSum,
    productsList.length,
    catalogKeysCount,
  );

  const deletedR2Count = await deleteImagesFromR2(r2Keys);

  if (servicesList.length > 0 || productsList.length > 0) {
    const { error: keysDelErr } = await userClient
      .from('servicio_api_keys')
      .delete()
      .eq('user_id', authUser.userId);
    if (keysDelErr) {
      return {
        ok: false,
        status: 500,
        error: 'No se pudieron limpiar las API Keys asociadas.',
      };
    }

    const { error: prodDelErr } = await userClient
      .from('servicio_productos')
      .delete()
      .eq('user_id', authUser.userId);
    if (prodDelErr) {
      return {
        ok: false,
        status: 500,
        error: 'No se pudieron limpiar los productos publicados.',
      };
    }

    const { error: srvDelErr } = await userClient
      .from('servicios')
      .delete()
      .eq('user_id', authUser.userId);
    if (srvDelErr) {
      return {
        ok: false,
        status: 500,
        error: 'No se pudieron eliminar los servicios publicados.',
      };
    }
  }

  const hasPlus =
    hasImageBankPlusAccess(authUser.email, authUser.appMetadata) ||
    isAdminTestEmail(authUser.email);

  if (!hasPlus && purgedCatalogImages > 0) {
    recordInMemoryR2PurgeLedger(authUser.email, purgedCatalogImages, false);
    await userClient
      .rpc('record_my_r2_purge_usage', {
        p_purged_images: purgedCatalogImages,
        p_has_plus: false,
      })
      .then(() => undefined, () => undefined);
  }

  let clearedLogo = false;
  if (orgRow?.id && logoKey) {
    const { error: orgUpdateErr } = await userClient
      .from('organizacion')
      .update({
        logo_url: null,
        logo_r2_key: null,
      })
      .eq('id', orgRow.id)
      .eq('user_id', authUser.userId);
    if (!orgUpdateErr) {
      clearedLogo = true;
    }
  }

  if (keyHashes.length > 0) {
    markExternalServerActiveForKeyHashes(keyHashes, false);
  }
  for (const srv of servicesList) {
    if (typeof srv?.id === 'string' && srv.id) {
      invalidateServiceTrafficLimitRuleMemory(srv.id);
    }
  }
  invalidateCoreCatalogCache();
  invalidateUserImageQuotaCache(authUser.userId);
  lastSyncedImagesByUser.delete(authUser.userId);

  const quota = await getUserQuotaSummary(authUser);

  return {
    ok: true,
    deletedR2Count,
    clearedServicesCount: servicesList.length,
    clearedLogo,
    quota,
  };
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function deleteUserCoreService(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
): Promise<
  | { ok: true; deletedR2Count: number }
  | { ok: false; status: number; error: string }
> {
  const cleanServiceId = serviceId.trim();
  if (!cleanServiceId) {
    return {
      ok: false,
      status: 400,
      error: 'Identificador de servicio inválido.',
    };
  }

  // Local-only fallback services do not have a UUID in Supabase
  if (!UUID_REGEX.test(cleanServiceId)) {
    return { ok: true, deletedR2Count: 0 };
  }

  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración de Supabase no disponible en el servidor.',
    };
  }

  const [
    { data: serviceRow, error: serviceFetchErr },
    { data: productRows },
    { data: keyRows },
  ] = await Promise.all([
    userClient
      .from('servicios')
      .select('id, public_slug, item_count')
      .eq('id', cleanServiceId)
      .eq('user_id', authUser.userId)
      .maybeSingle(),
    userClient
      .from('servicio_productos')
      .select('id, r2_key, image_url')
      .eq('servicio_id', cleanServiceId)
      .eq('user_id', authUser.userId),
    userClient
      .from('servicio_api_keys')
      .select('key_hash')
      .eq('servicio_id', cleanServiceId)
      .eq('user_id', authUser.userId),
  ]);

  if (serviceFetchErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo verificar el servicio en Supabase.',
    };
  }

  if (!serviceRow) {
    return { ok: true, deletedR2Count: 0 };
  }

  const productsList = Array.isArray(productRows) ? productRows : [];
  const keyHashes = (Array.isArray(keyRows) ? keyRows : [])
    .map((k) => (typeof k?.key_hash === 'string' ? k.key_hash.trim() : ''))
    .filter(Boolean);

  const r2Keys: string[] = [];
  for (const prod of productsList) {
    const key = extractSafeMediaKey(prod?.r2_key, prod?.image_url);
    if (key) {
      r2Keys.push(key);
    }
  }

  const serviceItemCount =
    typeof serviceRow.item_count === 'number' &&
    Number.isFinite(serviceRow.item_count)
      ? Math.max(0, Math.trunc(serviceRow.item_count))
      : 0;
  const purgedCatalogImages = Math.max(
    serviceItemCount,
    productsList.length,
    r2Keys.length,
  );

  const deletedR2Count = await deleteImagesFromR2(r2Keys);

  const { error: keysDelErr } = await userClient
    .from('servicio_api_keys')
    .delete()
    .eq('servicio_id', cleanServiceId)
    .eq('user_id', authUser.userId);
  if (keysDelErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudieron eliminar las API Keys del servicio.',
    };
  }

  const { error: prodDelErr } = await userClient
    .from('servicio_productos')
    .delete()
    .eq('servicio_id', cleanServiceId)
    .eq('user_id', authUser.userId);
  if (prodDelErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudieron eliminar los productos del servicio.',
    };
  }

  const { error: srvDelErr } = await userClient
    .from('servicios')
    .delete()
    .eq('id', cleanServiceId)
    .eq('user_id', authUser.userId);
  if (srvDelErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo eliminar el servicio.',
    };
  }

  const hasPlus =
    hasImageBankPlusAccess(authUser.email, authUser.appMetadata) ||
    isAdminTestEmail(authUser.email);

  if (!hasPlus && purgedCatalogImages > 0) {
    recordInMemoryR2PurgeLedger(authUser.email, purgedCatalogImages, false);
    await userClient
      .rpc('record_my_r2_purge_usage', {
        p_purged_images: purgedCatalogImages,
        p_has_plus: false,
      })
      .then(() => undefined, () => undefined);
  }

  if (keyHashes.length > 0) {
    markExternalServerActiveForKeyHashes(keyHashes, false);
  }
  invalidateServiceTrafficLimitRuleMemory(cleanServiceId);
  invalidateCoreCatalogCache(
    typeof serviceRow.public_slug === 'string'
      ? { slug: serviceRow.public_slug }
      : undefined,
  );
  invalidateUserImageQuotaCache(authUser.userId);
  lastSyncedImagesByUser.delete(authUser.userId);
  void getUserQuotaSummary(authUser).catch(() => {});

  return {
    ok: true,
    deletedR2Count,
  };
}

function buildSnapshotWithoutProduct(
  rawSnapshot: unknown,
  options: {
    productId: string;
    productPosition: number | null;
    productImageUrl: string;
  },
): Record<string, unknown> | null {
  if (!rawSnapshot || typeof rawSnapshot !== 'object' || Array.isArray(rawSnapshot)) {
    return null;
  }

  const snapshot = rawSnapshot as Record<string, unknown>;
  const nextSnapshot: Record<string, unknown> = { ...snapshot };
  const rawImages = Array.isArray(snapshot.images) ? snapshot.images : [];
  const removedKeys = new Set<string>([options.productId]);

  const filteredImages = rawImages.filter((entry, idx) => {
    if (!entry || typeof entry !== 'object') return true;
    const img = entry as Record<string, unknown>;
    const imgId = typeof img.id === 'string' ? img.id : '';
    const imgUrl = typeof img.url === 'string' ? img.url : '';
    const imgClean = typeof img.cleanUrl === 'string' ? img.cleanUrl : '';

    const isMatch =
      imgId === options.productId ||
      (options.productPosition !== null && idx === options.productPosition) ||
      (options.productImageUrl &&
        (imgUrl === options.productImageUrl || imgClean === options.productImageUrl));

    if (isMatch && imgId) {
      removedKeys.add(imgId);
    }
    return !isMatch;
  });

  nextSnapshot.images = filteredImages;

  const statusMapFields = [
    'compressionStatuses',
    'uploadStatuses',
    'receiveStatuses',
    'mapStatuses',
    'mappedResults',
    'compressionResults',
  ] as const;

  for (const field of statusMapFields) {
    const rawMap = snapshot[field];
    if (rawMap && typeof rawMap === 'object' && !Array.isArray(rawMap)) {
      const copy = { ...(rawMap as Record<string, unknown>) };
      for (const k of removedKeys) {
        delete copy[k];
      }
      nextSnapshot[field] = copy;
    }
  }

  return nextSnapshot;
}

export async function deleteServiceProductImageForUser(
  authUser: AuthenticatedRequestUser,
  input: {
    serviceId: string;
    productId: string;
    productPosition?: number | null;
  },
): Promise<
  | {
      ok: true;
      deletedProductId: string;
      remainingCount: number | null;
      deletedR2: boolean;
    }
  | { ok: false; status: number; error: string }
> {
  const cleanServiceId = input.serviceId.trim();
  const cleanProductId = input.productId.trim();
  const validPosition =
    typeof input.productPosition === 'number' &&
    Number.isFinite(input.productPosition) &&
    input.productPosition >= 0
      ? Math.trunc(input.productPosition)
      : null;

  if (!cleanServiceId || !cleanProductId) {
    return {
      ok: false,
      status: 400,
      error: 'Faltan los identificadores del servicio o la imagen.',
    };
  }

  // Local-only fallback services do not exist in Supabase
  if (!UUID_REGEX.test(cleanServiceId)) {
    return {
      ok: true,
      deletedProductId: cleanProductId,
      remainingCount: null,
      deletedR2: false,
    };
  }

  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración de Supabase no disponible en el servidor.',
    };
  }

  const [{ data: serviceRow, error: srvErr }, { data: productRows, error: prodErr }] =
    await Promise.all([
      userClient
        .from('servicios')
        .select('id, public_slug, item_count, snapshot_json')
        .eq('id', cleanServiceId)
        .eq('user_id', authUser.userId)
        .maybeSingle(),
      userClient
        .from('servicio_productos')
        .select('id, position, image_url, r2_key')
        .eq('servicio_id', cleanServiceId)
        .eq('user_id', authUser.userId)
        .order('position', { ascending: true }),
    ]);

  if (srvErr || prodErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo consultar el servicio en Supabase.',
    };
  }

  if (!serviceRow) {
    return {
      ok: false,
      status: 404,
      error: 'Servicio no encontrado.',
    };
  }

  const productsList = Array.isArray(productRows) ? productRows : [];
  let target =
    productsList.find((p) => String(p.id) === cleanProductId) ?? null;

  if (!target && !UUID_REGEX.test(cleanProductId) && validPosition !== null) {
    target =
      productsList.find((p) => Number(p.position) === validPosition) ??
      productsList[validPosition] ??
      null;
  }

  if (!target) {
    return {
      ok: false,
      status: 404,
      error: 'No se encontró la imagen en este servicio.',
    };
  }

  const targetId = String(target.id);
  const targetPosition =
    typeof target.position === 'number' && Number.isFinite(target.position)
      ? Math.trunc(target.position)
      : validPosition;
  const targetImageUrl =
    typeof target.image_url === 'string' ? target.image_url.trim() : '';

  const { error: delErr } = await userClient
    .from('servicio_productos')
    .delete()
    .eq('id', targetId)
    .eq('servicio_id', cleanServiceId)
    .eq('user_id', authUser.userId);

  if (delErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo eliminar la imagen del servicio.',
    };
  }

  const remainingRows = productsList.filter((p) => String(p.id) !== targetId);
  const remainingCount = remainingRows.length;
  const updatedSnapshot = buildSnapshotWithoutProduct(serviceRow.snapshot_json, {
    productId: targetId,
    productPosition: targetPosition,
    productImageUrl: targetImageUrl,
  });

  await userClient
    .from('servicios')
    .update({
      item_count: remainingCount,
      ...(updatedSnapshot ? { snapshot_json: updatedSnapshot } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', cleanServiceId)
    .eq('user_id', authUser.userId);

  let deletedR2 = false;
  const r2Key = extractSafeMediaKey(target.r2_key, targetImageUrl);
  if (r2Key) {
    const stillReferencedLocally = remainingRows.some(
      (p) => extractSafeMediaKey(p.r2_key, p.image_url) === r2Key,
    );
    let stillReferencedElsewhere = false;
    if (!stillReferencedLocally) {
      const { count } = await userClient
        .from('servicio_productos')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', authUser.userId)
        .eq('r2_key', r2Key);
      stillReferencedElsewhere = typeof count === 'number' && count > 0;
    }
    if (!stillReferencedLocally && !stillReferencedElsewhere) {
      deletedR2 = await deleteImageFromR2(r2Key);
      if (deletedR2) {
        unmarkFreeAccountImageConsumed(authUser.userId, r2Key);
      }
    }
  }

  const hasPlus =
    hasImageBankPlusAccess(authUser.email, authUser.appMetadata) ||
    isAdminTestEmail(authUser.email);

  if (!hasPlus) {
    recordInMemoryR2PurgeLedger(authUser.email, 1, false);
    await userClient
      .rpc('record_my_r2_purge_usage', {
        p_purged_images: 1,
        p_has_plus: false,
      })
      .then(() => undefined, () => undefined);
  }

  invalidateCoreCatalogCache(
    typeof serviceRow.public_slug === 'string'
      ? { slug: serviceRow.public_slug }
      : undefined,
  );
  invalidateUserImageQuotaCache(authUser.userId);
  lastSyncedImagesByUser.delete(authUser.userId);
  void getUserQuotaSummary(authUser).catch(() => {});

  void triggerServerAgencyAutoSyncOnServiceUpdated({
    authUser,
    serviceId: cleanServiceId,
    dedupeKey: `service.updated:img_del:${targetId}:${Date.now()}`,
  });

  return {
    ok: true,
    deletedProductId: targetId,
    remainingCount,
    deletedR2,
  };
}

function extensionForImageContentType(contentType: string, key?: string | null): string {
  const lower = contentType.toLowerCase();
  if (lower.includes('png')) return 'png';
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  if (lower.includes('gif')) return 'gif';
  if (lower.includes('avif')) return 'avif';
  if (lower.includes('webp')) return 'webp';
  if (key) {
    const ext = key.split('.').pop()?.toLowerCase();
    if (ext && ['webp', 'jpg', 'jpeg', 'png', 'gif', 'avif'].includes(ext)) {
      return ext === 'jpeg' ? 'jpg' : ext;
    }
  }
  return 'webp';
}

function sanitizeDownloadBaseName(rawName: unknown, fallback = 'imagen'): string {
  if (typeof rawName !== 'string' || !rawName.trim()) return fallback;
  const ascii = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return ascii || fallback;
}

export async function downloadServiceProductImageForUser(
  authUser: AuthenticatedRequestUser,
  input: {
    serviceId: string;
    productId: string;
  },
): Promise<
  | { ok: true; buffer: Buffer; contentType: string; filename: string }
  | { ok: false; status: number; error: string }
> {
  const cleanServiceId = input.serviceId.trim();
  const cleanProductId = input.productId.trim();

  if (!cleanServiceId || !cleanProductId) {
    return {
      ok: false,
      status: 400,
      error: 'Faltan los identificadores del servicio o la imagen.',
    };
  }

  if (!UUID_REGEX.test(cleanServiceId) || !UUID_REGEX.test(cleanProductId)) {
    return {
      ok: false,
      status: 400,
      error: 'Identificador inválido para descarga.',
    };
  }

  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración de Supabase no disponible en el servidor.',
    };
  }

  const [{ data: serviceRow, error: srvErr }, { data: productRow, error: prodErr }] =
    await Promise.all([
      userClient
        .from('servicios')
        .select('id, nombre')
        .eq('id', cleanServiceId)
        .eq('user_id', authUser.userId)
        .maybeSingle(),
      userClient
        .from('servicio_productos')
        .select('id, nombre, image_url, r2_key')
        .eq('id', cleanProductId)
        .eq('servicio_id', cleanServiceId)
        .eq('user_id', authUser.userId)
        .maybeSingle(),
    ]);

  if (srvErr || prodErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo consultar la imagen en Supabase.',
    };
  }

  if (!serviceRow || !productRow) {
    return {
      ok: false,
      status: 404,
      error: 'Imagen no encontrada en este servicio.',
    };
  }

  const r2Key = extractSafeMediaKey(productRow.r2_key, productRow.image_url);
  const baseName = sanitizeDownloadBaseName(
    productRow.nombre || serviceRow.nombre,
    'imagen',
  );

  if (r2Key && isR2Configured()) {
    try {
      const stored = await readImageFromR2(r2Key);
      const ext = extensionForImageContentType(stored.contentType, r2Key);
      return {
        ok: true,
        buffer: stored.buffer,
        contentType: stored.contentType,
        filename: `${baseName}.${ext}`,
      };
    } catch {
      // Fallback to verified public URL if R2 read failed
    }
  }

  const rawImageUrl =
    typeof productRow.image_url === 'string' ? productRow.image_url.trim() : '';
  if (!rawImageUrl || !/^https?:\/\//i.test(rawImageUrl)) {
    return {
      ok: false,
      status: 404,
      error: 'El archivo de imagen no está disponible.',
    };
  }

  try {
    const fetched = await fetchProxiedImage(rawImageUrl);
    const ext = extensionForImageContentType(fetched.contentType, r2Key);
    return {
      ok: true,
      buffer: fetched.buffer,
      contentType: fetched.contentType,
      filename: `${baseName}.${ext}`,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'No se pudo descargar el archivo de imagen.',
    };
  }
}

export async function pauseAllUserApis(
  authUser: AuthenticatedRequestUser,
): Promise<
  | { ok: true; pausedServicesCount: number }
  | { ok: false; status: number; error: string }
> {
  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración de Supabase no disponible en el servidor.',
    };
  }

  const { data: serviceRows, error: servicesFetchErr } = await userClient
    .from('servicios')
    .select('id, public_slug, is_active')
    .eq('user_id', authUser.userId);

  if (servicesFetchErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudieron consultar los servicios para pausar sus APIs.',
    };
  }

  const servicesList = Array.isArray(serviceRows) ? serviceRows : [];
  const activeCount = servicesList.filter((s) => s?.is_active !== false).length;

  const [keysRes, srvRes] = await Promise.all([
    userClient
      .from('servicio_api_keys')
      .update({ is_active: false })
      .eq('user_id', authUser.userId),
    userClient
      .from('servicios')
      .update({ is_active: false })
      .eq('user_id', authUser.userId),
  ]);

  if (keysRes.error || srvRes.error) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudieron pausar las API Keys activas en Supabase.',
    };
  }

  invalidateCoreCatalogCache();

  return {
    ok: true,
    pausedServicesCount: activeCount,
  };
}

export async function unfreezeAllUserApis(
  authUser: AuthenticatedRequestUser,
): Promise<
  | { ok: true; unfrozenServicesCount: number }
  | { ok: false; status: number; error: string }
> {
  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración de Supabase no disponible en el servidor.',
    };
  }

  const [{ data: serviceRows, error: servicesFetchErr }, { data: keyRows, error: keysFetchErr }] =
    await Promise.all([
      userClient
        .from('servicios')
        .select('id, is_active')
        .eq('user_id', authUser.userId),
      userClient
        .from('servicio_api_keys')
        .select('id, servicio_id, is_active, created_at')
        .eq('user_id', authUser.userId)
        .order('created_at', { ascending: false }),
    ]);

  if (servicesFetchErr || keysFetchErr) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudieron consultar los servicios para descongelar sus APIs.',
    };
  }

  const servicesList = Array.isArray(serviceRows) ? serviceRows : [];
  const pausedCount = servicesList.filter((s) => s?.is_active === false).length;

  // Never resurrect previously rotated/revoked API keys:
  // only activate the single most recent key for services that currently have zero active keys.
  const serviceKeyState = new Map<
    string,
    { hasActive: boolean; newestKeyId: string }
  >();
  for (const row of Array.isArray(keyRows) ? keyRows : []) {
    const keyId = typeof row?.id === 'string' ? row.id : '';
    const srvId = typeof row?.servicio_id === 'string' ? row.servicio_id : '';
    if (!keyId || !srvId) continue;

    const existing = serviceKeyState.get(srvId);
    if (!existing) {
      serviceKeyState.set(srvId, {
        hasActive: row.is_active === true,
        newestKeyId: keyId,
      });
    } else if (row.is_active === true) {
      existing.hasActive = true;
    }
  }

  const keyIdsToActivate: string[] = [];
  for (const entry of serviceKeyState.values()) {
    if (!entry.hasActive && entry.newestKeyId) {
      keyIdsToActivate.push(entry.newestKeyId);
    }
  }

  const keysUpdatePromise =
    keyIdsToActivate.length > 0
      ? userClient
          .from('servicio_api_keys')
          .update({ is_active: true })
          .eq('user_id', authUser.userId)
          .in('id', keyIdsToActivate)
      : Promise.resolve({ error: null });

  const [keysRes, srvRes] = await Promise.all([
    keysUpdatePromise,
    userClient
      .from('servicios')
      .update({ is_active: true })
      .eq('user_id', authUser.userId),
  ]);

  if (keysRes.error || srvRes.error) {
    return {
      ok: false,
      status: 500,
      error: 'No se pudieron reactivar las API Keys en Supabase.',
    };
  }

  invalidateCoreCatalogCache();

  return {
    ok: true,
    unfrozenServicesCount: pausedCount,
  };
}

export function buildClearQuotaCookiesHeaders(
  headers: IncomingHttpHeaders,
): string[] {
  const proto =
    typeof headers['x-forwarded-proto'] === 'string'
      ? headers['x-forwarded-proto']
      : '';
  const origin =
    typeof headers.origin === 'string' ? headers.origin : '';
  const isHttps =
    proto.toLowerCase().includes('https') ||
    origin.toLowerCase().startsWith('https://');
  const cookieAttrs = isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax';

  return [
    `${GUEST_EXTRACT_COOKIE_NAME}=; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=0`,
    `${GUEST_IMAGE_BANK_COOKIE_NAME}=; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=0`,
    `${SEARCH_LINK_IA_COOKIE_NAME}=; Path=/; HttpOnly; ${cookieAttrs}; Max-Age=0`,
  ];
}

export async function permanentlyDeleteUserAccount(
  authUser: AuthenticatedRequestUser,
  headers: IncomingHttpHeaders,
  remoteAddress?: string,
): Promise<
  | {
      ok: true;
      deletedR2Count: number;
      authDeleted: boolean;
      carriedPlan: PlanTier;
    }
  | { ok: false; status: number; error: string }
> {
  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración de Supabase no disponible en el servidor.',
    };
  }

  const [{ data: orgRow }, { data: serviceRows }, { data: productRows }, { data: keyRows }] =
    await Promise.all([
      userClient
        .from('organizacion')
        .select('id, logo_url, logo_r2_key')
        .eq('user_id', authUser.userId)
        .maybeSingle(),
      userClient
        .from('servicios')
        .select('id, item_count')
        .eq('user_id', authUser.userId),
      userClient
        .from('servicio_productos')
        .select('id, r2_key, image_url')
        .eq('user_id', authUser.userId),
      userClient
        .from('servicio_api_keys')
        .select('id, servicio_id, requests_count, key_hash')
        .eq('user_id', authUser.userId),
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

  const serviceItemsSum = servicesList.reduce((sum, srv) => {
    const c =
      typeof srv?.item_count === 'number' && Number.isFinite(srv.item_count)
        ? Math.max(0, Math.trunc(srv.item_count))
        : 0;
    return sum + c;
  }, 0);
  const activeImagesCount = Math.max(serviceItemsSum, productsList.length);

  let dbApiRequestsSum = 0;
  const keyHashes: string[] = [];
  for (const k of keysList) {
    if (
      typeof k?.requests_count === 'number' &&
      Number.isFinite(k.requests_count)
    ) {
      dbApiRequestsSum += Math.max(0, Math.trunc(k.requests_count));
    }
    if (typeof k?.key_hash === 'string' && k.key_hash.trim()) {
      keyHashes.push(k.key_hash.trim());
    }
  }

  let memApiRequestsSum = 0;
  for (const srv of servicesList) {
    if (typeof srv?.id === 'string' && srv.id) {
      memApiRequestsSum += getMonthlyApiRequestsForServiceScope(srv.id);
    }
  }

  const totalApiRequests = Math.max(dbApiRequestsSum, memApiRequestsSum);
  const apiMonth = getCurrentMonthKey();
  const chatDay = getTodayUtcDateString();
  const chatLimitStatus = checkDailyLimit(
    headers,
    authUser.userId,
    remoteAddress,
  );
  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const hasPlus =
    planTier !== 'free' ||
    hasImageBankPlusAccess(authUser.email, authUser.appMetadata) ||
    isAdminTestEmail(authUser.email);

  // 0. Cancel any active Creem subscription immediately so deleted users are never billed again
  await cancelAllCreemSubscriptionsForDeletedAccount(authUser);

  // 1. Delete all R2 media owned by this user
  const deletedR2Count = await deleteImagesFromR2(r2Keys);

  // 2. Execute atomic SQL archival & complete account deletion RPC
  let authDeleted = false;
  let rpcAvailable = true;
  let rpcCarriedPlan: PlanTier | null = null;

  const { data: rpcData, error: rpcError } = await userClient.rpc(
    'delete_my_account_permanently',
    {
      p_has_plus: hasPlus,
      p_api_month: apiMonth,
      p_api_requests: totalApiRequests,
      p_chat_day: chatDay,
      p_chat_used: chatLimitStatus.used,
    },
  );

  if (rpcError) {
    const missingRpc =
      rpcError.code === 'PGRST202' ||
      rpcError.message.includes('delete_my_account_permanently');
    if (!missingRpc) {
      return {
        ok: false,
        status: 500,
        error: `No se pudo completar el borrado definitivo de la cuenta: ${rpcError.message}`,
      };
    }
    rpcAvailable = false;
  } else if (rpcData && typeof rpcData === 'object') {
    const rpcRecord = rpcData as Record<string, unknown>;
    authDeleted = Boolean(rpcRecord.auth_deleted);
    if (isPlanTier(rpcRecord.carried_plan)) {
      rpcCarriedPlan = rpcRecord.carried_plan;
    }
  }

  // Fallback row cleanup if the SQL migration hasn't been executed yet
  if (!rpcAvailable) {
    await userClient
      .from('servicio_api_keys')
      .delete()
      .eq('user_id', authUser.userId);
    await userClient
      .from('servicio_productos')
      .delete()
      .eq('user_id', authUser.userId);
    await userClient
      .from('servicios')
      .delete()
      .eq('user_id', authUser.userId);
    await userClient
      .from('organizacion')
      .delete()
      .eq('user_id', authUser.userId);
    await userClient
      .from('servidores_externos')
      .delete()
      .eq('user_id', authUser.userId)
      .then(() => undefined, () => undefined);
    await userClient
      .from('mapping_jobs')
      .delete()
      .eq('user_id', authUser.userId)
      .then(() => undefined, () => undefined);
  }

  // 3. Record fallback ledger in RAM after deletion succeeded (mirrors SQL ledger logic)
  recordInMemoryDeletedAccountLedger({
    email: authUser.email,
    hasPlus,
    planTier,
    activeImages: activeImagesCount,
    apiMonth,
    apiRequests: totalApiRequests,
    chatDay,
    chatUsed: chatLimitStatus.used,
  });

  // Optional Service Role deletion guarantee if SQL didn't delete auth.users directly
  if (!authDeleted) {
    const adminClient = getSupabaseAdminClient();
    if (adminClient) {
      const { error: adminErr } = await adminClient.auth.admin.deleteUser(
        authUser.userId,
      );
      if (!adminErr) {
        authDeleted = true;
      }
    }
  }

  // 4. Clear active API caches, external server status caches & verified JWT cache
  if (keyHashes.length > 0) {
    markExternalServerActiveForKeyHashes(keyHashes, false);
  }
  for (const srv of servicesList) {
    if (typeof srv?.id === 'string' && srv.id) {
      invalidateServiceTrafficLimitRuleMemory(srv.id);
    }
  }
  invalidateCoreCatalogCache();
  clearUserVerificationCacheByUserId(authUser.userId);
  clearUserEditQuotaMemory(authUser.userId);
  lastSyncedImagesByUser.delete(authUser.userId);

  return {
    ok: true,
    deletedR2Count,
    authDeleted,
    carriedPlan: rpcCarriedPlan ?? (planTier !== 'free' ? planTier : hasPlus ? 'plus' : 'free'),
  };
}

export async function verifyOwnedServiceId(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
): Promise<boolean> {
  const cleanId = serviceId.trim();
  if (!cleanId || !UUID_REGEX.test(cleanId)) return false;
  const userClient = createAuthenticatedUserClient(authUser.accessToken);
  if (!userClient) return false;
  try {
    const { data, error } = await userClient
      .from('servicios')
      .select('id')
      .eq('id', cleanId)
      .eq('user_id', authUser.userId)
      .maybeSingle();
    if (error) {
      return false;
    }
    return Boolean(data?.id);
  } catch {
    return false;
  }
}

function isMissingServicioLimitesError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === 'PGRST205' || error.code === '42P01') return true;
  const msg = (error.message || '').toLowerCase();
  return msg.includes('servicio_limites') && msg.includes('does not exist');
}

function isMissingTrafficRuleColumnError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('anti_burst_enabled') ||
    msg.includes('quick_security_secret') ||
    msg.includes('quick_security_enabled') ||
    msg.includes('is_suspended') ||
    msg.includes('suspended_until') ||
    msg.includes('suspend_message') ||
    msg.includes('allowed_origins')
  );
}

export async function getServiceTrafficLimitsForUser(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      planLimits: PlanLimitsSpec;
      rule: ServiceTrafficLimitRule;
    }
  | { ok: false; status: number; error: string }
> {
  const cleanId = serviceId.trim();
  if (!cleanId) {
    return { ok: false, status: 400, error: 'Falta el identificador del servicio.' };
  }
  const owned = await verifyOwnedServiceId(authUser, cleanId);
  if (!owned) {
    return { ok: false, status: 404, error: 'Servicio no encontrado.' };
  }
  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const planLimits = getPlanLimitsForTier(planTier);

  if (UUID_REGEX.test(cleanId)) {
    const userClient = createAuthenticatedUserClient(authUser.accessToken);
    if (userClient) {
      try {
        let missingQuickSecColumns = false;
        let { data, error } = await userClient
          .from('servicio_limites')
          .select(
            'per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled, updated_at',
          )
          .eq('servicio_id', cleanId)
          .eq('user_id', authUser.userId)
          .maybeSingle();

        if (error && isMissingTrafficRuleColumnError(error)) {
          missingQuickSecColumns = true;
          const legacyRes = await userClient
            .from('servicio_limites')
            .select('per_minute_limit, per_hour_limit, daily_limit, updated_at')
            .eq('servicio_id', cleanId)
            .eq('user_id', authUser.userId)
            .maybeSingle();
          data = legacyRes.data
            ? {
                ...legacyRes.data,
                anti_burst_enabled: false,
                quick_security_secret: '',
                quick_security_enabled: false,
              }
            : null;
          error = legacyRes.error;
        }

        if (error) {
          if (!isMissingServicioLimitesError(error)) {
            return {
              ok: false,
              status: 500,
              error: 'No se pudieron consultar los límites de tráfico en Supabase.',
            };
          }
        } else if (data) {
          const hadSecret = Boolean(
            typeof data.quick_security_secret === 'string' &&
              data.quick_security_secret.trim(),
          );
          let secret =
            planTier === 'free'
              ? ''
              : hadSecret && typeof data.quick_security_secret === 'string'
                ? data.quick_security_secret.trim()
                : '';
          let updatedAt =
            typeof data.updated_at === 'string' ? data.updated_at : '';

          const promoted = promoteUpgradedDefaultTrafficLimits(
            planTier,
            Number(data.per_minute_limit),
            Number(data.per_hour_limit),
            Number(data.daily_limit),
          );
          const graduatingFromFree = planTier !== 'free' && !hadSecret;
          const resolvedAntiBurst =
            planTier === 'free'
              ? true
              : graduatingFromFree
                ? false
                : data.anti_burst_enabled === true;

          if (promoted.upgraded || graduatingFromFree) {
            const patchPayload: Record<string, unknown> = {};
            if (promoted.upgraded) {
              patchPayload.per_minute_limit = promoted.perMinuteLimit;
              patchPayload.per_hour_limit = promoted.perHourLimit;
              patchPayload.daily_limit = promoted.dailyLimit;
            }
            if (graduatingFromFree && !missingQuickSecColumns) {
              secret = generateQuickSecuritySecret();
              patchPayload.quick_security_secret = secret;
              patchPayload.anti_burst_enabled = false;
            }
            if (Object.keys(patchPayload).length > 0) {
              const { data: patched } = await userClient
                .from('servicio_limites')
                .update(patchPayload)
                .eq('servicio_id', cleanId)
                .eq('user_id', authUser.userId)
                .select('updated_at')
                .maybeSingle();
              if (patched && typeof patched.updated_at === 'string') {
                updatedAt = patched.updated_at;
              }
              invalidateServiceLimitHydrationCache(cleanId);
            }
          }

          const rule = hydrateServiceTrafficLimitRuleFromDb({
            serviceId: cleanId,
            userId: authUser.userId,
            planTier,
            perMinuteLimit: promoted.perMinuteLimit,
            perHourLimit: promoted.perHourLimit,
            dailyLimit: promoted.dailyLimit,
            antiBurstEnabled: resolvedAntiBurst,
            quickSecuritySecret: planTier === 'free' ? '' : secret || undefined,
            quickSecurityEnabled:
              planTier === 'free' ? false : data.quick_security_enabled === true,
            updatedAt,
          });
          return {
            ok: true,
            planTier,
            planLimits,
            rule,
          };
        } else if (!missingQuickSecColumns) {
          // Aún no existe fila en servicio_limites: para planes pagos pre-generamos clave secreta;
          // en Plan Gratuito Seguridad rápida queda deshabilitada y Anti-ráfagas activo por defecto.
          const existingRule = getServiceTrafficLimitRule(
            cleanId,
            authUser.userId,
            planTier,
          );
          const { data: insertedRow, error: insertErr } = await userClient
            .from('servicio_limites')
            .upsert(
              {
                servicio_id: cleanId,
                user_id: authUser.userId,
                per_minute_limit: existingRule.perMinuteLimit,
                per_hour_limit: existingRule.perHourLimit,
                daily_limit: existingRule.dailyLimit,
                anti_burst_enabled: planTier === 'free',
                quick_security_secret:
                  planTier === 'free' ? '' : existingRule.quickSecuritySecret,
                quick_security_enabled: false,
              },
              { onConflict: 'servicio_id' },
            )
            .select(
              'per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled, updated_at',
            )
            .maybeSingle();

          if (insertErr && !isMissingServicioLimitesError(insertErr) && !isMissingTrafficRuleColumnError(insertErr)) {
            console.error('[AccountActions] init quick security failed:', insertErr.message);
            return {
              ok: false,
              status: 500,
              error: 'En estos momentos no podemos completar esta acción. Estamos en revisión, intenta más tarde.',
            };
          }

          if (insertedRow) {
            invalidateServiceLimitHydrationCache(cleanId);
            const rule = hydrateServiceTrafficLimitRuleFromDb({
              serviceId: cleanId,
              userId: authUser.userId,
              planTier,
              perMinuteLimit: Number(insertedRow.per_minute_limit),
              perHourLimit: Number(insertedRow.per_hour_limit),
              dailyLimit: Number(insertedRow.daily_limit),
              antiBurstEnabled:
                planTier === 'free' ? true : insertedRow.anti_burst_enabled === true,
              quickSecuritySecret:
                planTier === 'free'
                  ? ''
                  : typeof insertedRow.quick_security_secret === 'string'
                    ? insertedRow.quick_security_secret
                    : existingRule.quickSecuritySecret,
              quickSecurityEnabled:
                planTier === 'free'
                  ? false
                  : insertedRow.quick_security_enabled === true,
              updatedAt:
                typeof insertedRow.updated_at === 'string'
                  ? insertedRow.updated_at
                  : '',
            });
            return {
              ok: true,
              planTier,
              planLimits,
              rule,
            };
          }
        }
      } catch {
        // Fall through to in-memory/default rule if transient failure
      }
    }
  }

  const rule = getServiceTrafficLimitRule(cleanId, authUser.userId, planTier);
  return {
    ok: true,
    planTier,
    planLimits,
    rule,
  };
}

export async function saveServiceTrafficLimitsForUser(
  authUser: AuthenticatedRequestUser,
  input: {
    serviceId: string;
    perMinuteLimit?: number;
    perHourLimit?: number;
    dailyLimit?: number;
    antiBurstEnabled?: boolean;
    quickSecurityEnabled?: boolean;
  },
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      planLimits: PlanLimitsSpec;
      rule: ServiceTrafficLimitRule;
    }
  | { ok: false; status: number; error: string }
> {
  const cleanId = input.serviceId.trim();
  if (!cleanId) {
    return { ok: false, status: 400, error: 'Falta el identificador del servicio.' };
  }
  const owned = await verifyOwnedServiceId(authUser, cleanId);
  if (!owned) {
    return { ok: false, status: 404, error: 'Servicio no encontrado.' };
  }

  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const planLimits = getPlanLimitsForTier(planTier);

  const existingMemoryRule = getServiceTrafficLimitRule(
    cleanId,
    authUser.userId,
    planTier,
  );
  let baseMinute = existingMemoryRule.perMinuteLimit;
  let baseHour = existingMemoryRule.perHourLimit;
  let baseDay = existingMemoryRule.dailyLimit;
  let baseAntiBurst =
    planTier === 'free' ? true : existingMemoryRule.antiBurstEnabled;
  let resolvedSecret =
    planTier === 'free' ? '' : existingMemoryRule.quickSecuritySecret;
  let resolvedQuickSecurityEnabled =
    planTier === 'free' ? false : existingMemoryRule.quickSecurityEnabled;
  let persistedUpdatedAt: string | undefined;

  let userClient: ReturnType<typeof createAuthenticatedUserClient> = null;
  if (UUID_REGEX.test(cleanId)) {
    userClient = createAuthenticatedUserClient(authUser.accessToken);
    if (!userClient) {
      return {
        ok: false,
        status: 500,
        error: 'Configuración de Supabase no disponible en el servidor.',
      };
    }

    const { data: currentDbRow, error: currentDbErr } = await userClient
      .from('servicio_limites')
      .select(
        'per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled',
      )
      .eq('servicio_id', cleanId)
      .eq('user_id', authUser.userId)
      .maybeSingle();

    if (!currentDbErr && currentDbRow) {
      if (
        typeof currentDbRow.per_minute_limit === 'number' &&
        Number.isFinite(currentDbRow.per_minute_limit)
      ) {
        baseMinute = currentDbRow.per_minute_limit;
      }
      if (
        typeof currentDbRow.per_hour_limit === 'number' &&
        Number.isFinite(currentDbRow.per_hour_limit)
      ) {
        baseHour = currentDbRow.per_hour_limit;
      }
      if (
        typeof currentDbRow.daily_limit === 'number' &&
        Number.isFinite(currentDbRow.daily_limit)
      ) {
        baseDay = currentDbRow.daily_limit;
      }
      if (
        planTier !== 'free' &&
        typeof currentDbRow.anti_burst_enabled === 'boolean'
      ) {
        baseAntiBurst = currentDbRow.anti_burst_enabled;
      }
      if (planTier !== 'free') {
        if (
          typeof currentDbRow.quick_security_secret === 'string' &&
          currentDbRow.quick_security_secret.trim()
        ) {
          resolvedSecret = currentDbRow.quick_security_secret.trim();
        }
        if (typeof currentDbRow.quick_security_enabled === 'boolean') {
          resolvedQuickSecurityEnabled = currentDbRow.quick_security_enabled;
        }
      }
    }
  }

  const clampedMinute = Math.max(
    1,
    Math.min(
      planLimits.maxRequestsPerMinute,
      typeof input.perMinuteLimit === 'number' && Number.isFinite(input.perMinuteLimit)
        ? Math.trunc(input.perMinuteLimit)
        : Math.trunc(baseMinute) || planLimits.maxRequestsPerMinute,
    ),
  );
  const clampedHour = Math.max(
    1,
    Math.min(
      planLimits.maxRequestsPerHour,
      typeof input.perHourLimit === 'number' && Number.isFinite(input.perHourLimit)
        ? Math.trunc(input.perHourLimit)
        : Math.trunc(baseHour) || planLimits.maxRequestsPerHour,
    ),
  );
  const clampedDay = Math.max(
    1,
    Math.min(
      planLimits.maxRequestsPerDay,
      typeof input.dailyLimit === 'number' && Number.isFinite(input.dailyLimit)
        ? Math.trunc(input.dailyLimit)
        : Math.trunc(baseDay) || planLimits.maxRequestsPerDay,
    ),
  );
  const antiBurstEnabled =
    planTier === 'free'
      ? true
      : typeof input.antiBurstEnabled === 'boolean'
        ? input.antiBurstEnabled
        : baseAntiBurst;

  if (planTier !== 'free') {
    if (typeof input.quickSecurityEnabled === 'boolean') {
      resolvedQuickSecurityEnabled = input.quickSecurityEnabled;
    }
    if (!resolvedSecret) {
      resolvedSecret = generateQuickSecuritySecret();
    }
  }

  if (UUID_REGEX.test(cleanId) && userClient) {
    let { data: upsertedRow, error: upsertErr } = await userClient
      .from('servicio_limites')
      .upsert(
        {
          servicio_id: cleanId,
          user_id: authUser.userId,
          per_minute_limit: clampedMinute,
          per_hour_limit: clampedHour,
          daily_limit: clampedDay,
          anti_burst_enabled: antiBurstEnabled,
          quick_security_secret: resolvedSecret,
          quick_security_enabled: resolvedQuickSecurityEnabled,
        },
        { onConflict: 'servicio_id' },
      )
      .select(
        'per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled, updated_at',
      )
      .maybeSingle();

    if (upsertErr && isMissingTrafficRuleColumnError(upsertErr)) {
      const legacyRes = await userClient
        .from('servicio_limites')
        .upsert(
          {
            servicio_id: cleanId,
            user_id: authUser.userId,
            per_minute_limit: clampedMinute,
            per_hour_limit: clampedHour,
            daily_limit: clampedDay,
          },
          { onConflict: 'servicio_id' },
        )
        .select('per_minute_limit, per_hour_limit, daily_limit, updated_at')
        .maybeSingle();
      upsertedRow = legacyRes.data
        ? {
            ...legacyRes.data,
            anti_burst_enabled: antiBurstEnabled,
            quick_security_secret: resolvedSecret,
            quick_security_enabled: resolvedQuickSecurityEnabled,
          }
        : null;
      upsertErr = legacyRes.error;
    }

    if (upsertErr) {
      if (!isMissingServicioLimitesError(upsertErr)) {
        console.error('[AccountActions] save traffic limits failed:', upsertErr.message);
        return {
          ok: false,
          status: 500,
          error: 'En estos momentos no podemos completar esta acción. Estamos en revisión, intenta más tarde.',
        };
      }
      // Graceful fallback to RAM if servicio_limites.sql hasn't been executed yet
    } else if (upsertedRow) {
      if (typeof upsertedRow.updated_at === 'string') {
        persistedUpdatedAt = upsertedRow.updated_at;
      }
      if (
        planTier !== 'free' &&
        typeof upsertedRow.quick_security_secret === 'string' &&
        upsertedRow.quick_security_secret.trim()
      ) {
        resolvedSecret = upsertedRow.quick_security_secret.trim();
      }
      if (planTier !== 'free' && typeof upsertedRow.quick_security_enabled === 'boolean') {
        resolvedQuickSecurityEnabled = upsertedRow.quick_security_enabled;
      }
    }
  }

  const rule = persistedUpdatedAt
    ? hydrateServiceTrafficLimitRuleFromDb({
        serviceId: cleanId,
        userId: authUser.userId,
        planTier,
        perMinuteLimit: clampedMinute,
        perHourLimit: clampedHour,
        dailyLimit: clampedDay,
        antiBurstEnabled,
        quickSecuritySecret: resolvedSecret,
        quickSecurityEnabled: resolvedQuickSecurityEnabled,
        updatedAt: persistedUpdatedAt,
      })
    : saveServiceTrafficLimitRule({
        serviceId: cleanId,
        userId: authUser.userId,
        planTier,
        perMinuteLimit: clampedMinute,
        perHourLimit: clampedHour,
        dailyLimit: clampedDay,
        antiBurstEnabled,
        quickSecuritySecret: resolvedSecret,
        quickSecurityEnabled: resolvedQuickSecurityEnabled,
      });

  invalidateServiceLimitHydrationCache(cleanId);
  invalidateCoreCatalogCache();

  return {
    ok: true,
    planTier,
    planLimits,
    rule,
  };
}

export async function rotateQuickSecuritySecretForUser(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      planLimits: PlanLimitsSpec;
      rule: ServiceTrafficLimitRule;
    }
  | { ok: false; status: number; error: string }
> {
  const cleanId = serviceId.trim();
  if (!cleanId) {
    return { ok: false, status: 400, error: 'Falta el identificador del servicio.' };
  }
  const owned = await verifyOwnedServiceId(authUser, cleanId);
  if (!owned) {
    return { ok: false, status: 404, error: 'Servicio no encontrado.' };
  }

  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  if (planTier === 'free') {
    return {
      ok: false,
      status: 403,
      error: 'Seguridad rápida es una función premium.',
    };
  }
  const planLimits = getPlanLimitsForTier(planTier);
  const existingMemoryRule = getServiceTrafficLimitRule(
    cleanId,
    authUser.userId,
    planTier,
  );
  const nextSecret = generateQuickSecuritySecret();
  let persistedRow: Record<string, unknown> | null = null;

  if (UUID_REGEX.test(cleanId)) {
    const userClient = createAuthenticatedUserClient(authUser.accessToken);
    if (!userClient) {
      return {
        ok: false,
        status: 500,
        error: 'Configuración de Supabase no disponible en el servidor.',
      };
    }

    const { data: existingRow, error: fetchErr } = await userClient
      .from('servicio_limites')
      .select('per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled')
      .eq('servicio_id', cleanId)
      .eq('user_id', authUser.userId)
      .maybeSingle();

    if (fetchErr && isMissingTrafficRuleColumnError(fetchErr)) {
      return {
        ok: false,
        status: 400,
        error:
          'Ejecuta el script servicio_limites.sql actualizado en Supabase para rotar la clave secreta.',
      };
    }
    if (fetchErr && !isMissingServicioLimitesError(fetchErr)) {
      return {
        ok: false,
        status: 500,
        error: sanitizePublicErrorMessage(
          fetchErr.message,
          'No se pudo consultar Seguridad rápida en este momento.',
        ),
      };
    }

    if (existingRow) {
      const { data: updatedRow, error: updateErr } = await userClient
        .from('servicio_limites')
        .update({
          quick_security_secret: nextSecret,
          quick_security_enabled: false,
        })
        .eq('servicio_id', cleanId)
        .eq('user_id', authUser.userId)
        .select(
          'per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled, updated_at',
        )
        .maybeSingle();

      if (updateErr) {
        if (!isMissingServicioLimitesError(updateErr)) {
          return {
            ok: false,
            status: 500,
            error: sanitizePublicErrorMessage(
              updateErr.message,
              'No se pudo rotar la clave secreta en este momento.',
            ),
          };
        }
      } else if (updatedRow) {
        persistedRow = updatedRow as Record<string, unknown>;
      }
    } else if (!fetchErr) {
      const { data: upsertedRow, error: upsertErr } = await userClient
        .from('servicio_limites')
        .upsert(
          {
            servicio_id: cleanId,
            user_id: authUser.userId,
            per_minute_limit: existingMemoryRule.perMinuteLimit,
            per_hour_limit: existingMemoryRule.perHourLimit,
            daily_limit: existingMemoryRule.dailyLimit,
            anti_burst_enabled: existingMemoryRule.antiBurstEnabled,
            quick_security_secret: nextSecret,
            quick_security_enabled: false,
          },
          { onConflict: 'servicio_id' },
        )
        .select(
          'per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled, updated_at',
        )
        .maybeSingle();

      if (upsertErr) {
        if (!isMissingServicioLimitesError(upsertErr)) {
          console.error('[AccountActions] rotate secret failed:', upsertErr.message);
          return {
            ok: false,
            status: 500,
            error: 'En estos momentos no podemos completar esta acción. Estamos en revisión, intenta más tarde.',
          };
        }
      } else if (upsertedRow) {
        persistedRow = upsertedRow as Record<string, unknown>;
      }
    }
  }

  const rule = persistedRow
    ? hydrateServiceTrafficLimitRuleFromDb({
        serviceId: cleanId,
        userId: authUser.userId,
        planTier,
        perMinuteLimit: Number(persistedRow.per_minute_limit),
        perHourLimit: Number(persistedRow.per_hour_limit),
        dailyLimit: Number(persistedRow.daily_limit),
        antiBurstEnabled: persistedRow.anti_burst_enabled === true,
        quickSecuritySecret:
          typeof persistedRow.quick_security_secret === 'string' &&
          persistedRow.quick_security_secret.trim()
            ? persistedRow.quick_security_secret.trim()
            : nextSecret,
        quickSecurityEnabled: persistedRow.quick_security_enabled === true,
        updatedAt:
          typeof persistedRow.updated_at === 'string'
            ? persistedRow.updated_at
            : '',
      })
    : saveServiceTrafficLimitRule({
        serviceId: cleanId,
        userId: authUser.userId,
        planTier,
        perMinuteLimit: existingMemoryRule.perMinuteLimit,
        perHourLimit: existingMemoryRule.perHourLimit,
        dailyLimit: existingMemoryRule.dailyLimit,
        antiBurstEnabled: existingMemoryRule.antiBurstEnabled,
        quickSecuritySecret: nextSecret,
        quickSecurityEnabled: false,
      });

  invalidateServiceLimitHydrationCache(cleanId);
  invalidateCoreCatalogCache();

  return {
    ok: true,
    planTier,
    planLimits,
    rule,
  };
}

export interface ServiceTrafficMetrics {
  serviceId: string;
  totalRequests: number;
  minuteRequests: number;
  hourlyRequests: number;
  dailyRequests: number;
  monthlyServiceRequests: number;
  accountMonthlyRequests: number;
  hasMonthCounter: boolean;
  hasCountersTable: boolean;
}

function isMissingTrafficMetricsRpcError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (
    error.code === 'PGRST202' ||
    error.code === 'PGRST205' ||
    error.code === '42883' ||
    error.code === '42P01'
  ) {
    return true;
  }
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('get_service_traffic_metrics') ||
    msg.includes('servicio_trafico_contadores')
  );
}

export async function getServiceTrafficMetricsForUser(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      planLimits: PlanLimitsSpec;
      metrics: ServiceTrafficMetrics;
    }
  | { ok: false; status: number; error: string }
> {
  const cleanId = serviceId.trim();
  if (!cleanId) {
    return { ok: false, status: 400, error: 'Falta el identificador del servicio.' };
  }
  const owned = await verifyOwnedServiceId(authUser, cleanId);
  if (!owned) {
    return { ok: false, status: 404, error: 'Servicio no encontrado.' };
  }

  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const planLimits = getPlanLimitsForTier(planTier);

  if (UUID_REGEX.test(cleanId)) {
    const userClient = createAuthenticatedUserClient(authUser.accessToken);
    if (userClient) {
      try {
        const utcMinuteKey = new Date().toISOString().slice(0, 16);
        const [rpcResult, minuteResult] = await Promise.all([
          userClient.rpc('get_service_traffic_metrics', {
            p_servicio_id: cleanId,
          }),
          userClient
            .from('servicio_trafico_contadores')
            .select('requests_count')
            .eq('servicio_id', cleanId)
            .eq('user_id', authUser.userId)
            .eq('window_type', 'minute')
            .eq('window_key', utcMinuteKey)
            .maybeSingle(),
        ]);

        const { data, error } = rpcResult;

        if (!error && data && typeof data === 'object') {
          const row = data as Record<string, unknown>;
          const minuteRowCount =
            !minuteResult.error &&
            typeof minuteResult.data?.requests_count === 'number' &&
            Number.isFinite(minuteResult.data.requests_count)
              ? Math.max(0, Math.trunc(minuteResult.data.requests_count))
              : 0;
          const rpcMinuteCount =
            typeof row.minute_requests === 'number' &&
            Number.isFinite(row.minute_requests)
              ? Math.max(0, Math.trunc(row.minute_requests))
              : minuteRowCount;

          return {
            ok: true,
            planTier,
            planLimits,
            metrics: {
              serviceId: cleanId,
              totalRequests:
                typeof row.total_requests === 'number' &&
                Number.isFinite(row.total_requests)
                  ? Math.max(0, Math.trunc(row.total_requests))
                  : 0,
              minuteRequests: rpcMinuteCount,
              hourlyRequests:
                typeof row.hourly_requests === 'number' &&
                Number.isFinite(row.hourly_requests)
                  ? Math.max(0, Math.trunc(row.hourly_requests))
                  : 0,
              dailyRequests:
                typeof row.daily_requests === 'number' &&
                Number.isFinite(row.daily_requests)
                  ? Math.max(0, Math.trunc(row.daily_requests))
                  : 0,
              monthlyServiceRequests:
                typeof row.monthly_service_requests === 'number' &&
                Number.isFinite(row.monthly_service_requests)
                  ? Math.max(0, Math.trunc(row.monthly_service_requests))
                  : 0,
              accountMonthlyRequests:
                typeof row.account_monthly_requests === 'number' &&
                Number.isFinite(row.account_monthly_requests)
                  ? Math.max(0, Math.trunc(row.account_monthly_requests))
                  : 0,
              hasMonthCounter: row.has_month_counter === true,
              hasCountersTable: true,
            },
          };
        }

        if (error && !isMissingTrafficMetricsRpcError(error)) {
          return {
            ok: false,
            status: 500,
            error: 'No se pudieron consultar las métricas de tráfico en Supabase.',
          };
        }
      } catch {
        // Fall through to in-memory snapshot if RPC not executed yet
      }
    }
  }

  const snapshot = readInMemoryServiceTrafficSnapshot(cleanId);
  return {
    ok: true,
    planTier,
    planLimits,
    metrics: {
      serviceId: cleanId,
      totalRequests: snapshot.monthlyServiceRequests,
      minuteRequests: snapshot.minuteRequests,
      hourlyRequests: snapshot.hourlyRequests,
      dailyRequests: snapshot.dailyRequests,
      monthlyServiceRequests: snapshot.monthlyServiceRequests,
      accountMonthlyRequests: snapshot.monthlyServiceRequests,
      hasMonthCounter: false,
      hasCountersTable: false,
    },
  };
}

export interface ServiceTrafficSuspendState {
  serviceId: string;
  isSuspended: boolean;
  suspendedUntil: string | null;
  remainingSeconds: number | null;
  suspendMessage: string;
  defaultMessage: string;
  sqlMigrationMissing?: boolean;
}

const MAX_SUSPEND_DURATION_SECONDS = 365 * 24 * 3600;

function computeRemainingSeconds(suspendedUntil: string | null): number | null {
  if (!suspendedUntil) return null;
  const untilMs = Date.parse(suspendedUntil);
  if (!Number.isFinite(untilMs)) return null;
  const diff = Math.ceil((untilMs - Date.now()) / 1000);
  return diff > 0 ? diff : null;
}

export async function getServiceTrafficSuspendForUser(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
): Promise<
  | { ok: true; suspend: ServiceTrafficSuspendState }
  | { ok: false; status: number; error: string }
> {
  const cleanId = serviceId.trim();
  if (!cleanId) {
    return { ok: false, status: 400, error: 'Falta el identificador del servicio.' };
  }
  const owned = await verifyOwnedServiceId(authUser, cleanId);
  if (!owned) {
    return { ok: false, status: 404, error: 'Servicio no encontrado.' };
  }

  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  let sqlMigrationMissing = false;

  if (UUID_REGEX.test(cleanId)) {
    const userClient = createAuthenticatedUserClient(authUser.accessToken);
    if (userClient) {
      try {
        const { data, error } = await userClient
          .from('servicio_limites')
          .select('is_suspended, suspended_until, suspend_message')
          .eq('servicio_id', cleanId)
          .eq('user_id', authUser.userId)
          .maybeSingle();

        if (error) {
          if (
            isMissingTrafficRuleColumnError(error) ||
            isMissingServicioLimitesError(error)
          ) {
            sqlMigrationMissing = true;
          } else {
            return {
              ok: false,
              status: 500,
              error: 'No se pudo consultar el estado de suspensión en Supabase.',
            };
          }
        } else {
          const rawSuspended = data?.is_suspended === true;
          const rawUntil =
            typeof data?.suspended_until === 'string' ? data.suspended_until : null;
          const rawMsg =
            typeof data?.suspend_message === 'string' ? data.suspend_message : '';

          const normalized = normalizeSuspensionState(
            rawSuspended,
            rawUntil,
            rawMsg,
          );

          if (rawSuspended && !normalized.isSuspended) {
            await userClient
              .from('servicio_limites')
              .update({
                is_suspended: false,
                suspended_until: null,
                suspend_message: '',
              })
              .eq('servicio_id', cleanId)
              .eq('user_id', authUser.userId);
            invalidateServiceLimitHydrationCache(cleanId);
          }

          syncServiceSuspensionFromDb({
            serviceId: cleanId,
            ...normalized,
          });

          return {
            ok: true,
            suspend: {
              serviceId: cleanId,
              isSuspended: normalized.isSuspended,
              suspendedUntil: normalized.suspendedUntil,
              remainingSeconds: computeRemainingSeconds(normalized.suspendedUntil),
              suspendMessage: normalized.suspendMessage,
              defaultMessage: DEFAULT_SUSPEND_MESSAGE,
            },
          };
        }
      } catch {
        // Fall through to in-memory rule below
      }
    }
  }

  const memRule = getServiceTrafficLimitRule(cleanId, authUser.userId, planTier);
  return {
    ok: true,
    suspend: {
      serviceId: cleanId,
      isSuspended: memRule.isSuspended,
      suspendedUntil: memRule.suspendedUntil,
      remainingSeconds: computeRemainingSeconds(memRule.suspendedUntil),
      suspendMessage: memRule.suspendMessage,
      defaultMessage: DEFAULT_SUSPEND_MESSAGE,
      ...(sqlMigrationMissing ? { sqlMigrationMissing: true } : {}),
    },
  };
}

export async function saveServiceTrafficSuspendForUser(
  authUser: AuthenticatedRequestUser,
  input: {
    serviceId: string;
    isSuspended: boolean;
    autoResumeEnabled?: boolean;
    durationSeconds?: number | null;
    customMessageEnabled?: boolean;
    suspendMessage?: string;
    preserveTimer?: boolean;
    preserveMessage?: boolean;
  },
): Promise<
  | { ok: true; suspend: ServiceTrafficSuspendState }
  | { ok: false; status: number; error: string }
> {
  const cleanId = input.serviceId.trim();
  if (!cleanId) {
    return { ok: false, status: 400, error: 'Falta el identificador del servicio.' };
  }
  const owned = await verifyOwnedServiceId(authUser, cleanId);
  if (!owned) {
    return { ok: false, status: 404, error: 'Servicio no encontrado.' };
  }

  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const existingMemoryRule = getServiceTrafficLimitRule(
    cleanId,
    authUser.userId,
    planTier,
  );

  let validDurationSeconds: number | null = null;
  if (input.isSuspended && input.autoResumeEnabled === true) {
    const rawDur =
      typeof input.durationSeconds === 'number'
        ? input.durationSeconds
        : Number(input.durationSeconds);
    if (!Number.isFinite(rawDur) || Math.trunc(rawDur) < 1) {
      return {
        ok: false,
        status: 400,
        error: 'Indica una duración válida mayor a 0 segundos para la reactivación automática.',
      };
    }
    validDurationSeconds = Math.min(
      MAX_SUSPEND_DURATION_SECONDS,
      Math.trunc(rawDur),
    );
  }

  let currentDbNormalized = normalizeSuspensionState(
    existingMemoryRule.isSuspended,
    existingMemoryRule.suspendedUntil,
    existingMemoryRule.suspendMessage,
  );
  let resolvedMinute = existingMemoryRule.perMinuteLimit;
  let resolvedHour = existingMemoryRule.perHourLimit;
  let resolvedDay = existingMemoryRule.dailyLimit;
  let resolvedAntiBurst = existingMemoryRule.antiBurstEnabled;
  let resolvedSecret = existingMemoryRule.quickSecuritySecret;
  let resolvedQuickSecurityEnabled = existingMemoryRule.quickSecurityEnabled;
  let sqlMigrationMissing = false;

  const userClient = UUID_REGEX.test(cleanId)
    ? createAuthenticatedUserClient(authUser.accessToken)
    : null;

  if (userClient) {
    const { data: existingRow, error: fetchErr } = await userClient
      .from('servicio_limites')
      .select(
        'per_minute_limit, per_hour_limit, daily_limit, anti_burst_enabled, quick_security_secret, quick_security_enabled, is_suspended, suspended_until, suspend_message',
      )
      .eq('servicio_id', cleanId)
      .eq('user_id', authUser.userId)
      .maybeSingle();

    if (fetchErr) {
      if (
        isMissingTrafficRuleColumnError(fetchErr) ||
        isMissingServicioLimitesError(fetchErr)
      ) {
        sqlMigrationMissing = true;
      } else {
        return {
          ok: false,
          status: 500,
          error: sanitizePublicErrorMessage(
            fetchErr.message,
            'No se pudo consultar la configuración de suspensión.',
          ),
        };
      }
    } else if (existingRow) {
      if (typeof existingRow.per_minute_limit === 'number') {
        resolvedMinute = existingRow.per_minute_limit;
      }
      if (typeof existingRow.per_hour_limit === 'number') {
        resolvedHour = existingRow.per_hour_limit;
      }
      if (typeof existingRow.daily_limit === 'number') {
        resolvedDay = existingRow.daily_limit;
      }
      if (typeof existingRow.anti_burst_enabled === 'boolean') {
        resolvedAntiBurst = existingRow.anti_burst_enabled;
      }
      if (
        typeof existingRow.quick_security_secret === 'string' &&
        existingRow.quick_security_secret.trim()
      ) {
        resolvedSecret = existingRow.quick_security_secret.trim();
      }
      if (typeof existingRow.quick_security_enabled === 'boolean') {
        resolvedQuickSecurityEnabled = existingRow.quick_security_enabled;
      }
      currentDbNormalized = normalizeSuspensionState(
        existingRow.is_suspended === true,
        typeof existingRow.suspended_until === 'string'
          ? existingRow.suspended_until
          : null,
        typeof existingRow.suspend_message === 'string'
          ? existingRow.suspend_message
          : '',
      );
    }
  }

  let nextIsSuspended = false;
  let nextSuspendedUntil: string | null = null;
  let nextSuspendMessage = '';

  if (input.isSuspended) {
    nextIsSuspended = true;
    if (input.autoResumeEnabled === true && validDurationSeconds !== null) {
      nextSuspendedUntil = new Date(
        Date.now() + validDurationSeconds * 1000,
      ).toISOString();
    } else if (input.autoResumeEnabled === false) {
      nextSuspendedUntil = null;
    } else if (input.preserveTimer) {
      nextSuspendedUntil = currentDbNormalized.suspendedUntil;
    }

    if (input.customMessageEnabled === true) {
      nextSuspendMessage = (input.suspendMessage || '').trim().slice(0, 280);
    } else if (input.customMessageEnabled === false) {
      nextSuspendMessage = '';
    } else if (input.preserveMessage) {
      nextSuspendMessage = currentDbNormalized.suspendMessage;
    }
  }

  let finalNormalized = normalizeSuspensionState(
    nextIsSuspended,
    nextSuspendedUntil,
    nextSuspendMessage,
  );

  if (userClient && !sqlMigrationMissing) {
    const { data: upsertedRow, error: upsertErr } = await userClient
      .from('servicio_limites')
      .upsert(
        {
          servicio_id: cleanId,
          user_id: authUser.userId,
          per_minute_limit: resolvedMinute,
          per_hour_limit: resolvedHour,
          daily_limit: resolvedDay,
          anti_burst_enabled: resolvedAntiBurst,
          quick_security_secret: resolvedSecret,
          quick_security_enabled: resolvedQuickSecurityEnabled,
          is_suspended: nextIsSuspended,
          suspended_until: nextSuspendedUntil,
          suspend_message: nextSuspendMessage,
        },
        { onConflict: 'servicio_id' },
      )
      .select('is_suspended, suspended_until, suspend_message')
      .maybeSingle();

    if (upsertErr) {
      if (
        isMissingTrafficRuleColumnError(upsertErr) ||
        isMissingServicioLimitesError(upsertErr)
      ) {
        sqlMigrationMissing = true;
      } else {
        console.error('[AccountActions] update suspension failed:', upsertErr.message);
        return {
          ok: false,
          status: 500,
          error: 'En estos momentos no podemos completar esta acción. Estamos en revisión, intenta más tarde.',
        };
      }
    } else if (upsertedRow) {
      finalNormalized = normalizeSuspensionState(
        upsertedRow.is_suspended === true,
        typeof upsertedRow.suspended_until === 'string'
          ? upsertedRow.suspended_until
          : null,
        typeof upsertedRow.suspend_message === 'string'
          ? upsertedRow.suspend_message
          : '',
      );
    }
  }

  saveServiceTrafficLimitRule({
    serviceId: cleanId,
    userId: authUser.userId,
    planTier,
    perMinuteLimit: resolvedMinute,
    perHourLimit: resolvedHour,
    dailyLimit: resolvedDay,
    antiBurstEnabled: resolvedAntiBurst,
    quickSecuritySecret: resolvedSecret,
    quickSecurityEnabled: resolvedQuickSecurityEnabled,
    isSuspended: finalNormalized.isSuspended,
    suspendedUntil: finalNormalized.suspendedUntil,
    suspendMessage: finalNormalized.suspendMessage,
  });
  syncServiceSuspensionFromDb({
    serviceId: cleanId,
    isSuspended: finalNormalized.isSuspended,
    suspendedUntil: finalNormalized.suspendedUntil,
    suspendMessage: finalNormalized.suspendMessage,
  });

  invalidateServiceLimitHydrationCache(cleanId);
  invalidateCoreCatalogCache();

  return {
    ok: true,
    suspend: {
      serviceId: cleanId,
      isSuspended: finalNormalized.isSuspended,
      suspendedUntil: finalNormalized.suspendedUntil,
      remainingSeconds: computeRemainingSeconds(finalNormalized.suspendedUntil),
      suspendMessage: finalNormalized.suspendMessage,
      defaultMessage: DEFAULT_SUSPEND_MESSAGE,
      ...(sqlMigrationMissing ? { sqlMigrationMissing: true } : {}),
    },
  };
}
