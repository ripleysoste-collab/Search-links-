import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { sanitizePublicErrorMessage } from './errorSanitizer.ts';
import { isOriginAllowed, normalizeExactOrigin, parseAllowedOrigins } from './originSecurity.ts';
import {
  clearUserVerificationCacheByUserId,
  getPlanDisplayName,
  isPlanTier,
  registerUserPlanTier,
  resolveUserPlanTier,
  type AuthenticatedRequestUser,
  type PlanTier,
} from './planLimits.ts';
import { pushServerNotification } from './serverNotificationsFeed.ts';
import { getSupabaseAdminClient } from './supabaseServer.ts';

export type PaidPlanTier = Exclude<PlanTier, 'free'>;
export type PaidPlanCardId = 'plus' | 'plusMax' | 'pro' | 'proMax';
export type CreemEnvironment = 'test' | 'production';

export interface StoredCreemBillingMetadata {
  provider: 'creem';
  environment: CreemEnvironment;
  customerId: string | null;
  subscriptionId: string | null;
  productId: string | null;
  status: string | null;
  planTier: PlanTier;
  singleMonth: boolean;
  scheduledCancelAt: string | null;
  scheduledPlanTier: PaidPlanTier | null;
  scheduledEffectiveAt: string | null;
  currentPeriodEnd: string | null;
  lastCheckoutId: string | null;
  lastOrderId: string | null;
  lastEventAt: string | null;
  updatedAt: string;
}

export interface ClientBillingConfigResponse {
  ok: true;
  configured: boolean;
  provider: 'creem' | null;
  environment: CreemEnvironment;
  missingKeys: string[];
  availablePlans: Record<PaidPlanCardId, boolean>;
}

export interface ClientBillingStatusResponse {
  ok: true;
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
}

const PAID_PLAN_ORDER: Record<PlanTier, number> = {
  free: 0,
  plus: 1,
  plus_max: 2,
  pro: 3,
  pro_max: 4,
};

const CREEM_FETCH_TIMEOUT_MS = 18_000;
const RECONCILE_THROTTLE_MS = 90_000;
const PROCESSED_EVENT_TTL_MS = 24 * 60 * 60 * 1000;

const lastReconcileByUser = new Map<string, number>();
const processedWebhookEvents = new Map<string, number>();

function cleanEnvValue(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']|["']$/g, '').trim();
}

function isPlaceholderValue(value: string): boolean {
  return /^(TU_|YOUR_|CHANGE_ME|REPLACE_|EXAMPLE_)/i.test(value);
}

function getUsableEnv(name: string): string {
  const val = cleanEnvValue(process.env[name]);
  if (!val || isPlaceholderValue(val)) return '';
  return val;
}

export function resolveCreemEnvironment(): CreemEnvironment {
  const rawEnv = getUsableEnv('CREEM_ENV').toLowerCase();
  if (rawEnv === 'production' || rawEnv === 'prod' || rawEnv === 'live') {
    return 'production';
  }
  if (rawEnv === 'test' || rawEnv === 'sandbox' || rawEnv === 'dev') {
    return 'test';
  }
  const apiKey = getUsableEnv('CREEM_API_KEY').toLowerCase();
  if (!apiKey) {
    return 'test';
  }
  if (
    apiKey.startsWith('creem_test_') ||
    apiKey.startsWith('ck_test_') ||
    apiKey.startsWith('test_')
  ) {
    return 'test';
  }
  return 'production';
}

export function getCreemApiBaseUrl(): string {
  return resolveCreemEnvironment() === 'production'
    ? 'https://api.creem.io/v1'
    : 'https://test-api.creem.io/v1';
}

export function mapPlanCardIdToTier(cardId: PaidPlanCardId): PaidPlanTier {
  switch (cardId) {
    case 'plus':
      return 'plus';
    case 'plusMax':
      return 'plus_max';
    case 'pro':
      return 'pro';
    case 'proMax':
      return 'pro_max';
  }
}

export function mapPlanTierToCardId(
  tier: PlanTier | null | undefined,
): PaidPlanCardId | null {
  switch (tier) {
    case 'plus':
      return 'plus';
    case 'plus_max':
      return 'plusMax';
    case 'pro':
      return 'pro';
    case 'pro_max':
      return 'proMax';
    default:
      return null;
  }
}

export function isPaidPlanCardId(value: unknown): value is PaidPlanCardId {
  return (
    value === 'plus' ||
    value === 'plusMax' ||
    value === 'pro' ||
    value === 'proMax'
  );
}

function normalizeProductIdValue(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  const match = clean.match(/\b(prod_[A-Za-z0-9_-]+)\b/);
  return match ? match[1] : clean;
}

function getProductIdForTier(tier: PaidPlanTier): string {
  switch (tier) {
    case 'plus':
      return normalizeProductIdValue(getUsableEnv('CREEM_PRODUCT_PLUS'));
    case 'plus_max':
      return normalizeProductIdValue(getUsableEnv('CREEM_PRODUCT_PLUS_MAX'));
    case 'pro':
      return normalizeProductIdValue(getUsableEnv('CREEM_PRODUCT_PRO'));
    case 'pro_max':
      return normalizeProductIdValue(getUsableEnv('CREEM_PRODUCT_PRO_MAX'));
  }
}

function resolveTierFromProductId(productId: string | null | undefined): PaidPlanTier | null {
  const clean = (productId || '').trim();
  if (!clean) return null;
  if (clean === getProductIdForTier('plus')) return 'plus';
  if (clean === getProductIdForTier('plus_max')) return 'plus_max';
  if (clean === getProductIdForTier('pro')) return 'pro';
  if (clean === getProductIdForTier('pro_max')) return 'pro_max';
  return null;
}

