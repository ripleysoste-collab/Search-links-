import { useCallback, useEffect, useState } from 'react';
import type { PlanTier } from './accountActionsClient';
import {
  fetchBillingConfig,
  fetchUserBillingStatus,
  isPaidPlanCardId,
  type ClientBillingConfig,
  type PaidPlanCardId,
  type UserBillingStatus,
} from './billingClient';
import { useI18n, type SupportedLocale, type TranslationDictionary } from './i18n';
import type { PlanCardId } from '../components/PlanCard';

export function mapPlanTierToCardId(tier: PlanTier): PlanCardId {
  if (tier === 'plus') return 'plus';
  if (tier === 'plus_max') return 'plusMax';
  if (tier === 'pro') return 'pro';
  if (tier === 'pro_max') return 'proMax';
  return 'free';
}

export function getLocalizedPlanName(
  tier: PlanTier,
  t: TranslationDictionary,
): string {
  switch (tier) {
    case 'plus':
      return t.plans.plus.name;
    case 'plus_max':
      return t.plans.plusMax.name;
    case 'pro':
      return t.plans.pro.name;
    case 'pro_max':
      return t.plans.proMax.name;
    default:
      return t.plans.free.name;
  }
}

export function formatBillingDateShort(
  rawIso: string | null | undefined,
  locale: SupportedLocale,
): string | null {
  if (!rawIso || typeof rawIso !== 'string') return null;
  const parsed = Date.parse(rawIso.trim());
  if (!Number.isFinite(parsed)) return null;
  try {
    const intlLocale =
      locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es-ES';
    return new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium' }).format(
      new Date(parsed),
    );
  } catch {
    return rawIso.slice(0, 10);
  }
}

export interface PlanFeedbackState {
  planId: PlanCardId;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface PendingPlanChangeState {
  planId: PaidPlanCardId;
  planName: string;
  promptMessage: string;
}

export interface BillingActionFeedbackState {
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface PendingAutoRenewChoiceState {
  planId: PaidPlanCardId;
  planName: string;
}

export type CancelPromptOrigin = 'header' | 'free_card' | null;

export function usePlanCheckout(input: {
  isAuthenticated: boolean;
  currentPlanTier: PlanTier;
  onRequireAuth?: () => void;
  onBillingUpdated?: () => Promise<void> | void;
}) {
  const { t } = useI18n();
  const [billingConfig, setBillingConfig] = useState<ClientBillingConfig | null>(
    null,
  );
  const [billingStatus, setBillingStatus] = useState<UserBillingStatus | null>(
    null,
  );
  const [feedback, setFeedback] = useState<PlanFeedbackState | null>(null);

  useEffect(() => {
    let active = true;
    void fetchBillingConfig().then((cfg) => {
      if (active && cfg) setBillingConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshBillingStatus = useCallback(async () => {
    if (!input.isAuthenticated) {
      setBillingStatus(null);
      return;
    }
    const status = await fetchUserBillingStatus();
    setBillingStatus(status);
  }, [input.isAuthenticated]);

  useEffect(() => {
    void refreshBillingStatus();
  }, [refreshBillingStatus, input.currentPlanTier]);

  const effectiveTier: PlanTier =
    billingStatus?.planTier ?? input.currentPlanTier;
  const activePlanCardId: PlanCardId | null = input.isAuthenticated
    ? mapPlanTierToCardId(effectiveTier)
    : null;

  const handleSelectPlan = useCallback(
    async (planId: PlanCardId, planDisplayName: string) => {
      if (!input.isAuthenticated) {
        input.onRequireAuth?.();
        return;
      }

      if (planId === 'free') {
        if (effectiveTier === 'free') {
          setFeedback({
            planId,
            message: t.plans.freeAlreadyNotice,
            tone: 'info',
          });
          return;
        }
        setFeedback({
          planId,
          message: t.plans.getPlanPendingNotice(planDisplayName),
          tone: 'info',
        });
        return;
      }

      if (activePlanCardId === planId) {
        setFeedback({
          planId,
          message: t.plans.currentPlanLabel,
          tone: 'info',
        });
        return;
      }

      if (!isPaidPlanCardId(planId)) return;

      setFeedback({
        planId,
        message: t.plans.getPlanPendingNotice(planDisplayName),
        tone: 'info',
      });
    },
    [activePlanCardId, effectiveTier, input, t.plans],
  );

  const noop = useCallback(() => {}, []);
  const noopAsync = useCallback(async () => {}, []);
  const noopAutoRenew = useCallback(async (_autoRenew?: boolean) => {}, []);

  return {
    billingConfig,
    billingStatus,
    effectiveTier,
    activePlanCardId,
    loadingPlanId: null as PlanCardId | null,
    feedback,
    actionFeedback: null as BillingActionFeedbackState | null,
    pendingChange: null as PendingPlanChangeState | null,
    pendingAutoRenewChoice: null as PendingAutoRenewChoiceState | null,
    confirmingChange: false,
    cancelPromptOrigin: null as CancelPromptOrigin,
    cancelingSubscription: false,
    resumingSubscription: false,
    portalLoading: false,
    portalUrl: null as string | null,
    portalError: null as string | null,
    handleSelectPlan,
    handleOpenPortal: noopAsync,
    confirmPendingPlanChange: noopAsync,
    dismissPendingPlanChange: noop,
    confirmCheckoutAutoRenew: noopAutoRenew,
    dismissCheckoutAutoRenew: noop,
    openCancelPrompt: noop,
    dismissCancelPrompt: noop,
    confirmCancelSubscription: noopAsync,
    handleResumeSubscription: noopAsync,
  };
}
