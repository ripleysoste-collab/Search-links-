import crypto from 'node:crypto';
import { clearAccountQuotaSyncCache } from './accountActions.ts';
import {
  clearUserVerificationCacheByUserId,
  isAdminTestEmail,
  registerUserPlanTier,
  resolveUserPlanTier,
  type AuthenticatedRequestUser,
  type PlanTier,
} from './planLimits.ts';
import {
  getSupabaseAdminClient,
  invalidateUserServiceRuntimeCaches,
} from './supabaseServer.ts';
import { pushBillingNotification } from './serverNotificationsFeed.ts';
import { sanitizePublicErrorMessage } from './errorSanitizer.ts';

export type PaddleEnvironment = 'sandbox' | 'production';
export type PaidPlanCardId = 'plus' | 'plusMax' | 'pro' | 'proMax';
export type PaidPlanTier = Exclude<PlanTier, 'free'>;

export interface BillingConfigPublic {
  configured: boolean;
  serverSyncConfigured: boolean;
  webhookConfigured: boolean;
  environment: PaddleEnvironment;
  clientToken: string | null;
  prices: Record<PaidPlanCardId, string | null>;
  missingKeys: string[];
}

export interface UserBillingMetadata {
  provider: 'paddle';
  environment: PaddleEnvironment;
  customerId?: string | null;
  subscriptionId?: string | null;
  transactionId?: string | null;
  priceId?: string | null;
  status?: string | null;
  scheduledCancelAt?: string | null;
  scheduledPlanTier?: PaidPlanTier | null;
  scheduledPriceId?: string | null;
  scheduledEffectiveAt?: string | null;
  currentPeriodEnd?: string | null;
  updatedAt: string;
}

const PAID_CARD_TO_TIER: Record<PaidPlanCardId, PaidPlanTier> = {
  plus: 'plus',
  plusMax: 'plus_max',
  pro: 'pro',
  proMax: 'pro_max',
};

const TIER_TO_CARD_ID: Record<PaidPlanTier, PaidPlanCardId> = {
  plus: 'plus',
  plus_max: 'plusMax',
  pro: 'pro',
  pro_max: 'proMax',
};

export const PLAN_TIER_RANK: Record<PlanTier, number> = {
  free: 0,
  plus: 1,
  plus_max: 2,
  pro: 3,
  pro_max: 4,
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PADDLE_TXN_REGEX = /^txn_[a-z0-9]{10,64}$/i;
const PADDLE_SUB_REGEX = /^sub_[a-z0-9]{6,64}$/i;
const PADDLE_CTM_REGEX = /^ctm_[a-z0-9]{6,64}$/i;
const WEBHOOK_MAX_AGE_SECONDS = 300;

function cleanEnv(val?: string | null): string {
  return (val || '').trim();
}

export function getPaddleEnvironment(): PaddleEnvironment {
  const raw = cleanEnv(process.env.PADDLE_ENV).toLowerCase();
  if (raw === 'production' || raw === 'live') {
    return 'production';
  }
  return 'sandbox';
}

function getPaddleApiBaseUrl(env: PaddleEnvironment): string {
  return env === 'production'
    ? 'https://api.paddle.com'
    : 'https://sandbox-api.paddle.com';
}

function getConfiguredPriceMap(): Record<PaidPlanCardId, string | null> {
  return {
    plus: cleanEnv(process.env.PADDLE_PRICE_ID_PLUS) || null,
    plusMax: cleanEnv(process.env.PADDLE_PRICE_ID_PLUS_MAX) || null,
    pro: cleanEnv(process.env.PADDLE_PRICE_ID_PRO) || null,
    proMax: cleanEnv(process.env.PADDLE_PRICE_ID_PRO_MAX) || null,
  };
}

export function resolvePlanTierFromPriceId(
  priceId?: string | null,
): PaidPlanTier | null {
  const cleanPriceId = cleanEnv(priceId);
  if (!cleanPriceId) return null;
  const prices = getConfiguredPriceMap();
  for (const [cardId, configuredId] of Object.entries(prices) as Array<
    [PaidPlanCardId, string | null]
  >) {
    if (configuredId && configuredId === cleanPriceId) {
      return PAID_CARD_TO_TIER[cardId];
    }
  }
  return null;
}

function normalizeCustomPlanTier(raw?: unknown): PaidPlanTier | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase();
  if (clean === 'plus') return 'plus';
  if (clean === 'plus_max' || clean === 'plusmax' || clean === 'plus+') {
    return 'plus_max';
  }
  if (clean === 'pro') return 'pro';
  if (clean === 'pro_max' || clean === 'promax' || clean === 'pro+') {
    return 'pro_max';
  }
  return null;
}

export function getPublicBillingConfig(): BillingConfigPublic {
  const environment = getPaddleEnvironment();
  const clientToken = cleanEnv(process.env.PADDLE_CLIENT_TOKEN) || null;
  const apiKey = cleanEnv(process.env.PADDLE_API_KEY);
  const webhookSecret = cleanEnv(process.env.PADDLE_WEBHOOK_SECRET);
  const prices = getConfiguredPriceMap();

  const missingKeys: string[] = [];
  if (!clientToken) missingKeys.push('PADDLE_CLIENT_TOKEN');
  if (!prices.plus) missingKeys.push('PADDLE_PRICE_ID_PLUS');
  if (!prices.plusMax) missingKeys.push('PADDLE_PRICE_ID_PLUS_MAX');
  if (!prices.pro) missingKeys.push('PADDLE_PRICE_ID_PRO');
  if (!prices.proMax) missingKeys.push('PADDLE_PRICE_ID_PRO_MAX');

  const hasAnyPrice = Boolean(
    prices.plus || prices.plusMax || prices.pro || prices.proMax,
  );

  return {
    configured: Boolean(clientToken && hasAnyPrice),
    serverSyncConfigured: Boolean(apiKey),
    webhookConfigured: Boolean(webhookSecret),
    environment,
    clientToken,
    prices,
    missingKeys,
  };
}

export function isValidPaidPlanCardId(value: unknown): value is PaidPlanCardId {
  return (
    value === 'plus' ||
    value === 'plusMax' ||
    value === 'pro' ||
    value === 'proMax'
  );
}

interface PaddleLineItemLike {
  price_id?: string | null;
  price?: { id?: string | null } | null;
  quantity?: number;
  totals?: {
    total?: string | null;
    subtotal?: string | null;
  } | null;
}

interface PaddleApiSubscription {
  id?: string;
  status?: string;
  customer_id?: string | null;
  custom_data?: Record<string, unknown> | null;
  scheduled_change?: {
    action?: string | null;
    effective_at?: string | null;
    resume_at?: string | null;
  } | null;
  current_billing_period?: {
    starts_at?: string | null;
    ends_at?: string | null;
  } | null;
  items?: PaddleLineItemLike[];
}

interface PaddleApiSubscriptionPreview {
  immediate_transaction?: {
    details?: {
      totals?: {
        total?: string | null;
        grand_total?: string | null;
        credit?: string | null;
        balance?: string | null;
        currency_code?: string | null;
      } | null;
    } | null;
  } | null;
  next_transaction?: {
    billing_period?: {
      starts_at?: string | null;
      ends_at?: string | null;
    } | null;
    details?: {
      totals?: {
        total?: string | null;
        grand_total?: string | null;
        currency_code?: string | null;
      } | null;
    } | null;
  } | null;
  current_billing_period?: {
    ends_at?: string | null;
  } | null;
}

interface PaddleApiErrorShape {
  error?: {
    type?: string;
    code?: string;
    detail?: string;
  };
}

interface PaddleApiAdjustment {
  id?: string;
  action?: string | null;
  type?: string | null;
  status?: string | null;
  reason?: string | null;
  customer_id?: string | null;
  subscription_id?: string | null;
  transaction_id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

function isRefundOrDisputeAction(action?: string | null): boolean {
  const normalized = (action || '').trim().toLowerCase();
  return (
    normalized === 'refund' ||
    normalized === 'chargeback' ||
    normalized === 'chargeback_warning'
  );
}

function isBlockingAdjustmentStatus(status?: string | null): boolean {
  const normalized = (status || '').trim().toLowerCase();
  return normalized === 'pending_approval' || normalized === 'approved';
}

function isRefundPendingBillingStatus(billingMeta?: Record<string, unknown> | null): boolean {
  const status =
    typeof billingMeta?.status === 'string'
      ? billingMeta.status.trim().toLowerCase()
      : '';
  return status === 'refund_pending';
}

async function fetchAdjustmentsForBillingScope(scope: {
  subscriptionId?: string | null;
  transactionId?: string | null;
  timeoutMs?: number;
}): Promise<PaddleApiAdjustment[]> {
  if (!cleanEnv(process.env.PADDLE_API_KEY)) {
    return [];
  }
  const cleanSubId =
    typeof scope.subscriptionId === 'string' && PADDLE_SUB_REGEX.test(scope.subscriptionId.trim())
      ? scope.subscriptionId.trim()
      : '';
  const cleanTxnId =
    typeof scope.transactionId === 'string' && PADDLE_TXN_REGEX.test(scope.transactionId.trim())
      ? scope.transactionId.trim()
      : '';

  const collected: PaddleApiAdjustment[] = [];
  const seenIds = new Set<string>();

  if (cleanSubId) {
    const subAdjRes = await paddleApiRequest<PaddleApiAdjustment[]>({
      method: 'GET',
      path: `/adjustments?subscription_id=${encodeURIComponent(cleanSubId)}&per_page=20`,
      timeoutMs: scope.timeoutMs ?? 8000,
    });
    if (subAdjRes.ok && Array.isArray(subAdjRes.data)) {
      for (const adj of subAdjRes.data) {
        const key = (adj?.id || '').trim() || `${adj?.transaction_id}:${adj?.action}:${adj?.created_at}`;
        if (!seenIds.has(key)) {
          seenIds.add(key);
          collected.push(adj);
        }
      }
    }
  }

  if (cleanTxnId && collected.length === 0) {
    const txnAdjRes = await paddleApiRequest<PaddleApiAdjustment[]>({
      method: 'GET',
      path: `/adjustments?transaction_id=${encodeURIComponent(cleanTxnId)}&per_page=20`,
      timeoutMs: scope.timeoutMs ?? 8000,
    });
    if (txnAdjRes.ok && Array.isArray(txnAdjRes.data)) {
      for (const adj of txnAdjRes.data) {
        const key = (adj?.id || '').trim() || `${adj?.transaction_id}:${adj?.action}:${adj?.created_at}`;
        if (!seenIds.has(key)) {
          seenIds.add(key);
          collected.push(adj);
        }
      }
    }
  }

  return collected;
}

function pickHighestPriorityBlockingAdjustment(
  adjustments: PaddleApiAdjustment[],
): PaddleApiAdjustment | null {
  let pendingCandidate: PaddleApiAdjustment | null = null;
  for (const adj of adjustments) {
    if (!adj || !isRefundOrDisputeAction(adj.action)) continue;
    const status = (adj.status || '').trim().toLowerCase();
    if (status === 'approved') {
      return adj;
    }
    if (status === 'pending_approval' && !pendingCandidate) {
      pendingCandidate = adj;
    }
  }
  return pendingCandidate;
}

async function cancelPaddleSubscriptionImmediatelyWithResult(
  subscriptionId: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!cleanEnv(process.env.PADDLE_API_KEY) || !PADDLE_SUB_REGEX.test(subscriptionId)) {
    return { ok: true };
  }
  const subCheck = await paddleApiRequest<PaddleApiSubscription>({
    method: 'GET',
    path: `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    timeoutMs: 8000,
  });
  if (!subCheck.ok) {
    if (subCheck.status === 404) {
      return { ok: true };
    }
    return { ok: false, status: subCheck.status, error: subCheck.error };
  }

  const subStatus = (subCheck.data.status || '').trim().toLowerCase();
  if (subStatus === 'canceled') {
    return { ok: true };
  }

  if (subCheck.data.scheduled_change) {
    const clearRes = await paddleApiRequest<PaddleApiSubscription>({
      method: 'PATCH',
      path: `/subscriptions/${encodeURIComponent(subscriptionId)}`,
      body: { scheduled_change: null },
      timeoutMs: 8000,
    });
    if (!clearRes.ok && clearRes.status !== 404) {
      return { ok: false, status: clearRes.status, error: clearRes.error };
    }
  }

  const cancelRes = await paddleApiRequest<PaddleApiSubscription>({
    method: 'POST',
    path: `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
    body: { effective_from: 'immediately' },
    timeoutMs: 8000,
  });
  if (!cancelRes.ok && cancelRes.status !== 404) {
    return { ok: false, status: cancelRes.status, error: cancelRes.error };
  }
  return { ok: true };
}

async function cancelPaddleSubscriptionImmediatelyIfActive(
  subscriptionId: string,
): Promise<void> {
  await cancelPaddleSubscriptionImmediatelyWithResult(subscriptionId);
}

async function schedulePaddleSubscriptionCancelAtPeriodEndById(
  subscriptionId: string,
): Promise<
  | {
      ok: true;
      scheduledCancelAt: string | null;
      currentPeriodEnd: string | null;
      subscription: PaddleApiSubscription;
    }
  | { ok: false; status: number; error: string }
> {
  if (!cleanEnv(process.env.PADDLE_API_KEY) || !PADDLE_SUB_REGEX.test(subscriptionId)) {
    return {
      ok: false,
      status: 503,
      error: 'Falta configurar PADDLE_API_KEY o la suscripción no es válida.',
    };
  }

  const subCheck = await paddleApiRequest<PaddleApiSubscription>({
    method: 'GET',
    path: `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    timeoutMs: 10_000,
  });
  if (!subCheck.ok) {
    return { ok: false, status: subCheck.status, error: subCheck.error };
  }

  const sub = subCheck.data;
  const subStatus = (sub.status || '').trim().toLowerCase();
  if (subStatus === 'canceled' || subStatus === 'paused') {
    return {
      ok: true,
      scheduledCancelAt: null,
      currentPeriodEnd: sub.current_billing_period?.ends_at ?? null,
      subscription: sub,
    };
  }

  let updatedSub: PaddleApiSubscription = sub;
  if (sub.scheduled_change?.action !== 'cancel') {
    if (sub.scheduled_change) {
      const clearRes = await paddleApiRequest<PaddleApiSubscription>({
        method: 'PATCH',
        path: `/subscriptions/${encodeURIComponent(subscriptionId)}`,
        body: { scheduled_change: null },
        timeoutMs: 10_000,
      });
      if (!clearRes.ok) {
        return { ok: false, status: clearRes.status, error: clearRes.error };
      }
    }

    const cancelRes = await paddleApiRequest<PaddleApiSubscription>({
      method: 'POST',
      path: `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
      body: { effective_from: 'next_billing_period' },
      timeoutMs: 10_000,
    });
    if (!cancelRes.ok) {
      return { ok: false, status: cancelRes.status, error: cancelRes.error };
    }
    updatedSub = cancelRes.data;
  }

  const periodEnd =
    updatedSub.current_billing_period?.ends_at ??
    sub.current_billing_period?.ends_at ??
    null;
  const cancelAt =
    (updatedSub.scheduled_change?.effective_at &&
    updatedSub.scheduled_change.effective_at !== 'next_billing_period'
      ? updatedSub.scheduled_change.effective_at
      : null) ?? periodEnd;

  return {
    ok: true,
    scheduledCancelAt: cancelAt,
    currentPeriodEnd: periodEnd,
    subscription: updatedSub,
  };
}

