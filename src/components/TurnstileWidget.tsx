import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { preloadTurnstileScript } from '../lib/turnstileClient';

interface TurnstileWidgetProps {
  siteKey: string;
  action?: string;
  language?: string;
  theme?: 'light' | 'dark' | 'auto';
  resetKey?: number;
  loadingLabel?: string;
  onToken: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
}

export function TurnstileWidget({
  siteKey,
  action,
  language = 'es',
  theme = 'light',
  resetKey = 0,
  loadingLabel,
  onToken,
  onError,
  onExpire,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const lastResetKeyRef = useRef<number>(resetKey);
  const [isReady, setIsReady] = useState(() =>
    typeof window !== 'undefined' &&
    Boolean(window.turnstile && typeof window.turnstile.render === 'function'),
  );
  const [remountTick, setRemountTick] = useState(0);

  const onTokenRef = useRef(onToken);
  const onErrorRef = useRef(onError);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onTokenRef.current = onToken;
    onErrorRef.current = onError;
    onExpireRef.current = onExpire;
  }, [onToken, onError, onExpire]);

  useEffect(() => {
    if (!siteKey) return;
    let active = true;
    let rafId: number | null = null;

    if (!window.turnstile || typeof window.turnstile.render !== 'function') {
      setIsReady(false);
    }

    void preloadTurnstileScript()
      .then((turnstile) => {
        if (!active || !containerRef.current) return;
        rafId = window.requestAnimationFrame(() => {
          if (!active || !containerRef.current) return;
          try {
            containerRef.current.innerHTML = '';
            const widgetId = turnstile.render(containerRef.current, {
              sitekey: siteKey,
              action,
              theme,
              size: 'flexible',
              language,
              callback: (token: string) => {
                if (active) {
                  onTokenRef.current(token);
                }
              },
              'error-callback': () => {
                if (active) {
                  onErrorRef.current?.();
                }
              },
              'expired-callback': () => {
                if (active) {
                  onExpireRef.current?.();
                }
              },
              'timeout-callback': () => {
                if (active) {
                  onExpireRef.current?.();
                }
              },
            });
            widgetIdRef.current = widgetId;
            lastResetKeyRef.current = resetKey;
            setIsReady(true);
          } catch {
            if (active) {
              setIsReady(false);
              onErrorRef.current?.();
            }
          }
        });
      })
      .catch(() => {
        if (active) {
          setIsReady(false);
          onErrorRef.current?.();
        }
      });

    return () => {
      active = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      const widgetId = widgetIdRef.current;
      widgetIdRef.current = null;
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // Ignore widget teardown errors
        }
      }
    };
  }, [siteKey, action, theme, language, remountTick]);

  useEffect(() => {
    if (resetKey === lastResetKeyRef.current) return;
    lastResetKeyRef.current = resetKey;
    const widgetId = widgetIdRef.current;
    if (widgetId && window.turnstile) {
      try {
        window.turnstile.reset(widgetId);
        return;
      } catch {
        // Fall through to clean remount
      }
    }
    setRemountTick((prev) => prev + 1);
  }, [resetKey]);

  return (
    <div className="relative w-full min-h-[65px] flex items-center justify-center">
      {!isReady && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-[11px] text-slate-500"
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" aria-hidden="true" />
          {loadingLabel && <span>{loadingLabel}</span>}
        </div>
      )}
      <div
        ref={containerRef}
        className={`w-full min-h-[65px] flex justify-center transition-opacity duration-150 ${
          isReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
