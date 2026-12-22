import { useI18n } from '../lib/i18n';

interface HttpStatusViewProps {
  status: 403 | 404 | 503;
  suspendMessage?: string;
  onGoHome: () => void;
}

export function HttpStatusView({
  status,
  suspendMessage,
  onGoHome,
}: HttpStatusViewProps) {
  const { t } = useI18n();

  const title =
    status === 403
      ? t.common.forbiddenTitle
      : status === 503
        ? t.common.suspendedTitle
        : t.common.notFoundTitle;

  const cleanSuspendMessage =
    status === 503 && typeof suspendMessage === 'string'
      ? suspendMessage.trim()
      : '';

  return (
    <main className="relative min-h-dvh w-full bg-white flex items-center justify-center px-6 py-12 overflow-x-hidden">

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center text-center">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-2.5 text-6xl sm:text-7xl lg:text-8xl font-bold tracking-tight text-slate-900 tabular-nums leading-none">
          {status}
        </p>
        {cleanSuspendMessage ? (
          <p className="mt-5 max-w-md text-sm sm:text-base text-slate-600 leading-relaxed">
            {cleanSuspendMessage}
          </p>
        ) : null}
        <button
          type="button"
          onClick={onGoHome}
          className="mt-8 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white/90 lg:bg-slate-50 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
        >
          {t.common.backHome}
        </button>
      </div>
    </main>
  );
}
