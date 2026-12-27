import { useEffect, useRef, useState } from 'react';
import { DataPanelSpinner } from './DataPanelSpinner';
import type { PlanTier } from '../lib/accountActionsClient';
import {
  fetchCloudApiUsage,
  formatCloudAudioSeconds,
  formatCloudImageBytes,
  formatCloudStorageLimit,
  formatCloudTextTokens,
  getCloudApiFallbackUsage,
  type CloudApiUsageSummary,
} from '../lib/cloudApiClient';
import { supabase } from '../lib/supabaseClient';
import { useI18n } from '../lib/i18n';

interface CloudApiStorageViewProps {
  userId: string;
  planTier: PlanTier;
  variant: 'desktop' | 'mobile';
  isPanelAdmin?: boolean;
}

interface StorageMetricCardProps {
  label: string;
  value: string;
  isUpdating?: boolean;
  variant: 'desktop' | 'mobile';
  glowDelay: string;
}

function StorageMetricCard({
  label,
  value,
  isUpdating = false,
  variant,
  glowDelay,
}: StorageMetricCardProps) {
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
              className={`font-semibold tracking-tight text-slate-950 tabular-nums leading-none whitespace-nowrap ${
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

type StorageCardKey =
  | 'storageLimit'
  | 'monthlyLimit'
  | 'compressionsUsed'
  | 'storageUsed'
  | 'audioLimit'
  | 'audioUsed'
  | 'textLimit'
  | 'textUsed'
  | 'visionLimit'
  | 'visionUsed';

interface CardSnapshotValues {
  storageLimit: number;
  monthlyLimit: number;
  compressionsUsed: number;
  storageUsed: number;
  audioLimit: number;
  audioUsed: number;
  textLimit: number;
  textUsed: number;
  visionLimit: number;
  visionUsed: number;
}

function extractSnapshotValues(summary: CloudApiUsageSummary): CardSnapshotValues {
  return {
    storageLimit: summary.storageLimitBytes,
    monthlyLimit: summary.monthlyCompressionsLimit,
    compressionsUsed: summary.compressionsMonth,
    storageUsed: summary.storageUsedBytes,
    audioLimit: summary.monthlyAudioSecondsLimit ?? 0,
    audioUsed: summary.audioSecondsUsed ?? 0,
    textLimit: summary.monthlyTextTokensLimit ?? 0,
    textUsed: summary.textTokensUsed ?? 0,
    visionLimit: summary.monthlyVisionImagesLimit ?? 0,
    visionUsed: summary.visionImagesUsed ?? 0,
  };
}

export function CloudApiStorageView({
  userId,
  planTier,
  variant,
  isPanelAdmin = false,
}: CloudApiStorageViewProps) {
  const { t } = useI18n();
  const [usage, setUsage] = useState<CloudApiUsageSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingCards, setUpdatingCards] = useState<
    Partial<Record<StorageCardKey, boolean>>
  >({});
  const lastValuesRef = useRef<CardSnapshotValues | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const planTierRef = useRef(planTier);
  planTierRef.current = planTier;
  const fallbackLoadErrorRef = useRef(t.cloudApi.storageLoadError);
  fallbackLoadErrorRef.current = t.cloudApi.storageLoadError;

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setUpdatingCards({});
    lastValuesRef.current = null;

    const loadUsage = (mode: 'initial' | 'silent' | 'live_order') => {
      if (mode === 'live_order') {
        if (clearTimerRef.current !== null) {
          window.clearTimeout(clearTimerRef.current);
          clearTimerRef.current = null;
        }
        setUpdatingCards({
          storageLimit: true,
          monthlyLimit: true,
          compressionsUsed: true,
          storageUsed: true,
          audioLimit: true,
          audioUsed: true,
          textLimit: true,
          textUsed: true,
          visionLimit: true,
          visionUsed: true,
        });
      }

      void fetchCloudApiUsage()
        .then((res) => {
          if (!active) return;

          if (!res.ok) {
            if (mode === 'initial') {
              setLoadError(res.error || fallbackLoadErrorRef.current);
              setUsage(null);
            } else if (mode === 'live_order') {
              setUpdatingCards({});
            }
            return;
          }

          setLoadError(null);
          const fallback = getCloudApiFallbackUsage(planTierRef.current);
          const resolvedUsage: CloudApiUsageSummary = res.usage
            ? {
                ...res.usage,
                monthlyAudioSecondsLimit:
                  typeof res.usage.monthlyAudioSecondsLimit === 'number'
                    ? res.usage.monthlyAudioSecondsLimit
                    : fallback.monthlyAudioSecondsLimit,
                audioSecondsUsed:
                  typeof res.usage.audioSecondsUsed === 'number'
                    ? res.usage.audioSecondsUsed
                    : 0,
                monthlyTextTokensLimit:
                  typeof res.usage.monthlyTextTokensLimit === 'number'
                    ? res.usage.monthlyTextTokensLimit
                    : fallback.monthlyTextTokensLimit,
                textTokensUsed:
                  typeof res.usage.textTokensUsed === 'number'
                    ? res.usage.textTokensUsed
                    : 0,
                monthlyVisionImagesLimit:
                  typeof res.usage.monthlyVisionImagesLimit === 'number'
                    ? res.usage.monthlyVisionImagesLimit
                    : fallback.monthlyVisionImagesLimit,
                visionImagesUsed:
                  typeof res.usage.visionImagesUsed === 'number'
                    ? res.usage.visionImagesUsed
                    : 0,
              }
            : fallback;
          const nextVals = extractSnapshotValues(resolvedUsage);
          const prevVals = lastValuesRef.current;

          if (mode === 'initial' || !prevVals) {
            lastValuesRef.current = nextVals;
            setUsage(resolvedUsage);
            setUpdatingCards({});
            return;
          }

          const changed: Partial<Record<StorageCardKey, boolean>> = {};
          if (nextVals.storageLimit !== prevVals.storageLimit) {
            changed.storageLimit = true;
          }
          if (nextVals.monthlyLimit !== prevVals.monthlyLimit) {
            changed.monthlyLimit = true;
          }
          if (nextVals.compressionsUsed !== prevVals.compressionsUsed) {
            changed.compressionsUsed = true;
          }
          if (nextVals.storageUsed !== prevVals.storageUsed) {
            changed.storageUsed = true;
          }
          if (nextVals.audioLimit !== prevVals.audioLimit) {
            changed.audioLimit = true;
          }
          if (nextVals.audioUsed !== prevVals.audioUsed) {
            changed.audioUsed = true;
          }
          if (nextVals.textLimit !== prevVals.textLimit) {
            changed.textLimit = true;
          }
          if (nextVals.textUsed !== prevVals.textUsed) {
            changed.textUsed = true;
          }
          if (nextVals.visionLimit !== prevVals.visionLimit) {
            changed.visionLimit = true;
          }
          if (nextVals.visionUsed !== prevVals.visionUsed) {
            changed.visionUsed = true;
          }

          const hasAnyChange =
            changed.storageLimit ||
            changed.monthlyLimit ||
            changed.compressionsUsed ||
            changed.storageUsed ||
            changed.audioLimit ||
            changed.audioUsed ||
            changed.textLimit ||
            changed.textUsed ||
            changed.visionLimit ||
            changed.visionUsed;

          if (mode === 'live_order' || hasAnyChange) {
            if (clearTimerRef.current !== null) {
              window.clearTimeout(clearTimerRef.current);
            }
            const nextSpinners =
              mode === 'live_order' && !hasAnyChange
                ? {
                    storageLimit: true,
                    monthlyLimit: true,
                    compressionsUsed: true,
                    storageUsed: true,
                    audioLimit: true,
                    audioUsed: true,
                    textLimit: true,
                    textUsed: true,
                    visionLimit: true,
                    visionUsed: true,
                  }
                : changed;
            setUpdatingCards(nextSpinners);
            lastValuesRef.current = nextVals;
            setUsage(resolvedUsage);
            clearTimerRef.current = window.setTimeout(() => {
              if (active) {
                setUpdatingCards({});
              }
            }, 320);
          } else {
            setUsage(resolvedUsage);
          }
        })
        .finally(() => {
          if (active && mode === 'initial') {
            setIsLoading(false);
          }
        });
    };

    loadUsage('initial');

    const handleStorageEvent = () => {
      loadUsage('live_order');
    };
    window.addEventListener('searchlink:cloud-api-updated', handleStorageEvent);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadUsage('silent');
      }
    }, 5000);

    const realtimeChannel = supabase
      ? supabase
          .channel(`cloud-api-storage-live-${userId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'cloud_api_imagenes',
              filter: `user_id=eq.${userId}`,
            },
            () => {
              loadUsage('live_order');
            },
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'cloud_api_claves',
              filter: `user_id=eq.${userId}`,
            },
            () => {
              loadUsage('live_order');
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
      window.removeEventListener('searchlink:cloud-api-updated', handleStorageEvent);
      if (realtimeChannel && supabase) {
        void supabase.removeChannel(realtimeChannel);
      }
    };
  }, [userId, planTier]);

  const effectiveUsage = usage ?? getCloudApiFallbackUsage(planTier);
  const containerPadding = variant === 'desktop' ? 'px-8 py-7' : 'px-5 py-6';

  if (!isLoading && loadError) {
    return (
      <div
        className={`flex-1 min-h-0 bg-white overflow-y-auto flex flex-col items-center justify-center text-center ${containerPadding}`}
      >
        <p role="alert" className="text-sm font-medium text-rose-600">
          {loadError}
        </p>
      </div>
    );
  }

  const showAudioCards = true;
  const showTextCards = isPanelAdmin;
  const showVisionCards = isPanelAdmin;
  const fallbackForPlan = getCloudApiFallbackUsage(planTier);
  const effectiveAudioLimit =
    typeof effectiveUsage.monthlyAudioSecondsLimit === 'number'
      ? effectiveUsage.monthlyAudioSecondsLimit
      : fallbackForPlan.monthlyAudioSecondsLimit ?? 0;
  const effectiveAudioUsed = effectiveUsage.audioSecondsUsed ?? 0;
  const effectiveTextLimit =
    typeof effectiveUsage.monthlyTextTokensLimit === 'number'
      ? effectiveUsage.monthlyTextTokensLimit
      : fallbackForPlan.monthlyTextTokensLimit ?? 0;
  const effectiveTextUsed = effectiveUsage.textTokensUsed ?? 0;
  const effectiveVisionLimit =
    typeof effectiveUsage.monthlyVisionImagesLimit === 'number'
      ? effectiveUsage.monthlyVisionImagesLimit
      : fallbackForPlan.monthlyVisionImagesLimit ?? 0;
  const effectiveVisionUsed = effectiveUsage.visionImagesUsed ?? 0;

  return (
    <div className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding}`}>
      <div
        data-testid="cloud-api-storage-cards"
        className={
          variant === 'desktop'
            ? 'grid grid-cols-2 gap-x-6 gap-y-7'
            : 'grid grid-cols-1 gap-6'
        }
      >
        <section
          data-testid="cloud-api-storage-pair-storage"
          className="flex flex-col"
        >
          <div className="grid grid-cols-2 gap-3.5">
            <StorageMetricCard
              label={t.cloudApi.storagePlanLimitLabel}
              value={formatCloudStorageLimit(effectiveUsage.storageLimitBytes)}
              isUpdating={isLoading || Boolean(updatingCards.storageLimit)}
              variant={variant}
              glowDelay="0s"
            />
            <StorageMetricCard
              label={t.cloudApi.storageUsedTotalLabel}
              value={formatCloudImageBytes(effectiveUsage.storageUsedBytes)}
              isUpdating={isLoading || Boolean(updatingCards.storageUsed)}
              variant={variant}
              glowDelay="-0.9s"
            />
          </div>
          <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
            {t.cloudApi.storageGroupStorageHelp}
          </p>
        </section>

        <section
          data-testid="cloud-api-storage-pair-compressions"
          className="flex flex-col"
        >
          <div className="grid grid-cols-2 gap-3.5">
            <StorageMetricCard
              label={t.cloudApi.storagePlanCompressionsLabel}
              value={effectiveUsage.monthlyCompressionsLimit.toLocaleString()}
              isUpdating={isLoading || Boolean(updatingCards.monthlyLimit)}
              variant={variant}
              glowDelay="-1.8s"
            />
            <StorageMetricCard
              label={t.cloudApi.storageCompressionsUsedLabel}
              value={effectiveUsage.compressionsMonth.toLocaleString()}
              isUpdating={isLoading || Boolean(updatingCards.compressionsUsed)}
              variant={variant}
              glowDelay="-2.7s"
            />
          </div>
          <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
            {t.cloudApi.storageGroupCompressionsHelp}
          </p>
        </section>

        {showAudioCards && (
          <section
            data-testid="cloud-api-storage-pair-audio"
            className="flex flex-col"
          >
            <div className="grid grid-cols-2 gap-3.5">
              <StorageMetricCard
                label={t.cloudApi.storagePlanAudioLimitLabel}
                value={formatCloudAudioSeconds(effectiveAudioLimit)}
                isUpdating={isLoading || Boolean(updatingCards.audioLimit)}
                variant={variant}
                glowDelay="-3.6s"
              />
              <StorageMetricCard
                label={t.cloudApi.storageAudioUsedLabel}
                value={formatCloudAudioSeconds(effectiveAudioUsed)}
                isUpdating={isLoading || Boolean(updatingCards.audioUsed)}
                variant={variant}
                glowDelay="-4.5s"
              />
            </div>
            <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
              {t.cloudApi.storageGroupAudioHelp}
            </p>
          </section>
        )}

        {showTextCards && (
          <section
            data-testid="cloud-api-storage-pair-text"
            className="flex flex-col"
          >
            <div className="grid grid-cols-2 gap-3.5">
              <StorageMetricCard
                label={t.cloudApi.storagePlanTextTokensLabel}
                value={formatCloudTextTokens(effectiveTextLimit)}
                isUpdating={isLoading || Boolean(updatingCards.textLimit)}
                variant={variant}
                glowDelay="-5.4s"
              />
              <StorageMetricCard
                label={t.cloudApi.storageTextTokensUsedLabel}
                value={formatCloudTextTokens(effectiveTextUsed)}
                isUpdating={isLoading || Boolean(updatingCards.textUsed)}
                variant={variant}
                glowDelay="-6.3s"
              />
            </div>
            <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
              {t.cloudApi.storageGroupTextTokensHelp}
            </p>
          </section>
        )}

        {showVisionCards && (
          <section
            data-testid="cloud-api-storage-pair-vision"
            className="flex flex-col"
          >
            <div className="grid grid-cols-2 gap-3.5">
              <StorageMetricCard
                label={t.cloudApi.storagePlanVisionLimitLabel}
                value={effectiveVisionLimit.toLocaleString()}
                isUpdating={isLoading || Boolean(updatingCards.visionLimit)}
                variant={variant}
                glowDelay="-7.2s"
              />
              <StorageMetricCard
                label={t.cloudApi.storageVisionUsedLabel}
                value={effectiveVisionUsed.toLocaleString()}
                isUpdating={isLoading || Boolean(updatingCards.visionUsed)}
                variant={variant}
                glowDelay="-8.1s"
              />
            </div>
            <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
              {t.cloudApi.storageGroupVisionHelp}
            </p>
          </section>
        )}
      </div>

      {!isLoading && (
        <p className="mt-6 text-[11.5px] text-slate-400 leading-relaxed">
          {t.cloudApi.storagePlanDetailsLine(
            effectiveUsage.displayName,
            formatCloudStorageLimit(effectiveUsage.maxFileBytes),
            effectiveUsage.perMinuteLimit,
            effectiveUsage.imagesCount,
          )}
        </p>
      )}
    </div>
  );
}