export async function cancelAllPaddleSubscriptionsForDeletedAccount(
  authUser: AuthenticatedRequestUser,
): Promise<
  | { ok: true; canceledSubscriptionIds: string[] }
  | { ok: false; status: number; error: string }
> {
  let latestMeta = authUser.appMetadata;
  const admin = getSupabaseAdminClient();
  if (admin) {
    try {
      const { data: userRes } = await admin.auth.admin.getUserById(authUser.userId);
      if (userRes?.user?.app_metadata && typeof userRes.user.app_metadata === 'object') {
        latestMeta = userRes.user.app_metadata as Record<string, unknown>;
      }
    } catch {
      // Keep token-verified metadata cleanly
    }
  }

  const billingMeta =
    latestMeta?.billing && typeof latestMeta.billing === 'object'
      ? (latestMeta.billing as Record<string, unknown>)
      : null;

  const storedSubId =
    typeof billingMeta?.subscriptionId === 'string' &&
    PADDLE_SUB_REGEX.test(billingMeta.subscriptionId.trim())
      ? billingMeta.subscriptionId.trim()
      : '';
  const storedCustomerId =
    typeof billingMeta?.customerId === 'string' &&
    PADDLE_CTM_REGEX.test(billingMeta.customerId.trim())
      ? billingMeta.customerId.trim()
      : '';
  const storedStatus =
    typeof billingMeta?.status === 'string'
      ? billingMeta.status.trim().toLowerCase()
      : '';
  const storedEnv =
    typeof billingMeta?.environment === 'string'
      ? billingMeta.environment.trim().toLowerCase()
      : '';
  const currentEnv = getPaddleEnvironment();
  const resolvedTier = resolveUserPlanTier(authUser.email, latestMeta);
  const normalizedEmail = (authUser.email || '').trim().toLowerCase();

  if (storedEnv && storedEnv !== currentEnv) {
    return { ok: true, canceledSubscriptionIds: [] };
  }

  if (!cleanEnv(process.env.PADDLE_API_KEY)) {
    if (
      resolvedTier !== 'free' ||
      storedStatus === 'active' ||
      storedStatus === 'trialing' ||
      storedStatus === 'past_due'
    ) {
      return {
        ok: false,
        status: 503,
        error:
          'No se pudo cancelar tu suscripción activa porque la pasarela de pagos no está configurada en el servidor.',
      };
    }
    return { ok: true, canceledSubscriptionIds: [] };
  }

  const targetSubIds = new Set<string>();
  const targetCustomerIds = new Set<string>();
  if (storedCustomerId) {
    targetCustomerIds.add(storedCustomerId);
  }

  if (!storedCustomerId && normalizedEmail) {
    const ctmListRes = await paddleApiRequest<
      Array<{ id?: string; email?: string | null; status?: string | null }>
    >({
      method: 'GET',
      path: `/customers?email=${encodeURIComponent(normalizedEmail)}&per_page=10`,
      timeoutMs: 8000,
    });
    if (!ctmListRes.ok) {
      if (resolvedTier !== 'free' || Boolean(storedSubId)) {
        return {
          ok: false,
          status: ctmListRes.status,
          error:
            'No se pudo verificar tu estado de facturación en Paddle antes de eliminar la cuenta. Intenta de nuevo en unos segundos.',
        };
      }
    } else if (Array.isArray(ctmListRes.data)) {
      for (const ctm of ctmListRes.data) {
        const ctmId = typeof ctm?.id === 'string' ? ctm.id.trim() : '';
        const ctmEmail =
          typeof ctm?.email === 'string' ? ctm.email.trim().toLowerCase() : '';
        if (ctmId && PADDLE_CTM_REGEX.test(ctmId) && ctmEmail === normalizedEmail) {
          targetCustomerIds.add(ctmId);
        }
      }
    }
  }

  if (!storedSubId && targetCustomerIds.size === 0) {
    return { ok: true, canceledSubscriptionIds: [] };
  }

  if (storedSubId) {
    const subRes = await paddleApiRequest<PaddleApiSubscription>({
      method: 'GET',
      path: `/subscriptions/${encodeURIComponent(storedSubId)}`,
      timeoutMs: 8000,
    });
    if (!subRes.ok) {
      if (subRes.status !== 404) {
        return {
          ok: false,
          status: subRes.status,
          error:
            'No se pudo verificar tu suscripción activa antes de eliminar la cuenta. Intenta de nuevo en unos segundos.',
        };
      }
    } else {
      const subOwnerId =
        typeof subRes.data.custom_data?.user_id === 'string'
          ? subRes.data.custom_data.user_id.trim()
          : '';
      const customerMatches =
        Boolean(subRes.data.customer_id) &&
        targetCustomerIds.has(subRes.data.customer_id as string);
      const ownedByUser =
        !subOwnerId || subOwnerId === authUser.userId || customerMatches;
      const subStatus = (subRes.data.status || '').trim().toLowerCase();
      if (ownedByUser && subStatus !== 'canceled') {
        targetSubIds.add(subRes.data.id || storedSubId);
      }
    }
  }

  for (const customerId of targetCustomerIds) {
    const listRes = await paddleApiRequest<PaddleApiSubscription[]>({
      method: 'GET',
      path: `/subscriptions?customer_id=${encodeURIComponent(customerId)}&status=active,trialing,past_due,paused`,
      timeoutMs: 8000,
    });
    if (!listRes.ok) {
      if (listRes.status !== 404) {
        return {
          ok: false,
          status: listRes.status,
          error:
            'No se pudo verificar tus suscripciones activas antes de eliminar la cuenta. Intenta de nuevo en unos segundos.',
        };
      }
    } else if (Array.isArray(listRes.data)) {
      for (const sub of listRes.data) {
        if (!sub?.id) continue;
        const ownerId =
          typeof sub.custom_data?.user_id === 'string'
            ? sub.custom_data.user_id.trim()
            : '';
        const ownedByUser =
          !ownerId ||
          ownerId === authUser.userId ||
          targetCustomerIds.has(sub.customer_id || '');
        const subStatus = (sub.status || '').trim().toLowerCase();
        if (ownedByUser && subStatus !== 'canceled') {
          targetSubIds.add(sub.id);
        }
      }
    }
  }

  const canceledSubscriptionIds: string[] = [];
  for (const subId of targetSubIds) {
    const cancelRes = await cancelPaddleSubscriptionImmediatelyWithResult(subId);
    if (!cancelRes.ok) {
      return {
        ok: false,
        status: cancelRes.status,
        error:
          'No se pudo cancelar tu suscripción activa en Paddle. Por seguridad, no eliminamos tu cuenta para evitar cobros futuros; inténtalo de nuevo o revisa Facturación.',
      };
    }
    canceledSubscriptionIds.push(subId);
  }

  return { ok: true, canceledSubscriptionIds };
}

function getPriceIdForPaidTier(tier: PaidPlanTier): string | null {
  const prices = getConfiguredPriceMap();
  return prices[TIER_TO_CARD_ID[tier]] ?? null;
}

function parseMinorUnitsAmount(raw?: string | null): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
}

function extractItemPriceId(item?: PaddleLineItemLike | null): string | null {
  const raw = item?.price?.id ?? item?.price_id ?? null;
  const clean = typeof raw === 'string' ? raw.trim() : '';
  return clean || null;
}

function resolvePriceAndTierFromPayload(payload: {
  items?: PaddleLineItemLike[];
  details?: { line_items?: PaddleLineItemLike[] | null } | null;
  custom_data?: Record<string, unknown> | null;
}): { priceId: string | null; paidTier: PaidPlanTier | null } {
  const candidates: Array<{ priceId: string; tier: PaidPlanTier; amount: number }> = [];

  const lineItems = Array.isArray(payload.details?.line_items)
    ? payload.details.line_items
    : [];
  for (const line of lineItems) {
    const pid = extractItemPriceId(line);
    if (!pid) continue;
    const tier = resolvePlanTierFromPriceId(pid);
    if (!tier) continue;
    const amount =
      parseMinorUnitsAmount(line.totals?.total ?? line.totals?.subtotal) ?? 0;
    candidates.push({ priceId: pid, tier, amount });
  }

  const positiveLineCandidates = candidates.filter((c) => c.amount > 0);
  if (positiveLineCandidates.length > 0) {
    positiveLineCandidates.sort(
      (a, b) => PLAN_TIER_RANK[b.tier] - PLAN_TIER_RANK[a.tier],
    );
    return {
      priceId: positiveLineCandidates[0].priceId,
      paidTier: positiveLineCandidates[0].tier,
    };
  }

  const itemCandidates: Array<{ priceId: string; tier: PaidPlanTier }> = [];
  let firstRawPriceId: string | null = null;
  for (const item of Array.isArray(payload.items) ? payload.items : []) {
    const pid = extractItemPriceId(item);
    if (!pid) continue;
    if (!firstRawPriceId) firstRawPriceId = pid;
    const tier = resolvePlanTierFromPriceId(pid);
    if (tier) {
      itemCandidates.push({ priceId: pid, tier });
    }
  }

  if (itemCandidates.length > 0) {
    itemCandidates.sort(
      (a, b) => PLAN_TIER_RANK[b.tier] - PLAN_TIER_RANK[a.tier],
    );
    return {
      priceId: itemCandidates[0].priceId,
      paidTier: itemCandidates[0].tier,
    };
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => PLAN_TIER_RANK[b.tier] - PLAN_TIER_RANK[a.tier]);
    return {
      priceId: candidates[0].priceId,
      paidTier: candidates[0].tier,
    };
  }

  return {
    priceId: firstRawPriceId,
    paidTier: normalizeCustomPlanTier(payload.custom_data?.plan_tier),
  };
}

function mapPaddleApiErrorMessage(
  status: number,
  errPayload?: PaddleApiErrorShape | null,
): string {
  const code = (errPayload?.error?.code || '').toLowerCase();
  const detail = (errPayload?.error?.detail || '').toLowerCase();
  if (
    status === 401 ||
    status === 403 ||
    code.includes('forbidden') ||
    code.includes('unauthorized') ||
    code.includes('permission') ||
    detail.includes('permission')
  ) {
    return 'La clave API de Paddle no tiene permisos de escritura habilitados para modificar suscripciones.';
  }
  if (
    status === 402 ||
    code.includes('payment') ||
    code.includes('card') ||
    code.includes('declined') ||
    detail.includes('payment')
  ) {
    return 'No se pudo completar el cobro inmediato con el método de pago guardado. Actualiza tu tarjeta en el portal de facturación e inténtalo de nuevo.';
  }
  if (
    code.includes('scheduled_change') ||
    code.includes('locked') ||
    detail.includes('scheduled change')
  ) {
    return 'La suscripción tenía un cambio programado pendiente que impidió actualizarla. Intenta de nuevo en unos segundos.';
  }
  if (code.includes('cancel') && detail.includes('cancel')) {
    return 'Esta suscripción ya tiene una cancelación programada o ya fue cancelada.';
  }
  if (status === 404) {
    return 'No se encontró la suscripción activa en Paddle.';
  }
  return 'No se pudo actualizar la suscripción en Paddle en este momento.';
}

