import { useEffect, useRef, useState } from 'react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  CLIENT_PLAN_LIMITS_BY_TIER,
  fetchServiceTrafficMetrics,
  type PlanTier,
  type ServiceTrafficMetrics,
} from '../lib/accountActionsClient';
import { supabase } from '../lib/supabaseClient';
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
  isUpdating?: boolean;
  variant: 'desktop' | 'mobile';
  glowDelay: string;
}

function TrafficMetricCard({
  label,
  value,
  isUpdating = false,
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
        <div
          className={`mt-4 flex items-center ${
            variant === 'desktop' ? 'min-h-[26px]' : 'min-h-[24px]'
          }`}
        >
          {isUpdating ? (
            <DataPanelSpinner inline size="sm" />
          ) : (
            <span
              className={`font-semibold tracking-tight text-slate-950 tabular-nums leading-none ${
                variant === 'desktop' ? 'text-[26px]' : 'text-2xl'
              }`}
            >
              {value}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

type CardKey = 'total' | 'hourly' | 'daily' | 'remaining';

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
  const [updatingCards, setUpdatingCards] = useState<Partial<Record<CardKey, boolean>>>({});
  const lastValuesRef = useRef<{
    total: number;
    hourly: number;
    daily: number;
    remaining: number;
  } | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const fallbackAccountRef = useRef(totalAccountRequests);
  fallbackAccountRef.current = totalAccountRequests;
  const baseRequestsRef = useRef(service.requestsCount);
  baseRequestsRef.current = service.requestsCount;

  useEffect(() => {
    setActivePlanTier(planTier);
  }, [planTier]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setMetrics(null);
    setUpdatingCards({});
    lastValuesRef.current = null;

    const computeSnapshotValues = (
      nextTier: PlanTier,
      nextMetrics: ServiceTrafficMetrics,
    ) => {
      const baseReq =
        typeof baseRequestsRef.current === 'number' &&
        Number.isFinite(baseRequestsRef.current)
          ? Math.max(0, Math.trunc(baseRequestsRef.current))
          : 0;
      const total = Math.max(baseReq, nextMetrics.totalRequests);
      const hourly = nextMetrics.hourlyRequests;
      const daily = nextMetrics.dailyRequests;
      const planLimits = CLIENT_PLAN_LIMITS_BY_TIER[nextTier];
      const fallbackUsed = Number.isFinite(fallbackAccountRef.current)
        ? Math.max(0, Math.trunc(fallbackAccountRef.current))
        : 0;
      const usedMonthly =
        nextMetrics.hasCountersTable && nextMetrics.hasMonthCounter
          ? nextMetrics.accountMonthlyRequests
          : fallbackUsed;
      const remaining = Math.max(0, planLimits.maxApiRequestsMonthly - usedMonthly);
      return { total, hourly, daily, remaining };
    };

    const loadMetrics = (mode: 'initial' | 'silent' | 'live_order') => {
      if (mode === 'live_order') {
        if (clearTimerRef.current !== null) {
          window.clearTimeout(clearTimerRef.current);
          clearTimerRef.current = null;
        }
        setUpdatingCards({
          total: true,
          hourly: true,
          daily: true,
          remaining: true,
        });
      }

      void fetchServiceTrafficMetrics(service.id)
        .then((res) => {
          if (!active) return;
          if (!res) {
            if (mode === 'live_order') {
              setUpdatingCards({});
            }
            return;
          }

          const nextVals = computeSnapshotValues(res.planTier, res.metrics);
          const prevVals = lastValuesRef.current;

          if (mode === 'initial' || !prevVals) {
            lastValuesRef.current = nextVals;
            setActivePlanTier(res.planTier);
            setMetrics(res.metrics);
            setUpdatingCards({});
            return;
          }

          const changed: Partial<Record<CardKey, boolean>> = {};
          if (nextVals.total !== prevVals.total) changed.total = true;
          if (nextVals.hourly !== prevVals.hourly) changed.hourly = true;
          if (nextVals.daily !== prevVals.daily) changed.daily = true;
          if (nextVals.remaining !== prevVals.remaining) changed.remaining = true;

          const hasAnyChange =
            changed.total || changed.hourly || changed.daily || changed.remaining;

          if (mode === 'live_order' || hasAnyChange) {
            if (clearTimerRef.current !== null) {
              window.clearTimeout(clearTimerRef.current);
            }
            const nextSpinners =
              mode === 'live_order' && !hasAnyChange
                ? { total: true, hourly: true, daily: true, remaining: true }
                : changed;
            setUpdatingCards(nextSpinners);
            lastValuesRef.current = nextVals;
            setActivePlanTier(res.planTier);
            setMetrics(res.metrics);
            clearTimerRef.current = window.setTimeout(() => {
              if (active) {
                setUpdatingCards({});
              }
            }, 320);
          } else {
            setActivePlanTier(res.planTier);
            setMetrics(res.metrics);
          }
        })
        .finally(() => {
          if (active && mode === 'initial') {
            setIsLoading(false);
          }
        });
    };

    loadMetrics('initial');

    const handleTrafficEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ serviceId?: string }>).detail;
      if (!detail?.serviceId || detail.serviceId === service.id) {
        loadMetrics('live_order');
      }
    };
    window.addEventListener('searchlink:traffic-updated', handleTrafficEvent);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadMetrics('silent');
      }
    }, 4000);

    const realtimeChannel = supabase
      ? supabase
          .channel(`traffic-live-${service.id}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'servicio_trafico_contadores',
              filter: `servicio_id=eq.${service.id}`,
            },
            () => {
              loadMetrics('live_order');
            },
          )
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'servicio_api_keys',
              filter: `servicio_id=eq.${service.id}`,
            },
            () => {
              loadMetrics('live_order');
            },
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
        clearTimerRef.current = null;
      }
      window.clearInterval(intervalId);
      window.removeEventListener('searchlink:traffic-updated', handleTrafficEvent);
      if (realtimeChannel && supabase) {
        void supabase.removeChannel(realtimeChannel);
      }
    };
  }, [service.id]);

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
    activePlanTier === 'pro_max'
      ? t.org.trafficLimitProMaxPlanRemainingLabel
      : activePlanTier === 'pro'
        ? t.org.trafficLimitProPlanRemainingLabel
        : activePlanTier === 'plus_max'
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
          isUpdating={isLoading || Boolean(updatingCards.total)}
          variant={variant}
          glowDelay="0s"
        />
        <TrafficMetricCard
          label={t.org.trafficHourlyLabel}
          value={hourlyRequests}
          isUpdating={isLoading || Boolean(updatingCards.hourly)}
          variant={variant}
          glowDelay="-1.6s"
        />
        <TrafficMetricCard
          label={t.org.trafficDailyLabel}
          value={dailyRequests}
          isUpdating={isLoading || Boolean(updatingCards.daily)}
          variant={variant}
          glowDelay="-3.2s"
        />
        <TrafficMetricCard
          label={planRemainingLabel}
          value={remainingPlanRequests}
          isUpdating={isLoading || Boolean(updatingCards.remaining)}
          variant={variant}
          glowDelay="-4.8s"
        />
      </div>
    </div>
  );
}