export function getCreemClientConfig(): ClientBillingConfigResponse {
  const apiKey = getUsableEnv('CREEM_API_KEY');
  const webhookSecret = getUsableEnv('CREEM_WEBHOOK_SECRET');
  const productPlus = getProductIdForTier('plus');
  const productPlusMax = getProductIdForTier('plus_max');
  const productPro = getProductIdForTier('pro');
  const productProMax = getProductIdForTier('pro_max');

  const missingKeys: string[] = [];
  if (!apiKey) missingKeys.push('CREEM_API_KEY');
  if (!webhookSecret) missingKeys.push('CREEM_WEBHOOK_SECRET');
  if (!productPlus) missingKeys.push('CREEM_PRODUCT_PLUS');
  if (!productPlusMax) missingKeys.push('CREEM_PRODUCT_PLUS_MAX');
  if (!productPro) missingKeys.push('CREEM_PRODUCT_PRO');
  if (!productProMax) missingKeys.push('CREEM_PRODUCT_PRO_MAX');

  const availablePlans: Record<PaidPlanCardId, boolean> = {
    plus: Boolean(productPlus),
    plusMax: Boolean(productPlusMax),
    pro: Boolean(productPro),
    proMax: Boolean(productProMax),
  };

  const hasAnyPlan = Object.values(availablePlans).some(Boolean);
  const configured = Boolean(apiKey && hasAnyPlan);

  return {
    ok: true,
    configured,
    provider: configured ? 'creem' : null,
    environment: resolveCreemEnvironment(),
    missingKeys,
    availablePlans,
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readStringField(
  obj: Record<string, unknown> | null | undefined,
  ...keys: string[]
): string | null {
  if (!obj) return null;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return null;
}

function extractIdOrField(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim();
  }
  const rec = asRecord(raw);
  return readStringField(rec, 'id');
}

function normalizeIsoDate(raw: unknown): string | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const ms = raw > 1e12 ? raw : raw * 1000;
    return new Date(ms).toISOString();
  }
  if (typeof raw === 'string' && raw.trim()) {
    const parsed = Date.parse(raw.trim());
    if (Number.isFinite(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  return null;
}

function parseStoredBilling(
  appMetadata: Record<string, unknown> | null | undefined,
): StoredCreemBillingMetadata | null {
  const rawBilling = asRecord(appMetadata?.billing);
  if (!rawBilling) return null;
  if (rawBilling.provider !== 'creem') return null;

  const env: CreemEnvironment =
    rawBilling.environment === 'production' ? 'production' : 'test';
  const planTier = isPlanTier(rawBilling.planTier) ? rawBilling.planTier : 'free';
  const scheduledPlanTier =
    isPlanTier(rawBilling.scheduledPlanTier) &&
    rawBilling.scheduledPlanTier !== 'free'
      ? rawBilling.scheduledPlanTier
      : null;

  return {
    provider: 'creem',
    environment: env,
    customerId: readStringField(rawBilling, 'customerId'),
    subscriptionId: readStringField(rawBilling, 'subscriptionId'),
    productId: readStringField(rawBilling, 'productId'),
    status: readStringField(rawBilling, 'status'),
    planTier,
    singleMonth: rawBilling.singleMonth === true,
    scheduledCancelAt: normalizeIsoDate(rawBilling.scheduledCancelAt),
    scheduledPlanTier,
    scheduledEffectiveAt: normalizeIsoDate(rawBilling.scheduledEffectiveAt),
    currentPeriodEnd: normalizeIsoDate(rawBilling.currentPeriodEnd),
    lastCheckoutId: readStringField(rawBilling, 'lastCheckoutId'),
    lastOrderId: readStringField(rawBilling, 'lastOrderId'),
    lastEventAt: normalizeIsoDate(rawBilling.lastEventAt),
    updatedAt: normalizeIsoDate(rawBilling.updatedAt) || new Date().toISOString(),
  };
}

function isBillingInCurrentEnvironment(
  billing: StoredCreemBillingMetadata | null,
): billing is StoredCreemBillingMetadata {
  if (!billing) return false;
  return billing.environment === resolveCreemEnvironment();
}

function isSubscriptionStatusActive(status: string | null | undefined): boolean {
  const s = (status || '').trim().toLowerCase();
  return (
    s === 'active' ||
    s === 'trialing' ||
    s === 'scheduled_cancel' ||
    s === 'paid'
  );
}

export function buildBillingStatusResponse(
  email?: string | null,
  appMetadata?: Record<string, unknown> | null,
): ClientBillingStatusResponse {
  const stored = parseStoredBilling(appMetadata);
  const currentEnvBilling = isBillingInCurrentEnvironment(stored)
    ? stored
    : null;

  let planTier = resolveUserPlanTier(email, appMetadata);
  // Isolate test billing subscriptions from leaking paid tiers into production
  if (
    stored &&
    !currentEnvBilling &&
    stored.planTier !== 'free' &&
    planTier === stored.planTier
  ) {
    planTier = 'free';
  }

  const status = currentEnvBilling?.status ?? null;
  const hasActiveSubscription = Boolean(
    currentEnvBilling?.subscriptionId && isSubscriptionStatusActive(status),
  );
  const hasCustomerPortal = Boolean(currentEnvBilling?.customerId);
  const scheduledPlanTier = currentEnvBilling?.scheduledPlanTier ?? null;

  return {
    ok: true,
    planTier,
    billingStatus: status,
    hasCustomerPortal,
    hasActiveSubscription,
    subscriptionId: hasActiveSubscription
      ? currentEnvBilling?.subscriptionId ?? null
      : null,
    scheduledCancelAt: currentEnvBilling?.scheduledCancelAt ?? null,
    scheduledPlanTier,
    scheduledCardId: mapPlanTierToCardId(scheduledPlanTier),
    scheduledEffectiveAt: currentEnvBilling?.scheduledEffectiveAt ?? null,
    currentPeriodEnd: currentEnvBilling?.currentPeriodEnd ?? null,
  };
}

async function creemApiRequest<T = Record<string, unknown>>(
  method: 'GET' | 'POST',
  apiPath: string,
  body?: unknown,
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const apiKey = getUsableEnv('CREEM_API_KEY');
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'Falta configurar CREEM_API_KEY en el servidor.',
    };
  }

  const baseUrl = getCreemApiBaseUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CREEM_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}${apiPath}`, {
      method,
      headers: {
        'x-api-key': apiKey,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      const rec = asRecord(parsed);
      const rawMessages = Array.isArray(rec?.message)
        ? rec.message
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim())
            .join('; ')
        : '';
      const upstreamMsg =
        rawMessages ||
        readStringField(rec, 'message', 'error', 'detail') ||
        `Error HTTP ${response.status} en Creem.`;
      console.error('[creemBilling] API error', {
        method,
        apiPath,
        env: resolveCreemEnvironment(),
        status: response.status,
        traceId: readStringField(rec, 'trace_id', 'traceId'),
        message: upstreamMsg,
      });
      return {
        ok: false,
        status: response.status >= 400 && response.status < 500 ? response.status : 502,
        error: sanitizePublicErrorMessage(
          upstreamMsg,
          'No se pudo completar la operación con el proveedor de pagos.',
        ),
      };
    }

    return { ok: true, data: (parsed ?? {}) as T };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 504,
      error: isAbort
        ? 'El proveedor de pagos tardó demasiado en responder. Intenta nuevamente.'
        : 'No se pudo conectar con el proveedor de pagos.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSupabaseUserById(userId: string): Promise<{
  id: string;
  email: string;
  appMetadata: Record<string, unknown>;
} | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error || !data?.user?.id) return null;
    return {
      id: data.user.id,
      email: (data.user.email || '').trim().toLowerCase(),
      appMetadata: asRecord(data.user.app_metadata) ?? {},
    };
  } catch {
    return null;
  }
}

async function findSupabaseUserByCustomerOrEmail(options: {
  userId?: string | null;
  customerId?: string | null;
  email?: string | null;
}): Promise<{
  id: string;
  email: string;
  appMetadata: Record<string, unknown>;
} | null> {
  if (options.userId) {
    const direct = await fetchSupabaseUserById(options.userId);
    if (direct) return direct;
  }

  const admin = getSupabaseAdminClient();
  if (!admin) return null;

  const targetCustomerId = (options.customerId || '').trim();
  const targetEmail = (options.email || '').trim().toLowerCase();
  if (!targetCustomerId && !targetEmail) return null;

  try {
    let page = 1;
    const perPage = 200;
    while (page <= 10) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
      if (error || !Array.isArray(data?.users) || data.users.length === 0) {
        break;
      }
      for (const u of data.users) {
        const meta = asRecord(u.app_metadata) ?? {};
        const billing = asRecord(meta.billing);
        const uCustomerId = readStringField(billing, 'customerId');
        const uEmail = (u.email || '').trim().toLowerCase();
        if (
          (targetCustomerId && uCustomerId === targetCustomerId) ||
          (targetEmail && uEmail === targetEmail)
        ) {
          return {
            id: u.id,
            email: uEmail,
            appMetadata: meta,
          };
        }
      }
      if (data.users.length < perPage) break;
      page++;
    }
  } catch {
    return null;
  }

  return null;
}

async function persistUserBillingMetadata(input: {
  userId: string;
  existingAppMetadata: Record<string, unknown> | undefined;
  planTier: PlanTier;
  billing: StoredCreemBillingMetadata;
}): Promise<boolean> {
  const admin = getSupabaseAdminClient();
  if (!admin) return false;

  const nextAppMetadata: Record<string, unknown> = {
    ...(input.existingAppMetadata ?? {}),
    plan: input.planTier,
    tier: input.planTier,
    billing: input.billing,
  };

  try {
    const { error } = await admin.auth.admin.updateUserById(input.userId, {
      app_metadata: nextAppMetadata,
    });
    if (error) return false;
    registerUserPlanTier(input.userId, input.planTier);
    clearUserVerificationCacheByUserId(input.userId);
    return true;
  } catch {
    return false;
  }
}

export function resolveSafeBillingReturnBaseUrl(
  headers: IncomingHttpHeaders,
  rawReturnUrl?: unknown,
): string {
  const allowedOrigins = parseAllowedOrigins();
  if (typeof rawReturnUrl === 'string' && rawReturnUrl.trim()) {
    try {
      const parsed = new URL(rawReturnUrl.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const normalized = normalizeExactOrigin(parsed.origin);
        if (normalized && isOriginAllowed(normalized, allowedOrigins)) {
          return `${normalized}/planes`;
        }
      }
    } catch {
      // Ignore untrusted returnUrl
    }
  }

  const originHeader =
    typeof headers.origin === 'string' ? headers.origin.trim() : '';
  const normalizedOrigin = normalizeExactOrigin(originHeader);
  if (normalizedOrigin && isOriginAllowed(normalizedOrigin, allowedOrigins)) {
    return `${normalizedOrigin}/planes`;
  }

  const appUrl = getUsableEnv('APP_URL') || getUsableEnv('RENDER_EXTERNAL_URL');
  if (appUrl) {
    const normalizedApp = normalizeExactOrigin(appUrl);
    if (normalizedApp) {
      return `${normalizedApp}/planes`;
    }
  }

  const host =
    typeof headers['x-forwarded-host'] === 'string'
      ? headers['x-forwarded-host'].split(',')[0].trim()
      : typeof headers.host === 'string'
        ? headers.host.trim()
        : '';
  const proto =
    typeof headers['x-forwarded-proto'] === 'string'
      ? headers['x-forwarded-proto'].split(',')[0].trim()
      : 'https';
  if (host) {
    return `${proto}://${host}/planes`;
  }

  return 'https://botvexapi.com/planes';
}