async function paddleApiRequest<T>(options: {
  method: 'GET' | 'POST' | 'PATCH';
  path: string;
  body?: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; code?: string }
> {
  const apiKey = cleanEnv(process.env.PADDLE_API_KEY);
  const environment = getPaddleEnvironment();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'Falta configurar PADDLE_API_KEY en el servidor.',
    };
  }

  const baseUrl = getPaddleApiBaseUrl(environment);
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? 15_000,
  );

  try {
    const response = await fetch(`${baseUrl}${options.path}`, {
      method: options.method,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const parsed = (await response.json().catch(() => null)) as
      | ({ data?: T } & PaddleApiErrorShape)
      | null;

    if (!response.ok || !parsed?.data) {
      console.warn('[paddleBilling] API request failed', {
        method: options.method,
        path: options.path,
        status: response.status,
        code: parsed?.error?.code ?? null,
        detail: parsed?.error?.detail ?? null,
      });
      return {
        ok: false,
        status: response.status >= 400 && response.status < 500 ? response.status : 502,
        code: parsed?.error?.code,
        error: mapPaddleApiErrorMessage(response.status, parsed),
      };
    }

    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Error de conexión con la API de Paddle.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

function getBillingRecordFromUser(
  authUser: AuthenticatedRequestUser,
): Record<string, unknown> | null {
  return authUser.appMetadata?.billing &&
    typeof authUser.appMetadata.billing === 'object'
    ? (authUser.appMetadata.billing as Record<string, unknown>)
    : null;
}

function isSubscriptionLiveStatus(status?: string | null): boolean {
  const normalized = (status || '').trim().toLowerCase();
  return normalized === 'active' || normalized === 'trialing';
}

function resolveEffectiveCurrentPaidTier(
  authUser: AuthenticatedRequestUser,
  sub: PaddleApiSubscription,
): PaidPlanTier | null {
  const userPlanTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const billingMeta = getBillingRecordFromUser(authUser);
  const scheduledTier = normalizeCustomPlanTier(billingMeta?.scheduledPlanTier);
  const scheduledEffectiveAt =
    typeof billingMeta?.scheduledEffectiveAt === 'string'
      ? billingMeta.scheduledEffectiveAt
      : null;
  const { paidTier: subPriceTier } = resolvePriceAndTierFromPayload(sub);

  if (userPlanTier !== 'free') {
    if (
      scheduledTier &&
      scheduledEffectiveAt &&
      Number.isFinite(Date.parse(scheduledEffectiveAt)) &&
      Date.now() < Date.parse(scheduledEffectiveAt)
    ) {
      return userPlanTier;
    }
    if (subPriceTier && PLAN_TIER_RANK[userPlanTier] >= PLAN_TIER_RANK[subPriceTier]) {
      return userPlanTier;
    }
  }

  return subPriceTier ?? (userPlanTier !== 'free' ? userPlanTier : null);
}

async function resolveActivePaddleSubscriptionForUser(
  authUser: AuthenticatedRequestUser,
): Promise<PaddleApiSubscription | null> {
  if (!cleanEnv(process.env.PADDLE_API_KEY)) {
    return null;
  }

  const billingMeta = getBillingRecordFromUser(authUser);
  if (isRefundPendingBillingStatus(billingMeta)) {
    return null;
  }

  const storedEnv =
    typeof billingMeta?.environment === 'string'
      ? billingMeta.environment.trim().toLowerCase()
      : '';
  const currentEnv = getPaddleEnvironment();
  if (storedEnv && storedEnv !== currentEnv) {
    return null;
  }

  const storedSubId =
    typeof billingMeta?.subscriptionId === 'string'
      ? billingMeta.subscriptionId.trim()
      : '';
  const storedCustomerId =
    typeof billingMeta?.customerId === 'string'
      ? billingMeta.customerId.trim()
      : '';

  if (storedSubId && PADDLE_SUB_REGEX.test(storedSubId)) {
    const subRes = await paddleApiRequest<PaddleApiSubscription>({
      method: 'GET',
      path: `/subscriptions/${encodeURIComponent(storedSubId)}`,
    });
    if (subRes.ok && isSubscriptionLiveStatus(subRes.data.status)) {
      const subOwnerId =
        typeof subRes.data.custom_data?.user_id === 'string'
          ? subRes.data.custom_data.user_id.trim()
          : '';
      const customerMatches =
        Boolean(storedCustomerId) && subRes.data.customer_id === storedCustomerId;
      if (!subOwnerId || subOwnerId === authUser.userId || customerMatches) {
        return subRes.data;
      }
    }
  }

  if (storedCustomerId && PADDLE_CTM_REGEX.test(storedCustomerId)) {
    const listRes = await paddleApiRequest<PaddleApiSubscription[]>({
      method: 'GET',
      path: `/subscriptions?customer_id=${encodeURIComponent(storedCustomerId)}&status=active,trialing`,
    });
    if (listRes.ok && Array.isArray(listRes.data)) {
      const matched = listRes.data.find((sub) => {
        if (!sub?.id || !isSubscriptionLiveStatus(sub.status)) return false;
        const ownerId =
          typeof sub.custom_data?.user_id === 'string'
            ? sub.custom_data.user_id.trim()
            : '';
        return !ownerId || ownerId === authUser.userId || sub.customer_id === storedCustomerId;
      });
      if (matched) return matched;
    }
  }

  return null;
}

export async function createPaddleCheckoutIntent(
  authUser: AuthenticatedRequestUser,
  planCardId: PaidPlanCardId,
  options?: { autoRenew?: boolean },
): Promise<
  | {
      ok: true;
      environment: PaddleEnvironment;
      clientToken: string;
      priceId: string;
      planTier: PaidPlanTier;
      customerId: string | null;
      customerEmail: string;
      customData: {
        user_id: string;
        plan_tier: PaidPlanTier;
        auto_renew: 'true' | 'false';
      };
    }
  | {
      ok: false;
      status: number;
      notConfigured?: boolean;
      missingKeys?: string[];
      requiresSubscriptionChange?: boolean;
      changeMode?: 'upgrade' | 'downgrade' | 'already_active';
      currentPlanTier?: PlanTier;
      targetPlanTier?: PaidPlanTier;
      error: string;
    }
> {
  const config = getPublicBillingConfig();
  const priceId = config.prices[planCardId];
  const planTier = PAID_CARD_TO_TIER[planCardId];

  if (!config.clientToken || !priceId) {
    return {
      ok: false,
      status: 503,
      notConfigured: true,
      missingKeys: config.missingKeys,
      error:
        config.environment === 'production'
          ? 'La pasarela de pagos aún no tiene configuradas las variables de Paddle.'
          : 'La pasarela de prueba aún no tiene configuradas las variables de Paddle Sandbox.',
    };
  }

  const latestUser = await reconcilePaddleSubscriptionIfNeeded(authUser, {
    forceCheck: true,
  });
  const latestBilling = getBillingRecordFromUser(latestUser);
  if (isRefundPendingBillingStatus(latestBilling)) {
    return {
      ok: false,
      status: 409,
      error:
        'Tienes una solicitud de reembolso en revisión. Tu cuenta permanecerá en el Plan Gratuito mientras se resuelve.',
    };
  }

  const activeSub = await resolveActivePaddleSubscriptionForUser(latestUser);
  if (activeSub) {
    const currentTier =
      resolveEffectiveCurrentPaidTier(latestUser, activeSub) ??
      resolveUserPlanTier(latestUser.email, latestUser.appMetadata);
    const currentRank = PLAN_TIER_RANK[currentTier];
    const targetRank = PLAN_TIER_RANK[planTier];
    const changeMode =
      targetRank > currentRank
        ? 'upgrade'
        : targetRank < currentRank
          ? 'downgrade'
          : 'already_active';

    return {
      ok: false,
      status: 409,
      requiresSubscriptionChange: true,
      changeMode,
      currentPlanTier: currentTier,
      targetPlanTier: planTier,
      error:
        changeMode === 'already_active'
          ? 'Ya tienes una suscripción activa en este plan.'
          : 'Ya tienes una suscripción activa. Aplica el cambio sobre tu suscripción actual para evitar cobros duplicados.',
    };
  }

  let reusableCustomerId: string | null = null;
  const candidateCustomerId =
    typeof latestBilling?.customerId === 'string'
      ? latestBilling.customerId.trim()
      : '';
  const billingEnvironment =
    typeof latestBilling?.environment === 'string'
      ? latestBilling.environment.trim().toLowerCase()
      : '';

  if (
    candidateCustomerId &&
    PADDLE_CTM_REGEX.test(candidateCustomerId) &&
    (!billingEnvironment || billingEnvironment === config.environment)
  ) {
    if (cleanEnv(process.env.PADDLE_API_KEY)) {
      const ctmRes = await paddleApiRequest<{ id?: string; status?: string }>({
        method: 'GET',
        path: `/customers/${encodeURIComponent(candidateCustomerId)}`,
        timeoutMs: 5000,
      });
      if (ctmRes.ok && (ctmRes.data?.status || '').toLowerCase() !== 'archived') {
        reusableCustomerId = ctmRes.data?.id || candidateCustomerId;
      }
    } else {
      reusableCustomerId = candidateCustomerId;
    }
  }

  const autoRenew = options?.autoRenew !== false;

  return {
    ok: true,
    environment: config.environment,
    clientToken: config.clientToken,
    priceId,
    planTier,
    customerId: reusableCustomerId,
    customerEmail: authUser.email,
    customData: {
      user_id: authUser.userId,
      plan_tier: planTier,
      auto_renew: autoRenew ? 'true' : 'false',
    },
  };
}

async function applyUserBillingUpdate(input: {
  userId: string;
  nextPlanTier: PlanTier;
  billingPatch: Partial<UserBillingMetadata>;
}): Promise<{ ok: boolean; error?: string }> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY no configurado.' };
  }

  const { data: userRes, error: fetchError } =
    await admin.auth.admin.getUserById(input.userId);
  if (fetchError || !userRes?.user) {
    return {
      ok: false,
      error: fetchError?.message || 'Usuario no encontrado en Supabase.',
    };
  }

  const existingAppMeta =
    userRes.user.app_metadata && typeof userRes.user.app_metadata === 'object'
      ? (userRes.user.app_metadata as Record<string, unknown>)
      : {};
  const existingBilling =
    existingAppMeta.billing && typeof existingAppMeta.billing === 'object'
      ? (existingAppMeta.billing as Record<string, unknown>)
      : {};

  const nextBilling: UserBillingMetadata = {
    provider: 'paddle',
    environment:
      input.billingPatch.environment ??
      (existingBilling.environment === 'production' ? 'production' : 'sandbox'),
    customerId:
      input.billingPatch.customerId !== undefined
        ? input.billingPatch.customerId
        : typeof existingBilling.customerId === 'string'
          ? existingBilling.customerId
          : null,
    subscriptionId:
      input.billingPatch.subscriptionId !== undefined
        ? input.billingPatch.subscriptionId
        : typeof existingBilling.subscriptionId === 'string'
          ? existingBilling.subscriptionId
          : null,
    transactionId:
      input.billingPatch.transactionId !== undefined
        ? input.billingPatch.transactionId
        : typeof existingBilling.transactionId === 'string'
          ? existingBilling.transactionId
          : null,
    priceId:
      input.billingPatch.priceId !== undefined
        ? input.billingPatch.priceId
        : typeof existingBilling.priceId === 'string'
          ? existingBilling.priceId
          : null,
    status:
      input.billingPatch.status !== undefined
        ? input.billingPatch.status
        : typeof existingBilling.status === 'string'
          ? existingBilling.status
          : null,
    scheduledCancelAt:
      input.billingPatch.scheduledCancelAt !== undefined
        ? input.billingPatch.scheduledCancelAt
        : typeof existingBilling.scheduledCancelAt === 'string'
          ? existingBilling.scheduledCancelAt
          : null,
    scheduledPlanTier:
      input.billingPatch.scheduledPlanTier !== undefined
        ? input.billingPatch.scheduledPlanTier
        : normalizeCustomPlanTier(existingBilling.scheduledPlanTier),
    scheduledPriceId:
      input.billingPatch.scheduledPriceId !== undefined
        ? input.billingPatch.scheduledPriceId
        : typeof existingBilling.scheduledPriceId === 'string'
          ? existingBilling.scheduledPriceId
          : null,
    scheduledEffectiveAt:
      input.billingPatch.scheduledEffectiveAt !== undefined
        ? input.billingPatch.scheduledEffectiveAt
        : typeof existingBilling.scheduledEffectiveAt === 'string'
          ? existingBilling.scheduledEffectiveAt
          : null,
    currentPeriodEnd:
      input.billingPatch.currentPeriodEnd !== undefined
        ? input.billingPatch.currentPeriodEnd
        : typeof existingBilling.currentPeriodEnd === 'string'
          ? existingBilling.currentPeriodEnd
          : null,
    updatedAt: new Date().toISOString(),
  };

  const updatedAppMeta: Record<string, unknown> = {
    ...existingAppMeta,
    plan: input.nextPlanTier,
    tier: input.nextPlanTier,
    billing: nextBilling,
  };

  const { error: updateError } = await admin.auth.admin.updateUserById(
    input.userId,
    {
      app_metadata: updatedAppMeta,
    },
  );

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  clearUserVerificationCacheByUserId(input.userId);
  registerUserPlanTier(input.userId, input.nextPlanTier);
  clearAccountQuotaSyncCache(input.userId);
  await invalidateUserServiceRuntimeCaches(input.userId);

  try {
    await admin.rpc('sync_user_servicio_limites_for_plan', {
      p_user_id: input.userId,
    });
  } catch {
    // Non-fatal if RPC is not deployed yet
  }

  return { ok: true };
}

interface PaddleApiTransaction {
  id?: string;
  status?: string;
  customer_id?: string | null;
  subscription_id?: string | null;
  custom_data?: Record<string, unknown> | null;
  billing_period?: { ends_at?: string | null } | null;
  items?: PaddleLineItemLike[];
  details?: {
    line_items?: PaddleLineItemLike[] | null;
  } | null;
}

export async function verifyAndSyncPaddleTransaction(
  authUser: AuthenticatedRequestUser,
  transactionId: string,
  options?: { autoRenew?: boolean },
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      status: string;
      autoRenew: boolean;
      scheduledCancelAt: string | null;
      currentPeriodEnd: string | null;
      environment: PaddleEnvironment;
    }
  | {
      ok: false;
      status: number;
      error: string;
    }
> {
  const cleanTxnId = (transactionId || '').trim();
  if (!PADDLE_TXN_REGEX.test(cleanTxnId)) {
    return {
      ok: false,
      status: 400,
      error: 'Identificador de transacción inválido.',
    };
  }

  const apiKey = cleanEnv(process.env.PADDLE_API_KEY);
  const environment = getPaddleEnvironment();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error:
        'Falta configurar PADDLE_API_KEY en el servidor para verificar pagos.',
    };
  }

  const baseUrl = getPaddleApiBaseUrl(environment);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(
      `${baseUrl}/transactions/${encodeURIComponent(cleanTxnId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json',
        },
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      return {
        ok: false,
        status: response.status === 404 ? 404 : 502,
        error: 'No se pudo verificar la transacción en Paddle.',
      };
    }

    const payload = (await response.json()) as { data?: PaddleApiTransaction };
    const txn = payload?.data;
    if (!txn) {
      return {
        ok: false,
        status: 502,
        error: 'Respuesta vacía al verificar transacción en Paddle.',
      };
    }

    const txnOwnerId =
      typeof txn.custom_data?.user_id === 'string'
        ? txn.custom_data.user_id.trim()
        : '';
    if (!txnOwnerId || txnOwnerId !== authUser.userId) {
      return {
        ok: false,
        status: 403,
        error: 'La transacción no pertenece a la cuenta autenticada.',
      };
    }

    const txnStatus = (txn.status || '').trim().toLowerCase();
    if (
      txnStatus !== 'completed' &&
      txnStatus !== 'paid' &&
      txnStatus !== 'billed'
    ) {
      return {
        ok: false,
        status: 409,
        error: `La transacción aún se encuentra en estado: ${txnStatus || 'pending'}.`,
      };
    }

    const { priceId: firstPriceId, paidTier: resolvedTier } =
      resolvePriceAndTierFromPayload(txn);

    if (!resolvedTier) {
      return {
        ok: false,
        status: 400,
        error: 'No se reconoció el plan correspondiente al precio abonado.',
      };
    }

    const previousTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
    let resolvedSubscriptionId = txn.subscription_id ?? null;
    let resolvedPeriodEnd = txn.billing_period?.ends_at ?? null;
    if (!resolvedSubscriptionId && txn.customer_id && PADDLE_CTM_REGEX.test(txn.customer_id)) {
      const subLookup = await paddleApiRequest<PaddleApiSubscription[]>({
        method: 'GET',
        path: `/subscriptions?customer_id=${encodeURIComponent(txn.customer_id)}&status=active,trialing`,
        timeoutMs: 8000,
      });
      if (subLookup.ok && Array.isArray(subLookup.data) && subLookup.data[0]?.id) {
        resolvedSubscriptionId = subLookup.data[0].id;
        resolvedPeriodEnd =
          subLookup.data[0].current_billing_period?.ends_at ?? resolvedPeriodEnd;
      }
    }

    const wantsSingleMonth =
      options?.autoRenew === false ||
      txn.custom_data?.auto_renew === false ||
      txn.custom_data?.auto_renew === 'false';

    let scheduledCancelAt: string | null = null;
    if (wantsSingleMonth && resolvedSubscriptionId) {
      const cancelEndRes = await schedulePaddleSubscriptionCancelAtPeriodEndById(
        resolvedSubscriptionId,
      );
      if (cancelEndRes.ok) {
        scheduledCancelAt = cancelEndRes.scheduledCancelAt;
        resolvedPeriodEnd = cancelEndRes.currentPeriodEnd ?? resolvedPeriodEnd;
      }
    }

    const updateRes = await applyUserBillingUpdate({
      userId: authUser.userId,
      nextPlanTier: resolvedTier,
      billingPatch: {
        environment,
        customerId: txn.customer_id ?? null,
        subscriptionId: resolvedSubscriptionId,
        transactionId: txn.id ?? cleanTxnId,
        priceId: firstPriceId,
        status: 'active',
        scheduledCancelAt,
        scheduledPlanTier: null,
        scheduledPriceId: null,
        scheduledEffectiveAt: null,
        currentPeriodEnd: resolvedPeriodEnd,
      },
    });

    if (!updateRes.ok) {
      return {
        ok: false,
        status: 500,
        error: updateRes.error || 'No se pudo actualizar el plan de la cuenta.',
      };
    }

    pushBillingNotification({
      userId: authUser.userId,
      category: 'billing_plan_activated',
      dedupeKey: `billing_activated:${txn.id ?? cleanTxnId}`,
      dedupeCooldownMs: 60 * 60_000,
      meta: {
        planTier: resolvedTier,
        previousPlanTier: previousTier !== resolvedTier ? previousTier : undefined,
      },
    });

    if (wantsSingleMonth && scheduledCancelAt) {
      pushBillingNotification({
        userId: authUser.userId,
        category: 'billing_cancel_scheduled',
        dedupeKey: `billing_cancel_sched:${resolvedSubscriptionId ?? cleanTxnId}:${scheduledCancelAt}`,
        dedupeCooldownMs: 60 * 60_000,
        meta: {
          planTier: resolvedTier,
          effectiveDate: scheduledCancelAt,
        },
      });
    }

    return {
      ok: true,
      planTier: resolvedTier,
      status: 'active',
      autoRenew: !wantsSingleMonth,
      scheduledCancelAt,
      currentPeriodEnd: resolvedPeriodEnd,
      environment,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: sanitizePublicErrorMessage(err, 'Error consultando la API de Paddle.'),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function previewPaddleSubscriptionPlanChange(
  authUser: AuthenticatedRequestUser,
  planCardId: PaidPlanCardId,
): Promise<
  | {
      ok: true;
      mode: 'new_checkout' | 'upgrade' | 'downgrade_scheduled' | 'restore_current';
      currentPlanTier: PlanTier;
      targetPlanTier: PaidPlanTier;
      targetCardId: PaidPlanCardId;
      immediateAmountCents: number | null;
      nextBillingAmountCents: number | null;
      currencyCode: string;
      nextBillingDate: string | null;
      environment: PaddleEnvironment;
    }
  | { ok: false; status: number; error: string }
> {
  const config = getPublicBillingConfig();
  const targetPriceId = config.prices[planCardId];
  const targetTier = PAID_CARD_TO_TIER[planCardId];
  if (!targetPriceId) {
    return {
      ok: false,
      status: 503,
      error: 'Falta configurar el identificador de precio en Paddle para este plan.',
    };
  }

  const latestUser = await reconcilePaddleSubscriptionIfNeeded(authUser, {
    forceCheck: true,
  });
  if (isRefundPendingBillingStatus(getBillingRecordFromUser(latestUser))) {
    return {
      ok: false,
      status: 409,
      error:
        'Tienes una solicitud de reembolso en revisión. Tu cuenta permanecerá en el Plan Gratuito mientras se resuelve.',
    };
  }

  const activeSub = await resolveActivePaddleSubscriptionForUser(latestUser);
  if (!activeSub?.id) {
    return {
      ok: true,
      mode: 'new_checkout',
      currentPlanTier: resolveUserPlanTier(latestUser.email, latestUser.appMetadata),
      targetPlanTier: targetTier,
      targetCardId: planCardId,
      immediateAmountCents: null,
      nextBillingAmountCents: null,
      currencyCode: 'USD',
      nextBillingDate: null,
      environment: config.environment,
    };
  }

  const currentTier =
    resolveEffectiveCurrentPaidTier(latestUser, activeSub) ??
    resolveUserPlanTier(latestUser.email, latestUser.appMetadata);
  const currentRank = PLAN_TIER_RANK[currentTier];
  const targetRank = PLAN_TIER_RANK[targetTier];
  const periodEnd = activeSub.current_billing_period?.ends_at ?? null;
  const billingMeta = getBillingRecordFromUser(latestUser);
  const hasScheduledCancel = activeSub.scheduled_change?.action === 'cancel';
  const hasScheduledDowngrade = Boolean(
    normalizeCustomPlanTier(billingMeta?.scheduledPlanTier),
  );

  if (targetRank === currentRank) {
    if (hasScheduledCancel || hasScheduledDowngrade) {
      return {
        ok: true,
        mode: 'restore_current',
        currentPlanTier: currentTier,
        targetPlanTier: targetTier,
        targetCardId: planCardId,
        immediateAmountCents: 0,
        nextBillingAmountCents: null,
        currencyCode: 'USD',
        nextBillingDate: periodEnd,
        environment: config.environment,
      };
    }
    return {
      ok: false,
      status: 409,
      error: 'Ya tienes activo este plan.',
    };
  }

  const isUpgrade = targetRank > currentRank;
  const previewBody: Record<string, unknown> = {
    items: [{ price_id: targetPriceId, quantity: 1 }],
    proration_billing_mode: isUpgrade
      ? 'prorated_immediately'
      : 'full_next_billing_period',
    ...(activeSub.scheduled_change ? { scheduled_change: null } : {}),
  };

  const previewRes = await paddleApiRequest<PaddleApiSubscriptionPreview>({
    method: 'PATCH',
    path: `/subscriptions/${encodeURIComponent(activeSub.id)}/preview`,
    body: previewBody,
  });

  if (!previewRes.ok) {
    return {
      ok: false,
      status: previewRes.status,
      error: previewRes.error,
    };
  }

  const immediateTotals = previewRes.data.immediate_transaction?.details?.totals;
  const nextTotals = previewRes.data.next_transaction?.details?.totals;
  const currencyCode =
    (isUpgrade ? immediateTotals?.currency_code : nextTotals?.currency_code) ||
    immediateTotals?.currency_code ||
    nextTotals?.currency_code ||
    'USD';

  const immediateAmountCents = isUpgrade
    ? parseMinorUnitsAmount(
        immediateTotals?.grand_total ??
          immediateTotals?.total ??
          immediateTotals?.balance,
      )
    : 0;
  const nextBillingAmountCents = parseMinorUnitsAmount(
    nextTotals?.grand_total ?? nextTotals?.total,
  );

  return {
    ok: true,
    mode: isUpgrade ? 'upgrade' : 'downgrade_scheduled',
    currentPlanTier: currentTier,
    targetPlanTier: targetTier,
    targetCardId: planCardId,
    immediateAmountCents,
    nextBillingAmountCents,
    currencyCode,
    nextBillingDate:
      previewRes.data.next_transaction?.billing_period?.starts_at ??
      previewRes.data.current_billing_period?.ends_at ??
      periodEnd,
    environment: config.environment,
  };
}

export async function changePaddleSubscriptionPlan(
  authUser: AuthenticatedRequestUser,
  planCardId: PaidPlanCardId,
): Promise<
  | {
      ok: true;
      mode: 'upgraded' | 'downgrade_scheduled' | 'restored';
      planTier: PlanTier;
      scheduledPlanTier: PaidPlanTier | null;
      scheduledEffectiveAt: string | null;
      currentPeriodEnd: string | null;
      environment: PaddleEnvironment;
    }
  | {
      ok: false;
      status: number;
      requiresCheckout?: boolean;
      error: string;
    }
> {
  const config = getPublicBillingConfig();
  const targetPriceId = config.prices[planCardId];
  const targetTier = PAID_CARD_TO_TIER[planCardId];
  if (!targetPriceId) {
    return {
      ok: false,
      status: 503,
      error: 'Falta configurar el identificador de precio en Paddle para este plan.',
    };
  }

  const latestUser = await reconcilePaddleSubscriptionIfNeeded(authUser, {
    forceCheck: true,
  });
  if (isRefundPendingBillingStatus(getBillingRecordFromUser(latestUser))) {
    return {
      ok: false,
      status: 409,
      error:
        'Tienes una solicitud de reembolso en revisión. No es posible modificar el plan mientras se resuelve.',
    };
  }

  const activeSub = await resolveActivePaddleSubscriptionForUser(latestUser);
  if (!activeSub?.id) {
    return {
      ok: false,
      status: 409,
      requiresCheckout: true,
      error:
        'No se encontró una suscripción activa para modificar. Usa el checkout para suscribirte.',
    };
  }

  const currentTier =
    resolveEffectiveCurrentPaidTier(latestUser, activeSub) ??
    resolveUserPlanTier(latestUser.email, latestUser.appMetadata);
  const currentRank = PLAN_TIER_RANK[currentTier];
  const targetRank = PLAN_TIER_RANK[targetTier];
  const periodEnd = activeSub.current_billing_period?.ends_at ?? null;
  const billingMeta = getBillingRecordFromUser(latestUser);
  const hasScheduledCancel = activeSub.scheduled_change?.action === 'cancel';
  const hasScheduledDowngrade = Boolean(
    normalizeCustomPlanTier(billingMeta?.scheduledPlanTier),
  );

  // Case 1: Restore / keep active plan (clears scheduled cancel or scheduled downgrade)
  if (targetRank === currentRank) {
    if (!hasScheduledCancel && !hasScheduledDowngrade) {
      return {
        ok: false,
        status: 409,
        error: 'Ya tienes activo este plan.',
      };
    }

    let latestSub = activeSub;
    const itemNeedsUpdate = extractItemPriceId(activeSub.items?.[0]) !== targetPriceId;
    if (itemNeedsUpdate || activeSub.scheduled_change) {
      const restoreRes = await paddleApiRequest<PaddleApiSubscription>({
        method: 'PATCH',
        path: `/subscriptions/${encodeURIComponent(activeSub.id)}`,
        body: {
          ...(itemNeedsUpdate
            ? {
                items: [{ price_id: targetPriceId, quantity: 1 }],
                proration_billing_mode: 'do_not_bill',
              }
            : {}),
          ...(activeSub.scheduled_change ? { scheduled_change: null } : {}),
          custom_data: {
            user_id: latestUser.userId,
            plan_tier: targetTier,
            auto_renew: 'true',
          },
        },
      });
      if (!restoreRes.ok) {
        return {
          ok: false,
          status: restoreRes.status,
          error: restoreRes.error,
        };
      }
      latestSub = restoreRes.data;
    }

    const updatedEnd = latestSub.current_billing_period?.ends_at ?? periodEnd;
    const applyRes = await applyUserBillingUpdate({
      userId: latestUser.userId,
      nextPlanTier: targetTier,
      billingPatch: {
        environment: config.environment,
        customerId: latestSub.customer_id ?? activeSub.customer_id ?? null,
        subscriptionId: latestSub.id ?? activeSub.id,
        priceId: targetPriceId,
        status: latestSub.status ?? 'active',
        scheduledCancelAt: null,
        scheduledPlanTier: null,
        scheduledPriceId: null,
        scheduledEffectiveAt: null,
        currentPeriodEnd: updatedEnd,
      },
    });
    if (!applyRes.ok) {
      return {
        ok: false,
        status: 500,
        error: applyRes.error || 'No se pudo actualizar el estado del plan.',
      };
    }

    pushBillingNotification({
      userId: latestUser.userId,
      category: 'billing_plan_activated',
      dedupeKey: `billing_restored:${activeSub.id}:${targetTier}`,
      dedupeCooldownMs: 60_000,
      meta: { planTier: targetTier },
    });

    return {
      ok: true,
      mode: 'restored',
      planTier: targetTier,
      scheduledPlanTier: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: updatedEnd,
      environment: config.environment,
    };
  }

  // Case 2: Upgrade (immediate prorated charge + immediate tier unlock)
  if (targetRank > currentRank) {
    if (currentTier !== 'free') {
      const currentPaidPriceId = getPriceIdForPaidTier(currentTier);
      const currentSubItemPriceId = extractItemPriceId(activeSub.items?.[0]);
      if (
        currentPaidPriceId &&
        currentSubItemPriceId &&
        currentSubItemPriceId !== currentPaidPriceId
      ) {
        // Restore active tier before prorated upgrade when reverting a previously scheduled downgrade
        const syncBeforeUpgrade = await paddleApiRequest<PaddleApiSubscription>({
          method: 'PATCH',
          path: `/subscriptions/${encodeURIComponent(activeSub.id)}`,
          body: {
            items: [{ price_id: currentPaidPriceId, quantity: 1 }],
            proration_billing_mode: 'do_not_bill',
          },
        });
        if (!syncBeforeUpgrade.ok) {
          return {
            ok: false,
            status: syncBeforeUpgrade.status,
            error: syncBeforeUpgrade.error,
          };
        }
      }
    }

    const upgradeRes = await paddleApiRequest<PaddleApiSubscription>({
      method: 'PATCH',
      path: `/subscriptions/${encodeURIComponent(activeSub.id)}`,
      body: {
        items: [{ price_id: targetPriceId, quantity: 1 }],
        proration_billing_mode: 'prorated_immediately',
        on_payment_failure: 'prevent_change',
        ...(activeSub.scheduled_change ? { scheduled_change: null } : {}),
        custom_data: {
          user_id: latestUser.userId,
          plan_tier: targetTier,
        },
      },
      timeoutMs: 20_000,
    });

    if (!upgradeRes.ok) {
      return {
        ok: false,
        status: upgradeRes.status,
        error: upgradeRes.error,
      };
    }

    const updatedSub = upgradeRes.data;
    const appliedPriceId = extractItemPriceId(updatedSub.items?.[0]);
    if (appliedPriceId !== targetPriceId || !isSubscriptionLiveStatus(updatedSub.status)) {
      return {
        ok: false,
        status: 402,
        error:
          'No se pudo confirmar el cobro prorrateado de la mejora. Verifica tu método de pago en el portal de facturación.',
      };
    }

    const updatedEnd = updatedSub.current_billing_period?.ends_at ?? periodEnd;
    const applyRes = await applyUserBillingUpdate({
      userId: latestUser.userId,
      nextPlanTier: targetTier,
      billingPatch: {
        environment: config.environment,
        customerId: updatedSub.customer_id ?? activeSub.customer_id ?? null,
        subscriptionId: updatedSub.id ?? activeSub.id,
        priceId: targetPriceId,
        status: updatedSub.status ?? 'active',
        scheduledCancelAt: null,
        scheduledPlanTier: null,
        scheduledPriceId: null,
        scheduledEffectiveAt: null,
        currentPeriodEnd: updatedEnd,
      },
    });
    if (!applyRes.ok) {
      return {
        ok: false,
        status: 500,
        error: applyRes.error || 'No se pudo activar el nuevo plan en tu cuenta.',
      };
    }

    pushBillingNotification({
      userId: latestUser.userId,
      category: 'billing_plan_activated',
      dedupeKey: `billing_upgrade:${activeSub.id}:${targetTier}`,
      dedupeCooldownMs: 60_000,
      meta: {
        planTier: targetTier,
        previousPlanTier: currentTier,
      },
    });

    return {
      ok: true,
      mode: 'upgraded',
      planTier: targetTier,
      scheduledPlanTier: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: updatedEnd,
      environment: config.environment,
    };
  }

  // Case 3: Downgrade (scheduled at renewal via full_next_billing_period; keep higher plan until period end)
  const downgradeRes = await paddleApiRequest<PaddleApiSubscription>({
    method: 'PATCH',
    path: `/subscriptions/${encodeURIComponent(activeSub.id)}`,
    body: {
      items: [{ price_id: targetPriceId, quantity: 1 }],
      proration_billing_mode: 'full_next_billing_period',
      ...(activeSub.scheduled_change ? { scheduled_change: null } : {}),
      custom_data: {
        user_id: latestUser.userId,
        plan_tier: targetTier,
        scheduled_downgrade_from: currentTier,
        ...(periodEnd ? { scheduled_downgrade_until: periodEnd } : {}),
      },
    },
  });

  if (!downgradeRes.ok) {
    return {
      ok: false,
      status: downgradeRes.status,
      error: downgradeRes.error,
    };
  }

  const updatedSub = downgradeRes.data;
  const effectiveAt = updatedSub.current_billing_period?.ends_at ?? periodEnd;
  const applyRes = await applyUserBillingUpdate({
    userId: latestUser.userId,
    nextPlanTier: currentTier,
    billingPatch: {
      environment: config.environment,
      customerId: updatedSub.customer_id ?? activeSub.customer_id ?? null,
      subscriptionId: updatedSub.id ?? activeSub.id,
      priceId: targetPriceId,
      status: updatedSub.status ?? 'active',
      scheduledCancelAt: null,
      scheduledPlanTier: targetTier,
      scheduledPriceId: targetPriceId,
      scheduledEffectiveAt: effectiveAt,
      currentPeriodEnd: effectiveAt,
    },
  });

  if (!applyRes.ok) {
    return {
      ok: false,
      status: 500,
      error: applyRes.error || 'No se pudo registrar el cambio programado de plan.',
    };
  }

  pushBillingNotification({
    userId: latestUser.userId,
    category: 'billing_downgrade_scheduled',
    dedupeKey: `billing_downgrade_sched:${activeSub.id}:${targetTier}`,
    dedupeCooldownMs: 60_000,
    meta: {
      planTier: targetTier,
      previousPlanTier: currentTier,
      effectiveDate: effectiveAt ?? undefined,
    },
  });

  return {
    ok: true,
    mode: 'downgrade_scheduled',
    planTier: currentTier,
    scheduledPlanTier: targetTier,
    scheduledEffectiveAt: effectiveAt,
    currentPeriodEnd: effectiveAt,
    environment: config.environment,
  };
}

export async function cancelPaddleSubscriptionAtPeriodEnd(
  authUser: AuthenticatedRequestUser,
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      scheduledCancelAt: string | null;
      currentPeriodEnd: string | null;
      environment: PaddleEnvironment;
    }
  | { ok: false; status: number; error: string }
> {
  const config = getPublicBillingConfig();
  const latestUser = await reconcilePaddleSubscriptionIfNeeded(authUser, {
    forceCheck: true,
  });
  if (isRefundPendingBillingStatus(getBillingRecordFromUser(latestUser))) {
    return {
      ok: false,
      status: 409,
      error:
        'Tu cuenta tiene un reembolso en revisión y ya se encuentra en el Plan Gratuito.',
    };
  }

  const activeSub = await resolveActivePaddleSubscriptionForUser(latestUser);
  if (!activeSub?.id) {
    return {
      ok: false,
      status: 404,
      error: 'No hay una suscripción paga activa para cancelar.',
    };
  }

  const currentTier =
    resolveEffectiveCurrentPaidTier(latestUser, activeSub) ??
    resolveUserPlanTier(latestUser.email, latestUser.appMetadata);

  let updatedSub: PaddleApiSubscription = activeSub;
  if (activeSub.scheduled_change?.action !== 'cancel') {
    if (activeSub.scheduled_change) {
      const clearRes = await paddleApiRequest<PaddleApiSubscription>({
        method: 'PATCH',
        path: `/subscriptions/${encodeURIComponent(activeSub.id)}`,
        body: { scheduled_change: null },
      });
      if (!clearRes.ok) {
        return {
          ok: false,
          status: clearRes.status,
          error: clearRes.error,
        };
      }
    }

    const cancelRes = await paddleApiRequest<PaddleApiSubscription>({
      method: 'POST',
      path: `/subscriptions/${encodeURIComponent(activeSub.id)}/cancel`,
      body: { effective_from: 'next_billing_period' },
    });

    if (!cancelRes.ok) {
      return {
        ok: false,
        status: cancelRes.status,
        error: cancelRes.error,
      };
    }
    updatedSub = cancelRes.data;
  }
  const periodEnd =
    updatedSub.current_billing_period?.ends_at ??
    activeSub.current_billing_period?.ends_at ??
    null;
  const cancelAt =
    (updatedSub.scheduled_change?.effective_at &&
    updatedSub.scheduled_change.effective_at !== 'next_billing_period'
      ? updatedSub.scheduled_change.effective_at
      : null) ?? periodEnd;

  const applyRes = await applyUserBillingUpdate({
    userId: authUser.userId,
    nextPlanTier: currentTier,
    billingPatch: {
      environment: config.environment,
      customerId: updatedSub.customer_id ?? activeSub.customer_id ?? null,
      subscriptionId: updatedSub.id ?? activeSub.id,
      status: updatedSub.status ?? 'active',
      scheduledCancelAt: cancelAt,
      scheduledPlanTier: null,
      scheduledPriceId: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: periodEnd,
    },
  });

  if (!applyRes.ok) {
    return {
      ok: false,
      status: 500,
      error: applyRes.error || 'No se pudo guardar la cancelación programada.',
    };
  }

  pushBillingNotification({
    userId: authUser.userId,
    category: 'billing_cancel_scheduled',
    dedupeKey: `billing_cancel_sched:${activeSub.id}:${cancelAt ?? 'end'}`,
    dedupeCooldownMs: 60_000,
    meta: {
      planTier: currentTier,
      effectiveDate: cancelAt ?? periodEnd ?? undefined,
    },
  });

  return {
    ok: true,
    planTier: currentTier,
    scheduledCancelAt: cancelAt,
    currentPeriodEnd: periodEnd,
    environment: config.environment,
  };
}

export async function resumePaddleSubscription(
  authUser: AuthenticatedRequestUser,
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      currentPeriodEnd: string | null;
      environment: PaddleEnvironment;
    }
  | { ok: false; status: number; error: string }
> {
  const config = getPublicBillingConfig();
  const latestUser = await reconcilePaddleSubscriptionIfNeeded(authUser, {
    forceCheck: true,
  });
  if (isRefundPendingBillingStatus(getBillingRecordFromUser(latestUser))) {
    return {
      ok: false,
      status: 409,
      error:
        'Tienes una solicitud de reembolso en revisión. No es posible reanudar el plan mientras se resuelve.',
    };
  }
  const activeSub = await resolveActivePaddleSubscriptionForUser(latestUser);
  if (!activeSub?.id) {
    return {
      ok: false,
      status: 404,
      error: 'No se encontró una suscripción activa para reanudar.',
    };
  }

  const currentTier =
    resolveEffectiveCurrentPaidTier(latestUser, activeSub) ??
    resolveUserPlanTier(latestUser.email, latestUser.appMetadata);
  if (currentTier === 'free') {
    return {
      ok: false,
      status: 409,
      error: 'Tu cuenta ya se encuentra en el plan gratuito.',
    };
  }

  const currentCardId = TIER_TO_CARD_ID[currentTier];
  const changeRes = await changePaddleSubscriptionPlan(latestUser, currentCardId);
  if (!changeRes.ok) {
    return {
      ok: false,
      status: changeRes.status,
      error: changeRes.error,
    };
  }

  return {
    ok: true,
    planTier: changeRes.planTier,
    currentPeriodEnd: changeRes.currentPeriodEnd,
    environment: config.environment,
  };
}

export async function createPaddleCustomerPortalSession(
  authUser: AuthenticatedRequestUser,
): Promise<
  | { ok: true; portalUrl: string; environment: PaddleEnvironment }
  | { ok: false; status: number; error: string }
> {
  const apiKey = cleanEnv(process.env.PADDLE_API_KEY);
  const environment = getPaddleEnvironment();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'Falta configurar PADDLE_API_KEY en el servidor.',
    };
  }

  let latestMeta = authUser.appMetadata;
  const admin = getSupabaseAdminClient();
  if (admin) {
    try {
      const { data: userRes } = await admin.auth.admin.getUserById(authUser.userId);
      if (userRes?.user?.app_metadata && typeof userRes.user.app_metadata === 'object') {
        latestMeta = userRes.user.app_metadata as Record<string, unknown>;
      }
    } catch {
      // Keep token metadata cleanly
    }
  }

  const billingMeta =
    latestMeta?.billing && typeof latestMeta.billing === 'object'
      ? (latestMeta.billing as Record<string, unknown>)
      : null;
  const billingEnv =
    typeof billingMeta?.environment === 'string'
      ? billingMeta.environment.trim().toLowerCase()
      : '';
  if (billingEnv && billingEnv !== environment) {
    return {
      ok: false,
      status: 404,
      error:
        'Aún no hay una suscripción activa en el entorno de facturación actual.',
    };
  }

  const customerId =
    typeof billingMeta?.customerId === 'string'
      ? billingMeta.customerId.trim()
      : '';
  const subscriptionId =
    typeof billingMeta?.subscriptionId === 'string'
      ? billingMeta.subscriptionId.trim()
      : '';

  if (!customerId || !/^ctm_[a-z0-9]+$/i.test(customerId)) {
    return {
      ok: false,
      status: 404,
      error:
        'Aún no hay una suscripción de Paddle vinculada a esta cuenta.',
    };
  }

  const baseUrl = getPaddleApiBaseUrl(environment);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  const requestPortalSession = async (includeSubId: boolean) =>
    fetch(`${baseUrl}/customers/${encodeURIComponent(customerId)}/portal-sessions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(
        includeSubId && subscriptionId && /^sub_[a-z0-9]+$/i.test(subscriptionId)
          ? { subscription_ids: [subscriptionId] }
          : {},
      ),
      signal: controller.signal,
    });

  try {
    let response = await requestPortalSession(true);
    let errPayload: PaddleApiErrorShape | null = null;
    if (!response.ok) {
      errPayload = (await response.json().catch(() => null)) as PaddleApiErrorShape | null;
      if (response.status === 400 && subscriptionId) {
        response = await requestPortalSession(false);
        if (!response.ok) {
          errPayload = (await response.json().catch(() => null)) as PaddleApiErrorShape | null;
        }
      }
    }

    if (!response.ok) {
      const code = (errPayload?.error?.code || '').toLowerCase();
      const detail = (errPayload?.error?.detail || '').toLowerCase();
      console.warn('[paddleBilling] Portal session error', {
        status: response.status,
        code: errPayload?.error?.code ?? null,
        detail: errPayload?.error?.detail ?? null,
      });
      if (
        response.status === 401 ||
        response.status === 403 ||
        code.includes('forbidden') ||
        code.includes('permission')
      ) {
        return {
          ok: false,
          status: response.status,
          error:
            'La clave API de Paddle no tiene permisos de escritura para abrir el portal de facturación.',
        };
      }
      if (
        response.status === 400 &&
        (code.includes('portal') || detail.includes('portal') || detail.includes('url'))
      ) {
        return {
          ok: false,
          status: 400,
          error:
            'Falta activar o configurar la URL del Portal de clientes en Paddle.',
        };
      }
      return {
        ok: false,
        status: response.status >= 400 && response.status < 500 ? response.status : 502,
        error: 'No se pudo generar el enlace del portal de facturación.',
      };
    }

    const payload = (await response.json()) as {
      data?: {
        urls?: {
          general?: { overview?: string };
        };
      };
    };

    const rawPortalUrl = payload?.data?.urls?.general?.overview?.trim() || '';
    if (!rawPortalUrl) {
      return {
        ok: false,
        status: 502,
        error: 'Paddle no devolvió una URL de portal válida.',
      };
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawPortalUrl);
    } catch {
      return {
        ok: false,
        status: 502,
        error: 'URL de portal de facturación inválida.',
      };
    }

    if (
      parsedUrl.protocol !== 'https:' ||
      (!parsedUrl.hostname.endsWith('.paddle.com') &&
        parsedUrl.hostname !== 'paddle.com')
    ) {
      return {
        ok: false,
        status: 502,
        error: 'Dominio de portal de facturación no autorizado.',
      };
    }

    return {
      ok: true,
      portalUrl: parsedUrl.toString(),
      environment,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Error al conectar con el portal de clientes de Paddle.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function verifyPaddleWebhookSignature(
  rawBody: Buffer | string,
  signatureHeader: string | string[] | undefined,
  secretKey: string,
): { valid: boolean; reason?: string } {
  const headerValue = Array.isArray(signatureHeader)
    ? signatureHeader[0]
    : signatureHeader;
  if (!headerValue || !secretKey) {
    return { valid: false, reason: 'missing_signature_or_secret' };
  }

  let timestamp = '';
  let h1 = '';
  for (const part of headerValue.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key === 'ts') timestamp = val;
    if (key === 'h1') h1 = val;
  }

  if (!timestamp || !h1 || !/^\d+$/.test(timestamp) || !/^[0-9a-f]+$/i.test(h1)) {
    return { valid: false, reason: 'malformed_signature_header' };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(nowSeconds - tsNum) > WEBHOOK_MAX_AGE_SECONDS) {
    return { valid: false, reason: 'stale_timestamp' };
  }

  const rawText = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody;
  const signedPayload = `${timestamp}:${rawText}`;
  const computedHex = crypto
    .createHmac('sha256', secretKey)
    .update(signedPayload)
    .digest('hex');

  const expectedBuf = Buffer.from(computedHex, 'hex');
  const providedBuf = Buffer.from(h1, 'hex');
  if (
    expectedBuf.length === 0 ||
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return { valid: false, reason: 'signature_mismatch' };
  }

  return { valid: true };
}

