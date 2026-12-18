import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Camera,
  Check,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Store,
} from 'lucide-react';
import {
  getClientPlanLimitsForTier,
  type PlanTier,
} from '../lib/accountActionsClient';
import { compressAndUploadOrgLogo } from '../lib/imageCompression';
import { useI18n } from '../lib/i18n';
import type {
  OrganizationProfile,
  OrganizationServiceItem,
} from './DesktopOrganizationView';

interface MobileOrganizationViewProps {
  orgProfile: OrganizationProfile;
  googlePhotoUrl: string | null;
  googleInitialLetter: string;
  services: OrganizationServiceItem[];
  planTier?: PlanTier;
  onOpenPlans?: () => void;
  onSaveOrgProfile: (next: OrganizationProfile) => void;
  onRenameService: (serviceId: string, nextName: string) => void;
  onNewProduct: () => void;
  onOpenStore: (service: OrganizationServiceItem) => void;
  onOpenImages?: (service: OrganizationServiceItem) => void;
  onOpenApiKey: (service: OrganizationServiceItem) => void;
  onOpenEndpointTest: (service: OrganizationServiceItem) => void;
  onOpenTraffic?: (service: OrganizationServiceItem) => void;
  onOpenEdit?: (service: OrganizationServiceItem) => void;
  onViewServiceHistory: (service: OrganizationServiceItem) => void;
  onOpenSchema: (service: OrganizationServiceItem) => void;
  onOpenServiceChat?: (service: OrganizationServiceItem) => void;
  onDeleteService?: (serviceId: string) => Promise<void>;
}

type OnboardingStage = 'welcome' | 'congrats';

