import crypto from 'node:crypto';
import {
  invalidateVerifiedTokenCacheForUser,
  registerUserPlanTier,
  resolveUserPlanTier,
  type AuthenticatedRequestUser,
  type PlanTier,
} from './planLimits.ts';
import { getSupabaseAdminClient } from './supabaseServer.ts';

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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PADDLE_TXN_REGEX = /^txn_[a-z0-9]{10,64}$/i;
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

export async function createPaddleCheckoutIntent(
  authUser: AuthenticatedRequestUser,
  planCardId: PaidPlanCardId,
): Promise<
  | {
      ok: true;
      environment: PaddleEnvironment;
      clientToken: string;
      priceId: string;
      planTier: PaidPlanTier;
      customerEmail: string;
      customData: { user_id: string; plan_tier: PaidPlanTier };
    }
  | {
      ok: false;
      status: number;
      notConfigured?: boolean;
      missingKeys?: string[];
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
        'La pasarela de prueba aún no tiene configuradas las variables de Paddle Sandbox.',
    };
  }

  return {
    ok: true,
    environment: config.environment,
    clientToken: config.clientToken,
    priceId,
    planTier,
    customerEmail: authUser.email,
    customData: {
      user_id: authUser.userId,
      plan_tier: planTier,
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

  registerUserPlanTier(input.userId, input.nextPlanTier);
  invalidateVerifiedTokenCacheForUser(input.userId);
  return { ok: true };
}

interface PaddleApiTransaction {
  id?: string;
  status?: string;
  customer_id?: string | null;
  subscription_id?: string | null;
  custom_data?: Record<string, unknown> | null;
  billing_period?: { ends_at?: string | null } | null;
  items?: Array<{
    price?: { id?: string | null } | null;
  }>;
}

export async function verifyAndSyncPaddleTransaction(
  authUser: AuthenticatedRequestUser,
  transactionId: string,
): Promise<
  | {
      ok: true;
      planTier: PlanTier;
      status: string;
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

    const firstPriceId = txn.items?.[0]?.price?.id ?? null;
    const resolvedTier =
      resolvePlanTierFromPriceId(firstPriceId) ??
      normalizeCustomPlanTier(txn.custom_data?.plan_tier);

    if (!resolvedTier) {
      return {
        ok: false,
        status: 400,
        error: 'No se reconoció el plan correspondiente al precio abonado.',
      };
    }

    const updateRes = await applyUserBillingUpdate({
      userId: authUser.userId,
      nextPlanTier: resolvedTier,
      billingPatch: {
        environment,
        customerId: txn.customer_id ?? null,
        subscriptionId: txn.subscription_id ?? null,
        transactionId: txn.id ?? cleanTxnId,
        priceId: firstPriceId,
        status: 'active',
        scheduledCancelAt: null,
        currentPeriodEnd: txn.billing_period?.ends_at ?? null,
      },
    });

    if (!updateRes.ok) {
      return {
        ok: false,
        status: 500,
        error: updateRes.error || 'No se pudo actualizar el plan de la cuenta.',
      };
    }

    return {
      ok: true,
      planTier: resolvedTier,
      status: 'active',
      environment,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error:
        err instanceof Error
          ? err.message
          : 'Error consultando la API de Paddle.',
    };
  } finally {
    clearTimeout(timeout);
  }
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

  const billingMeta =
    authUser.appMetadata?.billing &&
    typeof authUser.appMetadata.billing === 'object'
      ? (authUser.appMetadata.billing as Record<string, unknown>)
      : null;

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

  try {
    const response = await fetch(
      `${baseUrl}/customers/${encodeURIComponent(customerId)}/portal-sessions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(
          subscriptionId && /^sub_[a-z0-9]+$/i.test(subscriptionId)
            ? { subscription_ids: [subscriptionId] }
            : {},
        ),
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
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
  event_type?: string;
  data?: {
    id?: string;
    status?: string;
    action?: string;
    customer_id?: string | null;
    subscription_id?: string | null;
    transaction_id?: string | null;
    custom_data?: Record<string, unknown> | null;
    scheduled_change?: {
      action?: string | null;
      effective_at?: string | null;
    } | null;
    current_billing_period?: {
      ends_at?: string | null;
    } | null;
    items?: Array<{
      price?: { id?: string | null } | null;
    }>;
  };
}

async function resolveSupabaseUserIdFromWebhook(
  data: NonNullable<PaddleWebhookEnvelope['data']>,
): Promise<string | null> {
  const rawUserId =
    typeof data.custom_data?.user_id === 'string'
      ? data.custom_data.user_id.trim()
      : '';
  if (rawUserId && UUID_REGEX.test(rawUserId)) {
    return rawUserId;
  }

  const admin = getSupabaseAdminClient();
  const customerId =
    typeof data.customer_id === 'string' ? data.customer_id.trim() : '';
  if (!admin || !customerId) return null;

  // Fallback lookup by stored billing.customerId across auth users (first pages)
  try {
    let page = 1;
    while (page <= 10) {
      const { data: listRes, error } = await admin.auth.admin.listUsers({
        page,
        perPage: 100,
      });
      if (error || !listRes?.users?.length) break;
      for (const user of listRes.users) {
        const meta = user.app_metadata as Record<string, unknown> | undefined;
        const billing = meta?.billing as Record<string, unknown> | undefined;
        if (billing?.customerId === customerId) {
          return user.id;
        }
      }
      if (listRes.users.length < 100) break;
      page += 1;
    }
  } catch {
    return null;
  }

  return null;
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

  const userId = await resolveSupabaseUserIdFromWebhook(data);
  if (!userId) {
    return {
      status: 200,
      body: { received: true, skipped: 'user_not_mapped' },
    };
  }

  const environment = getPaddleEnvironment();
  const priceId = data.items?.[0]?.price?.id ?? null;
  const resolvedPaidTier =
    resolvePlanTierFromPriceId(priceId) ??
    normalizeCustomPlanTier(data.custom_data?.plan_tier);

  if (
    eventType === 'transaction.completed' ||
    eventType === 'transaction.paid'
  ) {
    if (resolvedPaidTier) {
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
          scheduledCancelAt: null,
        },
      });
    }
    return { status: 200, body: { received: true, eventType } };
  }

  if (
    eventType === 'subscription.activated' ||
    eventType === 'subscription.created' ||
    eventType === 'subscription.updated' ||
    eventType === 'subscription.resumed'
  ) {
    const subStatus = (data.status || '').trim().toLowerCase();
    const isCanceledOrPaused =
      subStatus === 'canceled' || subStatus === 'paused';
    const nextTier: PlanTier = isCanceledOrPaused
      ? 'free'
      : resolvedPaidTier ?? 'plus';

    await applyUserBillingUpdate({
      userId,
      nextPlanTier: nextTier,
      billingPatch: {
        environment,
        customerId: data.customer_id ?? null,
        subscriptionId: data.id ?? data.subscription_id ?? null,
        priceId,
        status: subStatus || 'active',
        scheduledCancelAt:
          data.scheduled_change?.action === 'cancel'
            ? data.scheduled_change.effective_at ?? null
            : null,
        currentPeriodEnd: data.current_billing_period?.ends_at ?? null,
      },
    });
    return { status: 200, body: { received: true, eventType, nextTier } };
  }

  if (
    eventType === 'subscription.canceled' ||
    eventType === 'subscription.paused'
  ) {
    await applyUserBillingUpdate({
      userId,
      nextPlanTier: 'free',
      billingPatch: {
        environment,
        customerId: data.customer_id ?? null,
        subscriptionId: data.id ?? data.subscription_id ?? null,
        status:
          eventType === 'subscription.paused' ? 'paused' : 'canceled',
        scheduledCancelAt: null,
      },
    });
    return { status: 200, body: { received: true, eventType, nextTier: 'free' } };
  }

  if (
    (eventType === 'adjustment.created' || eventType === 'adjustment.updated') &&
    (data.action || '').trim().toLowerCase() === 'refund' &&
    (data.status || '').trim().toLowerCase() === 'approved'
  ) {
    await applyUserBillingUpdate({
      userId,
      nextPlanTier: 'free',
      billingPatch: {
        environment,
        customerId: data.customer_id ?? null,
        subscriptionId: data.subscription_id ?? null,
        transactionId: data.transaction_id ?? null,
        status: 'refunded',
        scheduledCancelAt: null,
      },
    });
    return { status: 200, body: { received: true, eventType, nextTier: 'free' } };
  }

  return { status: 200, body: { received: true, eventType } };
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
  scheduledCancelAt: string | null;
  currentPeriodEnd: string | null;
} {
  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const billingMeta =
    authUser.appMetadata?.billing &&
    typeof authUser.appMetadata.billing === 'object'
      ? (authUser.appMetadata.billing as Record<string, unknown>)
      : null;

  return {
    planTier,
    billingStatus:
      typeof billingMeta?.status === 'string' ? billingMeta.status : null,
    hasCustomerPortal: Boolean(
      typeof billingMeta?.customerId === 'string' &&
        /^ctm_[a-z0-9]+$/i.test(billingMeta.customerId),
    ),
    scheduledCancelAt:
      typeof billingMeta?.scheduledCancelAt === 'string'
        ? billingMeta.scheduledCancelAt
        : null,
    currentPeriodEnd:
      typeof billingMeta?.currentPeriodEnd === 'string'
        ? billingMeta.currentPeriodEnd
        : null,
  };
}
