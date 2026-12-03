import { useEffect, useState } from 'react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  CLIENT_PLAN_LIMITS_BY_TIER,
  fetchServiceTrafficMetrics,
  type PlanTier,
  type ServiceTrafficMetrics,
} from '../lib/accountActionsClient';
import { useI18n } from '../lib/i18n';

interface ServiceTrafficViewProps {
  service: OrganizationServiceItem;
  totalAccountRequests: number;
  planTier: PlanTier;
  variant: 'desktop' | 'mobile';
}

interface TrafficMetricCardProps {
  label: string;
  value: number;
  variant: 'desktop' | 'mobile';
  glowDelay: string;
}

function TrafficMetricCard({
  label,
  value,
  variant,
  glowDelay,
}: TrafficMetricCardProps) {
  return (
    <div className="traffic-card-shell relative rounded-2xl p-[1px] overflow-hidden">
      <div
        aria-hidden="true"
        className="traffic-card-glow"
        style={{ animationDelay: glowDelay }}
      />
      <div
        className={`relative z-10 h-full w-full rounded-[15px] bg-white flex flex-col justify-between ${
          variant === 'desktop' ? 'px-4 py-4 min-h-[108px]' : 'px-4 py-4 min-h-[100px]'
        }`}
      >
        <span className="text-xs font-medium text-slate-500 leading-snug">
          {label}
        </span>
        <span
          className={`font-semibold tracking-tight text-slate-950 tabular-nums leading-none mt-4 ${
            variant === 'desktop' ? 'text-[26px]' : 'text-2xl'
          }`}
        >
          {value}
        </span>
      </div>
    </div>
  );
}

export function ServiceTrafficView({
  service,
  totalAccountRequests,
  planTier,
  variant,
}: ServiceTrafficViewProps) {
  const { t } = useI18n();
  const [activePlanTier, setActivePlanTier] = useState<PlanTier>(planTier);
  const [metrics, setMetrics] = useState<ServiceTrafficMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setActivePlanTier(planTier);
  }, [planTier]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setMetrics(null);

    const loadMetrics = (isInitial = false) => {
      void fetchServiceTrafficMetrics(service.id)
        .then((res) => {
          if (!active || !res) return;
          setActivePlanTier(res.planTier);
          setMetrics(res.metrics);
        })
        .finally(() => {
          if (active && isInitial) {
            setIsLoading(false);
          }
        });
    };

    loadMetrics(true);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadMetrics(false);
      }
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [service.id, service.requestsCount]);

  if (isLoading) {
    return <DataPanelSpinner />;
  }

  const baseRequests =
    typeof service.requestsCount === 'number' && Number.isFinite(service.requestsCount)
      ? Math.max(0, Math.trunc(service.requestsCount))
      : 0;
  const totalRequests = metrics
    ? Math.max(baseRequests, metrics.totalRequests)
    : baseRequests;
  const hourlyRequests = metrics ? metrics.hourlyRequests : 0;
  const dailyRequests = metrics ? metrics.dailyRequests : 0;

  const planLimits = CLIENT_PLAN_LIMITS_BY_TIER[activePlanTier];
  const fallbackAccountUsed = Number.isFinite(totalAccountRequests)
    ? Math.max(0, Math.trunc(totalAccountRequests))
    : 0;
  const usedMonthlyRequests =
    metrics && metrics.hasCountersTable && metrics.hasMonthCounter
      ? metrics.accountMonthlyRequests
      : fallbackAccountUsed;
  const remainingPlanRequests = Math.max(
    0,
    planLimits.maxApiRequestsMonthly - usedMonthlyRequests,
  );
  const planRemainingLabel =
    activePlanTier === 'plus_max'
      ? t.org.trafficLimitPlusMaxPlanRemainingLabel
      : activePlanTier === 'plus'
        ? t.org.trafficLimitPlusPlanRemainingLabel
        : t.org.trafficLimitFreePlanRemainingLabel;

  const containerPadding = variant === 'desktop' ? 'px-8 py-7' : 'px-5 py-6';

  return (
    <div className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding}`}>
      <div
        className={
          variant === 'desktop'
            ? 'grid grid-cols-4 gap-3.5'
            : 'grid grid-cols-2 gap-3.5'
        }
      >
        <TrafficMetricCard
          label={t.org.trafficTotalLabel}
          value={totalRequests}
          variant={variant}
          glowDelay="0s"
        />
        <TrafficMetricCard
          label={t.org.trafficHourlyLabel}
          value={hourlyRequests}
          variant={variant}
          glowDelay="-1.6s"
        />
        <TrafficMetricCard
          label={t.org.trafficDailyLabel}
          value={dailyRequests}
          variant={variant}
          glowDelay="-3.2s"
        />
        <TrafficMetricCard
          label={planRemainingLabel}
          value={remainingPlanRequests}
          variant={variant}
          glowDelay="-4.8s"
        />
      </div>
    </div>
  );
}