interface PaddleWebhookEnvelope {
  event_id?: string;
  event_type?: string;
  occurred_at?: string;
  data?: {
    id?: string;
    status?: string;
    action?: string;
    type?: string;
    reason?: string | null;
    origin?: string;
    customer_id?: string | null;
    subscription_id?: string | null;
    transaction_id?: string | null;
    custom_data?: Record<string, unknown> | null;
    scheduled_change?: {
      action?: string | null;
      effective_at?: string | null;
    } | null;
    current_billing_period?: {
      starts_at?: string | null;
      ends_at?: string | null;
    } | null;
    billing_period?: {
      starts_at?: string | null;
      ends_at?: string | null;
    } | null;
    items?: PaddleLineItemLike[];
    details?: {
      line_items?: PaddleLineItemLike[] | null;
    } | null;
  };
}

const WEBHOOK_EVENT_DEDUPE_TTL_MS = 24 * 60 * 60 * 1000;
const PASSIVE_RECONCILE_COOLDOWN_MS = 90_000;
const URGENT_RECONCILE_COOLDOWN_MS = 30_000;
const processedWebhookEventIds = new Map<string, number>();
const reconcileAttemptCooldownMap = new Map<string, number>();

function isWebhookEventAlreadyProcessed(eventId?: string): boolean {
  const cleanId = (eventId || '').trim();
  if (!cleanId) return false;
  const now = Date.now();
  const existingExp = processedWebhookEventIds.get(cleanId);
  return Boolean(existingExp && existingExp > now);
}

