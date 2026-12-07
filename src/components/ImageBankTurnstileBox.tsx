import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Loader2 } from 'lucide-react';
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

  const isDesktop = variant === 'desktop';
  const captionClass = isDesktop
    ? 'text-[11px] font-medium leading-snug text-white/90 drop-shadow-[0_1px_5px_rgba(0,0,0,0.95)] text-center'
    : 'text-[11px] sm:text-xs font-medium leading-snug text-slate-600 text-center';
  const errorClass = isDesktop
    ? 'text-[11px] font-medium leading-snug text-red-300 drop-shadow-[0_1px_5px_rgba(0,0,0,0.95)] text-center'
    : 'text-[11px] sm:text-xs font-medium leading-snug text-red-600 text-center';
  const linkClass = isDesktop
    ? 'text-[11px] font-medium text-white/85 hover:text-white underline underline-offset-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] cursor-pointer'
    : 'text-[11px] font-medium text-slate-600 hover:text-slate-950 underline underline-offset-2 cursor-pointer';

  return (
    <AnimatePresence initial={false}>
      {open && siteKey && (
        <motion.div
          key="image-bank-turnstile-box"
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[360px] flex flex-col items-center gap-1.5 py-1"
        >
          {!error && (
            <div className="w-full">
              <TurnstileWidget
                siteKey={siteKey}
                action="image_bank"
                language={locale}
                theme="light"
                resetKey={resetKey}
                loadingLabel={t.imageBank.turnstileLoadingLabel}
                onToken={onToken}
                onError={onWidgetError}
                onExpire={onWidgetError}
              />
            </div>
          )}

          {error ? (
            <div className="flex flex-col items-center gap-1.5 py-1">
              <p role="alert" className={errorClass}>
                {error}
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onRetry}
                  className={linkClass}
                >
                  {t.imageBank.turnstileRetryButton}
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className={linkClass}
                >
                  {t.imageBank.turnstileCancelButton}
                </button>
              </div>
            </div>
          ) : isVerifying ? (
            <div className={`flex items-center justify-center gap-1.5 ${captionClass}`}>
              <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
              <span>{t.imageBank.turnstileVerifyingLabel}</span>
            </div>
          ) : (
            <p className={captionClass}>
              {isSignedIn
                ? t.imageBank.turnstileUserHint
                : t.imageBank.turnstileGuestHint}{' '}
              <button
                type="button"
                onClick={onCancel}
                className={linkClass}
              >
                {t.imageBank.turnstileCancelButton}
              </button>
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
