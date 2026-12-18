import { useEffect, useRef, useState, type ChangeEvent } from 'react';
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
import type { CatalogImageItem } from '../data/catalogSamples';
import {
  getClientPlanLimitsForTier,
  type PlanTier,
} from '../lib/accountActionsClient';
import {
  compressAndUploadOrgLogo,
  type MappedImageMetadata,
} from '../lib/imageCompression';
import { useI18n } from '../lib/i18n';
import type {
  CompressedImageMeta,
  ImageCompressionStatus,
  ImageMapStatus,
  ImageReceiveStatus,
  ImageUploadStatus,
} from './MobileCatalogCarousel';

export interface OrganizationProfile {
  name: string;
  logoUrl: string | null;
  logoR2Key?: string | null;
  hasCompletedSetup: boolean;
}

export interface OrganizationServiceProduct {
  id: string;
  nombre: string;
  categoria: string;
  subcategoria?: string;
  descripcion: string;
  url: string;
}

export interface OrganizationServiceSnapshot {
  images: CatalogImageItem[];
  compressionStatuses: Record<string, ImageCompressionStatus>;
  uploadStatuses: Record<string, ImageUploadStatus>;
  receiveStatuses: Record<string, ImageReceiveStatus>;
  mapStatuses: Record<string, ImageMapStatus>;
  mappedResults: Record<string, MappedImageMetadata>;
  compressionResults: Record<string, CompressedImageMeta>;
}

export interface OrganizationServiceItem {
  id: string;
  slug?: string;
  name: string;
  apiKey: string;
  keyPrefix?: string;
  endpointUrl: string;
  isActive?: boolean;
  requestsCount?: number;
  itemCount: number;
  createdAt: string;
  products?: OrganizationServiceProduct[];
  snapshot?: OrganizationServiceSnapshot;
}

interface DesktopOrganizationViewProps {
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

export function DesktopOrganizationView({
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
}: DesktopOrganizationViewProps) {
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
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        storeMenuRef.current &&
        !storeMenuRef.current.contains(event.target as Node)
      ) {
        setStorePickerOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [storePickerOpen]);

