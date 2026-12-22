import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACCOUNT_CREATED_STORAGE_KEY,
  clearAccountCreatedInBrowser,
  computeQuotaRetryDelayMs,
  hasCreatedAccountInBrowser,
  isBootReadyForReveal,
  isRetryableQuotaStatus,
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

test('initial boot loader stays active across all routes so runtime suspensions and lazy chunks settle with zero flicker', () => {
  for (const routeKind of [
    'home',
    'dashboard',
    'login',
    'plans',
    'plan-detail',
    'doc',
    'image-bank',
    'not-found',
  ] as const) {
    assert.equal(
      shouldShowInitialBootLoader({
        routeKind,
        hasBrowserAccountFlag: false,
        hasOAuthCallbackInUrl: false,
      }),
      true,
    );
    assert.equal(
      shouldShowInitialBootLoader({
        routeKind,
        hasBrowserAccountFlag: true,
        hasOAuthCallbackInUrl: false,
      }),
      true,
    );
  }
});

test('isBootReadyForReveal remains false until runtime suspension status, auth, recovery, and chunk boot finish', () => {
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: false,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
    }),
    false,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: false,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
    }),
    false,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: true,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
    }),
    false,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: true,
      isCheckingWelcomeSurvey: false,
    }),
    false,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: true,
    }),
    false,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
    }),
    true,
  );
});

test('isBootReadyForReveal holds loader for authenticated users until plan tier is confirmed and no sync error exists', () => {
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
      isAuthenticated: true,
      isPlanTierResolved: false,
    }),
    false,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
      isAuthenticated: true,
      isPlanTierResolved: true,
      hasBootSyncError: true,
    }),
    false,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
      isAuthenticated: true,
      isPlanTierResolved: true,
      hasBootSyncError: false,
    }),
    true,
  );
  assert.equal(
    isBootReadyForReveal({
      isRuntimeStatusResolved: true,
      isAuthResolved: true,
      isRecoveryChecking: false,
      isRouteBootLoading: false,
      isCheckingWelcomeSurvey: false,
      isAuthenticated: false,
      isPlanTierResolved: false,
    }),
    true,
  );
});

test('quota retry helpers classify transient failures and bound backoff delays', () => {
  assert.equal(isRetryableQuotaStatus(null), true);
  assert.equal(isRetryableQuotaStatus(401), true);
  assert.equal(isRetryableQuotaStatus(408), true);
  assert.equal(isRetryableQuotaStatus(429), true);
  assert.equal(isRetryableQuotaStatus(500), true);
  assert.equal(isRetryableQuotaStatus(503), true);
  assert.equal(isRetryableQuotaStatus(400), false);
  assert.equal(isRetryableQuotaStatus(403), false);
  assert.equal(isRetryableQuotaStatus(404), false);

  assert.equal(computeQuotaRetryDelayMs(0, 450), 450);
  assert.equal(computeQuotaRetryDelayMs(1, 450), 900);
  assert.equal(computeQuotaRetryDelayMs(2, 450), 1800);
  assert.equal(computeQuotaRetryDelayMs(5, 450), 2400);
});
