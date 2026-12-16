import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, X } from 'lucide-react';
import {
  CONTACT_SUPPORT_CONTENT,
  REPORT_EMAIL,
  SUPPORT_EMAIL,
  type ContactSupportTopic,
  type SupportTopicCategory,
} from '../data/contactSupportContent';
import { useI18n, type SupportedLocale } from '../lib/i18n';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';

interface ContactSupportPageProps {
  onClose: () => void;
  onNavigateDoc: (docId: LegalDocId) => void;
}

const LOCALE_SHORT_LABELS: Array<{ code: SupportedLocale; label: string }> = [
  { code: 'es', label: 'ES' },
  { code: 'en', label: 'EN' },
  { code: 'pt', label: 'PT' },
];

const FOOTER_TEXT_BY_LOCALE: Record<
  SupportedLocale,
  {
    legalHeading: string;
    contentHeading: string;
    madeByLine: string;
    topicPromptLead: string;
    topicPromptLeadReport: string;
    bottomPromptLead: string;
    supportChannelLabel: string;
    reportChannelLabel: string;
    orConnector: string;
    categoriesHeading: string;
  }
> = {
  es: {
    legalHeading: 'Políticas legales',
    contentHeading: 'Contenido y guías',
    madeByLine: '2026 · Hecho por Search Link Core',
    topicPromptLead: 'Para este caso, escríbenos al correo de soporte:',
    topicPromptLeadReport:
      'Para denuncias verificadas (cero tolerancia), escríbenos al correo de denuncias:',
    bottomPromptLead:
      '¿Tienes otra duda, prefieres escribir directamente o necesitas enviar una denuncia? Escríbenos a',
    supportChannelLabel: 'soporte',
    reportChannelLabel: 'denuncias',
    orConnector: 'o a',
    categoriesHeading: 'Categorías',
  },
  en: {
    legalHeading: 'Legal Policies',
    contentHeading: 'Content & Guides',
    madeByLine: '2026 · Made by Search Link Core',
    topicPromptLead: 'For this case, write to our support email:',
    topicPromptLeadReport:
      'For verified abuse or infringement reports (zero tolerance), write to our reports email:',
    bottomPromptLead:
      'Have a different question, prefer to write directly, or need to submit a report? Email us at',
    supportChannelLabel: 'support',
    reportChannelLabel: 'reports',
    orConnector: 'or',
    categoriesHeading: 'Categories',
  },
  pt: {
    legalHeading: 'Políticas legais',
    contentHeading: 'Conteúdo e guias',
    madeByLine: '2026 · Feito por Search Link Core',
    topicPromptLead: 'Para este caso, escreva para nosso e-mail de suporte:',
    topicPromptLeadReport:
      'Para denúncias verificadas (tolerância zero), escreva para nosso e-mail de denúncias:',
    bottomPromptLead:
      'Tem outra dúvida, prefere escrever diretamente ou precisa enviar uma denúncia? Escreva para',
    supportChannelLabel: 'suporte',
    reportChannelLabel: 'denúncias',
    orConnector: 'ou para',
    categoriesHeading: 'Categorias',
  },
};

