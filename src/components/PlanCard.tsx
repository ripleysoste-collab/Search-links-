import { Check } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export type PlanCardId = 'free' | 'plus' | 'plusMax' | 'pro' | 'proMax';

export interface PlanCardVisualConfig {
  id: PlanCardId;
  cardAria: string;
  name: string;
  subtitle: string;
  price: string;
  features: string[];
  surfaceClass: string;
  glowStyle: string;
  headerBorderClass: string;
  titleClass: string;
  subtitleClass: string;
  priceClass: string;
  periodClass: string;
  checkClass: string;
  featureTextClass: string;
}

export function usePlanCatalog(): PlanCardVisualConfig[] {
  const { t } = useI18n();

  return [
    {
      id: 'free',
      cardAria: t.plans.free.cardAria,
      name: t.plans.free.name,
      subtitle: t.plans.free.subtitle,
      price: t.plans.free.price,
      features: t.plans.free.features,
      // Base light slate-mist surface (strictly light, non-black; gets progressively brighter up to Pro+)
      surfaceClass:
        'bg-gradient-to-br from-[#eaf0f6] via-[#e3ebf3] to-[#dce5ef] border border-slate-300/80 lg:border-slate-200/85 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.09),0_3px_12px_-3px_rgba(71,85,105,0.08)]',
      glowStyle:
        'radial-gradient(circle at 90% 10%, rgba(100,116,139,0.10) 0%, transparent 54%), radial-gradient(circle at 10% 90%, rgba(59,130,246,0.06) 0%, transparent 54%)',
      headerBorderClass: 'border-slate-300/65',
      titleClass: 'text-slate-950',
      subtitleClass: 'text-slate-600',
      priceClass: 'text-slate-950',
      periodClass: 'text-slate-500',
      checkClass: 'text-slate-600',
      featureTextClass: 'text-slate-700',
    },
    {
      id: 'plus',
      cardAria: t.plans.plus.cardAria,
      name: t.plans.plus.name,
      subtitle: t.plans.plus.subtitle,
      price: t.plans.plus.price,
      features: t.plans.plus.features,
      // Light soft blue-mist surface stepped brighter than Free
      surfaceClass:
        'bg-gradient-to-br from-[#eef4fc] via-[#e7effb] to-[#e0eaf8] border border-blue-200/80 lg:border-blue-100/90 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.08),0_3px_12px_-3px_rgba(37,99,235,0.09)]',
      glowStyle:
        'radial-gradient(circle at 90% 10%, rgba(59,130,246,0.10) 0%, transparent 54%), radial-gradient(circle at 10% 90%, rgba(14,165,233,0.08) 0%, transparent 54%)',
      headerBorderClass: 'border-blue-200/70',
      titleClass: 'text-slate-950',
      subtitleClass: 'text-slate-600',
      priceClass: 'text-slate-950',
      periodClass: 'text-slate-500',
      checkClass: 'text-blue-600',
      featureTextClass: 'text-slate-700',
    },
    {
      id: 'plusMax',
      cardAria: t.plans.plusMax.cardAria,
      name: t.plans.plusMax.name,
      subtitle: t.plans.plusMax.subtitle,
      price: t.plans.plusMax.price,
      features: t.plans.plusMax.features,
      // Airy ice-sky light surface stepped brighter than Plus
      surfaceClass:
        'bg-gradient-to-br from-[#f2f8fe] via-[#ebf4fd] to-[#e4f0fb] border border-sky-200/80 lg:border-sky-100/90 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.08),0_3px_12px_-3px_rgba(14,165,233,0.10)]',
      glowStyle:
        'radial-gradient(circle at 90% 10%, rgba(37,99,235,0.10) 0%, transparent 54%), radial-gradient(circle at 10% 90%, rgba(14,165,233,0.10) 0%, transparent 54%)',
      headerBorderClass: 'border-sky-200/70',
      titleClass: 'text-slate-950',
      subtitleClass: 'text-slate-600',
      priceClass: 'text-slate-950',
      periodClass: 'text-slate-500',
      checkClass: 'text-blue-600',
      featureTextClass: 'text-slate-700',
    },
    {
      id: 'pro',
      cardAria: t.plans.pro.cardAria,
      name: t.plans.pro.name,
      subtitle: t.plans.pro.subtitle,
      price: t.plans.pro.price,
      features: t.plans.pro.features,
      // Fresh bright mint-cream light surface stepped brighter than Plus+
      surfaceClass:
        'bg-gradient-to-br from-[#f6fbf9] via-[#eff8f3] to-[#e9f5ef] border border-emerald-200/75 lg:border-emerald-100/90 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.08),0_3px_12px_-3px_rgba(16,185,129,0.10)]',
      glowStyle:
        'radial-gradient(circle at 90% 8%, rgba(16,185,129,0.10) 0%, transparent 54%), radial-gradient(circle at 12% 92%, rgba(59,130,246,0.08) 0%, transparent 54%)',
      headerBorderClass: 'border-emerald-200/65',
      titleClass: 'text-slate-950',
      subtitleClass: 'text-slate-600',
      priceClass: 'text-slate-950',
      periodClass: 'text-slate-500',
      checkClass: 'text-emerald-600',
      featureTextClass: 'text-slate-700',
    },
    {
      id: 'proMax',
      cardAria: t.plans.proMax.cardAria,
      name: t.plans.proMax.name,
      subtitle: t.plans.proMax.subtitle,
      price: t.plans.proMax.price,
      features: t.plans.proMax.features,
      // Brightest, cleanest pearlescent white light surface for Pro+
      surfaceClass:
        'bg-gradient-to-br from-[#ffffff] via-[#fcfefd] to-[#f6fcf9] border border-emerald-200/80 lg:border-white/95 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.08),0_3px_12px_-3px_rgba(16,185,129,0.09)]',
      glowStyle:
        'radial-gradient(circle at 92% 6%, rgba(16,185,129,0.09) 0%, transparent 52%), radial-gradient(circle at 10% 94%, rgba(37,99,235,0.06) 0%, transparent 52%)',
      headerBorderClass: 'border-emerald-100/90',
      titleClass: 'text-slate-950',
      subtitleClass: 'text-slate-500',
      priceClass: 'text-slate-950',
      periodClass: 'text-slate-400',
      checkClass: 'text-emerald-600',
      featureTextClass: 'text-slate-700',
    },
  ];
}

