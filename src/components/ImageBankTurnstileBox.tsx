import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { TurnstileWidget } from './TurnstileWidget';

interface ImageBankTurnstileBoxProps {
  open: boolean;
  siteKey: string;
  isSignedIn: boolean;
  isVerifying: boolean;
  error: string | null;
  resetKey: number;
  variant?: 'desktop' | 'mobile';
  onToken: (token: string) => void;
  onWidgetError: () => void;
  onRetry: () => void;
  onCancel: () => void;
}

export function ImageBankTurnstileBox({
  open,
  siteKey,
  isSignedIn,
  isVerifying,
  error,
  resetKey,
  variant = 'desktop',
  onToken,
  onWidgetError,
  onRetry,
  onCancel,
}: ImageBankTurnstileBoxProps) {
  const { t, locale } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {open && siteKey && (
        <motion.div
          key="image-bank-turnstile-box"
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className={
            variant === 'desktop'
              ? 'rounded-2xl bg-white/95 backdrop-blur-md border border-white/90 px-4 py-3.5 shadow-[0_12px_32px_-10px_rgba(0,0,0,0.38)]'
              : 'mx-auto w-full max-w-md rounded-2xl bg-white/92 backdrop-blur-md border border-slate-200/90 px-4 py-3.5 shadow-[0_12px_30px_-10px_rgba(15,23,42,0.16)] text-left'
          }
        >
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <ShieldCheck
                className="w-4 h-4 text-slate-900 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-950 leading-tight">
                  {t.imageBank.turnstileTitle}
                </p>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  {isSignedIn
                    ? t.imageBank.turnstileUserHint
                    : t.imageBank.turnstileGuestHint}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-900 px-1.5 py-0.5 rounded transition-colors cursor-pointer shrink-0"
            >
              {t.imageBank.turnstileCancelButton}
            </button>
          </div>

          {error ? (
            <div className="space-y-2.5 py-1">
              <p role="alert" className="text-xs font-medium text-rose-600 leading-snug">
                {error}
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.imageBank.turnstileRetryButton}</span>
              </button>
            </div>
          ) : (
            <div>
              <TurnstileWidget
                siteKey={siteKey}
                action="image_bank"
                language={locale}
                resetKey={resetKey}
                loadingLabel={t.imageBank.turnstileLoadingLabel}
                onToken={onToken}
                onError={onWidgetError}
                onExpire={onWidgetError}
              />
              {isVerifying && (
                <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>{t.imageBank.turnstileVerifyingLabel}</span>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