export async function createCreemCheckoutSession(
  authUser: AuthenticatedRequestUser,
  headers: IncomingHttpHeaders,
  input: {
    planCardId: PaidPlanCardId;
    autoRenew?: boolean;
    returnUrl?: string;
  },
): Promise<
  | {
      ok: true;
      checkoutUrl: string;
      checkoutId: string;
      environment: CreemEnvironment;
    }
  | { ok: false; status: number; error: string }
> {
  const targetTier = mapPlanCardIdToTier(input.planCardId);
  const productId = getProductIdForTier(targetTier);
  if (!productId) {
    return {
      ok: false,
      status: 503,
      error: `Falta configurar el producto de Creem para ${getPlanDisplayName(targetTier)}.`,
    };
  }

  const existingBilling = parseStoredBilling(authUser.appMetadata);
  const activeSameEnv = isBillingInCurrentEnvironment(existingBilling)
    ? existingBilling
    : null;
  if (
    activeSameEnv?.subscriptionId &&
    isSubscriptionStatusActive(activeSameEnv.status)
  ) {
    return {
      ok: false,
      status: 409,
      error:
        'Ya tienes una suscripción activa. Cambia de plan directamente desde la tarjeta correspondiente.',
    };
  }

  const singleMonth = input.autoRenew === false;
  const baseReturnUrl = resolveSafeBillingReturnBaseUrl(headers, input.returnUrl);
  const successUrl = `${baseReturnUrl}?billing=success&tier=${encodeURIComponent(targetTier)}${
    singleMonth ? '&single_month=1' : ''
  }`;

  const customerPayload: Record<string, string> = {};
  if (activeSameEnv?.customerId) {
    customerPayload.id = activeSameEnv.customerId;
  } else if (authUser.email) {
    customerPayload.email = authUser.email;
  }

  const requestBody: Record<string, unknown> = {
    product_id: productId,
    request_id: `botvex_${authUser.userId}_${Date.now()}`,
    success_url: successUrl,
    ...(Object.keys(customerPayload).length > 0
      ? { customer: customerPayload }
      : {}),
    metadata: {
      userId: authUser.userId,
      userEmail: authUser.email,
      targetTier,
      singleMonth: singleMonth ? 'true' : 'false',
    },
  };

  let result = await creemApiRequest<Record<string, unknown>>(
    'POST',
    '/checkouts',
    requestBody,
  );
  if (!result.ok && activeSameEnv?.customerId && authUser.email) {
    result = await creemApiRequest<Record<string, unknown>>(
      'POST',
      '/checkouts',
      {
        ...requestBody,
        customer: { email: authUser.email },
      },
    );
  }
  if (!result.ok) {
    return result;
  }

  const checkoutUrl = readStringField(
    result.data,
    'checkout_url',
    'checkoutUrl',
    'url',
  );
  const checkoutId = readStringField(result.data, 'id') || '';

  if (!checkoutUrl) {
    return {
      ok: false,
      status: 502,
      error: 'Creem no devolvió la URL de pago.',
    };
  }

  return {
    ok: true,
    checkoutUrl,
    checkoutId,
    environment: resolveCreemEnvironment(),
  };
}