interface PlanCardInlinePrompt {
  message: string;
  isBusy?: boolean;
  confirmLabel?: string;
  secondaryLabel?: string;
  onConfirm: () => void;
  onSecondary?: () => void;
  onCancel: () => void;
}

interface PlanCardProps {
  plan: PlanCardVisualConfig;
  selected?: boolean;
  isCurrentPlan?: boolean;
  isLoading?: boolean;
  scheduledNotice?: string | null;
  inlinePrompt?: PlanCardInlinePrompt | null;
  feedbackMessage?: string | null;
  feedbackTone?: 'info' | 'success' | 'error';
  onSelect?: (planId: PlanCardId, planName: string) => void;
  className?: string;
}

export function PlanCard({
  plan,
  selected = false,
  isCurrentPlan = false,
  isLoading = false,
  scheduledNotice = null,
  inlinePrompt = null,
  feedbackMessage = null,
  feedbackTone = 'info',
  onSelect,
  className = '',
}: PlanCardProps) {
  const { t } = useI18n();
  const displayNotice =
    feedbackMessage ??
    (selected ? t.plans.getPlanPendingNotice(plan.name) : null);

  return (
    <article
      aria-label={plan.cardAria}
      className={`relative overflow-hidden rounded-[22px] lg:rounded-3xl p-5 lg:p-6 flex flex-col justify-between transition-shadow duration-200 hover:shadow-[0_20px_42px_-14px_rgba(15,23,42,0.14),0_4px_14px_-4px_rgba(15,23,42,0.06)] ${plan.surfaceClass} ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: plan.glowStyle }}
      />

      <div className="relative z-10">
        <header className={`pb-3 lg:pb-4 border-b ${plan.headerBorderClass}`}>
          <h3
            className={`text-[15.5px] lg:text-[18px] font-semibold tracking-tight ${plan.titleClass}`}
          >
            {plan.name}
          </h3>
          <p
            className={`mt-0.5 lg:mt-1 text-[12px] lg:text-[13px] font-medium leading-snug ${plan.subtitleClass}`}
          >
            {plan.subtitle}
          </p>
          <div className="mt-2 lg:mt-3 flex items-baseline gap-1">
            <span
              className={`text-[24px] lg:text-[32px] font-bold tracking-tight tabular-nums leading-none ${plan.priceClass}`}
            >
              {plan.price}
            </span>
            <span
              className={`text-[12px] lg:text-[13px] font-medium ${plan.periodClass}`}
            >
              {t.plans.perMonth}
            </span>
          </div>
        </header>

        <ul className="mt-3 lg:mt-4 flex flex-col gap-1.5 lg:gap-2.5">
          {plan.features.map((label) => (
            <li key={label} className="flex items-start gap-2 lg:gap-2.5 min-w-0">
              <Check
                className={`w-3.5 h-3.5 lg:w-4 lg:h-4 mt-[2px] shrink-0 stroke-[2.3] ${plan.checkClass}`}
                aria-hidden="true"
              />
              <span
                className={`text-[12.5px] lg:text-[13.5px] leading-[1.35] lg:leading-snug font-medium tabular-nums ${plan.featureTextClass}`}
              >
                {label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-10 mt-3.5 lg:mt-5 pt-3 lg:pt-4 border-t border-slate-900/[0.06]">
        {scheduledNotice && (
          <p className="mb-2 text-[11.5px] font-medium text-slate-600 leading-snug">
            {scheduledNotice}
          </p>
        )}

        <button
          type="button"
          onClick={() => onSelect?.(plan.id, plan.name)}
          disabled={isLoading}
          aria-pressed={selected || isCurrentPlan}
          className={`w-full sm:w-auto min-h-[44px] lg:min-h-[40px] inline-flex items-center justify-center rounded-full text-[13px] lg:text-[12.5px] font-semibold leading-none px-5 py-2.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-65 disabled:cursor-wait ${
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

        {inlinePrompt && (
          <div className="mt-3 pt-3 border-t border-slate-900/[0.07] space-y-2">
            <p className="text-[12px] leading-relaxed text-slate-700">
              {inlinePrompt.message}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                disabled={inlinePrompt.isBusy}
                onClick={inlinePrompt.onConfirm}
                className="bg-transparent border-0 p-0 text-[12px] font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {inlinePrompt.isBusy
                  ? t.plans.applyingChangeLabel
                  : inlinePrompt.confirmLabel ?? t.plans.confirmTextAction}
              </button>
              {inlinePrompt.secondaryLabel && inlinePrompt.onSecondary && (
                <button
                  type="button"
                  disabled={inlinePrompt.isBusy}
                  onClick={inlinePrompt.onSecondary}
                  className="bg-transparent border-0 p-0 text-[12px] font-semibold text-slate-700 hover:text-slate-950 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {inlinePrompt.secondaryLabel}
                </button>
              )}
              <button
                type="button"
                disabled={inlinePrompt.isBusy}
                onClick={inlinePrompt.onCancel}
                className="bg-transparent border-0 p-0 text-[12px] font-semibold text-rose-600 hover:text-rose-700 hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-45"
              >
                {t.common.cancel}
              </button>
            </div>
          </div>
        )}

        {displayNotice && (
          <p
            role="status"
            className={`mt-2.5 text-[12px] leading-relaxed ${
              feedbackTone === 'success'
                ? 'text-emerald-700 font-medium'
                : feedbackTone === 'error'
                  ? 'text-rose-700'
                  : 'text-slate-600'
            }`}
          >
            {displayNotice}
          </p>
        )}
      </div>
    </article>
  );
}
