import {
  createElement,
  lazy,
  type ComponentProps,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';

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

async function importWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
): Promise<{ default: T }> {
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
}

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(() => importWithRetry(importer));
}

export interface PreloadableLazyComponent<T extends ComponentType<any>> {
  Component: ComponentType<ComponentProps<T>>;
  preload: () => Promise<void>;
}

export function lazyWithPreload<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
): PreloadableLazyComponent<T> {
  let resolvedComponent: T | null = null;
  let loadPromise: Promise<{ default: T }> | null = null;

  const load = (): Promise<{ default: T }> => {
    if (resolvedComponent) {
      return Promise.resolve({ default: resolvedComponent });
    }
    if (!loadPromise) {
      loadPromise = importWithRetry(importer)
        .then((mod) => {
          resolvedComponent = mod.default;
          return mod;
        })
        .catch((err) => {
          loadPromise = null;
          throw err;
        });
    }
    return loadPromise;
  };

  const LazyInner = lazy(load);

  function PreloadableWrapper(props: ComponentProps<T>) {
    if (resolvedComponent) {
      return createElement(resolvedComponent, props);
    }
    return createElement(LazyInner, props);
  }

  return {
    Component: PreloadableWrapper,
    preload: async () => {
      try {
        await load();
      } catch {
        // ErrorBoundary / Suspense handles terminal import failure cleanly on render
      }
    },
  };
}