function markWebhookEventProcessed(eventId?: string): void {
  const cleanId = (eventId || '').trim();
  if (!cleanId) return;
  const now = Date.now();
  if (processedWebhookEventIds.size > 5000) {
    for (const [k, exp] of processedWebhookEventIds.entries()) {
      if (exp <= now) processedWebhookEventIds.delete(k);
    }
    if (processedWebhookEventIds.size > 5000) {
      const oldest = processedWebhookEventIds.keys().next().value;
      if (oldest) processedWebhookEventIds.delete(oldest);
    }
  }
  processedWebhookEventIds.set(cleanId, now + WEBHOOK_EVENT_DEDUPE_TTL_MS);
}

async function resolveWebhookUserRecord(
  eventType: string,
  data: NonNullable<PaddleWebhookEnvelope['data']>,
): Promise<{
  userId: string;
  email: string;
  appMetadata: Record<string, unknown>;
} | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;

  let rawUserId =
    typeof data.custom_data?.user_id === 'string'
      ? data.custom_data.user_id.trim()
      : '';

  const customerId =
    typeof data.customer_id === 'string' ? data.customer_id.trim() : '';
  let subscriptionId =
    typeof data.subscription_id === 'string' && PADDLE_SUB_REGEX.test(data.subscription_id.trim())
      ? data.subscription_id.trim()
      : eventType.startsWith('subscription.') &&
          typeof data.id === 'string' &&
          PADDLE_SUB_REGEX.test(data.id.trim())
        ? data.id.trim()
        : '';
  const transactionId =
    typeof data.transaction_id === 'string' && PADDLE_TXN_REGEX.test(data.transaction_id.trim())
      ? data.transaction_id.trim()
      : eventType.startsWith('transaction.') &&
          typeof data.id === 'string' &&
          PADDLE_TXN_REGEX.test(data.id.trim())
        ? data.id.trim()
        : '';

  // For adjustment.* events Paddle often omits custom_data; fetch custom_data from Paddle subscription/transaction in O(1)
  if ((!rawUserId || !UUID_REGEX.test(rawUserId)) && cleanEnv(process.env.PADDLE_API_KEY)) {
    if (subscriptionId) {
      const subRes = await paddleApiRequest<PaddleApiSubscription>({
        method: 'GET',
        path: `/subscriptions/${encodeURIComponent(subscriptionId)}`,
        timeoutMs: 6000,
      });
      if (subRes.ok) {
        const subOwner =
          typeof subRes.data.custom_data?.user_id === 'string'
            ? subRes.data.custom_data.user_id.trim()
            : '';
        if (subOwner && UUID_REGEX.test(subOwner)) {
          rawUserId = subOwner;
        }
      }
    }
    if ((!rawUserId || !UUID_REGEX.test(rawUserId)) && transactionId) {
      const txnRes = await paddleApiRequest<PaddleApiTransaction>({
        method: 'GET',
        path: `/transactions/${encodeURIComponent(transactionId)}`,
        timeoutMs: 6000,
      });
      if (txnRes.ok) {
        if (!subscriptionId && txnRes.data.subscription_id && PADDLE_SUB_REGEX.test(txnRes.data.subscription_id.trim())) {
          subscriptionId = txnRes.data.subscription_id.trim();
        }
        const txnOwner =
          typeof txnRes.data.custom_data?.user_id === 'string'
            ? txnRes.data.custom_data.user_id.trim()
            : '';
        if (txnOwner && UUID_REGEX.test(txnOwner)) {
          rawUserId = txnOwner;
        }
      }
    }
  }

  if (rawUserId && UUID_REGEX.test(rawUserId)) {
    const { data: userRes, error } = await admin.auth.admin.getUserById(rawUserId);
    if (!error && userRes?.user) {
      return {
        userId: userRes.user.id,
        email: userRes.user.email || '',
        appMetadata:
          userRes.user.app_metadata && typeof userRes.user.app_metadata === 'object'
            ? (userRes.user.app_metadata as Record<string, unknown>)
            : {},
      };
    }
    return { userId: rawUserId, email: '', appMetadata: {} };
  }

  if (!customerId && !subscriptionId && !transactionId) return null;

  // Fallback lookup by stored billing.customerId / billing.subscriptionId / billing.transactionId across auth users
  try {
    let page = 1;
    const perPage = 1000;
    while (page <= 50) {
      const { data: listRes, error } = await admin.auth.admin.listUsers({
        page,
        perPage,
      });
      if (error || !listRes?.users?.length) break;
      for (const user of listRes.users) {
        const meta =
          user.app_metadata && typeof user.app_metadata === 'object'
            ? (user.app_metadata as Record<string, unknown>)
            : {};
        const billing =
          meta.billing && typeof meta.billing === 'object'
            ? (meta.billing as Record<string, unknown>)
            : undefined;
        if (
          (customerId && billing?.customerId === customerId) ||
          (subscriptionId && billing?.subscriptionId === subscriptionId) ||
          (transactionId && billing?.transactionId === transactionId)
        ) {
          return {
            userId: user.id,
            email: user.email || '',
            appMetadata: meta,
          };
        }
      }
      if (listRes.users.length < perPage) break;
      page += 1;
    }
  } catch {
    return null;
  }

  return null;
}

