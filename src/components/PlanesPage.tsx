import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import type { PlanTier } from '../lib/accountActionsClient';
import { useI18n, type SupportedLocale } from '../lib/i18n';
import {
  formatBillingDateShort,
  getLocalizedPlanName,
  usePlanCheckout,
} from '../lib/usePlanCheckout';
import { PlanCard, usePlanCatalog, type PlanCardId } from './PlanCard';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';

interface PlanesPageProps {
  onClose: () => void;
  onOpenPlanDetail?: (planId: PlanCardId, options?: { autoRenew?: boolean }) => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
  autoRenew?: boolean;
  onChangeAutoRenew?: (value: boolean) => void;
  isAuthenticated?: boolean;
  currentPlanTier?: PlanTier;
  onRequireAuth?: () => void;
  onBillingUpdated?: () => Promise<void> | void;
}

const LOCALE_SHORT_LABELS: Array<{ code: SupportedLocale; label: string }> = [
  { code: 'es', label: 'ES' },
  { code: 'en', label: 'EN' },
  { code: 'pt', label: 'PT' },
];

export function PlanesPage({
  onClose,
  onOpenPlanDetail,
  onOpenDocumentation,
  onChangeAutoRenew,
  isAuthenticated = false,
  currentPlanTier = 'free',
  onRequireAuth,
  onBillingUpdated,
}: PlanesPageProps) {
  const { locale, setManualLocale, t } = useI18n();
  const plans = usePlanCatalog();
  const [autoRenewPromptPlanId, setAutoRenewPromptPlanId] = useState<PlanCardId | null>(null);
  const {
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
  } = usePlanCheckout({
    isAuthenticated,
    currentPlanTier,
    onRequireAuth,
    onBillingUpdated,
  });
  const trackRef = useRef<HTMLElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const syncScrollBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(maxScroll > 4 && el.scrollLeft < maxScroll - 4);

    const cards = Array.from(el.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );
    if (cards.length > 0) {
      const style = window.getComputedStyle(el);
      const padLeft = parseFloat(style.paddingLeft) || 0;
      const anchorX = el.scrollLeft + padLeft;
      let closestIdx = 0;
      let smallestDist = Infinity;
      cards.forEach((card, index) => {
        const dist = Math.abs(card.offsetLeft - anchorX);
        if (dist < smallestDist) {
          smallestDist = dist;
          closestIdx = index;
        }
      });
      setActiveSlideIndex(closestIdx);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    syncScrollBounds();
    window.addEventListener('resize', syncScrollBounds);
    return () => window.removeEventListener('resize', syncScrollBounds);
  }, [plans.length, syncScrollBounds]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${t.plans.pageTitleDesktop} — BotVex API`;
    return () => {
      document.title = previousTitle;
    };
  }, [t.plans.pageTitleDesktop]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const scrollCarouselBy = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * 368,
      behavior: 'smooth',
    });
  };

  const scrollToSlide = (index: number) => {
    const el = trackRef.current;
    if (!el) return;
    const cards = Array.from(el.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );
    const targetCard = cards[index];
    if (!targetCard) return;
    const style = window.getComputedStyle(el);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    el.scrollTo({
      left: Math.max(0, targetCard.offsetLeft - padLeft),
      behavior: 'smooth',
    });
  };

  const handleTrackMouseDown = (event: ReactMouseEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, label')) return;

    const el = trackRef.current;
    if (!el) return;

    const startX = event.clientX;
    const startScrollLeft = el.scrollLeft;
    let dragged = false;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      if (!dragged && Math.abs(deltaX) > 4) {
        dragged = true;
        setIsDragging(true);
      }
      if (dragged) {
        el.scrollLeft = startScrollLeft - deltaX;
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (dragged) {
        setIsDragging(false);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-clip bg-[#f4fbf7] lg:bg-white text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
      {/* Mobile-only unified canvas matching the main home backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden lg:hidden"
        style={{
          background:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />

      {/* Desktop Top Header: Clean White Bar without separating line (lg+) */}
      <header className="hidden lg:block sticky top-0 z-30 bg-white/92 backdrop-blur-md">
        <div className="max-w-[1360px] mx-auto px-10 h-15 flex items-center justify-between gap-6">
          <SearchLinkLogo size="sm" />

          <div className="flex items-center gap-5 shrink-0">
            <div role="group" aria-label={t.menu.languageOptionsAria} className="flex items-center gap-1">
              {LOCALE_SHORT_LABELS.map((item) => {
                const active = locale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setManualLocale(item.code)}
                    aria-pressed={active}
                    className={`px-2 py-1 text-[11.5px] tracking-wide transition-colors cursor-pointer ${
                      active
                        ? 'font-semibold text-slate-950 underline underline-offset-4'
                        : 'font-medium text-neutral-400 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.plans.closePageAria}
              className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 hover:text-slate-950 hover:bg-neutral-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <X className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Top Header: Frosted Mint Canvas Bar without separating line (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#f6fcf9]/82 backdrop-blur-md">
        <div className="px-5 h-13.5 flex items-center justify-between gap-3">
          <SearchLinkLogo size="sm" />

          <div className="flex items-center gap-2 shrink-0">
            <div role="group" aria-label={t.menu.languageOptionsAria} className="flex items-center gap-0.5">
              {LOCALE_SHORT_LABELS.map((item) => {
                const active = locale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setManualLocale(item.code)}
                    aria-pressed={active}
                    className={`min-w-[30px] min-h-[32px] px-1.5 text-[11px] tracking-wide transition-colors cursor-pointer ${
                      active
                        ? 'font-semibold text-slate-950 underline underline-offset-4'
                        : 'font-medium text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.plans.closePageAria}
              className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-900/[0.05] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content: First screen focuses strictly on plan cards; documentation sits below the fold */}
      <main className="relative z-10 max-w-[780px] lg:max-w-[1360px] mx-auto px-5 pt-4 pb-12 lg:px-10 lg:pt-3 lg:pb-12">
        <div className="min-h-[calc(100dvh-3.75rem)] pb-10 flex flex-col justify-start">
        <header className="pb-2 lg:pb-2 lg:flex lg:items-end lg:justify-between lg:gap-6">
          <div>
            <h1 className="text-[1.45rem] sm:text-[1.65rem] lg:text-[1.95rem] font-semibold tracking-[-0.025em] leading-[1.18] text-slate-950">
              <span className="lg:hidden">{t.plans.pageTitleMobile}</span>
              <span className="hidden lg:inline">{t.plans.pageTitleDesktop}</span>
            </h1>
            <p className="mt-1.5 lg:mt-1 text-[13px] lg:text-[14px] leading-[1.5] lg:leading-[1.55] text-slate-600 max-w-[56ch] lg:max-w-none">
              {t.plans.pageSubtitle}
            </p>
            {(billingStatus?.hasCustomerPortal ||
              billingStatus?.hasActiveSubscription ||
              billingStatus?.billingStatus === 'refund_pending') && (
              <div className="mt-2.5 space-y-2 text-[12px]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {billingStatus?.hasCustomerPortal && (
                    <>
                      {portalUrl ? (
                        <a
                          href={portalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-2"
                        >
                          <span>{t.plans.openPortalLinkLabel}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleOpenPortal()}
                          disabled={portalLoading}
                          className="bg-transparent border-0 p-0 inline-flex items-center gap-1.5 font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 cursor-pointer disabled:opacity-60"
                        >
                          {portalLoading
                            ? t.plans.openingPortalLabel
                            : t.plans.manageBillingLabel}
                        </button>
                      )}
                    </>
                  )}

                  {billingStatus?.hasActiveSubscription &&
                    !billingStatus.scheduledCancelAt &&
                    !billingStatus.scheduledPlanTier &&
                    cancelPromptOrigin !== 'header' && (
                      <button
                        type="button"
                        onClick={openCancelPrompt}
                        className="bg-transparent border-0 p-0 font-medium text-slate-500 hover:text-rose-600 hover:underline underline-offset-2 transition-colors cursor-pointer"
                      >
                        {t.plans.cancelSubscriptionLink}
                      </button>
                    )}

                  {billingStatus?.billingStatus === 'refund_pending' && (
                    <span className="font-medium text-amber-700">
                      {t.plans.refundPendingBanner}
                    </span>
                  )}

                  {billingStatus?.billingStatus === 'past_due' && (
                    <span className="font-medium text-rose-700">
                      {t.plans.pastDueBanner(
                        formatBillingDateShort(billingStatus.currentPeriodEnd, locale),
                      )}
                    </span>
                  )}

                  {billingStatus?.billingStatus !== 'past_due' &&
                    billingStatus?.billingStatus !== 'refund_pending' &&
                    billingStatus?.scheduledCancelAt && (
                      <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                        <span>
                          {t.plans.scheduledCancelBanner(
                            formatBillingDateShort(
                              billingStatus.scheduledCancelAt,
                              locale,
                            ),
                          )}
                        </span>
                        <button
                          type="button"
                          disabled={resumingSubscription}
                          onClick={() => void handleResumeSubscription()}
                          className="bg-transparent border-0 p-0 font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          {resumingSubscription
                            ? t.plans.applyingChangeLabel
                            : t.plans.resumePlanLink}
                        </button>
                      </span>
                    )}

                  {billingStatus?.billingStatus !== 'past_due' &&
                    !billingStatus?.scheduledCancelAt &&
                    billingStatus?.scheduledPlanTier && (
                      <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                        <span>
                          {t.plans.scheduledDowngradeBanner(
                            getLocalizedPlanName(billingStatus.scheduledPlanTier, t),
                            formatBillingDateShort(
                              billingStatus.scheduledEffectiveAt,
                              locale,
                            ),
                          )}
                        </span>
                        <button
                          type="button"
                          disabled={resumingSubscription}
                          onClick={() => void handleResumeSubscription()}
                          className="bg-transparent border-0 p-0 font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          {resumingSubscription
                            ? t.plans.applyingChangeLabel
                            : t.plans.keepCurrentPlanLink}
                        </button>
                      </span>
                    )}

                  {portalError && (
                    <span className="text-rose-700">{portalError}</span>
                  )}
                </div>

                {cancelPromptOrigin === 'header' && (
                  <div className="pt-1.5 space-y-1.5 max-w-[60ch]">
                    <p className="text-[12px] leading-relaxed text-slate-700">
                      {t.plans.cancelPromptText(
                        getLocalizedPlanName(effectiveTier, t),
                        formatBillingDateShort(billingStatus?.currentPeriodEnd, locale),
                      )}
                    </p>
                    <div className="flex items-center gap-5">
                      <button
                        type="button"
                        disabled={cancelingSubscription}
                        onClick={dismissCancelPrompt}
                        className="bg-transparent border-0 p-0 text-[12px] font-semibold text-rose-600 hover:text-rose-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-45"
                      >
                        {t.common.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={cancelingSubscription}
                        onClick={() => void confirmCancelSubscription()}
                        className="bg-transparent border-0 p-0 text-[12px] font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {cancelingSubscription
                          ? t.plans.applyingChangeLabel
                          : t.plans.confirmTextAction}
                      </button>
                    </div>
                  </div>
                )}

                {actionFeedback && (
                  <p
                    role="status"
                    className={`text-[12px] leading-relaxed ${
                      actionFeedback.tone === 'success'
                        ? 'text-emerald-700 font-medium'
                        : actionFeedback.tone === 'error'
                          ? 'text-rose-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {actionFeedback.message}
                  </p>
                )}
              </div>
            )}
          </div>

          {plans.length > 3 && (
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollCarouselBy(-1)}
                disabled={!canScrollPrev}
                aria-label={t.plans.scrollPrevAria}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center shadow-[0_2px_8px_-3px_rgba(15,23,42,0.08)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarouselBy(1)}
                disabled={!canScrollNext}
                aria-label={t.plans.scrollNextAria}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center shadow-[0_2px_8px_-3px_rgba(15,23,42,0.08)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </header>

        <div className="relative mt-5 lg:mt-4">
          <section
            ref={trackRef}
            aria-label={t.plans.sectionAria}
            onScroll={syncScrollBounds}
            onMouseDown={handleTrackMouseDown}
            className={`-mx-5 px-5 lg:mx-0 lg:px-0 flex flex-row items-stretch gap-3.5 lg:gap-5 overflow-x-auto snap-x snap-mandatory scroll-px-5 lg:scroll-px-0 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isDragging
                ? 'lg:cursor-grabbing lg:select-none'
                : 'lg:snap-proximity lg:cursor-grab'
            }`}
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
                              onChangeAutoRenew?.(true);
                              onOpenPlanDetail?.(plan.id, { autoRenew: true });
                            },
                            onSecondary: () => {
                              setAutoRenewPromptPlanId(null);
                              onChangeAutoRenew?.(false);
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
                  className="w-[calc(100vw-88px)] min-w-[260px] max-w-[308px] sm:w-[300px] lg:w-[328px] xl:w-[348px] shrink-0 snap-start"
                />
              );
            })}
          </section>

          {canScrollNext && (
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white via-white/60 to-transparent"
            />
          )}
        </div>

        {/* Mobile carousel pagination dots & count */}
        <div className="lg:hidden mt-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center -ml-1.5" role="group" aria-label={t.plans.sectionAria}>
            {plans.map((plan, index) => {
              const isActive = index === activeSlideIndex;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => scrollToSlide(index)}
                  aria-label={plan.name}
                  aria-current={isActive ? 'true' : undefined}
                  className="min-w-[26px] min-h-[36px] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-full"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-200 ${
                      isActive ? 'w-5 bg-slate-900' : 'w-1.5 bg-slate-900/20'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <span className="text-[11.5px] font-medium tabular-nums text-slate-500">
            {activeSlideIndex + 1} / {plans.length}
          </span>
        </div>

        </div>

        <nav
          aria-label={t.plans.docsSectionAria}
          className="mt-8 pt-6 border-t border-slate-900/[0.08] lg:border-neutral-200/80 flex flex-col items-start lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-6 lg:gap-y-2"
        >
          <button
            type="button"
            onClick={() => onOpenDocumentation('subscriptions')}
            className="text-left text-[13.5px] font-medium text-blue-600 hover:text-blue-700 hover:underline decoration-blue-600/35 underline-offset-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline shrink-0"
          >
            {t.plans.subscriptionsDocLabel}
          </button>

          <button
            type="button"
            onClick={() => onOpenDocumentation('customer-payments')}
            className="mt-2 lg:mt-0 text-left text-[13.5px] font-medium text-blue-600 hover:text-blue-700 hover:underline decoration-blue-600/35 underline-offset-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline shrink-0"
          >
            {t.plans.customerPaymentsDocLabel}
          </button>

          <button
            type="button"
            onClick={() => onOpenDocumentation('refund')}
            className="mt-2 lg:mt-0 text-left text-[13.5px] font-medium text-blue-600 hover:text-blue-700 hover:underline decoration-blue-600/35 underline-offset-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline shrink-0"
          >
            {t.menu.refundPolicies}
          </button>

          <ul className="mt-3 lg:mt-0 flex flex-col items-start gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5 lg:gap-y-2">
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
                  className="text-left text-[13px] font-medium text-blue-600 hover:text-blue-700 hover:underline decoration-blue-600/35 underline-offset-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
