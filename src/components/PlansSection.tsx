import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { PlanCard, usePlanCatalog, type PlanCardId } from './PlanCard';
import type { LegalDocId } from './LegalDocumentPage';

interface PlansSectionProps {
  visible: boolean;
  onOpenDocumentation: (docId: LegalDocId) => void;
}

export function PlansSection({ visible, onOpenDocumentation }: PlansSectionProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const plans = usePlanCatalog();
  const [selectedPlanId, setSelectedPlanId] = useState<PlanCardId | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const handleTogglePlan = (planId: PlanCardId) => {
    setSelectedPlanId((prev) => (prev === planId ? null : planId));
  };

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
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                selected={selectedPlanId === plan.id}
                onSelect={handleTogglePlan}
                className="w-[330px] xl:w-[355px] shrink-0 snap-start lg:shadow-[0_22px_54px_-12px_rgba(0,0,0,0.45)]"
              />
            ))}
          </div>

          <nav
            aria-label={t.plans.docsSectionAria}
            className="mt-6 pt-5 border-t border-white/15 px-1 flex flex-col items-start"
          >
            <button
              type="button"
              onClick={() => onOpenDocumentation('subscriptions')}
              className="text-left text-[13.5px] font-medium text-sky-400 hover:text-sky-300 hover:underline decoration-sky-400/45 underline-offset-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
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