function isFutureIsoTimestamp(iso?: string | null): boolean {
  if (!iso || typeof iso !== 'string') return false;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && ms > Date.now();
}

export async function processPaddleWebhookRequest(
  rawBody: Buffer,
  signatureHeader: string | string[] | undefined,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const webhookSecret = cleanEnv(process.env.PADDLE_WEBHOOK_SECRET);
  if (!webhookSecret) {
    return {
      status: 503,
      body: { error: 'PADDLE_WEBHOOK_SECRET no configurado en el servidor.' },
    };
  }

  const verification = verifyPaddleWebhookSignature(
    rawBody,
    signatureHeader,
    webhookSecret,
  );
  if (!verification.valid) {
    console.warn('[paddleBilling] Rejected webhook signature', {
      reason: verification.reason,
    });
    return {
      status: 400,
      body: { error: 'Firma de webhook inválida.', reason: verification.reason },
    };
  }

  let event: PaddleWebhookEnvelope;
  try {
    event = JSON.parse(rawBody.toString('utf8')) as PaddleWebhookEnvelope;
  } catch {
    return { status: 400, body: { error: 'JSON inválido en webhook.' } };
  }

  const eventType = (event.event_type || '').trim();
  const data = event.data;
  if (!eventType || !data) {
    return { status: 200, body: { received: true, ignored: true } };
  }

  if (isWebhookEventAlreadyProcessed(event.event_id)) {
    return { status: 200, body: { received: true, deduplicated: true, eventType } };
  }

  const resolvedUser = await resolveWebhookUserRecord(eventType, data);
  if (!resolvedUser) {
    console.warn('[paddleBilling] Webhook user not mapped', {
      eventType,
      eventId: event.event_id ?? null,
      customerId: data.customer_id ?? null,
      subscriptionId: data.subscription_id ?? null,
      transactionId: data.transaction_id ?? null,
    });
    return {
      status: 200,
      body: { received: true, skipped: 'user_not_mapped' },
    };
  }

  markWebhookEventProcessed(event.event_id);

  const { userId, email: userEmail, appMetadata: existingAppMeta } = resolvedUser;
  const existingBilling =
    existingAppMeta.billing && typeof existingAppMeta.billing === 'object'
      ? (existingAppMeta.billing as Record<string, unknown>)
      : {};
  const existingPlanTier = resolveUserPlanTier(userEmail, existingAppMeta);
  const existingBillingStatus =
    typeof existingBilling.status === 'string'
      ? existingBilling.status.trim().toLowerCase()
      : null;
  const existingPeriodEnd =
    typeof existingBilling.currentPeriodEnd === 'string'
      ? existingBilling.currentPeriodEnd
      : null;
  const existingSubId =
    typeof existingBilling.subscriptionId === 'string'
      ? existingBilling.subscriptionId.trim()
      : '';
  const existingTxnId =
    typeof existingBilling.transactionId === 'string'
      ? existingBilling.transactionId.trim()
      : '';

  const environment = getPaddleEnvironment();
  const { priceId, paidTier: resolvedPaidTier } = resolvePriceAndTierFromPayload(data);

  if (
    eventType === 'transaction.completed' ||
    eventType === 'transaction.paid'
  ) {
    const incomingTxnId = typeof data.id === 'string' ? data.id.trim() : '';
    const incomingSubId =
      typeof data.subscription_id === 'string' ? data.subscription_id.trim() : '';
    const isSamePendingRefundTxn =
      existingBillingStatus === 'refund_pending' &&
      ((incomingTxnId && incomingTxnId === existingTxnId) ||
        (incomingSubId && incomingSubId === existingSubId));

    if (resolvedPaidTier && !isSamePendingRefundTxn) {
      let periodEnd = data.billing_period?.ends_at ?? existingPeriodEnd;
      const wantsSingleMonth =
        data.custom_data?.auto_renew === false ||
        data.custom_data?.auto_renew === 'false';
      let scheduledCancelAt: string | null = null;
      if (
        wantsSingleMonth &&
        incomingSubId &&
        PADDLE_SUB_REGEX.test(incomingSubId)
      ) {
        const cancelEndRes = await schedulePaddleSubscriptionCancelAtPeriodEndById(
          incomingSubId,
        );
        if (cancelEndRes.ok) {
          scheduledCancelAt = cancelEndRes.scheduledCancelAt;
          periodEnd = cancelEndRes.currentPeriodEnd ?? periodEnd;
        }
      }

      await applyUserBillingUpdate({
        userId,
        nextPlanTier: resolvedPaidTier,
        billingPatch: {
          environment,
          customerId: data.customer_id ?? null,
          subscriptionId: data.subscription_id ?? null,
          transactionId: data.id ?? null,
          priceId,
          status: 'active',
          scheduledCancelAt,
          scheduledPlanTier: null,
          scheduledPriceId: null,
          scheduledEffectiveAt: null,
          currentPeriodEnd: periodEnd,
        },
      });

      const shouldNotifyActivation =
        existingPlanTier !== resolvedPaidTier || existingBillingStatus !== 'active';
      if (shouldNotifyActivation) {
        pushBillingNotification({
          userId,
          category: 'billing_plan_activated',
          dedupeKey: `billing_activated:${data.id ?? `${userId}:${resolvedPaidTier}`}`,
          dedupeCooldownMs: 60 * 60_000,
          meta: {
            planTier: resolvedPaidTier,
            previousPlanTier:
              existingPlanTier !== resolvedPaidTier ? existingPlanTier : undefined,
          },
        });
      }
      if (wantsSingleMonth && scheduledCancelAt) {
        pushBillingNotification({
          userId,
          category: 'billing_cancel_scheduled',
          dedupeKey: `billing_cancel_sched:${incomingSubId || data.id || userId}:${scheduledCancelAt}`,
          dedupeCooldownMs: 60 * 60_000,
          meta: {
            planTier: resolvedPaidTier,
            effectiveDate: scheduledCancelAt,
          },
        });
      }
    }
    return { status: 200, body: { received: true, eventType } };
  }

  if (eventType === 'transaction.payment_failed') {
    const periodEnd = data.billing_period?.ends_at ?? existingPeriodEnd;
    const stillInPaidGrace = isFutureIsoTimestamp(periodEnd);

    if (stillInPaidGrace && existingPlanTier !== 'free') {
      await applyUserBillingUpdate({
        userId,
        nextPlanTier: existingPlanTier,
        billingPatch: {
          environment,
          customerId: data.customer_id ?? null,
          subscriptionId: data.subscription_id ?? null,
          transactionId: data.id ?? null,
          status: 'past_due',
          currentPeriodEnd: periodEnd,
        },
      });
      pushBillingNotification({
        userId,
        category: 'billing_payment_failed',
        dedupeKey: `billing_payment_failed:${data.subscription_id ?? data.id ?? userId}`,
        dedupeCooldownMs: 6 * 60 * 60_000,
        meta: {
          planTier: existingPlanTier,
          effectiveDate: periodEnd ?? undefined,
        },
      });
      return {
        status: 200,
        body: { received: true, eventType, nextTier: existingPlanTier, status: 'past_due' },
      };
    }

    await applyUserBillingUpdate({
      userId,
      nextPlanTier: 'free',
      billingPatch: {
        environment,
        customerId: data.customer_id ?? null,
        subscriptionId: data.subscription_id ?? null,
        transactionId: data.id ?? null,
        status: 'past_due',
        scheduledCancelAt: null,
        scheduledPlanTier: null,
        scheduledPriceId: null,
        scheduledEffectiveAt: null,
        currentPeriodEnd: periodEnd,
      },
    });
    if (existingPlanTier !== 'free') {
      pushBillingNotification({
        userId,
        category: 'billing_plan_expired',
        dedupeKey: `billing_expired:${data.subscription_id ?? data.id ?? userId}`,
        dedupeCooldownMs: 12 * 60 * 60_000,
        meta: { previousPlanTier: existingPlanTier },
      });
    }
    return { status: 200, body: { received: true, eventType, nextTier: 'free' } };
  }

  if (
    eventType === 'subscription.activated' ||
    eventType === 'subscription.created' ||
    eventType === 'subscription.updated' ||
    eventType === 'subscription.resumed' ||
    eventType === 'subscription.past_due'
  ) {
    const subStatus = (data.status || '').trim().toLowerCase() || (
      eventType === 'subscription.past_due' ? 'past_due' : 'active'
    );
    const subId = data.id ?? data.subscription_id ?? null;
    const incomingPeriodEnd = data.current_billing_period?.ends_at ?? existingPeriodEnd;

    if (subStatus === 'canceled' || subStatus === 'paused') {
      await applyUserBillingUpdate({
        userId,
        nextPlanTier: 'free',
        billingPatch: {
          environment,
          customerId: data.customer_id ?? null,
          subscriptionId: subId,
          priceId,
          status: subStatus,
          scheduledCancelAt: null,
          scheduledPlanTier: null,
          scheduledPriceId: null,
          scheduledEffectiveAt: null,
          currentPeriodEnd: incomingPeriodEnd,
        },
      });
      if (existingPlanTier !== 'free') {
        pushBillingNotification({
          userId,
          category: 'billing_plan_expired',
          dedupeKey: `billing_expired:${subId ?? userId}:${subStatus}`,
          dedupeCooldownMs: 12 * 60 * 60_000,
          meta: { previousPlanTier: existingPlanTier },
        });
      }
      return { status: 200, body: { received: true, eventType, nextTier: 'free' } };
    }

    if (subStatus === 'past_due') {
      const stillInPaidGrace = isFutureIsoTimestamp(incomingPeriodEnd);
      const nextTier: PlanTier =
        stillInPaidGrace && existingPlanTier !== 'free' ? existingPlanTier : 'free';

      await applyUserBillingUpdate({
        userId,
        nextPlanTier: nextTier,
        billingPatch: {
          environment,
          customerId: data.customer_id ?? null,
          subscriptionId: subId,
          priceId,
          status: 'past_due',
          ...(nextTier === 'free'
            ? {
                scheduledCancelAt: null,
                scheduledPlanTier: null,
                scheduledPriceId: null,
                scheduledEffectiveAt: null,
              }
            : {}),
          currentPeriodEnd: incomingPeriodEnd,
        },
      });

      if (nextTier === 'free' && existingPlanTier !== 'free') {
        pushBillingNotification({
          userId,
          category: 'billing_plan_expired',
          dedupeKey: `billing_expired:${subId ?? userId}:past_due`,
          dedupeCooldownMs: 12 * 60 * 60_000,
          meta: { previousPlanTier: existingPlanTier },
        });
      } else if (nextTier !== 'free') {
        pushBillingNotification({
          userId,
          category: 'billing_payment_failed',
          dedupeKey: `billing_payment_failed:${subId ?? userId}`,
          dedupeCooldownMs: 6 * 60 * 60_000,
          meta: {
            planTier: nextTier,
            effectiveDate: incomingPeriodEnd ?? undefined,
          },
        });
      }
      return { status: 200, body: { received: true, eventType, nextTier } };
    }

    // If this subscription currently has a refund pending approval, never re-activate paid tier from a routine subscription.updated webhook
    if (
      existingBillingStatus === 'refund_pending' &&
      (!subId || !existingSubId || subId === existingSubId)
    ) {
      const adjustments = await fetchAdjustmentsForBillingScope({
        subscriptionId: subId || existingSubId,
        transactionId: existingTxnId,
        timeoutMs: 6000,
      });
      const blocking = pickHighestPriorityBlockingAdjustment(adjustments);
      if (blocking || adjustments.length === 0) {
        return {
          status: 200,
          body: { received: true, eventType, nextTier: 'free', preservedRefundFreeze: true },
        };
      }
    }

    // Active / trialing subscription: check scheduled downgrade preservation
    const existingScheduledTier = normalizeCustomPlanTier(
      existingBilling.scheduledPlanTier,
    );
    const existingScheduledEffectiveAt =
      typeof existingBilling.scheduledEffectiveAt === 'string'
        ? existingBilling.scheduledEffectiveAt
        : null;
    const customDowngradeFrom = normalizeCustomPlanTier(
      data.custom_data?.scheduled_downgrade_from,
    );
    const customDowngradeUntil =
      typeof data.custom_data?.scheduled_downgrade_until === 'string'
        ? data.custom_data.scheduled_downgrade_until
        : null;

    const preservedHigherCandidate: PaidPlanTier | null =
      existingPlanTier !== 'free'
        ? existingPlanTier
        : customDowngradeFrom;
    const downgradeEffectiveUntil =
      existingScheduledEffectiveAt ?? customDowngradeUntil ?? incomingPeriodEnd;
    const untilMs = downgradeEffectiveUntil
      ? Date.parse(downgradeEffectiveUntil)
      : NaN;
    const incomingPeriodMs = incomingPeriodEnd
      ? Date.parse(incomingPeriodEnd)
      : NaN;

    const isScheduledDowngradeStillActive =
      Boolean(resolvedPaidTier && preservedHigherCandidate) &&
      PLAN_TIER_RANK[resolvedPaidTier!] < PLAN_TIER_RANK[preservedHigherCandidate!] &&
      Boolean(existingScheduledTier || customDowngradeFrom) &&
      Number.isFinite(untilMs) &&
      Date.now() < untilMs &&
      (!Number.isFinite(incomingPeriodMs) || incomingPeriodMs <= untilMs + 60_000);

    let scheduledCancelAt =
      data.scheduled_change?.action === 'cancel'
        ? data.scheduled_change.effective_at ?? incomingPeriodEnd ?? null
        : null;

    const wantsSingleMonthOnStart =
      (eventType === 'subscription.created' ||
        eventType === 'subscription.activated') &&
      (data.custom_data?.auto_renew === false ||
        data.custom_data?.auto_renew === 'false');
    let effectivePeriodEnd = incomingPeriodEnd;
    if (
      wantsSingleMonthOnStart &&
      !scheduledCancelAt &&
      subId &&
      PADDLE_SUB_REGEX.test(subId)
    ) {
      const cancelEndRes = await schedulePaddleSubscriptionCancelAtPeriodEndById(
        subId,
      );
      if (cancelEndRes.ok) {
        scheduledCancelAt = cancelEndRes.scheduledCancelAt;
        effectivePeriodEnd = cancelEndRes.currentPeriodEnd ?? effectivePeriodEnd;
      }
    }

    if (isScheduledDowngradeStillActive && preservedHigherCandidate && resolvedPaidTier) {
      await applyUserBillingUpdate({
        userId,
        nextPlanTier: preservedHigherCandidate,
        billingPatch: {
          environment,
          customerId: data.customer_id ?? null,
          subscriptionId: subId,
          priceId,
          status: subStatus || 'active',
          scheduledCancelAt,
          scheduledPlanTier: scheduledCancelAt ? null : resolvedPaidTier,
          scheduledPriceId: scheduledCancelAt ? null : priceId,
          scheduledEffectiveAt: scheduledCancelAt ? null : downgradeEffectiveUntil,
          currentPeriodEnd: effectivePeriodEnd,
        },
      });
      return {
        status: 200,
        body: {
          received: true,
          eventType,
          nextTier: preservedHigherCandidate,
          scheduledPlanTier: scheduledCancelAt ? null : resolvedPaidTier,
        },
      };
    }

    const nextTier: PlanTier =
      resolvedPaidTier ?? (existingPlanTier !== 'free' ? existingPlanTier : 'plus');

    await applyUserBillingUpdate({
      userId,
      nextPlanTier: nextTier,
      billingPatch: {
        environment,
        customerId: data.customer_id ?? null,
        subscriptionId: subId,
        priceId,
        status: subStatus || 'active',
        scheduledCancelAt,
        scheduledPlanTier: null,
        scheduledPriceId: null,
        scheduledEffectiveAt: null,
        currentPeriodEnd: effectivePeriodEnd,
      },
    });

    if (
      existingScheduledTier &&
      nextTier === existingScheduledTier &&
      existingPlanTier !== nextTier
    ) {
      pushBillingNotification({
        userId,
        category: 'billing_plan_activated',
        dedupeKey: `billing_downgrade_applied:${subId ?? userId}:${nextTier}`,
        dedupeCooldownMs: 60 * 60_000,
        meta: {
          planTier: nextTier,
          previousPlanTier: existingPlanTier,
        },
      });
    }

    return { status: 200, body: { received: true, eventType, nextTier } };
  }

  if (
    eventType === 'subscription.canceled' ||
    eventType === 'subscription.paused'
  ) {
    const subStatus = eventType === 'subscription.paused' ? 'paused' : 'canceled';
    const subId = data.id ?? data.subscription_id ?? null;
    await applyUserBillingUpdate({
      userId,
      nextPlanTier: 'free',
      billingPatch: {
        environment,
        customerId: data.customer_id ?? null,
        subscriptionId: subId,
        status: subStatus,
        scheduledCancelAt: null,
        scheduledPlanTier: null,
        scheduledPriceId: null,
        scheduledEffectiveAt: null,
      },
    });
    if (existingPlanTier !== 'free') {
      pushBillingNotification({
        userId,
        category: 'billing_plan_expired',
        dedupeKey: `billing_expired:${subId ?? userId}:${subStatus}`,
        dedupeCooldownMs: 12 * 60 * 60_000,
        meta: { previousPlanTier: existingPlanTier },
      });
    }
    return { status: 200, body: { received: true, eventType, nextTier: 'free' } };
  }

  if (eventType === 'adjustment.created' || eventType === 'adjustment.updated') {
    const adjAction = (data.action || '').trim().toLowerCase();
    const adjStatus = (data.status || '').trim().toLowerCase();
    const isPartialRefund = (data.type || '').trim().toLowerCase() === 'partial';

    let refundSubId =
      (typeof data.subscription_id === 'string' &&
      PADDLE_SUB_REGEX.test(data.subscription_id.trim())
        ? data.subscription_id.trim()
        : null) ??
      (existingSubId && PADDLE_SUB_REGEX.test(existingSubId) ? existingSubId : null);

    const refundTxnId =
      (typeof data.transaction_id === 'string' &&
      PADDLE_TXN_REGEX.test(data.transaction_id.trim())
        ? data.transaction_id.trim()
        : null) ??
      (existingTxnId && PADDLE_TXN_REGEX.test(existingTxnId) ? existingTxnId : null);

    if (!refundSubId && refundTxnId && cleanEnv(process.env.PADDLE_API_KEY)) {
      const txnLookup = await paddleApiRequest<PaddleApiTransaction>({
        method: 'GET',
        path: `/transactions/${encodeURIComponent(refundTxnId)}`,
        timeoutMs: 6000,
      });
      if (
        txnLookup.ok &&
        txnLookup.data.subscription_id &&
        PADDLE_SUB_REGEX.test(txnLookup.data.subscription_id.trim())
      ) {
        refundSubId = txnLookup.data.subscription_id.trim();
      }
    }

    if (isRefundOrDisputeAction(adjAction) && isBlockingAdjustmentStatus(adjStatus)) {
      const isApproved = adjStatus === 'approved';
      if (isApproved && refundSubId && !isPartialRefund) {
        await cancelPaddleSubscriptionImmediatelyIfActive(refundSubId);
      }

      const nextStatus = isApproved
        ? adjAction.startsWith('chargeback')
          ? 'chargeback'
          : 'refunded'
        : 'refund_pending';

      await applyUserBillingUpdate({
        userId,
        nextPlanTier: 'free',
        billingPatch: {
          environment,
          customerId: data.customer_id ?? undefined,
          subscriptionId: refundSubId,
          transactionId: refundTxnId,
          status: nextStatus,
          scheduledCancelAt: null,
          scheduledPlanTier: null,
          scheduledPriceId: null,
          scheduledEffectiveAt: null,
        },
      });

      const previousTierLabel =
        existingPlanTier !== 'free'
          ? existingPlanTier
          : resolvePlanTierFromPriceId(
              typeof existingBilling.priceId === 'string'
                ? existingBilling.priceId
                : null,
            ) ?? undefined;

      pushBillingNotification({
        userId,
        category: isApproved
          ? 'billing_refund_processed'
          : 'billing_refund_requested',
        dedupeKey: `${isApproved ? 'billing_refund' : 'billing_refund_req'}:${data.id ?? refundTxnId ?? userId}`,
        dedupeCooldownMs: 24 * 60 * 60_000,
        meta: {
          previousPlanTier: previousTierLabel,
        },
      });

      return {
        status: 200,
        body: {
          received: true,
          eventType,
          adjustmentStatus: adjStatus,
          billingStatus: nextStatus,
          nextTier: 'free',
        },
      };
    }

    // If a pending refund was rejected or reversed (or a chargeback reversed), restore active subscription if still live
    const isRejectedOrReversed =
      (isRefundOrDisputeAction(adjAction) &&
        (adjStatus === 'rejected' || adjStatus === 'reversed')) ||
      adjAction === 'chargeback_reverse';

    if (
      isRejectedOrReversed &&
      refundSubId &&
      cleanEnv(process.env.PADDLE_API_KEY) &&
      (existingBillingStatus === 'refund_pending' ||
        existingBillingStatus === 'chargeback')
    ) {
      const remainingAdjustments = await fetchAdjustmentsForBillingScope({
        subscriptionId: refundSubId,
        transactionId: refundTxnId,
        timeoutMs: 6000,
      });
      const stillBlocked = pickHighestPriorityBlockingAdjustment(remainingAdjustments);
      if (!stillBlocked) {
        const subCheck = await paddleApiRequest<PaddleApiSubscription>({
          method: 'GET',
          path: `/subscriptions/${encodeURIComponent(refundSubId)}`,
          timeoutMs: 6000,
        });
        if (subCheck.ok && isSubscriptionLiveStatus(subCheck.data.status)) {
          const { priceId: subPriceId, paidTier: subTier } =
            resolvePriceAndTierFromPayload(subCheck.data);
          if (subTier) {
            await applyUserBillingUpdate({
              userId,
              nextPlanTier: subTier,
              billingPatch: {
                environment,
                customerId: subCheck.data.customer_id ?? data.customer_id ?? undefined,
                subscriptionId: subCheck.data.id ?? refundSubId,
                transactionId: refundTxnId,
                priceId: subPriceId ?? undefined,
                status: subCheck.data.status ?? 'active',
                currentPeriodEnd:
                  subCheck.data.current_billing_period?.ends_at ?? existingPeriodEnd,
              },
            });
            pushBillingNotification({
              userId,
              category: 'billing_plan_activated',
              dedupeKey: `billing_refund_restored:${refundSubId}:${subTier}`,
              dedupeCooldownMs: 60_000,
              meta: { planTier: subTier },
            });
            return {
              status: 200,
              body: {
                received: true,
                eventType,
                adjustmentStatus: adjStatus,
                nextTier: subTier,
                restored: true,
              },
            };
          }
        }
      }
    }

    return { status: 200, body: { received: true, eventType, adjustmentStatus: adjStatus } };
  }

  return { status: 200, body: { received: true, eventType } };
}

