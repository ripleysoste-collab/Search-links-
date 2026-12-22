import { useEffect, useRef, useState } from 'react';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  CLIENT_PLAN_LIMITS_BY_TIER,
  cacheAccountQuotaSummary,
  fetchAccountQuotaSummary,
  getCachedAccountQuotaSummary,
  type AccountQuotaSummary,
  type PlanTier,
} from '../lib/accountActionsClient';
import { supabase } from '../lib/supabaseClient';
import { useI18n } from '../lib/i18n';

interface AccountQuotaViewProps {
  userId: string;
  planTier: PlanTier;
  variant: 'desktop' | 'mobile';
  onOpenPlans?: () => void;
}

interface QuotaMetricCardProps {
  label: string;
  value: number;
  isUpdating?: boolean;
  variant: 'desktop' | 'mobile';
  glowDelay: string;
}

function QuotaMetricCard({
  label,
  value,
  isUpdating = false,
  variant,
  glowDelay,
}: QuotaMetricCardProps) {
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

type QuotaCardKey =
  | 'imagesConsumed'
  | 'imagesPlanTotal'
  | 'imagesEditedTotal'
  | 'editsPlanTotal';

export function AccountQuotaView({
  userId,
  planTier,
  variant,
  onOpenPlans,
}: AccountQuotaViewProps) {
  const { t } = useI18n();
  const initialCached = getCachedAccountQuotaSummary(userId, 15_000);
  const [activePlanTier, setActivePlanTier] = useState<PlanTier>(
    initialCached?.summary.planTier ?? planTier,
  );
  const [summary, setSummary] = useState<AccountQuotaSummary | null>(
    initialCached?.summary ?? null,
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [updatingCards, setUpdatingCards] = useState<Partial<Record<QuotaCardKey, boolean>>>(
    {},
  );
  const lastValuesRef = useRef<{
    imagesConsumed: number;
    imagesPlanTotal: number;
    imagesEditedTotal: number;
    editsPlanTotal: number;
  } | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActivePlanTier(planTier);
  }, [planTier]);

  useEffect(() => {
    let active = true;
    const cached = getCachedAccountQuotaSummary(userId, 15_000);
    setUpdatingCards({});
    if (cached) {
      const nextTier: PlanTier = cached.summary.planTier ?? planTier;
      const limits = CLIENT_PLAN_LIMITS_BY_TIER[nextTier];
      lastValuesRef.current = {
        imagesConsumed: Math.max(0, Math.trunc(cached.summary.totalFreeImagesUsed || 0)),
        imagesPlanTotal:
          typeof cached.summary.freeLimit === 'number' && Number.isFinite(cached.summary.freeLimit)
            ? Math.max(0, Math.trunc(cached.summary.freeLimit))
            : limits.maxImages,
        imagesEditedTotal: Math.max(
          0,
          Math.trunc(
            typeof cached.summary.totalEditsUsed === 'number' &&
              Number.isFinite(cached.summary.totalEditsUsed)
              ? cached.summary.totalEditsUsed
              : typeof cached.summary.freeEditsUsed === 'number' &&
                  Number.isFinite(cached.summary.freeEditsUsed)
                ? cached.summary.freeEditsUsed
                : 0,
          ),
        ),
        editsPlanTotal:
          typeof cached.summary.freeEditsLimit === 'number' &&
          Number.isFinite(cached.summary.freeEditsLimit)
            ? Math.max(0, Math.trunc(cached.summary.freeEditsLimit))
            : limits.maxImageEditsMonthly,
      };
      setActivePlanTier(nextTier);
      setSummary(cached.summary);
      setIsLoading(false);
    } else {
      setIsLoading(true);
      setSummary(null);
      lastValuesRef.current = null;
    }

    const computeSnapshotValues = (nextSummary: AccountQuotaSummary) => {
      const nextTier: PlanTier = nextSummary.planTier ?? activePlanTier;
      const planLimits = CLIENT_PLAN_LIMITS_BY_TIER[nextTier];
      const imagesConsumed = Math.max(0, Math.trunc(nextSummary.totalFreeImagesUsed || 0));
      const imagesPlanTotal =
        typeof nextSummary.freeLimit === 'number' && Number.isFinite(nextSummary.freeLimit)
          ? Math.max(0, Math.trunc(nextSummary.freeLimit))
          : planLimits.maxImages;
      const rawEditedTotal =
        typeof nextSummary.totalEditsUsed === 'number' &&
        Number.isFinite(nextSummary.totalEditsUsed)
          ? nextSummary.totalEditsUsed
          : typeof nextSummary.freeEditsUsed === 'number' &&
              Number.isFinite(nextSummary.freeEditsUsed)
            ? nextSummary.freeEditsUsed
            : 0;
      const imagesEditedTotal = Math.max(0, Math.trunc(rawEditedTotal));
      const editsPlanTotal =
        typeof nextSummary.freeEditsLimit === 'number' &&
        Number.isFinite(nextSummary.freeEditsLimit)
          ? Math.max(0, Math.trunc(nextSummary.freeEditsLimit))
          : planLimits.maxImageEditsMonthly;

      return {
        nextTier,
        values: {
          imagesConsumed,
          imagesPlanTotal,
          imagesEditedTotal,
          editsPlanTotal,
        },
      };
    };

    const loadQuota = (mode: 'initial' | 'silent' | 'live_order') => {
      if (mode === 'live_order') {
        if (clearTimerRef.current !== null) {
          window.clearTimeout(clearTimerRef.current);
          clearTimerRef.current = null;
        }
        setUpdatingCards({
          imagesConsumed: true,
          imagesPlanTotal: true,
          imagesEditedTotal: true,
          editsPlanTotal: true,
        });
      }

      void fetchAccountQuotaSummary()
        .then((res) => {
          if (!active) return;
          if (!res) {
            if (mode === 'live_order') {
              setUpdatingCards({});
            }
            return;
          }

          cacheAccountQuotaSummary(userId, res);
          const { nextTier, values: nextVals } = computeSnapshotValues(res);
          const prevVals = lastValuesRef.current;

          if (mode === 'initial' || !prevVals) {
            lastValuesRef.current = nextVals;
            setActivePlanTier(nextTier);
            setSummary(res);
            setUpdatingCards({});
            return;
          }

          const changed: Partial<Record<QuotaCardKey, boolean>> = {};
          if (nextVals.imagesConsumed !== prevVals.imagesConsumed) {
            changed.imagesConsumed = true;
          }
          if (nextVals.imagesPlanTotal !== prevVals.imagesPlanTotal) {
            changed.imagesPlanTotal = true;
          }
          if (nextVals.imagesEditedTotal !== prevVals.imagesEditedTotal) {
            changed.imagesEditedTotal = true;
          }
          if (nextVals.editsPlanTotal !== prevVals.editsPlanTotal) {
            changed.editsPlanTotal = true;
          }

          const hasAnyChange =
            changed.imagesConsumed ||
            changed.imagesPlanTotal ||
            changed.imagesEditedTotal ||
            changed.editsPlanTotal;

          if (mode === 'live_order' || hasAnyChange) {
            if (clearTimerRef.current !== null) {
              window.clearTimeout(clearTimerRef.current);
            }
            const nextSpinners =
              mode === 'live_order' && !hasAnyChange
                ? {
                    imagesConsumed: true,
                    imagesPlanTotal: true,
                    imagesEditedTotal: true,
                    editsPlanTotal: true,
                  }
                : changed;
            setUpdatingCards(nextSpinners);
            lastValuesRef.current = nextVals;
            setActivePlanTier(nextTier);
            setSummary(res);
            clearTimerRef.current = window.setTimeout(() => {
              if (active) {
                setUpdatingCards({});
              }
            }, 320);
          } else {
            setActivePlanTier(nextTier);
            setSummary(res);
          }
        })
        .finally(() => {
          if (active && mode === 'initial') {
            setIsLoading(false);
          }
        });
    };

    if (!cached || cached.ageMs > 5_000) {
      loadQuota(cached ? 'silent' : 'initial');
    }

    const handleQuotaEvent = () => {
      loadQuota('live_order');
    };
    window.addEventListener('searchlink:quota-updated', handleQuotaEvent);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadQuota('silent');
      }
    }, 4000);

    const realtimeChannel = supabase
      ? supabase
          .channel(`quota-live-${userId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'cuenta_cuota_contadores',
              filter: `user_id=eq.${userId}`,
            },
            () => {
              loadQuota('live_order');
            },
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'servicios',
              filter: `user_id=eq.${userId}`,
            },
            () => {
              loadQuota('live_order');
            },
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'servicio_edicion_trabajos',
              filter: `user_id=eq.${userId}`,
            },
            () => {
              loadQuota('live_order');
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
      window.removeEventListener('searchlink:quota-updated', handleQuotaEvent);
      if (realtimeChannel && supabase) {
        void supabase.removeChannel(realtimeChannel);
      }
    };
  }, [userId]);

  const planLimits = CLIENT_PLAN_LIMITS_BY_TIER[activePlanTier];
  const imagesConsumed = summary
    ? Math.max(0, Math.trunc(summary.totalFreeImagesUsed || 0))
    : 0;
  const imagesPlanTotal =
    summary && typeof summary.freeLimit === 'number' && Number.isFinite(summary.freeLimit)
      ? Math.max(0, Math.trunc(summary.freeLimit))
      : planLimits.maxImages;
  const imagesEditedTotal = summary
    ? Math.max(
        0,
        Math.trunc(
          typeof summary.totalEditsUsed === 'number' &&
            Number.isFinite(summary.totalEditsUsed)
            ? summary.totalEditsUsed
            : typeof summary.freeEditsUsed === 'number' &&
                Number.isFinite(summary.freeEditsUsed)
              ? summary.freeEditsUsed
              : 0,
        ),
      )
    : 0;
  const editsPlanTotal =
    summary &&
    typeof summary.freeEditsLimit === 'number' &&
    Number.isFinite(summary.freeEditsLimit)
      ? Math.max(0, Math.trunc(summary.freeEditsLimit))
      : planLimits.maxImageEditsMonthly;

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
        <QuotaMetricCard
          label={t.quota.imagesConsumedLabel}
          value={imagesConsumed}
          isUpdating={isLoading || Boolean(updatingCards.imagesConsumed)}
          variant={variant}
          glowDelay="0s"
        />
        <QuotaMetricCard
          label={t.quota.imagesPlanTotalLabel}
          value={imagesPlanTotal}
          isUpdating={isLoading || Boolean(updatingCards.imagesPlanTotal)}
          variant={variant}
          glowDelay="-1.6s"
        />
        <QuotaMetricCard
          label={t.quota.imagesEditedTotalLabel}
          value={imagesEditedTotal}
          isUpdating={isLoading || Boolean(updatingCards.imagesEditedTotal)}
          variant={variant}
          glowDelay="-3.2s"
        />
        <QuotaMetricCard
          label={t.quota.editsPlanTotalLabel}
          value={editsPlanTotal}
          isUpdating={isLoading || Boolean(updatingCards.editsPlanTotal)}
          variant={variant}
          glowDelay="-4.8s"
        />
      </div>

      {!isLoading && imagesConsumed > imagesPlanTotal && (
        <p className="mt-4 text-[12px] text-slate-600 leading-relaxed">
          {t.quota.overLimitImagesNotice(imagesConsumed, imagesPlanTotal)}
          {onOpenPlans && (
            <button
              type="button"
              onClick={onOpenPlans}
              className="bg-transparent border-0 p-0 ml-1.5 font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 cursor-pointer"
            >
              {t.quota.viewPlansLink}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
