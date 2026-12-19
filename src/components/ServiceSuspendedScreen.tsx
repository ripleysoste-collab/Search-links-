import { useI18n } from '../lib/i18n';
import { SearchLinkLogo } from './SearchLinkLogo';

interface ServiceSuspendedScreenProps {
  scope: 'platform' | 'route';
  onGoHome?: () => void;
}

export function ServiceSuspendedScreen({
  scope,
  onGoHome,
}: ServiceSuspendedScreenProps) {
  const { t } = useI18n();

  return (
    <div className="min-h-dvh w-full bg-white flex flex-col justify-between px-6 py-12 sm:py-16">
      {/* Upper section: prominent brand mark */}
      <header className="pt-8 sm:pt-14 pb-6 flex items-center justify-center shrink-0">
        <SearchLinkLogo size="lg" />
      </header>

      {/* Main message */}
      <main className="flex-1 flex flex-col items-center justify-center py-8">
        <div className="w-full max-w-[460px] flex flex-col items-center text-center">
          <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] text-slate-950 leading-snug text-balance">
            {t.common.serviceReviewHeading}
          </h1>

          <p className="mt-4 text-[15px] text-slate-600 leading-relaxed">
            {t.common.serviceReviewBody}
          </p>

          <p className="mt-3 text-[14px] text-slate-500 leading-relaxed">
            {t.common.serviceReviewSafeNotice}
          </p>

          {scope === 'route' && onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="mt-8 inline-flex items-center justify-center h-10 px-6 rounded-full border border-slate-200 bg-white text-[13.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.common.backHome}
            </button>
          )}
        </div>
      </main>

      {/* Quiet corporate attribution */}
      <footer className="pt-6 pb-2 flex items-center justify-center shrink-0">
        <p className="text-[12px] font-medium tracking-[-0.01em] text-slate-400">
          Search Link Corp
        </p>
      </footer>
    </div>
  );
}
