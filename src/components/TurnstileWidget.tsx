import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact' | 'flexible';
  language?: string;
  callback?: (token: string) => void;
  'error-callback'?: (errorCode?: string) => void;
  'expired-callback'?: () => void;
  'timeout-callback'?: () => void;
}

interface TurnstileGlobal {
  ready?: (callback: () => void) => void;
  render: (
    container: HTMLElement,
    options: TurnstileRenderOptions,
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileGlobal;
  }
}

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptLoaderPromise: Promise<TurnstileGlobal> | null = null;

function loadTurnstileScript(): Promise<TurnstileGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available'));
  }
  if (window.turnstile && typeof window.turnstile.render === 'function') {
    return Promise.resolve(window.turnstile);
  }
  if (scriptLoaderPromise) {
    return scriptLoaderPromise;
  }

  scriptLoaderPromise = new Promise<TurnstileGlobal>((resolve, reject) => {
    const finishReady = () => {
      const api = window.turnstile;
      if (!api) {
        scriptLoaderPromise = null;
        reject(new Error('Turnstile API failed to initialize'));
        return;
      }
      if (typeof api.ready === 'function') {
        api.ready(() => resolve(api));
      } else {
        resolve(api);
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-searchlink-turnstile="true"]',
    );
    if (existing) {
      if (window.turnstile) {
        finishReady();
        return;
      }
      existing.addEventListener('load', finishReady, { once: true });
      existing.addEventListener(
        'error',
        () => {
          scriptLoaderPromise = null;
          reject(new Error('Turnstile script failed to load'));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-searchlink-turnstile', 'true');
    script.onload = finishReady;
    script.onerror = () => {
      scriptLoaderPromise = null;
      reject(new Error('Turnstile script failed to load'));
    };
    document.head.appendChild(script);
  });

  return scriptLoaderPromise;
}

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
  const [isReady, setIsReady] = useState(false);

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
    setIsReady(false);

    void loadTurnstileScript()
      .then((turnstile) => {
        if (!active || !containerRef.current) return;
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
      })
      .catch(() => {
        if (active) {
          onErrorRef.current?.();
        }
      });

    return () => {
      active = false;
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
  }, [siteKey, action, theme, language]);

  useEffect(() => {
    if (resetKey === lastResetKeyRef.current) return;
    lastResetKeyRef.current = resetKey;
    const widgetId = widgetIdRef.current;
    if (widgetId && window.turnstile) {
      try {
        window.turnstile.reset(widgetId);
      } catch {
        // Ignore reset error
      }
    }
  }, [resetKey]);

  return (
    <div className="relative w-full min-h-[68px] flex flex-col items-center justify-center">
      {!isReady && (
        <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-slate-400" aria-hidden="true" />
          {loadingLabel && <span>{loadingLabel}</span>}
        </div>
      )}
      <div
        ref={containerRef}
        className={`w-full flex justify-center overflow-hidden ${isReady ? 'opacity-100' : 'opacity-0 h-0 pointer-events-none'}`}
      />
    </div>
  );
}