export async function reconcilePaddleSubscriptionIfNeeded(
  authUser: AuthenticatedRequestUser,
  options?: { forceCheck?: boolean },
): Promise<AuthenticatedRequestUser> {
  let latestUser = authUser;
  const admin = getSupabaseAdminClient();
  if (admin) {
    try {
      const { data: userRes } = await admin.auth.admin.getUserById(authUser.userId);
      if (userRes?.user) {
        const freshMeta =
          userRes.user.app_metadata && typeof userRes.user.app_metadata === 'object'
            ? (userRes.user.app_metadata as Record<string, unknown>)
            : authUser.appMetadata;
        if (JSON.stringify(freshMeta ?? {}) !== JSON.stringify(authUser.appMetadata ?? {})) {
          clearUserVerificationCacheByUserId(authUser.userId);
        }
        latestUser = {
          ...authUser,
          email: userRes.user.email || authUser.email,
          appMetadata: freshMeta,
        };
      }
    } catch {
      // Fall back to token-verified metadata cleanly
    }
  }

  if (!cleanEnv(process.env.PADDLE_API_KEY)) {
    return latestUser;
  }

  const billingMeta = getBillingRecordFromUser(latestUser);
  const environment = getPaddleEnvironment();
  const storedEnv =
    typeof billingMeta?.environment === 'string'
      ? billingMeta.environment.trim().toLowerCase()
      : '';
  const currentPlanTier = resolveUserPlanTier(latestUser.email, latestUser.appMetadata);

  if (storedEnv && storedEnv !== environment) {
    if (!isAdminTestEmail(latestUser.email) && currentPlanTier !== 'free') {
      const resetRes = await applyUserBillingUpdate({
        userId: latestUser.userId,
        nextPlanTier: 'free',
        billingPatch: {
          environment,
          customerId: null,
          subscriptionId: null,
          transactionId: null,
          priceId: null,
          status: null,
          scheduledCancelAt: null,
          scheduledPlanTier: null,
          scheduledPriceId: null,
          scheduledEffectiveAt: null,
          currentPeriodEnd: null,
        },
      });
      if (resetRes.ok && admin) {
        const { data: freshRes, error } = await admin.auth.admin.getUserById(latestUser.userId);
        if (!error && freshRes?.user) {
          return {
            ...latestUser,
            appMetadata:
              freshRes.user.app_metadata && typeof freshRes.user.app_metadata === 'object'
                ? (freshRes.user.app_metadata as Record<string, unknown>)
                : latestUser.appMetadata,
          };
        }
      }
    }
    return latestUser;
  }

  const subscriptionId =
    typeof billingMeta?.subscriptionId === 'string' &&
    PADDLE_SUB_REGEX.test(billingMeta.subscriptionId.trim())
      ? billingMeta.subscriptionId.trim()
      : '';
  const transactionId =
    typeof billingMeta?.transactionId === 'string' &&
    PADDLE_TXN_REGEX.test(billingMeta.transactionId.trim())
      ? billingMeta.transactionId.trim()
      : '';

  if (!subscriptionId && !transactionId) return latestUser;

  const now = Date.now();
  const billingStatus =
    typeof billingMeta?.status === 'string'
      ? billingMeta.status.trim().toLowerCase()
      : '';
  const scheduledTier = normalizeCustomPlanTier(billingMeta?.scheduledPlanTier);
  const scheduledEffectiveMs =
    typeof billingMeta?.scheduledEffectiveAt === 'string'
      ? Date.parse(billingMeta.scheduledEffectiveAt)
      : NaN;
  const scheduledCancelMs =
    typeof billingMeta?.scheduledCancelAt === 'string'
      ? Date.parse(billingMeta.scheduledCancelAt)
      : NaN;
  const periodEndMs =
    typeof billingMeta?.currentPeriodEnd === 'string'
      ? Date.parse(billingMeta.currentPeriodEnd)
      : NaN;

  const needsUrgentReconcile =
    billingStatus === 'refund_pending' ||
    Boolean(
      scheduledTier && Number.isFinite(scheduledEffectiveMs) && now >= scheduledEffectiveMs,
    ) ||
    Boolean(Number.isFinite(scheduledCancelMs) && now >= scheduledCancelMs) ||
    Boolean(
      billingStatus === 'past_due' &&
        currentPlanTier !== 'free' &&
        Number.isFinite(periodEndMs) &&
        now >= periodEndMs,
    ) ||
    Boolean(
      isSubscriptionLiveStatus(billingStatus) &&
        currentPlanTier !== 'free' &&
        Number.isFinite(periodEndMs) &&
        now >= periodEndMs + 2 * 60 * 60 * 1000,
    );

  const needsPassiveReconcile =
    currentPlanTier !== 'free' && isSubscriptionLiveStatus(billingStatus);

  if (!options?.forceCheck && !needsUrgentReconcile && !needsPassiveReconcile) {
    return latestUser;
  }

  const cooldownMs =
    needsUrgentReconcile || options?.forceCheck
      ? URGENT_RECONCILE_COOLDOWN_MS
      : PASSIVE_RECONCILE_COOLDOWN_MS;
  const lastAttempt = reconcileAttemptCooldownMap.get(latestUser.userId);
  if (!options?.forceCheck && lastAttempt && now - lastAttempt < cooldownMs) {
    return latestUser;
  }
  if (reconcileAttemptCooldownMap.size > 4000) {
    reconcileAttemptCooldownMap.clear();
  }
  reconcileAttemptCooldownMap.set(latestUser.userId, now);

  let changed = false;

  // 1. Check Paddle adjustments for pending/approved refunds or disputes on the current subscription/transaction
  const adjustments = await fetchAdjustmentsForBillingScope({
    subscriptionId,
    transactionId,
    timeoutMs: 6000,
  });
  const blockingAdj = pickHighestPriorityBlockingAdjustment(adjustments);

  if (blockingAdj) {
    const adjStatus = (blockingAdj.status || '').trim().toLowerCase();
    const adjAction = (blockingAdj.action || '').trim().toLowerCase();
    const isApproved = adjStatus === 'approved';
    const isPartial = (blockingAdj.type || '').trim().toLowerCase() === 'partial';
    const nextStatus = isApproved
      ? adjAction.startsWith('chargeback')
        ? 'chargeback'
        : 'refunded'
      : 'refund_pending';

    if (isApproved && subscriptionId && !isPartial) {
      await cancelPaddleSubscriptionImmediatelyIfActive(subscriptionId);
    }

    if (currentPlanTier !== 'free' || billingStatus !== nextStatus) {
      await applyUserBillingUpdate({
        userId: latestUser.userId,
        nextPlanTier: 'free',
        billingPatch: {
          environment,
          subscriptionId: subscriptionId || null,
          transactionId: blockingAdj.transaction_id ?? transactionId ?? null,
          customerId: blockingAdj.customer_id ?? undefined,
          status: nextStatus,
          scheduledCancelAt: null,
          scheduledPlanTier: null,
          scheduledPriceId: null,
          scheduledEffectiveAt: null,
        },
      });

      const previousTierLabel =
        currentPlanTier !== 'free'
          ? currentPlanTier
          : resolvePlanTierFromPriceId(
              typeof billingMeta?.priceId === 'string'
                ? billingMeta.priceId
                : null,
            ) ?? undefined;

      pushBillingNotification({
        userId: latestUser.userId,
        category: isApproved
          ? 'billing_refund_processed'
          : 'billing_refund_requested',
        dedupeKey: `${isApproved ? 'billing_refund' : 'billing_refund_req'}:${blockingAdj.id ?? transactionId ?? latestUser.userId}`,
        dedupeCooldownMs: 24 * 60 * 60_000,
        meta: { previousPlanTier: previousTierLabel },
      });
      changed = true;
    }
  } else if (subscriptionId) {
    const subRes = await paddleApiRequest<PaddleApiSubscription>({
      method: 'GET',
      path: `/subscriptions/${encodeURIComponent(subscriptionId)}`,
      timeoutMs: 6000,
    });
    if (subRes.ok) {
      const sub = subRes.data;
      const subStatus = (sub.status || '').trim().toLowerCase();
      const subPeriodEnd = sub.current_billing_period?.ends_at ?? null;
      const subPeriodEndMs = subPeriodEnd ? Date.parse(subPeriodEnd) : NaN;

      if (subStatus === 'canceled' || subStatus === 'paused') {
        await applyUserBillingUpdate({
          userId: latestUser.userId,
          nextPlanTier: 'free',
          billingPatch: {
            environment,
            subscriptionId: sub.id ?? subscriptionId,
            customerId: sub.customer_id ?? undefined,
            status: billingStatus === 'refunded' ? 'refunded' : subStatus,
            scheduledCancelAt: null,
            scheduledPlanTier: null,
            scheduledPriceId: null,
            scheduledEffectiveAt: null,
            currentPeriodEnd: subPeriodEnd,
          },
        });
        if (currentPlanTier !== 'free') {
          pushBillingNotification({
            userId: latestUser.userId,
            category: 'billing_plan_expired',
            dedupeKey: `billing_expired:${subscriptionId}:${subStatus}`,
            dedupeCooldownMs: 12 * 60 * 60_000,
            meta: { previousPlanTier: currentPlanTier },
          });
        }
        changed = true;
      } else if (subStatus === 'past_due') {
        const periodExpired =
          !subPeriodEnd || (Number.isFinite(subPeriodEndMs) && subPeriodEndMs <= now);
        const nextTier: PlanTier = periodExpired ? 'free' : currentPlanTier;
        await applyUserBillingUpdate({
          userId: latestUser.userId,
          nextPlanTier: nextTier,
          billingPatch: {
            environment,
            subscriptionId: sub.id ?? subscriptionId,
            customerId: sub.customer_id ?? undefined,
            status: 'past_due',
            ...(periodExpired
              ? {
                  scheduledCancelAt: null,
                  scheduledPlanTier: null,
                  scheduledPriceId: null,
                  scheduledEffectiveAt: null,
                }
              : {}),
            currentPeriodEnd: subPeriodEnd,
          },
        });
        if (periodExpired && currentPlanTier !== 'free') {
          pushBillingNotification({
            userId: latestUser.userId,
            category: 'billing_plan_expired',
            dedupeKey: `billing_expired:${subscriptionId}:past_due`,
            dedupeCooldownMs: 12 * 60 * 60_000,
            meta: { previousPlanTier: currentPlanTier },
          });
        }
        changed = true;
      } else if (isSubscriptionLiveStatus(subStatus)) {
        const { priceId: subPriceId, paidTier: subTier } =
          resolvePriceAndTierFromPayload(sub);

        if (billingStatus === 'refund_pending' && subTier) {
          // A pending refund adjustment was rejected/reversed and the subscription remains live
          await applyUserBillingUpdate({
            userId: latestUser.userId,
            nextPlanTier: subTier,
            billingPatch: {
              environment,
              subscriptionId: sub.id ?? subscriptionId,
              customerId: sub.customer_id ?? undefined,
              priceId: subPriceId ?? undefined,
              status: subStatus,
              currentPeriodEnd: subPeriodEnd,
            },
          });
          pushBillingNotification({
            userId: latestUser.userId,
            category: 'billing_plan_activated',
            dedupeKey: `billing_refund_restored:${subscriptionId}:${subTier}`,
            dedupeCooldownMs: 60_000,
            meta: { planTier: subTier },
          });
          changed = true;
        } else {
          const advancedPastScheduled =
            Boolean(
              scheduledTier &&
                Number.isFinite(scheduledEffectiveMs) &&
                Number.isFinite(subPeriodEndMs) &&
                subPeriodEndMs > scheduledEffectiveMs + 60_000,
            ) ||
            Boolean(
              scheduledTier &&
                !isFutureIsoTimestamp(billingMeta?.scheduledEffectiveAt as string | undefined) &&
                subTier === scheduledTier,
            );

          const nextScheduledCancelAt =
            sub.scheduled_change?.action === 'cancel'
              ? sub.scheduled_change.effective_at ?? subPeriodEnd ?? null
              : null;

          if (advancedPastScheduled && subTier) {
            await applyUserBillingUpdate({
              userId: latestUser.userId,
              nextPlanTier: subTier,
              billingPatch: {
                environment,
                subscriptionId: sub.id ?? subscriptionId,
                customerId: sub.customer_id ?? undefined,
                priceId: subPriceId,
                status: subStatus,
                scheduledCancelAt: nextScheduledCancelAt,
                scheduledPlanTier: null,
                scheduledPriceId: null,
                scheduledEffectiveAt: null,
                currentPeriodEnd: subPeriodEnd,
              },
            });
            if (currentPlanTier !== subTier) {
              pushBillingNotification({
                userId: latestUser.userId,
                category: 'billing_plan_activated',
                dedupeKey: `billing_downgrade_applied:${subscriptionId}:${subTier}`,
                dedupeCooldownMs: 60 * 60_000,
                meta: {
                  planTier: subTier,
                  previousPlanTier: currentPlanTier,
                },
              });
            }
            changed = true;
          } else if (
            subPeriodEnd !== billingMeta?.currentPeriodEnd ||
            nextScheduledCancelAt !== billingMeta?.scheduledCancelAt ||
            subStatus !== billingStatus
          ) {
            await applyUserBillingUpdate({
              userId: latestUser.userId,
              nextPlanTier: currentPlanTier,
              billingPatch: {
                environment,
                subscriptionId: sub.id ?? subscriptionId,
                customerId: sub.customer_id ?? undefined,
                status: subStatus,
                scheduledCancelAt: nextScheduledCancelAt,
                currentPeriodEnd: subPeriodEnd,
              },
            });
            changed = true;
          }
        }
      }
    }
  }

  if (!changed) return latestUser;

  if (!admin) return latestUser;
  const { data: freshRes, error } = await admin.auth.admin.getUserById(latestUser.userId);
  if (error || !freshRes?.user) return latestUser;

  return {
    ...latestUser,
    appMetadata:
      freshRes.user.app_metadata && typeof freshRes.user.app_metadata === 'object'
        ? (freshRes.user.app_metadata as Record<string, unknown>)
        : latestUser.appMetadata,
  };
}

