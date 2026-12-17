import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PlanTier } from '../lib/accountActionsClient';
import { useI18n } from '../lib/i18n';
import {
  formatBillingDateShort,
  getLocalizedPlanName,
  usePlanCheckout,
} from '../lib/usePlanCheckout';
import { PlanCard, usePlanCatalog, type PlanCardId } from './PlanCard';
import type { LegalDocId } from './LegalDocumentPage';

interface PlansSectionProps {
  visible: boolean;
  onOpenPlanDetail?: (planId: PlanCardId, options?: { autoRenew?: boolean }) => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
  isAuthenticated?: boolean;
  currentPlanTier?: PlanTier;
  onRequireAuth?: () => void;
  onBillingUpdated?: () => Promise<void> | void;
}

export function PlansSection({
  visible,
  onOpenPlanDetail,
  onOpenDocumentation,
  isAuthenticated = false,
  currentPlanTier = 'free',
  onRequireAuth,
  onBillingUpdated,
}: PlansSectionProps) {
  const { locale, t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const plans = usePlanCatalog();
  const [autoRenewPromptPlanId, setAutoRenewPromptPlanId] = useState<PlanCardId | null>(null);
  const {
    billingStatus,
    effectiveTier,
    activePlanCardId,
    loadingPlanId,
    feedback,
    pendingChange,
    pendingAutoRenewChoice,
    confirmingChange,
    cancelPromptOrigin,
    cancelingSubscription,
    handleSelectPlan,
    confirmPendingPlanChange,
    dismissPendingPlanChange,
    confirmCheckoutAutoRenew,
    dismissCheckoutAutoRenew,
    confirmCancelSubscription,
    dismissCancelPrompt,
  } = usePlanCheckout({
    isAuthenticated,
    currentPlanTier,
    onRequireAuth,
    onBillingUpdated,
  });
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scrollCarouselBy = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * 365,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.section
          key="home-plans-section"
          aria-label={t.plans.sectionAria}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 hidden lg:block w-full max-w-[1360px] mx-auto mt-12 pb-10"
        >
          <div className="mb-5 px-1 flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
              {t.plans.sectionTitle}
            </h2>

            {plans.length > 3 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCarouselBy(-1)}
                  aria-label={t.plans.scrollPrevAria}
                  className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarouselBy(1)}
                  aria-label={t.plans.scrollNextAria}
                  className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div
            ref={trackRef}
            className="overflow-x-auto snap-x snap-proximity flex items-stretch gap-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {plans.map((plan) => {
              const cardPending =
                pendingChange?.planId === plan.id
                  ? {
                      message: pendingChange.promptMessage,
                      isBusy: confirmingChange,
                      onConfirm: () => void confirmPendingPlanChange(),
                      onCancel: dismissPendingPlanChange,
                    }
                  : pendingAutoRenewChoice?.planId === plan.id
                    ? {
                        message: t.plans.autoRenewPromptText(
                          pendingAutoRenewChoice.planName,
                        ),
                        isBusy: loadingPlanId === plan.id,
                        confirmLabel: t.plans.autoRenewAcceptLabel,
                        secondaryLabel: t.plans.autoRenewSingleMonthLabel,
                        onConfirm: () => void confirmCheckoutAutoRenew(true),
                        onSecondary: () => void confirmCheckoutAutoRenew(false),
                        onCancel: dismissCheckoutAutoRenew,
                      }
                    : plan.id === 'free' && cancelPromptOrigin === 'free_card'
                      ? {
                          message: t.plans.cancelPromptText(
                            getLocalizedPlanName(effectiveTier, t),
                            formatBillingDateShort(
                              billingStatus?.currentPeriodEnd,
                              locale,
                            ),
                          ),
                          isBusy: cancelingSubscription,
                          onConfirm: () => void confirmCancelSubscription(),
                          onCancel: dismissCancelPrompt,
                        }
                      : autoRenewPromptPlanId === plan.id
                        ? {
                            message: t.plans.autoRenewPromptText(plan.name),
                            isBusy: loadingPlanId === plan.id,
                            confirmLabel: t.plans.autoRenewAcceptLabel,
                            secondaryLabel: t.plans.autoRenewSingleMonthLabel,
                            onConfirm: () => {
                              setAutoRenewPromptPlanId(null);
                              onOpenPlanDetail?.(plan.id, { autoRenew: true });
                            },
                            onSecondary: () => {
                              setAutoRenewPromptPlanId(null);
                              onOpenPlanDetail?.(plan.id, { autoRenew: false });
                            },
                            onCancel: () => setAutoRenewPromptPlanId(null),
                          }
                        : null;
              const scheduledNotice =
                billingStatus?.scheduledCardId === plan.id
                  ? t.plans.scheduledTargetBadge(
                      formatBillingDateShort(
                        billingStatus.scheduledEffectiveAt,
                        locale,
                      ),
                    )
                  : null;

              return (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  isCurrentPlan={activePlanCardId === plan.id}
                  isLoading={loadingPlanId === plan.id}
                  scheduledNotice={scheduledNotice}
                  inlinePrompt={cardPending}
                  feedbackMessage={
                    feedback?.planId === plan.id ? feedback.message : null
                  }
                  feedbackTone={
                    feedback?.planId === plan.id ? feedback.tone : 'info'
                  }
                  onSelect={(planId, planName) => {
                    if (onOpenPlanDetail) {
                      if (
                        planId === 'free' ||
                        activePlanCardId === planId ||
                        billingStatus?.hasActiveSubscription
                      ) {
                        setAutoRenewPromptPlanId(null);
                        onOpenPlanDetail(planId);
                      } else {
                        setAutoRenewPromptPlanId((prev) =>
                          prev === planId ? null : planId,
                        );
                      }
                    } else {
                      void handleSelectPlan(planId, planName);
                    }
                  }}
                  className="w-[330px] xl:w-[355px] shrink-0 snap-start lg:shadow-[0_22px_54px_-12px_rgba(0,0,0,0.45)]"
                />
              );
            })}
          </div>

          <nav
            aria-label={t.plans.docsSectionAria}
            className="mt-6 pt-5 border-t border-white/15 px-1 flex flex-col items-start"
          >
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={() => onOpenDocumentation('subscriptions')}
                className="text-left text-[13.5px] font-medium text-sky-400 hover:text-sky-300 hover:underline decoration-sky-400/45 underline-offset-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                {t.plans.subscriptionsDocLabel}
              </button>
              <button
                type="button"
                onClick={() => onOpenDocumentation('customer-payments')}
                className="text-left text-[13.5px] font-medium text-sky-400 hover:text-sky-300 hover:underline decoration-sky-400/45 underline-offset-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                {t.plans.customerPaymentsDocLabel}
              </button>
              <button
                type="button"
                onClick={() => onOpenDocumentation('refund')}
                className="text-left text-[13.5px] font-medium text-sky-400 hover:text-sky-300 hover:underline decoration-sky-400/45 underline-offset-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                {t.menu.refundPolicies}
              </button>
              <button
                type="button"
                onClick={() => onOpenDocumentation('contact')}
                className="text-left text-[13.5px] font-medium text-sky-400 hover:text-sky-300 hover:underline decoration-sky-400/45 underline-offset-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                {t.menu.contactUs}
              </button>
            </div>

            <ul className="mt-3 flex flex-col items-start gap-2">
              {(
                [
                  { id: 'plan-free', label: t.plans.planDocLabels.free },
                  { id: 'plan-plus', label: t.plans.planDocLabels.plus },
                  { id: 'plan-plus-max', label: t.plans.planDocLabels.plusMax },
                  { id: 'plan-pro', label: t.plans.planDocLabels.pro },
                  { id: 'plan-pro-max', label: t.plans.planDocLabels.proMax },
                ] as Array<{ id: LegalDocId; label: string }>
              ).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpenDocumentation(item.id)}
                    className="text-left text-[13px] font-medium text-sky-400 hover:text-sky-300 hover:underline decoration-sky-400/45 underline-offset-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
