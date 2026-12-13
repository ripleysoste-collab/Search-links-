import {
  initializePaddle,
  type CheckoutEventNames,
  type Environments,
  type Paddle,
  type PaddleEventData,
} from '@paddle/paddle-js';
import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken, supabase } from './supabaseClient';
import type { PlanTier } from './accountActionsClient';
import type { SupportedLocale } from './i18n';

export type PaidPlanCardId = 'plus' | 'plusMax' | 'pro' | 'proMax';

export interface ClientBillingConfig {
  ok: boolean;
  configured: boolean;
  serverSyncConfigured: boolean;
  webhookConfigured: boolean;
  environment: Environments;
  clientToken: string | null;
  prices: Record<PaidPlanCardId, string | null>;
  missingKeys: string[];
}

export interface UserBillingStatus {
  ok: boolean;
  planTier: PlanTier;
  billingStatus: string | null;
  hasCustomerPortal: boolean;
  hasActiveSubscription: boolean;
  subscriptionId: string | null;
  scheduledCancelAt: string | null;
  scheduledPlanTier: Exclude<PlanTier, 'free'> | null;
  scheduledCardId: PaidPlanCardId | null;
  scheduledEffectiveAt: string | null;
  currentPeriodEnd: string | null;
}

export interface CheckoutIntentResponse {
  ok: boolean;
  environment?: Environments;
  clientToken?: string;
  priceId?: string;
  planTier?: Exclude<PlanTier, 'free'>;
  customerId?: string | null;
  customerEmail?: string;
  customData?: { user_id: string; plan_tier: string; auto_renew?: string };
  notConfigured?: boolean;
  missingKeys?: string[];
  requiresSubscriptionChange?: boolean;
  changeMode?: 'upgrade' | 'downgrade' | 'already_active';
  currentPlanTier?: PlanTier;
  targetPlanTier?: Exclude<PlanTier, 'free'>;
  error?: string;
}

export interface PlanChangePreviewResponse {
  ok: boolean;
  mode?: 'new_checkout' | 'upgrade' | 'downgrade_scheduled' | 'restore_current';
  currentPlanTier?: PlanTier;
  targetPlanTier?: Exclude<PlanTier, 'free'>;
  targetCardId?: PaidPlanCardId;
  immediateAmountCents?: number | null;
  nextBillingAmountCents?: number | null;
  currencyCode?: string;
  nextBillingDate?: string | null;
  environment?: Environments;
  error?: string;
}

export interface PlanChangeResultResponse {
  ok: boolean;
  mode?: 'upgraded' | 'downgrade_scheduled' | 'restored';
  planTier?: PlanTier;
  scheduledPlanTier?: Exclude<PlanTier, 'free'> | null;
  scheduledEffectiveAt?: string | null;
  currentPeriodEnd?: string | null;
  requiresCheckout?: boolean;
  error?: string;
}

export interface CancelSubscriptionResponse {
  ok: boolean;
  planTier?: PlanTier;
  scheduledCancelAt?: string | null;
  currentPeriodEnd?: string | null;
  error?: string;
}

export interface ResumeSubscriptionResponse {
  ok: boolean;
  planTier?: PlanTier;
  currentPeriodEnd?: string | null;
  error?: string;
}

let cachedPaddleInstance: Paddle | null = null;
let cachedPaddleSignature = '';
let activeCompletionHandler:
  | ((transactionId: string) => void | Promise<void>)
  | null = null;

export function isPaidPlanCardId(planId: string): planId is PaidPlanCardId {
  return (
    planId === 'plus' ||
    planId === 'plusMax' ||
    planId === 'pro' ||
    planId === 'proMax'
  );
}

async function refreshSupabaseAuthSession(): Promise<void> {
  try {
    await supabase?.auth.refreshSession();
  } catch {
    // Non-blocking refresh
  }
}

export async function fetchBillingConfig(): Promise<ClientBillingConfig | null> {
  try {
    const response = await fetch(resolveApiUrl('/api/billing/config'), {
      method: 'GET',
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = (await response.json()) as ClientBillingConfig;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function fetchUserBillingStatus(): Promise<UserBillingStatus | null> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return null;
    const response = await fetch(resolveApiUrl('/api/billing/status'), {
      method: 'GET',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = (await response.json()) as UserBillingStatus;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function requestCheckoutIntent(
  planId: PaidPlanCardId,
  autoRenew = true,
): Promise<CheckoutIntentResponse> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return {
      ok: false,
      error: 'Inicia sesión para continuar.',
    };
  }

  const response = await fetch(resolveApiUrl('/api/billing/checkout-intent'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ planId, autoRenew }),
  });

  const data = (await response.json()) as CheckoutIntentResponse;
  return data;
}

export async function previewPlanChange(
  planId: PaidPlanCardId,
): Promise<PlanChangePreviewResponse> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: 'Inicia sesión para continuar.' };
  }

  const response = await fetch(resolveApiUrl('/api/billing/preview-change'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ planId }),
  });

  const data = (await response.json()) as PlanChangePreviewResponse;
  return data;
}

