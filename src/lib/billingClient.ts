import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';
import type { PlanTier } from './accountActionsClient';

export type PaidPlanCardId = 'plus' | 'plusMax' | 'pro' | 'proMax';

export interface ClientBillingConfig {
  ok: boolean;
  configured: boolean;
  provider: string | null;
  environment?: 'test' | 'production';
  missingKeys?: string[];
  availablePlans?: Record<PaidPlanCardId, boolean>;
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
  ok: true;
  checkoutUrl: string;
  checkoutId: string;
  environment: 'test' | 'production';
}

export interface SyncBillingResponse extends UserBillingStatus {
  activated: boolean;
  singleMonth: boolean;
  activatedPlanTier: PlanTier;
}

export interface PortalSessionResponse {
  ok: true;
  portalUrl: string;
}

export interface PreviewPlanChangeResponse {
  ok: true;
  mode: 'upgrade' | 'downgrade' | 'restore';
  currentTier: PlanTier;
  targetTier: Exclude<PlanTier, 'free'>;
  amountLabel: string | null;
  effectiveAt: string | null;
}

export interface ChangePlanResponse extends UserBillingStatus {
  mode: 'upgrade' | 'downgrade' | 'restore';
  targetTier: Exclude<PlanTier, 'free'>;
  effectiveAt: string | null;
}

export interface CancelSubscriptionResponse extends UserBillingStatus {
  alreadyScheduled: boolean;
  effectiveAt: string | null;
}

export type BillingActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

export function isPaidPlanCardId(planId: string): planId is PaidPlanCardId {
  return (
    planId === 'plus' ||
    planId === 'plusMax' ||
    planId === 'pro' ||
    planId === 'proMax'
  );
}

async function authenticatedBillingPost<T>(
  path: string,
  body?: Record<string, unknown>,
  fallbackError = 'No se pudo completar la operación de facturación.',
): Promise<BillingActionResult<T>> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token) {
      return {
        ok: false,
        status: 401,
        error: 'Tu sesión expiró. Inicia sesión nuevamente.',
      };
    }

    const response = await fetch(resolveApiUrl(path), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body ?? {}),
      cache: 'no-store',
    });

    const payload = (await response.json().catch(() => null)) as
      | (T & { ok?: boolean; error?: string })
      | null;

    if (!response.ok || !payload || payload.ok === false) {
      return {
        ok: false,
        status: response.status,
        error:
          typeof payload?.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : fallbackError,
      };
    }

    return { ok: true, data: payload as T };
  } catch {
    return {
      ok: false,
      status: 0,
      error: fallbackError,
    };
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

export async function createBillingCheckoutIntent(input: {
  planCardId: PaidPlanCardId;
  autoRenew: boolean;
  returnUrl?: string;
}): Promise<BillingActionResult<CheckoutIntentResponse>> {
  return authenticatedBillingPost<CheckoutIntentResponse>(
    '/api/billing/checkout-intent',
    input,
    'No pudimos abrir el checkout en este momento.',
  );
}

export async function syncBillingCheckout(input: {
  checkoutId?: string;
  subscriptionId?: string;
}): Promise<BillingActionResult<SyncBillingResponse>> {
  return authenticatedBillingPost<SyncBillingResponse>(
    '/api/billing/sync',
    input,
    'No pudimos confirmar el estado del pago todavía.',
  );
}

export async function createBillingPortalSession(): Promise<
  BillingActionResult<PortalSessionResponse>
> {
  return authenticatedBillingPost<PortalSessionResponse>(
    '/api/billing/portal-session',
    {},
    'No se pudo generar el enlace al portal de facturación.',
  );
}

export async function previewBillingPlanChange(
  planCardId: PaidPlanCardId,
): Promise<BillingActionResult<PreviewPlanChangeResponse>> {
  return authenticatedBillingPost<PreviewPlanChangeResponse>(
    '/api/billing/preview-change',
    { planCardId },
    'No se pudo consultar el cambio de plan.',
  );
}

export async function changeBillingPlan(
  planCardId: PaidPlanCardId,
): Promise<BillingActionResult<ChangePlanResponse>> {
  return authenticatedBillingPost<ChangePlanResponse>(
    '/api/billing/change-plan',
    { planCardId },
    'No se pudo aplicar el cambio de plan.',
  );
}

export async function cancelBillingSubscription(): Promise<
  BillingActionResult<CancelSubscriptionResponse>
> {
  return authenticatedBillingPost<CancelSubscriptionResponse>(
    '/api/billing/cancel-subscription',
    {},
    'No se pudo programar la cancelación de tu suscripción.',
  );
}

export async function resumeBillingSubscription(): Promise<
  BillingActionResult<UserBillingStatus>
> {
  return authenticatedBillingPost<UserBillingStatus>(
    '/api/billing/resume-subscription',
    {},
    'No se pudo reanudar tu suscripción.',
  );
}
