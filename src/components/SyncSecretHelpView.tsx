import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { getApiBaseUrl } from '../lib/apiConfig';

interface SyncSecretHelpViewProps {
  variant: 'desktop' | 'mobile';
}

export function SyncSecretHelpView({ variant }: SyncSecretHelpViewProps) {
  const { t } = useI18n();
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const origin = useMemo(() => {
    const apiBase = getApiBaseUrl();
    if (apiBase) return apiBase;
    if (typeof window !== 'undefined' && window.location.origin) {
      return window.location.origin;
    }
    return 'https://tu-dominio.com';
  }, []);

  const endpointUrl = `${origin}/api/v1/sync/pull`;
  const codeSnippet = useMemo(
    () =>
      [
        `const res = await fetch('${endpointUrl}?scope=all', {`,
        `  headers: {`,
        `    Authorization: \`Bearer \${process.env.SEARCHLINK_SYNC_SECRET}\`,`,
        `  },`,
        `});`,
        `const data = await res.json();`,
      ].join('\n'),
    [endpointUrl],
  );

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 1600);
    } catch {
      setCopiedSnippet(false);
    }
  };

  const containerPadding = variant === 'desktop' ? 'px-8 py-7' : 'px-5 py-6';

  return (
    <div className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding}`}>
      <div className="max-w-2xl space-y-6 text-[13.5px] leading-relaxed text-slate-700">
        {/* 1. Purpose */}
        <section className="space-y-1.5">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
            {t.syncSecret.helpPurposeTitle}
          </h2>
          <p>{t.syncSecret.helpPurposeBody}</p>
        </section>

        {/* 2. Difference vs Clave de conexión */}
        <section className="pt-5 border-t border-slate-200/70 space-y-1.5">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
            {t.syncSecret.helpDifferenceTitle}
          </h2>
          <p>{t.syncSecret.helpDifferenceBody}</p>
        </section>

        {/* 3. Permissions & Limits */}
        <section className="pt-5 border-t border-slate-200/70 space-y-2">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
            {t.syncSecret.helpPermissionsTitle}
          </h2>
          <ul className="space-y-1.5 text-[13px] text-slate-600 list-disc pl-5">
            {t.syncSecret.helpPermissionsItems.map((item, idx) => (
              <li key={`sync-perm-${idx}`}>{item}</li>
            ))}
          </ul>
        </section>

        {/* 4. How to connect */}
        <section className="pt-5 border-t border-slate-200/70 space-y-3">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
            {t.syncSecret.helpConnectTitle}
          </h2>
          <p>{t.syncSecret.helpConnectBody}</p>

          <div className="space-y-1.5 text-[12.5px] text-slate-600">
            <p className="break-all">
              <span className="font-medium text-slate-900">
                {t.syncSecret.helpEndpointLabel}
              </span>{' '}
              <span className="font-mono text-slate-950 select-all">
                GET {endpointUrl}
              </span>
            </p>
            <p className="break-all">
              <span className="font-medium text-slate-900">
                {t.syncSecret.helpHeaderLabel}
              </span>{' '}
              <span className="font-mono text-slate-800 select-all">
                Authorization: Bearer sl_sync_...
              </span>
            </p>
            <p className="break-all">
              <span className="font-medium text-slate-900">
                {t.syncSecret.helpScopeAllLabel}
              </span>{' '}
              <span className="font-mono text-slate-800 select-all">
                ?scope=all
              </span>
            </p>
            <p className="break-all">
              <span className="font-medium text-slate-900">
                {t.syncSecret.helpScopeSingleLabel}
              </span>{' '}
              <span className="font-mono text-slate-800 select-all">
                ?slug=tu-servicio
              </span>
            </p>
          </div>

          <div className="pt-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-900">
                {t.syncSecret.helpExampleTitle}
              </span>
              <button
                type="button"
                onClick={() => void handleCopySnippet()}
                aria-label={t.syncSecret.helpCopyExampleAria}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-950 transition-colors cursor-pointer"
              >
                {copiedSnippet ? (
                  <>
                    <Check
                      className="w-3.5 h-3.5 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span className="text-emerald-700">{t.common.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.copy}</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 overflow-x-auto font-mono text-[11.5px] leading-relaxed text-slate-800 select-all">
              <code>{codeSnippet}</code>
            </pre>
          </div>
        </section>

        {/* 5. Quick Server note */}
        <section className="pt-5 border-t border-slate-200/70 space-y-1.5 pb-2">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
            {t.syncSecret.helpQuickServerTitle}
          </h2>
          <p>{t.syncSecret.helpQuickServerBody}</p>
        </section>
      </div>
    </div>
  );
}
