import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlanTier } from './accountActionsClient';
import {
  cancelBillingSubscription,
  changeBillingPlan,
  createBillingCheckoutIntent,
  createBillingPortalSession,
  fetchBillingConfig,
  fetchUserBillingStatus,
  isPaidPlanCardId,
  previewBillingPlanChange,
  resumeBillingSubscription,
  syncBillingCheckout,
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

interface CheckoutReturnParams {
  checkoutId?: string;
  subscriptionId?: string;
  tier?: string;
}

function parseTierParamToCardId(tier: string | undefined): PlanCardId {
  if (tier === 'plus_max') return 'plusMax';
  if (tier === 'pro') return 'pro';
  if (tier === 'pro_max') return 'proMax';
  if (tier === 'plus') return 'plus';
  return 'plus';
}

export function usePlanCheckout(input: {
  isAuthenticated: boolean;
  currentPlanTier: PlanTier;
  preferredAutoRenew?: boolean;
  directCheckout?: boolean;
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
  const [actionFeedback, setActionFeedback] =
    useState<BillingActionFeedbackState | null>(null);
  const [pendingChange, setPendingChange] =
    useState<PendingPlanChangeState | null>(null);
  const [pendingAutoRenewChoice, setPendingAutoRenewChoice] =
    useState<PendingAutoRenewChoiceState | null>(null);
  const [confirmingChange, setConfirmingChange] = useState(false);
  const [cancelPromptOrigin, setCancelPromptOrigin] =
    useState<CancelPromptOrigin>(null);
  const [cancelingSubscription, setCancelingSubscription] = useState(false);
  const [resumingSubscription, setResumingSubscription] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalUrl, setPortalUrl] = useState<string | null>(null);
  const [portalError, setPortalError] = useState<string | null>(null);

  const pendingReturnParamsRef = useRef<CheckoutReturnParams | null>(null);
  const syncingReturnRef = useRef(false);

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
    if (status) {
      setBillingStatus(status);
    }
  }, [input.isAuthenticated]);

  useEffect(() => {
    void refreshBillingStatus();
  }, [refreshBillingStatus, input.currentPlanTier]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const billingParam = params.get('billing');
    const checkoutId = params.get('checkout_id') || undefined;
    const subscriptionId = params.get('subscription_id') || undefined;
    const tier = params.get('tier') || undefined;

    if (billingParam === 'success' || checkoutId) {
      pendingReturnParamsRef.current = { checkoutId, subscriptionId, tier };
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch {
        // Ignore history restriction errors
      }
    }
  }, []);

  useEffect(() => {
    if (!input.isAuthenticated || syncingReturnRef.current) return;
    const returnParams = pendingReturnParamsRef.current;
    if (!returnParams) return;

    syncingReturnRef.current = true;
    pendingReturnParamsRef.current = null;
    const targetCard = parseTierParamToCardId(returnParams.tier);

    setFeedback({
      planId: targetCard,
      message: t.plans.checkoutVerifyingNotice,
      tone: 'info',
    });
    setActionFeedback({
      message: t.plans.checkoutVerifyingNotice,
      tone: 'info',
    });

    void syncBillingCheckout({
      checkoutId: returnParams.checkoutId,
      subscriptionId: returnParams.subscriptionId,
    })
      .then(async (res) => {
        if (!res.ok) {
          setFeedback({
            planId: targetCard,
            message: res.error,
            tone: 'error',
          });
          setActionFeedback({ message: res.error, tone: 'error' });
          return;
        }

        setBillingStatus(res.data);
        if (res.data.activated) {
          const planName = getLocalizedPlanName(res.data.activatedPlanTier, t);
          const endDate = formatBillingDateShort(
            res.data.scheduledCancelAt || res.data.currentPeriodEnd,
            locale,
          );
          const successMsg = res.data.singleMonth
            ? t.plans.checkoutSingleMonthActivatedNotice(planName, endDate)
            : t.plans.checkoutActivatedNotice(planName);

          const activatedCard = mapPlanTierToCardId(res.data.activatedPlanTier);
          setFeedback({
            planId: activatedCard,
            message: successMsg,
            tone: 'success',
          });
          setActionFeedback({ message: successMsg, tone: 'success' });
          await input.onBillingUpdated?.();
        } else {
          setFeedback(null);
          setActionFeedback(null);
        }
      })
      .finally(() => {
        syncingReturnRef.current = false;
      });
  }, [input, locale, t]);

  const effectiveTier: PlanTier =
    billingStatus?.planTier ?? input.currentPlanTier;
  const activePlanCardId: PlanCardId | null = input.isAuthenticated
    ? mapPlanTierToCardId(effectiveTier)
    : null;

  const launchCheckoutSession = useCallback(
    async (planId: PaidPlanCardId, autoRenew = true) => {
      setLoadingPlanId(planId);
      setFeedback({
        planId,
        message: t.plans.openingCheckoutLabel,
        tone: 'info',
      });

      const returnUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/planes`
          : undefined;

      const res = await createBillingCheckoutIntent({
        planCardId: planId,
        autoRenew,
        returnUrl,
      });

      if (!res.ok) {
        setLoadingPlanId(null);
        setFeedback({
          planId,
          message: res.error,
          tone: 'error',
        });
        return;
      }

      if (typeof window !== 'undefined') {
        window.location.assign(res.data.checkoutUrl);
      } else {
        setLoadingPlanId(null);
      }
    },
    [t.plans.openingCheckoutLabel],
  );

  const handleSelectPlan = useCallback(
    async (planId: PlanCardId, planDisplayName: string) => {
      if (!input.isAuthenticated) {
        input.onRequireAuth?.();
        return;
      }

      setActionFeedback(null);
      setPortalError(null);

      if (planId === 'free') {
        setPendingAutoRenewChoice(null);
        setPendingChange(null);

        if (effectiveTier === 'free') {
          setFeedback({
            planId,
            message: t.plans.freeAlreadyNotice,
            tone: 'info',
          });
          return;
        }

        if (billingStatus?.hasActiveSubscription) {
          if (billingStatus.scheduledCancelAt) {
            setFeedback({
              planId,
              message: t.plans.cancelAlreadyScheduledNotice(
                formatBillingDateShort(billingStatus.scheduledCancelAt, locale),
              ),
              tone: 'info',
            });
            return;
          }
          setFeedback(null);
          setCancelPromptOrigin('free_card');
          return;
        }

        setFeedback({
          planId,
          message: billingStatus?.hasCustomerPortal
            ? t.plans.freeCancelViaPortalNotice
            : t.plans.freeAlreadyNotice,
          tone: 'info',
        });
        return;
      }

      if (activePlanCardId === planId && !billingStatus?.scheduledPlanTier) {
        setFeedback({
          planId,
          message: t.plans.currentPlanLabel,
          tone: 'info',
        });
        return;
      }

      if (!isPaidPlanCardId(planId)) return;

      const latestConfig = billingConfig ?? (await fetchBillingConfig());
      if (latestConfig && !billingConfig) {
        setBillingConfig(latestConfig);
      }

      if (
        !latestConfig?.configured ||
        (latestConfig.availablePlans && !latestConfig.availablePlans[planId])
      ) {
        setFeedback({
          planId,
          message: t.plans.sandboxNotConfiguredNotice(
            latestConfig?.missingKeys ?? [],
          ),
          tone: 'info',
        });
        return;
      }

      setCancelPromptOrigin(null);
      setPendingAutoRenewChoice(null);
      setPendingChange(null);

      if (billingStatus?.hasActiveSubscription) {
        setLoadingPlanId(planId);
        const preview = await previewBillingPlanChange(planId);
        setLoadingPlanId(null);

        if (!preview.ok) {
          setFeedback({
            planId,
            message: preview.error,
            tone: 'error',
          });
          return;
        }

        const promptMessage =
          preview.data.mode === 'upgrade'
            ? t.plans.upgradePreviewPrompt(
                planDisplayName,
                preview.data.amountLabel,
              )
            : preview.data.mode === 'restore'
              ? t.plans.restorePreviewPrompt(planDisplayName)
              : t.plans.downgradePreviewPrompt(
                  getLocalizedPlanName(effectiveTier, t),
                  planDisplayName,
                  formatBillingDateShort(preview.data.effectiveAt, locale),
                );

        setFeedback(null);
        setPendingChange({
          planId,
          planName: planDisplayName,
          promptMessage,
        });
        return;
      }

      setFeedback(null);
      if (input.directCheckout) {
        await launchCheckoutSession(planId, input.preferredAutoRenew ?? true);
        return;
      }

      setPendingAutoRenewChoice({
        planId,
        planName: planDisplayName,
      });
    },
    [
      activePlanCardId,
      billingConfig,
      billingStatus,
      effectiveTier,
      input,
      launchCheckoutSession,
      locale,
      t,
    ],
  );

  const dismissPendingPlanChange = useCallback(() => {
    setPendingChange(null);
  }, []);

  const confirmPendingPlanChange = useCallback(async () => {
    if (!pendingChange) return;
    const target = pendingChange;
    setConfirmingChange(true);
    const res = await changeBillingPlan(target.planId);
    setConfirmingChange(false);
    setPendingChange(null);

    if (!res.ok) {
      setFeedback({
        planId: target.planId,
        message: res.error,
        tone: 'error',
      });
      setActionFeedback({ message: res.error, tone: 'error' });
      return;
    }

    setBillingStatus(res.data);
    const successMsg =
      res.data.mode === 'upgrade'
        ? t.plans.changeUpgradedSuccess(target.planName)
        : res.data.mode === 'restore'
          ? t.plans.changeRestoredSuccess(target.planName)
          : t.plans.changeDowngradeScheduledSuccess(
              target.planName,
              formatBillingDateShort(res.data.effectiveAt, locale),
            );

    setFeedback({
      planId: target.planId,
      message: successMsg,
      tone: 'success',
    });
    setActionFeedback({ message: successMsg, tone: 'success' });
    await input.onBillingUpdated?.();
  }, [input, locale, pendingChange, t.plans]);

  const dismissCheckoutAutoRenew = useCallback(() => {
    setPendingAutoRenewChoice(null);
  }, []);

  const confirmCheckoutAutoRenew = useCallback(
    async (autoRenew = true) => {
      if (!pendingAutoRenewChoice) return;
      const target = pendingAutoRenewChoice;
      setPendingAutoRenewChoice(null);
      await launchCheckoutSession(target.planId, autoRenew);
    },
    [launchCheckoutSession, pendingAutoRenewChoice],
  );

  const handleOpenPortal = useCallback(async () => {
    if (!input.isAuthenticated) {
      input.onRequireAuth?.();
      return;
    }
    setPortalError(null);
    setPortalLoading(true);
    const res = await createBillingPortalSession();
    setPortalLoading(false);

    if (!res.ok) {
      setPortalError(res.error);
      return;
    }

    setPortalUrl(res.data.portalUrl);
  }, [input]);

  const openCancelPrompt = useCallback(() => {
    setPendingAutoRenewChoice(null);
    setPendingChange(null);
    setActionFeedback(null);
    setCancelPromptOrigin('header');
  }, []);

  const dismissCancelPrompt = useCallback(() => {
    setCancelPromptOrigin(null);
  }, []);

  const confirmCancelSubscription = useCallback(async () => {
    setCancelingSubscription(true);
    const res = await cancelBillingSubscription();
    setCancelingSubscription(false);
    setCancelPromptOrigin(null);

    if (!res.ok) {
      setActionFeedback({ message: res.error, tone: 'error' });
      return;
    }

    setBillingStatus(res.data);
    const formattedDate = formatBillingDateShort(res.data.effectiveAt, locale);
    const message = res.data.alreadyScheduled
      ? t.plans.cancelAlreadyScheduledNotice(formattedDate)
      : t.plans.cancelScheduledSuccess(formattedDate);

    setActionFeedback({ message, tone: 'success' });
    await input.onBillingUpdated?.();
  }, [input, locale, t.plans]);

  const handleResumeSubscription = useCallback(async () => {
    setResumingSubscription(true);
    setActionFeedback(null);
    const res = await resumeBillingSubscription();
    setResumingSubscription(false);

    if (!res.ok) {
      setActionFeedback({ message: res.error, tone: 'error' });
      return;
    }

    setBillingStatus(res.data);
    const planName = getLocalizedPlanName(res.data.planTier, t);
    setActionFeedback({
      message: t.plans.resumedSuccess(planName),
      tone: 'success',
    });
    await input.onBillingUpdated?.();
  }, [input, t]);

  return {
    billingConfig,
    billingStatus,
    effectiveTier,
    activePlanCardId,
    loadingPlanId,
    feedback,
    actionFeedback,
    pendingChange,
    pendingAutoRenewChoice,
    confirmingChange,
    cancelPromptOrigin,
    cancelingSubscription,
    resumingSubscription,
    portalLoading,
    portalUrl,
    portalError,
    handleSelectPlan,
    handleOpenPortal,
    confirmPendingPlanChange,
    dismissPendingPlanChange,
    confirmCheckoutAutoRenew,
    dismissCheckoutAutoRenew,
    openCancelPrompt,
    dismissCancelPrompt,
    confirmCancelSubscription,
    handleResumeSubscription,
  };
}
