import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, X } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  cleanupOrphanedR2Uploads,
  compressImageToFormat,
  type ImageCompressionFormat,
  presignBrowserR2Uploads,
  renderImageBlobFromUrl,
  uploadBlobDirectOrProxy,
} from '../lib/imageCompression';
import {
  fetchServiceImageEditJobs,
  isTerminalImageEditStage,
  markRemoteImageEditJobSeen,
  startRemoteServiceImageEdit,
  type ClientServiceImageEditJob,
  type ImageEditStage,
} from '../lib/imageEditClient';
import {
  getClientPlanLimitsForTier,
  type PlanTier,
} from '../lib/accountActionsClient';
import { useI18n } from '../lib/i18n';

export interface ProductImageUpdatedEvent {
  serviceId: string;
  productId: string;
  productPosition: number | null;
  newImageUrl: string;
  mappedProduct?: {
    nombre: string;
    categoria: string;
    subcategoria?: string;
    descripcion: string;
    url: string;
  } | null;
}

interface ServiceEditViewProps {
  service: OrganizationServiceItem;
  variant: 'desktop' | 'mobile';
  planTier?: PlanTier;
  freeEditsUsed?: number;
  freeEditsLimit?: number;
  dailyEditsUsed?: number;
  dailyEditsLimit?: number;
  onFreeEditConsumed?: () => void;
  onOpenEditDocumentation?: () => void;
  onProductImageUpdated?: (event: ProductImageUpdatedEvent) => void;
}

interface EditableProductImage {
  id: string;
  position: number;
  url: string;
  alt: string;
}

type EditImageSourceOption = 'storage' | 'url';

const SEEN_FADE_DELAY_MS = 5000;
const SEEN_FADE_DURATION_MS = 560;

