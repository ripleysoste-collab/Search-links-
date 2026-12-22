import type { AppRoute } from './appRoutes';

export const ACCOUNT_CREATED_STORAGE_KEY = 'botvex_account_created_v1';

type StorageReader = Pick<Storage, 'getItem'> | null | undefined;
type StorageWriter = Pick<Storage, 'setItem'> | null | undefined;
type StorageRemover = Pick<Storage, 'removeItem'> | null | undefined;

function getBrowserLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function hasCreatedAccountInBrowser(storage?: StorageReader): boolean {
  const target = storage === undefined ? getBrowserLocalStorage() : storage;
  if (!target) return false;
  try {
    return target.getItem(ACCOUNT_CREATED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAccountCreatedInBrowser(storage?: StorageWriter): void {
  const target = storage === undefined ? getBrowserLocalStorage() : storage;
  if (!target) return;
  try {
    target.setItem(ACCOUNT_CREATED_STORAGE_KEY, '1');
  } catch {
    // Ignore storage write errors (e.g. private mode quota)
  }
}

export function clearAccountCreatedInBrowser(storage?: StorageRemover): void {
  const target = storage === undefined ? getBrowserLocalStorage() : storage;
  if (!target) return;
  try {
    target.removeItem(ACCOUNT_CREATED_STORAGE_KEY);
  } catch {
    // Ignore storage remove errors
  }
}

export function shouldShowLandingDashboard({
  routeKind,
  isAuthenticated,
  hasBrowserAccountFlag,
  fromDashboard = false,
}: {
  routeKind: AppRoute['kind'];
  isAuthenticated: boolean;
  hasBrowserAccountFlag: boolean;
  fromDashboard?: boolean;
}): boolean {
  if (isAuthenticated) {
    return false;
  }
  if (routeKind === 'dashboard') {
    return true;
  }
  if (routeKind === 'login') {
    return !hasBrowserAccountFlag || fromDashboard;
  }
  if (routeKind === 'home') {
    return !hasBrowserAccountFlag;
  }
  return false;
}

export function shouldShowInitialBootLoader({
  routeKind,
  hasBrowserAccountFlag,
  hasOAuthCallbackInUrl = false,
}: {
  routeKind: AppRoute['kind'];
  hasBrowserAccountFlag: boolean;
  hasOAuthCallbackInUrl?: boolean;
}): boolean {
  void routeKind;
  void hasBrowserAccountFlag;
  void hasOAuthCallbackInUrl;
  return true;
}

export function isBootReadyForReveal({
  isRuntimeStatusResolved,
  isAuthResolved,
  isRecoveryChecking,
  isRouteBootLoading,
  isCheckingWelcomeSurvey,
  isAuthenticated = false,
  isPlanTierResolved = true,
  hasBootSyncError = false,
}: {
  isRuntimeStatusResolved: boolean;
  isAuthResolved: boolean;
  isRecoveryChecking: boolean;
  isRouteBootLoading: boolean;
  isCheckingWelcomeSurvey: boolean;
  isAuthenticated?: boolean;
  isPlanTierResolved?: boolean;
  hasBootSyncError?: boolean;
}): boolean {
  if (hasBootSyncError) {
    return false;
  }
  if (isAuthenticated && !isPlanTierResolved) {
    return false;
  }
  return (
    isRuntimeStatusResolved &&
    isAuthResolved &&
    !isRecoveryChecking &&
    !isRouteBootLoading &&
    !isCheckingWelcomeSurvey
  );
}

export function isRetryableQuotaStatus(status: number | null): boolean {
  if (status === null) return true;
  return status === 401 || status === 408 || status === 429 || status >= 500;
}

export function computeQuotaRetryDelayMs(
  attemptIndex: number,
  baseDelayMs = 450,
): number {
  const safeAttempt = Math.max(0, Math.floor(attemptIndex));
  return Math.min(2400, baseDelayMs * Math.pow(2, safeAttempt));
}
