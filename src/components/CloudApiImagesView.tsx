import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Image as ImageIcon, Loader2, Trash2 } from 'lucide-react';
import {
  deleteCloudApiImageRequest,
  fetchCloudApiImages,
  formatCloudImageBytes,
  type CloudApiImageItem,
} from '../lib/cloudApiClient';
import { DataPanelSpinner } from './DataPanelSpinner';
import { useI18n } from '../lib/i18n';

interface CloudApiImagesViewProps {
  userId: string;
  variant: 'desktop' | 'mobile';
}

export function CloudApiImagesView({
  userId,
  variant,
}: CloudApiImagesViewProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  const [images, setImages] = useState<CloudApiImageItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [pendingDeleteImage, setPendingDeleteImage] =
    useState<CloudApiImageItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setFailedIds({});
    setPendingDeleteImage(null);
    setDeleteError(null);

    void fetchCloudApiImages().then((res) => {
      if (!active) return;
      if (res.ok && Array.isArray(res.images)) {
        setImages(res.images);
      } else {
        setImages([]);
        setLoadError(res.error || t.cloudApi.imagesLoadError);
      }
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [userId, t.cloudApi.imagesLoadError]);

  useEffect(() => {
    if (!pendingDeleteImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        event.stopPropagation();
        setPendingDeleteImage(null);
        setDeleteError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [pendingDeleteImage, isDeleting]);

  const handleConfirmDelete = async () => {
    if (!pendingDeleteImage || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);

    const targetId = pendingDeleteImage.id;
    const res = await deleteCloudApiImageRequest(targetId);

    if (!res.ok) {
      setDeleteError(res.error || t.cloudApi.imagesDeleteError);
      setIsDeleting(false);
      return;
    }

    setImages((prev) => prev.filter((item) => item.id !== targetId));
    setPendingDeleteImage(null);
    setDeleteError(null);
    setIsDeleting(false);
    window.dispatchEvent(new CustomEvent('searchlink:cloud-api-updated'));
  };

  return (
    <div
      className={`relative flex-1 min-h-0 bg-white overflow-y-auto flex flex-col ${
        variant === 'desktop' ? 'px-7 py-6 pb-10' : 'px-4 py-4 pb-10'
      }`}
    >
      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="flex-1 flex items-center justify-center py-16"
        >
          <DataPanelSpinner size={variant === 'desktop' ? 'lg' : 'md'} />
        </div>
      ) : loadError ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center px-4">
          <p role="alert" className="text-sm font-medium text-rose-600">
            {loadError}
          </p>
        </div>
      ) : images.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center px-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <ImageIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-500">
            {t.cloudApi.imagesEmpty}
          </p>
        </div>
      ) : (
        <div
          data-testid="cloud-api-images-grid"
          className={
            variant === 'desktop'
              ? 'grid grid-cols-10 gap-x-3 gap-y-5'
              : 'grid grid-cols-2 gap-x-3.5 gap-y-5'
          }
        >
          {images.map((item) => {
            const sizeLabel = formatCloudImageBytes(item.bytesAfter);
            const isBroken = Boolean(failedIds[item.id]);

            return (
              <div key={item.id} className="min-w-0 flex flex-col">
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-slate-100">
                  {isBroken ? (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                      <ImageIcon className="w-6 h-6" aria-hidden="true" />
                    </div>
                  ) : (
                    <img
                      src={item.publicUrl}
                      alt={sizeLabel}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedIds((prev) =>
                          prev[item.id] ? prev : { ...prev, [item.id]: true },
                        )
                      }
                      className="w-full h-full object-cover block"
                    />
                  )}
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums truncate">
                    {sizeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setPendingDeleteImage(item);
                    }}
                    aria-label={t.cloudApi.imagesDeleteAria(sizeLabel)}
                    title={t.cloudApi.imagesDeleteConfirmAction}
                    className="w-6 h-6 -mr-1 rounded-md flex items-center justify-center text-rose-600 hover:text-rose-700 hover:bg-rose-50 active:bg-rose-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {pendingDeleteImage && (
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={t.cloudApi.imagesDeleteConfirmTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            className="fixed inset-0 z-[90] bg-slate-950/35 backdrop-blur-[2px] flex items-center justify-center p-5"
            onClick={() => {
              if (!isDeleting) {
                setPendingDeleteImage(null);
                setDeleteError(null);
              }
            }}
          >
            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 6 }
              }
              transition={{
                duration: shouldReduceMotion ? 0 : 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="w-full max-w-[340px] rounded-2xl bg-white border border-slate-200/90 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.3)] p-5 flex flex-col gap-3.5"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  {failedIds[pendingDeleteImage.id] ? (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <ImageIcon className="w-5 h-5" aria-hidden="true" />
                    </div>
                  ) : (
                    <img
                      src={pendingDeleteImage.publicUrl}
                      alt={formatCloudImageBytes(pendingDeleteImage.bytesAfter)}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover block"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
                    {t.cloudApi.imagesDeleteConfirmTitle}
                  </h2>
                  <p className="text-xs font-medium text-slate-500 tabular-nums mt-0.5">
                    {formatCloudImageBytes(pendingDeleteImage.bytesAfter)}
                  </p>
                </div>
              </div>

              <p className="text-[13px] leading-relaxed text-slate-600">
                {t.cloudApi.imagesDeleteConfirmBody(
                  formatCloudImageBytes(pendingDeleteImage.bytesAfter),
                )}
              </p>

              {deleteError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {deleteError}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    setPendingDeleteImage(null);
                    setDeleteError(null);
                  }}
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => void handleConfirmDelete()}
                  className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  {isDeleting && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {isDeleting
                      ? t.cloudApi.imagesDeletingAction
                      : t.cloudApi.imagesDeleteConfirmAction}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
