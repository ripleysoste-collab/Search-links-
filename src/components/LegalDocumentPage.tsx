import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { AGENCY_GUIDE_DOC_CONTENT } from '../data/agencyGuideDocContent';
import { AGENCY_LIABILITY_DOC_CONTENT } from '../data/agencyLiabilityDocContent';
import { AGENCY_MODE_DOC_CONTENT } from '../data/agencyModeDocContent';
import { CATALOG_EXTRACTION_DOC_CONTENT } from '../data/catalogExtractionDocContent';
import { CONTENT_POLICY_CONTENT } from '../data/contentPolicyContent';
import { COOKIE_POLICY_CONTENT } from '../data/cookiePolicyContent';
import { IMAGE_EDIT_DOC_CONTENT } from '../data/imageEditDocContent';
import { IMPLEMENTATION_GUIDE_DOC_CONTENT } from '../data/implementationGuideDocContent';
import { INTELLECTUAL_PROPERTY_DOC_CONTENT } from '../data/intellectualPropertyDocContent';
import { PLAN_DOCS_CONTENT, type PlanDocId } from '../data/planDocsContent';
import { PRIVACY_POLICY_CONTENT } from '../data/privacyPolicyContent';
import { REFUND_POLICY_CONTENT } from '../data/refundPolicyContent';
import { CUSTOMER_PAYMENTS_DOC_CONTENT } from '../data/customerPaymentsDocContent';
import { SUBSCRIPTIONS_DOC_CONTENT } from '../data/subscriptionsDocContent';
import { COMPANY_DOC_CONTENT } from '../data/companyDocContent';
import { TERMS_AND_CONDITIONS_CONTENT } from '../data/termsContent';
import { TRAFFIC_DOC_CONTENT } from '../data/trafficDocContent';
import { useI18n, type SupportedLocale } from '../lib/i18n';
import { SearchLinkLogo } from './SearchLinkLogo';

export type LegalDocId =
  | 'privacy'
  | 'terms'
  | 'content'
  | 'cookies'
  | 'refund'
  | 'agency'
  | 'agency-guide'
  | 'agency-liability'
  | 'liability'
  | 'traffic'
  | 'image-edit'
  | 'catalog-extraction'
  | 'implementation-guide'
  | 'subscriptions'
  | 'customer-payments'
  | 'company'
  | 'contact'
  | PlanDocId;

const INTERNAL_PLAN_DOC_IDS = new Set<LegalDocId>([
  'plan-free',
  'plan-plus',
  'plan-plus-max',
  'plan-pro',
  'plan-pro-max',
]);

export function isInternalPlanDocId(docId: LegalDocId): docId is PlanDocId {
  return INTERNAL_PLAN_DOC_IDS.has(docId);
}

interface LegalDocumentPageProps {
  docId: LegalDocId;
  onClose: () => void;
  onNavigateDoc: (docId: LegalDocId) => void;
}

const LOCALE_SHORT_LABELS: Array<{ code: SupportedLocale; label: string }> = [
  { code: 'es', label: 'ES' },
  { code: 'en', label: 'EN' },
  { code: 'pt', label: 'PT' },
];