  useEffect(() => {
    if (!openActionMenuServiceId) return;
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-service-action-menu]')) {
        setOpenActionMenuServiceId(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenActionMenuServiceId(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [openActionMenuServiceId]);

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
  const canProceedFromOnboarding = hasUploadedLogo || hasTypedName;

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

  // 1. First-time Onboarding View floating gracefully on white studio floor
  if (!orgProfile.hasCompletedSetup) {
    return (
      <div className="relative z-10 flex-1 overflow-y-auto px-8 xl:px-10 pb-8 flex flex-col justify-between">
        <AnimatePresence mode="wait" initial={false}>
          {onboardingStage === 'welcome' ? (
            <motion.div
              key="org-onboarding-welcome"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[520px] mx-auto pt-[clamp(195px,31dvh,275px)] flex-1 flex flex-col justify-between gap-7"
            >
              <div className="space-y-6 bg-white/95 backdrop-blur-[2px] pt-2">
                <div>
                  <h2 className="text-[1.45rem] font-bold tracking-[-0.025em] leading-tight text-slate-950 text-balance">
                    {t.org.welcomeTitle}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                    {t.org.welcomeSubtitle}
                  </p>
                </div>

                <div>
                  <motion.div
                    initial={
                      shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 6 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      delay: 0.06,
                      duration: 0.32,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex items-center gap-4"
                  >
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
                      title={t.org.uploadLogoTitle}
                      className="group relative w-14 h-14 rounded-full border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/90 overflow-hidden flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                    >
                      {isUploadingLogo ? (
                        <Loader2
                          className="w-5 h-5 text-blue-600 animate-spin"
                          aria-hidden="true"
                        />
                      ) : draftLogoUrl ? (
                        <>
                          <img
                            src={draftLogoUrl}
                            alt={t.org.uploadLogoTitle}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Camera className="w-4 h-4" aria-hidden="true" />
                          </span>
                        </>
                      ) : (
                        <Plus
                          className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors"
                          aria-hidden="true"
                        />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        placeholder={t.org.companyPlaceholder}
                        aria-label={t.org.companyPlaceholder}
                        maxLength={60}
                        className="w-full rounded-2xl border border-slate-200/90 bg-slate-50/60 px-4 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500/70 focus:outline-none transition-colors"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.14, duration: 0.28 }}
                    className="mt-3 pl-5 flex items-start gap-2.5 text-slate-500"
                  >
                    <svg
                      viewBox="0 0 36 32"
                      fill="none"
                      aria-hidden="true"
                      className="w-7 h-6 text-blue-600 shrink-0 -mt-0.5"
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
                    <p className="text-xs font-medium text-slate-600 leading-relaxed pt-1">
                      {t.org.helperArrowPrompt}
                    </p>
                  </motion.div>

                  {logoUploadError && (
                    <p
                      role="alert"
                      className="mt-2.5 text-xs font-medium text-rose-600"
                    >
                      {logoUploadError}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-5 border-t border-slate-900/[0.08] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleSkipOnboarding}
                  className={
                    canProceedFromOnboarding
                      ? 'px-4 py-2.5 rounded-full text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer'
                      : 'min-h-[42px] px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600'
                  }
                >
                  {t.common.skip}
                </button>

                <AnimatePresence>
                  {canProceedFromOnboarding && (
                    <motion.button
                      key="onboarding-next-btn"
                      type="button"
                      onClick={() => setOnboardingStage('congrats')}
                      initial={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, x: 6 }
                      }
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }
                      }
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="min-h-[42px] px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
                    >
                      {t.common.nextBtn}
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="org-onboarding-congrats"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[520px] mx-auto pt-[clamp(195px,31dvh,275px)] flex-1 flex flex-col justify-between gap-7"
            >
              <div className="flex-1 flex flex-col items-center justify-center text-center px-3 space-y-5 bg-white/95 backdrop-blur-[2px]">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Check className="w-6 h-6 stroke-[2.25]" aria-hidden="true" />
                </div>

                <div className="space-y-2 max-w-sm">
                  <h2 className="text-[1.4rem] font-bold tracking-[-0.025em] text-slate-950 text-balance">
                    {t.org.congratsTitle}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {hasUploadedLogo && hasTypedName
                      ? t.org.congratsBoth
                      : hasUploadedLogo
                        ? t.org.congratsLogoOnly
                        : t.org.congratsNameOnly}
                  </p>
                </div>

                <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full border border-slate-200/85 bg-white shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)]">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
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
                  <span className="text-sm font-semibold text-slate-900 pr-1">
                    {draftName.trim() || t.org.unnamed}
                  </span>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-900/[0.08] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setOnboardingStage('welcome')}
                  className="px-4 py-2 rounded-full text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {t.common.edit}
                </button>
                <button
                  type="button"
                  onClick={handleFinishCongrats}
                  className="min-h-[42px] px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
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

  // 2. Active Organization Dashboard (airy, unboxed pure-white studio layout)
  const activeLogoSrc = orgProfile.logoUrl || googlePhotoUrl;

  return (
    <div className="relative z-10 flex-1 overflow-y-auto px-8 xl:px-10 pb-10">
      <div className="w-full max-w-[580px] mx-auto pt-[clamp(185px,29dvh,260px)]">
        <div className="bg-white/95 backdrop-blur-[2px] pt-3 flex flex-col gap-6">
          {/* Organization Identity Header: Left = Logo circle + Name | Right = Store icon */}
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-900/[0.08]">
            <div className="flex items-center gap-4 min-w-0 flex-1">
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
                title={t.org.changeLogoTitle}
                className="group relative w-13 h-13 rounded-full border border-slate-200/90 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-wait shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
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
                  <span className="text-base font-semibold text-slate-800">
                    {googleInitialLetter}
                  </span>
                )}
                {isUploadingLogo ? (
                  <span className="absolute inset-0 bg-slate-950/45 flex items-center justify-center text-white">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Camera className="w-4 h-4" aria-hidden="true" />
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
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setOrgNameInput(orgProfile.name);
                          setEditingOrgName(false);
                        }
                      }}
                      autoFocus
                      maxLength={60}
                      placeholder={t.org.orgNamePlaceholder}
                      className="w-full max-w-[260px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label={t.org.saveOrgNameAria}
                      className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <h2
                      className={`text-[1.25rem] font-bold tracking-[-0.02em] truncate ${
                        orgProfile.name === 'Sin nombre'
                          ? 'text-slate-500'
                          : 'text-slate-950'
                      }`}
                    >
                      {orgProfile.name === 'Sin nombre' ? t.org.unnamed : orgProfile.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setOrgNameInput(
                          orgProfile.name === 'Sin nombre' ? '' : orgProfile.name,
                        );
                        setEditingOrgName(true);
                      }}
                      aria-label={t.org.renameOrgAria}
                      title={t.org.renameOrgTitle}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Store action button + compact service selector popover */}
            <div ref={storeMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setStorePickerOpen((prev) => !prev)}
                aria-expanded={storePickerOpen}
                aria-haspopup="menu"
                aria-label={t.org.openStoreServicesAria}
                title={t.org.viewStoreTitle}
                className={`w-10 h-10 rounded-full border bg-white flex items-center justify-center shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                  storePickerOpen
                    ? 'border-slate-300 text-slate-950 shadow-[0_4px_14px_rgba(15,23,42,0.12)]'
                    : 'border-slate-200/85 text-slate-600 hover:border-slate-300 hover:text-slate-950'
                }`}
              >
                <Store className="w-4 h-4" aria-hidden="true" />
              </button>

