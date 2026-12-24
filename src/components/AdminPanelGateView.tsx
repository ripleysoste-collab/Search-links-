import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
} from 'react';
import {
  Ban,
  Eye,
  EyeOff,
  FileArchive,
  FlaskConical,
  Loader2,
  Lock,
  PauseCircle,
  RotateCcw,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import {
  applyPanelModerationRequest,
  fetchPanelGateStatus,
  fetchPanelUserDetailRequest,
  fetchPanelUsersRequest,
  fetchPanelVaultStatus,
  lockPanelGateRequest,
  unlockPanelGateRequest,
  unlockPanelVaultRequest,
  verifyPanelGateRequest,
  type PanelGateStatusData,
  type PanelModerationAction,
  type PanelUserDetail,
  type PanelUserSummaryItem,
  type PanelVaultStatusData,
} from '../lib/panelGateClient';
import { AdminAiTestsPanel } from './AdminAiTestsPanel';
import { AdminCorporatePausesPanel } from './AdminCorporatePausesPanel';
import { AdminFileBranchPanel } from './AdminFileBranchPanel';
import { AdminProcessedAccountsPanel } from './AdminProcessedAccountsPanel';
import { AdminRefundsPanel } from './AdminRefundsPanel';
import { AdminSuspendedServicesPanel } from './AdminSuspendedServicesPanel';
import { AdminUsersPanel } from './AdminUsersPanel';
import { SearchLinkLogo } from './SearchLinkLogo';
import type { CorporatePausesState } from '../../lib/corporatePausesShared';
import type { SuspendedServiceEntry } from '../../lib/suspendedServicesShared';

interface AdminPanelGateViewProps {
  open: boolean;
  userEmail: string;
  onClose: () => void;
  onPausesChanged?: (pauses: CorporatePausesState) => void;
  onSuspendedServicesChanged?: (items: SuspendedServiceEntry[]) => void;
}

const VAULT_KEY_LENGTH = 15;

function formatLockDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe >= 3600) {
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AdminPanelGateView({
  open,
  userEmail,
  onClose,
  onPausesChanged,
  onSuspendedServicesChanged,
}: AdminPanelGateViewProps) {
  // Both session tokens live strictly in memory (never storage, cookies, or URL).
  const [gateToken, setGateToken] = useState<string | null>(null);
  const [gateExpiresAtMs, setGateExpiresAtMs] = useState<number>(0);
  const [vaultToken, setVaultToken] = useState<string | null>(null);
  const [vaultExpiresAtMs, setVaultExpiresAtMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [statusLoading, setStatusLoading] = useState(true);
  const [gateStatus, setGateStatus] = useState<PanelGateStatusData | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lockoutRemainingSec, setLockoutRemainingSec] = useState(0);

  // Stage 2: inner 15-character key gate inside the Admin workspace.
  const [vaultLoading, setVaultLoading] = useState(false);
  const [vaultStatus, setVaultStatus] = useState<PanelVaultStatusData | null>(null);
  const [vaultKey, setVaultKey] = useState('');
  const [vaultChecking, setVaultChecking] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultLockRemainingSec, setVaultLockRemainingSec] = useState(0);
  const [vaultIs24hLock, setVaultIs24hLock] = useState(false);
  const vaultSubmittingRef = useRef(false);
  const vaultInputRef = useRef<HTMLInputElement>(null);

  // Stage 3: Oficinas Administrativas — Cuentas procesadas, Ver usuarios, Reembolsos, Pausas corporativas, Servicios suspendidos & Pruebas IA
  const [activeSection, setActiveSection] = useState<
    'none' | 'processed' | 'users' | 'refunds' | 'pauses' | 'suspended' | 'ai_tests' | 'files'
  >('none');
  const [users, setUsers] = useState<PanelUserSummaryItem[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPerPage, setUsersPerPage] = useState(15);
  const [usersTotal, setUsersTotal] = useState<number | null>(null);
  const [usersHasMore, setUsersHasMore] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [moderationBusyUserId, setModerationBusyUserId] = useState<string | null>(null);
  const [moderationActionError, setModerationActionError] = useState<string | null>(null);
  const [moderationActionNotice, setModerationActionNotice] = useState<string | null>(null);
  const [selectedUserDetail, setSelectedUserDetail] = useState<PanelUserDetail | null>(null);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userDetailError, setUserDetailError] = useState<string | null>(null);
  const usersRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);

  const resetUserDetailState = useCallback(() => {
    detailRequestIdRef.current += 1;
    setSelectedUserDetail(null);
    setUserDetailLoading(false);
    setUserDetailError(null);
  }, []);

  const resetUsersState = useCallback(() => {
    usersRequestIdRef.current += 1;
    setActiveSection('none');
    setUsers([]);
    setUsersPage(1);
    setUsersPerPage(15);
    setUsersTotal(null);
    setUsersHasMore(false);
    setUsersLoading(false);
    setUsersError(null);
    setModerationBusyUserId(null);
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
  }, [resetUserDetailState]);

  const clearAllSessions = useCallback(() => {
    setGateToken(null);
    setGateExpiresAtMs(0);
    setVaultToken(null);
    setVaultExpiresAtMs(0);
    setPassword('');
    setTotpCode('');
    setVaultKey('');
    setVaultStatus(null);
    setVaultError(null);
    setVaultLockRemainingSec(0);
    setVaultIs24hLock(false);
    resetUsersState();
  }, [resetUsersState]);

  const loadGateStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    const res = await fetchPanelGateStatus(null);
    if (!res.ok) {
      setStatusError(res.error);
      setGateStatus(null);
      setStatusLoading(false);
      if (res.status === 401 || res.status === 403) {
        clearAllSessions();
      }
      return;
    }

    setGateStatus(res.data);
    setLockoutRemainingSec(res.data.locked ? res.data.retryAfterSeconds : 0);
    setStatusLoading(false);
  }, [clearAllSessions]);

  const loadVaultStatus = useCallback(
    async (activeGateToken: string, options?: { preserveError?: boolean }) => {
      setVaultLoading(true);
      if (!options?.preserveError) {
        setVaultError(null);
      }
      const res = await fetchPanelVaultStatus(activeGateToken, null);
      if (!res.ok) {
        if (res.code === 'GATE_EXPIRED' || res.status === 401 || res.status === 403) {
          clearAllSessions();
          setFormError(res.error);
          void loadGateStatus();
          return;
        }
        setVaultError(res.error);
        setVaultLoading(false);
        return;
      }

      setVaultStatus(res.data);
      setVaultLockRemainingSec(res.data.locked ? res.data.retryAfterSeconds : 0);
      setVaultIs24hLock(res.data.is24hLock);
      setVaultLoading(false);
    },
    [clearAllSessions, loadGateStatus],
  );

  useEffect(() => {
    if (!open) return;
    void loadGateStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Focus the single vault key input automatically when Stage 2 appears.
  useEffect(() => {
    if (!open || !gateToken || vaultToken || vaultLoading) return;
    if (vaultLockRemainingSec > 0 || vaultStatus?.configured === false) return;
    const t = window.setTimeout(() => {
      vaultInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(t);
  }, [open, gateToken, vaultToken, vaultLoading, vaultLockRemainingSec, vaultStatus]);

  // Shared countdown tick for session expiration and lockout timers.
  useEffect(() => {
    if (!open) return;
    const needsTick =
      Boolean(gateToken && gateExpiresAtMs > 0) ||
      Boolean(vaultToken && vaultExpiresAtMs > 0) ||
      lockoutRemainingSec > 0 ||
      vaultLockRemainingSec > 0;
    if (!needsTick) return;

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (gateToken && gateExpiresAtMs > 0 && current >= gateExpiresAtMs) {
        clearAllSessions();
        setFormError('Sesión expirada.');
        void loadGateStatus();
        return;
      }
      if (vaultToken && vaultExpiresAtMs > 0 && current >= vaultExpiresAtMs) {
        setVaultToken(null);
        setVaultExpiresAtMs(0);
        setVaultKey('');
        resetUsersState();
        setVaultError('Sesión expirada.');
        if (gateToken) void loadVaultStatus(gateToken, { preserveError: true });
      }
      setLockoutRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
      setVaultLockRemainingSec((prev) => {
        if (prev <= 1) {
          setVaultIs24hLock(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    open,
    gateToken,
    gateExpiresAtMs,
    vaultToken,
    vaultExpiresAtMs,
    lockoutRemainingSec,
    vaultLockRemainingSec,
    clearAllSessions,
    resetUsersState,
    loadGateStatus,
    loadVaultStatus,
  ]);

  // Periodically confirm Stage 1 token with the server while unlocked.
  useEffect(() => {
    if (!open || !gateToken) return;
    const interval = window.setInterval(() => {
      void verifyPanelGateRequest(gateToken).then((res) => {
        if (!res.ok) {
          clearAllSessions();
          setFormError(res.error);
          void loadGateStatus();
        }
      });
    }, 60 * 1000);
    return () => window.clearInterval(interval);
  }, [open, gateToken, clearAllSessions, loadGateStatus]);

  const handleCloseAndLock = useCallback(() => {
    const activeGate = gateToken;
    const activeVault = vaultToken;
    clearAllSessions();
    if (activeGate || activeVault) {
      void lockPanelGateRequest(activeGate || '', activeVault);
    }
    onClose();
  }, [gateToken, vaultToken, clearAllSessions, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseAndLock();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleCloseAndLock]);

  const verifyVaultKey = useCallback(
    async (candidate: string) => {
      const cleaned = candidate.trim();
      if (!gateToken || !cleaned || vaultSubmittingRef.current) return;
      if (vaultLockRemainingSec > 0) return;

      vaultSubmittingRef.current = true;
      setVaultChecking(true);
      setVaultError(null);

      const res = await unlockPanelVaultRequest(gateToken, cleaned);
      vaultSubmittingRef.current = false;
      setVaultChecking(false);

      if (!res.ok) {
        setVaultKey('');
        if (res.code === 'GATE_EXPIRED') {
          clearAllSessions();
          setFormError(res.error);
          void loadGateStatus();
          return;
        }
        if (res.code === 'NOT_CONFIGURED') {
          setVaultStatus((prev) =>
            prev
              ? { ...prev, configured: false }
              : {
                  configured: false,
                  locked: false,
                  retryAfterSeconds: 0,
                  failedCount: 0,
                  is24hLock: false,
                  unlocked: false,
                  expiresAt: null,
                },
          );
          setVaultError(null);
          return;
        }
        if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
          setVaultLockRemainingSec(res.retryAfterSeconds);
          setVaultIs24hLock(res.is24hLock === true);
          setVaultError(null);
          return;
        }
        setVaultError(res.error);
        window.setTimeout(() => vaultInputRef.current?.focus(), 40);
        return;
      }

      const expMs = res.expiresAt
        ? new Date(res.expiresAt).getTime()
        : Date.now() + res.expiresInSeconds * 1000;
      setNowMs(Date.now());
      setVaultToken(res.vaultToken);
      setVaultExpiresAtMs(expMs);
      setVaultKey('');
      setVaultError(null);
      setVaultLockRemainingSec(0);
      setVaultIs24hLock(false);
    },
    [gateToken, vaultLockRemainingSec, clearAllSessions, loadGateStatus],
  );

  const loadUsersPage = useCallback(
    async (targetPage: number) => {
      if (!gateToken || !vaultToken) return;
      const safePage = Math.max(1, Math.floor(targetPage || 1));
      const requestId = ++usersRequestIdRef.current;

      setUsersLoading(true);
      setUsersError(null);

      const res = await fetchPanelUsersRequest({
        gateToken,
        vaultToken,
        page: safePage,
      });

      if (requestId !== usersRequestIdRef.current) return;

      if (!res.ok) {
        setUsersLoading(false);
        if (res.code === 'GATE_EXPIRED' || res.status === 403) {
          clearAllSessions();
          setFormError(res.error);
          void loadGateStatus();
          return;
        }
        if (res.code === 'VAULT_EXPIRED') {
          setVaultToken(null);
          setVaultExpiresAtMs(0);
          setVaultKey('');
          resetUsersState();
          setVaultError(res.error);
          void loadVaultStatus(gateToken);
          return;
        }
        setUsersError(res.error);
        return;
      }

      setUsers(res.users);
      setUsersPage(res.page);
      setUsersPerPage(res.perPage);
      setUsersTotal(res.total);
      setUsersHasMore(res.hasMore);
      setUsersLoading(false);
    },
    [
      gateToken,
      vaultToken,
      clearAllSessions,
      resetUsersState,
      loadGateStatus,
      loadVaultStatus,
    ],
  );

  const handleOpenUsers = useCallback(() => {
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
    setActiveSection('users');
    void loadUsersPage(1);
  }, [loadUsersPage, resetUserDetailState]);

  const handleOpenProcessed = useCallback(() => {
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
    setActiveSection('processed');
    void loadUsersPage(1);
  }, [loadUsersPage, resetUserDetailState]);

  const handleOpenRefunds = useCallback(() => {
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
    setActiveSection('refunds');
    void loadUsersPage(1);
  }, [loadUsersPage, resetUserDetailState]);

  const handleOpenPauses = useCallback(() => {
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
    setActiveSection('pauses');
  }, [resetUserDetailState]);

  const handleOpenSuspended = useCallback(() => {
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
    setActiveSection('suspended');
  }, [resetUserDetailState]);

  const handleOpenAiTests = useCallback(() => {
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
    setActiveSection('ai_tests');
  }, [resetUserDetailState]);

  const handleOpenFiles = useCallback(() => {
    setModerationActionError(null);
    setModerationActionNotice(null);
    resetUserDetailState();
    setActiveSection('files');
  }, [resetUserDetailState]);

  const handleCloseSection = useCallback(() => {
    setActiveSection('none');
  }, []);

  const handlePausesSessionExpired = useCallback(
    (kind: 'gate' | 'vault', errMsg: string) => {
      if (kind === 'gate') {
        clearAllSessions();
        setFormError(errMsg);
        void loadGateStatus();
      } else {
        setVaultToken(null);
        setVaultExpiresAtMs(0);
        setVaultKey('');
        resetUsersState();
        setVaultError(errMsg);
        if (gateToken) void loadVaultStatus(gateToken, { preserveError: true });
      }
    },
    [clearAllSessions, loadGateStatus, resetUsersState, gateToken, loadVaultStatus],
  );

  const loadUserDetail = useCallback(
    async (user: PanelUserSummaryItem) => {
      if (!gateToken || !vaultToken) return;
      const reqId = ++detailRequestIdRef.current;
      setSelectedUserDetail(null);
      setUserDetailLoading(true);
      setUserDetailError(null);

      const res = await fetchPanelUserDetailRequest({
        gateToken,
        vaultToken,
        userId: user.id,
      });

      if (reqId !== detailRequestIdRef.current) return;

      setUserDetailLoading(false);
      if (!res.ok) {
        if (res.code === 'GATE_EXPIRED' || res.status === 403) {
          clearAllSessions();
          setFormError(res.error);
          void loadGateStatus();
          return;
        }
        if (res.code === 'VAULT_EXPIRED') {
          setVaultToken(null);
          setVaultExpiresAtMs(0);
          setVaultKey('');
          resetUsersState();
          setVaultError(res.error);
          void loadVaultStatus(gateToken);
          return;
        }
        setUserDetailError(res.error);
        return;
      }

      setSelectedUserDetail(res.detail);
    },
    [
      gateToken,
      vaultToken,
      clearAllSessions,
      resetUsersState,
      loadGateStatus,
      loadVaultStatus,
    ],
  );

  const handleModerationAction = useCallback(
    async (
      user: PanelUserSummaryItem,
      action: PanelModerationAction,
      reasonCode?: string,
    ): Promise<boolean> => {
      if (!gateToken || !vaultToken || moderationBusyUserId) return false;
      setModerationBusyUserId(user.id);
      setModerationActionError(null);
      setModerationActionNotice(null);

      const res = await applyPanelModerationRequest({
        gateToken,
        vaultToken,
        userId: user.id,
        email: user.email,
        action,
        reasonCode,
      });

      setModerationBusyUserId(null);

      if (!res.ok) {
        if (res.code === 'GATE_EXPIRED' || res.status === 403) {
          clearAllSessions();
          setFormError(res.error);
          void loadGateStatus();
          return false;
        }
        if (res.code === 'VAULT_EXPIRED') {
          setVaultToken(null);
          setVaultExpiresAtMs(0);
          setVaultKey('');
          resetUsersState();
          setVaultError(res.error);
          void loadVaultStatus(gateToken);
          return false;
        }
        setModerationActionError(res.error);
        return false;
      }

      setUsers((prev) =>
        prev.map((item) =>
          item.id === res.userId
            ? {
                ...item,
                moderationStatus: res.moderation.status,
                reasonCode: res.moderation.reasonCode,
                reviewStartedAt: res.moderation.reviewStartedAt,
                blockedAt: res.moderation.blockedAt,
              }
            : item,
        ),
      );

      const emailSuffix = res.emailSent
        ? ' Correo enviado.'
        : res.emailError
          ? ` Correo pendiente: ${res.emailError}`
          : '';

      if (action === 'restore') {
        setModerationActionNotice(
          `Se quitó la revisión de ${user.email}.${emailSuffix}`,
        );
        return true;
      }

      if (action === 'review') {
        setModerationActionNotice(`${user.email} quedó en revisión.${emailSuffix}`);
      } else {
        setModerationActionNotice(
          `${user.email} fue bloqueada definitivamente y sus datos fueron eliminados.${emailSuffix}`,
        );
      }
      return true;
    },
    [
      gateToken,
      vaultToken,
      moderationBusyUserId,
      clearAllSessions,
      resetUsersState,
      loadGateStatus,
      loadVaultStatus,
    ],
  );

  if (!open) return null;

  const isGateUnlocked = Boolean(gateToken && gateExpiresAtMs > nowMs);
  const isVaultUnlocked = Boolean(
    isGateUnlocked && vaultToken && vaultExpiresAtMs > nowMs,
  );
  const isGateLockedOut = lockoutRemainingSec > 0;
  const isVaultLockedOut = vaultLockRemainingSec > 0;
  const canSubmitGate =
    !submitting &&
    !isGateLockedOut &&
    gateStatus?.ready === true &&
    password.length > 0 &&
    /^\d{6}$/.test(totpCode.trim());

  const handleGateSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmitGate) return;

    setSubmitting(true);
    setFormError(null);

    const res = await unlockPanelGateRequest({
      password,
      totpCode: totpCode.trim(),
    });

    setSubmitting(false);

    if (!res.ok) {
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setLockoutRemainingSec(res.retryAfterSeconds);
      }
      setTotpCode('');
      setFormError(res.error);
      if (res.missingVars && res.missingVars.length > 0) {
        setGateStatus((prev) =>
          prev
            ? { ...prev, ready: false, missingVars: res.missingVars ?? [] }
            : prev,
        );
      }
      return;
    }

    const expMs = res.expiresAt
      ? new Date(res.expiresAt).getTime()
      : Date.now() + res.expiresInSeconds * 1000;
    setNowMs(Date.now());
    setGateToken(res.gateToken);
    setGateExpiresAtMs(expMs);
    setPassword('');
    setTotpCode('');
    setFormError(null);
    setLockoutRemainingSec(0);
    void loadVaultStatus(res.gateToken);
  };

  const handleVaultPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').trim().slice(0, VAULT_KEY_LENGTH);
    if (!pasted) return;
    setVaultKey(pasted);
    void verifyVaultKey(pasted);
  };

  const handleVaultChange = (raw: string) => {
    if (vaultChecking || isVaultLockedOut) return;
    const next = raw.trim().slice(0, VAULT_KEY_LENGTH);
    setVaultKey(next);
    if (vaultError) setVaultError(null);
    if (next.length === VAULT_KEY_LENGTH) {
      void verifyVaultKey(next);
    }
  };

  // Stage 2 & Stage 3: Oficinas Administrativas workspace with frosted overlay until 15-digit key passes.
  if (isGateUnlocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Oficinas Administrativas"
        className="fixed inset-0 z-[120] bg-white flex flex-col"
      >
        {/* Workspace shell — visible softly behind the Stage 2 frosted blur, interactive once unlocked */}
        <div
          aria-hidden={!isVaultUnlocked}
          inert={!isVaultUnlocked}
          className={`flex flex-col h-full w-full min-h-0 bg-white ${
            !isVaultUnlocked ? 'pointer-events-none select-none' : ''
          }`}
        >
          {/* Header */}
          <header className="shrink-0 h-14 px-4 sm:px-6 border-b border-slate-100 bg-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <SearchLinkLogo showWordmark={false} size="sm" />
              <h1 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-950 truncate">
                Oficinas Administrativas
              </h1>
            </div>

            <button
              type="button"
              onClick={handleCloseAndLock}
              aria-label="Bloquear y cerrar"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </header>

          {/* Main responsive body: stacked on mobile, two-pane split on desktop */}
          <div className="flex-1 min-h-0 flex bg-white">
            {/* Home / Navigation pane */}
            <aside
              className={`${
                activeSection !== 'none' ? 'hidden lg:flex' : 'flex'
              } flex-col w-full lg:w-[280px] lg:shrink-0 lg:border-r lg:border-slate-100 bg-white p-5 sm:p-6`}
            >
              <div className="flex flex-col items-start gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenProcessed}
                  aria-pressed={activeSection === 'processed'}
                  className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-full border text-[13.5px] font-medium transition-colors cursor-pointer ${
                    activeSection === 'processed'
                      ? 'border-blue-200 bg-blue-50/70 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Cuentas procesadas</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenUsers}
                  aria-pressed={activeSection === 'users'}
                  className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-full border text-[13.5px] font-medium transition-colors cursor-pointer ${
                    activeSection === 'users'
                      ? 'border-blue-200 bg-blue-50/70 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Ver usuarios</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenRefunds}
                  aria-pressed={activeSection === 'refunds'}
                  className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-full border text-[13.5px] font-medium transition-colors cursor-pointer ${
                    activeSection === 'refunds'
                      ? 'border-blue-200 bg-blue-50/70 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Reembolsos</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenPauses}
                  aria-pressed={activeSection === 'pauses'}
                  className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-full border text-[13.5px] font-medium transition-colors cursor-pointer ${
                    activeSection === 'pauses'
                      ? 'border-blue-200 bg-blue-50/70 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <PauseCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Pausas corporativas</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenSuspended}
                  aria-pressed={activeSection === 'suspended'}
                  className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-full border text-[13.5px] font-medium transition-colors cursor-pointer ${
                    activeSection === 'suspended'
                      ? 'border-blue-200 bg-blue-50/70 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Servicios suspendidos</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenAiTests}
                  aria-pressed={activeSection === 'ai_tests'}
                  className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-full border text-[13.5px] font-medium transition-colors cursor-pointer ${
                    activeSection === 'ai_tests'
                      ? 'border-blue-200 bg-blue-50/70 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Pruebas IA</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenFiles}
                  aria-pressed={activeSection === 'files'}
                  className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-full border text-[13.5px] font-medium transition-colors cursor-pointer ${
                    activeSection === 'files'
                      ? 'border-blue-200 bg-blue-50/70 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <FileArchive className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Rama de archivos</span>
                </button>
              </div>
            </aside>

            {/* Detail pane */}
            <main
              className={`${
                activeSection !== 'none' ? 'flex' : 'hidden lg:flex'
              } flex-1 flex-col min-w-0 min-h-0 bg-white`}
            >
              {activeSection === 'processed' && (
                <AdminProcessedAccountsPanel
                  users={users}
                  adminEmail={userEmail}
                  page={usersPage}
                  perPage={usersPerPage}
                  total={usersTotal}
                  hasMore={usersHasMore}
                  loading={usersLoading}
                  error={usersError}
                  busyUserId={moderationBusyUserId}
                  actionError={moderationActionError}
                  actionNotice={moderationActionNotice}
                  onAction={(user, action, reasonCode) =>
                    handleModerationAction(user, action, reasonCode)
                  }
                  onPrevPage={() => void loadUsersPage(Math.max(1, usersPage - 1))}
                  onNextPage={() => void loadUsersPage(usersPage + 1)}
                  onRetry={() => void loadUsersPage(usersPage)}
                  onRefresh={() => void loadUsersPage(usersPage)}
                  onBack={() => setActiveSection('none')}
                />
              )}

              {activeSection === 'users' && (
                <AdminUsersPanel
                  users={users}
                  page={usersPage}
                  perPage={usersPerPage}
                  total={usersTotal}
                  hasMore={usersHasMore}
                  loading={usersLoading}
                  error={usersError}
                  selectedDetail={selectedUserDetail}
                  detailLoading={userDetailLoading}
                  detailError={userDetailError}
                  onSelectUser={(user) => void loadUserDetail(user)}
                  onCloseDetail={resetUserDetailState}
                  onRetryDetail={(user) => void loadUserDetail(user)}
                  onPrevPage={() => void loadUsersPage(Math.max(1, usersPage - 1))}
                  onNextPage={() => void loadUsersPage(usersPage + 1)}
                  onRetry={() => void loadUsersPage(usersPage)}
                  onRefresh={() => void loadUsersPage(usersPage)}
                  onBack={() => setActiveSection('none')}
                />
              )}

              {activeSection === 'refunds' && (
                <AdminRefundsPanel
                  users={users}
                  page={usersPage}
                  perPage={usersPerPage}
                  total={usersTotal}
                  hasMore={usersHasMore}
                  loading={usersLoading}
                  error={usersError}
                  onPrevPage={() => void loadUsersPage(Math.max(1, usersPage - 1))}
                  onNextPage={() => void loadUsersPage(usersPage + 1)}
                  onRetry={() => void loadUsersPage(usersPage)}
                  onRefresh={() => void loadUsersPage(usersPage)}
                  onBack={() => setActiveSection('none')}
                />
              )}

              {activeSection === 'pauses' && gateToken && vaultToken && (
                <AdminCorporatePausesPanel
                  gateToken={gateToken}
                  vaultToken={vaultToken}
                  onPausesChanged={onPausesChanged}
                  onSessionExpired={handlePausesSessionExpired}
                  onBack={handleCloseSection}
                />
              )}

              {activeSection === 'suspended' && gateToken && vaultToken && (
                <AdminSuspendedServicesPanel
                  gateToken={gateToken}
                  vaultToken={vaultToken}
                  onSuspendedServicesChanged={onSuspendedServicesChanged}
                  onSessionExpired={handlePausesSessionExpired}
                  onBack={handleCloseSection}
                />
              )}

              {activeSection === 'ai_tests' && gateToken && vaultToken && (
                <AdminAiTestsPanel
                  gateToken={gateToken}
                  vaultToken={vaultToken}
                  onSessionExpired={handlePausesSessionExpired}
                  onBack={handleCloseSection}
                />
              )}

              {activeSection === 'files' && gateToken && vaultToken && (
                <AdminFileBranchPanel
                  gateToken={gateToken}
                  vaultToken={vaultToken}
                  onSessionExpired={handlePausesSessionExpired}
                  onBack={handleCloseSection}
                />
              )}
            </main>
          </div>
        </div>

        {/* Discreet close/lock button while Stage 2 overlay is active */}
        {!isVaultUnlocked && (
          <button
            type="button"
            onClick={handleCloseAndLock}
            aria-label="Bloquear y cerrar"
            className="fixed top-3 right-4 z-[135] inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-500 shadow-sm backdrop-blur-sm hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        {/* Opaque frosted overlay requiring the 15-digit key on every entry */}
        {!isVaultUnlocked && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center bg-white/75 backdrop-blur-md p-6">
            <div className="w-full max-w-[260px] flex flex-col items-center gap-3">
              {vaultLoading ? (
                <div className="h-12 w-12 rounded-2xl border border-slate-200/90 bg-white shadow-sm flex items-center justify-center">
                  <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                </div>
              ) : vaultStatus && !vaultStatus.configured ? (
                <div className="w-full rounded-3xl border border-amber-200 bg-white px-4 py-3.5 text-center shadow-lg shadow-slate-900/5">
                  <p className="text-[11.5px] font-mono font-semibold text-amber-800">
                    ADMIN_PANEL_ACCESS_KEY
                  </p>
                </div>
              ) : (
                <>
                  <div className="relative w-full">
                    <input
                      ref={vaultInputRef}
                      type="password"
                      value={vaultKey}
                      onChange={(e) => handleVaultChange(e.target.value)}
                      onPaste={handleVaultPaste}
                      maxLength={VAULT_KEY_LENGTH}
                      autoComplete="off"
                      spellCheck={false}
                      disabled={vaultChecking || isVaultLockedOut}
                      aria-label="Clave"
                      className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-center text-[15px] font-mono tracking-[0.2em] text-slate-950 shadow-lg shadow-slate-900/5 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                    />
                    {vaultChecking && (
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600 absolute right-3.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>

                  {isVaultLockedOut && (
                    <p className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-rose-600 tabular-nums">
                      <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {vaultIs24hLock ? '24h · ' : ''}
                        {formatLockDuration(vaultLockRemainingSec)}
                      </span>
                    </p>
                  )}

                  {vaultError && !isVaultLockedOut && (
                    <p className="text-[11.5px] font-medium text-rose-600">
                      {vaultError}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Stage 1: Minimal rounded verification box (no explanatory paragraphs, small blue button).
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verificación"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/35 backdrop-blur-sm p-5"
    >
      <div className="relative w-full max-w-[320px] rounded-[28px] bg-white border border-slate-200/80 shadow-xl shadow-slate-950/10 px-6 pt-6 pb-6">
        <button
          type="button"
          onClick={handleCloseAndLock}
          aria-label="Cerrar"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {statusLoading ? (
          <div className="py-10 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
          </div>
        ) : statusError ? (
          <div className="pt-4 flex flex-col items-center gap-3 text-center">
            <p className="text-xs font-medium text-rose-600">{statusError}</p>
            <button
              type="button"
              onClick={() => void loadGateStatus()}
              className="h-9 px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : gateStatus && !gateStatus.ready ? (
          <div className="pt-4 flex flex-col items-center gap-2 text-center">
            <ul className="space-y-1 text-[11.5px] font-mono text-amber-800">
              {gateStatus.missingVars.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => void loadGateStatus()}
              className="mt-2 h-9 px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Verificar
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleGateSubmit(e)}
            className="pt-4 flex flex-col gap-3"
          >
            <div className="relative">
              <input
                id="panel-gate-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={submitting || isGateLockedOut}
                placeholder="Clave secreta"
                aria-label="Clave secreta"
                className="w-full h-11 rounded-2xl border border-slate-200 bg-slate-50/60 pl-4 pr-10 text-[13.5px] text-slate-950 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar' : 'Mostrar'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <input
              id="panel-gate-totp"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              autoComplete="one-time-code"
              value={totpCode}
              onChange={(e) =>
                setTotpCode(e.target.value.replace(/\D+/g, '').slice(0, 6))
              }
              disabled={submitting || isGateLockedOut}
              placeholder="000000"
              aria-label="Código de 6 dígitos"
              className="w-full h-11 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 text-center text-[15px] font-mono tracking-[0.42em] text-slate-950 placeholder:text-slate-300 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60 transition-all"
            />

            {isGateLockedOut && (
              <p className="text-center text-[11.5px] font-medium text-rose-600 tabular-nums">
                {formatLockDuration(lockoutRemainingSec)}
              </p>
            )}

            {formError && !isGateLockedOut && (
              <p className="text-center text-[11.5px] font-medium text-rose-600">
                {formError}
              </p>
            )}

            <div className="pt-1 flex justify-center">
              <button
                type="submit"
                disabled={!canSubmitGate}
                className="h-9 px-6 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Verificar</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
