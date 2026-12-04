import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../lib/i18n';

interface BrowserEndpointJsonViewProps {
  data: unknown;
  onGoHome: () => void;
}

export function BrowserEndpointJsonView({
  data,
  onGoHome,
}: BrowserEndpointJsonViewProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const formattedJson = JSON.stringify(data, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <main className="relative min-h-dvh w-full bg-[#f4fbf7] lg:bg-white text-slate-900 overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 lg:hidden"
        style={{
          background:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 py-4 sm:py-6 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white/90 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            {t.common.backHome}
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? t.common.copied : t.common.copy}</span>
          </button>
        </div>

        <pre className="w-full overflow-x-auto rounded-2xl border border-slate-200/90 bg-white/95 p-4 sm:p-5 text-xs sm:text-[13px] leading-relaxed font-mono text-slate-800 shadow-xs">
          {formattedJson}
        </pre>
      </div>
    </main>
  );
}
