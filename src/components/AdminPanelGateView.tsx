import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  fetchPanelGateStatus,
  lockPanelGateRequest,
  unlockPanelGateRequest,
  verifyPanelGateRequest,
  type PanelGateStatusData,
} from '../lib/panelGateClient';

interface AdminPanelGateViewProps {
  open: boolean;
  userEmail: string;
  onClose: () => void;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AdminPanelGateView({
  open,
  userEmail,
  onClose,
}: AdminPanelGateViewProps) {
  // Strictly in-memory session token (never persisted to storage or URL).
  const [gateToken, setGateToken] = useState<string | null>(null);
  const [expiresAtMs, setExpiresAtMs] = useState<number>(0);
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
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [locking, setLocking] = useState(false);

  const clearUnlockedSession = useCallback(() => {
    setGateToken(null);
    setExpiresAtMs(0);
    setPassword('');
    setTotpCode('');
  }, []);

  const loadStatus = useCallback(
    async (activeToken?: string | null) => {
      setStatusLoading(true);
      setStatusError(null);
      const res = await fetchPanelGateStatus(activeToken);
      if (!res.ok) {
        setStatusError(res.error);
        setGateStatus(null);
        setStatusLoading(false);
        if (res.status === 401 || res.status === 403) {
          clearUnlockedSession();
        }
        return;
      }

      setGateStatus(res.data);
      setRemainingAttempts(res.data.remainingAttempts);
      setLockoutRemainingSec(res.data.locked ? res.data.retryAfterSeconds : 0);

      if (activeToken && !res.data.unlocked) {
        clearUnlockedSession();
      } else if (res.data.unlocked && res.data.expiresAt) {
        setExpiresAtMs(new Date(res.data.expiresAt).getTime());
      }
      setStatusLoading(false);
    },
    [clearUnlockedSession],
  );

  useEffect(() => {
    if (!open) return;
    void loadStatus(gateToken);
    // Intentionally re-run when opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Countdown tick for active session expiration and lockout timer.
  useEffect(() => {
    if (!open) return;
    const hasActiveSession = Boolean(gateToken && expiresAtMs > 0);
    if (!hasActiveSession && lockoutRemainingSec <= 0) return;

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (hasActiveSession && current >= expiresAtMs) {
        clearUnlockedSession();
        setFormError('La sesión protegida expiró. Vuelve a verificarte.');
      }
      setLockoutRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [open, gateToken, expiresAtMs, lockoutRemainingSec, clearUnlockedSession]);

  // Re-verify active token with server periodically while open and unlocked.
  useEffect(() => {
    if (!open || !gateToken) return;
    const interval = window.setInterval(() => {
      void verifyPanelGateRequest(gateToken).then((res) => {
        if (!res.ok) {
          clearUnlockedSession();
          setFormError(res.error);
        } else if (res.expiresAt) {
          setExpiresAtMs(new Date(res.expiresAt).getTime());
        }
      });
    }, 60 * 1000);
    return () => window.clearInterval(interval);
  }, [open, gateToken, clearUnlockedSession]);

  const handleClose = useCallback(() => {
    const activeToken = gateToken;
    clearUnlockedSession();
    if (activeToken) {
      void lockPanelGateRequest(activeToken);
    }
    onClose();
  }, [gateToken, clearUnlockedSession, onClose]);

  // Close with Escape key.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  if (!open) return null;

  const isUnlocked = Boolean(gateToken && expiresAtMs > nowMs);
  const sessionSecondsLeft = isUnlocked
    ? Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000))
    : 0;
  const isLockedOut = lockoutRemainingSec > 0;
  const canSubmit =
    !submitting &&
    !isLockedOut &&
    gateStatus?.ready === true &&
    password.length > 0 &&
    /^\d{6}$/.test(totpCode.trim());

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setFormError(null);

    const res = await unlockPanelGateRequest({
      password,
      totpCode: totpCode.trim(),
    });

    setSubmitting(false);

    if (!res.ok) {
      if (typeof res.remainingAttempts === 'number') {
        setRemainingAttempts(res.remainingAttempts);
      }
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
    setExpiresAtMs(expMs);
    setPassword('');
    setTotpCode('');
    setFormError(null);
    setRemainingAttempts(5);
    setLockoutRemainingSec(0);
  };

  const handleLock = async () => {
    if (locking) return;
    setLocking(true);
    const currentToken = gateToken;
    clearUnlockedSession();
    if (currentToken) {
      await lockPanelGateRequest(currentToken);
    }
    setLocking(false);
    setFormError(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Acceso protegido"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200/90 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white">
              {isUnlocked ? (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-slate-950 leading-tight truncate">
                {isUnlocked ? 'Admin · Sesión activa' : 'Verificación Admin'}
              </h2>
              <p className="text-[11.5px] text-slate-500 truncate">{userEmail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {statusLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-slate-700" />
              <p className="text-xs font-medium">Comprobando seguridad en el servidor...</p>
            </div>
          ) : statusError ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <p className="leading-relaxed">{statusError}</p>
              </div>
              <button
                type="button"
                onClick={() => void loadStatus(gateToken)}
                className="w-full h-10 rounded-xl bg-slate-950 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : isUnlocked ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-900">
                    Doble verificación superada
                  </span>
                  <span className="text-xs font-mono font-semibold text-emerald-800 tabular-nums">
                    {formatCountdown(sessionSecondsLeft)}
                  </span>
                </div>
                <p className="text-[12px] text-emerald-800/90 leading-relaxed">
                  Google + contraseña + código de 6 dígitos validados en el servidor.
                  Esta sesión solo vive en memoria y se bloquea al recargar o cerrar.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-900">
                  Interfaz Admin lista
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Por seguridad todavía no hay funciones activas aquí. En el siguiente
                  paso conectaremos las órdenes controladas desde el servidor.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleLock()}
                  disabled={locking}
                  className="flex-1 h-10 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {locking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>Bloquear</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 h-10 rounded-xl bg-slate-950 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cerrar y bloquear
                </button>
              </div>
            </div>
          ) : gateStatus && !gateStatus.ready ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 space-y-2">
                <p className="text-xs font-semibold text-amber-900">
                  Faltan variables privadas en el servidor
                </p>
                <p className="text-[12px] text-amber-800 leading-relaxed">
                  Para habilitar el desbloqueo seguro, agrega en tu backend (Render) y
                  reinicia el servicio:
                </p>
                <ul className="space-y-1 text-[12px] font-mono text-amber-950 pt-0.5">
                  {gateStatus.missingVars.map((name) => (
                    <li key={name}>• {name}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => void loadStatus(null)}
                className="w-full h-10 rounded-xl bg-slate-950 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Comprobar de nuevo
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <p className="text-[12.5px] text-slate-600 leading-relaxed">
                Ingresa tu contraseña privada de Admin y el código actual de 6 dígitos
                de tu app autenticadora.
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="panel-gate-password"
                  className="block text-xs font-medium text-slate-800"
                >
                  Contraseña de Admin
                </label>
                <div className="relative">
                  <input
                    id="panel-gate-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    disabled={submitting || isLockedOut}
                    placeholder="Contraseña exclusiva"
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 disabled:bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="panel-gate-totp"
                  className="block text-xs font-medium text-slate-800"
                >
                  Código de 6 dígitos (Autenticador)
                </label>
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
                  disabled={submitting || isLockedOut}
                  placeholder="000000"
                  className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-center text-base font-mono tracking-[0.4em] text-slate-950 placeholder:text-slate-300 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 disabled:bg-slate-50"
                />
              </div>

              {isLockedOut && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <p>
                    Acceso bloqueado temporalmente. Intenta de nuevo en{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatCountdown(lockoutRemainingSec)}
                    </span>
                    .
                  </p>
                </div>
              )}

              {formError && !isLockedOut && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <div className="space-y-0.5">
                    <p>{formError}</p>
                    {typeof remainingAttempts === 'number' &&
                      remainingAttempts > 0 &&
                      remainingAttempts < 5 && (
                        <p className="text-[11px] text-rose-700/90">
                          Intentos restantes antes del bloqueo: {remainingAttempts}
                        </p>
                      )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full h-11 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verificando...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Desbloquear Admin</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
