import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

const RETRY_DELAYS_MS = [700, 1800, 3500] as const;

function appendRetryAttemptParam(rawUrl: string, attempt: number): string {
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
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  draggable?: boolean;
  onPermanentError?: () => void;
}

export function ResilientCatalogImage({
  src,
  alt,
  className = 'w-full h-full object-cover select-none',
  placeholderClassName = 'w-full h-full flex items-center justify-center bg-slate-900/[0.06] text-slate-400',
  iconClassName = 'w-4 h-4',
  loading = 'eager',
  decoding = 'async',
  draggable = false,
  onPermanentError,
}: ResilientCatalogImageProps) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const retryTimerRef = useRef<number | null>(null);
  const onPermanentErrorRef = useRef(onPermanentError);
  onPermanentErrorRef.current = onPermanentError;

  useEffect(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setAttempt(0);
    setLoaded(false);
    setExhausted(false);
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
    return appendRetryAttemptParam(src, attempt);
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
          className="absolute inset-0 bg-slate-100/90 animate-pulse"
        />
      )}
      <img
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
          setLoaded(true);
          setExhausted(false);
        }}
        onError={() => {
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
