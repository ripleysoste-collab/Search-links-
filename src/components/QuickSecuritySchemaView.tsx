import { useMemo } from 'react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { LIGHT_TOKEN_CLASSES, tokenizeJsonLine } from './MobileJsonEditorModal';
import { buildQuickSecuritySchemaJson } from '../lib/schemaExport';
import { useI18n } from '../lib/i18n';

interface QuickSecuritySchemaViewProps {
  service: OrganizationServiceItem;
  variant: 'desktop' | 'mobile';
}

export function QuickSecuritySchemaView({
  service,
  variant,
}: QuickSecuritySchemaViewProps) {
  const { locale, t } = useI18n();

  const schemaJsonText = useMemo(
    () =>
      buildQuickSecuritySchemaJson({
        serviceName: service.name,
        serviceSlug: service.slug,
        endpointUrl: service.endpointUrl,
        locale,
      }),
    [service.name, service.slug, service.endpointUrl, locale],
  );

  const tokenizedLines = useMemo(
    () => schemaJsonText.split('\n').map((line) => tokenizeJsonLine(line)),
    [schemaJsonText],
  );

  const containerPadding = variant === 'desktop' ? 'px-8 py-6' : 'px-5 py-5';

  return (
    <div className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding}`}>
      <div className="max-w-2xl space-y-6 text-[13.5px] leading-relaxed text-slate-700">
        <section className="space-y-3">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
            {t.org.quickSecurityGuideIntroTitle}
          </h2>

          <div className="space-y-2.5">
            {t.org.quickSecurityGuideSteps.map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-slate-200/85 bg-slate-50/65 px-4 py-3 space-y-1"
              >
                <p className="text-xs font-semibold text-slate-950">{step.title}</p>
                <p className="text-xs leading-relaxed text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>

          <p className="rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-950">
            {t.org.quickSecurityGuideAutoNote}
          </p>
        </section>

        <section className="pt-5 border-t border-slate-200/75 space-y-2.5 pb-2">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
            {t.org.quickSecuritySchemaJsonTitle}
          </h2>

          <div
            aria-readonly="true"
            className="rounded-2xl border border-slate-200/90 bg-slate-50/60 overflow-x-auto py-3.5 px-3 font-mono text-[12px] leading-[1.65] select-text"
          >
            <div className="min-w-max">
              {tokenizedLines.map((tokens, idx) => (
                <div
                  key={`quick-security-schema-line-${idx}`}
                  className="flex items-start px-1.5"
                >
                  <span
                    aria-hidden="true"
                    className="w-7 pr-3 text-right text-[11px] text-slate-300 select-none shrink-0 tabular-nums"
                  >
                    {idx + 1}
                  </span>
                  <pre className="whitespace-pre font-mono">
                    {tokens.length === 0 ? (
                      <span>{' '}</span>
                    ) : (
                      tokens.map((tok, tIdx) => (
                        <span
                          key={`quick-security-schema-tok-${idx}-${tIdx}`}
                          className={LIGHT_TOKEN_CLASSES[tok.type]}
                        >
                          {tok.text}
                        </span>
                      ))
                    )}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