export async function changeSubscriptionPlan(
  planId: PaidPlanCardId,
): Promise<PlanChangeResultResponse> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: 'Inicia sesión para continuar.' };
  }

  const response = await fetch(resolveApiUrl('/api/billing/change-plan'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ planId }),
  });

  const data = (await response.json()) as PlanChangeResultResponse;
  if (response.ok && data?.ok) {
    await refreshSupabaseAuthSession();
  }
  return data;
}

export async function cancelSubscriptionAtPeriodEnd(): Promise<CancelSubscriptionResponse> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: 'Inicia sesión para continuar.' };
  }

  const response = await fetch(resolveApiUrl('/api/billing/cancel-subscription'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json()) as CancelSubscriptionResponse;
  if (response.ok && data?.ok) {
    await refreshSupabaseAuthSession();
  }
  return data;
}

export async function resumeSubscription(): Promise<ResumeSubscriptionResponse> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: 'Inicia sesión para continuar.' };
  }

  const response = await fetch(resolveApiUrl('/api/billing/resume-subscription'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json()) as ResumeSubscriptionResponse;
  if (response.ok && data?.ok) {
    await refreshSupabaseAuthSession();
  }
  return data;
}

export async function syncCompletedTransaction(
  transactionId: string,
  autoRenew = true,
): Promise<{
  ok: boolean;
  planTier?: PlanTier;
  autoRenew?: boolean;
  scheduledCancelAt?: string | null;
  currentPeriodEnd?: string | null;
  error?: string;
}> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: 'Sesión no válida.' };
  }

  const response = await fetch(resolveApiUrl('/api/billing/sync'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ transactionId, autoRenew }),
  });

  const data = (await response.json()) as {
    ok?: boolean;
    planTier?: PlanTier;
    autoRenew?: boolean;
    scheduledCancelAt?: string | null;
    currentPeriodEnd?: string | null;
    error?: string;
  };

  if (response.ok && data?.ok) {
    await refreshSupabaseAuthSession();
    return {
      ok: true,
      planTier: data.planTier,
      autoRenew: data.autoRenew,
      scheduledCancelAt: data.scheduledCancelAt ?? null,
      currentPeriodEnd: data.currentPeriodEnd ?? null,
    };
  }

  return {
    ok: false,
    error: data?.error || 'No se pudo confirmar la transacción.',
  };
}

export async function requestBillingPortalUrl(): Promise<{
  ok: boolean;
  portalUrl?: string;
  error?: string;
}> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { ok: false, error: 'Inicia sesión para gestionar tu suscripción.' };
  }

  const response = await fetch(resolveApiUrl('/api/billing/portal-session'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json()) as {
    ok?: boolean;
    portalUrl?: string;
    error?: string;
  };

  if (response.ok && data?.ok && data.portalUrl) {
    return { ok: true, portalUrl: data.portalUrl };
  }

  return {
    ok: false,
    error: data?.error || 'No se pudo abrir el portal de facturación.',
  };
}

async function getOrInitPaddleInstance(input: {
  environment: Environments;
  token: string;
}): Promise<Paddle | null> {
  const signature = `${input.environment}:${input.token}`;
  if (cachedPaddleInstance && cachedPaddleSignature === signature) {
    return cachedPaddleInstance;
  }

  const paddle = await initializePaddle({
    environment: input.environment,
    token: input.token,
    eventCallback: (event: PaddleEventData) => {
      if (
        event?.name === ('checkout.completed' as CheckoutEventNames) &&
        typeof event.data?.transaction_id === 'string' &&
        event.data.transaction_id.trim()
      ) {
        const txnId = event.data.transaction_id.trim();
        if (activeCompletionHandler) {
          void activeCompletionHandler(txnId);
        }
      }
    },
  });

  if (paddle) {
    cachedPaddleInstance = paddle;
    cachedPaddleSignature = signature;
    return paddle;
  }

  return null;
}

export async function openPaddleSandboxCheckout(input: {
  intent: Required<
    Pick<
      CheckoutIntentResponse,
      'environment' | 'clientToken' | 'priceId' | 'customerEmail' | 'customData'
    >
  > &
    Pick<CheckoutIntentResponse, 'customerId'>;
  locale: SupportedLocale;
  onCompleted: (transactionId: string) => void | Promise<void>;
}): Promise<{ ok: boolean; error?: string }> {
  activeCompletionHandler = input.onCompleted;
  const paddle = await getOrInitPaddleInstance({
    environment: input.intent.environment,
    token: input.intent.clientToken,
  });

  if (!paddle) {
    return {
      ok: false,
      error: 'No se pudo inicializar la pasarela de pago de Paddle.',
    };
  }

  const paddleLocale =
    input.locale === 'pt' ? 'pt' : input.locale === 'en' ? 'en' : 'es';

  const customer = input.intent.customerId
    ? { id: input.intent.customerId }
    : input.intent.customerEmail
      ? { email: input.intent.customerEmail }
      : undefined;

  paddle.Checkout.open({
    items: [{ priceId: input.intent.priceId, quantity: 1 }],
    customer,
    customData: input.intent.customData,
    settings: {
      displayMode: 'overlay',
      theme: 'light',
      locale: paddleLocale,
      allowLogout: false,
    },
  });

  return { ok: true };
}
