import { useI18n, type SupportedLocale } from '../lib/i18n';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';

interface MobileHomeLegalFooterProps {
  visible: boolean;
  onOpenDocumentation: (docId: LegalDocId) => void;
}

const FOOTER_LABELS: Record<
  SupportedLocale,
  {
    legalHeading: string;
    contentHeading: string;
    madeByLine: string;
  }
> = {
  es: {
    legalHeading: 'Políticas legales',
    contentHeading: 'Contenido y guías',
    madeByLine: '2026 · Hecho por Search Link Core',
  },
  en: {
    legalHeading: 'Legal Policies',
    contentHeading: 'Content & Guides',
    madeByLine: '2026 · Made by Search Link Core',
  },
  pt: {
    legalHeading: 'Políticas legais',
    contentHeading: 'Conteúdo e guias',
    madeByLine: '2026 · Feito por Search Link Core',
  },
};

export function MobileHomeLegalFooter({
  visible,
  onOpenDocumentation,
}: MobileHomeLegalFooterProps) {
  const { locale, t } = useI18n();

  if (!visible) return null;

  const copy = FOOTER_LABELS[locale] ?? FOOTER_LABELS.es;

  const legalLinks: Array<{ id: LegalDocId; label: string }> = [
    { id: 'contact', label: t.menu.contactUs },
    { id: 'company', label: t.menu.companyDocumentation },
    { id: 'privacy', label: t.menu.privacyAndUse },
    { id: 'terms', label: t.menu.termsAndConditions },
    { id: 'cookies', label: t.menu.cookiePolicies },
    { id: 'refund', label: t.menu.refundPolicies },
    { id: 'liability', label: t.menu.intellectualPropertyAndLiability },
    { id: 'agency-liability', label: t.menu.agencyModeLiability },
  ];

  const contentLinks: Array<{ id: LegalDocId; label: string }> = [
    { id: 'content', label: t.menu.contentPolicies },
    { id: 'agency', label: t.menu.agencyMode },
    { id: 'agency-guide', label: t.menu.agencyModeGuide },
    { id: 'traffic', label: t.menu.trafficDocumentation },
    { id: 'image-edit', label: t.menu.imageEditDocumentation },
    { id: 'catalog-extraction', label: t.menu.extractionDocumentation },
    { id: 'implementation-guide', label: t.menu.implementationDocumentation },
    { id: 'cloud-api-doc', label: t.menu.cloudApiDocumentation },
    { id: 'subscriptions', label: t.menu.subscriptionsDocumentation },
    { id: 'customer-payments', label: t.menu.customerPaymentsDocumentation },
  ];

  return (
    <footer
      aria-label={copy.legalHeading}
      className="relative z-10 lg:hidden w-full mt-[clamp(5.5rem,18dvh,10.5rem)] pt-6 pb-8"
    >
      <div className="grid grid-cols-2 gap-x-6 items-start">
        <section aria-labelledby="mobile-footer-legal-heading" className="min-w-0">
          <h2
            id="mobile-footer-legal-heading"
            className="text-[14px] font-medium leading-[1.4] tracking-[-0.01em] text-[#171717] mb-3"
          >
            {copy.legalHeading}
          </h2>
          <ul className="space-y-2.5">
            {legalLinks.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpenDocumentation(item.id)}
                  className="text-left text-[14px] font-normal leading-[1.4] text-[#666666] hover:text-[#171717] active:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="mobile-footer-content-heading" className="min-w-0">
          <h2
            id="mobile-footer-content-heading"
            className="text-[14px] font-medium leading-[1.4] tracking-[-0.01em] text-[#171717] mb-3"
          >
            {copy.contentHeading}
          </h2>
          <ul className="space-y-2.5">
            {contentLinks.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpenDocumentation(item.id)}
                  className="text-left text-[14px] font-normal leading-[1.4] text-[#666666] hover:text-[#171717] active:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-8 pt-4 border-t border-slate-900/[0.08] flex items-center gap-2">
        <SearchLinkLogo size="xs" monochrome showWordmark={false} />
        <button
          type="button"
          onClick={() => onOpenDocumentation('company')}
          className="text-[14px] font-normal leading-none text-[#666666] hover:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
        >
          {copy.madeByLine}
        </button>
      </div>
    </footer>
  );
}
