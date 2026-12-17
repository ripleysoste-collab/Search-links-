import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RETRY_DELAYS_MS = [250, 650];

function isTransientChunkError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  const normalized = message.toLowerCase();
  return (
    normalized.includes('failed to fetch dynamically imported module') ||
    normalized.includes('error loading dynamically imported module') ||
    normalized.includes('importing a module script failed') ||
    normalized.includes('loading chunk') ||
    normalized.includes('chunkloaderror') ||
    normalized.includes('outdated optimize dep') ||
    normalized.includes('networkerror') ||
    normalized.includes('load failed')
  );
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (
          typeof window === 'undefined' ||
          attempt >= RETRY_DELAYS_MS.length ||
          !isTransientChunkError(err)
        ) {
          throw err;
        }
        await waitMs(RETRY_DELAYS_MS[attempt] ?? 400);
      }
    }
    throw lastError;
  });
}
