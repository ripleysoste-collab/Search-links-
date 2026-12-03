import { useEffect, useState } from 'react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  fetchServiceTrafficMetrics,
  type ServiceTrafficMetrics,
} from '../lib/accountActionsClient';
import type { TrafficFilterPeriod } from '../lib/appRoutes';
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

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setMetrics(null);

    const loadMetrics = (isInitial = false) => {
      void fetchServiceTrafficMetrics(service.id)
        .then((res) => {
          if (!active || !res) return;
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
  }, [service.id, service.requestsCount, period]);

  if (isLoading) {
    return <DataPanelSpinner />;
  }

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
          <span
            className={`font-semibold tracking-tight text-slate-950 tabular-nums leading-none ${
              variant === 'desktop' ? 'text-6xl sm:text-[72px] mt-8' : 'text-[44px] mt-6'
            }`}
          >
            {value}
          </span>
        </div>
      </div>
    </div>
  );
}
