import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Crown, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  CLIENT_ANTI_BURST_BY_TIER,
  CLIENT_PLAN_LIMITS_BY_TIER,
  fetchServiceTrafficLimits,
  fetchServiceTrafficMetrics,
  saveServiceTrafficLimits,
  type PlanTier,
  type ServiceTrafficMetrics,
} from '../lib/accountActionsClient';
import { supabase } from '../lib/supabaseClient';
import { useI18n } from '../lib/i18n';

const QUICK_SECURITY_SIGNATURE_HEADER = 'X-SearchLink-Signature';

interface ServiceTrafficLimitViewProps {
  service: OrganizationServiceItem;
  totalAccountRequests: number;
  planTier: PlanTier;
  variant: 'desktop' | 'mobile';
  syncedQuickSecuritySecret?: string;
  onOpenQuickSecuritySchema?: () => void;
  onOpenQuickSecurityRotate?: (currentSecret: string) => void;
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
  syncedQuickSecuritySecret,
  onOpenQuickSecuritySchema,
  onOpenQuickSecurityRotate,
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
  const [antiBurstEnabled, setAntiBurstEnabled] = useState(planTier === 'free');
  const [quickSecurityEnabled, setQuickSecurityEnabled] = useState(false);
  const [quickSecuritySecret, setQuickSecuritySecret] = useState('');
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [secretCopied, setSecretCopied] = useState(false);
  const [headerCopied, setHeaderCopied] = useState(false);
  const [quickSecurityPremiumNotice, setQuickSecurityPremiumNotice] = useState<
    string | null
  >(null);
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

  const isFreePlan = activePlanTier === 'free';
  const effectiveAntiBurstEnabled = isFreePlan ? true : antiBurstEnabled;
  const effectiveQuickSecurityEnabled = isFreePlan ? false : quickSecurityEnabled;
  const effectiveQuickSecuritySecret = isFreePlan ? '' : quickSecuritySecret;

  useEffect(() => {
    setActivePlanTier(planTier);
    if (planTier === 'free') {
      setAntiBurstEnabled(true);
      setQuickSecurityEnabled(false);
      setQuickSecuritySecret('');
      setShowSecretKey(false);
    }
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
    setAntiBurstEnabled(planTier === 'free');
    setQuickSecurityEnabled(false);
    setQuickSecuritySecret('');
    setShowSecretKey(false);
    setSecretCopied(false);
    setHeaderCopied(false);
    setQuickSecurityPremiumNotice(null);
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
          setAntiBurstEnabled(
            limitsRes.planTier === 'free'
              ? true
              : Boolean(limitsRes.rule.antiBurstEnabled),
          );
          setQuickSecurityEnabled(
            limitsRes.planTier === 'free'
              ? false
              : Boolean(limitsRes.rule.quickSecurityEnabled),
          );
          setQuickSecuritySecret(
            limitsRes.planTier === 'free'
              ? ''
              : limitsRes.rule.quickSecuritySecret || '',
          );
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

  useEffect(() => {
    if (!syncedQuickSecuritySecret) return;
    setQuickSecuritySecret(syncedQuickSecuritySecret);
    setShowSecretKey(false);
    setSecretCopied(false);
  }, [syncedQuickSecuritySecret]);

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

  const handleCopySecret = async () => {
    if (isFreePlan) {
      setQuickSecurityPremiumNotice(t.org.quickSecurityPremiumNotice);
      return;
    }
    if (!effectiveQuickSecuritySecret) return;
    try {
      await navigator.clipboard.writeText(effectiveQuickSecuritySecret);
      setSecretCopied(true);
      window.setTimeout(() => setSecretCopied(false), 1600);
    } catch {
      setSecretCopied(false);
    }
  };

  const handleCopyHeaderVariable = async () => {
    if (isFreePlan) {
      setQuickSecurityPremiumNotice(t.org.quickSecurityPremiumNotice);
      return;
    }
    try {
      await navigator.clipboard.writeText(QUICK_SECURITY_SIGNATURE_HEADER);
      setHeaderCopied(true);
      window.setTimeout(() => setHeaderCopied(false), 1600);
    } catch {
      setHeaderCopied(false);
    }
  };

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
        antiBurstEnabled: isFreePlan ? true : effectiveAntiBurstEnabled,
        quickSecurityEnabled: isFreePlan ? false : effectiveQuickSecurityEnabled,
      });
      setActivePlanTier(saved.planTier);
      setPerMinuteLimit(String(saved.rule.perMinuteLimit));
      setPerHourLimit(String(saved.rule.perHourLimit));
      setDailyLimit(String(saved.rule.dailyLimit));
      setAntiBurstEnabled(
        saved.planTier === 'free' ? true : Boolean(saved.rule.antiBurstEnabled),
      );
      setQuickSecurityEnabled(
        saved.planTier === 'free' ? false : Boolean(saved.rule.quickSecurityEnabled),
      );
      if (saved.planTier !== 'free' && saved.rule.quickSecuritySecret) {
        setQuickSecuritySecret(saved.rule.quickSecuritySecret);
      }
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