const DOC_LINK_PHRASES: Array<{ phrase: string; docId: LegalDocId }> = [
  { phrase: 'Cosas a tener en cuenta en Modo Agencia', docId: 'agency-guide' },
  { phrase: 'Things to Keep in Mind in Agency Mode', docId: 'agency-guide' },
  { phrase: 'O que considerar no Modo Agência', docId: 'agency-guide' },
  { phrase: 'Responsabilidad y propiedad en Modo Agencia', docId: 'agency-liability' },
  { phrase: 'Agency Mode Liability and Intellectual Property', docId: 'agency-liability' },
  { phrase: 'Responsabilidade e propriedade no Modo Agência', docId: 'agency-liability' },
  { phrase: 'Propiedad intelectual, límites y responsabilidad', docId: 'liability' },
  { phrase: 'Propiedad intelectual y responsabilidad', docId: 'liability' },
  { phrase: 'Intellectual Property, Limits, and Liability', docId: 'liability' },
  { phrase: 'Intellectual Property and Liability', docId: 'liability' },
  { phrase: 'Propriedade intelectual, limites e responsabilidade', docId: 'liability' },
  { phrase: 'Propriedade intelectual e responsabilidade', docId: 'liability' },
  { phrase: 'Políticas de privacidad y uso', docId: 'privacy' },
  { phrase: 'Política de privacidad', docId: 'privacy' },
  { phrase: 'Privacy and Usage Policies', docId: 'privacy' },
  { phrase: 'Privacy Policy', docId: 'privacy' },
  { phrase: 'Políticas de privacidade e uso', docId: 'privacy' },
  { phrase: 'Política de privacidade', docId: 'privacy' },
  { phrase: 'Términos y condiciones', docId: 'terms' },
  { phrase: 'Terms and Conditions', docId: 'terms' },
  { phrase: 'Termos e condições', docId: 'terms' },
  { phrase: 'Políticas de contenido', docId: 'content' },
  { phrase: 'Política de contenido', docId: 'content' },
  { phrase: 'Content Policies', docId: 'content' },
  { phrase: 'Content Policy', docId: 'content' },
  { phrase: 'Políticas de conteúdo', docId: 'content' },
  { phrase: 'Política de conteúdo', docId: 'content' },
  { phrase: 'Políticas de cookies', docId: 'cookies' },
  { phrase: 'Política de cookies', docId: 'cookies' },
  { phrase: 'Cookie Policies', docId: 'cookies' },
  { phrase: 'Cookie Policy', docId: 'cookies' },
  { phrase: 'Políticas de reembolso', docId: 'refund' },
  { phrase: 'Política de reembolso', docId: 'refund' },
  { phrase: 'Refund Policies', docId: 'refund' },
  { phrase: 'Refund Policy', docId: 'refund' },
  { phrase: 'Modo Agencia', docId: 'agency' },
  { phrase: 'Agency Mode', docId: 'agency' },
  { phrase: 'Modo Agência', docId: 'agency' },
  { phrase: 'Documentación de tráfico', docId: 'traffic' },
  { phrase: 'Traffic documentation', docId: 'traffic' },
  { phrase: 'Documentação de tráfego', docId: 'traffic' },
  { phrase: 'Documentación de ediciones de imágenes', docId: 'image-edit' },
  { phrase: 'Image editing documentation', docId: 'image-edit' },
  { phrase: 'Documentação de edição de imagens', docId: 'image-edit' },
  { phrase: 'Extracción de catálogos', docId: 'catalog-extraction' },
  { phrase: 'Extracción de catálogo', docId: 'catalog-extraction' },
  { phrase: 'Catalog Extraction', docId: 'catalog-extraction' },
  { phrase: 'Extração de catálogos', docId: 'catalog-extraction' },
  { phrase: 'Extração de catálogo', docId: 'catalog-extraction' },
  { phrase: 'Documentación de almacenamiento y URL', docId: 'catalog-extraction' },
  { phrase: 'Storage and URL documentation', docId: 'catalog-extraction' },
  { phrase: 'Documentação de armazenamento e URL', docId: 'catalog-extraction' },
  { phrase: 'Manual de implementación (No-Code y API)', docId: 'implementation-guide' },
  { phrase: 'Manual de implementación', docId: 'implementation-guide' },
  { phrase: 'Implementation Manual (No-Code & API)', docId: 'implementation-guide' },
  { phrase: 'Implementation Manual', docId: 'implementation-guide' },
  { phrase: 'Manual de implementação (No-Code e API)', docId: 'implementation-guide' },
  { phrase: 'Manual de implementação', docId: 'implementation-guide' },
  { phrase: 'Documentación de suscripciones', docId: 'subscriptions' },
  { phrase: 'Subscriptions documentation', docId: 'subscriptions' },
  { phrase: 'Documentação de assinaturas', docId: 'subscriptions' },
  { phrase: 'Documentación de pagos y clientes', docId: 'customer-payments' },
  { phrase: 'Customer & Payments Documentation', docId: 'customer-payments' },
  { phrase: 'Documentação de pagamentos e clientes', docId: 'customer-payments' },
  { phrase: 'Search Link Core — Empresa oficial', docId: 'company' },
  { phrase: 'Search Link Core — Official Company', docId: 'company' },
  { phrase: 'Contáctanos', docId: 'contact' },
  { phrase: 'Contact us', docId: 'contact' },
  { phrase: 'Fale conosco', docId: 'contact' },
  { phrase: 'Documentación de plan gratuito', docId: 'plan-free' },
  { phrase: 'Free plan documentation', docId: 'plan-free' },
  { phrase: 'Documentação do plano gratuito', docId: 'plan-free' },
  { phrase: 'Documentación de plan Plus+', docId: 'plan-plus-max' },
  { phrase: 'Plus+ plan documentation', docId: 'plan-plus-max' },
  { phrase: 'Documentação do plano Plus+', docId: 'plan-plus-max' },
  { phrase: 'Documentación de plan Plus', docId: 'plan-plus' },
  { phrase: 'Plus plan documentation', docId: 'plan-plus' },
  { phrase: 'Documentação do plano Plus', docId: 'plan-plus' },
  { phrase: 'Documentación de plan Pro+', docId: 'plan-pro-max' },
  { phrase: 'Pro+ plan documentation', docId: 'plan-pro-max' },
  { phrase: 'Documentação do plano Pro+', docId: 'plan-pro-max' },
  { phrase: 'Documentación de plan Pro', docId: 'plan-pro' },
  { phrase: 'Pro plan documentation', docId: 'plan-pro' },
  { phrase: 'Documentação do plano Pro', docId: 'plan-pro' },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const FOOTER_TEXT_BY_LOCALE: Record<
  SupportedLocale,
  {
    legalHeading: string;
    contentHeading: string;
    generalSubsHeading: string;
    internalPlansHeading: string;
    madeByLine: string;
  }
> = {
  es: {
    legalHeading: 'Políticas legales',
    contentHeading: 'Contenido y guías',
    generalSubsHeading: 'Documentación general',
    internalPlansHeading: 'Documentaciones por plan',
    madeByLine: '2026 · Hecho por Search Link Core',
  },
  en: {
    legalHeading: 'Legal Policies',
    contentHeading: 'Content & Guides',
    generalSubsHeading: 'General documentation',
    internalPlansHeading: 'Per-plan documentation',
    madeByLine: '2026 · Made by Search Link Core',
  },
  pt: {
    legalHeading: 'Políticas legais',
    contentHeading: 'Conteúdo e guias',
    generalSubsHeading: 'Documentação geral',
    internalPlansHeading: 'Documentações por plano',
    madeByLine: '2026 · Feito por Search Link Core',
  },
};

export function LegalDocumentPage({
  docId,
  onClose,
  onNavigateDoc,
}: LegalDocumentPageProps) {
  const { locale, setManualLocale, t } = useI18n();
  const isPlanDoc = isInternalPlanDocId(docId);
  const doc = isPlanDoc
    ? PLAN_DOCS_CONTENT[docId][locale]
    : docId === 'company'
      ? COMPANY_DOC_CONTENT[locale]
      : docId === 'subscriptions'
        ? SUBSCRIPTIONS_DOC_CONTENT[locale]
        : docId === 'customer-payments'
          ? CUSTOMER_PAYMENTS_DOC_CONTENT[locale]
          : docId === 'terms'
          ? TERMS_AND_CONDITIONS_CONTENT[locale]
          : docId === 'content'
            ? CONTENT_POLICY_CONTENT[locale]
            : docId === 'cookies'
              ? COOKIE_POLICY_CONTENT[locale]
              : docId === 'refund'
                ? REFUND_POLICY_CONTENT[locale]
                : docId === 'agency'
                ? AGENCY_MODE_DOC_CONTENT[locale]
                : docId === 'agency-guide'
                  ? AGENCY_GUIDE_DOC_CONTENT[locale]
                  : docId === 'agency-liability'
                    ? AGENCY_LIABILITY_DOC_CONTENT[locale]
                    : docId === 'liability'
                      ? INTELLECTUAL_PROPERTY_DOC_CONTENT[locale]
                      : docId === 'traffic'
                        ? TRAFFIC_DOC_CONTENT[locale]
                        : docId === 'image-edit'
                          ? IMAGE_EDIT_DOC_CONTENT[locale]
                          : docId === 'catalog-extraction'
                            ? CATALOG_EXTRACTION_DOC_CONTENT[locale]
                            : docId === 'implementation-guide'
                              ? IMPLEMENTATION_GUIDE_DOC_CONTENT[locale]
                              : PRIVACY_POLICY_CONTENT[locale];

  const [activeSectionId, setActiveSectionId] = useState<string>(
    doc.sections[0]?.id ?? '',
  );
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const linkMatcher = useMemo(() => {
    const pattern = DOC_LINK_PHRASES.map((item) => escapeRegExp(item.phrase)).join('|');
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])(${pattern})(?![\\p{L}\\p{N}])`, 'giu');
    const lookup = new Map<string, LegalDocId>();
    for (const entry of DOC_LINK_PHRASES) {
      lookup.set(entry.phrase.toLowerCase(), entry.docId);
    }
    return { regex, lookup };
  }, []);

  const renderLinkedText = (text: string): ReactNode => {
    if (!text) return text;
    const { regex, lookup } = linkMatcher;
    regex.lastIndex = 0;

    const nodes: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let keyCounter = 0;

    while ((match = regex.exec(text)) !== null) {
      const matchedPhrase = match[0];
      const matchStart = match.index;
      const targetDocId = lookup.get(matchedPhrase.toLowerCase());
      if (!targetDocId || targetDocId === docId) continue;
      if (!isPlanDoc && isInternalPlanDocId(targetDocId)) continue;

      if (matchStart > lastIndex) {
        nodes.push(
          <Fragment key={`txt-${keyCounter++}`}>
            {text.slice(lastIndex, matchStart)}
          </Fragment>,
        );
      }

      nodes.push(
        <button
          key={`lnk-${keyCounter++}`}
          type="button"
          onClick={() => onNavigateDoc(targetDocId)}
          className="inline font-medium text-blue-600 hover:text-blue-700 hover:underline decoration-blue-600/35 underline-offset-2 cursor-pointer transition-colors text-left"
        >
          {matchedPhrase}
        </button>,
      );

      lastIndex = matchStart + matchedPhrase.length;
    }

    if (nodes.length === 0) return text;
    if (lastIndex < text.length) {
      nodes.push(
        <Fragment key={`txt-${keyCounter++}`}>{text.slice(lastIndex)}</Fragment>,
      );
    }
    return nodes;
  };

  const legalDocuments: Array<{ id: LegalDocId; label: string }> = [
    { id: 'contact', label: t.menu.contactUs },
    { id: 'company', label: t.menu.companyDocumentation },
    { id: 'privacy', label: t.menu.privacyAndUse },
    { id: 'terms', label: t.menu.termsAndConditions },
    { id: 'cookies', label: t.menu.cookiePolicies },
    { id: 'refund', label: t.menu.refundPolicies },
    { id: 'liability', label: t.menu.intellectualPropertyAndLiability },
    { id: 'agency-liability', label: t.menu.agencyModeLiability },
  ];

  const contentDocuments: Array<{ id: LegalDocId; label: string }> = [
    { id: 'content', label: t.menu.contentPolicies },
    { id: 'agency', label: t.menu.agencyMode },
    { id: 'agency-guide', label: t.menu.agencyModeGuide },
    { id: 'traffic', label: t.menu.trafficDocumentation },
    { id: 'image-edit', label: t.menu.imageEditDocumentation },
    { id: 'catalog-extraction', label: t.menu.extractionDocumentation },
    { id: 'implementation-guide', label: t.menu.implementationDocumentation },
    { id: 'subscriptions', label: t.menu.subscriptionsDocumentation },
    { id: 'customer-payments', label: t.menu.customerPaymentsDocumentation },
  ];

  const internalPlanDocuments: Array<{ id: LegalDocId; label: string }> = [
    { id: 'plan-free', label: t.plans.planDocLabels.free },
    { id: 'plan-plus', label: t.plans.planDocLabels.plus },
    { id: 'plan-plus-max', label: t.plans.planDocLabels.plusMax },
    { id: 'plan-pro', label: t.plans.planDocLabels.pro },
    { id: 'plan-pro-max', label: t.plans.planDocLabels.proMax },
  ];

  const footerTexts = FOOTER_TEXT_BY_LOCALE[locale];
  const leftFooterDocuments = isPlanDoc
    ? [{ id: 'subscriptions' as LegalDocId, label: t.plans.subscriptionsDocLabel }]
    : legalDocuments;

  const rightFooterDocuments = isPlanDoc ? internalPlanDocuments : contentDocuments;
  const leftFooterHeading = isPlanDoc
    ? footerTexts.generalSubsHeading
    : footerTexts.legalHeading;
  const rightFooterHeading = isPlanDoc
    ? footerTexts.internalPlansHeading
    : footerTexts.contentHeading;

  useEffect(() => {
    setActiveSectionId(doc.sections[0]?.id ?? '');
    setMobileTocOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [docId, locale, doc.sections]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${doc.documentTitle} — BotVex API`;
    return () => {
      document.title = previousTitle;
    };
  }, [doc.documentTitle]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sectionElements = doc.sections
      .map((section) => document.getElementById(section.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (sectionElements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-96px 0px -60% 0px',
        threshold: 0.05,
      },
    );

    sectionElements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [doc.sections]);

  const scrollToSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    setMobileTocOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative min-h-dvh w-full bg-[#f4fbf7] lg:bg-white text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
      {/* Mobile-only unified canvas matching the main home backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden lg:hidden"
        style={{
          background:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />

      {/* ============================================================
          DESKTOP TOP HEADER: CLEAN WHITE BAR, LOGO LEFT, LANGUAGE + X RIGHT (lg+)
         ============================================================ */}
      <header className="hidden lg:block sticky top-0 z-30 bg-white/92 backdrop-blur-md border-b border-neutral-200/55">
        <div className="max-w-[1100px] mx-auto px-10 h-15 flex items-center justify-between gap-6">
          <SearchLinkLogo size="sm" />

          <div className="flex items-center gap-5 shrink-0">
            <div role="group" aria-label="Language" className="flex items-center gap-1">
              {LOCALE_SHORT_LABELS.map((item) => {
                const active = locale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setManualLocale(item.code)}
                    aria-pressed={active}
                    className={`px-2 py-1 text-[11.5px] tracking-wide transition-colors cursor-pointer ${
                      active
                        ? 'font-semibold text-slate-950 underline underline-offset-4'
                        : 'font-medium text-neutral-400 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={doc.backLabel}
              className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 hover:text-slate-950 hover:bg-neutral-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <X className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================
          MOBILE TOP HEADER: FROSTED MAIN CANVAS BAR (< lg)
         ============================================================ */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#f6fcf9]/82 backdrop-blur-md border-b border-slate-900/[0.06]">
        <div className="px-5 h-13.5 flex items-center justify-between gap-3">
          <SearchLinkLogo size="sm" />

          <div className="flex items-center gap-2 shrink-0">
            <div role="group" aria-label="Language" className="flex items-center gap-0.5">
              {LOCALE_SHORT_LABELS.map((item) => {
                const active = locale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setManualLocale(item.code)}
                    aria-pressed={active}
                    className={`min-w-[30px] min-h-[32px] px-1.5 text-[11px] tracking-wide transition-colors cursor-pointer ${
                      active
                        ? 'font-semibold text-slate-950 underline underline-offset-4'
                        : 'font-medium text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={doc.backLabel}
              className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-900/[0.05] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Section Index */}
        <div className="px-5 pb-1.5">
          <button
            type="button"
            onClick={() => setMobileTocOpen((prev) => !prev)}
            aria-expanded={mobileTocOpen}
            className="w-full min-h-[36px] flex items-center justify-between gap-3 text-left text-[12px] font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
          >
            <span>{doc.mobileTocToggleLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                mobileTocOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {mobileTocOpen && (
            <nav
              aria-label={doc.tocHeading}
              className="max-h-[55dvh] overflow-y-auto bg-transparent border border-slate-900/[0.09] rounded-xl px-3.5 py-2 mb-2 space-y-0.5"
            >
              {doc.sections.map((section) => {
                const isActive = activeSectionId === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className={`w-full min-h-[38px] py-1.5 flex items-baseline gap-2.5 text-left text-[12.5px] transition-colors cursor-pointer ${
                      isActive ? 'font-semibold text-slate-950' : 'text-slate-600'
                    }`}
                  >
                    <span className="font-mono text-[10.5px] tabular-nums text-slate-400 shrink-0">
                      {section.number}
                    </span>
                    <span className="leading-snug">{section.title}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      {/* ============================================================
          MAIN CONTENT: CLEAN TWO-COLUMN ON DESKTOP, AIRY SINGLE-COLUMN ON MOBILE
         ============================================================ */}
      <main className="relative z-10 max-w-[1100px] mx-auto px-5 pt-6 pb-14 lg:px-10 lg:pt-10 lg:pb-20">
        <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-14 items-start">
          {/* Desktop Sticky Left Index Rail */}
          <aside className="hidden lg:block sticky top-24 self-start pr-3">
            <p className="text-[12px] font-medium text-neutral-400">
              {doc.tocHeading}
            </p>

            <nav aria-label={doc.tocHeading} className="mt-3.5">
              <ul className="space-y-1.5">
                {doc.sections.map((section) => {
                  const isActive = activeSectionId === section.id;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        onClick={(event) => {
                          event.preventDefault();
                          scrollToSection(section.id);
                        }}
                        className={`group flex items-baseline gap-2.5 py-1 text-[12.5px] leading-snug transition-colors ${
                          isActive
                            ? 'font-medium text-slate-950'
                            : 'text-neutral-500 hover:text-slate-950'
                        }`}
                      >
                        <span
                          className={`font-mono text-[10.5px] tabular-nums shrink-0 ${
                            isActive
                              ? 'text-slate-950'
                              : 'text-neutral-400 group-hover:text-neutral-700'
                          }`}
                        >
                          {section.number}
                        </span>
                        <span>{section.title}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          {/* Clean Editorial Document Body */}
          <article className="min-w-0 max-w-[66ch]">
            {/* Refined Document Header */}
            <header className="pb-6 border-b border-slate-900/[0.07] lg:border-neutral-200/70">
              <h1 className="text-[1.42rem] sm:text-[1.62rem] lg:text-[1.85rem] font-semibold tracking-[-0.025em] leading-[1.2] text-slate-950 [text-wrap:balance]">
                {doc.documentTitle}
              </h1>

              <p className="mt-3.5 text-[14px] lg:text-[14.5px] leading-[1.7] text-slate-600">
                {renderLinkedText(doc.leadSummary)}
              </p>
            </header>

            {/* Sections Separated Naturally by Clean Whitespace */}
            <div className="mt-7 space-y-8 lg:space-y-10">
              {doc.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24"
                >
                  <h2 className="text-[15.5px] lg:text-[16.5px] font-semibold tracking-[-0.015em] leading-snug text-slate-950 flex items-baseline gap-2.5">
                    <span className="font-mono text-[11.5px] font-medium tabular-nums text-slate-400 shrink-0">
                      {section.number}
                    </span>
                    <span>{section.title}</span>
                  </h2>

                  <div className="mt-2.5 space-y-3 text-[13.5px] lg:text-[14px] leading-[1.72] text-slate-600">
                    {section.paragraphs.map((paragraph, index) => (
                      <p key={index}>{renderLinkedText(paragraph)}</p>
                    ))}
                  </div>

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-3.5 space-y-2">
                      {section.bullets.map((bullet, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2.5 text-[13.5px] lg:text-[14px] leading-[1.68] text-slate-600"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-[0.65em] w-1 h-1 rounded-full bg-slate-400 shrink-0"
                          />
                          <span>{renderLinkedText(bullet)}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.table && (
                    <div className="mt-5">
                      {/* Desktop clean white structured table */}
                      <div className="hidden lg:block border border-neutral-200/80 rounded-xl overflow-hidden bg-white">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-200/80 bg-neutral-50/55">
                              {section.table.headers.map((header, idx) => (
                                <th
                                  key={idx}
                                  scope="col"
                                  className="px-4 py-2.5 text-[11.5px] font-medium text-slate-700 align-top"
                                >
                                  {header}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200/70 text-[12.5px] leading-relaxed">
                            {section.table.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="bg-white">
                                <td className="px-4 py-2.5 font-medium text-slate-900 align-top">
                                  {renderLinkedText(row.category)}
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 align-top">
                                  {renderLinkedText(row.collectedData)}
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 align-top">
                                  {renderLinkedText(row.processor)}
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 align-top tabular-nums">
                                  {renderLinkedText(row.retention)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile translucent stacked rows blending into main canvas */}
                      <div className="lg:hidden space-y-2.5">
                        {section.table.rows.map((row, rIdx) => (
                          <div
                            key={rIdx}
                            className="p-3.5 border border-slate-900/[0.09] bg-white/40 rounded-xl space-y-2 text-[12.5px]"
                          >
                            <p className="font-medium text-slate-950">
                              {renderLinkedText(row.category)}
                            </p>
                            <dl className="space-y-1.5 text-slate-600">
                              <div>
                                <dt className="text-[11px] font-medium text-slate-400">
                                  {section.table!.headers[1]}
                                </dt>
                                <dd className="leading-snug">
                                  {renderLinkedText(row.collectedData)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-medium text-slate-400">
                                  {section.table!.headers[2]}
                                </dt>
                                <dd className="leading-snug">
                                  {renderLinkedText(row.processor)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-medium text-slate-400">
                                  {section.table!.headers[3]}
                                </dt>
                                <dd className="leading-snug tabular-nums">
                                  {renderLinkedText(row.retention)}
                                </dd>
                              </div>
                            </dl>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Clean Metadata & Minimalist 2-Column Directory Footer */}
            <footer className="mt-12 pt-7 border-t border-slate-900/[0.08] lg:border-neutral-200/80 space-y-7">
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-[12px]">
                <div>
                  <dt className="text-slate-400">{doc.effectiveLabel}</dt>
                  <dd className="font-medium text-slate-900 mt-0.5 tabular-nums">
                    {doc.effectiveDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">{doc.versionLabel}</dt>
                  <dd className="font-medium text-slate-900 mt-0.5 tabular-nums">
                    {doc.version}
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="text-slate-400">{doc.appliesToLabel}</dt>
                  <dd className="font-medium text-slate-700 mt-0.5 leading-relaxed">
                    {doc.appliesTo}
                  </dd>
                </div>
              </dl>

              <p className="text-[12.5px] leading-relaxed text-slate-500">
                {renderLinkedText(doc.footerNote)}
              </p>

              {/* Minimalist 2-Column Directory of BotVex API & Search Link Core Documentations */}
              <div className="pt-6 border-t border-slate-900/[0.08] lg:border-neutral-200/80">
                <div className="grid grid-cols-2 gap-x-8 items-start">
                  <section aria-labelledby="doc-footer-legal-heading" className="min-w-0">
                    <h2
                      id="doc-footer-legal-heading"
                      className="text-[13.5px] font-medium leading-[1.4] tracking-[-0.01em] text-[#171717] mb-3"
                    >
                      {leftFooterHeading}
                    </h2>
                    <ul className="space-y-2">
                      {leftFooterDocuments.map((item) => {
                        const isCurrent = item.id === docId;
                        return (
                          <li key={item.id}>
                            {isCurrent ? (
                              <span
                                aria-current="page"
                                className="block text-[13px] font-medium leading-[1.4] text-[#171717]"
                              >
                                {item.label}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onNavigateDoc(item.id)}
                                className="text-left text-[13px] font-normal leading-[1.4] text-[#666666] hover:text-[#171717] active:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                              >
                                {item.label}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>

                  <section aria-labelledby="doc-footer-content-heading" className="min-w-0">
                    <h2
                      id="doc-footer-content-heading"
                      className="text-[13.5px] font-medium leading-[1.4] tracking-[-0.01em] text-[#171717] mb-3"
                    >
                      {rightFooterHeading}
                    </h2>
                    <ul className="space-y-2">
                      {rightFooterDocuments.map((item) => {
                        const isCurrent = item.id === docId;
                        return (
                          <li key={item.id}>
                            {isCurrent ? (
                              <span
                                aria-current="page"
                                className="block text-[13px] font-medium leading-[1.4] text-[#171717]"
                              >
                                {item.label}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onNavigateDoc(item.id)}
                                className="text-left text-[13px] font-normal leading-[1.4] text-[#666666] hover:text-[#171717] active:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                              >
                                {item.label}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </div>

                <div className="mt-7 pt-4 border-t border-slate-900/[0.08] lg:border-neutral-200/80 flex items-center gap-2">
                  <SearchLinkLogo size="xs" monochrome showWordmark={false} />
                  <button
                    type="button"
                    onClick={() => onNavigateDoc('company')}
                    className="text-[13px] font-normal leading-none text-[#666666] hover:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                  >
                    {footerTexts.madeByLine}
                  </button>
                </div>
              </div>
            </footer>
          </article>
        </div>
      </main>
    </div>
  );
}
