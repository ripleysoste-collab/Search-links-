import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

const RETRY_DELAYS_MS = [700, 1800, 3500] as const;
const MAX_REMEMBERED_URLS = 600;

const rememberedLoadedUrls = new Set<string>();
const urlLoadListeners = new Map<string, Set<() => void>>();

export function isCatalogImageUrlLoaded(rawUrl: string): boolean {
  return Boolean(rawUrl && rememberedLoadedUrls.has(rawUrl));
}

export function markCatalogImageUrlLoaded(rawUrl: string): void {
  if (!rawUrl) return;
  if (!rememberedLoadedUrls.has(rawUrl)) {
    if (rememberedLoadedUrls.size >= MAX_REMEMBERED_URLS) {
      const oldest = rememberedLoadedUrls.values().next().value;
      if (typeof oldest === 'string') {
        rememberedLoadedUrls.delete(oldest);
      }
    }
    rememberedLoadedUrls.add(rawUrl);
  }
  const listeners = urlLoadListeners.get(rawUrl);
  if (listeners) {
    listeners.forEach((cb) => cb());
  }
}

export function appendImageRetryParam(rawUrl: string, attempt: number): string {
  if (!rawUrl || attempt <= 0) return rawUrl;
  // Append cache-busting retry param only on our internal image proxy URLs
  // so external CDN signed URLs aren't invalidated by unexpected query parameters.
  if (!rawUrl.includes('/api/image-proxy')) {
    return rawUrl;
  }
  const sep = rawUrl.includes('?') ? '&' : '?';
  return `${rawUrl}${sep}_r=${attempt}`;
}

export interface ResilientCatalogImageProps {
  src: string;
  alt: string;
  className?: string;
  placeholderClassName?: string;
  iconClassName?: string;
  spinnerClassName?: string;
  hideSpinner?: boolean;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  draggable?: boolean;
  onLoadSuccess?: () => void;
  onPermanentError?: () => void;
}

export function ResilientCatalogImage({
  src,
  alt,
  className = 'w-full h-full object-cover select-none',
  placeholderClassName = 'w-full h-full flex items-center justify-center bg-slate-900/[0.06] text-slate-400',
  iconClassName = 'w-4 h-4',
  spinnerClassName = 'w-4 h-4 border-2 border-slate-300/80 border-t-blue-500',
  hideSpinner = false,
  loading = 'eager',
  decoding = 'async',
  draggable = false,
  onLoadSuccess,
  onPermanentError,
}: ResilientCatalogImageProps) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(() => isCatalogImageUrlLoaded(src));
  const [exhausted, setExhausted] = useState(false);
  const retryTimerRef = useRef<number | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onLoadSuccessRef = useRef(onLoadSuccess);
  const onPermanentErrorRef = useRef(onPermanentError);
  onLoadSuccessRef.current = onLoadSuccess;
  onPermanentErrorRef.current = onPermanentError;

  useEffect(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    const alreadyCached = isCatalogImageUrlLoaded(src);
    setAttempt(0);
    setLoaded(alreadyCached);
    setExhausted(false);

    if (alreadyCached) {
      onLoadSuccessRef.current?.();
      return;
    }

    if (!src) return;

    let listeners = urlLoadListeners.get(src);
    if (!listeners) {
      listeners = new Set();
      urlLoadListeners.set(src, listeners);
    }
    const handleRemoteLoaded = () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      setLoaded(true);
      setExhausted(false);
      onLoadSuccessRef.current?.();
    };
    listeners.add(handleRemoteLoaded);

    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      markCatalogImageUrlLoaded(src);
    }

    return () => {
      listeners?.delete(handleRemoteLoaded);
      if (listeners && listeners.size === 0) {
        urlLoadListeners.delete(src);
      }
    };
  }, [src]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, []);

  const resolvedSrc = useMemo(() => {
    if (!src) return '';
    return appendImageRetryParam(src, attempt);
  }, [src, attempt]);

  if (!src || exhausted) {
    return (
      <div className={placeholderClassName}>
        <ImageIcon className={iconClassName} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-100/90 flex items-center justify-center"
        >
          {!hideSpinner && (
            <span
              className={`${spinnerClassName} rounded-full animate-spin`}
            />
          )}
        </div>
      )}
      <img
        ref={imgRef}
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={loading}
        decoding={decoding}
        draggable={draggable}
        onLoad={() => {
          if (retryTimerRef.current !== null) {
            window.clearTimeout(retryTimerRef.current);
            retryTimerRef.current = null;
          }
          markCatalogImageUrlLoaded(src);
          setLoaded(true);
          setExhausted(false);
          onLoadSuccessRef.current?.();
        }}
        onError={() => {
          if (isCatalogImageUrlLoaded(src)) {
            setLoaded(true);
            setExhausted(false);
            return;
          }
          setLoaded(false);
          if (attempt < RETRY_DELAYS_MS.length) {
            const delay = RETRY_DELAYS_MS[attempt] ?? 1800;
            if (retryTimerRef.current !== null) {
              window.clearTimeout(retryTimerRef.current);
            }
            const nextAttempt = attempt + 1;
            retryTimerRef.current = window.setTimeout(() => {
              retryTimerRef.current = null;
              setAttempt(nextAttempt);
            }, delay);
            return;
          }
          setExhausted(true);
          onPermanentErrorRef.current?.();
        }}
        className={`${className} transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
