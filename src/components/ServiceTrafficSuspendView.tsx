import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Copy, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import { isRawCoreApiKey } from '../lib/searchLinkCore';
import {
  fetchServiceTrafficSuspend,
  saveServiceTrafficSuspend,
  type ServiceTrafficSuspendState,
} from '../lib/accountActionsClient';
import { useI18n } from '../lib/i18n';

interface ServiceTrafficSuspendViewProps {
  service: OrganizationServiceItem;
  variant: 'desktop' | 'mobile';
  onOpenTrafficDocumentation?: () => void;
}

function formatCountdownHms(totalSeconds: number): string {
  const safe = Math.max(0, Math.trunc(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const hh = hours >= 100 ? String(hours) : String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function splitSecondsToFields(totalSeconds: number): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  const safe = Math.max(0, Math.trunc(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return {
    hours: h > 0 ? String(h) : '',
    minutes: m > 0 ? String(m) : '',
    seconds: s > 0 ? String(s) : '',
  };
}

export function ServiceTrafficSuspendView({
  service,
  variant,
  onOpenTrafficDocumentation,
}: ServiceTrafficSuspendViewProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  const [showApiKey, setShowApiKey] = useState(false);
  const [copied, setCopied] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submittingPrimary, setSubmittingPrimary] = useState(false);
  const [savingTimer, setSavingTimer] = useState(false);
  const [savingMessage, setSavingMessage] = useState(false);

  const [isSuspended, setIsSuspended] = useState(false);
  const [suspendedUntil, setSuspendedUntil] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [savedSuspendMessage, setSavedSuspendMessage] = useState('');

  // Expandable title info toggles (closed by default)
  const [autoResumeInfoOpen, setAutoResumeInfoOpen] = useState(false);
  const [customMsgInfoOpen, setCustomMsgInfoOpen] = useState(false);

  // Mobile floating modal editor OR Desktop inline editor
  const [mobileModal, setMobileModal] = useState<'timer' | 'message' | null>(null);
  const [desktopTimerEditing, setDesktopTimerEditing] = useState(false);
  const [desktopMsgEditing, setDesktopMsgEditing] = useState(false);

  const [hoursInput, setHoursInput] = useState('');
  const [minutesInput, setMinutesInput] = useState('');
  const [secondsInput, setSecondsInput] = useState('');
  const [customMsgInput, setCustomMsgInput] = useState('');

  const [timerSavedOk, setTimerSavedOk] = useState(false);
  const [messageSavedOk, setMessageSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const skipBlurCommitRef = useRef(false);

  const applyServerState = (suspend: ServiceTrafficSuspendState) => {
    setIsSuspended(Boolean(suspend.isSuspended));
    setSuspendedUntil(suspend.suspendedUntil);

    const computedRemaining =
      suspend.suspendedUntil && Date.parse(suspend.suspendedUntil) > Date.now()
        ? Math.max(
            1,
            Math.ceil((Date.parse(suspend.suspendedUntil) - Date.now()) / 1000),
          )
        : null;
    setRemainingSeconds(computedRemaining);
    setSavedSuspendMessage(suspend.suspendMessage || '');

    if (!suspend.isSuspended) {
      setMobileModal(null);
      setDesktopTimerEditing(false);
      setDesktopMsgEditing(false);
      setAutoResumeInfoOpen(false);
      setCustomMsgInfoOpen(false);
      setHoursInput('');
      setMinutesInput('');
      setSecondsInput('');
      setCustomMsgInput('');
    }
  };

  useEffect(() => {
    let active = true;
    setShowApiKey(false);
    setCopied(false);
    setLoading(true);
    setSubmittingPrimary(false);
    setSavingTimer(false);
    setSavingMessage(false);
    setIsSuspended(false);
    setSuspendedUntil(null);
    setRemainingSeconds(null);
    setSavedSuspendMessage('');
    setAutoResumeInfoOpen(false);
    setCustomMsgInfoOpen(false);
    setMobileModal(null);
    setDesktopTimerEditing(false);
    setDesktopMsgEditing(false);
    setHoursInput('');
    setMinutesInput('');
    setSecondsInput('');
    setCustomMsgInput('');
    setTimerSavedOk(false);
    setMessageSavedOk(false);
    setErrorMsg(null);

    void fetchServiceTrafficSuspend(service.id).then((res) => {
      if (!active) return;
      if (res?.suspend) {
        applyServerState(res.suspend);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [service.id]);

  useEffect(() => {
    if (!isSuspended || !suspendedUntil) {
      setRemainingSeconds(null);
      return;
    }

    const updateRemaining = () => {
      const untilMs = Date.parse(suspendedUntil);
      if (!Number.isFinite(untilMs)) {
        setRemainingSeconds(null);
        return;
      }
      const diff = Math.ceil((untilMs - Date.now()) / 1000);
      if (diff <= 0) {
        setRemainingSeconds(0);
        void fetchServiceTrafficSuspend(service.id).then((res) => {
          if (res?.suspend) {
            applyServerState(res.suspend);
          }
        });
        return;
      }
      setRemainingSeconds(diff);
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [isSuspended, suspendedUntil, service.id]);

  const rawApiKeyAvailable = isRawCoreApiKey(service.apiKey);
  const displayedValue = rawApiKeyAvailable
    ? service.apiKey
    : service.keyPrefix || service.apiKey;

  const handleCopyApiKey = async () => {
    if (!rawApiKeyAvailable) return;
    try {
      await navigator.clipboard.writeText(service.apiKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleTogglePrimarySuspend = async () => {
    if (loading || submittingPrimary) return;
    setErrorMsg(null);
    setSubmittingPrimary(true);
    try {
      const nextSuspended = !isSuspended;
      const res = await saveServiceTrafficSuspend({
        serviceId: service.id,
        isSuspended: nextSuspended,
      });
      applyServerState(res.suspend);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.org.trafficSuspendError,
      );
    } finally {
      setSubmittingPrimary(false);
    }
  };

  const prefillTimerFromRemaining = () => {
    if (remainingSeconds && remainingSeconds > 0) {
      const parts = splitSecondsToFields(remainingSeconds);
      setHoursInput(parts.hours);
      setMinutesInput(parts.minutes);
      setSecondsInput(parts.seconds);
    } else {
      setHoursInput('');
      setMinutesInput('');
      setSecondsInput('');
    }
  };

  const openTimerEditor = () => {
    if (!isSuspended || submittingPrimary || savingTimer) return;
    setErrorMsg(null);
    prefillTimerFromRemaining();
    if (variant === 'mobile') {
      setMobileModal('timer');
    } else {
      setDesktopMsgEditing(false);
      setDesktopTimerEditing(true);
    }
  };

  const openMsgEditor = () => {
    if (!isSuspended || submittingPrimary || savingMessage) return;
    setErrorMsg(null);
    setCustomMsgInput(savedSuspendMessage || '');
    if (variant === 'mobile') {
      setMobileModal('message');
    } else {
      setDesktopTimerEditing(false);
      setDesktopMsgEditing(true);
    }
  };

  const commitTimerAndClose = async () => {
    if (variant === 'mobile') {
      setMobileModal(null);
    } else {
      setDesktopTimerEditing(false);
    }

    if (!isSuspended || submittingPrimary || savingTimer) return;

    const h = Math.max(0, Math.min(8760, Number(hoursInput) || 0));
    const m = Math.max(0, Math.min(59, Number(minutesInput) || 0));
    const s = Math.max(0, Math.min(59, Number(secondsInput) || 0));
    const totalDuration = h * 3600 + m * 60 + s;

    if (totalDuration < 1) {
      if (suspendedUntil) {
        // User cleared an active timer to 0 -> turn timer OFF cleanly
        setSavingTimer(true);
        try {
          const res = await saveServiceTrafficSuspend({
            serviceId: service.id,
            isSuspended: true,
            autoResumeEnabled: false,
            preserveMessage: true,
          });
          applyServerState(res.suspend);
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : t.org.trafficSuspendError,
          );
        } finally {
          setSavingTimer(false);
        }
      }
      return;
    }

    setErrorMsg(null);
    setSavingTimer(true);
    try {
      const res = await saveServiceTrafficSuspend({
        serviceId: service.id,
        isSuspended: true,
        autoResumeEnabled: true,
        durationSeconds: totalDuration,
        preserveMessage: true,
      });
      applyServerState(res.suspend);
      setTimerSavedOk(true);
      window.setTimeout(() => setTimerSavedOk(false), 1600);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.org.trafficSuspendError,
      );
    } finally {
      setSavingTimer(false);
    }
  };

  const commitMessageAndClose = async () => {
    if (variant === 'mobile') {
      setMobileModal(null);
    } else {
      setDesktopMsgEditing(false);
    }

    if (!isSuspended || submittingPrimary || savingMessage) return;

    const trimmedMsg = customMsgInput.trim().slice(0, 280);
    if (trimmedMsg === savedSuspendMessage) {
      return;
    }

    if (!trimmedMsg && !savedSuspendMessage) {
      return;
    }

    setErrorMsg(null);
    setSavingMessage(true);
    try {
      const res = await saveServiceTrafficSuspend({
        serviceId: service.id,
        isSuspended: true,
        customMessageEnabled: trimmedMsg.length > 0,
        suspendMessage: trimmedMsg,
        preserveTimer: true,
      });
      applyServerState(res.suspend);
      setMessageSavedOk(true);
      window.setTimeout(() => setMessageSavedOk(false), 1600);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.org.trafficSuspendError,
      );
    } finally {
      setSavingMessage(false);
    }
  };

  const isTimerChecked =
    Boolean(suspendedUntil && remainingSeconds && remainingSeconds > 0) ||
    mobileModal === 'timer' ||
    desktopTimerEditing;

  const isMessageChecked =
    Boolean(savedSuspendMessage) ||
    mobileModal === 'message' ||
    desktopMsgEditing;

  const handleToggleAutoResumeSwitch = async () => {
    if (!isSuspended || savingTimer || submittingPrimary) return;
    setErrorMsg(null);

    if (isTimerChecked) {
      setMobileModal((prev) => (prev === 'timer' ? null : prev));
      setDesktopTimerEditing(false);
      setHoursInput('');
      setMinutesInput('');
      setSecondsInput('');

      if (!suspendedUntil) return;

      setSavingTimer(true);
      try {
        const res = await saveServiceTrafficSuspend({
          serviceId: service.id,
          isSuspended: true,
          autoResumeEnabled: false,
          preserveMessage: true,
        });
        applyServerState(res.suspend);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : t.org.trafficSuspendError,
        );
      } finally {
        setSavingTimer(false);
      }
      return;
    }

    openTimerEditor();
  };

  const handleToggleCustomMsgSwitch = async () => {
    if (!isSuspended || savingMessage || submittingPrimary) return;
    setErrorMsg(null);

    if (isMessageChecked) {
      setMobileModal((prev) => (prev === 'message' ? null : prev));
      setDesktopMsgEditing(false);
      setCustomMsgInput('');

      if (!savedSuspendMessage) return;

      setSavingMessage(true);
      try {
        const res = await saveServiceTrafficSuspend({
          serviceId: service.id,
          isSuspended: true,
          customMessageEnabled: false,
          preserveTimer: true,
        });
        applyServerState(res.suspend);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : t.org.trafficSuspendError,
        );
      } finally {
        setSavingMessage(false);
      }
      return;
    }

    openMsgEditor();
  };

  const boxHeightClass = variant === 'desktop' ? 'py-2.5' : 'min-h-[46px] py-2';
  const iconButtonClass =
    variant === 'desktop'
      ? 'w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400'
      : 'w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 active:text-slate-950 active:bg-slate-200/60 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400';

  const apiKeyBlock = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
          {service.name}
        </h2>
        {loading ? (
          <DataPanelSpinner inline size="xs" />
        ) : isSuspended ? (
          <span className="text-[11px] font-medium text-rose-600 shrink-0 tabular-nums">
            HTTP 503
          </span>
        ) : null}
      </div>

      <div
        className={`rounded-2xl border border-slate-200/90 bg-slate-50/75 flex items-center gap-1 px-3.5 ${boxHeightClass}`}
      >
        <input
          id={`service-suspend-api-key-${variant}-${service.id}`}
          type={showApiKey ? 'text' : 'password'}
          readOnly
          value={displayedValue}
          aria-label={t.org.apiKeyFieldLabel}
          autoComplete="off"
          className="flex-1 min-w-0 bg-transparent font-mono text-xs tracking-wide text-slate-800 focus:outline-none select-all"
        />

        <button
          type="button"
          onClick={() => setShowApiKey((prev) => !prev)}
          aria-label={showApiKey ? t.org.hideApiKeyAria : t.org.showApiKeyAria}
          title={showApiKey ? t.org.hideApiKeyAria : t.org.showApiKeyAria}
          className={iconButtonClass}
        >
          {showApiKey ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {rawApiKeyAvailable && (
          <button
            type="button"
            onClick={() => void handleCopyApiKey()}
            aria-label={t.org.copyApiKeyAria}
            title={copied ? t.common.copiedFem : t.common.copy}
            className={iconButtonClass}
          >
            {copied ? (
              <Check
                className="w-4 h-4 text-emerald-600 stroke-[2.4]"
                aria-hidden="true"
              />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );

  const primaryActionButton = (
    <div>
      <button
        type="button"
        disabled={loading || submittingPrimary}
        onMouseDown={() => {
          skipBlurCommitRef.current = true;
        }}
        onClick={() => {
          skipBlurCommitRef.current = false;
          void handleTogglePrimarySuspend();
        }}
        className={`w-full rounded-2xl active:scale-[0.99] disabled:opacity-75 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 ${
          loading
            ? 'bg-slate-100 text-slate-600 focus-visible:ring-slate-300'
            : isSuspended
              ? 'bg-rose-600 hover:bg-rose-700 text-white focus-visible:ring-rose-600/40'
              : 'bg-blue-600 hover:bg-blue-700 text-white focus-visible:ring-blue-600/40'
        } ${variant === 'mobile' ? 'min-h-[48px] py-3' : 'py-3'}`}
      >
        {loading ? (
          <DataPanelSpinner inline size="sm" />
        ) : (
          <>
            {submittingPrimary && (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isSuspended ? t.org.trafficResumeBtn : t.org.trafficSuspendBtn}
            </span>
          </>
        )}
      </button>

      {onOpenTrafficDocumentation && (
        <div className="pt-1.5 flex justify-center">
          <button
            type="button"
            onClick={onOpenTrafficDocumentation}
            className={`text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
              variant === 'mobile' ? 'min-h-[40px] py-1.5 px-2' : 'py-1 px-2'
            }`}
          >
            {t.org.trafficLimitTrafficDocLink}
          </button>
        </div>
      )}
    </div>
  );

  const timerTitleAndSwitch = (
    <div className="py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <button
            type="button"
            aria-expanded={autoResumeInfoOpen}
            onClick={() => setAutoResumeInfoOpen((prev) => !prev)}
            className="text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            {t.org.trafficSuspendAutoResumeLabel}
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isTimerChecked}
          aria-label={t.org.trafficSuspendAutoResumeLabel}
          disabled={savingTimer || submittingPrimary}
          onMouseDown={() => {
            skipBlurCommitRef.current = true;
          }}
          onClick={() => {
            skipBlurCommitRef.current = false;
            void handleToggleAutoResumeSwitch();
          }}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
            isTimerChecked ? 'bg-blue-600' : 'bg-slate-200'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
              isTimerChecked ? 'translate-x-[22px]' : 'translate-x-[2px]'
            }`}
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {autoResumeInfoOpen && (
          <motion.p
            initial={
              shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
            }
            animate={
              shouldReduceMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }
            }
            exit={
              shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
            }
            transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            className="overflow-hidden text-xs text-slate-500 leading-relaxed mt-1.5"
          >
            {t.org.trafficSuspendAutoResumeDesc}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Active clickable countdown (tap to edit) */}
      {!desktopTimerEditing &&
        remainingSeconds !== null &&
        remainingSeconds > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={openTimerEditor}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline tabular-nums cursor-pointer transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {t.org.trafficSuspendStatusCountdown(
                formatCountdownHms(remainingSeconds),
              )}
            </button>
            {timerSavedOk && (
              <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" aria-hidden="true" />
            )}
          </div>
        )}

      {/* Desktop-only inline time editor (no floating modal on desktop) */}
      {variant === 'desktop' && desktopTimerEditing && (
        <div
          tabIndex={-1}
          onBlur={(e) => {
            if (skipBlurCommitRef.current) {
              skipBlurCommitRef.current = false;
              return;
            }
            const nextFocus = e.relatedTarget as Node | null;
            if (nextFocus && e.currentTarget.contains(nextFocus)) {
              return;
            }
            void commitTimerAndClose();
          }}
          className="mt-3 pt-2.5 space-y-2"
        >
          <div className="grid grid-cols-3 gap-2.5 max-w-sm">
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-2">
              <label
                htmlFor={`desktop-suspend-hours-${service.id}`}
                className="block text-[10px] font-medium text-slate-500"
              >
                {t.org.trafficSuspendHoursLabel}
              </label>
              <input
                id={`desktop-suspend-hours-${service.id}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoFocus
                value={hoursInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '');
                  setHoursInput(
                    digits ? String(Math.min(8760, Number(digits))) : '',
                  );
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void commitTimerAndClose();
                  }
                }}
                placeholder="0"
                autoComplete="off"
                className="w-full bg-transparent text-base font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-0.5"
              />
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-2">
              <label
                htmlFor={`desktop-suspend-minutes-${service.id}`}
                className="block text-[10px] font-medium text-slate-500"
              >
                {t.org.trafficSuspendMinutesLabel}
              </label>
              <input
                id={`desktop-suspend-minutes-${service.id}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={minutesInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '');
                  setMinutesInput(
                    digits ? String(Math.min(59, Number(digits))) : '',
                  );
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void commitTimerAndClose();
                  }
                }}
                placeholder="0"
                autoComplete="off"
                className="w-full bg-transparent text-base font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-0.5"
              />
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-2">
              <label
                htmlFor={`desktop-suspend-seconds-${service.id}`}
                className="block text-[10px] font-medium text-slate-500"
              >
                {t.org.trafficSuspendSecondsLabel}
              </label>
              <input
                id={`desktop-suspend-seconds-${service.id}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={secondsInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '');
                  setSecondsInput(
                    digits ? String(Math.min(59, Number(digits))) : '',
                  );
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void commitTimerAndClose();
                  }
                }}
                placeholder="0"
                autoComplete="off"
                className="w-full bg-transparent text-base font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-0.5"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            {t.org.trafficSuspendDesktopAutoSaveHint}
          </p>
        </div>
      )}
    </div>
  );

  const messageTitleAndSwitch = (
    <div className="py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <button
            type="button"
            aria-expanded={customMsgInfoOpen}
            onClick={() => setCustomMsgInfoOpen((prev) => !prev)}
            className="text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            {t.org.trafficSuspendCustomMsgLabel}
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isMessageChecked}
          aria-label={t.org.trafficSuspendCustomMsgLabel}
          disabled={savingMessage || submittingPrimary}
          onMouseDown={() => {
            skipBlurCommitRef.current = true;
          }}
          onClick={() => {
            skipBlurCommitRef.current = false;
            void handleToggleCustomMsgSwitch();
          }}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
            isMessageChecked ? 'bg-blue-600' : 'bg-slate-200'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
              isMessageChecked ? 'translate-x-[22px]' : 'translate-x-[2px]'
            }`}
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {customMsgInfoOpen && (
          <motion.p
            initial={
              shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
            }
            animate={
              shouldReduceMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }
            }
            exit={
              shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
            }
            transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            className="overflow-hidden text-xs text-slate-500 leading-relaxed mt-1.5"
          >
            {t.org.trafficSuspendCustomMsgDesc}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Active clickable custom message (tap to edit) */}
      {!desktopMsgEditing && savedSuspendMessage && (
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={openMsgEditor}
            className="text-left text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline break-words cursor-pointer transition-colors focus-visible:outline-none focus-visible:underline"
          >
            {savedSuspendMessage}
          </button>
          {messageSavedOk && (
            <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5] shrink-0" aria-hidden="true" />
          )}
        </div>
      )}

      {/* Desktop-only inline message editor (no floating modal on desktop) */}
      {variant === 'desktop' && desktopMsgEditing && (
        <div
          onBlur={() => {
            if (skipBlurCommitRef.current) {
              skipBlurCommitRef.current = false;
              return;
            }
            void commitMessageAndClose();
          }}
          className="mt-3 pt-2.5 space-y-1.5"
        >
          <input
            id={`desktop-suspend-custom-msg-${service.id}`}
            type="text"
            maxLength={280}
            autoFocus
            value={customMsgInput}
            onChange={(e) => setCustomMsgInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void commitMessageAndClose();
              }
            }}
            placeholder={t.org.trafficSuspendCustomMsgPlaceholder}
            autoComplete="off"
            className="w-full rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300"
          />
          <p className="text-[11px] text-slate-400">
            {t.org.trafficSuspendDesktopAutoSaveHint}
          </p>
        </div>
      )}
    </div>
  );

  // Full-screen clean desktop layout (no floating modals)
  if (variant === 'desktop') {
    return (
      <div className="flex-1 min-h-0 bg-white overflow-y-auto px-8 lg:px-14 py-8 lg:py-12 flex flex-col">
        {!isSuspended ? (
          <div className="max-w-lg w-full mx-auto flex-1 flex flex-col justify-between gap-8 py-4">
            <div className="space-y-4">
              {apiKeyBlock}
              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="pt-5 border-t border-slate-200/75">
              {primaryActionButton}
            </div>
          </div>
        ) : (
          <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col justify-center">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-5 space-y-6">
                {apiKeyBlock}

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-2">{primaryActionButton}</div>
              </div>

              <div className="lg:col-span-7 divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
                {timerTitleAndSwitch}
                {messageTitleAndSwitch}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Mobile layout with minimal rows & floating tap-outside-to-save modals
  return (
    <>
      <div className="flex-1 min-h-0 bg-white overflow-y-auto px-5 py-5 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          {apiKeyBlock}

          {isSuspended && (
            <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
              {timerTitleAndSwitch}
              {messageTitleAndSwitch}
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200/75 shrink-0">
          {primaryActionButton}
        </div>
      </div>

      {/* Mobile floating timer modal — auto-saves when tapping outside */}
      <AnimatePresence>
        {mobileModal === 'timer' && (
          <div
            className="fixed inset-0 z-[70] lg:hidden flex items-center justify-center p-5 bg-slate-950/35 backdrop-blur-[2px]"
            onClick={() => void commitTimerAndClose()}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t.org.trafficSuspendAutoResumeLabel}
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 8 }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 6 }
              }
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[332px] rounded-3xl bg-white border border-slate-200/90 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.3)] p-5 space-y-4"
            >
              <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                {t.org.trafficSuspendAutoResumeLabel}
              </h3>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 px-2.5 py-2.5">
                  <label
                    htmlFor={`mobile-suspend-hours-${service.id}`}
                    className="block text-[10px] font-medium text-slate-500"
                  >
                    {t.org.trafficSuspendHoursLabel}
                  </label>
                  <input
                    id={`mobile-suspend-hours-${service.id}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoFocus
                    value={hoursInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setHoursInput(
                        digits ? String(Math.min(8760, Number(digits))) : '',
                      );
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void commitTimerAndClose();
                      }
                    }}
                    placeholder="0"
                    autoComplete="off"
                    className="w-full bg-transparent text-lg font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-1"
                  />
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 px-2.5 py-2.5">
                  <label
                    htmlFor={`mobile-suspend-minutes-${service.id}`}
                    className="block text-[10px] font-medium text-slate-500"
                  >
                    {t.org.trafficSuspendMinutesLabel}
                  </label>
                  <input
                    id={`mobile-suspend-minutes-${service.id}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={minutesInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setMinutesInput(
                        digits ? String(Math.min(59, Number(digits))) : '',
                      );
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void commitTimerAndClose();
                      }
                    }}
                    placeholder="0"
                    autoComplete="off"
                    className="w-full bg-transparent text-lg font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-1"
                  />
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 px-2.5 py-2.5">
                  <label
                    htmlFor={`mobile-suspend-seconds-${service.id}`}
                    className="block text-[10px] font-medium text-slate-500"
                  >
                    {t.org.trafficSuspendSecondsLabel}
                  </label>
                  <input
                    id={`mobile-suspend-seconds-${service.id}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={secondsInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setSecondsInput(
                        digits ? String(Math.min(59, Number(digits))) : '',
                      );
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void commitTimerAndClose();
                      }
                    }}
                    placeholder="0"
                    autoComplete="off"
                    className="w-full bg-transparent text-lg font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-1"
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-400 text-center">
                {t.org.trafficSuspendTapOutsideSaveHint}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile floating custom message modal — auto-saves when tapping outside */}
      <AnimatePresence>
        {mobileModal === 'message' && (
          <div
            className="fixed inset-0 z-[70] lg:hidden flex items-center justify-center p-5 bg-slate-950/35 backdrop-blur-[2px]"
            onClick={() => void commitMessageAndClose()}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t.org.trafficSuspendCustomMsgLabel}
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 8 }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 6 }
              }
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[332px] rounded-3xl bg-white border border-slate-200/90 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.3)] p-5 space-y-4"
            >
              <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                {t.org.trafficSuspendCustomMsgLabel}
              </h3>

              <input
                id={`mobile-suspend-custom-msg-${service.id}`}
                type="text"
                maxLength={280}
                autoFocus
                value={customMsgInput}
                onChange={(e) => setCustomMsgInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void commitMessageAndClose();
                  }
                }}
                placeholder={t.org.trafficSuspendCustomMsgPlaceholder}
                autoComplete="off"
                className="w-full rounded-xl border border-slate-200/90 bg-slate-50/75 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300"
              />

              <p className="text-[11px] text-slate-400 text-center">
                {t.org.trafficSuspendTapOutsideSaveHint}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
