import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Image as ImageIcon, Loader2 } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  downloadServiceProductImage,
  requestDeleteServiceProductImage,
} from '../lib/accountActionsClient';
import { useI18n } from '../lib/i18n';

export interface ProductImageDeletedEvent {
  serviceId: string;
  productId: string;
  productPosition: number | null;
  remainingCount: number | null;
}

interface ServiceImagesViewProps {
  service: OrganizationServiceItem;
  variant: 'desktop' | 'mobile';
  onProductImageDeleted?: (event: ProductImageDeletedEvent) => void;
}

interface GalleryImageItem {
  id: string;
  position: number;
  url: string;
  alt: string;
}

const INITIAL_IMAGE_WAIT_TIMEOUT_MS = 5500;

export function ServiceImagesView({
  service,
  variant,
  onProductImageDeleted,
}: ServiceImagesViewProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [downloadingItemId, setDownloadingItemId] = useState<string | null>(null);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);
  const [locallyDeletedIds, setLocallyDeletedIds] = useState<Record<string, boolean>>({});
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const [settledIds, setSettledIds] = useState<Record<string, boolean>>({});
  const [isInitialRevealReady, setIsInitialRevealReady] = useState(false);

  const rawGalleryImages = useMemo<GalleryImageItem[]>(() => {
    const productItems: GalleryImageItem[] =
      Array.isArray(service.products) && service.products.length > 0
        ? service.products
            .map((product, index) => ({
              id: product.id || `prod-${index}`,
              position: index,
              url: typeof product.url === 'string' ? product.url.trim() : '',
              alt:
                (typeof product.nombre === 'string' && product.nombre.trim()) ||
                `${service.name} ${index + 1}`,
            }))
            .filter((item) => Boolean(item.url))
        : (service.snapshot?.images ?? [])
            .map((img, index) => {
              const mapped = service.snapshot?.mappedResults?.[img.id];
              const resolvedUrl =
                (mapped?.url && mapped.url.trim()) ||
                (img.cleanUrl && img.cleanUrl.trim()) ||
                (img.url && img.url.trim()) ||
                '';
              return {
                id: img.id || `snap-${index}`,
                position: index,
                url: resolvedUrl,
                alt:
                  mapped?.nombre?.trim() ||
                  (img.alt && img.alt.trim()) ||
                  `${service.name} ${index + 1}`,
              };
            })
            .filter((item) => Boolean(item.url));

    return productItems.filter((item) => !locallyDeletedIds[item.id]);
  }, [service.name, service.products, service.snapshot, locallyDeletedIds]);

  // Freeze the set of image IDs that must finish loading on service entry
  const initialImageIdsRef = useRef<string[]>([]);
  const lastLoadedServiceIdRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveItemId(null);
    setDownloadingItemId(null);
    setDeletingItemId(null);
    setLocallyDeletedIds({});
    setFailedIds({});
    setActionError(null);
    setSettledIds({});

    lastLoadedServiceIdRef.current = service.id;
    const entryIds = rawGalleryImages.map((img) => img.id);
    initialImageIdsRef.current = entryIds;

    if (entryIds.length === 0) {
      setIsInitialRevealReady(true);
      return;
    }

    setIsInitialRevealReady(false);
    const timer = window.setTimeout(() => {
      setIsInitialRevealReady(true);
    }, INITIAL_IMAGE_WAIT_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
    // Reset loader only when switching services, never on local deletes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service.id]);

  // If the service had 0 images on first render and hydrated async, capture first non-empty batch
  useEffect(() => {
    if (
      lastLoadedServiceIdRef.current === service.id &&
      initialImageIdsRef.current.length === 0 &&
      rawGalleryImages.length > 0
    ) {
      const entryIds = rawGalleryImages.map((img) => img.id);
      initialImageIdsRef.current = entryIds;
      setIsInitialRevealReady(false);
      const timer = window.setTimeout(() => {
        setIsInitialRevealReady(true);
      }, INITIAL_IMAGE_WAIT_TIMEOUT_MS);
      return () => window.clearTimeout(timer);
    }
  }, [service.id, rawGalleryImages]);

  useEffect(() => {
    if (isInitialRevealReady) return;
    const expected = initialImageIdsRef.current;
    if (expected.length === 0) {
      setIsInitialRevealReady(true);
      return;
    }
    const allSettled = expected.every((id) => Boolean(settledIds[id]));
    if (allSettled) {
      setIsInitialRevealReady(true);
    }
  }, [isInitialRevealReady, settledIds]);

  const markImageSettled = (id: string, errored: boolean) => {
    setSettledIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    if (errored) {
      setFailedIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    }
  };

  useEffect(() => {
    if (!activeItemId) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-service-images-menu-anchor]')) {
        setActiveItemId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveItemId(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeItemId]);

  const handleDownloadClick = async (item: GalleryImageItem) => {
    if (downloadingItemId || deletingItemId) return;
    setActionError(null);
    setDownloadingItemId(item.id);
    try {
      await downloadServiceProductImage({
        serviceId: service.id,
        productId: item.id,
        fallbackUrl: item.url,
        filenameBase: item.alt,
      });
      setActiveItemId(null);
    } catch (err) {
      setActionError(
        err instanceof Error && err.message.trim()
          ? err.message
          : t.org.imagesDownloadError,
      );
    } finally {
      setDownloadingItemId(null);
    }
  };

  const handleDeleteClick = async (item: GalleryImageItem) => {
    if (deletingItemId || downloadingItemId) return;
    setActionError(null);
    setDeletingItemId(item.id);
    try {
      const result = await requestDeleteServiceProductImage({
        serviceId: service.id,
        productId: item.id,
        productPosition: item.position,
      });
      setLocallyDeletedIds((prev) => ({ ...prev, [item.id]: true }));
      setActiveItemId(null);
      onProductImageDeleted?.({
        serviceId: service.id,
        productId: item.id,
        productPosition: item.position,
        remainingCount: result.remainingCount,
      });
    } catch (err) {
      setActionError(
        err instanceof Error && err.message.trim()
          ? err.message
          : t.org.imagesDeleteError,
      );
    } finally {
      setDeletingItemId(null);
    }
  };

  const cols = variant === 'desktop' ? 10 : 2;
  const totalRows = Math.ceil(rawGalleryImages.length / cols);
  const showLoadingOverlay = rawGalleryImages.length > 0 && !isInitialRevealReady;

  return (
    <div
      className={`relative flex-1 min-h-0 bg-white overflow-y-auto flex flex-col ${
        variant === 'desktop' ? 'px-7 py-6 pb-10' : 'px-4 py-4 pb-10'
      }`}
    >
      {showLoadingOverlay && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-20 bg-white flex items-center justify-center"
        >
          <DataPanelSpinner size={variant === 'desktop' ? 'lg' : 'md'} />
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
        >
          {actionError}
        </div>
      )}

      {rawGalleryImages.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <ImageIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-500">
            {t.org.imagesEmptyTitle}
          </p>
        </div>
      ) : (
        <div
          className={`transition-opacity duration-200 ${
            showLoadingOverlay ? 'opacity-0' : 'opacity-100'
          } ${
            variant === 'desktop'
              ? 'grid grid-cols-10 gap-3'
              : 'grid grid-cols-2 gap-3.5'
          }`}
        >
          {rawGalleryImages.map((item, index) => {
            const isMenuOpen = activeItemId === item.id;
            const isDownloading = downloadingItemId === item.id;
            const isDeleting = deletingItemId === item.id;
            const isBusy = isDownloading || isDeleting;
            const isBroken = Boolean(failedIds[item.id]);

            const colIndex = index % cols;
            const rowIndex = Math.floor(index / cols);
            const alignRight = colIndex >= cols / 2;
            const openUpward = totalRows > 1 && rowIndex === totalRows - 1;

            return (
              <div
                key={item.id}
                data-service-images-menu-anchor
                className={`relative min-w-0 ${isMenuOpen ? 'z-30' : 'z-0'}`}
              >
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (isBusy) return;
                    setActionError(null);
                    setActiveItemId((prev) => (prev === item.id ? null : item.id));
                  }}
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  aria-label={t.org.imagesTileAria(item.alt)}
                  className="group relative block w-full aspect-square rounded-2xl overflow-hidden bg-slate-100 border-0 p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-wait"
                >
                  {isBroken ? (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                      <ImageIcon className="w-6 h-6" aria-hidden="true" />
                    </div>
                  ) : (
                    <img
                      src={item.url}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      onLoad={() => markImageSettled(item.id, false)}
                      onError={() => markImageSettled(item.id, true)}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  )}
                </button>

                <AnimatePresence>
                  {isMenuOpen && (
                    <motion.div
                      role="menu"
                      aria-label={t.org.imagesMenuAria}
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
                      } w-44 rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.24)] p-1 z-40`}
                    >
                      <ul className="divide-y divide-slate-100">
                        <li>
                          <button
                            type="button"
                            role="menuitem"
                            disabled={isBusy}
                            onClick={() => handleDownloadClick(item)}
                            className={`w-full px-3 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap flex items-center justify-between gap-2 disabled:opacity-60 disabled:cursor-wait ${
                              variant === 'mobile' ? 'min-h-[44px] py-2.5' : 'py-2'
                            }`}
                          >
                            <span>{t.org.imagesActionDownload}</span>
                            {isDownloading && (
                              <Loader2
                                className="w-3.5 h-3.5 text-slate-500 animate-spin shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </li>
                        <li>
                          <button
                            type="button"
                            role="menuitem"
                            disabled={isBusy}
                            onClick={() => handleDeleteClick(item)}
                            className={`w-full px-3 rounded-xl text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer whitespace-nowrap flex items-center justify-between gap-2 disabled:opacity-60 disabled:cursor-wait ${
                              variant === 'mobile' ? 'min-h-[44px] py-2.5' : 'py-2'
                            }`}
                          >
                            <span>{t.org.imagesActionDelete}</span>
                            {isDeleting && (
                              <Loader2
                                className="w-3.5 h-3.5 text-rose-600 animate-spin shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </li>
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
