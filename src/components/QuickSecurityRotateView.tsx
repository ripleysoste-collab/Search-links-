import { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  fetchServiceTrafficLimits,
  rotateQuickSecuritySecret,
} from '../lib/accountActionsClient';
import { useI18n } from '../lib/i18n';

interface QuickSecurityRotateViewProps {
  service: OrganizationServiceItem;
  initialSecret?: string;
  variant: 'desktop' | 'mobile';
  onSecretRotated?: (nextSecret: string) => void;
}

export function QuickSecurityRotateView({
  service,
  initialSecret = '',
  variant,
  onSecretRotated,
}: QuickSecurityRotateViewProps) {
  const { t } = useI18n();
  const [secretKey, setSecretKey] = useState(initialSecret);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [secretCopied, setSecretCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(!initialSecret);
  const [isRotating, setIsRotating] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);
  const [rotateSuccess, setRotateSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setSecretKey(initialSecret);
    setShowSecretKey(false);
    setSecretCopied(false);
    setIsLoading(!initialSecret);
    setIsRotating(false);
    setRotateError(null);
    setRotateSuccess(null);

    if (!initialSecret) {
      void fetchServiceTrafficLimits(service.id)
        .then((res) => {
          if (!active || !res) return;
          if (res.rule.quickSecuritySecret) {
            setSecretKey(res.rule.quickSecuritySecret);
          }
        })
        .finally(() => {
          if (active) {
            setIsLoading(false);
          }
        });
    }

    return () => {
      active = false;
    };
  }, [service.id, initialSecret]);

  const handleCopySecret = async () => {
    if (!secretKey) return;
    try {
      await navigator.clipboard.writeText(secretKey);
      setSecretCopied(true);
      window.setTimeout(() => setSecretCopied(false), 1600);
    } catch {
      setSecretCopied(false);
    }
  };

  const handleRotate = async () => {
    if (isRotating) return;
    setIsRotating(true);
    setRotateError(null);
    setRotateSuccess(null);
    try {
      const result = await rotateQuickSecuritySecret(service.id);
      const nextSecret = result.rule.quickSecuritySecret || '';
      if (nextSecret) {
        setSecretKey(nextSecret);
        onSecretRotated?.(nextSecret);
      }
      setCopiedReset();
      setRotateSuccess(t.org.quickSecurityRotateSuccess);
    } catch (err) {
      setRotateError(
        err instanceof Error && err.message
          ? err.message
          : t.org.quickSecurityRotateError,
      );
    } finally {
      setIsRotating(false);
    }
  };

  function setCopiedReset() {
    setSecretCopied(false);
    setShowSecretKey(false);
  }

  const containerPadding = variant === 'desktop' ? 'px-8 py-7' : 'px-5 py-5';
  const boxHeightClass = variant === 'desktop' ? 'py-2.5' : 'min-h-[46px] py-2';
  const iconButtonClass =
    variant === 'desktop'
      ? 'w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400'
      : 'w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 active:text-slate-950 active:bg-slate-200/60 transition-colors cursor-pointer shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400';

  return (
    <div
      className={`flex-1 min-h-0 bg-white overflow-y-auto ${containerPadding} flex flex-col justify-between gap-6`}
    >
      <div className="space-y-3">
        <label
          htmlFor={`quick-security-rotate-secret-${variant}-${service.id}`}
          className="block text-[15px] font-semibold tracking-tight text-slate-950 truncate"
        >
          {t.org.trafficLimitQuickSecurityLabel}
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
              id={`quick-security-rotate-secret-${variant}-${service.id}`}
              type={showSecretKey ? 'text' : 'password'}
              readOnly
              value={secretKey}
              placeholder="••••••••••••••••••••••••••••••••••••••••••••••"
              aria-label={t.org.trafficLimitSecretAria}
              autoComplete="off"
              className="flex-1 min-w-0 bg-transparent font-mono text-xs tracking-wide text-slate-800 placeholder:text-slate-400 focus:outline-none select-all"
            />
          )}

          <button
            type="button"
            disabled={isLoading || !secretKey}
            onClick={() => setShowSecretKey((prev) => !prev)}
            aria-label={
              showSecretKey
                ? t.org.trafficLimitHideSecretAria
                : t.org.trafficLimitShowSecretAria
            }
            title={
              showSecretKey
                ? t.org.trafficLimitHideSecretAria
                : t.org.trafficLimitShowSecretAria
            }
            className={iconButtonClass}
          >
            {showSecretKey ? (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={isLoading || !secretKey}
            onClick={() => void handleCopySecret()}
            aria-label={t.org.trafficLimitCopySecretAria}
            title={secretCopied ? t.common.copiedFem : t.common.copy}
            className={iconButtonClass}
          >
            {secretCopied ? (
              <Check
                className="w-4 h-4 text-emerald-600 stroke-[2.4]"
                aria-hidden="true"
              />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {rotateError && (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {rotateError}
          </p>
        )}

        {rotateSuccess && (
          <p
            role="status"
            className="flex items-start gap-2 text-xs font-medium text-emerald-700"
          >
            <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{rotateSuccess}</span>
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200/75 shrink-0">
        <button
          type="button"
          disabled={isLoading || isRotating}
          onClick={() => void handleRotate()}
          className={`w-full rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
            variant === 'mobile' ? 'min-h-[48px] py-3' : 'py-3'
          }`}
        >
          {isRotating && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isRotating
              ? t.org.quickSecurityRotatingBtn
              : t.org.quickSecurityRotateBtn}
          </span>
        </button>
      </div>
    </div>
  );
}
