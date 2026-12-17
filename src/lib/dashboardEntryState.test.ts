import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACCOUNT_CREATED_STORAGE_KEY,
  clearAccountCreatedInBrowser,
  hasCreatedAccountInBrowser,
  markAccountCreatedInBrowser,
  shouldShowInitialBootLoader,
  shouldShowLandingDashboard,
} from './dashboardEntryState';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

test('new unauthenticated visitor on root / sees landing dashboard', () => {
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'home',
      isAuthenticated: false,
      hasBrowserAccountFlag: false,
    }),
    true,
  );
});

test('returning visitor with browser account flag enters main workspace directly', () => {
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'home',
      isAuthenticated: false,
      hasBrowserAccountFlag: true,
    }),
    false,
  );
});

test('authenticated user never sees landing dashboard even on /dashboard route', () => {
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'home',
      isAuthenticated: true,
      hasBrowserAccountFlag: true,
    }),
    false,
  );
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'dashboard',
      isAuthenticated: true,
      hasBrowserAccountFlag: true,
    }),
    false,
  );
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'dashboard',
      isAuthenticated: true,
      hasBrowserAccountFlag: false,
    }),
    false,
  );
});

test('signed-out visitor on /dashboard always sees landing dashboard', () => {
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'dashboard',
      isAuthenticated: false,
      hasBrowserAccountFlag: true,
    }),
    true,
  );
});

test('dedicated full-page routes like doc, plans, image-bank, and not-found do not get hijacked by dashboard flag', () => {
  for (const routeKind of ['doc', 'plans', 'image-bank', 'not-found'] as const) {
    assert.equal(
      shouldShowLandingDashboard({
        routeKind,
        isAuthenticated: false,
        hasBrowserAccountFlag: false,
      }),
      false,
    );
  }
});

test('unregistered visitor on /login keeps landing dashboard behind login even after page reload', () => {
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'login',
      isAuthenticated: false,
      hasBrowserAccountFlag: false,
    }),
    true,
  );
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'login',
      isAuthenticated: false,
      hasBrowserAccountFlag: true,
      fromDashboard: true,
    }),
    true,
  );
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'login',
      isAuthenticated: false,
      hasBrowserAccountFlag: true,
      fromDashboard: false,
    }),
    false,
  );
  assert.equal(
    shouldShowLandingDashboard({
      routeKind: 'login',
      isAuthenticated: true,
      hasBrowserAccountFlag: false,
      fromDashboard: true,
    }),
    false,
  );
});

test('localStorage helpers persist and clear the created-account flag cleanly', () => {
  const storage = createMemoryStorage();
  assert.equal(hasCreatedAccountInBrowser(storage), false);

  markAccountCreatedInBrowser(storage);
  assert.equal(storage.getItem(ACCOUNT_CREATED_STORAGE_KEY), '1');
  assert.equal(hasCreatedAccountInBrowser(storage), true);

  clearAccountCreatedInBrowser(storage);
  assert.equal(storage.getItem(ACCOUNT_CREATED_STORAGE_KEY), null);
  assert.equal(hasCreatedAccountInBrowser(storage), false);
});

test('initial boot loader is skipped for newcomer home, dashboard, and /login routes without OAuth tokens', () => {
  assert.equal(
    shouldShowInitialBootLoader({
      routeKind: 'dashboard',
      hasBrowserAccountFlag: false,
      hasOAuthCallbackInUrl: false,
    }),
    false,
  );
  assert.equal(
    shouldShowInitialBootLoader({
      routeKind: 'login',
      hasBrowserAccountFlag: false,
      hasOAuthCallbackInUrl: false,
    }),
    false,
  );
  assert.equal(
    shouldShowInitialBootLoader({
      routeKind: 'home',
      hasBrowserAccountFlag: false,
      hasOAuthCallbackInUrl: false,
    }),
    false,
  );
  assert.equal(
    shouldShowInitialBootLoader({
      routeKind: 'home',
      hasBrowserAccountFlag: true,
      hasOAuthCallbackInUrl: false,
    }),
    true,
  );
  assert.equal(
    shouldShowInitialBootLoader({
      routeKind: 'login',
      hasBrowserAccountFlag: false,
      hasOAuthCallbackInUrl: true,
    }),
    true,
  );
  for (const publicRoute of [
    'plans',
    'plan-detail',
    'doc',
    'image-bank',
    'not-found',
  ] as const) {
    assert.equal(
      shouldShowInitialBootLoader({
        routeKind: publicRoute,
        hasBrowserAccountFlag: true,
        hasOAuthCallbackInUrl: false,
      }),
      false,
    );
  }
});
