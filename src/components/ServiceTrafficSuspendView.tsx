import { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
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

  const [autoResumeOpen, setAutoResumeOpen] = useState(false);
  const [hoursInput, setHoursInput] = useState('');
  const [minutesInput, setMinutesInput] = useState('');
  const [secondsInput, setSecondsInput] = useState('');

  const [customMsgOpen, setCustomMsgOpen] = useState(false);
  const [customMsgInput, setCustomMsgInput] = useState('');

  const [timerSavedOk, setTimerSavedOk] = useState(false);
  const [messageSavedOk, setMessageSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyServerState = (
    suspend: ServiceTrafficSuspendState,
    options?: { syncInputs?: boolean },
  ) => {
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
      setAutoResumeOpen(false);
      setCustomMsgOpen(false);
      setHoursInput('');
      setMinutesInput('');
      setSecondsInput('');
      setCustomMsgInput('');
      return;
    }

    if (options?.syncInputs !== false) {
      const hasTimer = Boolean(suspend.suspendedUntil && computedRemaining);
      setAutoResumeOpen(hasTimer);
      if (hasTimer && computedRemaining) {
        const parts = splitSecondsToFields(computedRemaining);
        setHoursInput(parts.hours);
        setMinutesInput(parts.minutes);
        setSecondsInput(parts.seconds);
      } else {
        setHoursInput('');
        setMinutesInput('');
        setSecondsInput('');
      }

      const hasMsg = Boolean(suspend.suspendMessage);
      setCustomMsgOpen(hasMsg);
      setCustomMsgInput(suspend.suspendMessage || '');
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
    setAutoResumeOpen(false);
    setHoursInput('');
    setMinutesInput('');
    setSecondsInput('');
    setCustomMsgOpen(false);
    setCustomMsgInput('');
    setTimerSavedOk(false);
    setMessageSavedOk(false);
    setErrorMsg(null);

    void fetchServiceTrafficSuspend(service.id).then((res) => {
      if (!active) return;
      if (res?.suspend) {
        applyServerState(res.suspend, { syncInputs: true });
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
            applyServerState(res.suspend, { syncInputs: true });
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
    if (loading || submittingPrimary || savingTimer || savingMessage) return;
    setErrorMsg(null);
    setSubmittingPrimary(true);
    try {
      const nextSuspended = !isSuspended;
      const res = await saveServiceTrafficSuspend({
        serviceId: service.id,
        isSuspended: nextSuspended,
      });
      applyServerState(res.suspend, { syncInputs: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.org.trafficSuspendError,
      );
    } finally {
      setSubmittingPrimary(false);
    }
  };

  const handleToggleAutoResumeSwitch = async () => {
    if (!isSuspended || savingTimer || submittingPrimary) return;
    setErrorMsg(null);
    const nextOpen = !autoResumeOpen;
    if (nextOpen) {
      setAutoResumeOpen(true);
      return;
    }

    setAutoResumeOpen(false);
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
      applyServerState(res.suspend, { syncInputs: false });
      setSuspendedUntil(res.suspend.suspendedUntil);
    } catch (err) {
      setAutoResumeOpen(true);
      setErrorMsg(
        err instanceof Error ? err.message : t.org.trafficSuspendError,
      );
    } finally {
      setSavingTimer(false);
    }
  };

  const handleApplyTimer = async () => {
    if (!isSuspended || savingTimer || submittingPrimary) return;
    setErrorMsg(null);

    const h = Math.max(0, Math.min(8760, Number(hoursInput) || 0));
    const m = Math.max(0, Math.min(59, Number(minutesInput) || 0));
    const s = Math.max(0, Math.min(59, Number(secondsInput) || 0));
    const totalDuration = h * 3600 + m * 60 + s;

    if (totalDuration < 1) {
      setErrorMsg(t.org.trafficSuspendNeedDurationError);
      return;
    }

    setSavingTimer(true);
    try {
      const res = await saveServiceTrafficSuspend({
        serviceId: service.id,
        isSuspended: true,
        autoResumeEnabled: true,
        durationSeconds: totalDuration,
        preserveMessage: true,
      });
      applyServerState(res.suspend, { syncInputs: false });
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

  const handleToggleCustomMsgSwitch = async () => {
    if (!isSuspended || savingMessage || submittingPrimary) return;
    setErrorMsg(null);
    const nextOpen = !customMsgOpen;
    if (nextOpen) {
      setCustomMsgOpen(true);
      return;
    }

    setCustomMsgOpen(false);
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
      applyServerState(res.suspend, { syncInputs: false });
      setSavedSuspendMessage(res.suspend.suspendMessage || '');
    } catch (err) {
      setCustomMsgOpen(true);
      setErrorMsg(
        err instanceof Error ? err.message : t.org.trafficSuspendError,
      );
    } finally {
      setSavingMessage(false);
    }
  };

  const handleApplyMessage = async () => {
    if (!isSuspended || savingMessage || submittingPrimary) return;
    setErrorMsg(null);

    const trimmedMsg = customMsgInput.trim().slice(0, 280);
    setSavingMessage(true);
    try {
      const res = await saveServiceTrafficSuspend({
        serviceId: service.id,
        isSuspended: true,
        customMessageEnabled: trimmedMsg.length > 0,
        suspendMessage: trimmedMsg,
        preserveTimer: true,
      });
      applyServerState(res.suspend, { syncInputs: false });
      setSavedSuspendMessage(res.suspend.suspendMessage || '');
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

  const containerPadding = variant === 'desktop' ? 'px-8 py-7' : 'px-5 py-5';
  const boxHeightClass = variant === 'desktop' ? 'py-2.5' : 'min-h-[46px] py-2';
  const iconButtonClass =
    variant === 'desktop'
      ? 'w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400'
      : 'w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 active:text-slate-950 active:bg-slate-200/60 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400';

  return (
    <div
      className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding} flex flex-col justify-between gap-6`}
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
            {service.name}
          </h2>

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
              aria-label={
                showApiKey ? t.org.hideApiKeyAria : t.org.showApiKeyAria
              }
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

        {isSuspended && (
          <div className="space-y-3.5">
            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/55 px-4 py-3">
              <p className="text-xs font-semibold text-rose-800">
                {t.org.trafficSuspendStatusActive}
              </p>
              <p className="text-[11px] text-rose-700/90 mt-0.5 tabular-nums">
                {remainingSeconds !== null && remainingSeconds > 0
                  ? t.org.trafficSuspendStatusCountdown(
                      formatCountdownHms(remainingSeconds),
                    )
                  : t.org.trafficSuspendStatusIndefinite}
              </p>
            </div>

            <div className="traffic-card-shell relative rounded-2xl p-[1px] overflow-hidden">
              <div
                aria-hidden="true"
                className="traffic-card-glow"
                style={{ animationDelay: '-1.2s' }}
              />
              <div className="relative z-10 w-full rounded-[15px] bg-white">
                <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-slate-900 leading-snug">
                      {t.org.trafficSuspendAutoResumeLabel}
                    </span>
                    <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                      {t.org.trafficSuspendAutoResumeDesc}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoResumeOpen}
                    aria-label={t.org.trafficSuspendAutoResumeLabel}
                    disabled={savingTimer || submittingPrimary}
                    onClick={() => void handleToggleAutoResumeSwitch()}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                      autoResumeOpen ? 'bg-blue-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        autoResumeOpen ? 'translate-x-[22px]' : 'translate-x-[2px]'
                      }`}
                    />
                  </button>
                </div>

                {autoResumeOpen && (
                  <div className="px-4 pb-3.5 pt-2.5 border-t border-slate-100 space-y-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-2">
                        <label
                          htmlFor={`suspend-hours-${variant}-${service.id}`}
                          className="block text-[10px] font-medium text-slate-500"
                        >
                          {t.org.trafficSuspendHoursLabel}
                        </label>
                        <input
                          id={`suspend-hours-${variant}-${service.id}`}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={hoursInput}
                          onChange={(e) => {
                            setErrorMsg(null);
                            const digits = e.target.value.replace(/[^\d]/g, '');
                            if (!digits) {
                              setHoursInput('');
                              return;
                            }
                            setHoursInput(
                              String(Math.min(8760, Number(digits))),
                            );
                          }}
                          placeholder="0"
                          autoComplete="off"
                          className="w-full bg-transparent text-base font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-1"
                        />
                      </div>

                      <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-2">
                        <label
                          htmlFor={`suspend-minutes-${variant}-${service.id}`}
                          className="block text-[10px] font-medium text-slate-500"
                        >
                          {t.org.trafficSuspendMinutesLabel}
                        </label>
                        <input
                          id={`suspend-minutes-${variant}-${service.id}`}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={minutesInput}
                          onChange={(e) => {
                            setErrorMsg(null);
                            const digits = e.target.value.replace(/[^\d]/g, '');
                            if (!digits) {
                              setMinutesInput('');
                              return;
                            }
                            setMinutesInput(
                              String(Math.min(59, Number(digits))),
                            );
                          }}
                          placeholder="0"
                          autoComplete="off"
                          className="w-full bg-transparent text-base font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-1"
                        />
                      </div>

                      <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-2">
                        <label
                          htmlFor={`suspend-seconds-${variant}-${service.id}`}
                          className="block text-[10px] font-medium text-slate-500"
                        >
                          {t.org.trafficSuspendSecondsLabel}
                        </label>
                        <input
                          id={`suspend-seconds-${variant}-${service.id}`}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={secondsInput}
                          onChange={(e) => {
                            setErrorMsg(null);
                            const digits = e.target.value.replace(/[^\d]/g, '');
                            if (!digits) {
                              setSecondsInput('');
                              return;
                            }
                            setSecondsInput(
                              String(Math.min(59, Number(digits))),
                            );
                          }}
                          placeholder="0"
                          autoComplete="off"
                          className="w-full bg-transparent text-base font-semibold tracking-tight text-slate-950 tabular-nums focus:outline-none mt-1"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {timerSavedOk && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                          <Check className="w-3.5 h-3.5 stroke-[2.4]" aria-hidden="true" />
                          {t.org.trafficSuspendSavedOk}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={savingTimer || submittingPrimary}
                        onClick={() => void handleApplyTimer()}
                        className={`rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 px-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                          variant === 'mobile' ? 'min-h-[38px]' : 'py-2'
                        }`}
                      >
                        {savingTimer && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        )}
                        <span>
                          {savingTimer
                            ? t.org.trafficSuspendSavingBtn
                            : t.org.trafficSuspendApplyBtn}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="traffic-card-shell relative rounded-2xl p-[1px] overflow-hidden">
              <div
                aria-hidden="true"
                className="traffic-card-glow"
                style={{ animationDelay: '-2.8s' }}
              />
              <div className="relative z-10 w-full rounded-[15px] bg-white">
                <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-slate-900 leading-snug">
                      {t.org.trafficSuspendCustomMsgLabel}
                    </span>
                    <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                      {t.org.trafficSuspendCustomMsgDesc}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={customMsgOpen}
                    aria-label={t.org.trafficSuspendCustomMsgLabel}
                    disabled={savingMessage || submittingPrimary}
                    onClick={() => void handleToggleCustomMsgSwitch()}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                      customMsgOpen ? 'bg-blue-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        customMsgOpen ? 'translate-x-[22px]' : 'translate-x-[2px]'
                      }`}
                    />
                  </button>
                </div>

                {customMsgOpen && (
                  <div className="px-4 pb-3.5 pt-2.5 border-t border-slate-100 space-y-2.5">
                    <input
                      id={`suspend-custom-msg-${variant}-${service.id}`}
                      type="text"
                      maxLength={280}
                      value={customMsgInput}
                      onChange={(e) => {
                        setErrorMsg(null);
                        setCustomMsgInput(e.target.value);
                      }}
                      placeholder={t.org.trafficSuspendCustomMsgPlaceholder}
                      autoComplete="off"
                      className={`w-full rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 ${
                        variant === 'mobile' ? 'min-h-[42px] py-2' : 'py-2.5'
                      }`}
                    />

                    <div className="flex items-center justify-end gap-2">
                      {messageSavedOk && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                          <Check className="w-3.5 h-3.5 stroke-[2.4]" aria-hidden="true" />
                          {t.org.trafficSuspendSavedOk}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={savingMessage || submittingPrimary}
                        onClick={() => void handleApplyMessage()}
                        className={`rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 px-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                          variant === 'mobile' ? 'min-h-[38px]' : 'py-2'
                        }`}
                      >
                        {savingMessage && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        )}
                        <span>
                          {savingMessage
                            ? t.org.trafficSuspendSavingBtn
                            : t.org.trafficSuspendApplyBtn}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-rose-600 leading-snug">
            {errorMsg}
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200/75 shrink-0">
        <button
          type="button"
          disabled={loading || submittingPrimary}
          onClick={() => void handleTogglePrimarySuspend()}
          className={`w-full rounded-2xl active:scale-[0.99] disabled:opacity-65 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
            isSuspended
              ? 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-600/40'
              : 'bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-600/40'
          } ${variant === 'mobile' ? 'min-h-[48px] py-3' : 'py-3'}`}
        >
          {submittingPrimary && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isSuspended ? t.org.trafficResumeBtn : t.org.trafficSuspendBtn}
          </span>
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
    </div>
  );
}
