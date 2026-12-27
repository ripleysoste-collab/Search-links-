import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Copy, Eye, EyeOff, Loader2 } from 'lucide-react';
import {
  fetchCloudApiKey,
  rotateCloudApiKeyRequest,
  type CloudApiKeyRecord,
} from '../lib/cloudApiClient';
import { DataPanelSpinner } from './DataPanelSpinner';
import { useI18n } from '../lib/i18n';

interface CloudApiKeyViewProps {
  userId: string;
  variant: 'desktop' | 'mobile';
  isPanelAdmin?: boolean;
}

export function CloudApiKeyView({
  userId,
  variant,
  isPanelAdmin = false,
}: CloudApiKeyViewProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const rotateInputRef = useRef<HTMLInputElement>(null);
  const rotatingGuardRef = useRef(false);

  const [record, setRecord] = useState<CloudApiKeyRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rotateConfirmOpen, setRotateConfirmOpen] = useState(false);
  const [rotateInput, setRotateInput] = useState('');
  const [isRotating, setIsRotating] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);
  const [rotateSuccessMessage, setRotateSuccessMessage] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setShowKey(false);
    setCopied(false);
    setRotateConfirmOpen(false);
    setRotateInput('');
    setRotateError(null);
    setRotateSuccessMessage(null);

    void fetchCloudApiKey().then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setRecord(res.data);
      } else {
        setRecord(null);
        setLoadError(res.error || t.cloudApi.loadError);
      }
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [userId, t.cloudApi.loadError]);

  useEffect(() => {
    if (!rotateConfirmOpen) return;
    const timer = window.setTimeout(() => {
      rotateInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [rotateConfirmOpen]);

  const handleCopyKey = async () => {
    if (!record?.apiKey) return;
    try {
      await navigator.clipboard.writeText(record.apiKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleOpenRotateConfirm = () => {
    if (isRotating || !record) return;
    setRotateError(null);
    setRotateSuccessMessage(null);
    setRotateInput('');
    setRotateConfirmOpen((prev) => !prev);
  };

  const executeRotate = async () => {
    if (rotatingGuardRef.current || isRotating) return;
    rotatingGuardRef.current = true;
    setIsRotating(true);
    setRotateError(null);

    try {
      const res = await rotateCloudApiKeyRequest();
      if (!res.ok || !res.data) {
        setRotateError(res.error || t.cloudApi.rotateError);
        setRotateInput('');
        return;
      }

      setRecord(res.data);
      setLoadError(null);
      setRotateConfirmOpen(false);
      setRotateInput('');
      setShowKey(false);
      setCopied(false);
      setRotateSuccessMessage(t.cloudApi.rotateSuccess);
    } catch {
      setRotateError(t.cloudApi.rotateError);
      setRotateInput('');
    } finally {
      rotatingGuardRef.current = false;
      setIsRotating(false);
    }
  };

  const handleRotateInputChange = (value: string) => {
    setRotateInput(value);
    if (rotateError) setRotateError(null);
    const normalizedTyped = value.trim().toLowerCase();
    const normalizedExpected = t.connectServer.disconnectConfirmPhrase
      .trim()
      .toLowerCase();
    if (normalizedTyped === normalizedExpected && !isRotating) {
      void executeRotate();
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
      <div className="space-y-3.5">
        <div>
          <label
            htmlFor={`cloud-api-key-input-${variant}`}
            className="block text-xs font-medium text-slate-950 mb-1.5"
          >
            {t.cloudApi.fieldLabel}
          </label>
          <div
            className={`rounded-2xl border border-slate-200/90 bg-slate-50/75 flex items-center gap-1 px-3.5 ${boxHeightClass}`}
          >
            {isLoading ? (
              <div className="flex-1 min-w-0 flex items-center min-h-[20px]">
                <DataPanelSpinner inline size="sm" />
              </div>
            ) : (
              <input
                id={`cloud-api-key-input-${variant}`}
                type={showKey ? 'text' : 'password'}
                readOnly
                value={record?.apiKey || ''}
                placeholder="sl_cloud_..."
                aria-label={t.cloudApi.fieldAria}
                autoComplete="off"
                className="flex-1 min-w-0 bg-transparent font-mono text-xs tracking-wide text-slate-800 focus:outline-none select-all"
              />
            )}

            <button
              type="button"
              disabled={isLoading || !record?.apiKey}
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? t.cloudApi.hideAria : t.cloudApi.showAria}
              title={showKey ? t.cloudApi.hideAria : t.cloudApi.showAria}
              className={`${iconButtonClass} disabled:opacity-40 disabled:cursor-default`}
            >
              {showKey ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              disabled={isLoading || !record?.apiKey}
              onClick={() => void handleCopyKey()}
              aria-label={t.cloudApi.copyAria}
              title={copied ? t.common.copiedFem : t.common.copy}
              className={`${iconButtonClass} disabled:opacity-40 disabled:cursor-default`}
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
          </div>
        </div>

        {loadError && (
          <p role="alert" className="text-xs font-medium text-rose-600 leading-relaxed">
            {loadError}
          </p>
        )}

        {rotateError && (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {rotateError}
          </p>
        )}

        {rotateSuccessMessage && (
          <p
            role="status"
            className="flex items-start gap-2 text-xs font-medium text-emerald-700"
          >
            <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{rotateSuccessMessage}</span>
          </p>
        )}

        {isPanelAdmin && (
          <div className={variant === 'desktop' ? 'pt-3' : 'pt-2.5'}>
            <p className="text-xs font-medium text-slate-900 mb-2.5">
              {t.cloudApi.capabilitiesTitle}
            </p>
            <ul className="space-y-1.5">
              {t.cloudApi.capabilitiesItems.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-[13px] leading-snug text-slate-600"
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-blue-600/75 shrink-0"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bottom CTA & Auto-Confirm Inline Box */}
      <div className="pt-4 border-t border-slate-200/75 shrink-0 space-y-3.5">
        <AnimatePresence initial={false}>
          {rotateConfirmOpen && (
            <motion.div
              key="rotate-cloud-api-confirm-box"
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 4, height: 0 }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, height: 'auto' }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 4, height: 0 }
              }
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-3.5 space-y-2.5">
                <p className="text-[12px] leading-relaxed text-slate-700">
                  {t.cloudApi.rotateConfirmPrompt}{' '}
                  <span className="font-semibold text-slate-950">
                    {t.connectServer.disconnectConfirmPhrase}
                  </span>
                </p>

                <input
                  ref={rotateInputRef}
                  type="text"
                  value={rotateInput}
                  disabled={isRotating}
                  onChange={(e) => handleRotateInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                    }
                  }}
                  placeholder={t.connectServer.disconnectConfirmPlaceholder}
                  aria-label={t.cloudApi.rotateConfirmInputAria}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600/75 transition-colors disabled:opacity-60"
                />

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    disabled={isRotating}
                    onClick={() => {
                      setRotateConfirmOpen(false);
                      setRotateInput('');
                    }}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-45"
                  >
                    {t.common.cancel}
                  </button>

                  {isRotating && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-600">
                      <Loader2
                        className="w-3 h-3 animate-spin"
                        aria-hidden="true"
                      />
                      {t.cloudApi.rotatingAction}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          disabled={isLoading || isRotating || !record?.apiKey}
          onClick={handleOpenRotateConfirm}
          className={`w-full rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
            variant === 'mobile' ? 'min-h-[48px] py-3' : 'py-3'
          }`}
        >
          {isRotating && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isRotating ? t.cloudApi.rotatingAction : t.cloudApi.rotateAction}
          </span>
        </button>
      </div>
    </div>
  );
}
