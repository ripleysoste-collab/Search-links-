import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../lib/i18n';
import { PlanCard, usePlanCatalog, type PlanCardId } from './PlanCard';

interface PlansSectionProps {
  visible: boolean;
}

export function PlansSection({ visible }: PlansSectionProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const plans = usePlanCatalog();
  const [selectedPlanId, setSelectedPlanId] = useState<PlanCardId | null>(null);

  const handleTogglePlan = (planId: PlanCardId) => {
    setSelectedPlanId((prev) => (prev === planId ? null : planId));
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
          <div className="mb-5 px-1">
            <h2 className="text-xl font-semibold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
              {t.plans.sectionTitle}
            </h2>
          </div>

          <div className="overflow-x-auto snap-x snap-proximity flex items-stretch gap-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
        </motion.section>
      )}
    </AnimatePresence>
  );
}
