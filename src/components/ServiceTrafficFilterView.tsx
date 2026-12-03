import { useEffect, useRef, useState } from 'react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  fetchServiceTrafficMetrics,
  type ServiceTrafficMetrics,
} from '../lib/accountActionsClient';
import type { TrafficFilterPeriod } from '../lib/appRoutes';
import { supabase } from '../lib/supabaseClient';
import { useI18n } from '../lib/i18n';

interface ServiceTrafficFilterViewProps {
  service: OrganizationServiceItem;
  period: TrafficFilterPeriod;
  variant: 'desktop' | 'mobile';
}

export function ServiceTrafficFilterView({
  service,
  period,
  variant,
}: ServiceTrafficFilterViewProps) {
  const { t } = useI18n();
  const [metrics, setMetrics] = useState<ServiceTrafficMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingValue, setIsUpdatingValue] = useState(false);
  const lastPeriodValueRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const baseRequestsRef = useRef(service.requestsCount);
  baseRequestsRef.current = service.requestsCount;

  const extractPeriodValue = (
    nextMetrics: ServiceTrafficMetrics,
    activePeriod: TrafficFilterPeriod,
  ): number => {
    const baseReq =
      typeof baseRequestsRef.current === 'number' &&
      Number.isFinite(baseRequestsRef.current)
        ? Math.max(0, Math.trunc(baseRequestsRef.current))
        : 0;
    if (activePeriod === 'minute') return nextMetrics.minuteRequests;
    if (activePeriod === 'hour') return nextMetrics.hourlyRequests;
    if (activePeriod === 'day') return nextMetrics.dailyRequests;
    return Math.max(baseReq, nextMetrics.totalRequests);
  };

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setIsUpdatingValue(false);
    setMetrics(null);
    lastPeriodValueRef.current = null;

    const loadMetrics = (mode: 'initial' | 'silent' | 'live_order') => {
      if (mode === 'live_order') {
        if (clearTimerRef.current !== null) {
          window.clearTimeout(clearTimerRef.current);
          clearTimerRef.current = null;
        }
        setIsUpdatingValue(true);
      }

      void fetchServiceTrafficMetrics(service.id)
        .then((res) => {
          if (!active) return;
          if (!res) {
            if (mode === 'live_order') {
              setIsUpdatingValue(false);
            }
            return;
          }

          const nextValue = extractPeriodValue(res.metrics, period);
          const prevValue = lastPeriodValueRef.current;

          if (mode === 'initial' || prevValue === null) {
            lastPeriodValueRef.current = nextValue;
            setMetrics(res.metrics);
            setIsUpdatingValue(false);
            return;
          }

          if (mode === 'live_order' || nextValue !== prevValue) {
            if (clearTimerRef.current !== null) {
              window.clearTimeout(clearTimerRef.current);
            }
            setIsUpdatingValue(true);
            lastPeriodValueRef.current = nextValue;
            setMetrics(res.metrics);
            clearTimerRef.current = window.setTimeout(() => {
              if (active) {
                setIsUpdatingValue(false);
              }
            }, 320);
          } else {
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
          .channel(`traffic-filter-live-${service.id}-${period}`)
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
  }, [service.id, period]);

  const baseRequests =
    typeof service.requestsCount === 'number' && Number.isFinite(service.requestsCount)
      ? Math.max(0, Math.trunc(service.requestsCount))
      : 0;

  const label =
    period === 'minute'
      ? t.org.trafficFilterCardMinuteTitle
      : period === 'hour'
        ? t.org.trafficFilterCardHourTitle
        : period === 'day'
          ? t.org.trafficFilterCardDayTitle
          : t.org.trafficFilterCardTotalTitle;

  const value =
    period === 'minute'
      ? metrics
        ? metrics.minuteRequests
        : 0
      : period === 'hour'
        ? metrics
          ? metrics.hourlyRequests
          : 0
        : period === 'day'
          ? metrics
            ? metrics.dailyRequests
            : 0
          : metrics
            ? Math.max(baseRequests, metrics.totalRequests)
            : baseRequests;

  return (
    <div
      className={`flex-1 min-h-0 bg-white overflow-y-auto ${
        variant === 'desktop' ? 'px-8 py-7 flex flex-col' : 'px-5 py-6'
      }`}
    >
      <div
        className={`traffic-card-shell relative w-full p-[1px] overflow-hidden ${
          variant === 'desktop'
            ? 'flex-1 min-h-[300px] max-h-[420px] rounded-[26px]'
            : 'min-h-[144px] rounded-[24px]'
        }`}
      >
        <div
          aria-hidden="true"
          className="traffic-card-glow"
          style={{ animationDelay: '-0.8s' }}
        />
        <div
          className={`relative z-10 h-full w-full bg-white flex flex-col justify-between ${
            variant === 'desktop'
              ? 'rounded-[25px] px-8 py-8'
              : 'rounded-[23px] px-6 py-5'
          }`}
        >
          <span
            className={`font-medium text-slate-500 leading-snug ${
              variant === 'desktop' ? 'text-sm' : 'text-[13px]'
            }`}
          >
            {label}
          </span>
          <div
            className={`flex items-center ${
              variant === 'desktop'
                ? 'mt-8 min-h-[72px]'
                : 'mt-6 min-h-[44px]'
            }`}
          >
            {isLoading || isUpdatingValue ? (
              <DataPanelSpinner inline size={variant === 'desktop' ? 'lg' : 'md'} />
            ) : (
              <span
                className={`font-semibold tracking-tight text-slate-950 tabular-nums leading-none ${
                  variant === 'desktop' ? 'text-6xl sm:text-[72px]' : 'text-[44px]'
                }`}
              >
                {value}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