  const activeAntiBurst =
    CLIENT_ANTI_BURST_BY_TIER[activePlanTier] ?? CLIENT_ANTI_BURST_BY_TIER.free;
  const antiBurstMaxPerSec = activeAntiBurst.maxPerSecond;
  const antiBurstMaxIn3Sec = activeAntiBurst.maxIn3Seconds;

  const containerPadding = variant === 'desktop' ? 'px-8 py-7' : 'px-5 py-5';
  const secretBoxHeightClass =
    variant === 'desktop' ? 'py-2.5' : 'min-h-[46px] py-2';
  const iconButtonClass =
    variant === 'desktop'
      ? 'w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400'
      : 'w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 active:text-slate-950 active:bg-slate-100 transition-colors cursor-pointer shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400';

  return (
    <div
      className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding} flex flex-col justify-between gap-6`}
    >
      <div className="space-y-6">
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

        <div className="traffic-card-shell relative rounded-2xl p-[1px] overflow-hidden">
          <div
            aria-hidden="true"
            className="traffic-card-glow"
            style={{ animationDelay: '-2.4s' }}
          />
          <div className="relative z-10 w-full rounded-[15px] bg-white flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="min-w-0">
              <span className="block text-xs font-medium text-slate-900 leading-snug">
                {t.org.trafficLimitAntiBurstLabel}
              </span>
              <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                {t.org.trafficLimitAntiBurstDesc(antiBurstMaxPerSec, antiBurstMaxIn3Sec)}
              </span>
              {isFreePlan && (
                <span className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-500">
                  <Lock className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>{t.org.trafficLimitFreeAntiBurstLockedNote}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              role="switch"
              disabled={isFreePlan || isLoading}
              aria-disabled={isFreePlan || isLoading}
              aria-checked={effectiveAntiBurstEnabled}
              aria-label={t.org.trafficLimitAntiBurstLabel}
              onClick={() => {
                if (isFreePlan || isLoading) return;
                setSaveError(null);
                setAntiBurstEnabled((prev) => !prev);
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                isFreePlan || isLoading ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
              } ${effectiveAntiBurstEnabled ? 'bg-blue-600' : 'bg-slate-200'}`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  effectiveAntiBurstEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs font-medium text-slate-900">
                  {t.org.trafficLimitQuickSecurityLabel}
                </h3>
                {isFreePlan ? (
                  <Crown
                    className="w-3.5 h-3.5 text-amber-500 shrink-0"
                    aria-label={t.menu.premiumFeatureIconAria}
                  />
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                      effectiveQuickSecurityEnabled
                        ? 'text-emerald-600'
                        : 'text-slate-400'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full ${
                        effectiveQuickSecurityEnabled
                          ? 'bg-emerald-500'
                          : 'bg-slate-300'
                      }`}
                    />
                    {effectiveQuickSecurityEnabled
                      ? t.org.trafficLimitQuickSecurityActiveStatus
                      : t.org.trafficLimitQuickSecurityStandbyStatus}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                {t.org.trafficLimitQuickSecurityDesc}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              disabled={isLoading}
              aria-disabled={isFreePlan || isLoading}
              aria-checked={effectiveQuickSecurityEnabled}
              aria-label={t.org.trafficLimitQuickSecurityLabel}
              onClick={() => {
                if (isFreePlan) {
                  setQuickSecurityPremiumNotice(t.org.quickSecurityPremiumNotice);
                  return;
                }
                if (isLoading) return;
                setSaveError(null);
                setQuickSecurityEnabled((prev) => !prev);
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                isLoading
                  ? 'cursor-not-allowed opacity-75'
                  : isFreePlan
                    ? 'cursor-pointer opacity-75'
                    : 'cursor-pointer'
              } ${effectiveQuickSecurityEnabled ? 'bg-blue-600' : 'bg-slate-200'}`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  effectiveQuickSecurityEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </button>
          </div>

          <div
            onClick={() => {
              if (isFreePlan) {
                setQuickSecurityPremiumNotice(t.org.quickSecurityPremiumNotice);
              }
            }}
            className="traffic-card-shell relative rounded-2xl p-[1px] overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="traffic-card-glow"
              style={{ animationDelay: '-1.2s' }}
            />
            <div
              className={`relative z-10 w-full rounded-[15px] bg-white flex items-center gap-1 px-3.5 ${secretBoxHeightClass} ${
                isFreePlan ? 'cursor-pointer' : ''
              }`}
            >
              {isLoading ? (
                <div className="flex-1 min-w-0 flex items-center min-h-[20px]">
                  <DataPanelSpinner inline size="sm" />
                </div>
              ) : (
                <input
                  id={`traffic-limit-quick-secret-${variant}-${service.id}`}
                  type={!isFreePlan && showSecretKey ? 'text' : 'password'}
                  readOnly
                  value={effectiveQuickSecuritySecret}
                  placeholder="••••••••••••••••••••••••••••••••••••••••••••••"
                  aria-label={t.org.trafficLimitSecretAria}
                  autoComplete="off"
                  className={`flex-1 min-w-0 bg-transparent font-mono text-xs tracking-wide text-slate-800 placeholder:text-slate-400 focus:outline-none ${
                    isFreePlan ? 'pointer-events-none select-none' : 'select-all'
                  }`}
                />
              )}

              <button
                type="button"
                disabled={isLoading || (!isFreePlan && !effectiveQuickSecuritySecret)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isFreePlan) {
                    setQuickSecurityPremiumNotice(t.org.quickSecurityPremiumNotice);
                    return;
                  }
                  setShowSecretKey((prev) => !prev);
                }}
                aria-label={
                  showSecretKey
                    ? t.org.trafficLimitHideSecretAria
                    : t.org.trafficLimitShowSecretAria
                }
                title={
                  showSecretKey
                    ? t.org.trafficLimitHideSecretAria
                    : t.org.trafficLimitShowSecretAria
                }
                className={iconButtonClass}
              >
                {showSecretKey && !isFreePlan ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                disabled={isLoading || (!isFreePlan && !effectiveQuickSecuritySecret)}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleCopySecret();
                }}
                aria-label={t.org.trafficLimitCopySecretAria}
                title={secretCopied ? t.common.copiedFem : t.common.copy}
                className={iconButtonClass}
              >
                {secretCopied ? (
                  <Check
                    className="w-4 h-4 text-emerald-600 stroke-[2.4]"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
              <span className="text-[11px] font-medium text-slate-500">
                {t.org.trafficLimitQuickSecurityHeaderLabel}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyHeaderVariable()}
                aria-label={t.org.trafficLimitCopyHeaderAria}
                className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 rounded ${
                  variant === 'mobile' ? 'min-h-[36px]' : 'py-0.5'
                }`}
              >
                <span>{QUICK_SECURITY_SIGNATURE_HEADER}</span>
                {isFreePlan && (
                  <Crown
                    className="w-3 h-3 text-amber-500 shrink-0"
                    aria-hidden="true"
                  />
                )}
                {headerCopied && (
                  <span className="inline-flex items-center gap-1 font-sans text-emerald-600 no-underline">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    {t.common.copiedFem}
                  </span>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {t.org.trafficLimitQuickSecuritySimpleNote}
            </p>
          </div>

          {quickSecurityPremiumNotice && (
            <p
              role="status"
              className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200/80 rounded-xl px-3 py-2 leading-snug"
            >
              {quickSecurityPremiumNotice}
            </p>
          )}

          {saveError && (
            <p className="text-xs text-rose-600 leading-snug" role="alert">
              {saveError}
            </p>
          )}
        </div>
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

        {(onOpenQuickSecuritySchema ||
          onOpenQuickSecurityRotate ||
          onOpenTrafficDocumentation) && (
          <div className="pt-1.5 flex flex-col items-center">
            {(onOpenQuickSecuritySchema || onOpenQuickSecurityRotate) && (
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
                {onOpenQuickSecuritySchema && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isFreePlan) {
                        setQuickSecurityPremiumNotice(t.org.quickSecurityPremiumNotice);
                        return;
                      }
                      onOpenQuickSecuritySchema();
                    }}
                    className={`inline-flex items-center gap-1 text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                      variant === 'mobile' ? 'min-h-[44px] py-2 px-1' : 'py-1.5 px-1'
                    }`}
                  >
                    <span>{t.org.trafficLimitQuickSecuritySchemaLink}</span>
                    {isFreePlan && (
                      <Crown
                        className="w-3 h-3 text-amber-500 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )}

                {onOpenQuickSecurityRotate && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isFreePlan) {
                        setQuickSecurityPremiumNotice(t.org.quickSecurityPremiumNotice);
                        return;
                      }
                      onOpenQuickSecurityRotate(effectiveQuickSecuritySecret);
                    }}
                    className={`inline-flex items-center gap-1 text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                      variant === 'mobile' ? 'min-h-[44px] py-2 px-1' : 'py-1.5 px-1'
                    }`}
                  >
                    <span>{t.org.trafficLimitQuickSecurityRotateLink}</span>
                    {isFreePlan && (
                      <Crown
                        className="w-3 h-3 text-amber-500 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )}
              </div>
            )}

            {onOpenTrafficDocumentation && (
              <button
                type="button"
                onClick={onOpenTrafficDocumentation}
                className={`text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                  variant === 'mobile' ? 'min-h-[40px] py-1.5 px-2' : 'py-1 px-2'
                }`}
              >
                {t.org.trafficLimitTrafficDocLink}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
