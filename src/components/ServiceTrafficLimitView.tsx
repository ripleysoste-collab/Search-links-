import { useEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  CLIENT_PLAN_LIMITS_BY_TIER,
  fetchServiceTrafficLimits,
  fetchServiceTrafficMetrics,
  saveServiceTrafficLimits,
  type PlanTier,
  type ServiceTrafficMetrics,
} from '../lib/accountActionsClient';
import { supabase } from '../lib/supabaseClient';
import { useI18n } from '../lib/i18n';

interface ServiceTrafficLimitViewProps {
  service: OrganizationServiceItem;
  totalAccountRequests: number;
  planTier: PlanTier;
  variant: 'desktop' | 'mobile';
  onOpenTrafficDocumentation?: () => void;
}

interface LimitInputBoxProps {
  id: string;
  label: string;
  value: string;
  maxLimit: number;
  isLoading?: boolean;
  onChange: (nextValue: string) => void;
  variant: 'desktop' | 'mobile';
  glowDelay: string;
}

function LimitInputBox({
  id,
  label,
  value,
  maxLimit,
  isLoading = false,
  onChange,
  variant,
  glowDelay,
}: LimitInputBoxProps) {
  return (
    <div className="traffic-card-shell relative rounded-2xl p-[1px] overflow-hidden">
      <div
        aria-hidden="true"
        className="traffic-card-glow"
        style={{ animationDelay: glowDelay }}
      />
      <div
        className={`relative z-10 h-full w-full rounded-[15px] bg-white flex flex-col justify-between ${
          variant === 'desktop'
            ? 'px-3.5 py-3.5 min-h-[100px]'
            : 'px-4 py-3.5 min-h-[96px]'
        }`}
      >
        <label
          htmlFor={id}
          className="text-xs font-medium text-slate-500 leading-snug cursor-pointer"
        >
          {label}
        </label>
        <div className="mt-3 flex items-center min-h-[24px]">
          {isLoading ? (
            <DataPanelSpinner inline size="sm" />
          ) : (
            <input
              id={id}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={value}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/[^\d]/g, '');
                if (!digitsOnly) {
                  onChange('');
                  return;
                }
                const numeric = Math.min(maxLimit, Number(digitsOnly));
                onChange(String(numeric));
              }}
              onBlur={() => {
                if (value === '') {
                  onChange(String(maxLimit));
                  return;
                }
                const numeric = Math.max(1, Math.min(maxLimit, Number(value) || maxLimit));
                onChange(String(numeric));
              }}
              placeholder={String(maxLimit)}
              autoComplete="off"
              className="w-full bg-transparent text-2xl font-semibold tracking-tight text-slate-950 tabular-nums leading-none focus:outline-none"
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface PlanAllowanceBoxProps {
  label: string;
  remainingValue: number;
  isUpdating?: boolean;
  variant: 'desktop' | 'mobile';
  glowDelay: string;
}

function PlanAllowanceBox({
  label,
  remainingValue,
  isUpdating = false,
  variant,
  glowDelay,
}: PlanAllowanceBoxProps) {
  return (
    <div className="traffic-card-shell relative rounded-2xl p-[1px] overflow-hidden">
      <div
        aria-hidden="true"
        className="traffic-card-glow"
        style={{ animationDelay: glowDelay }}
      />
      <div
        className={`relative z-10 h-full w-full rounded-[15px] bg-white flex flex-col justify-between ${
          variant === 'desktop'
            ? 'px-3.5 py-3.5 min-h-[100px]'
            : 'px-4 py-3.5 min-h-[96px]'
        }`}
      >
        <span className="text-xs font-medium text-slate-500 leading-snug">
          {label}
        </span>
        <div className="mt-3 flex items-center min-h-[24px]">
          {isUpdating ? (
            <DataPanelSpinner inline size="sm" />
          ) : (
            <span className="text-2xl font-semibold tracking-tight text-slate-950 tabular-nums leading-none">
              {remainingValue}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ServiceTrafficLimitView({
  service,
  totalAccountRequests,
  planTier,
  variant,
  onOpenTrafficDocumentation,
}: ServiceTrafficLimitViewProps) {
  const { t } = useI18n();
  const [activePlanTier, setActivePlanTier] = useState<PlanTier>(planTier);
  const activeLimits = CLIENT_PLAN_LIMITS_BY_TIER[activePlanTier];

  const [perMinuteLimit, setPerMinuteLimit] = useState(
    String(activeLimits.maxRequestsPerMinute),
  );
  const [perHourLimit, setPerHourLimit] = useState(
    String(activeLimits.maxRequestsPerHour),
  );
  const [dailyLimit, setDailyLimit] = useState(
    String(activeLimits.maxRequestsPerDay),
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<ServiceTrafficMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingRemaining, setIsUpdatingRemaining] = useState(false);
  const lastRemainingRef = useRef<number | null>(null);
  const remainingClearTimerRef = useRef<number | null>(null);
  const fallbackAccountRef = useRef(totalAccountRequests);
  fallbackAccountRef.current = totalAccountRequests;

  useEffect(() => {
    setActivePlanTier(planTier);
  }, [planTier]);

  useEffect(() => {
    let active = true;
    const defaults = CLIENT_PLAN_LIMITS_BY_TIER[planTier];
    setIsLoading(true);
    setIsUpdatingRemaining(false);
    lastRemainingRef.current = null;
    setPerMinuteLimit(String(defaults.maxRequestsPerMinute));
    setPerHourLimit(String(defaults.maxRequestsPerHour));
    setDailyLimit(String(defaults.maxRequestsPerDay));
    setSavedNotice(false);
    setSaveError(null);
    setMetrics(null);

    const computeRemaining = (
      nextTier: PlanTier,
      nextMetrics: ServiceTrafficMetrics,
    ) => {
      const limits = CLIENT_PLAN_LIMITS_BY_TIER[nextTier];
      const fallbackUsed = Number.isFinite(fallbackAccountRef.current)
        ? Math.max(0, Math.trunc(fallbackAccountRef.current))
        : 0;
      const usedMonthly = nextMetrics.hasCountersTable
        ? nextMetrics.accountMonthlyRequests
        : fallbackUsed;
      return Math.max(0, limits.maxApiRequestsMonthly - usedMonthly);
    };

    void Promise.all([
      fetchServiceTrafficLimits(service.id),
      fetchServiceTrafficMetrics(service.id),
    ])
      .then(([limitsRes, metricsRes]) => {
        if (!active) return;
        let resolvedTier = planTier;
        if (limitsRes) {
          resolvedTier = limitsRes.planTier;
          setActivePlanTier(limitsRes.planTier);
          setPerMinuteLimit(String(limitsRes.rule.perMinuteLimit));
          setPerHourLimit(String(limitsRes.rule.perHourLimit));
          setDailyLimit(String(limitsRes.rule.dailyLimit));
        }
        if (metricsRes) {
          resolvedTier = metricsRes.planTier;
          setActivePlanTier(metricsRes.planTier);
          setMetrics(metricsRes.metrics);
          lastRemainingRef.current = computeRemaining(
            resolvedTier,
            metricsRes.metrics,
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    const refreshRemaining = (mode: 'silent' | 'live_order') => {
      if (mode === 'live_order') {
        if (remainingClearTimerRef.current !== null) {
          window.clearTimeout(remainingClearTimerRef.current);
          remainingClearTimerRef.current = null;
        }
        setIsUpdatingRemaining(true);
      }

      void fetchServiceTrafficMetrics(service.id).then((res) => {
        if (!active) return;
        if (!res) {
          if (mode === 'live_order') {
            setIsUpdatingRemaining(false);
          }
          return;
        }

        const nextRemaining = computeRemaining(res.planTier, res.metrics);
        const prevRemaining = lastRemainingRef.current;

        if (
          mode === 'live_order' ||
          (prevRemaining !== null && nextRemaining !== prevRemaining)
        ) {
          if (remainingClearTimerRef.current !== null) {
            window.clearTimeout(remainingClearTimerRef.current);
          }
          setIsUpdatingRemaining(true);
          lastRemainingRef.current = nextRemaining;
          setActivePlanTier(res.planTier);
          setMetrics(res.metrics);
          remainingClearTimerRef.current = window.setTimeout(() => {
            if (active) {
              setIsUpdatingRemaining(false);
            }
          }, 320);
        } else {
          lastRemainingRef.current = nextRemaining;
          setActivePlanTier(res.planTier);
          setMetrics(res.metrics);
        }
      });
    };

    const handleTrafficEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ serviceId?: string }>).detail;
      if (!detail?.serviceId || detail.serviceId === service.id) {
        refreshRemaining('live_order');
      }
    };
    window.addEventListener('searchlink:traffic-updated', handleTrafficEvent);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshRemaining('silent');
      }
    }, 4000);

    const realtimeChannel = supabase
      ? supabase
          .channel(`traffic-limit-live-${service.id}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'servicio_trafico_contadores',
              filter: `servicio_id=eq.${service.id}`,
            },
            () => {
              refreshRemaining('live_order');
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
              refreshRemaining('live_order');
            },
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      if (remainingClearTimerRef.current !== null) {
        window.clearTimeout(remainingClearTimerRef.current);
        remainingClearTimerRef.current = null;
      }
      window.clearInterval(intervalId);
      window.removeEventListener('searchlink:traffic-updated', handleTrafficEvent);
      if (realtimeChannel && supabase) {
        void supabase.removeChannel(realtimeChannel);
      }
    };
  }, [service.id, planTier]);

  const fallbackAccountUsed = Number.isFinite(totalAccountRequests)
    ? Math.max(0, Math.trunc(totalAccountRequests))
    : 0;
  const usedMonthlyRequests =
    metrics && metrics.hasCountersTable
      ? metrics.accountMonthlyRequests
      : fallbackAccountUsed;
  const remainingPlanRequests = Math.max(
    0,
    activeLimits.maxApiRequestsMonthly - usedMonthlyRequests,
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

  const handleSave = async () => {
    if (saving) return;
    setSaveError(null);

    const parsedMin = Math.max(
      1,
      Math.min(
        activeLimits.maxRequestsPerMinute,
        Number(perMinuteLimit) || activeLimits.maxRequestsPerMinute,
      ),
    );
    const parsedHour = Math.max(
      1,
      Math.min(
        activeLimits.maxRequestsPerHour,
        Number(perHourLimit) || activeLimits.maxRequestsPerHour,
      ),
    );
    const parsedDay = Math.max(
      1,
      Math.min(
        activeLimits.maxRequestsPerDay,
        Number(dailyLimit) || activeLimits.maxRequestsPerDay,
      ),
    );

    setSaving(true);
    try {
      const saved = await saveServiceTrafficLimits({
        serviceId: service.id,
        perMinuteLimit: parsedMin,
        perHourLimit: parsedHour,
        dailyLimit: parsedDay,
      });
      setActivePlanTier(saved.planTier);
      setPerMinuteLimit(String(saved.rule.perMinuteLimit));
      setPerHourLimit(String(saved.rule.perHourLimit));
      setDailyLimit(String(saved.rule.dailyLimit));
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1600);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : t.org.trafficLimitSaveError,
      );
    } finally {
      setSaving(false);
    }
  };

  const containerPadding = variant === 'desktop' ? 'px-8 py-7' : 'px-5 py-5';

  return (
    <div
      className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding} flex flex-col justify-between gap-6`}
    >
      <div className="space-y-4">
        <div
          className={
            variant === 'desktop'
              ? 'grid grid-cols-4 gap-3'
              : 'grid grid-cols-2 gap-3.5'
          }
        >
          <LimitInputBox
            id={`traffic-limit-minute-${variant}-${service.id}`}
            label={t.org.trafficLimitPerMinuteLabel}
            value={perMinuteLimit}
            maxLimit={activeLimits.maxRequestsPerMinute}
            isLoading={isLoading}
            onChange={(val) => {
              setSaveError(null);
              setPerMinuteLimit(val);
            }}
            variant={variant}
            glowDelay="0s"
          />
          <LimitInputBox
            id={`traffic-limit-hour-${variant}-${service.id}`}
            label={t.org.trafficLimitPerHourLabel}
            value={perHourLimit}
            maxLimit={activeLimits.maxRequestsPerHour}
            isLoading={isLoading}
            onChange={(val) => {
              setSaveError(null);
              setPerHourLimit(val);
            }}
            variant={variant}
            glowDelay="-1.6s"
          />
          <LimitInputBox
            id={`traffic-limit-daily-${variant}-${service.id}`}
            label={t.org.trafficLimitDailyLabel}
            value={dailyLimit}
            maxLimit={activeLimits.maxRequestsPerDay}
            isLoading={isLoading}
            onChange={(val) => {
              setSaveError(null);
              setDailyLimit(val);
            }}
            variant={variant}
            glowDelay="-3.2s"
          />
          <PlanAllowanceBox
            label={planRemainingLabel}
            remainingValue={remainingPlanRequests}
            isUpdating={isLoading || isUpdatingRemaining}
            variant={variant}
            glowDelay="-4.8s"
          />
        </div>

        {saveError && (
          <p className="text-xs text-rose-600 leading-snug" role="alert">
            {saveError}
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200/75 shrink-0">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || isLoading}
          className={`w-full rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:opacity-70 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
            variant === 'mobile' ? 'min-h-[48px] py-3' : 'py-3'
          }`}
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : savedNotice ? (
            <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          ) : null}
          <span>
            {saving ? t.org.trafficLimitSavingBtn : t.org.trafficLimitSaveBtn}
          </span>
        </button>

        {onOpenTrafficDocumentation && (
          <div className="pt-1.5 flex justify-center">
            <button
              type="button"
              onClick={onOpenTrafficDocumentation}
              className={`text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                variant === 'mobile' ? 'min-h-[40px] py-1.5 px-2' : 'py-1 px-2'
              }`}
            >
              {t.org.trafficLimitTrafficDocLink}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