async function applyScheduledCancelToCreem(
  subscriptionId: string,
  mode: 'scheduled' | 'immediate',
): Promise<{ ok: boolean; currentPeriodEnd: string | null; status: string | null; error?: string }> {
  const res = await creemApiRequest<Record<string, unknown>>(
    'POST',
    `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
    { mode },
  );
  if (!res.ok) {
    return {
      ok: false,
      currentPeriodEnd: null,
      status: null,
      error: res.error,
    };
  }
  const currentPeriodEnd = normalizeIsoDate(
    res.data.current_period_end_date ?? res.data.currentPeriodEndDate,
  );
  const status = readStringField(res.data, 'status');
  return {
    ok: true,
    currentPeriodEnd,
    status,
  };
}

async function fetchCreemSubscription(
  subscriptionId: string,
): Promise<Record<string, unknown> | null> {
  const cleanId = subscriptionId.trim();
  if (!cleanId) return null;
  const res = await creemApiRequest<Record<string, unknown>>(
    'GET',
    `/subscriptions?subscription_id=${encodeURIComponent(cleanId)}`,
  );
  if (!res.ok) return null;
  return res.data;
}

export async function syncCreemCheckoutForUser(
  authUser: AuthenticatedRequestUser,
  input: {
    checkoutId?: string;
    subscriptionId?: string;
  },
): Promise<
  | ({
      ok: true;
      activated: boolean;
      singleMonth: boolean;
      activatedPlanTier: PlanTier;
    } & ClientBillingStatusResponse)
  | { ok: false; status: number; error: string }
> {
  const checkoutId = (input.checkoutId || '').trim();
  let subId = (input.subscriptionId || '').trim();
  let customerId: string | null = null;
  let productId: string | null = null;
  let orderId: string | null = null;
  let singleMonth = false;
  let targetTier: PaidPlanTier | null = null;
  let currentPeriodEnd: string | null = null;
  let subStatus: string | null = null;
  let activated = false;

  if (checkoutId) {
    const checkoutRes = await creemApiRequest<Record<string, unknown>>(
      'GET',
      `/checkouts?checkout_id=${encodeURIComponent(checkoutId)}`,
    );
    if (!checkoutRes.ok) {
      return checkoutRes;
    }

    const checkout = checkoutRes.data;
    const metadata = asRecord(checkout.metadata);
    const metaUserId = readStringField(metadata, 'userId');
    const customerObj = asRecord(checkout.customer);
    const checkoutEmail = (
      readStringField(customerObj, 'email') ||
      readStringField(metadata, 'userEmail') ||
      ''
    ).toLowerCase();

    if (
      metaUserId &&
      metaUserId !== authUser.userId &&
      (!checkoutEmail || checkoutEmail !== authUser.email.toLowerCase())
    ) {
      return {
        ok: false,
        status: 403,
        error: 'Este pago pertenece a otra cuenta.',
      };
    }

    customerId = extractIdOrField(checkout.customer);
    productId = extractIdOrField(checkout.product);
    subId = extractIdOrField(checkout.subscription) || subId;
    orderId = extractIdOrField(checkout.order);

    const metaTier = readStringField(metadata, 'targetTier');
    if (isPlanTier(metaTier) && metaTier !== 'free') {
      targetTier = metaTier;
    }
    targetTier = targetTier || resolveTierFromProductId(productId);
    singleMonth = readStringField(metadata, 'singleMonth') === 'true';

    const checkoutStatus = (readStringField(checkout, 'status') || '').toLowerCase();
    if (checkoutStatus === 'completed' || checkoutStatus === 'paid') {
      activated = true;
    }
  }

  if (subId) {
    const sub = await fetchCreemSubscription(subId);
    if (sub) {
      customerId = customerId || extractIdOrField(sub.customer);
      productId = productId || extractIdOrField(sub.product);
      subStatus = readStringField(sub, 'status');
      currentPeriodEnd = normalizeIsoDate(
        sub.current_period_end_date ?? sub.currentPeriodEndDate,
      );
      targetTier = targetTier || resolveTierFromProductId(productId);
      if (isSubscriptionStatusActive(subStatus)) {
        activated = true;
      }
    }
  }

  if (!activated || !targetTier) {
    const fallbackStatus = buildBillingStatusResponse(
      authUser.email,
      authUser.appMetadata,
    );
    return {
      ...fallbackStatus,
      activated: false,
      singleMonth: false,
      activatedPlanTier: fallbackStatus.planTier,
    };
  }

  let effectiveStatus = (subStatus || 'active').toLowerCase();
  let scheduledCancelAt: string | null =
    effectiveStatus === 'scheduled_cancel' ? currentPeriodEnd : null;

  if (singleMonth && subId && effectiveStatus !== 'scheduled_cancel') {
    const cancelRes = await applyScheduledCancelToCreem(subId, 'scheduled');
    if (cancelRes.ok) {
      effectiveStatus = 'scheduled_cancel';
      currentPeriodEnd = cancelRes.currentPeriodEnd || currentPeriodEnd;
      scheduledCancelAt = currentPeriodEnd;
    }
  }

  const nextBilling: StoredCreemBillingMetadata = {
    provider: 'creem',
    environment: resolveCreemEnvironment(),
    customerId: customerId || parseStoredBilling(authUser.appMetadata)?.customerId || null,
    subscriptionId: subId || null,
    productId: productId || getProductIdForTier(targetTier) || null,
    status: effectiveStatus,
    planTier: targetTier,
    singleMonth,
    scheduledCancelAt,
    scheduledPlanTier: null,
    scheduledEffectiveAt: null,
    currentPeriodEnd,
    lastCheckoutId: checkoutId || null,
    lastOrderId: orderId || null,
    lastEventAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await persistUserBillingMetadata({
    userId: authUser.userId,
    existingAppMetadata: authUser.appMetadata,
    planTier: targetTier,
    billing: nextBilling,
  });

  pushServerNotification({
    userId: authUser.userId,
    category: 'billing_plan_activated',
    meta: {
      planTier: targetTier,
      effectiveDate: scheduledCancelAt || currentPeriodEnd || undefined,
    },
    dedupeKey: `billing_activated:${targetTier}:${subId || checkoutId}`,
    dedupeCooldownMs: 60_000,
  });

  const updatedMeta = {
    ...authUser.appMetadata,
    plan: targetTier,
    tier: targetTier,
    billing: nextBilling,
  };
  return {
    ...buildBillingStatusResponse(authUser.email, updatedMeta),
    activated: true,
    singleMonth,
    activatedPlanTier: targetTier,
  };
}

export async function reconcileCreemSubscriptionIfNeeded(
  authUser: AuthenticatedRequestUser,
): Promise<AuthenticatedRequestUser> {
  const stored = parseStoredBilling(authUser.appMetadata);
  if (!isBillingInCurrentEnvironment(stored) || !stored.subscriptionId) {
    return authUser;
  }

  // If a scheduled downgrade's period end already passed, promote immediately if needed
  const nowMs = Date.now();
  const scheduledEffMs = stored.scheduledEffectiveAt
    ? Date.parse(stored.scheduledEffectiveAt)
    : Number.NaN;
  const periodEndMs = stored.currentPeriodEnd
    ? Date.parse(stored.currentPeriodEnd)
    : Number.NaN;
  const duePassed =
    (Number.isFinite(scheduledEffMs) && scheduledEffMs <= nowMs) ||
    (Number.isFinite(periodEndMs) && periodEndMs <= nowMs);

  const lastCheck = lastReconcileByUser.get(authUser.userId) ?? 0;
  if (!duePassed && nowMs - lastCheck < RECONCILE_THROTTLE_MS) {
    return authUser;
  }
  lastReconcileByUser.set(authUser.userId, nowMs);

  const sub = await fetchCreemSubscription(stored.subscriptionId);
  if (!sub) return authUser;

  const remoteStatus = (readStringField(sub, 'status') || stored.status || '').toLowerCase();
  const remoteCustomerId = extractIdOrField(sub.customer) || stored.customerId;
  const remoteProductId = extractIdOrField(sub.product) || stored.productId;
  const remoteTier = resolveTierFromProductId(remoteProductId);
  const remotePeriodEnd =
    normalizeIsoDate(sub.current_period_end_date ?? sub.currentPeriodEndDate) ||
    stored.currentPeriodEnd;

  let nextPlanTier: PlanTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  let nextScheduledTier = stored.scheduledPlanTier;
  let nextScheduledEffectiveAt = stored.scheduledEffectiveAt;
  let nextScheduledCancelAt =
    remoteStatus === 'scheduled_cancel' ? remotePeriodEnd : null;

  if (remoteStatus === 'canceled' || remoteStatus === 'expired') {
    nextPlanTier = 'free';
    nextScheduledTier = null;
    nextScheduledEffectiveAt = null;
    nextScheduledCancelAt = null;
  } else if (nextScheduledTier && Number.isFinite(scheduledEffMs) && scheduledEffMs <= nowMs) {
    nextPlanTier = nextScheduledTier;
    nextScheduledTier = null;
    nextScheduledEffectiveAt = null;
  } else if (
    remoteTier &&
    !nextScheduledTier &&
    isSubscriptionStatusActive(remoteStatus)
  ) {
    nextPlanTier = remoteTier;
  }

  const nextBilling: StoredCreemBillingMetadata = {
    ...stored,
    customerId: remoteCustomerId,
    productId: remoteProductId,
    status: remoteStatus || stored.status,
    planTier: nextPlanTier,
    scheduledCancelAt: nextScheduledCancelAt,
    scheduledPlanTier: nextScheduledTier,
    scheduledEffectiveAt: nextScheduledEffectiveAt,
    currentPeriodEnd: remotePeriodEnd,
    updatedAt: new Date().toISOString(),
  };

  const changed =
    nextPlanTier !== resolveUserPlanTier(authUser.email, authUser.appMetadata) ||
    nextBilling.status !== stored.status ||
    nextBilling.currentPeriodEnd !== stored.currentPeriodEnd ||
    nextBilling.scheduledPlanTier !== stored.scheduledPlanTier;

  if (changed) {
    await persistUserBillingMetadata({
      userId: authUser.userId,
      existingAppMetadata: authUser.appMetadata,
      planTier: nextPlanTier,
      billing: nextBilling,
    });
    return {
      ...authUser,
      appMetadata: {
        ...authUser.appMetadata,
        plan: nextPlanTier,
        tier: nextPlanTier,
        billing: nextBilling,
      },
    };
  }

  return authUser;
}

export async function createCreemPortalSessionForUser(
  authUser: AuthenticatedRequestUser,
): Promise<{ ok: true; portalUrl: string } | { ok: false; status: number; error: string }> {
  const stored = parseStoredBilling(authUser.appMetadata);
  const currentEnvBilling = isBillingInCurrentEnvironment(stored) ? stored : null;
  let customerId = currentEnvBilling?.customerId || null;

  if (!customerId && currentEnvBilling?.subscriptionId) {
    const sub = await fetchCreemSubscription(currentEnvBilling.subscriptionId);
    customerId = extractIdOrField(sub?.customer);
  }

  if (!customerId) {
    return {
      ok: false,
      status: 404,
      error: 'No encontramos un perfil de facturación activo para abrir el portal.',
    };
  }

  const res = await creemApiRequest<Record<string, unknown>>(
    'POST',
    '/customers/billing',
    { customer_id: customerId },
  );
  if (!res.ok) return res;

  const portalUrl = readStringField(
    res.data,
    'customer_portal_link',
    'customerPortalLink',
    'url',
  );
  if (!portalUrl) {
    return {
      ok: false,
      status: 502,
      error: 'Creem no devolvió el enlace del portal de facturación.',
    };
  }

  return { ok: true, portalUrl };
}

export async function previewCreemPlanChangeForUser(
  authUser: AuthenticatedRequestUser,
  input: { planCardId: PaidPlanCardId },
): Promise<
  | {
      ok: true;
      mode: 'upgrade' | 'downgrade' | 'restore';
      currentTier: PlanTier;
      targetTier: PaidPlanTier;
      amountLabel: string | null;
      effectiveAt: string | null;
    }
  | { ok: false; status: number; error: string }
> {
  const stored = parseStoredBilling(authUser.appMetadata);
  const currentEnvBilling = isBillingInCurrentEnvironment(stored) ? stored : null;
  if (
    !currentEnvBilling?.subscriptionId ||
    !isSubscriptionStatusActive(currentEnvBilling.status)
  ) {
    return {
      ok: false,
      status: 409,
      error: 'No tienes una suscripción activa para modificar.',
    };
  }

  const currentTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const targetTier = mapPlanCardIdToTier(input.planCardId);

  if (targetTier === currentTier) {
    return {
      ok: true,
      mode: 'restore',
      currentTier,
      targetTier,
      amountLabel: null,
      effectiveAt: currentEnvBilling.currentPeriodEnd,
    };
  }

  const isUpgrade = PAID_PLAN_ORDER[targetTier] > PAID_PLAN_ORDER[currentTier];
  return {
    ok: true,
    mode: isUpgrade ? 'upgrade' : 'downgrade',
    currentTier,
    targetTier,
    amountLabel: null,
    effectiveAt: isUpgrade ? null : currentEnvBilling.currentPeriodEnd,
  };
}

export async function changeCreemPlanForUser(
  authUser: AuthenticatedRequestUser,
  input: { planCardId: PaidPlanCardId },
): Promise<
  | ({
      ok: true;
      mode: 'upgrade' | 'downgrade' | 'restore';
      targetTier: PaidPlanTier;
      effectiveAt: string | null;
    } & ClientBillingStatusResponse)
  | { ok: false; status: number; error: string }
> {
  const stored = parseStoredBilling(authUser.appMetadata);
  const currentEnvBilling = isBillingInCurrentEnvironment(stored) ? stored : null;
  if (
    !currentEnvBilling?.subscriptionId ||
    !isSubscriptionStatusActive(currentEnvBilling.status)
  ) {
    return {
      ok: false,
      status: 409,
      error: 'No tienes una suscripción activa para modificar.',
    };
  }

  const currentTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const targetTier = mapPlanCardIdToTier(input.planCardId);
  const targetProductId = getProductIdForTier(targetTier);
  if (!targetProductId) {
    return {
      ok: false,
      status: 503,
      error: `Falta configurar el producto de Creem para ${getPlanDisplayName(targetTier)}.`,
    };
  }

  if (targetTier === currentTier) {
    return resumeCreemSubscriptionForUser(authUser).then((res) => {
      if (!res.ok) return res;
      return {
        ...res,
        mode: 'restore' as const,
        targetTier,
        effectiveAt: null,
      };
    });
  }

  const isUpgrade = PAID_PLAN_ORDER[targetTier] > PAID_PLAN_ORDER[currentTier];
  const updateBehavior = isUpgrade ? 'proration-charge-immediately' : 'proration-none';

  // If subscription was scheduled_cancel, resume first so Creem permits product update cleanly
  if (currentEnvBilling.status === 'scheduled_cancel') {
    await creemApiRequest(
      'POST',
      `/subscriptions/${encodeURIComponent(currentEnvBilling.subscriptionId)}/resume`,
    );
  }

  const upgradeRes = await creemApiRequest<Record<string, unknown>>(
    'POST',
    `/subscriptions/${encodeURIComponent(currentEnvBilling.subscriptionId)}/upgrade`,
    {
      product_id: targetProductId,
      update_behavior: updateBehavior,
    },
  );
  if (!upgradeRes.ok) {
    return upgradeRes;
  }

  const periodEnd =
    normalizeIsoDate(
      upgradeRes.data.current_period_end_date ?? upgradeRes.data.currentPeriodEndDate,
    ) || currentEnvBilling.currentPeriodEnd;

  const nextPlanTier: PlanTier = isUpgrade ? targetTier : currentTier;
  const scheduledPlanTier: PaidPlanTier | null = isUpgrade ? null : targetTier;
  const scheduledEffectiveAt: string | null = isUpgrade ? null : periodEnd;

  const nextBilling: StoredCreemBillingMetadata = {
    ...currentEnvBilling,
    productId: targetProductId,
    status: 'active',
    planTier: nextPlanTier,
    singleMonth: false,
    scheduledCancelAt: null,
    scheduledPlanTier,
    scheduledEffectiveAt,
    currentPeriodEnd: periodEnd,
    updatedAt: new Date().toISOString(),
  };

  await persistUserBillingMetadata({
    userId: authUser.userId,
    existingAppMetadata: authUser.appMetadata,
    planTier: nextPlanTier,
    billing: nextBilling,
  });

  if (isUpgrade) {
    pushServerNotification({
      userId: authUser.userId,
      category: 'billing_plan_activated',
      meta: {
        planTier: targetTier,
        previousPlanTier: currentTier,
      },
      dedupeKey: `billing_upgrade:${targetTier}:${Date.now()}`,
      dedupeCooldownMs: 10_000,
    });
  } else {
    pushServerNotification({
      userId: authUser.userId,
      category: 'billing_downgrade_scheduled',
      meta: {
        planTier: targetTier,
        previousPlanTier: currentTier,
        effectiveDate: periodEnd || undefined,
      },
      dedupeKey: `billing_downgrade:${targetTier}:${periodEnd || ''}`,
      dedupeCooldownMs: 30_000,
    });
  }

  const updatedMeta = {
    ...authUser.appMetadata,
    plan: nextPlanTier,
    tier: nextPlanTier,
    billing: nextBilling,
  };
  return {
    ...buildBillingStatusResponse(authUser.email, updatedMeta),
    mode: isUpgrade ? 'upgrade' : 'downgrade',
    targetTier,
    effectiveAt: scheduledEffectiveAt,
  };
}

export async function cancelCreemSubscriptionForUser(
  authUser: AuthenticatedRequestUser,
): Promise<
  | ({
      ok: true;
      alreadyScheduled: boolean;
      effectiveAt: string | null;
    } & ClientBillingStatusResponse)
  | { ok: false; status: number; error: string }
> {
  const stored = parseStoredBilling(authUser.appMetadata);
  const currentEnvBilling = isBillingInCurrentEnvironment(stored) ? stored : null;
  if (
    !currentEnvBilling?.subscriptionId ||
    !isSubscriptionStatusActive(currentEnvBilling.status)
  ) {
    return {
      ok: false,
      status: 409,
      error: 'No tienes una suscripción activa para cancelar.',
    };
  }

  if (currentEnvBilling.status === 'scheduled_cancel') {
    const statusPayload = buildBillingStatusResponse(
      authUser.email,
      authUser.appMetadata,
    );
    return {
      ...statusPayload,
      alreadyScheduled: true,
      effectiveAt: statusPayload.scheduledCancelAt || statusPayload.currentPeriodEnd,
    };
  }

  const cancelRes = await applyScheduledCancelToCreem(
    currentEnvBilling.subscriptionId,
    'scheduled',
  );
  if (!cancelRes.ok) {
    return {
      ok: false,
      status: 502,
      error: cancelRes.error || 'No se pudo cancelar la suscripción.',
    };
  }

  const effectiveAt =
    cancelRes.currentPeriodEnd || currentEnvBilling.currentPeriodEnd;

  const nextBilling: StoredCreemBillingMetadata = {
    ...currentEnvBilling,
    status: 'scheduled_cancel',
    scheduledCancelAt: effectiveAt,
    scheduledPlanTier: null,
    scheduledEffectiveAt: null,
    currentPeriodEnd: effectiveAt,
    updatedAt: new Date().toISOString(),
  };

  const currentTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  await persistUserBillingMetadata({
    userId: authUser.userId,
    existingAppMetadata: authUser.appMetadata,
    planTier: currentTier,
    billing: nextBilling,
  });

  pushServerNotification({
    userId: authUser.userId,
    category: 'billing_cancel_scheduled',
    meta: {
      planTier: currentTier,
      effectiveDate: effectiveAt || undefined,
    },
    dedupeKey: `billing_cancel_scheduled:${currentEnvBilling.subscriptionId}`,
    dedupeCooldownMs: 30_000,
  });

  const updatedMeta = {
    ...authUser.appMetadata,
    plan: currentTier,
    tier: currentTier,
    billing: nextBilling,
  };
  return {
    ...buildBillingStatusResponse(authUser.email, updatedMeta),
    alreadyScheduled: false,
    effectiveAt,
  };
}

export async function resumeCreemSubscriptionForUser(
  authUser: AuthenticatedRequestUser,
): Promise<
  | ({
      ok: true;
      planTier: PlanTier;
    } & ClientBillingStatusResponse)
  | { ok: false; status: number; error: string }
> {
  const stored = parseStoredBilling(authUser.appMetadata);
  const currentEnvBilling = isBillingInCurrentEnvironment(stored) ? stored : null;
  if (
    !currentEnvBilling?.subscriptionId ||
    !isSubscriptionStatusActive(currentEnvBilling.status)
  ) {
    return {
      ok: false,
      status: 409,
      error: 'No tienes una suscripción activa para reanudar.',
    };
  }

  const currentTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);

  if (currentEnvBilling.status === 'scheduled_cancel') {
    const resumeRes = await creemApiRequest(
      'POST',
      `/subscriptions/${encodeURIComponent(currentEnvBilling.subscriptionId)}/resume`,
    );
    if (!resumeRes.ok) {
      return resumeRes;
    }
  } else if (currentEnvBilling.scheduledPlanTier && currentTier !== 'free') {
    const restoreProductId = getProductIdForTier(currentTier);
    if (restoreProductId) {
      const restoreRes = await creemApiRequest(
        'POST',
        `/subscriptions/${encodeURIComponent(currentEnvBilling.subscriptionId)}/upgrade`,
        {
          product_id: restoreProductId,
          update_behavior: 'proration-none',
        },
      );
      if (!restoreRes.ok) {
        return restoreRes;
      }
    }
  }

  const nextBilling: StoredCreemBillingMetadata = {
    ...currentEnvBilling,
    productId:
      currentTier !== 'free'
        ? getProductIdForTier(currentTier) || currentEnvBilling.productId
        : currentEnvBilling.productId,
    status: 'active',
    singleMonth: false,
    scheduledCancelAt: null,
    scheduledPlanTier: null,
    scheduledEffectiveAt: null,
    updatedAt: new Date().toISOString(),
  };

  await persistUserBillingMetadata({
    userId: authUser.userId,
    existingAppMetadata: authUser.appMetadata,
    planTier: currentTier,
    billing: nextBilling,
  });

  const updatedMeta = {
    ...authUser.appMetadata,
    plan: currentTier,
    tier: currentTier,
    billing: nextBilling,
  };
  return buildBillingStatusResponse(authUser.email, updatedMeta);
}

export async function cancelAllCreemSubscriptionsForDeletedAccount(
  authUser: AuthenticatedRequestUser,
): Promise<void> {
  const stored = parseStoredBilling(authUser.appMetadata);
  if (
    !isBillingInCurrentEnvironment(stored) ||
    !stored.subscriptionId ||
    !isSubscriptionStatusActive(stored.status)
  ) {
    return;
  }

  await applyScheduledCancelToCreem(stored.subscriptionId, 'immediate').catch(
    () => undefined,
  );
}

export function verifyCreemWebhookSignature(
  rawBody: Buffer | string,
  signatureHeader: string | string[] | undefined,
): boolean {
  const secret = getUsableEnv('CREEM_WEBHOOK_SECRET');
  if (!secret) return false;

  const rawSig = Array.isArray(signatureHeader)
    ? signatureHeader[0]
    : signatureHeader;
  const cleanSig = (rawSig || '').trim().toLowerCase();
  if (!cleanSig || !/^[a-f0-9]+$/.test(cleanSig)) {
    return false;
  }

  const bodyBuffer = typeof rawBody === 'string' ? Buffer.from(rawBody, 'utf8') : rawBody;
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(bodyBuffer)
    .digest('hex')
    .toLowerCase();

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = Buffer.from(cleanSig, 'hex');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function pruneProcessedEvents(now: number): void {
  if (processedWebhookEvents.size <= 500) return;
  for (const [key, expiresAt] of processedWebhookEvents.entries()) {
    if (expiresAt <= now) {
      processedWebhookEvents.delete(key);
    }
  }
}

export async function handleCreemWebhookEvent(input: {
  rawBody: Buffer;
  signatureHeader: string | string[] | undefined;
}): Promise<{ ok: true; ignored?: boolean } | { ok: false; status: number; error: string }> {
  if (!verifyCreemWebhookSignature(input.rawBody, input.signatureHeader)) {
    return {
      ok: false,
      status: 401,
      error: 'Firma de webhook inválida.',
    };
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(input.rawBody.toString('utf8'));
  } catch {
    return { ok: false, status: 400, error: 'Payload JSON inválido.' };
  }

  const root = asRecord(parsed);
  if (!root) {
    return { ok: false, status: 400, error: 'Evento inválido.' };
  }

  const eventId = readStringField(root, 'id');
  const eventType = (readStringField(root, 'eventType', 'type') || '').toLowerCase();
  const eventObject = asRecord(root.object ?? root.data);

  if (!eventType || !eventObject) {
    return { ok: true, ignored: true };
  }

  const now = Date.now();
  if (eventId) {
    pruneProcessedEvents(now);
    const existing = processedWebhookEvents.get(eventId);
    if (existing && existing > now) {
      return { ok: true, ignored: true };
    }
    processedWebhookEvents.set(eventId, now + PROCESSED_EVENT_TTL_MS);
  }

  // Ignore cross-environment webhook deliveries if test/live got mixed
  const objectMode = (readStringField(eventObject, 'mode') || '').toLowerCase();
  const expectedMode = resolveCreemEnvironment() === 'production' ? 'prod' : 'test';
  if (
    objectMode &&
    ((expectedMode === 'prod' && objectMode === 'test') ||
      (expectedMode === 'test' && (objectMode === 'prod' || objectMode === 'live')))
  ) {
    return { ok: true, ignored: true };
  }

  const metadata = asRecord(eventObject.metadata);
  const metaUserId = readStringField(metadata, 'userId');
  const customerObj = asRecord(eventObject.customer);
  const customerId = extractIdOrField(eventObject.customer);
  const customerEmail =
    readStringField(customerObj, 'email') || readStringField(metadata, 'userEmail');

  const user = await findSupabaseUserByCustomerOrEmail({
    userId: metaUserId,
    customerId,
    email: customerEmail,
  });

  if (!user) {
    return { ok: true, ignored: true };
  }

  const currentBilling = parseStoredBilling(user.appMetadata);
  const currentSameEnv = isBillingInCurrentEnvironment(currentBilling)
    ? currentBilling
    : null;
  const currentPlanTier = resolveUserPlanTier(user.email, user.appMetadata);

  const subObj = asRecord(eventObject.subscription);
  const subscriptionId =
    eventType.startsWith('subscription.')
      ? readStringField(eventObject, 'id')
      : extractIdOrField(eventObject.subscription) || currentSameEnv?.subscriptionId || null;

  const productId =
    extractIdOrField(eventObject.product) ||
    extractIdOrField(subObj?.product) ||
    currentSameEnv?.productId ||
    null;
  const resolvedProductTier = resolveTierFromProductId(productId);
  const metaTargetTierRaw = readStringField(metadata, 'targetTier');
  const metaTargetTier =
    isPlanTier(metaTargetTierRaw) && metaTargetTierRaw !== 'free'
      ? metaTargetTierRaw
      : null;

  const periodEnd =
    normalizeIsoDate(
      eventObject.current_period_end_date ??
        eventObject.currentPeriodEndDate ??
        subObj?.current_period_end_date,
    ) ||
    currentSameEnv?.currentPeriodEnd ||
    null;

  if (eventType === 'checkout.completed') {
    const targetTier = resolvedProductTier || metaTargetTier;
    if (!targetTier) return { ok: true, ignored: true };

    const singleMonth = readStringField(metadata, 'singleMonth') === 'true';
    let subStatus = (readStringField(subObj, 'status') || 'active').toLowerCase();
    let finalPeriodEnd = periodEnd;
    let scheduledCancelAt: string | null = null;

    if (singleMonth && subscriptionId && subStatus !== 'scheduled_cancel') {
      const cancelRes = await applyScheduledCancelToCreem(subscriptionId, 'scheduled');
      if (cancelRes.ok) {
        subStatus = 'scheduled_cancel';
        finalPeriodEnd = cancelRes.currentPeriodEnd || finalPeriodEnd;
        scheduledCancelAt = finalPeriodEnd;
      }
    }

    const nextBilling: StoredCreemBillingMetadata = {
      provider: 'creem',
      environment: resolveCreemEnvironment(),
      customerId: customerId || currentSameEnv?.customerId || null,
      subscriptionId,
      productId,
      status: subStatus,
      planTier: targetTier,
      singleMonth,
      scheduledCancelAt,
      scheduledPlanTier: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: finalPeriodEnd,
      lastCheckoutId: readStringField(eventObject, 'id'),
      lastOrderId: extractIdOrField(eventObject.order),
      lastEventAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await persistUserBillingMetadata({
      userId: user.id,
      existingAppMetadata: user.appMetadata,
      planTier: targetTier,
      billing: nextBilling,
    });

    pushServerNotification({
      userId: user.id,
      category: 'billing_plan_activated',
      meta: {
        planTier: targetTier,
        effectiveDate: scheduledCancelAt || finalPeriodEnd || undefined,
      },
      dedupeKey: `wh_activated:${targetTier}:${subscriptionId || eventId}`,
      dedupeCooldownMs: 60_000,
    });
    return { ok: true };
  }

  if (
    eventType === 'subscription.paid' ||
    eventType === 'subscription.active' ||
    eventType === 'subscription.trialing' ||
    eventType === 'subscription.update'
  ) {
    const remoteStatus = (readStringField(eventObject, 'status') || 'active').toLowerCase();
    const isDeferredDowngradePending = Boolean(
      eventType === 'subscription.update' &&
        currentSameEnv?.scheduledPlanTier &&
        currentSameEnv.scheduledPlanTier === resolvedProductTier &&
        currentSameEnv.scheduledEffectiveAt &&
        Date.parse(currentSameEnv.scheduledEffectiveAt) > now,
    );

    const nextPlanTier: PlanTier = isDeferredDowngradePending
      ? currentPlanTier
      : resolvedProductTier ||
        (currentPlanTier !== 'free' ? currentPlanTier : 'free');

    const nextScheduledPlanTier = isDeferredDowngradePending
      ? currentSameEnv?.scheduledPlanTier ?? null
      : null;
    const nextScheduledEffectiveAt = isDeferredDowngradePending
      ? currentSameEnv?.scheduledEffectiveAt ?? null
      : null;

    const nextBilling: StoredCreemBillingMetadata = {
      provider: 'creem',
      environment: resolveCreemEnvironment(),
      customerId: customerId || currentSameEnv?.customerId || null,
      subscriptionId,
      productId,
      status: remoteStatus,
      planTier: nextPlanTier,
      singleMonth: currentSameEnv?.singleMonth ?? false,
      scheduledCancelAt:
        remoteStatus === 'scheduled_cancel' ? periodEnd : null,
      scheduledPlanTier: nextScheduledPlanTier,
      scheduledEffectiveAt: nextScheduledEffectiveAt,
      currentPeriodEnd: periodEnd,
      lastCheckoutId: currentSameEnv?.lastCheckoutId ?? null,
      lastOrderId: currentSameEnv?.lastOrderId ?? null,
      lastEventAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await persistUserBillingMetadata({
      userId: user.id,
      existingAppMetadata: user.appMetadata,
      planTier: nextPlanTier,
      billing: nextBilling,
    });

    if (eventType === 'subscription.paid' && nextPlanTier !== 'free') {
      pushServerNotification({
        userId: user.id,
        category: 'billing_plan_activated',
        meta: {
          planTier: nextPlanTier,
          effectiveDate: periodEnd || undefined,
        },
        dedupeKey: `wh_paid:${nextPlanTier}:${subscriptionId}:${periodEnd || ''}`,
        dedupeCooldownMs: 60_000,
      });
    }

    return { ok: true };
  }

  if (eventType === 'subscription.scheduled_cancel') {
    const nextBilling: StoredCreemBillingMetadata = {
      provider: 'creem',
      environment: resolveCreemEnvironment(),
      customerId: customerId || currentSameEnv?.customerId || null,
      subscriptionId,
      productId,
      status: 'scheduled_cancel',
      planTier: currentPlanTier,
      singleMonth: currentSameEnv?.singleMonth ?? false,
      scheduledCancelAt: periodEnd,
      scheduledPlanTier: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: periodEnd,
      lastCheckoutId: currentSameEnv?.lastCheckoutId ?? null,
      lastOrderId: currentSameEnv?.lastOrderId ?? null,
      lastEventAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await persistUserBillingMetadata({
      userId: user.id,
      existingAppMetadata: user.appMetadata,
      planTier: currentPlanTier,
      billing: nextBilling,
    });

    pushServerNotification({
      userId: user.id,
      category: 'billing_cancel_scheduled',
      meta: {
        planTier: currentPlanTier,
        effectiveDate: periodEnd || undefined,
      },
      dedupeKey: `wh_cancel_sched:${subscriptionId}`,
      dedupeCooldownMs: 60_000,
    });
    return { ok: true };
  }

  if (
    eventType === 'subscription.past_due' ||
    eventType === 'subscription.unpaid'
  ) {
    const nextBilling: StoredCreemBillingMetadata = {
      provider: 'creem',
      environment: resolveCreemEnvironment(),
      customerId: customerId || currentSameEnv?.customerId || null,
      subscriptionId,
      productId,
      status: 'past_due',
      planTier: currentPlanTier,
      singleMonth: currentSameEnv?.singleMonth ?? false,
      scheduledCancelAt: currentSameEnv?.scheduledCancelAt ?? null,
      scheduledPlanTier: currentSameEnv?.scheduledPlanTier ?? null,
      scheduledEffectiveAt: currentSameEnv?.scheduledEffectiveAt ?? null,
      currentPeriodEnd: periodEnd,
      lastCheckoutId: currentSameEnv?.lastCheckoutId ?? null,
      lastOrderId: currentSameEnv?.lastOrderId ?? null,
      lastEventAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await persistUserBillingMetadata({
      userId: user.id,
      existingAppMetadata: user.appMetadata,
      planTier: currentPlanTier,
      billing: nextBilling,
    });

    pushServerNotification({
      userId: user.id,
      category: 'billing_payment_failed',
      meta: {
        planTier: currentPlanTier,
        effectiveDate: periodEnd || undefined,
      },
      dedupeKey: `wh_past_due:${subscriptionId}`,
      dedupeCooldownMs: 300_000,
    });
    return { ok: true };
  }

  if (
    eventType === 'subscription.canceled' ||
    eventType === 'subscription.expired' ||
    eventType === 'subscription.paused'
  ) {
    const nextBilling: StoredCreemBillingMetadata = {
      provider: 'creem',
      environment: resolveCreemEnvironment(),
      customerId: customerId || currentSameEnv?.customerId || null,
      subscriptionId: null,
      productId: null,
      status: eventType.replace('subscription.', ''),
      planTier: 'free',
      singleMonth: false,
      scheduledCancelAt: null,
      scheduledPlanTier: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: null,
      lastCheckoutId: currentSameEnv?.lastCheckoutId ?? null,
      lastOrderId: currentSameEnv?.lastOrderId ?? null,
      lastEventAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await persistUserBillingMetadata({
      userId: user.id,
      existingAppMetadata: user.appMetadata,
      planTier: 'free',
      billing: nextBilling,
    });

    pushServerNotification({
      userId: user.id,
      category: 'billing_plan_expired',
      meta: {
        previousPlanTier: currentPlanTier,
        planTier: 'free',
      },
      dedupeKey: `wh_expired:${subscriptionId || eventId}`,
      dedupeCooldownMs: 60_000,
    });
    return { ok: true };
  }

  if (eventType === 'refund.created' || eventType === 'dispute.created') {
    if (
      currentSameEnv?.subscriptionId &&
      isSubscriptionStatusActive(currentSameEnv.status)
    ) {
      await applyScheduledCancelToCreem(
        currentSameEnv.subscriptionId,
        'immediate',
      ).catch(() => undefined);
    }

    const nextBilling: StoredCreemBillingMetadata = {
      provider: 'creem',
      environment: resolveCreemEnvironment(),
      customerId: customerId || currentSameEnv?.customerId || null,
      subscriptionId: null,
      productId: null,
      status: eventType === 'refund.created' ? 'refunded' : 'disputed',
      planTier: 'free',
      singleMonth: false,
      scheduledCancelAt: null,
      scheduledPlanTier: null,
      scheduledEffectiveAt: null,
      currentPeriodEnd: null,
      lastCheckoutId: currentSameEnv?.lastCheckoutId ?? null,
      lastOrderId:
        extractIdOrField(eventObject.order) || currentSameEnv?.lastOrderId || null,
      lastEventAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await persistUserBillingMetadata({
      userId: user.id,
      existingAppMetadata: user.appMetadata,
      planTier: 'free',
      billing: nextBilling,
    });

    pushServerNotification({
      userId: user.id,
      category: 'billing_refund_processed',
      meta: {
        previousPlanTier: currentPlanTier,
        planTier: 'free',
      },
      dedupeKey: `wh_refund:${eventId || customerId || user.id}`,
      dedupeCooldownMs: 60_000,
    });
    return { ok: true };
  }

  return { ok: true, ignored: true };
}
