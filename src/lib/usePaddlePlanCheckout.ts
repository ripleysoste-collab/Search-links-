import { useCallback, useEffect, useState } from 'react';
import type { PlanTier } from './accountActionsClient';
import {
  cancelSubscriptionAtPeriodEnd,
  changeSubscriptionPlan,
  fetchBillingConfig,
  fetchUserBillingStatus,
  isPaidPlanCardId,
  openPaddleSandboxCheckout,
  previewPlanChange,
  requestBillingPortalUrl,
  requestCheckoutIntent,
  resumeSubscription,
  syncCompletedTransaction,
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

export function formatCurrencyMinorUnits(
  cents: number | null | undefined,
  currencyCode: string | undefined,
  locale: SupportedLocale,
): string | null {
  if (typeof cents !== 'number' || !Number.isFinite(cents)) return null;
  const cleanCurrency = (currencyCode || 'USD').trim().toUpperCase();
  try {
    const intlLocale =
      locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es-ES';
    const formatted = new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: cleanCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(cents / 100);
    return `${formatted} ${cleanCurrency}`;
  } catch {
    return `$${(cents / 100).toFixed(2)} ${cleanCurrency}`;
  }
}

function notifyQuotaUpdatedListeners(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
}

export interface PlanFeedbackState {
  planId: PlanCardId;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface PendingPlanChangeState {
  planId: PaidPlanCardId;
  planName: string;
  mode: 'upgrade' | 'downgrade_scheduled' | 'restore_current';
  currentPlanTier: PlanTier;
  targetPlanTier: Exclude<PlanTier, 'free'>;
  immediateAmountCents: number | null;
  nextBillingAmountCents: number | null;
  currencyCode: string;
  nextBillingDate: string | null;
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
      setPendingChange(null);
      setPendingAutoRenewChoice(null);
      setCancelPromptOrigin(null);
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

  const buildPendingPlanChange = useCallback(
    (
      planId: PaidPlanCardId,
      planDisplayName: string,
      preview: Awaited<ReturnType<typeof previewPlanChange>>,
    ): PendingPlanChangeState | null => {
      if (
        !preview.ok ||
        !preview.mode ||
        preview.mode === 'new_checkout' ||
        !preview.targetPlanTier
      ) {
        return null;
      }
      const currTier = preview.currentPlanTier ?? effectiveTier;
      const currentName = getLocalizedPlanName(currTier, t);
      const targetName =
        planDisplayName || getLocalizedPlanName(preview.targetPlanTier, t);
      const formattedDate = formatBillingDateShort(preview.nextBillingDate, locale);
      const formattedImmediate = formatCurrencyMinorUnits(
        preview.immediateAmountCents,
        preview.currencyCode,
        locale,
      );

      let promptMessage = '';
      if (preview.mode === 'upgrade') {
        promptMessage = t.plans.upgradePreviewPrompt(targetName, formattedImmediate);
      } else if (preview.mode === 'downgrade_scheduled') {
        promptMessage = t.plans.downgradePreviewPrompt(
          currentName,
          targetName,
          formattedDate,
        );
      } else {
        promptMessage = t.plans.restorePreviewPrompt(targetName);
      }

      return {
        planId,
        planName: targetName,
        mode: preview.mode,
        currentPlanTier: currTier,
        targetPlanTier: preview.targetPlanTier,
        immediateAmountCents: preview.immediateAmountCents ?? null,
        nextBillingAmountCents: preview.nextBillingAmountCents ?? null,
        currencyCode: preview.currencyCode || 'USD',
        nextBillingDate: preview.nextBillingDate ?? null,
        promptMessage,
      };
    },
    [effectiveTier, locale, t],
  );

  const openCheckoutOverlayForPlan = useCallback(
    async (
      planId: PaidPlanCardId,
      planDisplayName: string,
      autoRenew = true,
    ) => {
      const intent = await requestCheckoutIntent(planId, autoRenew);
      if (!intent.ok && intent.requiresSubscriptionChange) {
        setPendingAutoRenewChoice(null);
        await refreshBillingStatus();
        const preview = await previewPlanChange(planId);
        const built = buildPendingPlanChange(planId, planDisplayName, preview);
        if (built) {
          setPendingChange(built);
          return;
        }
        setFeedback({
          planId,
          message:
            preview.error ||
            intent.error ||
            t.plans.getPlanPendingNotice(planDisplayName),
          tone: 'error',
        });
        return;
      }

      if (
        !intent.ok ||
        !intent.environment ||
        !intent.clientToken ||
        !intent.priceId ||
        !intent.customData
      ) {
        setPendingAutoRenewChoice(null);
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
          customerId: intent.customerId ?? null,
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
          const syncRes = await syncCompletedTransaction(
            transactionId,
            autoRenew,
          );
          if (syncRes.ok) {
            await input.onBillingUpdated?.();
            await refreshBillingStatus();
            notifyQuotaUpdatedListeners();
            const isSingleMonth = syncRes.autoRenew === false || !autoRenew;
            const endDateLabel = formatBillingDateShort(
              syncRes.scheduledCancelAt ?? syncRes.currentPeriodEnd,
              locale,
            );
            setFeedback({
              planId,
              message: isSingleMonth
                ? t.plans.checkoutSingleMonthActivatedNotice(
                    planDisplayName,
                    endDateLabel,
                  )
                : t.plans.checkoutActivatedNotice(planDisplayName),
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

      setPendingAutoRenewChoice(null);

      if (!openResult.ok) {
        setFeedback({
          planId,
          message:
            openResult.error || t.plans.getPlanPendingNotice(planDisplayName),
          tone: 'error',
        });
      }
    },
    [
      buildPendingPlanChange,
      input,
      locale,
      refreshBillingStatus,
      t.plans,
    ],
  );

  const handleSelectPlan = useCallback(
    async (planId: PlanCardId, planDisplayName: string) => {
      if (!input.isAuthenticated) {
        input.onRequireAuth?.();
        return;
      }

      setActionFeedback(null);

      if (planId === 'free') {
        setPendingChange(null);
        setPendingAutoRenewChoice(null);
        if (effectiveTier === 'free') {
          setFeedback({
            planId,
            message: t.plans.freeAlreadyNotice,
            tone: 'info',
          });
          return;
        }
        if (billingStatus?.scheduledCancelAt) {
          setFeedback({
            planId,
            message: t.plans.cancelAlreadyScheduledNotice(
              formatBillingDateShort(billingStatus.scheduledCancelAt, locale),
            ),
            tone: 'info',
          });
          return;
        }
        if (billingStatus?.hasActiveSubscription) {
          setFeedback(null);
          setCancelPromptOrigin('free_card');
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

      setCancelPromptOrigin(null);

      if (activePlanCardId === planId) {
        setPendingAutoRenewChoice(null);
        if (
          billingStatus?.hasActiveSubscription &&
          (billingStatus?.scheduledPlanTier || billingStatus?.scheduledCancelAt) &&
          isPaidPlanCardId(planId)
        ) {
          setLoadingPlanId(planId);
          setFeedback(null);
          try {
            const preview = await previewPlanChange(planId);
            const built = buildPendingPlanChange(planId, planDisplayName, preview);
            if (built) {
              setPendingChange(built);
            } else {
              setFeedback({
                planId,
                message: preview.error || t.plans.currentPlanLabel,
                tone: preview.ok ? 'info' : 'error',
              });
            }
          } finally {
            setLoadingPlanId(null);
          }
          return;
        }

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

      setFeedback(null);
      setPendingChange(null);

      if (
        !billingStatus?.hasActiveSubscription &&
        billingStatus?.billingStatus !== 'refund_pending'
      ) {
        setPendingAutoRenewChoice({
          planId,
          planName: planDisplayName,
        });
        return;
      }

      setPendingAutoRenewChoice(null);
      setLoadingPlanId(planId);

      try {
        if (billingStatus?.hasActiveSubscription) {
          const preview = await previewPlanChange(planId);
          if (!preview.ok) {
            setFeedback({
              planId,
              message:
                preview.error || t.plans.getPlanPendingNotice(planDisplayName),
              tone: 'error',
            });
            return;
          }
          if (preview.mode === 'new_checkout') {
            setPendingAutoRenewChoice({
              planId,
              planName: planDisplayName,
            });
            return;
          }
          const built = buildPendingPlanChange(planId, planDisplayName, preview);
          if (built) {
            setPendingChange(built);
          }
          return;
        }

        await openCheckoutOverlayForPlan(planId, planDisplayName, true);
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
      billingStatus?.billingStatus,
      billingStatus?.hasActiveSubscription,
      billingStatus?.hasCustomerPortal,
      billingStatus?.scheduledCancelAt,
      billingStatus?.scheduledPlanTier,
      buildPendingPlanChange,
      effectiveTier,
      handleOpenPortal,
      input,
      locale,
      openCheckoutOverlayForPlan,
      t.plans,
    ],
  );

  const confirmPendingPlanChange = useCallback(async () => {
    if (!pendingChange || confirmingChange) return;
    const target = pendingChange;
    setConfirmingChange(true);
    setFeedback(null);
    setActionFeedback(null);
    try {
      const res = await changeSubscriptionPlan(target.planId);
      if (!res.ok) {
        if (res.requiresCheckout) {
          setPendingChange(null);
          await openCheckoutOverlayForPlan(target.planId, target.planName);
          return;
        }
        setFeedback({
          planId: target.planId,
          message: res.error || t.plans.getPlanPendingNotice(target.planName),
          tone: 'error',
        });
        return;
      }

      await input.onBillingUpdated?.();
      await refreshBillingStatus();
      notifyQuotaUpdatedListeners();
      setPendingChange(null);

      const effectiveDate = formatBillingDateShort(
        res.scheduledEffectiveAt ?? res.currentPeriodEnd,
        locale,
      );
      if (res.mode === 'upgraded') {
        setFeedback({
          planId: target.planId,
          message: t.plans.changeUpgradedSuccess(target.planName),
          tone: 'success',
        });
      } else if (res.mode === 'downgrade_scheduled') {
        setFeedback({
          planId: target.planId,
          message: t.plans.changeDowngradeScheduledSuccess(
            target.planName,
            effectiveDate,
          ),
          tone: 'success',
        });
      } else {
        setFeedback({
          planId: target.planId,
          message: t.plans.changeRestoredSuccess(target.planName),
          tone: 'success',
        });
      }
    } finally {
      setConfirmingChange(false);
    }
  }, [
    confirmingChange,
    input,
    locale,
    openCheckoutOverlayForPlan,
    pendingChange,
    refreshBillingStatus,
    t.plans,
  ]);

  const dismissPendingPlanChange = useCallback(() => {
    if (confirmingChange) return;
    setPendingChange(null);
  }, [confirmingChange]);

  const confirmCheckoutAutoRenew = useCallback(
    async (autoRenew: boolean) => {
      if (!pendingAutoRenewChoice || loadingPlanId) return;
      const target = pendingAutoRenewChoice;
      setLoadingPlanId(target.planId);
      setFeedback(null);
      setActionFeedback(null);
      try {
        await openCheckoutOverlayForPlan(
          target.planId,
          target.planName,
          autoRenew,
        );
      } catch {
        setPendingAutoRenewChoice(null);
        setFeedback({
          planId: target.planId,
          message: t.plans.getPlanPendingNotice(target.planName),
          tone: 'error',
        });
      } finally {
        setLoadingPlanId(null);
      }
    },
    [loadingPlanId, openCheckoutOverlayForPlan, pendingAutoRenewChoice, t.plans],
  );

  const dismissCheckoutAutoRenew = useCallback(() => {
    if (loadingPlanId) return;
    setPendingAutoRenewChoice(null);
  }, [loadingPlanId]);

  const openCancelPrompt = useCallback(() => {
    setPendingChange(null);
    setPendingAutoRenewChoice(null);
    setFeedback(null);
    setActionFeedback(null);
    setCancelPromptOrigin('header');
  }, []);

  const dismissCancelPrompt = useCallback(() => {
    if (cancelingSubscription) return;
    setCancelPromptOrigin(null);
  }, [cancelingSubscription]);

  const confirmCancelSubscription = useCallback(async () => {
    if (cancelingSubscription) return;
    const origin = cancelPromptOrigin;
    setCancelingSubscription(true);
    setActionFeedback(null);
    try {
      const res = await cancelSubscriptionAtPeriodEnd();
      if (!res.ok) {
        if (origin === 'free_card') {
          setFeedback({
            planId: 'free',
            message: res.error || t.plans.freeCancelViaPortalNotice,
            tone: 'error',
          });
        } else {
          setActionFeedback({
            message: res.error || t.plans.freeCancelViaPortalNotice,
            tone: 'error',
          });
        }
        return;
      }

      await input.onBillingUpdated?.();
      await refreshBillingStatus();
      notifyQuotaUpdatedListeners();
      setCancelPromptOrigin(null);
      const formattedDate = formatBillingDateShort(
        res.scheduledCancelAt ?? res.currentPeriodEnd,
        locale,
      );
      const msg = t.plans.cancelScheduledSuccess(formattedDate);
      if (origin === 'free_card') {
        setFeedback({ planId: 'free', message: msg, tone: 'success' });
      } else {
        setActionFeedback({ message: msg, tone: 'success' });
      }
    } finally {
      setCancelingSubscription(false);
    }
  }, [
    cancelPromptOrigin,
    cancelingSubscription,
    input,
    locale,
    refreshBillingStatus,
    t.plans,
  ]);

  const handleResumeSubscription = useCallback(async () => {
    if (resumingSubscription) return;
    setResumingSubscription(true);
    setActionFeedback(null);
    setFeedback(null);
    try {
      const res = await resumeSubscription();
      if (!res.ok) {
        setActionFeedback({
          message:
            res.error || 'No se pudo reanudar la suscripción en este momento.',
          tone: 'error',
        });
        return;
      }
      await input.onBillingUpdated?.();
      await refreshBillingStatus();
      notifyQuotaUpdatedListeners();
      const restoredName = getLocalizedPlanName(res.planTier ?? effectiveTier, t);
      setActionFeedback({
        message: t.plans.resumedSuccess(restoredName),
        tone: 'success',
      });
    } finally {
      setResumingSubscription(false);
    }
  }, [
    effectiveTier,
    input,
    refreshBillingStatus,
    resumingSubscription,
    t,
  ]);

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
