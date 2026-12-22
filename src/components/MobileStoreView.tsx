import { useState } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../lib/i18n';
import type { OrganizationServiceItem } from './DesktopOrganizationView';

interface MobileStoreViewProps {
  service: OrganizationServiceItem;
  organizationName: string;
  organizationLogoUrl: string | null;
}

export function MobileStoreView({
  service,
  organizationName,
  organizationLogoUrl,
}: MobileStoreViewProps) {
  const { t } = useI18n();
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});

  const products = service.products ?? [];

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Clean pure white mobile backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 bg-white"
      />

      {/* Scrollable Comfortable 2-column Boutique Grid */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <div className="flex items-center justify-between gap-2.5 px-1">
          <div className="flex items-center gap-2 min-w-0">
            {organizationLogoUrl && (
              <div className="w-7 h-7 rounded-full border border-white/90 bg-white overflow-hidden shrink-0 shadow-xs">
                <img
                  src={organizationLogoUrl}
                  alt={organizationName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-slate-950 truncate">
                {service.name}
              </p>
              {organizationName && organizationName !== 'Sin nombre' && (
                <p className="text-[10.5px] text-slate-500 truncate">
                  {organizationName}
                </p>
              )}
            </div>
          </div>

          <span className="text-[10.5px] font-medium text-slate-500 tabular-nums shrink-0">
            {t.org.productCount(products.length)}
          </span>
        </div>

        {products.length === 0 ? (
          <div className="rounded-2xl border border-white/90 bg-white/80 backdrop-blur-md px-4 py-9 text-center shadow-xs">
            <p className="text-xs font-medium text-slate-800">
              {t.store.emptyTitle}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {t.store.emptyDescMobile}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 pb-6">
            {products.map((product) => {
              const isNameExpanded = expandedProductId === product.id;
              const imgBroken = Boolean(failedImageIds[product.id]);

              return (
                <article
                  key={`mob-store-prod-${product.id}`}
                  className="flex flex-col min-w-0"
                >
                  {/* Rounded edges directly on the product image — no white frame */}
                  <div className="aspect-square w-full overflow-hidden rounded-2xl bg-slate-100/60 shadow-[0_12px_28px_-12px_rgba(15,23,42,0.24)] ring-1 ring-slate-900/[0.05]">
                    {!imgBroken && product.url ? (
                      <img
                        src={product.url}
                        alt={product.nombre}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImageIds((prev) => ({
                            ...prev,
                            [product.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                        {t.store.noImage}
                      </div>
                    )}
                  </div>

                  {/* Product name aligned from left edge to right edge of image; tap to expand downward */}
                  <div className="pt-2 w-full min-w-0 space-y-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedProductId((prev) =>
                          prev === product.id ? null : product.id,
                        )
                      }
                      aria-expanded={isNameExpanded}
                      className="w-full text-left focus-visible:outline-none cursor-pointer block"
                    >
                      <p
                        className={`w-full text-[12.5px] font-semibold text-slate-900 leading-snug ${
                          isNameExpanded ? 'whitespace-normal break-words' : 'truncate'
                        }`}
                      >
                        {product.nombre || t.store.unnamedProduct}
                      </p>
                    </button>

                    <p className="w-full text-[10.5px] font-medium text-slate-600/85 truncate">
                      {product.subcategoria &&
                      product.subcategoria !== product.categoria
                        ? `${product.categoria || t.common.generalCategory} · ${product.subcategoria}`
                        : product.categoria || t.common.generalCategory}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