              <AnimatePresence>
                {storePickerOpen && (
                  <motion.div
                    role="menu"
                    aria-label={t.org.pickStoreAria}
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
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.24)] p-1.5 z-30"
                  >
                    <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium text-slate-400">
                      {t.org.viewStoreOf}
                    </p>

                    {services.length === 0 ? (
                      <p className="px-2.5 py-2 text-xs text-slate-500">
                        {t.org.noServicesAvailable}
                      </p>
                    ) : (
                      <ul className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                        {services.map((service) => (
                          <li key={`store-pick-${service.id}`}>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setStorePickerOpen(false);
                                onOpenStore(service);
                              }}
                              className="w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <span className="text-xs font-medium text-slate-800 truncate">
                                {service.name}
                              </span>
                              <span className="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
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
              className="-mt-3 text-xs font-medium text-rose-600"
            >
              {logoUploadError}
            </p>
          )}

          {/* Services Toolbar + Airy Unboxed Service List */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[13.5px] font-semibold tracking-tight text-slate-950">
                {t.org.myServices}
              </h3>

              <button
                type="button"
                onClick={onNewProduct}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                {t.org.newProduct}
              </button>
            </div>

            {(() => {
              const maxServices = getClientPlanLimitsForTier(planTier ?? 'free').maxServices;
              if (services.length <= maxServices) return null;
              return (
                <p className="text-[12.5px] text-slate-600 leading-relaxed">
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
              <div className="border-y border-slate-900/[0.08] py-10 px-4 text-center space-y-2">
                <p className="text-[15px] font-semibold tracking-tight text-slate-900">
                  {t.org.noServicesTitleDesktop}
                </p>
                <p className="text-[13px] text-slate-500 max-w-xs mx-auto leading-relaxed">
                  {t.org.noServicesDescDesktop}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-900/[0.08] border-y border-slate-900/[0.08] bg-white">
                {services.map((service, idx) => {
                  const isEditingThis = editingServiceId === service.id;
                  const isConfirmingDelete = confirmDeleteServiceId === service.id;
                  const isDeletingThis = deletingServiceId === service.id;
                  const openMenuDownward = idx === 0;

                  return (
                    <li
                      key={service.id}
                      className="py-4 px-1.5 space-y-2.5 transition-colors hover:bg-slate-900/[0.02]"
                    >
                      {/* Top row: Service Name + Rename | Product Count + 3-dot Menu */}
                      <div className="flex items-center justify-between gap-3">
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
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  setEditingServiceId(null);
                                }
                              }}
                              autoFocus
                              maxLength={70}
                              className="flex-1 min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-1 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label={t.org.saveServiceNameAria}
                              className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                              {service.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setServiceNameInput(service.name);
                                setEditingServiceId(service.id);
                              }}
                              aria-label={t.org.renameServiceAria(service.name)}
                              title={t.org.renameServiceTitle}
                              className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[12px] font-medium text-slate-400 tabular-nums shrink-0">
                            {t.org.productCount(service.itemCount)}
                          </span>

                          <div data-service-action-menu className="relative shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenActionMenuServiceId((prev) =>
                                  prev === service.id ? null : service.id,
                                )
                              }
                              aria-haspopup="menu"
                              aria-expanded={openActionMenuServiceId === service.id}
                              aria-label={t.org.moreActionsAria(service.name)}
                              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                                openActionMenuServiceId === service.id
                                  ? 'bg-slate-100 text-slate-950'
                                  : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'
                              }`}
                            >
                              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                            </button>

                            <AnimatePresence>
                              {openActionMenuServiceId === service.id && (
                                <motion.div
                                  role="menu"
                                  aria-label={t.org.moreActionsAria(service.name)}
                                  initial={
                                    shouldReduceMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, scale: 0.96, y: openMenuDownward ? -4 : 4 }
                                  }
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={
                                    shouldReduceMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, scale: 0.96, y: openMenuDownward ? -4 : 4 }
                                  }
                                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                                  className={`absolute right-0 ${
                                    openMenuDownward ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                                  } w-44 rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.24)] p-1 z-30`}
                                >
                                  <ul className="divide-y divide-slate-100">
                                    {onOpenImages && (
                                      <li>
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            setOpenActionMenuServiceId(null);
                                            onOpenImages(service);
                                          }}
                                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                          onOpenApiKey(service);
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                          onOpenEndpointTest(service);
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                            onOpenServiceChat(service);
                                          }}
                                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                          onViewServiceHistory(service);
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                          onOpenSchema(service);
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                            onOpenTraffic(service);
                                          }}
                                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                            onOpenEdit(service);
                                          }}
                                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                            setConfirmDeleteServiceId(service.id);
                                          }}
                                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer whitespace-nowrap"
                                        >
                                          {t.org.menuDeleteService}
                                        </button>
                                      </li>
                                    )}
                                  </ul>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </div>

                      {/* Clean understated text action links without dot clutter */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <button
                          type="button"
                          onClick={() => onOpenApiKey(service)}
                          className="bg-transparent border-0 p-0 font-medium text-slate-600 hover:text-blue-600 hover:underline underline-offset-4 transition-colors cursor-pointer"
                        >
                          {t.org.serviceApiLink}
                        </button>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenEndpointTest(service)}
                          className="bg-transparent border-0 p-0 font-medium text-slate-600 hover:text-blue-600 hover:underline underline-offset-4 transition-colors cursor-pointer"
                        >
                          {t.org.serviceEndpointLink}
                        </button>
                      </div>

                      {isConfirmingDelete && (
                        <div className="pt-2.5 border-t border-slate-200/75 space-y-2.5">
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
                              className="bg-transparent border-0 p-0 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-45"
                            >
                              {t.common.cancel}
                            </button>
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={() => void handleConfirmDeleteService(service.id)}
                              className="bg-transparent border-0 p-0 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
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
    </div>
  );
}
