import { useEffect, useState } from 'react';
import { Check, Copy, Crown, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  CLIENT_ANTI_BURST_BY_TIER,
  fetchServiceTrafficLimits,
  rotateQuickSecuritySecret,
  saveServiceTrafficLimits,
  type PlanTier,
} from '../lib/accountActionsClient';
import { useI18n } from '../lib/i18n';

const QUICK_SECURITY_SIGNATURE_HEADER = 'X-SearchLink-Signature';

interface ServiceTrafficSecurityViewProps {
  service: OrganizationServiceItem;
  planTier: PlanTier;
  variant: 'desktop' | 'mobile';
  onOpenQuickSecuritySchema?: () => void;
  onOpenTrafficDocumentation?: () => void;
}

export function ServiceTrafficSecurityView({
  service,
  planTier,
  variant,
  onOpenQuickSecuritySchema,
  onOpenTrafficDocumentation,
}: ServiceTrafficSecurityViewProps) {
  const { t } = useI18n();
  const [activePlanTier, setActivePlanTier] = useState<PlanTier>(planTier);
  const [quickSecurityEnabled, setQuickSecurityEnabled] = useState(false);
  const [antiBurstEnabled, setAntiBurstEnabled] = useState(planTier === 'free');
  const [quickSecuritySecret, setQuickSecuritySecret] = useState('');
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [secretCopied, setSecretCopied] = useState(false);
  const [headerCopied, setHeaderCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [savingToggle, setSavingToggle] = useState<'quick' | 'burst' | null>(
    null,
  );
  const [isRotating, setIsRotating] = useState(false);
  const [rotateSuccess, setRotateSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [premiumNotice, setPremiumNotice] = useState<string | null>(null);

  const isFreePlan = activePlanTier === 'free';
  const effectiveQuickSecurityEnabled = isFreePlan ? false : quickSecurityEnabled;
  const effectiveAntiBurstEnabled = isFreePlan ? true : antiBurstEnabled;
  const effectiveQuickSecuritySecret = isFreePlan ? '' : quickSecuritySecret;

  useEffect(() => {
    setActivePlanTier(planTier);
    if (planTier === 'free') {
      setAntiBurstEnabled(true);
      setQuickSecurityEnabled(false);
      setQuickSecuritySecret('');
      setShowSecretKey(false);
    }
  }, [planTier]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setQuickSecurityEnabled(false);
    setAntiBurstEnabled(planTier === 'free');
    setQuickSecuritySecret('');
    setShowSecretKey(false);
    setSecretCopied(false);
    setHeaderCopied(false);
    setSavingToggle(null);
    setIsRotating(false);
    setRotateSuccess(null);
    setActionError(null);
    setPremiumNotice(null);

    void fetchServiceTrafficLimits(service.id)
      .then((res) => {
        if (!active || !res) return;
        setActivePlanTier(res.planTier);
        const free = res.planTier === 'free';
        setAntiBurstEnabled(free ? true : Boolean(res.rule.antiBurstEnabled));
        setQuickSecurityEnabled(
          free ? false : Boolean(res.rule.quickSecurityEnabled),
        );
        setQuickSecuritySecret(free ? '' : res.rule.quickSecuritySecret || '');
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [service.id, planTier]);

  const handleCopySecret = async () => {
    if (isFreePlan) {
      setPremiumNotice(t.org.quickSecurityPremiumNotice);
      return;
    }
    if (!effectiveQuickSecuritySecret) return;
    try {
      await navigator.clipboard.writeText(effectiveQuickSecuritySecret);
      setSecretCopied(true);
      window.setTimeout(() => setSecretCopied(false), 1600);
    } catch {
      setSecretCopied(false);
    }
  };

  const handleCopyHeaderVariable = async () => {
    if (isFreePlan) {
      setPremiumNotice(t.org.quickSecurityPremiumNotice);
      return;
    }
    try {
      await navigator.clipboard.writeText(QUICK_SECURITY_SIGNATURE_HEADER);
      setHeaderCopied(true);
      window.setTimeout(() => setHeaderCopied(false), 1600);
    } catch {
      setHeaderCopied(false);
    }
  };

  const handleToggleQuickSecurity = async () => {
    if (isFreePlan) {
      setPremiumNotice(t.org.quickSecurityPremiumNotice);
      return;
    }
    if (isLoading || savingToggle !== null) return;
    const prevValue = quickSecurityEnabled;
    const nextValue = !prevValue;
    setActionError(null);
    setRotateSuccess(null);
    setPremiumNotice(null);
    setQuickSecurityEnabled(nextValue);
    setSavingToggle('quick');
    try {
      const saved = await saveServiceTrafficLimits({
        serviceId: service.id,
        quickSecurityEnabled: nextValue,
      });
      setActivePlanTier(saved.planTier);
      setQuickSecurityEnabled(
        saved.planTier === 'free'
          ? false
          : Boolean(saved.rule.quickSecurityEnabled),
      );
      if (saved.planTier !== 'free' && saved.rule.quickSecuritySecret) {
        setQuickSecuritySecret(saved.rule.quickSecuritySecret);
      }
    } catch (err) {
      setQuickSecurityEnabled(prevValue);
      setActionError(
        err instanceof Error ? err.message : t.org.trafficSecuritySaveError,
      );
    } finally {
      setSavingToggle(null);
    }
  };

  const handleToggleAntiBurst = async () => {
    if (isFreePlan || isLoading || savingToggle !== null) return;
    const prevValue = antiBurstEnabled;
    const nextValue = !prevValue;
    setActionError(null);
    setRotateSuccess(null);
    setPremiumNotice(null);
    setAntiBurstEnabled(nextValue);
    setSavingToggle('burst');
    try {
      const saved = await saveServiceTrafficLimits({
        serviceId: service.id,
        antiBurstEnabled: nextValue,
      });
      setActivePlanTier(saved.planTier);
      setAntiBurstEnabled(
        saved.planTier === 'free' ? true : Boolean(saved.rule.antiBurstEnabled),
      );
    } catch (err) {
      setAntiBurstEnabled(prevValue);
      setActionError(
        err instanceof Error ? err.message : t.org.trafficSecuritySaveError,
      );
    } finally {
      setSavingToggle(null);
    }
  };

  const handleRotateSecret = async () => {
    if (isFreePlan) {
      setPremiumNotice(t.org.quickSecurityPremiumNotice);
      return;
    }
    if (isLoading || isRotating) return;
    setActionError(null);
    setRotateSuccess(null);
    setPremiumNotice(null);
    setIsRotating(true);
    try {
      const updated = await rotateQuickSecuritySecret(service.id);
      const nextSecret = updated.rule.quickSecuritySecret || '';
      setActivePlanTier(updated.planTier);
      setQuickSecurityEnabled(Boolean(updated.rule.quickSecurityEnabled));
      if (nextSecret) {
        setQuickSecuritySecret(nextSecret);
      }
      setShowSecretKey(false);
      setSecretCopied(false);
      setRotateSuccess(t.org.quickSecurityRotateSuccess);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : t.org.quickSecurityRotateError,
      );
    } finally {
      setIsRotating(false);
    }
  };

  const activeAntiBurst =
    CLIENT_ANTI_BURST_BY_TIER[activePlanTier] ?? CLIENT_ANTI_BURST_BY_TIER.free;
  const antiBurstMaxPerSec = activeAntiBurst.maxPerSecond;
  const antiBurstMaxIn3Sec = activeAntiBurst.maxIn3Seconds;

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
      <div className="space-y-6">
        {/* Top: Secret key box + copyable signature header */}
        <div className="space-y-2.5">
          <div
            onClick={() => {
              if (isFreePlan) {
                setPremiumNotice(t.org.quickSecurityPremiumNotice);
              }
            }}
            className={`rounded-2xl border border-slate-200/90 bg-slate-50/75 flex items-center gap-1 px-3.5 ${boxHeightClass} ${
              isFreePlan ? 'cursor-pointer' : ''
            }`}
          >
            {isLoading ? (
              <div className="flex-1 min-w-0 flex items-center min-h-[20px]">
                <DataPanelSpinner inline size="sm" />
              </div>
            ) : (
              <input
                id={`traffic-security-secret-${variant}-${service.id}`}
                type={!isFreePlan && showSecretKey ? 'text' : 'password'}
                readOnly
                value={effectiveQuickSecuritySecret}
                placeholder="••••••••••••••••••••••••••••••••••••••••••••••"
                aria-label={t.org.trafficLimitSecretAria}
                autoComplete="off"
                className={`flex-1 min-w-0 bg-transparent font-mono text-xs tracking-wide text-slate-800 placeholder:text-slate-400 focus:outline-none ${
                  isFreePlan ? 'pointer-events-none select-none' : 'select-all'
                }`}
              />
            )}

            <button
              type="button"
              disabled={
                isLoading || (!isFreePlan && !effectiveQuickSecuritySecret)
              }
              onClick={(e) => {
                e.stopPropagation();
                if (isFreePlan) {
                  setPremiumNotice(t.org.quickSecurityPremiumNotice);
                  return;
                }
                setShowSecretKey((prev) => !prev);
              }}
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
              {showSecretKey && !isFreePlan ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              disabled={
                isLoading || (!isFreePlan && !effectiveQuickSecuritySecret)
              }
              onClick={(e) => {
                e.stopPropagation();
                void handleCopySecret();
              }}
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

          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 px-0.5">
            <span className="text-[11px] font-medium text-slate-500">
              {t.org.trafficLimitQuickSecurityHeaderLabel}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyHeaderVariable()}
              aria-label={t.org.trafficLimitCopyHeaderAria}
              className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 rounded ${
                variant === 'mobile' ? 'min-h-[36px]' : 'py-0.5'
              }`}
            >
              <span>{QUICK_SECURITY_SIGNATURE_HEADER}</span>
              {isFreePlan && (
                <Crown
                  className="w-3 h-3 text-amber-500 shrink-0"
                  aria-hidden="true"
                />
              )}
              {headerCopied && (
                <span className="inline-flex items-center gap-1 font-sans text-emerald-600 no-underline">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                  {t.common.copiedFem}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Middle: Clean 2-switch security section separated by a single hairline */}
        <div className="rounded-2xl border border-slate-200/85 bg-white divide-y divide-slate-200/80">
          {/* Option 1: Seguridad rápida */}
          <div className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs font-medium text-slate-900 leading-snug">
                  {t.org.trafficLimitQuickSecurityLabel}
                </h3>
                {isFreePlan ? (
                  <Crown
                    className="w-3.5 h-3.5 text-amber-500 shrink-0"
                    aria-label={t.menu.premiumFeatureIconAria}
                  />
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                      effectiveQuickSecurityEnabled
                        ? 'text-emerald-600'
                        : 'text-slate-400'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full ${
                        effectiveQuickSecurityEnabled
                          ? 'bg-emerald-500'
                          : 'bg-slate-300'
                      }`}
                    />
                    {effectiveQuickSecurityEnabled
                      ? t.org.trafficLimitQuickSecurityActiveStatus
                      : t.org.trafficLimitQuickSecurityStandbyStatus}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                {t.org.trafficLimitQuickSecurityDesc}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              disabled={isLoading || savingToggle !== null}
              aria-disabled={isFreePlan || isLoading || savingToggle !== null}
              aria-checked={effectiveQuickSecurityEnabled}
              aria-label={t.org.trafficLimitQuickSecurityLabel}
              onClick={() => void handleToggleQuickSecurity()}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                isLoading || savingToggle !== null
                  ? 'cursor-not-allowed opacity-75'
                  : isFreePlan
                    ? 'cursor-pointer opacity-75'
                    : 'cursor-pointer'
              } ${effectiveQuickSecurityEnabled ? 'bg-blue-600' : 'bg-slate-200'}`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  effectiveQuickSecurityEnabled
                    ? 'translate-x-[22px]'
                    : 'translate-x-[2px]'
                }`}
              />
            </button>
          </div>

          {/* Option 2: Bloqueo anti-ráfagas */}
          <div className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="min-w-0">
              <span className="block text-xs font-medium text-slate-900 leading-snug">
                {t.org.trafficLimitAntiBurstLabel}
              </span>
              <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                {t.org.trafficLimitAntiBurstDesc(
                  antiBurstMaxPerSec,
                  antiBurstMaxIn3Sec,
                )}
              </span>
              {isFreePlan && (
                <span className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-500">
                  <Lock className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>{t.org.trafficLimitFreeAntiBurstLockedNote}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              role="switch"
              disabled={isFreePlan || isLoading || savingToggle !== null}
              aria-disabled={isFreePlan || isLoading || savingToggle !== null}
              aria-checked={effectiveAntiBurstEnabled}
              aria-label={t.org.trafficLimitAntiBurstLabel}
              onClick={() => void handleToggleAntiBurst()}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                isFreePlan || isLoading || savingToggle !== null
                  ? 'cursor-not-allowed opacity-75'
                  : 'cursor-pointer'
              } ${effectiveAntiBurstEnabled ? 'bg-blue-600' : 'bg-slate-200'}`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  effectiveAntiBurstEnabled
                    ? 'translate-x-[22px]'
                    : 'translate-x-[2px]'
                }`}
              />
            </button>
          </div>
        </div>

        {premiumNotice && (
          <p
            role="status"
            className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200/80 rounded-xl px-3 py-2 leading-snug"
          >
            {premiumNotice}
          </p>
        )}

        {rotateSuccess && (
          <p
            role="status"
            className="flex items-start gap-2 text-xs font-medium text-emerald-700 leading-snug"
          >
            <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{rotateSuccess}</span>
          </p>
        )}

        {actionError && (
          <p role="alert" className="text-xs font-medium text-rose-600 leading-snug">
            {actionError}
          </p>
        )}
      </div>

      {/* Bottom: Blue Rotar button + Schema & Traffic Documentation links */}
      <div className="pt-4 border-t border-slate-200/75 shrink-0">
        <button
          type="button"
          onClick={() => void handleRotateSecret()}
          disabled={isLoading || isRotating}
          className={`w-full rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:opacity-65 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
            variant === 'mobile' ? 'min-h-[48px] py-3' : 'py-3'
          }`}
        >
          {isRotating && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isRotating ? t.org.quickSecurityRotatingBtn : t.org.quickSecurityRotateBtn}
          </span>
        </button>

        {(onOpenQuickSecuritySchema || onOpenTrafficDocumentation) && (
          <div className="pt-1.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            {onOpenQuickSecuritySchema && (
              <button
                type="button"
                onClick={() => {
                  if (isFreePlan) {
                    setPremiumNotice(t.org.quickSecurityPremiumNotice);
                    return;
                  }
                  onOpenQuickSecuritySchema();
                }}
                className={`inline-flex items-center gap-1 text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                  variant === 'mobile' ? 'min-h-[40px] py-1.5 px-1' : 'py-1 px-1'
                }`}
              >
                <span>{t.org.trafficLimitQuickSecuritySchemaLink}</span>
                {isFreePlan && (
                  <Crown
                    className="w-3 h-3 text-amber-500 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            )}

            {onOpenTrafficDocumentation && (
              <button
                type="button"
                onClick={onOpenTrafficDocumentation}
                className={`text-center text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                  variant === 'mobile' ? 'min-h-[40px] py-1.5 px-1' : 'py-1 px-1'
                }`}
              >
                {t.org.trafficLimitTrafficDocLink}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
