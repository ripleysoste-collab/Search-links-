import { useCallback, useEffect, useState } from 'react';
import type { PlanTier } from './accountActionsClient';
import {
  fetchBillingConfig,
  fetchUserBillingStatus,
  isPaidPlanCardId,
  openPaddleSandboxCheckout,
  requestBillingPortalUrl,
  requestCheckoutIntent,
  syncCompletedTransaction,
  type ClientBillingConfig,
  type UserBillingStatus,
} from './billingClient';
import { useI18n } from './i18n';
import type { PlanCardId } from '../components/PlanCard';

export function mapPlanTierToCardId(tier: PlanTier): PlanCardId {
  if (tier === 'plus') return 'plus';
  if (tier === 'plus_max') return 'plusMax';
  if (tier === 'pro') return 'pro';
  if (tier === 'pro_max') return 'proMax';
  return 'free';
}

export interface PlanFeedbackState {
  planId: PlanCardId;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export function usePaddlePlanCheckout(input: {
  isAuthenticated: boolean;
  currentPlanTier: PlanTier;
  onRequireAuth?: () => void;
  onBillingUpdated?: () => Promise<void> | void;
}) {
  const { locale, t } = useI18n();
  const [billingConfig, setBillingConfig] = useState<ClientBillingConfig | null>(
    null,
  );
  const [billingStatus, setBillingStatus] = useState<UserBillingStatus | null>(
    null,
  );
  const [loadingPlanId, setLoadingPlanId] = useState<PlanCardId | null>(null);
  const [feedback, setFeedback] = useState<PlanFeedbackState | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalUrl, setPortalUrl] = useState<string | null>(null);
  const [portalError, setPortalError] = useState<string | null>(null);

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
      setPortalUrl(null);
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

  const handleOpenPortal = useCallback(async () => {
    if (!input.isAuthenticated) {
      input.onRequireAuth?.();
      return;
    }
    setPortalLoading(true);
    setPortalError(null);
    try {
      const res = await requestBillingPortalUrl();
      if (res.ok && res.portalUrl) {
        setPortalUrl(res.portalUrl);
      } else {
        setPortalError(
          res.error || 'No se pudo generar el enlace del portal de facturación.',
        );
      }
    } finally {
      setPortalLoading(false);
    }
  }, [input]);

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
          message: t.plans.freeCancelViaPortalNotice,
          tone: 'info',
        });
        if (billingStatus?.hasCustomerPortal) {
          void handleOpenPortal();
        }
        return;
      }

      if (activePlanCardId === planId) {
        if (billingStatus?.hasCustomerPortal) {
          void handleOpenPortal();
        } else {
          setFeedback({
            planId,
            message: t.plans.currentPlanLabel,
            tone: 'info',
          });
        }
        return;
      }

      if (!isPaidPlanCardId(planId)) return;

      setLoadingPlanId(planId);
      setFeedback(null);

      try {
        const intent = await requestCheckoutIntent(planId);
        if (
          !intent.ok ||
          !intent.environment ||
          !intent.clientToken ||
          !intent.priceId ||
          !intent.customData
        ) {
          setFeedback({
            planId,
            message: intent.notConfigured
              ? t.plans.sandboxNotConfiguredNotice(intent.missingKeys ?? [])
              : intent.error || t.plans.getPlanPendingNotice(planDisplayName),
            tone: intent.notConfigured ? 'info' : 'error',
          });
          return;
        }

        const openResult = await openPaddleSandboxCheckout({
          intent: {
            environment: intent.environment,
            clientToken: intent.clientToken,
            priceId: intent.priceId,
            customerEmail: intent.customerEmail || '',
            customData: intent.customData,
          },
          locale,
          onCompleted: async (transactionId) => {
            setFeedback({
              planId,
              message: t.plans.checkoutVerifyingNotice,
              tone: 'info',
            });
            const syncRes = await syncCompletedTransaction(transactionId);
            if (syncRes.ok) {
              await input.onBillingUpdated?.();
              await refreshBillingStatus();
              setFeedback({
                planId,
                message: t.plans.checkoutActivatedNotice(planDisplayName),
                tone: 'success',
              });
            } else {
              setFeedback({
                planId,
                message:
                  syncRes.error ||
                  'No se pudo sincronizar automáticamente el pago.',
                tone: 'error',
              });
            }
          },
        });

        if (!openResult.ok) {
          setFeedback({
            planId,
            message:
              openResult.error || t.plans.getPlanPendingNotice(planDisplayName),
            tone: 'error',
          });
        }
      } catch {
        setFeedback({
          planId,
          message: t.plans.getPlanPendingNotice(planDisplayName),
          tone: 'error',
        });
      } finally {
        setLoadingPlanId(null);
      }
    },
    [
      activePlanCardId,
      billingStatus?.hasCustomerPortal,
      effectiveTier,
      handleOpenPortal,
      input,
      locale,
      refreshBillingStatus,
      t.plans,
    ],
  );

  return {
    billingConfig,
    billingStatus,
    activePlanCardId,
    loadingPlanId,
    feedback,
    portalLoading,
    portalUrl,
    portalError,
    handleSelectPlan,
    handleOpenPortal,
  };
}
