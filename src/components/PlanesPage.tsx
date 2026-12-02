import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, type SupportedLocale } from '../lib/i18n';
import { PlanCard, usePlanCatalog, type PlanCardId } from './PlanCard';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';

interface PlanesPageProps {
  onClose: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
}

const LOCALE_SHORT_LABELS: Array<{ code: SupportedLocale; label: string }> = [
  { code: 'es', label: 'ES' },
  { code: 'en', label: 'EN' },
  { code: 'pt', label: 'PT' },
];

export function PlanesPage({ onClose, onOpenDocumentation }: PlanesPageProps) {
  const { locale, setManualLocale, t } = useI18n();
  const plans = usePlanCatalog();
  const [selectedPlanId, setSelectedPlanId] = useState<PlanCardId | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${t.plans.pageTitleDesktop} — Search Link`;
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

  const handleTogglePlan = (planId: PlanCardId) => {
    setSelectedPlanId((prev) => (prev === planId ? null : planId));
  };

  return (
    <div className="relative min-h-dvh w-full bg-[#f4fbf7] lg:bg-white text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
      {/* Mobile-only unified canvas matching the main home backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden lg:hidden"
        style={{
          background:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />

      {/* Desktop Top Header: Clean White Bar (lg+) */}
      <header className="hidden lg:block sticky top-0 z-30 bg-white/92 backdrop-blur-md border-b border-neutral-200/55">
        <div className="max-w-[1100px] mx-auto px-10 h-15 flex items-center justify-between gap-6">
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

      {/* Mobile Top Header: Frosted Mint Canvas Bar (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#f6fcf9]/82 backdrop-blur-md border-b border-slate-900/[0.06]">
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

      {/* Main Content: Vertical top-to-bottom stack (never carousel) */}
      <main className="relative z-10 max-w-[780px] mx-auto px-5 pt-7 pb-16 lg:px-10 lg:pt-12 lg:pb-24">
        <header className="pb-6 border-b border-slate-900/[0.07] lg:border-neutral-200/75">
          <h1 className="lg:hidden text-[1.5rem] sm:text-[1.7rem] font-semibold tracking-[-0.025em] leading-[1.18] text-slate-950">
            {t.plans.pageTitleMobile}
          </h1>
          <h1 className="hidden lg:block text-[1.95rem] font-semibold tracking-[-0.025em] leading-[1.18] text-slate-950">
            {t.plans.pageTitleDesktop}
          </h1>
          <p className="mt-2.5 text-[13.5px] lg:text-[14.5px] leading-[1.65] text-slate-600 max-w-[54ch]">
            {t.plans.pageSubtitle}
          </p>
        </header>

        <section
          aria-label={t.plans.sectionAria}
          className="mt-7 flex flex-col gap-5"
        >
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              selected={selectedPlanId === plan.id}
              onSelect={handleTogglePlan}
              className="w-full"
            />
          ))}
        </section>

        <nav
          aria-label={t.plans.docsSectionAria}
          className="mt-9 pt-6 border-t border-slate-900/[0.08] lg:border-neutral-200/80 flex flex-col items-start"
        >
          <button
            type="button"
            onClick={() => onOpenDocumentation('subscriptions')}
            className="text-left text-[13.5px] font-medium text-blue-600 hover:text-blue-700 hover:underline decoration-blue-600/35 underline-offset-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            {t.plans.subscriptionsDocLabel}
          </button>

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
