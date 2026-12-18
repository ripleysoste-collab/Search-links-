import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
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
import plansStudioBackdropImg from '../assets/images/plans_studio_backdrop_1797596401751.webp';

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
  const shouldReduceMotion = useReducedMotion();
  const plans = usePlanCatalog();
  const [backdropFailed, setBackdropFailed] = useState(false);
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
    <div className="relative min-h-dvh w-full overflow-x-clip bg-white text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
      {/* Mobile-only top white-studio backdrop melting cleanly into white floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-10 h-[31dvh] min-h-[185px] max-h-[245px] z-0 overflow-hidden bg-white lg:hidden"
      >
        {!backdropFailed && (
          <motion.div
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, scale: 1.03, y: -6 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.72,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative w-full h-full"
          >
            <img
              src={plansStudioBackdropImg}
              alt=""
              aria-hidden="true"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="w-full h-full object-contain object-center scale-[1.08] brightness-[1.03] contrast-[1.02]"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 58%, rgba(255,255,255,0.88) 84%, #ffffff 100%)',
              }}
            />
          </motion.div>
        )}
      </div>

      {/* Desktop upper-right white-studio architectural monolith backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-12 h-[142px] xl:h-[154px] z-0 hidden lg:block overflow-hidden bg-white"
      >
        {!backdropFailed && (
          <motion.div
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, scale: 1.02 }
            }
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.72,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative max-w-[1360px] mx-auto px-10 h-full flex justify-end"
          >
            <div className="relative w-[34%] xl:w-[32%] mr-28 h-full overflow-hidden">
              <img
                src={plansStudioBackdropImg}
                alt=""
                aria-hidden="true"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setBackdropFailed(true)}
                className="w-full h-full object-contain object-right-center brightness-[1.03] contrast-[1.02]"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, #ffffff 0%, rgba(255,255,255,0.82) 18%, rgba(255,255,255,0) 42%, rgba(255,255,255,0) 85%, #ffffff 100%)',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 68%, rgba(255,255,255,0.92) 88%, #ffffff 100%)',
                }}
              />
            </div>
          </motion.div>
        )}
      </div>

      {/* Unified Minimal Floating Top Header */}
      <header className="sticky top-0 z-30 bg-white/92 backdrop-blur-md">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-6 lg:px-10 h-14 lg:h-15 flex items-center justify-between gap-4">
          <SearchLinkLogo size="sm" />

          <div className="flex items-center gap-3 lg:gap-5 shrink-0">
            <div role="group" aria-label={t.menu.languageOptionsAria} className="flex items-center gap-0.5 lg:gap-1">
              {LOCALE_SHORT_LABELS.map((item) => {
                const active = locale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setManualLocale(item.code)}
                    aria-pressed={active}
                    className={`min-w-[30px] min-h-[34px] px-1.5 lg:px-2 py-1 text-[11.5px] tracking-wide transition-colors cursor-pointer ${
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
              className="w-10 h-10 -mr-2 lg:w-9 lg:h-9 lg:mr-0 rounded-full flex items-center justify-center bg-white/75 backdrop-blur-sm text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <X className="w-5 h-5 lg:w-4.5 lg:h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content floating cleanly on seamless pure-white studio floor */}
      <main className="relative z-10 max-w-[780px] lg:max-w-[1360px] mx-auto px-5 pt-[26dvh] sm:pt-[27dvh] pb-12 lg:px-10 lg:pt-12 lg:pb-14">
        <header className="pb-2 lg:pb-3 lg:flex lg:items-end lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <h1 className="text-[1.55rem] sm:text-[1.8rem] lg:text-[2.25rem] font-bold tracking-[-0.03em] leading-[1.12] text-slate-950 text-balance">
              <span className="lg:hidden">{t.plans.pageTitleMobile}</span>
              <span className="hidden lg:inline">{t.plans.pageTitleDesktop}</span>
            </h1>
            <p className="mt-2 text-[13.5px] lg:text-[15px] leading-[1.55] text-slate-600 max-w-[54ch]">
              {t.plans.pageSubtitle}
            </p>

            {(billingStatus?.hasCustomerPortal ||
              billingStatus?.hasActiveSubscription ||
              billingStatus?.billingStatus === 'refund_pending') && (
              <div className="mt-3 space-y-2 text-[12.5px]">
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
                    <p className="text-[12.5px] leading-relaxed text-slate-700">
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
                        className="bg-transparent border-0 p-0 text-[12.5px] font-semibold text-rose-600 hover:text-rose-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-45"
                      >
                        {t.common.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={cancelingSubscription}
                        onClick={() => void confirmCancelSubscription()}
                        className="bg-transparent border-0 p-0 text-[12.5px] font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50"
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
                    className={`text-[12.5px] leading-relaxed ${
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
                className="w-9 h-9 rounded-full border border-slate-200/90 bg-white/95 backdrop-blur-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarouselBy(1)}
                disabled={!canScrollNext}
                aria-label={t.plans.scrollNextAria}
                className="w-9 h-9 rounded-full border border-slate-200/90 bg-white/95 backdrop-blur-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </header>

        {/* Horizontal Plans Track */}
        <div className="relative mt-6 lg:mt-7">
          <section
            ref={trackRef}
            aria-label={t.plans.sectionAria}
            onScroll={syncScrollBounds}
            onMouseDown={handleTrackMouseDown}
            className={`-mx-5 px-5 lg:mx-0 lg:px-0 flex flex-row items-stretch gap-3.5 lg:gap-5 overflow-x-auto snap-x snap-mandatory scroll-px-5 lg:scroll-px-0 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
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
                  className="w-[calc(100vw-76px)] min-w-[264px] max-w-[316px] sm:w-[304px] lg:w-[328px] xl:w-[348px] shrink-0 snap-start"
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

        {/* Quiet Editorial Policies & Plan Documentation Footer */}
        <nav
          aria-label={t.plans.docsSectionAria}
          className="mt-10 pt-6 border-t border-slate-900/[0.08] flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenDocumentation('subscriptions')}
              className="text-left text-[11.5px] font-medium text-slate-700 hover:text-blue-600 hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline whitespace-nowrap"
            >
              {t.plans.subscriptionsDocLabel}
            </button>

            <button
              type="button"
              onClick={() => onOpenDocumentation('customer-payments')}
              className="text-left text-[11.5px] font-medium text-slate-700 hover:text-blue-600 hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline whitespace-nowrap"
            >
              {t.plans.customerPaymentsDocLabel}
            </button>

            <button
              type="button"
              onClick={() => onOpenDocumentation('refund')}
              className="text-left text-[11.5px] font-medium text-slate-700 hover:text-blue-600 hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline whitespace-nowrap"
            >
              {t.menu.refundPolicies}
            </button>
          </div>

          <ul className="flex flex-wrap items-center gap-x-2.5 gap-y-2 lg:justify-end">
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
                  className="text-left text-[11.5px] font-medium text-slate-500 hover:text-blue-600 hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline whitespace-nowrap"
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