export function MobileOrganizationView({
  orgProfile,
  googlePhotoUrl,
  googleInitialLetter,
  services,
  planTier,
  onOpenPlans,
  onSaveOrgProfile,
  onRenameService,
  onNewProduct,
  onOpenStore,
  onOpenImages,
  onOpenApiKey,
  onOpenEndpointTest,
  onOpenTraffic,
  onOpenEdit,
  onViewServiceHistory,
  onOpenSchema,
  onOpenServiceChat,
  onDeleteService,
}: MobileOrganizationViewProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const dashboardLogoInputRef = useRef<HTMLInputElement>(null);
  const storeMenuRef = useRef<HTMLDivElement>(null);

  const [onboardingStage, setOnboardingStage] = useState<OnboardingStage>('welcome');
  const [draftLogoUrl, setDraftLogoUrl] = useState<string | null>(null);
  const [draftLogoR2Key, setDraftLogoR2Key] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);

  const [editingOrgName, setEditingOrgName] = useState(false);
  const [orgNameInput, setOrgNameInput] = useState(orgProfile.name);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceNameInput, setServiceNameInput] = useState('');
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [storePickerOpen, setStorePickerOpen] = useState(false);
  const [openActionMenuServiceId, setOpenActionMenuServiceId] = useState<string | null>(
    null,
  );
  const serviceScrollContainerRef = useRef<HTMLDivElement>(null);
  const actionMenuTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [actionMenuCoords, setActionMenuCoords] = useState<{
    openDownward: boolean;
    top?: number;
    bottom?: number;
    right: number;
    maxHeight: number;
  } | null>(null);
  const [confirmDeleteServiceId, setConfirmDeleteServiceId] = useState<string | null>(
    null,
  );
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(null);
  const [deleteServiceError, setDeleteServiceError] = useState<string | null>(null);

  useEffect(() => {
    setOrgNameInput(orgProfile.name);
  }, [orgProfile.name]);

  useEffect(() => {
    setLogoImgFailed(false);
  }, [orgProfile.logoUrl, draftLogoUrl, googlePhotoUrl]);

  useEffect(() => {
    if (!storePickerOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (
        storeMenuRef.current &&
        !storeMenuRef.current.contains(event.target as Node)
      ) {
        setStorePickerOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
    };
  }, [storePickerOpen]);

  const updateActionMenuCoords = useCallback(() => {
    if (!openActionMenuServiceId) {
      setActionMenuCoords(null);
      return;
    }
    const trigger = actionMenuTriggerRefs.current[openActionMenuServiceId];
    if (!trigger) {
      setActionMenuCoords(null);
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const safeTop = 64;
    const edgeMargin = 12;
    const estimatedMenuHeight = 348;

    const spaceBelow = vh - edgeMargin - (rect.bottom + 6);
    const spaceAbove = rect.top - 6 - safeTop;
    const openDownward =
      spaceBelow >= estimatedMenuHeight || spaceBelow >= spaceAbove;
    const right = Math.max(edgeMargin, vw - rect.right);

    if (openDownward) {
      const clampedTop = Math.max(safeTop, rect.bottom + 6);
      const maxHeight = Math.max(160, vh - edgeMargin - clampedTop);
      setActionMenuCoords({
        openDownward: true,
        top: clampedTop,
        right,
        maxHeight,
      });
    } else {
      const bottom = Math.max(edgeMargin, vh - (rect.top - 6));
      const maxHeight = Math.max(160, rect.top - 6 - safeTop);
      setActionMenuCoords({
        openDownward: false,
        bottom,
        right,
        maxHeight,
      });
    }
  }, [openActionMenuServiceId]);

  useLayoutEffect(() => {
    updateActionMenuCoords();
  }, [updateActionMenuCoords]);

  useEffect(() => {
    if (!openActionMenuServiceId) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-mobile-service-action-menu]')) {
        setOpenActionMenuServiceId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenActionMenuServiceId(null);
      }
    };
    const scrollEl = serviceScrollContainerRef.current;
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateActionMenuCoords);
    scrollEl?.addEventListener('scroll', updateActionMenuCoords, { passive: true });
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateActionMenuCoords);
      scrollEl?.removeEventListener('scroll', updateActionMenuCoords);
    };
  }, [openActionMenuServiceId, updateActionMenuCoords]);

  const handleOnboardingLogoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isUploadingLogo) return;
    setIsUploadingLogo(true);
    setLogoUploadError(null);
    try {
      const uploaded = await compressAndUploadOrgLogo(file);
      setDraftLogoUrl(uploaded.url);
      setDraftLogoR2Key(uploaded.key);
    } catch (err) {
      setLogoUploadError(
        err instanceof Error ? err.message : t.org.logoUploadError,
      );
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleDashboardLogoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isUploadingLogo) return;
    setIsUploadingLogo(true);
    setLogoUploadError(null);
    try {
      const uploaded = await compressAndUploadOrgLogo(file);
      onSaveOrgProfile({
        ...orgProfile,
        logoUrl: uploaded.url,
        logoR2Key: uploaded.key,
      });
    } catch (err) {
      setLogoUploadError(
        err instanceof Error ? err.message : t.org.logoUploadError,
      );
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const hasTypedName = draftName.trim().length > 0;
  const hasUploadedLogo = Boolean(draftLogoUrl);
  const canProceed = hasUploadedLogo || hasTypedName;

  const handleSkipOnboarding = () => {
    onSaveOrgProfile({
      name: 'Sin nombre',
      logoUrl: googlePhotoUrl,
      logoR2Key: null,
      hasCompletedSetup: true,
    });
  };

  const handleFinishCongrats = () => {
    onSaveOrgProfile({
      name: draftName.trim() || 'Sin nombre',
      logoUrl: draftLogoUrl ?? googlePhotoUrl,
      logoR2Key: draftLogoUrl ? draftLogoR2Key : null,
      hasCompletedSetup: true,
    });
  };

  const handleSaveOrgRename = () => {
    const cleaned = orgNameInput.trim() || 'Sin nombre';
    onSaveOrgProfile({
      ...orgProfile,
      name: cleaned,
    });
    setEditingOrgName(false);
  };

  const handleSaveServiceRename = (serviceId: string) => {
    const cleaned = serviceNameInput.trim();
    if (cleaned) {
      onRenameService(serviceId, cleaned);
    }
    setEditingServiceId(null);
  };

  const handleConfirmDeleteService = async (serviceId: string) => {
    if (!onDeleteService || deletingServiceId) return;
    setDeletingServiceId(serviceId);
    setDeleteServiceError(null);
    try {
      await onDeleteService(serviceId);
      setConfirmDeleteServiceId(null);
    } catch (err) {
      setDeleteServiceError(
        err instanceof Error && err.message.trim()
          ? err.message
          : t.org.deleteServiceError,
      );
    } finally {
      setDeletingServiceId(null);
    }
  };

  // 1. Mobile First-time Onboarding floating gracefully over pure white floor
  if (!orgProfile.hasCompletedSetup) {
    return (
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col justify-between">
        <AnimatePresence mode="wait" initial={false}>
          {onboardingStage === 'welcome' ? (
            <motion.div
              key="mobile-org-welcome"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[460px] mx-auto pt-[26dvh] sm:pt-[28dvh] flex-1 flex flex-col justify-between gap-6"
            >
              <div className="bg-white/95 backdrop-blur-[2px] pt-3 space-y-5">
                <div>
                  <h2 className="text-[1.25rem] font-bold tracking-[-0.025em] leading-tight text-slate-950 text-balance">
                    {t.org.welcomeTitle}
                  </h2>
                  <p className="text-[13px] text-slate-500 mt-1 leading-relaxed">
                    {t.org.welcomeSubtitle}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-3">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleOnboardingLogoChange}
                      className="sr-only"
                      tabIndex={-1}
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      disabled={isUploadingLogo}
                      onClick={() => logoInputRef.current?.click()}
                      aria-label={t.org.uploadLogoAria}
                      className="group relative w-12 h-12 rounded-full border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-wait"
                    >
                      {isUploadingLogo ? (
                        <Loader2
                          className="w-4 h-4 text-blue-600 animate-spin"
                          aria-hidden="true"
                        />
                      ) : draftLogoUrl ? (
                        <>
                          <img
                            src={draftLogoUrl}
                            alt={t.org.uploadLogoTitle}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </>
                      ) : (
                        <Plus className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      )}
                    </button>

                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder={t.org.companyPlaceholder}
                      aria-label={t.org.companyPlaceholder}
                      maxLength={60}
                      className="flex-1 min-w-0 rounded-2xl border border-slate-200/90 bg-slate-50/75 px-3.5 py-2.5 text-[13.5px] font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500/70 focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="mt-2.5 pl-4 flex items-start gap-2 text-slate-500">
                    <svg
                      viewBox="0 0 36 32"
                      fill="none"
                      aria-hidden="true"
                      className="w-6 h-5 text-blue-600 shrink-0 -mt-0.5"
                    >
                      <path
                        d="M32 27C20 26 11 19 8 6"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M3.5 11.5L7.8 5.2L13.2 10.1"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <p className="text-[12px] font-medium text-slate-600 leading-snug pt-0.5">
                      {t.org.helperArrowPrompt}
                    </p>
                  </div>
                  {logoUploadError && (
                    <p
                      role="alert"
                      className="mt-2 text-[12px] font-medium text-rose-600"
                    >
                      {logoUploadError}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-900/[0.08] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleSkipOnboarding}
                  className={
                    canProceed
                      ? 'min-h-[44px] px-4 py-2 rounded-full text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer'
                      : 'min-h-[44px] px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer'
                  }
                >
                  {t.common.skip}
                </button>

                <AnimatePresence>
                  {canProceed && (
                    <motion.button
                      key="mobile-org-continue-btn"
                      type="button"
                      onClick={() => setOnboardingStage('congrats')}
                      initial={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }
                      }
                      transition={{ duration: 0.16 }}
                      className="min-h-[44px] px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {t.common.continueBtn}
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="mobile-org-congrats"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[460px] mx-auto pt-[26dvh] sm:pt-[28dvh] flex-1 flex flex-col justify-between gap-6"
            >
              <div className="flex-1 flex flex-col items-center justify-center text-center px-2 space-y-4 bg-white/95 backdrop-blur-[2px]">
                <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Check className="w-5 h-5 stroke-[2.25]" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-xs">
                  <h2 className="text-[1.2rem] font-bold tracking-[-0.025em] text-slate-950 text-balance">
                    {t.org.congratsTitle}
                  </h2>
                  <p className="text-[13px] text-slate-600 leading-relaxed">
                    {t.org.congratsMobileFallback}
                  </p>
                </div>

                <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-slate-200/85 bg-white shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)]">
                  <div className="w-7 h-7 rounded-full overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
                    {draftLogoUrl || (googlePhotoUrl && !logoImgFailed) ? (
                      <img
                        src={draftLogoUrl || googlePhotoUrl || ''}
                        alt={t.org.uploadLogoTitle}
                        referrerPolicy="no-referrer"
                        onError={() => setLogoImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-semibold text-slate-800">
                        {googleInitialLetter}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-900 pr-1">
                    {draftName.trim() || t.org.unnamed}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-900/[0.08] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setOnboardingStage('welcome')}
                  className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  {t.common.edit}
                </button>
                <button
                  type="button"
                  onClick={handleFinishCongrats}
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {t.common.continueBtn}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // 2. Active Mobile Organization Dashboard (airy, unboxed pure-white studio layout)
  const activeLogoSrc = orgProfile.logoUrl || googlePhotoUrl;

  return (
    <div
      ref={serviceScrollContainerRef}
      className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 pb-[max(2rem,env(safe-area-inset-bottom))]"
    >
      <div className="w-full max-w-[460px] mx-auto pt-[25dvh] sm:pt-[27dvh]">
        <div className="bg-white/95 backdrop-blur-[2px] pt-3 flex flex-col gap-5">
          {/* Organization Identity Header + Store Button */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-900/[0.08]">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <input
                ref={dashboardLogoInputRef}
                type="file"
                accept="image/*"
                onChange={handleDashboardLogoChange}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
              />
              <button
                type="button"
                disabled={isUploadingLogo}
                onClick={() => dashboardLogoInputRef.current?.click()}
                aria-label={t.org.changeLogoAria}
                className="group relative w-11 h-11 rounded-full border border-slate-200/90 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-wait shadow-xs"
              >
                {activeLogoSrc && !logoImgFailed ? (
                  <img
                    src={activeLogoSrc}
                    alt={orgProfile.name === 'Sin nombre' ? t.org.unnamed : orgProfile.name}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-semibold text-slate-800">
                    {googleInitialLetter}
                  </span>
                )}
                {isUploadingLogo ? (
                  <span className="absolute inset-0 bg-slate-950/45 flex items-center justify-center text-white">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                )}
              </button>

              <div className="min-w-0 flex-1">
                {editingOrgName ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveOrgRename();
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={orgNameInput}
                      onChange={(e) => setOrgNameInput(e.target.value)}
                      autoFocus
                      maxLength={60}
                      placeholder={t.org.orgNameShortPlaceholder}
                      className="w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label={t.org.saveOrgNameAria}
                      className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-[1.1rem] font-bold tracking-[-0.02em] truncate ${
                        orgProfile.name === 'Sin nombre'
                          ? 'text-slate-500'
                          : 'text-slate-950'
                      }`}
                    >
                      {orgProfile.name === 'Sin nombre' ? t.org.unnamed : orgProfile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOrgNameInput(
                          orgProfile.name === 'Sin nombre' ? '' : orgProfile.name,
                        );
                        setEditingOrgName(true);
                      }}
                      aria-label={t.org.renameOrgAria}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div ref={storeMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setStorePickerOpen((prev) => !prev)}
                aria-expanded={storePickerOpen}
                aria-label={t.org.openStoreAria}
                className={`w-11 h-11 rounded-full border bg-white flex items-center justify-center shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08)] transition-all cursor-pointer ${
                  storePickerOpen
                    ? 'border-slate-300 text-slate-950 shadow-[0_4px_12px_rgba(15,23,42,0.12)]'
                    : 'border-slate-200/85 text-slate-600 active:bg-slate-50'
                }`}
              >
                <Store className="w-4 h-4" aria-hidden="true" />
              </button>

              <AnimatePresence>
                {storePickerOpen && (
                  <motion.div
                    role="menu"
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.96, y: -4 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.96, y: -4 }
                    }
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-200/95 bg-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.24)] p-1.5 z-30"
                  >
                    <p className="px-2.5 pt-1 pb-1 text-[10.5px] font-medium text-slate-400">
                      {t.org.viewStoreOf}
                    </p>
                    {services.length === 0 ? (
                      <p className="px-2.5 py-2 text-[11.5px] text-slate-500">
                        {t.org.noServicesAvailable}
                      </p>
                    ) : (
                      <ul className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                        {services.map((service) => (
                          <li key={`mob-store-pick-${service.id}`}>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setStorePickerOpen(false);
                                onOpenStore(service);
                              }}
                              className="w-full px-2.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left active:bg-slate-50 cursor-pointer"
                            >
                              <span className="text-xs font-medium text-slate-800 truncate">
                                {service.name}
                              </span>
                              <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                                {service.itemCount}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {logoUploadError && (
            <p
              role="alert"
              className="-mt-2 text-[12px] font-medium text-rose-600"
            >
              {logoUploadError}
            </p>
          )}

          {/* Mis servicios toolbar + airy hairline service rows */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold tracking-tight text-slate-950">
                {t.org.myServices}
              </h3>

              <button
                type="button"
                onClick={onNewProduct}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                {t.org.newProduct}
              </button>
            </div>

            {(() => {
              const maxServices = getClientPlanLimitsForTier(planTier ?? 'free').maxServices;
              if (services.length <= maxServices) return null;
              return (
                <p className="text-[12px] text-slate-600 leading-relaxed">
                  {t.org.servicesOverLimitNotice(services.length, maxServices)}
                  {onOpenPlans && (
                    <button
                      type="button"
                      onClick={onOpenPlans}
                      className="bg-transparent border-0 p-0 ml-1.5 font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 cursor-pointer"
                    >
                      {t.org.viewPlansLink}
                    </button>
                  )}
                </p>
              );
            })()}

            {services.length === 0 ? (
              <div className="border-y border-slate-900/[0.08] py-8 px-3 text-center space-y-1.5">
                <p className="text-[14px] font-semibold tracking-tight text-slate-900">
                  {t.org.noServicesTitleMobile}
                </p>
                <p className="text-[12px] text-slate-500 leading-relaxed">
                  {t.org.noServicesDescMobile}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-900/[0.08] border-y border-slate-900/[0.08] bg-white mb-6">
                {services.map((service) => {
                  const isEditingThis = editingServiceId === service.id;
                  const isConfirmingDelete = confirmDeleteServiceId === service.id;
                  const isDeletingThis = deletingServiceId === service.id;
                  const isMenuOpenForThis = openActionMenuServiceId === service.id;

                  return (
                    <li
                      key={`mob-srv-${service.id}`}
                      className="py-3.5 px-1 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {isEditingThis ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSaveServiceRename(service.id);
                            }}
                            className="flex items-center gap-1.5 flex-1 min-w-0"
                          >
                            <input
                              type="text"
                              value={serviceNameInput}
                              onChange={(e) => setServiceNameInput(e.target.value)}
                              autoFocus
                              maxLength={70}
                              className="flex-1 min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label={t.org.saveServiceNameAria}
                              className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <span className="text-[14.5px] font-semibold tracking-tight text-slate-950 truncate">
                              {service.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setServiceNameInput(service.name);
                                setEditingServiceId(service.id);
                              }}
                              aria-label={t.org.renameServiceAria(service.name)}
                              className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 shrink-0 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        <div data-mobile-service-action-menu className="relative shrink-0">
                          <button
                            ref={(el) => {
                              actionMenuTriggerRefs.current[service.id] = el;
                            }}
                            type="button"
                            onClick={() =>
                              setOpenActionMenuServiceId((prev) =>
                                prev === service.id ? null : service.id,
                              )
                            }
                            aria-haspopup="menu"
                            aria-expanded={isMenuOpenForThis}
                            aria-label={t.org.moreActionsAria(service.name)}
                            className={`w-10 h-10 -mr-1.5 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                              isMenuOpenForThis
                                ? 'bg-slate-100 text-slate-950'
                                : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100 active:bg-slate-100'
                            }`}
                          >
                            <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-slate-400">
                        <span className="tabular-nums shrink-0">
                          {t.org.productCountShort(service.itemCount)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onOpenApiKey(service)}
                          className="bg-transparent border-0 p-0 font-medium text-slate-600 active:text-blue-600 cursor-pointer"
                        >
                          {t.org.serviceApiLink}
                        </button>
                      </div>

                      {isConfirmingDelete && (
                        <div className="pt-2.5 border-t border-slate-200/75 space-y-2">
                          <p className="text-xs leading-relaxed text-slate-700">
                            {t.org.deleteServiceConfirmText(service.name)}
                          </p>

                          {deleteServiceError && (
                            <p role="alert" className="text-xs text-rose-600">
                              {deleteServiceError}
                            </p>
                          )}

                          <div className="flex items-center gap-5">
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={() => {
                                setConfirmDeleteServiceId(null);
                                setDeleteServiceError(null);
                              }}
                              className="bg-transparent border-0 p-0 min-h-[40px] inline-flex items-center px-1 -ml-1 text-xs font-semibold text-red-600 active:text-red-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-45"
                            >
                              {t.common.cancel}
                            </button>
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={() => void handleConfirmDeleteService(service.id)}
                              className="bg-transparent border-0 p-0 min-h-[40px] inline-flex items-center gap-1.5 px-1 text-xs font-semibold text-blue-600 active:text-blue-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                            >
                              {isDeletingThis && (
                                <Loader2
                                  className="w-3 h-3 animate-spin"
                                  aria-hidden="true"
                                />
                              )}
                              {t.common.accept}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Portaled service action menu so options are never clipped by container bounds */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {openActionMenuServiceId &&
              actionMenuCoords &&
              (() => {
                const activeService = services.find(
                  (entry) => entry.id === openActionMenuServiceId,
                );
                if (!activeService) return null;

                return (
                  <motion.div
                    key={`mob-srv-menu-${activeService.id}`}
                    data-mobile-service-action-menu
                    role="menu"
                    aria-label={t.org.moreActionsAria(activeService.name)}
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.96,
                            y: actionMenuCoords.openDownward ? -4 : 4,
                          }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.96,
                            y: actionMenuCoords.openDownward ? -4 : 4,
                          }
                    }
                    transition={{ duration: 0.14 }}
                    style={{
                      position: 'fixed',
                      top: actionMenuCoords.top,
                      bottom: actionMenuCoords.bottom,
                      right: actionMenuCoords.right,
                      maxHeight: actionMenuCoords.maxHeight,
                    }}
                    className="w-48 max-w-[calc(100vw-24px)] rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.28)] p-1 z-[80] overflow-y-auto overscroll-contain lg:hidden"
                  >
                    <ul className="divide-y divide-slate-100">
                      {onOpenImages && (
                        <li>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenActionMenuServiceId(null);
                              onOpenImages(activeService);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                          >
                            {t.org.menuImages}
                          </button>
                        </li>
                      )}
                      <li>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenActionMenuServiceId(null);
                            onOpenApiKey(activeService);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          {t.org.menuViewApi}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenActionMenuServiceId(null);
                            onOpenEndpointTest(activeService);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          {t.org.menuTestEndpoint}
                        </button>
                      </li>
                      {onOpenServiceChat && (
                        <li>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenActionMenuServiceId(null);
                              onOpenServiceChat(activeService);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                          >
                            {t.org.menuSearchAi}
                          </button>
                        </li>
                      )}
                      <li>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenActionMenuServiceId(null);
                            onViewServiceHistory(activeService);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          {t.org.menuViewProcess}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenActionMenuServiceId(null);
                            onOpenSchema(activeService);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          {t.org.menuViewSchema}
                        </button>
                      </li>
                      {onOpenTraffic && (
                        <li>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenActionMenuServiceId(null);
                              onOpenTraffic(activeService);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                          >
                            {t.org.menuTraffic}
                          </button>
                        </li>
                      )}
                      {onOpenEdit && (
                        <li>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenActionMenuServiceId(null);
                              onOpenEdit(activeService);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                          >
                            {t.org.menuEdit}
                          </button>
                        </li>
                      )}
                      {onDeleteService && (
                        <li>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenActionMenuServiceId(null);
                              setDeleteServiceError(null);
                              setConfirmDeleteServiceId(activeService.id);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-rose-600 active:bg-rose-50 cursor-pointer whitespace-nowrap"
                          >
                            {t.org.menuDeleteService}
                          </button>
                        </li>
                      )}
                    </ul>
                  </motion.div>
                );
              })()}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