export function getCardIdForPlanTier(
  tier: PlanTier,
): PaidPlanCardId | 'free' {
  if (tier === 'free') return 'free';
  return TIER_TO_CARD_ID[tier];
}

export function getBillingSummaryFromUser(
  authUser: AuthenticatedRequestUser,
): {
  planTier: PlanTier;
  billingStatus: string | null;
  hasCustomerPortal: boolean;
  hasActiveSubscription: boolean;
  subscriptionId: string | null;
  scheduledCancelAt: string | null;
  scheduledPlanTier: PaidPlanTier | null;
  scheduledCardId: PaidPlanCardId | null;
  scheduledEffectiveAt: string | null;
  currentPeriodEnd: string | null;
} {
  const resolvedPlanTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const billingMeta =
    authUser.appMetadata?.billing &&
    typeof authUser.appMetadata.billing === 'object'
      ? (authUser.appMetadata.billing as Record<string, unknown>)
      : null;

  const currentEnv = getPaddleEnvironment();
  const billingEnv =
    typeof billingMeta?.environment === 'string'
      ? billingMeta.environment.trim().toLowerCase()
      : '';
  const isMismatchedEnv = Boolean(billingEnv && billingEnv !== currentEnv);

  if (isMismatchedEnv) {
    return {
      planTier: isAdminTestEmail(authUser.email) ? resolvedPlanTier : 'free',
      billingStatus: null,
      hasCustomerPortal: false,
      hasActiveSubscription: false,
      subscriptionId: null,
      scheduledCancelAt: null,
      scheduledPlanTier: null,
      scheduledCardId: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: null,
    };
  }

  const subscriptionId =
    typeof billingMeta?.subscriptionId === 'string' &&
    PADDLE_SUB_REGEX.test(billingMeta.subscriptionId.trim())
      ? billingMeta.subscriptionId.trim()
      : null;
  const billingStatus =
    typeof billingMeta?.status === 'string' ? billingMeta.status : null;
  const scheduledPlanTier = normalizeCustomPlanTier(billingMeta?.scheduledPlanTier);

  return {
    planTier: resolvedPlanTier,
    billingStatus,
    hasCustomerPortal: Boolean(
      typeof billingMeta?.customerId === 'string' &&
        /^ctm_[a-z0-9]+$/i.test(billingMeta.customerId),
    ),
    hasActiveSubscription: Boolean(
      subscriptionId && isSubscriptionLiveStatus(billingStatus),
    ),
    subscriptionId,
    scheduledCancelAt:
      typeof billingMeta?.scheduledCancelAt === 'string'
        ? billingMeta.scheduledCancelAt
        : null,
    scheduledPlanTier,
    scheduledCardId: scheduledPlanTier ? TIER_TO_CARD_ID[scheduledPlanTier] : null,
    scheduledEffectiveAt:
      typeof billingMeta?.scheduledEffectiveAt === 'string'
        ? billingMeta.scheduledEffectiveAt
        : null,
    currentPeriodEnd:
      typeof billingMeta?.currentPeriodEnd === 'string'
        ? billingMeta.currentPeriodEnd
        : null,
  };
}
