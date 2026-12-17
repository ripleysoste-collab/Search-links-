import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, Check, X } from 'lucide-react';
import type { PlanTier } from '../lib/accountActionsClient';
import { useI18n, type SupportedLocale } from '../lib/i18n';
import {
  formatBillingDateShort,
  getLocalizedPlanName,
  usePlanCheckout,
} from '../lib/usePlanCheckout';
import { usePlanCatalog, type PlanCardId } from './PlanCard';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';
import planBackdropFree from '../assets/images/plan_backdrop_free_1797505301852.jpg';
import planBackdropPlus from '../assets/images/plan_backdrop_plus_1797505301725.jpg';
import planBackdropPlusMax from '../assets/images/plan_backdrop_plus_max_1797505302839.jpg';
import planBackdropPro from '../assets/images/plan_backdrop_pro_1797505302152.jpg';
import planBackdropProMax from '../assets/images/plan_backdrop_pro_max_1797505303102.jpg';

interface PlanDetailPageProps {
  planId: PlanCardId;
  onBackToPlans: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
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

const PLAN_DOC_MAP: Record<PlanCardId, LegalDocId> = {
  free: 'plan-free',
  plus: 'plan-plus',
  plusMax: 'plan-plus-max',
  pro: 'plan-pro',
  proMax: 'plan-pro-max',
};

const PLAN_BACKDROPS: Record<
  PlanCardId,
  {
    src: string;
    alt: string;
    mobileObjectPosition: string;
    desktopObjectPosition: string;
  }
> = {
  free: {
    src: planBackdropFree,
    alt: 'Sneaker blanco minimalista en estudio fotográfico de catálogo',
    mobileObjectPosition: 'center 42%',
    desktopObjectPosition: 'center 32%',
  },
  plus: {
    src: planBackdropPlus,
    alt: 'Hamburguesa gourmet sobre plato blanco en estudio fotográfico de catálogo',
    mobileObjectPosition: 'center 52%',
    desktopObjectPosition: 'center 34%',
  },
  plusMax: {
    src: planBackdropPlusMax,
    alt: 'Camisa de lino y algodón en pedestal blanco de estudio fotográfico',
    mobileObjectPosition: 'center 34%',
    desktopObjectPosition: 'center 24%',
  },
  pro: {
    src: planBackdropPro,
    alt: 'Reloj de acero, lentes de sol y billetera de cuero en estudio de catálogo',
    mobileObjectPosition: 'center 32%',
    desktopObjectPosition: 'center 26%',
  },
  proMax: {
    src: planBackdropProMax,
    alt: 'Colección de productos de tienda boutique en estudio fotográfico',
    mobileObjectPosition: 'center 58%',
    desktopObjectPosition: 'center 42%',
  },
};

export function PlanDetailPage({
  planId,
  onBackToPlans,
  onOpenDocumentation,
  isAuthenticated = false,
  currentPlanTier = 'free',
  onRequireAuth,
  onBillingUpdated,
}: PlanDetailPageProps) {
  const { locale, setManualLocale, t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const plans = usePlanCatalog();
  const plan = plans.find((entry) => entry.id === planId) ?? plans[0];
  const backdrop = PLAN_BACKDROPS[plan.id];
  const [backdropFailed, setBackdropFailed] = useState(false);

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

  const redirectScheduledRef = useRef(false);

  useEffect(() => {
    setBackdropFailed(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [planId]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${plan.name} (${plan.price}${t.plans.perMonth}) — BotVex API`;
    return () => {
      document.title = previousTitle;
    };
  }, [plan.name, plan.price, t.plans.perMonth]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onBackToPlans();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBackToPlans]);

  // After an in-app subscription change completes cleanly, return to /planes
  useEffect(() => {
    if (actionFeedback?.tone === 'success' && !redirectScheduledRef.current) {
      redirectScheduledRef.current = true;
      const timer = window.setTimeout(() => {
        onBackToPlans();
      }, 950);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [actionFeedback, onBackToPlans]);

  const isCurrentPlan = activePlanCardId === plan.id;
  const isLoading = loadingPlanId === plan.id;

  const activePrompt =
    pendingChange?.planId === plan.id
      ? {
          message: pendingChange.promptMessage,
          isBusy: confirmingChange,
          confirmLabel: t.plans.confirmTextAction,
          secondaryLabel: undefined as string | undefined,
          onConfirm: () => void confirmPendingPlanChange(),
          onSecondary: undefined as (() => void) | undefined,
          onCancel: dismissPendingPlanChange,
        }
      : pendingAutoRenewChoice?.planId === plan.id
        ? {
            message: t.plans.autoRenewPromptText(pendingAutoRenewChoice.planName),
            isBusy: isLoading,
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
                formatBillingDateShort(billingStatus?.currentPeriodEnd, locale),
              ),
              isBusy: cancelingSubscription,
              confirmLabel: t.plans.confirmTextAction,
              secondaryLabel: undefined as string | undefined,
              onConfirm: () => void confirmCancelSubscription(),
              onSecondary: undefined as (() => void) | undefined,
              onCancel: dismissCancelPrompt,
            }
          : null;

  const activeFeedback = feedback?.planId === plan.id ? feedback : null;
  const scheduledNotice =
    billingStatus?.scheduledCardId === plan.id
      ? t.plans.scheduledTargetBadge(
          formatBillingDateShort(billingStatus.scheduledEffectiveAt, locale),
        )
      : null;

  return (
    <div className="relative min-h-dvh w-full flex flex-col justify-between overflow-x-clip bg-white text-slate-950 antialiased selection:bg-slate-900 selection:text-white">
      {/* Mobile full-bleed studio backdrop: real product shines in top 36%, seamless white scrim below */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden bg-white lg:hidden"
      >
        {!backdropFailed && (
          <motion.div
            key={`mobile-bg-${plan.id}`}
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 1.03, y: -6 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            transition={{
              duration: shouldReduceMotion ? 0 : 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-x-0 top-0 h-[50dvh] overflow-hidden"
          >
            <img
              src={backdrop.src}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              onError={() => setBackdropFailed(true)}
              className="w-full h-full object-cover"
              style={{ objectPosition: backdrop.mobileObjectPosition }}
            />
          </motion.div>
        )}

        {/* Transparent upper window for product -> crisp white fade before title & specs */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 27%, rgba(255,255,255,0.72) 37%, rgba(255,255,255,0.96) 44%, #ffffff 54%)',
          }}
        />
      </div>

      {/* Desktop studio backdrop: left-side seamless studio product melting smoothly into white canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 hidden lg:block overflow-hidden bg-white"
      >
        {!backdropFailed && (
          <motion.div
            key={`desktop-bg-${plan.id}`}
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 1.02 }
            }
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute top-0 bottom-[22%] left-0 w-[52%] overflow-hidden"
          >
            <img
              src={backdrop.src}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              onError={() => setBackdropFailed(true)}
              className="w-full h-full object-cover"
              style={{ objectPosition: backdrop.desktopObjectPosition }}
            />

            {/* Soft right-edge & bottom studio feather into seamless white canvas */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,255,255,0) 58%, rgba(255,255,255,0.72) 86%, #ffffff 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.82) 86%, #ffffff 100%)',
              }}
            />
          </motion.div>
        )}
      </div>

      {/* Transparent Top Navigation floating cleanly over the studio photo */}
      <header className="sticky top-0 z-30 bg-gradient-to-b from-white/75 via-white/35 to-transparent lg:from-white/85 lg:via-white/55">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-10 h-14 lg:h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackToPlans}
              aria-label={t.plans.backToPlansLabel}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 -ml-2 rounded-full text-[12.5px] font-medium text-slate-800 hover:text-slate-950 hover:bg-white/80 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.plans.backToPlansLabel}</span>
            </button>

            <SearchLinkLogo size="sm" />
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div
              role="group"
              aria-label={t.menu.languageOptionsAria}
              className="flex items-center gap-0.5 sm:gap-1"
            >
              {LOCALE_SHORT_LABELS.map((item) => {
                const active = locale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setManualLocale(item.code)}
                    aria-pressed={active}
                    className={`min-w-[28px] min-h-[32px] px-1.5 text-[11px] tracking-wide transition-colors cursor-pointer ${
                      active
                        ? 'font-semibold text-slate-950 underline underline-offset-4'
                        : 'font-medium text-slate-500 hover:text-slate-950'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onBackToPlans}
              aria-label={t.plans.closePageAria}
              className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center bg-white/80 lg:bg-transparent border border-white/90 lg:border-transparent shadow-[0_6px_16px_-6px_rgba(15,23,42,0.16)] lg:shadow-none text-slate-800 lg:text-slate-600 hover:text-slate-950 hover:bg-white lg:hover:bg-slate-900/[0.06] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <X className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content floating directly on the connected white studio floor */}
      <main
        aria-label={t.plans.planDetailsAria}
        className="relative z-10 flex-1 w-full max-w-[1240px] mx-auto px-5 pt-[33dvh] pb-8 sm:pt-[35dvh] lg:px-10 lg:pt-8 lg:pb-8 flex flex-col justify-center"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end lg:items-center">
          {/* Left Studio Space + Plan Title, Price & Subtitle floating on lower studio paper */}
          <div className="lg:col-span-6 flex flex-col justify-end lg:min-h-[520px] xl:min-h-[560px] lg:pb-2">
            {/* Accessible visual description for screen readers */}
            <span className="sr-only">{backdrop.alt}</span>

            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <h1 className="text-[2rem] sm:text-[2.35rem] lg:text-[2.75rem] font-bold tracking-[-0.03em] leading-[1.08] text-slate-950">
                {plan.name}
              </h1>

              <div className="flex items-baseline gap-1.5">
                <span className="text-[2.35rem] sm:text-[2.7rem] lg:text-[3.2rem] font-bold tracking-tight tabular-nums leading-none text-slate-950">
                  {plan.price}
                </span>
                <span className="text-[13.5px] lg:text-[15px] font-medium text-slate-600">
                  {t.plans.perMonth}
                </span>
              </div>
            </div>

            <p className="mt-2 text-[14px] lg:text-[15.5px] leading-relaxed max-w-[46ch] text-slate-600">
              {plan.subtitle}
            </p>
          </div>

          {/* Right Specifications Column on seamless white canvas */}
          <div className="lg:col-span-6 flex flex-col">
            <ul className="divide-y divide-slate-900/[0.08]">
              {plan.features.map((label) => (
                <li
                  key={label}
                  className="py-2.5 lg:py-3 flex items-start gap-3 min-w-0"
                >
                  <Check
                    className="w-4.5 h-4.5 mt-[2px] shrink-0 stroke-[2.3] text-blue-600"
                    aria-hidden="true"
                  />
                  <span className="text-[14px] lg:text-[15px] leading-snug font-medium tabular-nums text-slate-800">
                    {label}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 pt-4 border-t border-slate-900/[0.08]">
              <button
                type="button"
                onClick={() => onOpenDocumentation(PLAN_DOC_MAP[plan.id])}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                <span>{t.plans.viewPlanSpecsDoc}</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Sticky Dock with Prompt & Classic BotVex Blue Button */}
      <footer className="sticky bottom-0 z-30 w-full px-5 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-10 lg:pt-6 lg:pb-6 bg-gradient-to-t from-white via-white/95 to-transparent">
        <div className="max-w-[420px] mx-auto flex flex-col items-center gap-2.5">
          {scheduledNotice && (
            <p className="text-[12px] text-center font-medium text-slate-600">
              {scheduledNotice}
            </p>
          )}

          {activePrompt && (
            <div
              role="region"
              aria-live="polite"
              className="w-full rounded-2xl px-4 py-3 space-y-2.5 bg-white/96 border border-slate-200/90 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.14)]"
            >
              <p className="text-[12.5px] leading-relaxed text-slate-700">
                {activePrompt.message}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <button
                  type="button"
                  disabled={activePrompt.isBusy}
                  onClick={activePrompt.onConfirm}
                  className="bg-transparent border-0 p-0 text-[12.5px] font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {activePrompt.isBusy
                    ? t.plans.applyingChangeLabel
                    : activePrompt.confirmLabel ?? t.plans.confirmTextAction}
                </button>

                {activePrompt.secondaryLabel && activePrompt.onSecondary && (
                  <button
                    type="button"
                    disabled={activePrompt.isBusy}
                    onClick={activePrompt.onSecondary}
                    className="bg-transparent border-0 p-0 text-[12.5px] font-semibold text-slate-700 hover:text-slate-950 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {activePrompt.secondaryLabel}
                  </button>
                )}

                <button
                  type="button"
                  disabled={activePrompt.isBusy}
                  onClick={activePrompt.onCancel}
                  className="bg-transparent border-0 p-0 text-[12.5px] font-semibold text-rose-600 hover:text-rose-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-45"
                >
                  {t.common.cancel}
                </button>
              </div>
            </div>
          )}

          {activeFeedback && (
            <p
              role="status"
              className={`text-[12.5px] text-center leading-snug font-medium ${
                activeFeedback.tone === 'success'
                  ? 'text-emerald-700'
                  : activeFeedback.tone === 'error'
                    ? 'text-rose-700'
                    : 'text-slate-600'
              }`}
            >
              {activeFeedback.message}
            </p>
          )}

          <button
            type="button"
            onClick={() => void handleSelectPlan(plan.id, plan.name)}
            disabled={isLoading}
            aria-pressed={isCurrentPlan}
            className={`w-full min-h-[46px] inline-flex items-center justify-center rounded-full px-6 py-3 text-[14.5px] font-semibold leading-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-65 disabled:cursor-wait ${
              isCurrentPlan
                ? 'bg-slate-900 text-white hover:bg-slate-800 focus-visible:ring-slate-900'
                : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white focus-visible:ring-blue-600'
            }`}
          >
            {isLoading
              ? t.plans.openingCheckoutLabel
              : isCurrentPlan
                ? t.plans.currentPlanLabel
                : t.plans.getPlanLabel}
          </button>
        </div>
      </footer>
    </div>
  );
}
