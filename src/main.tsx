import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { I18nProvider } from './lib/i18n.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    try {
      const storageKey = 'botvex_chunk_preload_reload_at';
      const lastReloadAt = Number(window.sessionStorage.getItem(storageKey) || '0');
      const now = Date.now();
      if (!Number.isFinite(lastReloadAt) || now - lastReloadAt > 15_000) {
        event.preventDefault();
        window.sessionStorage.setItem(storageKey, String(now));
        window.location.reload();
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  });
}

const hasOAuthPayload =
  typeof window !== 'undefined' &&
  Boolean(window.opener && window.opener !== window) &&
  (window.location.hash.includes('access_token=') ||
    window.location.hash.includes('error=') ||
    window.location.search.includes('code=') ||
    window.location.search.includes('error='));

if (hasOAuthPayload) {
  const payload = {
    type: 'SEARCHLINK_OAUTH_RESULT',
    hash: window.location.hash || '',
    search: window.location.search || '',
  };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('searchlink-oauth');
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore channel errors
  }
  try {
    window.opener?.postMessage(payload, window.location.origin);
  } catch {
    // Ignore origin-scoped errors
  }
  window.close();
} else {
  createRoot(document.getElementById('root')!).render(
    <AppErrorBoundary>
      <I18nProvider>
        <App />
      </I18nProvider>
    </AppErrorBoundary>,
  );
}