export function ServiceEditView({
  service,
  variant,
  planTier = 'free',
  freeEditsUsed = 0,
  freeEditsLimit = 2,
  dailyEditsUsed = 0,
  dailyEditsLimit = 2,
  onFreeEditConsumed,
  onOpenEditDocumentation,
  onProductImageUpdated,
}: ServiceEditViewProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] =
    useState<EditImageSourceOption | null>(null);
  const [urlInputModeItemId, setUrlInputModeItemId] = useState<string | null>(null);
  const [urlInputValue, setUrlInputValue] = useState('');
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [editQuotaError, setEditQuotaError] = useState<string | null>(null);

  const isFreePlan = planTier === 'free';
  const isPaidWithEditCaps = !isFreePlan;
  const tierLimits = getClientPlanLimitsForTier(planTier);
  const effectiveFreeEditsLimit = Math.max(
    1,
    freeEditsLimit || tierLimits.maxImageEditsMonthly,
  );
  const effectiveDailyEditsLimit = Math.max(
    1,
    dailyEditsLimit || tierLimits.maxImageEditsDaily,
  );
  const isFreeEditLimitReached =
    isFreePlan && freeEditsUsed >= effectiveFreeEditsLimit;
  const isMonthlyEditLimitReached =
    isPaidWithEditCaps && freeEditsUsed >= effectiveFreeEditsLimit;
  const isDailyEditLimitReached =
    isPaidWithEditCaps && dailyEditsUsed >= effectiveDailyEditsLimit;
  const isQuotaLimitReached =
    isFreeEditLimitReached || isDailyEditLimitReached || isMonthlyEditLimitReached;
  const defaultQuotaErrorMessage = isFreePlan
    ? t.org.freeEditLimitReachedError
    : isDailyEditLimitReached && !isMonthlyEditLimitReached
      ? planTier === 'pro_max'
        ? t.org.proMaxEditDailyLimitReachedError
        : planTier === 'pro'
          ? t.org.proEditDailyLimitReachedError
          : planTier === 'plus_max'
            ? t.org.plusMaxEditDailyLimitReachedError
            : t.org.plusEditDailyLimitReachedError
      : planTier === 'pro_max'
        ? t.org.proMaxEditMonthlyLimitReachedError
        : planTier === 'pro'
          ? t.org.proEditMonthlyLimitReachedError
          : planTier === 'plus_max'
            ? t.org.plusMaxEditMonthlyLimitReachedError
            : t.org.plusEditMonthlyLimitReachedError;

  // Jobs keyed by productId: remote jobs synced from server + local red/error states
  const [jobsByProduct, setJobsByProduct] = useState<
    Record<string, ClientServiceImageEditJob>
  >({});
  // Local overrides when an image successfully completes before parent orgServices refreshes
  const [completedUrlOverrides, setCompletedUrlOverrides] = useState<
    Record<string, string>
  >({});
  // Terminal job IDs currently fading out or already dismissed after the 5-second seen timer
  const [dismissedJobIds, setDismissedJobIds] = useState<Record<string, boolean>>({});
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fileTargetItemRef = useRef<EditableProductImage | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const seenTimersRef = useRef<Record<string, number>>({});
  const notifiedCompletedJobsRef = useRef<Record<string, boolean>>({});
  const serviceIdRef = useRef(service.id);
  const onProductImageUpdatedRef = useRef(onProductImageUpdated);

  useEffect(() => {
    onProductImageUpdatedRef.current = onProductImageUpdated;
  }, [onProductImageUpdated]);

  const editableImages = useMemo<EditableProductImage[]>(() => {
    const fromProducts = (service.products ?? [])
      .filter((product) => typeof product.url === 'string' && product.url.trim().length > 0)
      .map((product, index) => ({
        id: product.id,
        position: index,
        url: product.url.trim(),
        alt: product.nombre?.trim() || service.name,
      }));

    if (fromProducts.length > 0) {
      return fromProducts;
    }

    return (service.snapshot?.images ?? [])
      .map((img, index) => ({
        id: img.id,
        position: index,
        url: (img.url || img.cleanUrl || '').trim(),
        alt: img.alt?.trim() || service.name,
      }))
      .filter((img) => img.url.length > 0);
  }, [service.products, service.snapshot?.images, service.name]);

  const mergeRemoteJobs = useCallback(
    (remoteJobs: ClientServiceImageEditJob[]) => {
      if (serviceIdRef.current !== service.id) return;

      for (const remoteJob of remoteJobs) {
        if (
          remoteJob.stage === 'completed' &&
          remoteJob.newImageUrl &&
          !notifiedCompletedJobsRef.current[remoteJob.id]
        ) {
          notifiedCompletedJobsRef.current[remoteJob.id] = true;
          const nextUrl = remoteJob.newImageUrl;
          setCompletedUrlOverrides((prev) => ({
            ...prev,
            [remoteJob.productId]: nextUrl,
          }));
          setFailedIds((prev) => {
            if (!prev[remoteJob.productId]) return prev;
            const copy = { ...prev };
            delete copy[remoteJob.productId];
            return copy;
          });
          onProductImageUpdatedRef.current?.({
            serviceId: remoteJob.serviceId,
            productId: remoteJob.productId,
            productPosition: remoteJob.productPosition,
            newImageUrl: nextUrl,
            mappedProduct: remoteJob.mappedProduct,
          });
        }
      }

      setJobsByProduct((prev) => {
        const next: Record<string, ClientServiceImageEditJob> = {};

        // Keep local red compression / local errors that haven't been handed off yet
        for (const [prodId, job] of Object.entries(prev)) {
          if (job.stage === 'red_compressing' || job.id.startsWith('local-')) {
            next[prodId] = job;
          }
        }

        for (const remoteJob of remoteJobs) {
          if (remoteJob.seenAt) continue;
          const existingLocal = next[remoteJob.productId];
          // If user is currently running a brand-new local red compression on this item, don't overwrite it with an older remote job
          if (existingLocal && existingLocal.stage === 'red_compressing') {
            continue;
          }
          next[remoteJob.productId] = remoteJob;
        }

        return next;
      });
    },
    [service.id],
  );

  // Reset UI & fetch active/unseen background edit jobs when switching service
  useEffect(() => {
    serviceIdRef.current = service.id;
    setActiveItemId(null);
    setPendingAction(null);
    setUrlInputModeItemId(null);
    setUrlInputValue('');
    setFailedIds({});
    setJobsByProduct({});
    setCompletedUrlOverrides({});
    setDismissedJobIds({});

    Object.values(seenTimersRef.current).forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    seenTimersRef.current = {};

    let cancelled = false;
    setIsLoadingJobs(true);
    void fetchServiceImageEditJobs(service.id)
      .then((jobs) => {
        if (!cancelled) {
          mergeRemoteJobs(jobs);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingJobs(false);
        }
      });

    return () => {
      cancelled = true;
      Object.values(seenTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      seenTimersRef.current = {};
    };
  }, [service.id, mergeRemoteJobs]);

  // Poll backend while any server-side background job is still in progress
  const hasServerInFlightJob = useMemo(
    () =>
      Object.values(jobsByProduct).some(
        (job) =>
          job.stage === 'yellow_uploading_r2' ||
          job.stage === 'green_r2_url' ||
          job.stage === 'blue_rendering' ||
          job.stage === 'orange_mapping',
      ),
    [jobsByProduct],
  );

  useEffect(() => {
    if (!hasServerInFlightJob) return;

    let cancelled = false;
    const pollId = window.setInterval(() => {
      void fetchServiceImageEditJobs(service.id).then((jobs) => {
        if (!cancelled) {
          mergeRemoteJobs(jobs);
        }
      });
    }, 650);

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
    };
  }, [hasServerInFlightJob, service.id, mergeRemoteJobs]);

  // Auto-dismiss terminal checkmarks (✓) & policy/error crosses (✗) 5s after user sees them
  useEffect(() => {
    const activeTerminalIds = new Set<string>();

    for (const job of Object.values(jobsByProduct)) {
      if (!isTerminalImageEditStage(job.stage) || dismissedJobIds[job.id]) {
        continue;
      }
      activeTerminalIds.add(job.id);

      if (!seenTimersRef.current[job.id]) {
        const targetServiceId = service.id;
        const targetProductId = job.productId;
        const targetJobId = job.id;
        const isRemoteJob = !targetJobId.startsWith('local-');

        if (isRemoteJob && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('searchlink:notifications-pull-now'));
        }

        seenTimersRef.current[targetJobId] = window.setTimeout(() => {
          delete seenTimersRef.current[targetJobId];
          setDismissedJobIds((prev) => ({
            ...prev,
            [targetJobId]: true,
          }));

          if (isRemoteJob) {
            void markRemoteImageEditJobSeen(targetServiceId, targetJobId);
          }

          window.setTimeout(() => {
            setJobsByProduct((prev) => {
              const current = prev[targetProductId];
              if (!current || current.id !== targetJobId) return prev;
              const next = { ...prev };
              delete next[targetProductId];
              return next;
            });
          }, SEEN_FADE_DURATION_MS + 60);
        }, SEEN_FADE_DELAY_MS);
      }
    }

    // Clear timers for jobs no longer present
    for (const [jobId, timerId] of Object.entries(seenTimersRef.current)) {
      if (!activeTerminalIds.has(jobId)) {
        window.clearTimeout(timerId);
        delete seenTimersRef.current[jobId];
      }
    }
  }, [jobsByProduct, dismissedJobIds, service.id]);

  // Focus URL input smoothly when entering URL paste step
  useEffect(() => {
    if (!urlInputModeItemId) return;
    const timer = window.setTimeout(() => {
      urlInputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [urlInputModeItemId]);

  useEffect(() => {
    if (!activeItemId) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-service-edit-menu-anchor]')) {
        setActiveItemId(null);
        setPendingAction(null);
        setUrlInputModeItemId(null);
        setUrlInputValue('');
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setActiveItemId(null);
        setPendingAction(null);
        setUrlInputModeItemId(null);
        setUrlInputValue('');
      }
    };

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [activeItemId]);

  const beginBrowserCompressionAndUpload = async (
    item: EditableProductImage,
    sourceType: EditImageSourceOption,
    loadBlob: () => Promise<{ blob: Blob; sourceUrl?: string }>,
  ) => {
    if (isQuotaLimitReached) {
      setEditQuotaError(defaultQuotaErrorMessage);
      return;
    }
    setEditQuotaError(null);

    const localJobId = `local-${item.id}-${Date.now()}`;
    const nowIso = new Date().toISOString();

    // STAGE RED: Browser compression while keeping the OLD image displayed
    setJobsByProduct((prev) => ({
      ...prev,
      [item.id]: {
        id: localJobId,
        userId: '',
        serviceId: service.id,
        serviceSlug: service.slug || '',
        productId: item.id,
        productPosition: item.position,
        sourceType,
        stage: 'red_compressing',
        oldImageUrl: completedUrlOverrides[item.id] || item.url,
        oldR2Key: null,
        newImageUrl: null,
        newR2Key: null,
        mappedProduct: null,
        errorMessage: null,
        policyBlocked: false,
        seenAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    }));

    let uploadedKey: string | null = null;
    let uploadedProof: string | null = null;

    try {
      const { blob, sourceUrl } = await loadBlob();
      const existingUrl = (completedUrlOverrides[item.id] || item.url || '')
        .split('?')[0]
        .toLowerCase();
      const targetFormat: ImageCompressionFormat =
        existingUrl.endsWith('.jpg') || existingUrl.endsWith('.jpeg')
          ? 'jpeg'
          : 'webp';
      const compressed = await compressImageToFormat(blob, targetFormat);

      if (serviceIdRef.current !== service.id) return;

      // STAGE YELLOW: Browser-side direct R2 upload
      setJobsByProduct((prev) => {
        const current = prev[item.id];
        if (!current || current.id !== localJobId) return prev;
        return {
          ...prev,
          [item.id]: {
            ...current,
            stage: 'yellow_uploading_r2',
            updatedAt: new Date().toISOString(),
          },
        };
      });

      const presignedTargets = await presignBrowserR2Uploads(
        [
          {
            clientItemId: item.id,
            mimeType: compressed.mimeType,
            sizeBytes: compressed.blob.size,
          },
        ],
        'edit',
      ).catch((presignErr) => {
        if (
          presignErr &&
          typeof presignErr === 'object' &&
          (('quotaExceeded' in presignErr &&
            (presignErr as { quotaExceeded?: boolean }).quotaExceeded) ||
            ('servicePaused' in presignErr &&
              (presignErr as { servicePaused?: boolean }).servicePaused))
        ) {
          throw presignErr;
        }
        return {} as Record<string, never>;
      });

      const uploaded = await uploadBlobDirectOrProxy({
        blob: compressed.blob,
        mimeType: compressed.mimeType,
        folder: 'catalog',
        presignedTarget: presignedTargets[item.id] ?? null,
      });

      uploadedKey = uploaded.key;
      uploadedProof = uploaded.uploadProof;

      if (serviceIdRef.current !== service.id) {
        if (uploadedKey && uploadedProof) {
          void cleanupOrphanedR2Uploads([
            { r2Key: uploadedKey, uploadProof: uploadedProof },
          ]);
        }
        return;
      }

      // STAGE GREEN: Browser already received the final R2 URL
      setJobsByProduct((prev) => {
        const current = prev[item.id];
        if (!current || current.id !== localJobId) return prev;
        return {
          ...prev,
          [item.id]: {
            ...current,
            stage: 'green_r2_url',
            newR2Key: uploaded.key,
            newImageUrl: uploaded.url,
            updatedAt: new Date().toISOString(),
          },
        };
      });

      const remoteJob = await startRemoteServiceImageEdit({
        serviceId: service.id,
        productId: item.id,
        productPosition: item.position,
        sourceType,
        oldImageUrl: completedUrlOverrides[item.id] || item.url,
        sourceUrl,
        r2Key: uploaded.key,
        uploadProof: uploaded.uploadProof,
        compressedBytes: uploaded.sizeBytes || compressed.compressedBytes,
        savedPercent: compressed.savedPercent,
      });

      onFreeEditConsumed?.();

      if (serviceIdRef.current !== service.id) return;

      setJobsByProduct((prev) => ({
        ...prev,
        [item.id]: remoteJob,
      }));
    } catch (err) {
      if (uploadedKey && uploadedProof) {
        void cleanupOrphanedR2Uploads([
          { r2Key: uploadedKey, uploadProof: uploadedProof },
        ]);
      }
      if (serviceIdRef.current !== service.id) return;
      const errObj = err as Error & {
        policyBlocked?: boolean;
        quotaExceeded?: boolean;
        editLimitReached?: boolean;
      };
      if (errObj?.quotaExceeded || errObj?.editLimitReached) {
        setJobsByProduct((prev) => {
          const copy = { ...prev };
          if (copy[item.id]?.id === localJobId) {
            delete copy[item.id];
          }
          return copy;
        });
        setEditQuotaError(
          err instanceof Error && err.message
            ? err.message
            : defaultQuotaErrorMessage,
        );
        return;
      }

      const isPolicy = Boolean(errObj?.policyBlocked);
      const errMsg =
        err instanceof Error
          ? err.message
          : 'No se pudo procesar la nueva imagen.';

      const errJobId = `local-err-${item.id}-${Date.now()}`;
      setJobsByProduct((prev) => ({
        ...prev,
        [item.id]: {
          id: errJobId,
          userId: '',
          serviceId: service.id,
          serviceSlug: service.slug || '',
          productId: item.id,
          productPosition: item.position,
          sourceType,
          stage: isPolicy ? 'policy_blocked' : 'failed',
          oldImageUrl: completedUrlOverrides[item.id] || item.url,
          oldR2Key: null,
          newImageUrl: null,
          newR2Key: null,
          mappedProduct: null,
          errorMessage: errMsg,
          policyBlocked: isPolicy,
          seenAt: null,
          createdAt: nowIso,
          updatedAt: new Date().toISOString(),
        },
      }));

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('searchlink:local-image-edit-outcome', {
            detail: {
              dedupeId: errJobId,
              isPolicy,
              productName: item.alt,
              reason: errMsg,
            },
          }),
        );
      }
    }
  };

  const handleStorageFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const targetItem = fileTargetItemRef.current;
    event.target.value = '';
    fileTargetItemRef.current = null;

    if (!file || !targetItem) return;

    setActiveItemId(null);
    setPendingAction(null);
    setUrlInputModeItemId(null);
    setUrlInputValue('');

    void beginBrowserCompressionAndUpload(targetItem, 'storage', async () => ({
      blob: file,
    }));
  };

  const handleUrlSubmit = (item: EditableProductImage) => {
    const cleanUrl = urlInputValue.trim();
    if (!cleanUrl) return;

    const normalizedUrl = /^https?:\/\//i.test(cleanUrl)
      ? cleanUrl
      : `https://${cleanUrl}`;

    setActiveItemId(null);
    setPendingAction(null);
    setUrlInputModeItemId(null);
    setUrlInputValue('');

    void beginBrowserCompressionAndUpload(item, 'url', async () => {
      const blob = await renderImageBlobFromUrl(normalizedUrl);
      return { blob, sourceUrl: normalizedUrl };
    });
  };

  const getStageAriaLabel = (stage: ImageEditStage): string => {
    switch (stage) {
      case 'red_compressing':
        return t.org.editStageRedAria;
      case 'yellow_uploading_r2':
        return t.org.editStageYellowAria;
      case 'green_r2_url':
        return t.org.editStageGreenAria;
      case 'blue_rendering':
        return t.org.editStageBlueAria;
      case 'orange_mapping':
        return t.org.editStageOrangeAria;
      case 'completed':
        return t.org.editStageCompletedAria;
      case 'policy_blocked':
        return t.org.editStagePolicyAria;
      case 'failed':
        return t.org.editStageFailedAria;
    }
  };

  const getBallColorClasses = (
    stage: Exclude<ImageEditStage, 'completed' | 'policy_blocked' | 'failed'>,
  ): { dot: string; ring: string } => {
    switch (stage) {
      case 'red_compressing':
        return {
          dot: 'bg-red-500 shadow-[0_0_16px_rgba(239,68,68,0.65)]',
          ring: 'bg-red-500/45',
        };
      case 'yellow_uploading_r2':
        return {
          dot: 'bg-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.65)]',
          ring: 'bg-amber-400/45',
        };
      case 'green_r2_url':
        return {
          dot: 'bg-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.65)]',
          ring: 'bg-emerald-500/45',
        };
      case 'blue_rendering':
        return {
          dot: 'bg-blue-500 shadow-[0_0_16px_rgba(59,130,246,0.65)]',
          ring: 'bg-blue-500/45',
        };
      case 'orange_mapping':
        return {
          dot: 'bg-orange-500 shadow-[0_0_16px_rgba(249,115,22,0.7)]',
          ring: 'bg-orange-500/45',
        };
    }
  };

  const cols = variant === 'desktop' ? 10 : 2;
  const totalRows = Math.ceil(editableImages.length / cols);

  return (
    <div
      className={`flex-1 min-h-0 bg-white overflow-y-auto flex flex-col justify-between gap-10 ${
        variant === 'desktop' ? 'px-7 py-6 pb-10' : 'px-4 py-4 pb-10'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleStorageFileChange}
        className="hidden"
      />

      {(isFreePlan || isPaidWithEditCaps) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <span className="text-xs font-medium text-slate-500 tabular-nums inline-flex items-center gap-2 min-h-[18px]">
            {isLoadingJobs ? (
              <DataPanelSpinner inline size="xs" />
            ) : isPaidWithEditCaps ? (
              t.org.plusEditMonthlyDailyCounter(
                Math.min(freeEditsUsed, effectiveFreeEditsLimit),
                effectiveFreeEditsLimit,
                Math.min(dailyEditsUsed, effectiveDailyEditsLimit),
                effectiveDailyEditsLimit,
              )
            ) : (
              t.org.freeEditMonthlyCounter(
                Math.min(freeEditsUsed, effectiveFreeEditsLimit),
                effectiveFreeEditsLimit,
              )
            )}
          </span>
          {(editQuotaError || isQuotaLimitReached) && (
            <span role="status" className="text-xs font-medium text-rose-600">
              {editQuotaError || defaultQuotaErrorMessage}
            </span>
          )}
        </div>
      )}

      {editableImages.length > 0 && (
        <div
          className={
            variant === 'desktop'
              ? 'grid grid-cols-10 gap-3'
              : 'grid grid-cols-2 gap-3.5'
          }
        >
          {editableImages.map((item, index) => {
            const job = jobsByProduct[item.id];
            const isInFlight = Boolean(job && !isTerminalImageEditStage(job.stage));
            const isTerminalVisible = Boolean(
              job && isTerminalImageEditStage(job.stage) && !dismissedJobIds[job.id],
            );

            // Always show OLD image until completed; only swap to NEW URL once completed
            const displayedUrl =
              job?.stage === 'completed' && job.newImageUrl
                ? job.newImageUrl
                : completedUrlOverrides[item.id] || item.url;

            const isMenuOpen = activeItemId === item.id && !isInFlight;
            const isUrlStep = isMenuOpen && urlInputModeItemId === item.id;
            const colIndex = index % cols;
            const rowIndex = Math.floor(index / cols);
            const alignRight = colIndex >= cols / 2;
            const openUpward = totalRows > 1 && rowIndex === totalRows - 1;
            const isBroken = Boolean(failedIds[item.id]);

            return (
              <div
                key={item.id}
                data-service-edit-menu-anchor
                className={`relative min-w-0 ${isMenuOpen ? 'z-30' : 'z-0'}`}
              >
                <button
                  type="button"
                  disabled={isLoadingJobs || isInFlight}
                  onClick={() => {
                    if (isLoadingJobs || isInFlight) return;
                    if (isQuotaLimitReached) {
                      setActiveItemId(null);
                      setEditQuotaError(defaultQuotaErrorMessage);
                      return;
                    }
                    setPendingAction(null);
                    setUrlInputModeItemId(null);
                    setUrlInputValue('');
                    setActiveItemId((prev) => (prev === item.id ? null : item.id));
                  }}
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  aria-label={t.org.editImageAria(item.alt)}
                  className={`group relative block w-full aspect-square rounded-2xl overflow-hidden bg-slate-100 border-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isLoadingJobs || isInFlight ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  {!isBroken && (
                    <img
                      src={displayedUrl}
                      alt={item.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedIds((prev) => ({
                          ...prev,
                          [item.id]: true,
                        }))
                      }
                      className={`w-full h-full object-cover transition-transform duration-200 ${
                        isInFlight ? 'scale-100' : 'group-hover:scale-[1.03]'
                      }`}
                    />
                  )}

                  {/* Colored Status Ball (Processing) OR Checkmark / X (Terminal with 5s smooth fade) */}
                  <AnimatePresence>
                    {job && isInFlight && (
                      <motion.div
                        key={`edit-ball-${job.id}`}
                        role="status"
                        aria-label={getStageAriaLabel(job.stage)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                        className="absolute inset-0 bg-slate-950/24 backdrop-blur-[1px] flex items-center justify-center pointer-events-none"
                      >
                        {(() => {
                          const colors = getBallColorClasses(
                            job.stage as Exclude<
                              ImageEditStage,
                              'completed' | 'policy_blocked' | 'failed'
                            >,
                          );
                          return (
                            <span className="relative flex items-center justify-center w-8 h-8">
                              {!shouldReduceMotion && (
                                <span
                                  className={`absolute inset-0 rounded-full animate-ping opacity-75 ${colors.ring}`}
                                />
                              )}
                              <motion.span
                                key={job.stage}
                                initial={
                                  shouldReduceMotion
                                    ? false
                                    : { scale: 0.78, opacity: 0.7 }
                                }
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                                className={`relative w-5 h-5 rounded-full ring-2 ring-white/90 transition-colors duration-300 ${colors.dot}`}
                              />
                            </span>
                          );
                        })()}
                      </motion.div>
                    )}

                    {job && isTerminalVisible && (
                      <motion.div
                        key={`edit-result-${job.id}`}
                        role="status"
                        aria-label={getStageAriaLabel(job.stage)}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.65 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.62, filter: 'blur(4px)' }
                        }
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 bg-slate-950/20 flex items-center justify-center pointer-events-none"
                      >
                        {job.stage === 'completed' ? (
                          <span className="w-8 h-8 rounded-full bg-emerald-500 text-white shadow-[0_6px_18px_rgba(16,185,129,0.5)] ring-2 ring-white flex items-center justify-center">
                            <Check className="w-4.5 h-4.5 stroke-[2.75]" aria-hidden="true" />
                          </span>
                        ) : (
                          <span className="w-8 h-8 rounded-full bg-red-500 text-white shadow-[0_6px_18px_rgba(239,68,68,0.5)] ring-2 ring-white flex items-center justify-center">
                            <X className="w-4.5 h-4.5 stroke-[2.75]" aria-hidden="true" />
                          </span>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </button>

                <AnimatePresence>
                  {isMenuOpen && (
                    <motion.div
                      role="menu"
                      aria-label={t.org.editMenuAria}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.96, y: openUpward ? 4 : -4 }
                      }
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.96, y: openUpward ? 4 : -4 }
                      }
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className={`absolute ${alignRight ? 'right-0' : 'left-0'} ${
                        openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
                      } w-56 rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.24)] p-1 z-40`}
                    >
                      {isUrlStep ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleUrlSubmit(item);
                          }}
                          className="p-2.5 space-y-2.5"
                        >
                          <input
                            ref={urlInputRef}
                            type="url"
                            value={urlInputValue}
                            onChange={(e) => setUrlInputValue(e.target.value)}
                            placeholder={t.org.editUrlPlaceholder}
                            aria-label={t.org.editUrlInputAria}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                          />
                          <div className="flex items-center gap-5 px-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setUrlInputModeItemId(null);
                                setUrlInputValue('');
                                setPendingAction(null);
                                setActiveItemId(null);
                              }}
                              className="bg-transparent border-0 p-0 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                            >
                              {t.common.cancel}
                            </button>
                            <button
                              type="submit"
                              disabled={!urlInputValue.trim()}
                              className="bg-transparent border-0 p-0 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-default"
                            >
                              {t.common.accept}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <AnimatePresence initial={false}>
                            {pendingAction && (
                              <motion.div
                                key="edit-image-confirm"
                                initial={
                                  shouldReduceMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, y: -3 }
                                }
                                animate={{ opacity: 1, y: 0 }}
                                exit={
                                  shouldReduceMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, y: -3 }
                                }
                                transition={{ duration: 0.14 }}
                                className="px-3 pt-2.5 pb-2.5 border-b border-slate-100 space-y-2"
                              >
                                <p className="text-[11.5px] leading-relaxed text-slate-700">
                                  {t.org.editConfirmText}
                                </p>
                                <div className="flex items-center gap-5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPendingAction(null);
                                      setActiveItemId(null);
                                    }}
                                    className="bg-transparent border-0 p-0 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                                  >
                                    {t.common.cancel}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isQuotaLimitReached) {
                                        setPendingAction(null);
                                        setActiveItemId(null);
                                        setEditQuotaError(defaultQuotaErrorMessage);
                                        return;
                                      }
                                      if (pendingAction === 'storage') {
                                        fileTargetItemRef.current = item;
                                        setPendingAction(null);
                                        fileInputRef.current?.click();
                                        return;
                                      }
                                      if (pendingAction === 'url') {
                                        setPendingAction(null);
                                        setUrlInputValue('');
                                        setUrlInputModeItemId(item.id);
                                      }
                                    }}
                                    className="bg-transparent border-0 p-0 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                                  >
                                    {t.common.accept}
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <ul className="divide-y divide-slate-100">
                            <li>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => setPendingAction('storage')}
                                className={`w-full px-3 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                  variant === 'mobile' ? 'py-2.5' : 'py-2'
                                } ${
                                  pendingAction === 'storage'
                                    ? 'bg-slate-100/90 text-slate-950 font-semibold'
                                    : 'text-slate-800 hover:bg-slate-50 hover:text-slate-950'
                                }`}
                              >
                                {t.org.editOptionStorage}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => setPendingAction('url')}
                                className={`w-full px-3 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                  variant === 'mobile' ? 'py-2.5' : 'py-2'
                                } ${
                                  pendingAction === 'url'
                                    ? 'bg-slate-100/90 text-slate-950 font-semibold'
                                    : 'text-slate-800 hover:bg-slate-50 hover:text-slate-950'
                                }`}
                              >
                                {t.org.editOptionUrl}
                              </button>
                            </li>
                          </ul>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {onOpenEditDocumentation && (
        <div className="pt-4 pb-2 flex justify-center">
          <button
            type="button"
            onClick={onOpenEditDocumentation}
            className="bg-transparent border-0 p-0 text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline"
          >
            {t.org.editDocLink}
          </button>
        </div>
      )}
    </div>
  );
}
