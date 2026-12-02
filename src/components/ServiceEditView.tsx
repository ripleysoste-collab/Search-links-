import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { useI18n } from '../lib/i18n';

interface ServiceEditViewProps {
  service: OrganizationServiceItem;
  variant: 'desktop' | 'mobile';
  onOpenEditDocumentation?: () => void;
}

interface EditableProductImage {
  id: string;
  url: string;
  alt: string;
}

type EditImageSourceOption = 'storage' | 'url';

export function ServiceEditView({
  service,
  variant,
  onOpenEditDocumentation,
}: ServiceEditViewProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] =
    useState<EditImageSourceOption | null>(null);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const editableImages = useMemo<EditableProductImage[]>(() => {
    const fromProducts = (service.products ?? [])
      .filter((product) => typeof product.url === 'string' && product.url.trim().length > 0)
      .map((product) => ({
        id: product.id,
        url: product.url.trim(),
        alt: product.nombre?.trim() || service.name,
      }));

    if (fromProducts.length > 0) {
      return fromProducts;
    }

    return (service.snapshot?.images ?? [])
      .map((img) => ({
        id: img.id,
        url: (img.url || img.cleanUrl || '').trim(),
        alt: img.alt?.trim() || service.name,
      }))
      .filter((img) => img.url.length > 0);
  }, [service.products, service.snapshot?.images, service.name]);

  useEffect(() => {
    setActiveItemId(null);
    setPendingAction(null);
    setFailedIds({});
  }, [service.id]);

  useEffect(() => {
    if (!activeItemId) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-service-edit-menu-anchor]')) {
        setActiveItemId(null);
        setPendingAction(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setActiveItemId(null);
        setPendingAction(null);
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

  const cols = variant === 'desktop' ? 10 : 2;
  const totalRows = Math.ceil(editableImages.length / cols);

  return (
    <div
      className={`flex-1 min-h-0 bg-white overflow-y-auto flex flex-col justify-between gap-10 ${
        variant === 'desktop' ? 'px-7 py-6 pb-10' : 'px-4 py-4 pb-10'
      }`}
    >
      {editableImages.length > 0 && (
        <div
          className={
            variant === 'desktop'
              ? 'grid grid-cols-10 gap-3'
              : 'grid grid-cols-2 gap-3.5'
          }
        >
          {editableImages.map((item, index) => {
            const isMenuOpen = activeItemId === item.id;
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
                  onClick={() => {
                    setPendingAction(null);
                    setActiveItemId((prev) => (prev === item.id ? null : item.id));
                  }}
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  aria-label={t.org.editImageAria(item.alt)}
                  className="group block w-full aspect-square rounded-2xl overflow-hidden bg-slate-100 border-0 p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  {!isBroken && (
                    <img
                      src={item.url}
                      alt={item.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedIds((prev) => ({
                          ...prev,
                          [item.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  )}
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
                      } w-52 rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.24)] p-1 z-40`}
                    >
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
                                  setPendingAction(null);
                                  setActiveItemId(null);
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
            className="rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold px-5 py-2.5 shadow-sm transition-colors cursor-pointer"
          >
            {t.org.editDocLink}
          </button>
        </div>
      )}
    </div>
  );
}
