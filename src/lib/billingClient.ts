import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';
import type { PlanTier } from './accountActionsClient';

export type PaidPlanCardId = 'plus' | 'plusMax' | 'pro' | 'proMax';

export interface ClientBillingConfig {
  ok: boolean;
  configured: boolean;
  provider: string | null;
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

export function isPaidPlanCardId(planId: string): planId is PaidPlanCardId {
  return (
    planId === 'plus' ||
    planId === 'plusMax' ||
    planId === 'pro' ||
    planId === 'proMax'
  );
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