function buildMailtoHref(
  subject: string,
  body: string,
  recipientEmail: string = SUPPORT_EMAIL,
): string {
  return `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const CATEGORY_ORDER: SupportTopicCategory[] = [
  'account',
  'billing',
  'api',
  'reports',
  'suggestions',
];

export function ContactSupportPage({
  onClose,
  onNavigateDoc,
}: ContactSupportPageProps) {
  const { locale, setManualLocale, t } = useI18n();
  const copy = CONTACT_SUPPORT_CONTENT[locale] ?? CONTACT_SUPPORT_CONTENT.es;
  const uiText = FOOTER_TEXT_BY_LOCALE[locale] ?? FOOTER_TEXT_BY_LOCALE.es;

  const [selectedCategory, setSelectedCategory] = useState<
    'all' | SupportTopicCategory
  >('all');
  const [expandedTopicNumber, setExpandedTopicNumber] = useState<string | null>(
    copy.topics[0]?.number ?? '01',
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${copy.documentTitle} — BotVex API`;
    return () => {
      document.title = previousTitle;
    };
  }, [copy.documentTitle]);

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

  const categoryCounts = useMemo(() => {
    const counts: Record<SupportTopicCategory, number> = {
      account: 0,
      billing: 0,
      api: 0,
      reports: 0,
      suggestions: 0,
    };
    for (const item of copy.topics) {
      counts[item.category] += 1;
    }
    return counts;
  }, [copy.topics]);

  const visibleTopics = useMemo(() => {
    if (selectedCategory === 'all') return copy.topics;
    return copy.topics.filter((topic) => topic.category === selectedCategory);
  }, [copy.topics, selectedCategory]);

  const handleSelectCategory = (category: 'all' | SupportTopicCategory) => {
    setSelectedCategory(category);
    if (category === 'all') {
      setExpandedTopicNumber(copy.topics[0]?.number ?? '01');
      return;
    }
    const firstMatch = copy.topics.find((item) => item.category === category);
    if (firstMatch) {
      setExpandedTopicNumber(firstMatch.number);
    }
  };

  const handleToggleTopic = (topic: ContactSupportTopic) => {
    setExpandedTopicNumber((current) =>
      current === topic.number ? null : topic.number,
    );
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

  return (
    <div className="relative min-h-dvh w-full bg-[#f4fbf7] lg:bg-white text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden lg:hidden"
        style={{
          background:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />

      {/* Desktop Header */}
      <header className="hidden lg:block sticky top-0 z-30 bg-white/92 backdrop-blur-md border-b border-neutral-200/55">
        <div className="max-w-[1100px] mx-auto px-10 h-15 flex items-center justify-between gap-6">
          <SearchLinkLogo size="sm" />

          <div className="flex items-center gap-5 shrink-0">
            <div
              role="group"
              aria-label="Language"
              className="flex items-center gap-1"
            >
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
              aria-label={copy.backLabel}
              className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 hover:text-slate-950 hover:bg-neutral-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <X className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#f6fcf9]/85 backdrop-blur-md border-b border-slate-900/[0.06]">
        <div className="px-5 h-13.5 flex items-center justify-between gap-3">
          <SearchLinkLogo size="sm" />

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Language"
              className="flex items-center gap-0.5"
            >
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
              aria-label={copy.backLabel}
              className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-900/[0.05] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-[1100px] mx-auto px-5 pt-6 pb-14 lg:px-10 lg:pt-10 lg:pb-20">
        <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14 items-start">
          {/* Desktop Left Rail: Clean Editorial Category Links */}
          <aside className="hidden lg:block sticky top-24 self-start pr-2">
            <p className="text-[12px] font-medium text-neutral-400">
              {uiText.categoriesHeading}
            </p>

            <nav aria-label={uiText.categoriesHeading} className="mt-3">
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('all')}
                    className={`w-full flex items-baseline justify-between gap-2 py-1 text-left text-[12.5px] leading-snug transition-colors cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'font-semibold text-slate-950 underline underline-offset-4'
                        : 'text-neutral-500 hover:text-slate-950'
                    }`}
                  >
                    <span>{copy.allCategoriesLabel}</span>
                  </button>
                </li>

                {CATEGORY_ORDER.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <li key={category}>
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(category)}
                        className={`w-full flex items-baseline justify-between gap-2 py-1 text-left text-[12.5px] leading-snug transition-colors cursor-pointer ${
                          active
                            ? 'font-semibold text-slate-950 underline underline-offset-4'
                            : 'text-neutral-500 hover:text-slate-950'
                        }`}
                      >
                        <span>{copy.categoryLabels[category]}</span>
                        <span className="font-mono text-[10.5px] tabular-nums text-neutral-400">
                          {categoryCounts[category]}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="mt-7 pt-5 border-t border-neutral-200/75 text-[12.5px] text-neutral-500">
              <div className="flex flex-col items-start gap-1.5">
                <a
                  href={buildMailtoHref(
                    copy.generalSubject,
                    copy.generalBody,
                    SUPPORT_EMAIL,
                  )}
                  className="font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 whitespace-nowrap"
                >
                  {SUPPORT_EMAIL}
                </a>
                <a
                  href={buildMailtoHref(
                    copy.reportGeneralSubject,
                    copy.reportGeneralBody,
                    REPORT_EMAIL,
                  )}
                  className="font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 whitespace-nowrap"
                >
                  {REPORT_EMAIL}
                </a>
              </div>
            </div>
          </aside>

          {/* Primary Editorial Body */}
          <article className="min-w-0 max-w-[66ch]">
            <header className="pb-5 border-b border-slate-900/[0.08] lg:border-neutral-200/75">
              <h1 className="text-[1.45rem] sm:text-[1.68rem] lg:text-[1.88rem] font-semibold tracking-[-0.025em] leading-[1.2] text-slate-950 [text-wrap:balance]">
                {copy.documentTitle}
              </h1>
              <p className="mt-3 text-[14px] lg:text-[14.5px] leading-[1.7] text-slate-600">
                {copy.documentSubtitle}
              </p>

              {/* Slim Mobile Category Strip (clean text tabs, no chunky boxes) */}
              <div
                role="tablist"
                aria-label={uiText.categoriesHeading}
                className="mt-4 -mx-1 px-1 flex lg:hidden items-center gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  onClick={() => handleSelectCategory('all')}
                  className={`py-1.5 text-[12.5px] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'border-slate-950 font-semibold text-slate-950'
                      : 'border-transparent font-medium text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {copy.allCategoriesLabel}
                </button>
                {CATEGORY_ORDER.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectCategory(category)}
                      className={`py-1.5 text-[12.5px] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-slate-950 font-semibold text-slate-950'
                          : 'border-transparent font-medium text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {copy.categoryLabels[category]}
                    </button>
                  );
                })}
              </div>
            </header>

            {/* Clean Expandable Support Topics */}
            <div className="divide-y divide-slate-900/[0.08] lg:divide-neutral-200/80">
              {visibleTopics.map((topic) => {
                const isOpen = expandedTopicNumber === topic.number;
                const isReportTopic =
                  topic.emailRecipient === 'report' || topic.category === 'reports';
                const recipientEmail = isReportTopic ? REPORT_EMAIL : SUPPORT_EMAIL;
                const mailtoUrl = buildMailtoHref(
                  topic.emailSubject,
                  topic.emailBodyTemplate,
                  recipientEmail,
                );

                return (
                  <section key={topic.id} className="py-1">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`support-topic-panel-${topic.id}`}
                      onClick={() => handleToggleTopic(topic)}
                      className="w-full py-3.5 lg:py-4 flex items-start justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-lg group"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className={`font-mono text-[11.5px] tabular-nums pt-0.5 shrink-0 transition-colors ${
                            isOpen
                              ? 'font-semibold text-slate-950'
                              : 'text-slate-400 group-hover:text-slate-700'
                          }`}
                        >
                          {topic.number}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <h2
                            className={`text-[14.5px] lg:text-[15.5px] leading-snug tracking-[-0.01em] transition-colors ${
                              isOpen
                                ? 'font-semibold text-slate-950'
                                : 'font-medium text-slate-900 group-hover:text-black'
                            }`}
                          >
                            {topic.title}
                          </h2>
                          <p className="text-[13px] leading-relaxed text-slate-500">
                            {topic.summary}
                          </p>
                        </div>
                      </div>

                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 shrink-0 mt-1 transition-transform duration-200 ${
                          isOpen
                            ? 'rotate-180 text-slate-950'
                            : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div
                        id={`support-topic-panel-${topic.id}`}
                        className="pb-5 pl-8 lg:pl-9 pr-1 space-y-3.5"
                      >
                        <div className="space-y-2.5 text-[13.5px] lg:text-[14px] leading-[1.68] text-slate-700">
                          {topic.details.map((paragraph, idx) => (
                            <p key={idx}>{paragraph}</p>
                          ))}
                        </div>

                        {topic.checklist.length > 0 && (
                          <div className="pt-0.5 space-y-1.5">
                            <p className="text-[12.5px] font-semibold text-slate-900">
                              {copy.whatToCheckLabel}
                            </p>
                            <ul className="space-y-1.5">
                              {topic.checklist.map((item, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-2.5 text-[13px] lg:text-[13.5px] leading-[1.6] text-slate-600"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-[0.6em] w-1 h-1 rounded-full bg-slate-400 shrink-0"
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {topic.relatedDocId && topic.relatedDocLabel && (
                          <div>
                            <button
                              type="button"
                              onClick={() => onNavigateDoc(topic.relatedDocId!)}
                              className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 cursor-pointer"
                            >
                              <span>{topic.relatedDocLabel}</span>
                              <ArrowUpRight
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        )}

                        <p className="pt-2 text-[13px] leading-relaxed text-slate-600">
                          {isReportTopic
                            ? uiText.topicPromptLeadReport
                            : uiText.topicPromptLead}{' '}
                          <a
                            href={mailtoUrl}
                            className="font-medium text-blue-600 hover:text-blue-700 underline underline-offset-2"
                          >
                            {recipientEmail}
                          </a>
                        </p>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            {/* Clean Unboxed Direct Support & Report Emails Line */}
            <p className="mt-8 pt-6 border-t border-slate-900/[0.08] lg:border-neutral-200/80 text-[13.5px] leading-relaxed text-slate-600">
              {uiText.bottomPromptLead}{' '}
              <a
                href={buildMailtoHref(
                  copy.generalSubject,
                  copy.generalBody,
                  SUPPORT_EMAIL,
                )}
                className="font-medium text-blue-600 hover:text-blue-700 underline underline-offset-2 whitespace-nowrap"
              >
                {SUPPORT_EMAIL}
              </a>{' '}
              <span className="text-slate-400">({uiText.supportChannelLabel})</span>{' '}
              {uiText.orConnector}{' '}
              <a
                href={buildMailtoHref(
                  copy.reportGeneralSubject,
                  copy.reportGeneralBody,
                  REPORT_EMAIL,
                )}
                className="font-medium text-blue-600 hover:text-blue-700 underline underline-offset-2 whitespace-nowrap"
              >
                {REPORT_EMAIL}
              </a>{' '}
              <span className="text-slate-400">({uiText.reportChannelLabel})</span>.
            </p>

            {/* Consistent 2-Column Directory Footer */}
            <footer className="mt-10 pt-7 border-t border-slate-900/[0.08] lg:border-neutral-200/80">
              <div className="grid grid-cols-2 gap-x-8 items-start">
                <section aria-labelledby="contact-footer-legal-heading" className="min-w-0">
                  <h2
                    id="contact-footer-legal-heading"
                    className="text-[13.5px] font-medium leading-[1.4] tracking-[-0.01em] text-[#171717] mb-3"
                  >
                    {uiText.legalHeading}
                  </h2>
                  <ul className="space-y-2">
                    {legalDocuments.map((item) => {
                      const isCurrent = item.id === 'contact';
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

                <section aria-labelledby="contact-footer-content-heading" className="min-w-0">
                  <h2
                    id="contact-footer-content-heading"
                    className="text-[13.5px] font-medium leading-[1.4] tracking-[-0.01em] text-[#171717] mb-3"
                  >
                    {uiText.contentHeading}
                  </h2>
                  <ul className="space-y-2">
                    {contentDocuments.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onNavigateDoc(item.id)}
                          className="text-left text-[13px] font-normal leading-[1.4] text-[#666666] hover:text-[#171717] active:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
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
                  {uiText.madeByLine}
                </button>
              </div>
            </footer>
          </article>
        </div>
      </main>
    </div>
  );
}
