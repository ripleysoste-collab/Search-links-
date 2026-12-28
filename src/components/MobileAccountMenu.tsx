import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crown,
  FileArchive,
  Loader2,
  Mail,
  MoreHorizontal,
  MoreVertical,
  User as UserIcon,
  X,
} from 'lucide-react';
import { PlanCrownBadge } from './PlanCrownBadge';
import type { PlanCardId } from './PlanCard';
import type {
  OrganizationProfile,
  OrganizationServiceItem,
} from './DesktopOrganizationView';
import type { LegalDocId } from './LegalDocumentPage';
import { MobileOrganizationView } from './MobileOrganizationView';
import { MobileStoreView } from './MobileStoreView';
import { ConnectServerView } from './ConnectServerView';
import { QuickServerCodeViewer } from './QuickServerCodeViewer';
import { ServerTestView } from './ServerTestView';
import { ServerSecretHelpView } from './ServerSecretHelpView';
import { ServerUpdatesView } from './ServerUpdatesView';
import { ServerSecretKeyView } from './ServerSecretKeyView';
import { SyncSecretKeyView } from './SyncSecretKeyView';
import { SyncSecretHelpView } from './SyncSecretHelpView';
import { ServiceApiKeyView } from './ServiceApiKeyView';
import { ServiceApiHelpView } from './ServiceApiHelpView';
import { ServiceEndpointTestView } from './ServiceEndpointTestView';
import { ServiceTrafficView } from './ServiceTrafficView';
import { ServiceTrafficLimitView } from './ServiceTrafficLimitView';
import { ServiceTrafficSecurityView } from './ServiceTrafficSecurityView';
import { ServiceTrafficFilterView } from './ServiceTrafficFilterView';
import { ServiceTrafficSuspendView } from './ServiceTrafficSuspendView';
import {
  ServiceEditView,
  type ProductImageUpdatedEvent,
} from './ServiceEditView';
import {
  ServiceImagesView,
  type ProductImageDeletedEvent,
} from './ServiceImagesView';
import { QuickSecuritySchemaView } from './QuickSecuritySchemaView';
import type { PlanTier } from '../lib/accountActionsClient';
import {
  PLANS_PATH,
  resolveLegalDocRouteFromPathname,
  type CloudApiSubView,
  type TrafficFilterPeriod,
} from '../lib/appRoutes';
import { AdvancedSettingsView } from './AdvancedSettingsView';
import { NotificationsView } from './NotificationsView';
import { AccountQuotaView } from './AccountQuotaView';
import { InstructionsView } from './InstructionsView';
import { InstructionsInfoButton } from './InstructionsInfoButton';
import { CloudApiKeyView } from './CloudApiKeyView';
import { CloudApiInfoButton } from './CloudApiInfoButton';
import { CloudApiImagesView } from './CloudApiImagesView';
import { CloudApiStorageView } from './CloudApiStorageView';
import { CloudApiBotInstructionsView } from './CloudApiBotInstructionsView';
import { getNextCloudApiUpgradePlanId } from '../lib/cloudApiClient';
import {
  buildCloudApiOpenApiSchemaJson,
  downloadCloudApiSchemaZip,
  type CloudApiSchemaScope,
} from '../lib/cloudApiSchema';
import { useNotifications } from '../lib/notificationsStore';
import { MobileJsonEditorModal } from './MobileJsonEditorModal';
import {
  AGENCY_SYNC_UPDATED_EVENT,
  hydrateAgencyConnectionFromCloud,
  loadAgencyConnectionState,
  type AgencyConnectionState,
} from '../lib/agencySyncClient';
import {
  buildQuickServerFiles,
  downloadQuickServerZip,
} from '../lib/quickServerTemplate';
import { fetchAccountSyncSecret } from '../lib/syncSecretClient';
import { getApiBaseUrl } from '../lib/apiConfig';
import {
  buildQuickSecuritySchemaJson,
  buildSchemaInputFromService,
  buildServiceOpenApiSchemaJson,
  downloadServiceSchemaZip,
} from '../lib/schemaExport';
import {
  formatCreationDate,
  useI18n,
  type SupportedLocale,
} from '../lib/i18n';
import { LanguageSelectorList } from './LanguageSelectorList';
import { SearchLinkLogo } from './SearchLinkLogo';
import { downloadServiceTrafficReportPdf } from '../lib/trafficPdfExport';
import accountRobotBackdropImg from '../assets/images/account_robot_backdrop_1797530998541.webp';
import languageFlagsBackdropImg from '../assets/images/language_flags_backdrop_1797533184501.webp';
import notificationsBellBackdropImg from '../assets/images/notifications_bell_backdrop_1797595262821.webp';
import organizationStudioBackdropImg from '../assets/images/organization_studio_backdrop_1797597193627.webp';
import { OrganizationAmbientBackdrop } from './OrganizationAmbientBackdrop';

interface MobileAccountMenuProps {
  menuOpen: boolean;
  notificationsModalOpen: boolean;
  quotaModalOpen: boolean;
  instructionsModalOpen: boolean;
  cloudApiModalOpen: boolean;
  cloudApiSubView: CloudApiSubView;
  cloudApiNoCodeScope?: CloudApiSchemaScope;
  accountModalOpen: boolean;
  languageModalOpen: boolean;
  connectServerModalOpen: boolean;
  syncSecretModalOpen: boolean;
  advancedSettingsModalOpen: boolean;
  panelOpen: boolean;
  panelSubView:
    | 'organization'
    | 'store'
    | 'api-key'
    | 'endpoint-test'
    | 'traffic'
    | 'traffic-limit'
    | 'traffic-security'
    | 'traffic-filter'
    | 'traffic-suspend'
    | 'service-images'
    | 'service-edit';
  selectedStoreServiceId: string | null;
  selectedSchemaServiceId: string | null;
  selectedApiKeyServiceId: string | null;
  selectedEndpointTestServiceId: string | null;
  selectedTrafficServiceId: string | null;
  selectedTrafficLimitServiceId: string | null;
  selectedTrafficSecurityServiceId: string | null;
  selectedTrafficFilterServiceId: string | null;
  trafficFilterPeriod: TrafficFilterPeriod;
  selectedTrafficSuspendServiceId: string | null;
  selectedImagesServiceId: string | null;
  selectedEditServiceId: string | null;
  user: User;
  orgProfile: OrganizationProfile;
  services: OrganizationServiceItem[];
  onSaveOrgProfile: (next: OrganizationProfile) => void;
  onRenameService: (serviceId: string, nextName: string) => void;
  onNewProduct: () => void;
  onViewServiceHistory: (service: OrganizationServiceItem) => void;
  onOpenServiceChat?: (service: OrganizationServiceItem) => void;
  onRotateServiceKey?: (serviceId: string) => Promise<string | null>;
  onToggleServiceActive?: (serviceId: string, nextActive: boolean) => Promise<void>;
  onDeleteService?: (serviceId: string) => Promise<void>;
  onProductImageUpdated?: (event: ProductImageUpdatedEvent) => void;
  onProductImageDeleted?: (event: ProductImageDeletedEvent) => void;
  onCloseMenu: () => void;
  onOpenNotificationsModal: () => void;
  onCloseNotificationsModal: () => void;
  onOpenQuotaModal: () => void;
  onCloseQuotaModal: () => void;
  onOpenInstructionsModal: () => void;
  onCloseInstructionsModal: () => void;
  onOpenCloudApiSubView: (subView: CloudApiSubView) => void;
  onSelectCloudApiNoCodeScope?: (scope: CloudApiSchemaScope) => void;
  onCloseCloudApiModal: () => void;
  onOpenAccountModal: () => void;
  onCloseAccountModal: () => void;
  onOpenLanguageModal: () => void;
  onCloseLanguageModal: () => void;
  onOpenConnectServerModal: () => void;
  onCloseConnectServerModal: () => void;
  onOpenSyncSecretModal: () => void;
  onCloseSyncSecretModal: () => void;
  onOpenAdvancedSettingsModal: () => void;
  onCloseAdvancedSettingsModal: () => void;
  onBackToAccountFromAdvancedSettings: () => void;
  onOpenPanel: () => void;
  onClosePanel: () => void;
  onOpenStore: (service: OrganizationServiceItem) => void;
  onOpenApiKey: (service: OrganizationServiceItem) => void;
  onOpenEndpointTest: (service: OrganizationServiceItem) => void;
  onOpenTraffic: (service: OrganizationServiceItem) => void;
  onOpenTrafficLimit: (service: OrganizationServiceItem) => void;
  onOpenTrafficSecurity: (service: OrganizationServiceItem) => void;
  onOpenTrafficFilter: (
    service: OrganizationServiceItem,
    period: TrafficFilterPeriod,
  ) => void;
  onOpenTrafficSuspend: (service: OrganizationServiceItem) => void;
  onOpenImages: (service: OrganizationServiceItem) => void;
  onOpenEdit: (service: OrganizationServiceItem) => void;
  onBackToOrganization: () => void;
  onOpenSchema: (service: OrganizationServiceItem) => void;
  onCloseSchema: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
  onOpenPlans: () => void;
  onOpenPlanDetail?: (planId: PlanCardId) => void;
  onSignOut: () => Promise<void>;
  onPurgeAllR2: () => Promise<{ deletedR2Count: number }>;
  onClearBrowserData: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onPauseAllApis: () => Promise<{ pausedServicesCount: number }>;
  onUnfreezeAllApis: () => Promise<{ unfrozenServicesCount: number }>;
  hasR2Images: boolean;
  hasActiveApis: boolean;
  hasPausedApis: boolean;
  planTier?: PlanTier;
  isPanelAdmin?: boolean;
  onOpenAdminPanel?: () => void;
  freeEditsUsed?: number;
  freeEditsLimit?: number;
  dailyEditsUsed?: number;
  dailyEditsLimit?: number;
  onFreeEditConsumed?: () => void;
}

function getUserDisplayInfo(
  user: User,
  userFallback: string,
  locale: SupportedLocale,
  dateUnavailable: string,
) {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    user.email?.split('@')[0] ||
    userFallback;
  const photoUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
    (typeof meta.picture === 'string' && meta.picture.trim()) ||
    null;

  return {
    fullName,
    email: user.email || '',
    photoUrl,
    createdAtFormatted: formatCreationDate(user.created_at, locale, dateUnavailable),
    initialLetter: fullName.trim().charAt(0).toUpperCase() || 'U',
  };
}

export function MobileAccountMenu({
  menuOpen,
  notificationsModalOpen,
  quotaModalOpen,
  instructionsModalOpen,
  cloudApiModalOpen,
  cloudApiSubView,
  cloudApiNoCodeScope = 'all',
  accountModalOpen,
  languageModalOpen,
  connectServerModalOpen,
  syncSecretModalOpen,
  advancedSettingsModalOpen,
  panelOpen,
  panelSubView,
  selectedStoreServiceId,
  selectedSchemaServiceId,
  selectedApiKeyServiceId,
  selectedEndpointTestServiceId,
  selectedTrafficServiceId,
  selectedTrafficLimitServiceId,
  selectedTrafficSecurityServiceId,
  selectedTrafficFilterServiceId,
  trafficFilterPeriod,
  selectedTrafficSuspendServiceId,
  selectedImagesServiceId,
  selectedEditServiceId,
  user,
  orgProfile,
  services,
  onSaveOrgProfile,
  onRenameService,
  onNewProduct,
  onViewServiceHistory,
  onOpenServiceChat,
  onRotateServiceKey,
  onToggleServiceActive,
  onDeleteService,
  onProductImageUpdated,
  onProductImageDeleted,
  onCloseMenu,
  onOpenNotificationsModal,
  onCloseNotificationsModal,
  onOpenQuotaModal,
  onCloseQuotaModal,
  onOpenInstructionsModal,
  onCloseInstructionsModal,
  onOpenCloudApiSubView,
  onSelectCloudApiNoCodeScope,
  onCloseCloudApiModal,
  onOpenAccountModal,
  onCloseAccountModal,
  onOpenLanguageModal,
  onCloseLanguageModal,
  onOpenConnectServerModal,
  onCloseConnectServerModal,
  onOpenSyncSecretModal,
  onCloseSyncSecretModal,
  onOpenAdvancedSettingsModal,
  onCloseAdvancedSettingsModal,
  onBackToAccountFromAdvancedSettings,
  onOpenPanel,
  onClosePanel,
  onOpenStore,
  onOpenApiKey,
  onOpenEndpointTest,
  onOpenTraffic,
  onOpenTrafficLimit,
  onOpenTrafficSecurity,
  onOpenTrafficFilter,
  onOpenTrafficSuspend,
  onOpenImages,
  onOpenEdit,
  onBackToOrganization,
  onOpenSchema,
  onCloseSchema,
  onOpenDocumentation,
  onOpenPlans,
  onOpenPlanDetail,
  onSignOut,
  onPurgeAllR2,
  onClearBrowserData,
  onDeleteAccount,
  onPauseAllApis,
  onUnfreezeAllApis,
  hasR2Images,
  hasActiveApis,
  hasPausedApis,
  planTier = 'free',
  isPanelAdmin = false,
  onOpenAdminPanel,
  freeEditsUsed = 0,
  freeEditsLimit = 2,
  dailyEditsUsed = 0,
  dailyEditsLimit = 2,
  onFreeEditConsumed,
}: MobileAccountMenuProps) {
  const shouldReduceMotion = useReducedMotion();
  const { locale, source, countryCode, setManualLocale, t } = useI18n();
  const [detectedInstructionCountry, setDetectedInstructionCountry] = useState<{
    countryCode: string;
    flag: string;
    countryName: string;
  } | null>(null);
  const [docsExpanded, setDocsExpanded] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [serverConnState, setServerConnState] = useState<AgencyConnectionState>(() =>
    loadAgencyConnectionState(user.id),
  );
  const [connectServerPage, setConnectServerPage] = useState<0 | 1>(0);
  const [quickServerFileId, setQuickServerFileId] = useState('server');
  const [quickServerCopied, setQuickServerCopied] = useState(false);
  const [quickSyncSecretKey, setQuickSyncSecretKey] = useState('');
  const [mobileTestOpen, setMobileTestOpen] = useState(false);
  const [mobileSecretHelpOpen, setMobileSecretHelpOpen] = useState(false);
  const [mobileApiHelpOpen, setMobileApiHelpOpen] = useState(false);
  const [mobileQuickSecuritySchemaOpen, setMobileQuickSecuritySchemaOpen] =
    useState(false);
  const [mobileQuickSecuritySchemaCopied, setMobileQuickSecuritySchemaCopied] =
    useState(false);
  const [mobileTrafficMenuOpen, setMobileTrafficMenuOpen] = useState(false);
  const [mobileTrafficFilterSubmenuOpen, setMobileTrafficFilterSubmenuOpen] =
    useState(false);
  const [downloadingTrafficPdf, setDownloadingTrafficPdf] = useState(false);
  const [mobileUpdatesOpen, setMobileUpdatesOpen] = useState(false);
  const [mobileSecretKeyOpen, setMobileSecretKeyOpen] = useState(false);
  const [mobileSyncSecretHelpOpen, setMobileSyncSecretHelpOpen] = useState(false);
  const mobileCloudApiOpen = cloudApiModalOpen;
  const mobileCloudApiSubView = cloudApiSubView;
  const [mobileCloudApiMenuOpen, setMobileCloudApiMenuOpen] = useState(false);
  const [mobileCloudApiNoCodeSubmenuOpen, setMobileCloudApiNoCodeSubmenuOpen] =
    useState(false);

  useEffect(() => {
    if (!mobileCloudApiOpen || mobileCloudApiSubView !== 'key') {
      setMobileCloudApiMenuOpen(false);
      setMobileCloudApiNoCodeSubmenuOpen(false);
    }
  }, [mobileCloudApiOpen, mobileCloudApiSubView]);

  useEffect(() => {
    if (!mobileCloudApiMenuOpen) {
      setMobileCloudApiNoCodeSubmenuOpen(false);
    }
  }, [mobileCloudApiMenuOpen]);
  const [selectedMobileNotificationId, setSelectedMobileNotificationId] =
    useState<string | null>(null);
  const [connectServerPremiumNotice, setConnectServerPremiumNotice] = useState<
    string | null
  >(null);
  const [syncSecretPremiumNotice, setSyncSecretPremiumNotice] = useState<
    string | null
  >(null);
  const [trafficDownloadPremiumNotice, setTrafficDownloadPremiumNotice] =
    useState<string | null>(null);
  const { unreadCount: unreadNotificationsCount } = useNotifications(user.id);
  const isFreePlan = planTier === 'free';
  const isPaidPlan = planTier !== 'free';
  const nextCloudApiUpgradePlanId = getNextCloudApiUpgradePlanId(planTier);
  const swipeTouchRef = useRef<{
    startX: number;
    startY: number;
    lockedAxis: 'x' | 'y' | null;
    blocked: boolean;
  } | null>(null);

  useEffect(() => {
    if (!notificationsModalOpen) {
      setSelectedMobileNotificationId(null);
    }
  }, [notificationsModalOpen]);

  useEffect(() => {
    if (!syncSecretModalOpen) {
      setMobileSyncSecretHelpOpen(false);
    }
  }, [syncSecretModalOpen]);

  useEffect(() => {
    if (!mobileCloudApiMenuOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-mobile-cloud-api-menu]')) {
        setMobileCloudApiMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setMobileCloudApiMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEscape, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEscape, true);
    };
  }, [mobileCloudApiMenuOpen]);

  const isServerConnected = serverConnState.autoSyncEnabled;

  const info = getUserDisplayInfo(
    user,
    t.common.userFallback,
    locale,
    t.menu.dateUnavailable,
  );

  const selectedStoreService =
    services.find((srv) => srv.id === selectedStoreServiceId) ?? services[0] ?? null;

  const selectedApiKeyService =
    services.find((srv) => srv.id === selectedApiKeyServiceId) ?? services[0] ?? null;

  const selectedEndpointTestService =
    services.find((srv) => srv.id === selectedEndpointTestServiceId) ?? services[0] ?? null;

  const selectedTrafficService =
    services.find((srv) => srv.id === selectedTrafficServiceId) ?? services[0] ?? null;

  const selectedTrafficLimitService =
    services.find((srv) => srv.id === selectedTrafficLimitServiceId) ?? services[0] ?? null;

  const selectedTrafficSecurityService =
    services.find((srv) => srv.id === selectedTrafficSecurityServiceId) ??
    services[0] ??
    null;

  const selectedTrafficFilterService =
    services.find((srv) => srv.id === selectedTrafficFilterServiceId) ?? services[0] ?? null;

  const selectedTrafficSuspendService =
    services.find((srv) => srv.id === selectedTrafficSuspendServiceId) ?? services[0] ?? null;

  const selectedImagesService =
    services.find((srv) => srv.id === selectedImagesServiceId) ?? services[0] ?? null;

  const selectedEditService =
    services.find((srv) => srv.id === selectedEditServiceId) ?? services[0] ?? null;

  const totalAccountRequests = useMemo(
    () =>
      services.reduce(
        (sum, srv) =>
          sum +
          (typeof srv.requestsCount === 'number' &&
          Number.isFinite(srv.requestsCount)
            ? Math.max(0, Math.trunc(srv.requestsCount))
            : 0),
        0,
      ),
    [services],
  );

  const selectedSchemaService = useMemo(
    () =>
      selectedSchemaServiceId
        ? services.find((srv) => srv.id === selectedSchemaServiceId) ?? null
        : null,
    [selectedSchemaServiceId, services],
  );

  const activeSchemaInput = useMemo(
    () =>
      selectedSchemaService
        ? buildSchemaInputFromService(selectedSchemaService, orgProfile.name, locale)
        : null,
    [selectedSchemaService, orgProfile.name, locale],
  );

  const schemaJsonText = useMemo(
    () => (activeSchemaInput ? buildServiceOpenApiSchemaJson(activeSchemaInput) : ''),
    [activeSchemaInput],
  );

  const activeCloudApiNoCodeScope: CloudApiSchemaScope = cloudApiNoCodeScope;

  const activeCloudApiNoCodeLabel =
    activeCloudApiNoCodeScope === 'compress'
      ? t.cloudApi.noCodeScopeCompress
      : activeCloudApiNoCodeScope === 'cloud'
        ? t.cloudApi.noCodeScopeCloud
        : activeCloudApiNoCodeScope === 'audio'
          ? t.cloudApi.noCodeScopeAudio
          : activeCloudApiNoCodeScope === 'text'
            ? t.cloudApi.noCodeScopeText
            : activeCloudApiNoCodeScope === 'vision'
              ? t.cloudApi.noCodeScopeVision
              : t.cloudApi.noCodeTitle;

  const cloudApiSchemaJsonText = useMemo(
    () =>
      buildCloudApiOpenApiSchemaJson({
        locale,
        scope: activeCloudApiNoCodeScope,
        includeAudio: true,
        includeText: true,
        includeVision: true,
      }),
    [locale, activeCloudApiNoCodeScope],
  );

  const quickServerTemplateOptions = useMemo(
    () => ({
      syncSecretKey: quickSyncSecretKey || undefined,
      apiBaseUrl:
        getApiBaseUrl() ||
        (typeof window !== 'undefined' ? window.location.origin : undefined),
    }),
    [quickSyncSecretKey],
  );

  const quickServerFiles = useMemo(
    () => buildQuickServerFiles(serverConnState.secretKey, quickServerTemplateOptions),
    [serverConnState.secretKey, quickServerTemplateOptions],
  );

  const activeQuickServerFile = useMemo(
    () =>
      quickServerFiles.find((file) => file.id === quickServerFileId) ??
      quickServerFiles[0],
    [quickServerFiles, quickServerFileId],
  );

  useEffect(() => {
    setImgFailed(false);
  }, [info.photoUrl]);

  useEffect(() => {
    setServerConnState(loadAgencyConnectionState(user.id));
    const handleSyncUpdated = (event: Event) => {
      const detail = (
        event as CustomEvent<{ userId?: string; state?: AgencyConnectionState }>
      ).detail;
      if (detail?.userId === user.id && detail.state) {
        setServerConnState(detail.state);
      }
    };
    window.addEventListener(AGENCY_SYNC_UPDATED_EVENT, handleSyncUpdated);
    return () =>
      window.removeEventListener(AGENCY_SYNC_UPDATED_EVENT, handleSyncUpdated);
  }, [user.id]);

  useEffect(() => {
    if (!connectServerModalOpen || isFreePlan) {
      setConnectServerPage(0);
      setQuickServerCopied(false);
      setMobileTestOpen(false);
      setMobileSecretHelpOpen(false);
      setMobileUpdatesOpen(false);
      setMobileSecretKeyOpen(false);
      return;
    }
    setServerConnState(loadAgencyConnectionState(user.id));
    let active = true;
    void hydrateAgencyConnectionFromCloud(user.id).then((cloudState) => {
      if (active && cloudState) {
        setServerConnState(cloudState);
      }
    });
    void fetchAccountSyncSecret().then((res) => {
      if (active && res.ok && res.data.secretKey) {
        setQuickSyncSecretKey(res.data.secretKey);
      }
    });
    return () => {
      active = false;
    };
  }, [connectServerModalOpen, user.id, isFreePlan]);

  useEffect(() => {
    if (isServerConnected) {
      setConnectServerPage(0);
    } else {
      setMobileTestOpen(false);
    }
  }, [isServerConnected]);

  useEffect(() => {
    if (!menuOpen) {
      setDocsExpanded(false);
    }
    if (!menuOpen || !isFreePlan) {
      setConnectServerPremiumNotice(null);
    }
  }, [menuOpen, isFreePlan]);

  useEffect(() => {
    if (!accountModalOpen) {
      setConfirmSignOut(false);
      setSigningOut(false);
      setSignOutError(null);
    }
  }, [accountModalOpen]);

  useEffect(() => {
    if (!panelOpen || panelSubView !== 'api-key') {
      setMobileApiHelpOpen(false);
    }
    if (!panelOpen || panelSubView !== 'traffic-security') {
      setMobileQuickSecuritySchemaOpen(false);
      setMobileQuickSecuritySchemaCopied(false);
    }
    if (!panelOpen || (panelSubView !== 'traffic' && panelSubView !== 'traffic-filter')) {
      setMobileTrafficMenuOpen(false);
      setMobileTrafficFilterSubmenuOpen(false);
    }
    if (
      !panelOpen ||
      (panelSubView !== 'traffic' && panelSubView !== 'traffic-filter') ||
      !isFreePlan
    ) {
      setTrafficDownloadPremiumNotice(null);
    }
  }, [panelOpen, panelSubView, isFreePlan, selectedTrafficServiceId]);

  const mobileQuickSecuritySchemaJsonText = useMemo(
    () =>
      selectedTrafficSecurityService
        ? buildQuickSecuritySchemaJson({
            serviceName: selectedTrafficSecurityService.name,
            serviceSlug: selectedTrafficSecurityService.slug,
            endpointUrl: selectedTrafficSecurityService.endpointUrl,
            locale,
          })
        : '',
    [selectedTrafficSecurityService, locale],
  );

  const handleCopyMobileQuickSecuritySchema = async () => {
    if (!mobileQuickSecuritySchemaJsonText) return;
    try {
      await navigator.clipboard.writeText(mobileQuickSecuritySchemaJsonText);
      setMobileQuickSecuritySchemaCopied(true);
      window.setTimeout(() => setMobileQuickSecuritySchemaCopied(false), 1600);
    } catch {
      setMobileQuickSecuritySchemaCopied(false);
    }
  };

  const handleDownloadTrafficPdf = async () => {
    if (isFreePlan) {
      setTrafficDownloadPremiumNotice(t.org.trafficDownloadPremiumNotice);
      setMobileTrafficMenuOpen(false);
      return;
    }
    if (!selectedTrafficService || downloadingTrafficPdf) return;
    setTrafficDownloadPremiumNotice(null);
    setDownloadingTrafficPdf(true);
    try {
      await downloadServiceTrafficReportPdf({
        service: selectedTrafficService,
        organizationName: orgProfile.name,
        totalAccountRequests,
        planTier,
        locale,
      });
    } catch {
      // Keep UI clean if download fails transiently
    } finally {
      setDownloadingTrafficPdf(false);
      setMobileTrafficMenuOpen(false);
    }
  };

  useEffect(() => {
    if (!mobileTrafficMenuOpen) {
      setMobileTrafficFilterSubmenuOpen(false);
      return;
    }
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-mobile-traffic-menu]')) {
        setMobileTrafficMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
    };
  }, [mobileTrafficMenuOpen]);

  const handleCopyQuickServerFile = async () => {
    if (!activeQuickServerFile) return;
    try {
      await navigator.clipboard.writeText(activeQuickServerFile.code);
      setQuickServerCopied(true);
      window.setTimeout(() => setQuickServerCopied(false), 1600);
    } catch {
      setQuickServerCopied(false);
    }
  };

  const handleConnectTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (isServerConnected || event.touches.length !== 1) {
      swipeTouchRef.current = null;
      return;
    }
    const target = event.target as HTMLElement | null;
    const insideNoSwipe = Boolean(target?.closest('[data-no-page-swipe="true"]'));
    const codeScroller = target?.closest('[data-code-scroller="true"]') as
      | HTMLElement
      | null;
    const scrollerNotAtLeft = Boolean(
      connectServerPage === 1 && codeScroller && codeScroller.scrollLeft > 4,
    );

    swipeTouchRef.current = {
      startX: event.touches[0].clientX,
      startY: event.touches[0].clientY,
      lockedAxis: null,
      blocked: insideNoSwipe || scrollerNotAtLeft,
    };
  };

  const handleConnectTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const tracker = swipeTouchRef.current;
    if (!tracker || tracker.blocked || isServerConnected || event.touches.length !== 1) {
      return;
    }
    const dx = event.touches[0].clientX - tracker.startX;
    const dy = event.touches[0].clientY - tracker.startY;

    if (!tracker.lockedAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      tracker.lockedAxis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y';
    }
  };

  const handleConnectTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const tracker = swipeTouchRef.current;
    swipeTouchRef.current = null;
    if (!tracker || tracker.blocked || isServerConnected) return;
    if (tracker.lockedAxis !== 'x') return;

    const endTouch = event.changedTouches[0];
    if (!endTouch) return;
    const dx = endTouch.clientX - tracker.startX;

    if (connectServerPage === 0 && dx < -48) {
      setConnectServerPage(1);
    } else if (connectServerPage === 1 && dx > 48) {
      setConnectServerPage(0);
    }
  };

  const handleConfirmSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    try {
      await onSignOut();
    } catch {
      setSignOutError(t.menu.signOutError);
      setSigningOut(false);
    }
  };

  return (
    <>
      {/* 1. Mobile right slide-in slim menu with dimmed backdrop */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            {/* Dimmed backdrop — tap outside to close */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
              onClick={onCloseMenu}
              className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px]"
            />

            {/* Slim comfortable right drawer */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={t.menu.accountMenuAria}
              initial={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
              animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
              }
              className="absolute top-0 right-0 bottom-0 w-[62%] max-w-[248px] min-w-[208px] bg-white border-l border-slate-200/85 shadow-[-16px_0_42px_-12px_rgba(15,23,42,0.18)] flex flex-col"
            >
              <div className="flex items-center justify-between px-4 pt-4 pb-3.5 border-b border-slate-200/80 shrink-0">
                <span className="text-sm font-semibold tracking-tight text-slate-950">
                  {t.menu.account}
                </span>
                <button
                  type="button"
                  onClick={onCloseMenu}
                  aria-label={t.menu.closeMenuAria}
                  className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label={t.menu.accountOptionsAria} className="flex-1 overflow-y-auto px-4 py-3">
                <ul className="divide-y divide-slate-200/75">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onOpenNotificationsModal();
                      }}
                      className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <span>{t.menu.notifications}</span>
                      {unreadNotificationsCount > 0 && (
                        <span
                          aria-label={t.menu.notificationsUnreadBadgeAria(
                            unreadNotificationsCount,
                          )}
                          className="min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold inline-flex items-center justify-center tabular-nums leading-none shrink-0"
                        >
                          {unreadNotificationsCount > 99
                            ? '99+'
                            : unreadNotificationsCount}
                        </span>
                      )}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onOpenAccountModal();
                      }}
                      className="w-full py-3 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      {t.menu.googleAccount}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onOpenPanel();
                      }}
                      className="w-full py-3 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      {t.menu.organization}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onOpenQuotaModal();
                      }}
                      className="w-full py-3 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      {t.menu.quota}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onOpenInstructionsModal();
                      }}
                      className="w-full py-3 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      {t.menu.instructions}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        if (isFreePlan) {
                          setConnectServerPremiumNotice(t.menu.connectServerPremiumNotice);
                          return;
                        }
                        setConnectServerPremiumNotice(null);
                        onCloseMenu();
                        onOpenConnectServerModal();
                      }}
                      className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <span>{t.menu.connectServer}</span>
                      {isFreePlan && (
                        <Crown
                          className="w-3.5 h-3.5 text-amber-500 shrink-0"
                          aria-label={t.menu.premiumFeatureIconAria}
                        />
                      )}
                    </button>
                    {isFreePlan && connectServerPremiumNotice && (
                      <p
                        role="status"
                        className="pb-2.5 text-xs font-medium text-amber-700 leading-snug"
                      >
                        {connectServerPremiumNotice}
                      </p>
                    )}
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        if (isFreePlan) {
                          setSyncSecretPremiumNotice(t.menu.syncSecretPremiumNotice);
                          return;
                        }
                        setSyncSecretPremiumNotice(null);
                        onCloseMenu();
                        onOpenSyncSecretModal();
                      }}
                      className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <span>{t.menu.syncSecret}</span>
                      {isFreePlan && (
                        <Crown
                          className="w-3.5 h-3.5 text-amber-500 shrink-0"
                          aria-label={t.menu.premiumFeatureIconAria}
                        />
                      )}
                    </button>
                    {isFreePlan && syncSecretPremiumNotice && (
                      <p
                        role="status"
                        className="pb-2.5 text-xs font-medium text-amber-700 leading-snug"
                      >
                        {syncSecretPremiumNotice}
                      </p>
                    )}
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onOpenLanguageModal();
                      }}
                      className="w-full py-3 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      {t.menu.language}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        setMobileCloudApiMenuOpen(false);
                        onOpenCloudApiSubView('key');
                      }}
                      className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <span>{t.cloudApi.title}</span>
                    </button>
                  </li>
                  {isPanelAdmin && onOpenAdminPanel && (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMenu();
                          onOpenAdminPanel();
                        }}
                        className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                      >
                        <span>Admin</span>
                      </button>
                    </li>
                  )}
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenPlans();
                      }}
                      className="w-full py-3 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      {t.menu.plans}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      aria-expanded={docsExpanded}
                      onClick={() => setDocsExpanded((prev) => !prev)}
                      className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-900 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <span>{t.menu.documentation}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                          docsExpanded ? 'rotate-180 text-slate-900' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {docsExpanded && (
                        <motion.div
                          initial={
                            shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                          }
                          animate={
                            shouldReduceMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }
                          }
                          exit={
                            shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                          }
                          transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <ul className="pl-2.5 pb-2.5 pt-0.5 space-y-1 border-l border-slate-200 ml-0.5">
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('company');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.companyDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('privacy');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.privacyAndUse}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('terms');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.termsAndConditions}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('content');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.contentPolicies}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('cookies');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.cookiePolicies}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('refund');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.refundPolicies}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('agency');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.agencyMode}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('agency-guide');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.agencyModeGuide}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('agency-liability');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.agencyModeLiability}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('liability');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.intellectualPropertyAndLiability}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('traffic');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.trafficDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('image-edit');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.imageEditDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('catalog-extraction');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.extractionDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('implementation-guide');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.implementationDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('cloud-api-doc');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.cloudApiDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('subscriptions');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.subscriptionsDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('customer-payments');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.customerPaymentsDocumentation}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDocumentation('contact');
                                }}
                                className="w-full py-2 px-1.5 text-left text-[13px] font-medium text-slate-900 hover:text-slate-950 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.menu.contactUs}
                              </button>
                            </li>
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                </ul>
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Mobile full-screen white studio Google Account view */}
      <AnimatePresence initial={false}>
        {accountModalOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.menu.googleAccountDetailsAria}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
            }
            className="fixed inset-0 z-50 lg:hidden bg-white overflow-hidden flex flex-col"
          >
            {/* Studio robot profile backdrop melting into pure white */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden bg-white"
            >
              <motion.div
                initial={false}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative w-full h-[46dvh] min-h-[260px] max-h-[410px] overflow-hidden"
              >
                <img
                  src={accountRobotBackdropImg}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="w-full h-full object-cover object-[center_0%]"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 56%, rgba(255,255,255,0.8) 82%, #ffffff 100%)',
                  }}
                />
              </motion.div>
            </div>

            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col justify-between">
              {/* Minimal floating top bar */}
              <header className="sticky top-0 z-30 flex items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 bg-gradient-to-b from-white/75 via-white/35 to-transparent shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <SearchLinkLogo size="sm" showWordmark={false} />
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {t.menu.googleAccount}
                </span>
              </div>

              <button
                type="button"
                disabled={signingOut}
                onClick={onCloseAccountModal}
                aria-label={t.menu.closeAccountModalAria}
                className="w-11 h-11 -mr-2.5 rounded-full flex items-center justify-center bg-white/75 backdrop-blur-sm text-slate-600 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>

            {/* Airy account identity & details floating on white studio floor */}
            <main className="relative z-10 flex-1 w-full max-w-[460px] mx-auto px-6 pt-[29dvh] sm:pt-[31dvh] pb-4 flex flex-col justify-end">
              <div>
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0 group">
                    <div className="w-16 h-16 rounded-full border border-slate-200/90 bg-slate-100 overflow-hidden flex items-center justify-center shadow-sm">
                      {info.photoUrl && !imgFailed ? (
                        <img
                          src={info.photoUrl}
                          alt={info.fullName}
                          referrerPolicy="no-referrer"
                          onError={() => setImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xl font-semibold text-slate-800">
                          {info.initialLetter}
                        </span>
                      )}
                    </div>
                    {isPaidPlan && (
                      <PlanCrownBadge
                        planTier={planTier}
                        size="lg"
                        variant="light"
                        label={t.menu.paidAccountCrownAria}
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h1 className="text-[1.4rem] sm:text-[1.55rem] font-bold tracking-[-0.025em] leading-tight text-slate-950 truncate">
                      {info.fullName}
                    </h1>
                    {info.email && (
                      <p className="text-[13.5px] text-slate-500 truncate mt-0.5">
                        {info.email}
                      </p>
                    )}
                  </div>
                </div>

                <dl className="mt-6 divide-y divide-slate-900/[0.08] border-y border-slate-900/[0.08]">
                  <div className="py-3.5 flex items-start gap-3.5">
                    <UserIcon
                      className="w-4 h-4 text-slate-400 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <dt className="text-[11px] font-medium text-slate-400">
                        {t.menu.usernameLabel}
                      </dt>
                      <dd className="text-[14px] font-medium text-slate-900 mt-0.5 break-words">
                        {info.fullName}
                      </dd>
                    </div>
                  </div>

                  {info.email && (
                    <div className="py-3.5 flex items-start gap-3.5">
                      <Mail
                        className="w-4 h-4 text-slate-400 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-slate-400">
                          {t.menu.googleAccountLabel}
                        </dt>
                        <dd className="text-[14px] font-medium text-slate-900 mt-0.5 break-all">
                          {info.email}
                        </dd>
                      </div>
                    </div>
                  )}

                  <div className="py-3.5 flex items-start gap-3.5">
                    <Calendar
                      className="w-4 h-4 text-slate-400 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <dt className="text-[11px] font-medium text-slate-400">
                        {t.menu.createdAtLabel}
                      </dt>
                      <dd className="text-[14px] font-medium text-slate-900 mt-0.5">
                        {t.menu.accountCreatedOn(info.createdAtFormatted)}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
            </main>

            {/* Sticky bottom dock: confirmation alert + blue rounded button + sign-out text link */}
            <footer className="sticky bottom-0 z-20 w-full px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-white via-white/95 to-transparent shrink-0">
              <div className="max-w-[420px] mx-auto flex flex-col items-center">
                <AnimatePresence>
                  {confirmSignOut && (
                    <motion.div
                      role="alertdialog"
                      aria-label={t.menu.confirmSignOutAria}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 8, scale: 0.96 }
                      }
                      animate={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 1, y: 0, scale: 1 }
                      }
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 6, scale: 0.96 }
                      }
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full mb-3.5 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)]"
                    >
                      <p className="text-[13px] font-semibold text-slate-900">
                        {t.menu.confirmSignOutTitle}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {t.menu.confirmSignOutDescMobile}
                      </p>

                      {signOutError && (
                        <p className="text-xs text-rose-600 mt-2">{signOutError}</p>
                      )}

                      <div className="mt-3.5 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={signingOut}
                          onClick={() => {
                            setConfirmSignOut(false);
                            setSignOutError(null);
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {t.common.cancel}
                        </button>
                        <button
                          type="button"
                          disabled={signingOut}
                          onClick={() => void handleConfirmSignOut()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {signingOut && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          )}
                          {t.common.accept}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmSignOut(false);
                    setSignOutError(null);
                    onOpenAdvancedSettingsModal();
                  }}
                  className="w-full min-h-[46px] inline-flex items-center justify-center rounded-full px-6 py-3 text-[14.5px] font-semibold leading-none bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
                >
                  {t.menu.advancedSettings}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSignOutError(null);
                    setConfirmSignOut((prev) => !prev);
                  }}
                  className="mt-2 min-h-[40px] px-4 inline-flex items-center justify-center text-[13.5px] font-medium text-rose-600 hover:text-rose-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  {t.menu.signOut}
                </button>
              </div>
            </footer>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3. Mobile full-screen Organización & Mi tienda flow */}
      <AnimatePresence initial={false}>
        {panelOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={
              panelSubView === 'store'
                ? t.menu.myStore
                : panelSubView === 'api-key'
                  ? t.org.menuViewApi
                  : panelSubView === 'endpoint-test'
                    ? t.org.menuTestEndpoint
                    : panelSubView === 'traffic'
                      ? t.org.menuTraffic
                      : panelSubView === 'traffic-limit'
                        ? t.org.trafficLimitTitle
                        : panelSubView === 'traffic-security'
                          ? t.org.trafficSecurityTitle
                          : panelSubView === 'traffic-filter'
                            ? t.org.trafficFilterTitle
                            : panelSubView === 'traffic-suspend'
                              ? t.org.trafficSuspendTitle
                              : panelSubView === 'service-images'
                                ? t.org.imagesTitle
                                : panelSubView === 'service-edit'
                                  ? t.org.editTitle
                                  : t.menu.organization
            }
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white overflow-hidden flex flex-col"
          >
            {panelSubView === 'organization' && (
              <OrganizationAmbientBackdrop
                variant="mobile"
                services={services}
                backdropImageSrc={organizationStudioBackdropImg}
              />
            )}

            <header
              className={
                panelSubView === 'organization'
                  ? 'relative z-20 flex items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 bg-white/85 backdrop-blur-md shrink-0'
                  : 'flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20'
              }
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {panelSubView === 'organization' && (
                  <SearchLinkLogo size="sm" showWordmark={false} />
                )}
                {(panelSubView === 'store' ||
                  panelSubView === 'api-key' ||
                  panelSubView === 'endpoint-test' ||
                  panelSubView === 'traffic' ||
                  panelSubView === 'traffic-limit' ||
                  panelSubView === 'traffic-security' ||
                  panelSubView === 'traffic-filter' ||
                  panelSubView === 'traffic-suspend' ||
                  panelSubView === 'service-images' ||
                  panelSubView === 'service-edit') && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        panelSubView === 'traffic-limit' &&
                        selectedTrafficLimitService
                      ) {
                        onOpenTraffic(selectedTrafficLimitService);
                        return;
                      }
                      if (
                        panelSubView === 'traffic-security' &&
                        selectedTrafficSecurityService
                      ) {
                        onOpenTraffic(selectedTrafficSecurityService);
                        return;
                      }
                      if (
                        panelSubView === 'traffic-filter' &&
                        selectedTrafficFilterService
                      ) {
                        onOpenTraffic(selectedTrafficFilterService);
                        return;
                      }
                      if (
                        panelSubView === 'traffic-suspend' &&
                        selectedTrafficSuspendService
                      ) {
                        onOpenTraffic(selectedTrafficSuspendService);
                        return;
                      }
                      onBackToOrganization();
                    }}
                    aria-label={
                      panelSubView === 'traffic-limit' ||
                      panelSubView === 'traffic-security' ||
                      panelSubView === 'traffic-filter' ||
                      panelSubView === 'traffic-suspend'
                        ? t.org.backToTrafficAria
                        : t.menu.backToOrgAria
                    }
                    className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {panelSubView === 'store'
                    ? t.menu.myStore
                    : panelSubView === 'api-key'
                      ? t.org.menuViewApi
                      : panelSubView === 'endpoint-test'
                        ? t.org.menuTestEndpoint
                        : panelSubView === 'traffic'
                          ? t.org.menuTraffic
                          : panelSubView === 'traffic-limit'
                            ? t.org.trafficLimitTitle
                            : panelSubView === 'traffic-security'
                              ? t.org.trafficSecurityTitle
                              : panelSubView === 'traffic-filter'
                                ? t.org.trafficFilterTitle
                                : panelSubView === 'traffic-suspend'
                                  ? t.org.trafficSuspendTitle
                                  : panelSubView === 'service-images'
                                    ? t.org.imagesTitle
                                    : panelSubView === 'service-edit'
                                      ? t.org.editTitle
                                      : t.menu.organization}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {(panelSubView === 'traffic' || panelSubView === 'traffic-filter') && (
                  <div data-mobile-traffic-menu className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileTrafficMenuOpen((prev) => {
                          const next = !prev;
                          if (next) {
                            setMobileTrafficFilterSubmenuOpen(
                              panelSubView === 'traffic-filter',
                            );
                          }
                          return next;
                        });
                      }}
                      aria-haspopup="menu"
                      aria-expanded={mobileTrafficMenuOpen}
                      aria-label={t.org.trafficActionsAria}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        mobileTrafficMenuOpen
                          ? 'bg-slate-100 text-slate-950'
                          : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/90'
                      }`}
                    >
                      <MoreHorizontal className="w-4.5 h-4.5" aria-hidden="true" />
                    </button>

                    <AnimatePresence>
                      {mobileTrafficMenuOpen && (
                        <motion.div
                          role="menu"
                          aria-label={t.org.trafficActionsAria}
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
                          transition={{ duration: 0.14 }}
                          className="absolute right-0 top-full mt-2 w-44 rounded-2xl border border-slate-200/95 bg-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.24)] p-1 z-30"
                        >
                          {mobileTrafficFilterSubmenuOpen ||
                          panelSubView === 'traffic-filter' ? (
                            <ul className="divide-y divide-slate-100">
                              {panelSubView === 'traffic' && (
                                <li>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMobileTrafficFilterSubmenuOpen(false)
                                    }
                                    aria-label={t.org.trafficFilterBackToMenuAria}
                                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-slate-500 active:bg-slate-50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                                  >
                                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{t.org.trafficMenuFilter}</span>
                                  </button>
                                </li>
                              )}
                              {(
                                [
                                  { period: 'minute', label: t.org.trafficFilterMenuMinute },
                                  { period: 'hour', label: t.org.trafficFilterMenuHour },
                                  { period: 'day', label: t.org.trafficFilterMenuDay },
                                  { period: 'total', label: t.org.trafficFilterMenuTotal },
                                ] as const
                              ).map((item) => {
                                const isCurrent =
                                  panelSubView === 'traffic-filter' &&
                                  trafficFilterPeriod === item.period;
                                return (
                                  <li key={item.period}>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setMobileTrafficMenuOpen(false);
                                        setMobileTrafficFilterSubmenuOpen(false);
                                        const target =
                                          panelSubView === 'traffic-filter'
                                            ? selectedTrafficFilterService
                                            : selectedTrafficService;
                                        if (target) {
                                          onOpenTrafficFilter(target, item.period);
                                        }
                                      }}
                                      className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium active:bg-slate-50 cursor-pointer flex items-center justify-between gap-2 whitespace-nowrap ${
                                        isCurrent
                                          ? 'bg-slate-100/90 text-slate-950 font-semibold'
                                          : 'text-slate-800'
                                      }`}
                                    >
                                      <span>{item.label}</span>
                                      {isCurrent && (
                                        <Check
                                          className="w-3.5 h-3.5 text-blue-600 stroke-[2.5] shrink-0"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <ul className="divide-y divide-slate-100">
                              <li>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMobileTrafficMenuOpen(false);
                                    if (selectedTrafficService) {
                                      onOpenTrafficLimit(selectedTrafficService);
                                    }
                                  }}
                                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                                >
                                  {t.org.trafficMenuLimit}
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMobileTrafficMenuOpen(false);
                                    if (selectedTrafficService) {
                                      onOpenTrafficSecurity(selectedTrafficService);
                                    }
                                  }}
                                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                                >
                                  {t.org.trafficMenuSecurity}
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() =>
                                    setMobileTrafficFilterSubmenuOpen(true)
                                  }
                                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                                >
                                  {t.org.trafficMenuFilter}
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMobileTrafficMenuOpen(false);
                                    if (selectedTrafficService) {
                                      onOpenTrafficSuspend(selectedTrafficService);
                                    }
                                  }}
                                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                                >
                                  {t.org.trafficMenuSuspend}
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  role="menuitem"
                                  disabled={downloadingTrafficPdf}
                                  onClick={() => void handleDownloadTrafficPdf()}
                                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer disabled:opacity-60 disabled:cursor-wait flex items-center justify-between gap-2 whitespace-nowrap"
                                >
                                  <span>{t.org.trafficMenuDownload}</span>
                                  {downloadingTrafficPdf ? (
                                    <Loader2
                                      className="w-3.5 h-3.5 animate-spin shrink-0 text-slate-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    isFreePlan && (
                                      <Crown
                                        className="w-3.5 h-3.5 text-amber-500 shrink-0"
                                        aria-label={t.menu.premiumFeatureIconAria}
                                      />
                                    )
                                  )}
                                </button>
                              </li>
                            </ul>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClosePanel}
                  aria-label={
                    panelSubView === 'store'
                      ? t.menu.closeStoreAria
                      : t.menu.closeOrgAria
                  }
                  className={
                    panelSubView === 'organization'
                      ? 'w-11 h-11 -mr-2.5 rounded-full flex items-center justify-center bg-white/75 backdrop-blur-sm text-slate-600 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400'
                      : 'w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0'
                  }
                >
                  <X className={panelSubView === 'organization' ? 'w-5 h-5' : 'w-4.5 h-4.5'} aria-hidden="true" />
                </button>
              </div>
            </header>

            {(panelSubView === 'traffic' || panelSubView === 'traffic-filter') &&
              trafficDownloadPremiumNotice &&
              isFreePlan && (
                <div
                  role="status"
                  className="mx-4 mt-3 px-3.5 py-2 rounded-xl border border-amber-200/90 bg-amber-50/90 text-xs font-medium text-amber-800 flex items-center gap-2 shrink-0"
                >
                  <Crown
                    className="w-3.5 h-3.5 text-amber-500 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{trafficDownloadPremiumNotice}</span>
                </div>
              )}

            {panelSubView === 'store' && selectedStoreService ? (
              <MobileStoreView
                service={selectedStoreService}
                organizationName={orgProfile.name}
                organizationLogoUrl={orgProfile.logoUrl || info.photoUrl}
              />
            ) : panelSubView === 'api-key' && selectedApiKeyService ? (
              <ServiceApiKeyView
                service={selectedApiKeyService}
                variant="mobile"
                onRotateServiceKey={onRotateServiceKey}
                onOpenHelp={() => setMobileApiHelpOpen(true)}
              />
            ) : panelSubView === 'endpoint-test' && selectedEndpointTestService ? (
              <ServiceEndpointTestView
                service={selectedEndpointTestService}
                variant="mobile"
              />
            ) : panelSubView === 'traffic' && selectedTrafficService ? (
              <ServiceTrafficView
                service={selectedTrafficService}
                totalAccountRequests={totalAccountRequests}
                planTier={planTier}
                variant="mobile"
              />
            ) : panelSubView === 'traffic-limit' && selectedTrafficLimitService ? (
              <ServiceTrafficLimitView
                service={selectedTrafficLimitService}
                totalAccountRequests={totalAccountRequests}
                planTier={planTier}
                variant="mobile"
                onOpenTrafficDocumentation={() => {
                  onOpenDocumentation('traffic');
                }}
              />
            ) : panelSubView === 'traffic-security' && selectedTrafficSecurityService ? (
              <ServiceTrafficSecurityView
                service={selectedTrafficSecurityService}
                planTier={planTier}
                variant="mobile"
                onOpenQuickSecuritySchema={() => {
                  if (isFreePlan) return;
                  setMobileQuickSecuritySchemaOpen(true);
                }}
                onOpenTrafficDocumentation={() => {
                  onOpenDocumentation('traffic');
                }}
              />
            ) : panelSubView === 'traffic-filter' && selectedTrafficFilterService ? (
              <ServiceTrafficFilterView
                service={selectedTrafficFilterService}
                period={trafficFilterPeriod}
                variant="mobile"
              />
            ) : panelSubView === 'traffic-suspend' && selectedTrafficSuspendService ? (
              <ServiceTrafficSuspendView
                service={selectedTrafficSuspendService}
                variant="mobile"
                onOpenTrafficDocumentation={() => {
                  onOpenDocumentation('traffic');
                }}
              />
            ) : panelSubView === 'service-images' && selectedImagesService ? (
              <ServiceImagesView
                service={selectedImagesService}
                variant="mobile"
                onProductImageDeleted={onProductImageDeleted}
              />
            ) : panelSubView === 'service-edit' && selectedEditService ? (
              <ServiceEditView
                service={selectedEditService}
                variant="mobile"
                planTier={planTier}
                freeEditsUsed={freeEditsUsed}
                freeEditsLimit={freeEditsLimit}
                dailyEditsUsed={dailyEditsUsed}
                dailyEditsLimit={dailyEditsLimit}
                onFreeEditConsumed={onFreeEditConsumed}
                onProductImageUpdated={onProductImageUpdated}
                onOpenEditDocumentation={() => {
                  onOpenDocumentation('image-edit');
                }}
              />
            ) : (
              <MobileOrganizationView
                orgProfile={orgProfile}
                googlePhotoUrl={info.photoUrl}
                googleInitialLetter={info.initialLetter}
                services={services}
                planTier={planTier}
                onOpenPlans={() => {
                  onOpenPlans();
                }}
                onSaveOrgProfile={onSaveOrgProfile}
                onRenameService={onRenameService}
                onNewProduct={onNewProduct}
                onOpenStore={onOpenStore}
                onOpenImages={onOpenImages}
                onOpenApiKey={onOpenApiKey}
                onOpenEndpointTest={onOpenEndpointTest}
                onOpenTraffic={onOpenTraffic}
                onOpenEdit={onOpenEdit}
                onViewServiceHistory={onViewServiceHistory}
                onOpenSchema={onOpenSchema}
                onOpenServiceChat={onOpenServiceChat}
                onDeleteService={onDeleteService}
              />
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Mobile full-screen white Schema Viewer modal (Copy, ZIP download, X to return) */}
      <AnimatePresence initial={false}>
        {panelOpen && selectedSchemaService && activeSchemaInput && (
          <MobileJsonEditorModal
            jsonText={schemaJsonText}
            ariaLabel={t.org.schemaTitle}
            copyAria={t.org.copySchemaAria}
            copyTitle={t.common.copy}
            downloadZipAria={t.org.downloadSchemaZipAria}
            downloadZipTitle={t.org.downloadSchemaZipTitle}
            closeAria={t.org.backToOrgSchemaAria}
            onDownloadZip={() => downloadServiceSchemaZip(activeSchemaInput)}
            onClose={onCloseSchema}
          />
        )}
      </AnimatePresence>

      {/* 3b. Mobile full-screen white Conecta tu servidor + swipeable Rápido y ejecutable */}
      <AnimatePresence initial={false}>
        {connectServerModalOpen && !isFreePlan && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={
              connectServerPage === 1 && !isServerConnected
                ? t.connectServer.quickServerTitle
                : t.connectServer.title
            }
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <div className="flex items-center gap-2 min-w-0">
                {connectServerPage === 1 && !isServerConnected && (
                  <button
                    type="button"
                    onClick={() => setConnectServerPage(0)}
                    aria-label={t.connectServer.backToConnectServerAria}
                    className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {connectServerPage === 1 && !isServerConnected
                    ? t.connectServer.quickServerTitle
                    : t.connectServer.title}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {connectServerPage === 1 && !isServerConnected && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleCopyQuickServerFile()}
                      aria-label={t.connectServer.copyQuickServerFileAria}
                      title={quickServerCopied ? t.common.copied : t.common.copy}
                      className="w-8 h-8 rounded-full bg-transparent flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer"
                    >
                      {quickServerCopied ? (
                        <Check
                          className="w-4 h-4 text-emerald-600 stroke-[2.5]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadQuickServerZip(
                          serverConnState.secretKey,
                          quickServerTemplateOptions,
                        )
                      }
                      aria-label={t.connectServer.downloadQuickServerZipAria}
                      title={t.connectServer.downloadQuickServerZipTitle}
                      className="w-8 h-8 rounded-full bg-transparent flex items-center justify-center text-slate-500 hover:text-slate-950 hover:bg-slate-100/80 transition-colors cursor-pointer"
                    >
                      <FileArchive className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onCloseConnectServerModal}
                  aria-label={t.menu.closeConnectServerAria}
                  className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4.5 h-4.5" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div
              onTouchStart={handleConnectTouchStart}
              onTouchMove={handleConnectTouchMove}
              onTouchEnd={handleConnectTouchEnd}
              className="flex-1 min-h-0 overflow-hidden flex flex-col"
            >
              <motion.div
                initial={false}
                animate={{
                  x: connectServerPage === 1 && !isServerConnected ? '-50%' : '0%',
                }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                }
                className="w-[200%] flex-1 min-h-0 flex"
              >
                <div className="w-1/2 h-full min-h-0 flex flex-col shrink-0">
                  <ConnectServerView
                    userId={user.id}
                    services={services}
                    variant="mobile"
                    onOpenQuickServer={
                      isServerConnected
                        ? undefined
                        : () => setConnectServerPage(1)
                    }
                    onOpenServerTest={
                      isServerConnected
                        ? () => setMobileTestOpen(true)
                        : undefined
                    }
                    onOpenSecretHelp={() => setMobileSecretHelpOpen(true)}
                    onOpenServerUpdates={() => setMobileUpdatesOpen(true)}
                    onOpenSecretKey={() => setMobileSecretKeyOpen(true)}
                  />
                </div>

                <div className="w-1/2 h-full min-h-0 flex flex-col shrink-0 bg-white">
                  {!isServerConnected && (
                    <QuickServerCodeViewer
                      secretKey={serverConnState.secretKey}
                      variant="mobile"
                      hideHeader
                      activeFileId={quickServerFileId}
                      onSelectFileId={(fileId) => {
                        setQuickServerFileId(fileId);
                        setQuickServerCopied(false);
                      }}
                    />
                  )}
                </div>
              </motion.div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3b-bis. Mobile full-screen Server Test dialog */}
      <AnimatePresence initial={false}>
        {connectServerModalOpen && !isFreePlan && isServerConnected && mobileTestOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.connectServer.testServerTitle}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[55] lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                {t.connectServer.testServerTitle}
              </span>

              <button
                type="button"
                onClick={() => setMobileTestOpen(false)}
                aria-label={t.connectServer.testCloseAria}
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </header>

            <ServerTestView
              serverUrl={serverConnState.serverUrl}
              variant="mobile"
              onClose={() => setMobileTestOpen(false)}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3b-ter. Mobile full-screen Secret Key Help Manual dialog */}
      <AnimatePresence initial={false}>
        {connectServerModalOpen && !isFreePlan && mobileSecretHelpOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.connectServer.secretHelpTitle}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[55] lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                {t.connectServer.secretHelpTitle}
              </span>

              <button
                type="button"
                onClick={() => setMobileSecretHelpOpen(false)}
                aria-label={t.connectServer.secretHelpCloseAria}
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </header>

            <ServerSecretHelpView variant="mobile" />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3b-ter-bis. Mobile full-screen API Key Ayuda dialog */}
      <AnimatePresence initial={false}>
        {panelOpen &&
          panelSubView === 'api-key' &&
          selectedApiKeyService &&
          mobileApiHelpOpen && (
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label={t.org.apiHelpTitle}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-0 z-[55] lg:hidden bg-white flex flex-col"
            >
              <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {t.org.apiHelpTitle}
                </span>

                <button
                  type="button"
                  onClick={() => setMobileApiHelpOpen(false)}
                  aria-label={t.org.apiHelpCloseAria}
                  className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4.5 h-4.5" aria-hidden="true" />
                </button>
              </header>

              <ServiceApiHelpView
                service={selectedApiKeyService}
                variant="mobile"
                onToggleServiceActive={onToggleServiceActive}
              />
            </motion.section>
          )}
      </AnimatePresence>

      {/* 3b-ter-ter. Mobile full-screen Quick Security Schema dialog */}
      <AnimatePresence initial={false}>
        {panelOpen &&
          !isFreePlan &&
          panelSubView === 'traffic-security' &&
          selectedTrafficSecurityService &&
          mobileQuickSecuritySchemaOpen && (
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label={t.org.trafficLimitQuickSecuritySchemaTitle}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-0 z-[55] lg:hidden bg-white flex flex-col"
            >
              <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {t.org.trafficLimitQuickSecuritySchemaTitle}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyMobileQuickSecuritySchema()}
                    aria-label={t.org.trafficLimitQuickSecuritySchemaCopyAria}
                    title={mobileQuickSecuritySchemaCopied ? t.common.copied : t.common.copy}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                  >
                    {mobileQuickSecuritySchemaCopied ? (
                      <Check
                        className="w-4 h-4 text-emerald-600 stroke-[2.5]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobileQuickSecuritySchemaOpen(false)}
                    aria-label={t.org.trafficLimitQuickSecuritySchemaCloseAria}
                    className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4.5 h-4.5" aria-hidden="true" />
                  </button>
                </div>
              </header>

              <QuickSecuritySchemaView
                service={selectedTrafficSecurityService}
                variant="mobile"
              />
            </motion.section>
          )}
      </AnimatePresence>

      {/* 3b-quater. Mobile full-screen Tus actualizaciones dialog */}
      <AnimatePresence initial={false}>
        {connectServerModalOpen && !isFreePlan && mobileUpdatesOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.connectServer.updatesTitle}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[55] lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                {t.connectServer.updatesTitle}
              </span>

              <button
                type="button"
                onClick={() => setMobileUpdatesOpen(false)}
                aria-label={t.connectServer.updatesCloseAria}
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </header>

            <ServerUpdatesView userId={user.id} variant="mobile" />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3b-quinquies. Mobile full-screen Tu clave secreta dialog */}
      <AnimatePresence initial={false}>
        {connectServerModalOpen && !isFreePlan && mobileSecretKeyOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.connectServer.secretKeyViewTitle}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[55] lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                {t.connectServer.secretKeyViewTitle}
              </span>

              <button
                type="button"
                onClick={() => setMobileSecretKeyOpen(false)}
                aria-label={t.connectServer.secretKeyCloseAria}
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </header>

            <ServerSecretKeyView userId={user.id} variant="mobile" />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3b-sexies. Mobile full-screen standalone Clave secreta (sync secret) dialog */}
      <AnimatePresence initial={false}>
        {syncSecretModalOpen && !isFreePlan && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={
              mobileSyncSecretHelpOpen
                ? t.syncSecret.helpTitle
                : t.syncSecret.title
            }
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <div className="flex items-center gap-2 min-w-0">
                {mobileSyncSecretHelpOpen && (
                  <button
                    type="button"
                    onClick={() => setMobileSyncSecretHelpOpen(false)}
                    aria-label={t.syncSecret.helpBackAria}
                    className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4.5 h-4.5" aria-hidden="true" />
                  </button>
                )}
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {mobileSyncSecretHelpOpen
                    ? t.syncSecret.helpTitle
                    : t.syncSecret.title}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (mobileSyncSecretHelpOpen) {
                    setMobileSyncSecretHelpOpen(false);
                  } else {
                    onCloseSyncSecretModal();
                  }
                }}
                aria-label={
                  mobileSyncSecretHelpOpen
                    ? t.syncSecret.helpCloseAria
                    : t.syncSecret.closeAria
                }
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </header>

            {mobileSyncSecretHelpOpen ? (
              <SyncSecretHelpView variant="mobile" />
            ) : (
              <SyncSecretKeyView
                userId={user.id}
                variant="mobile"
                onOpenHelp={() => setMobileSyncSecretHelpOpen(true)}
              />
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3c. Mobile full-screen white Ajustes avanzados view */}
      <AnimatePresence initial={false}>
        {advancedSettingsModalOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.menu.advancedSettings}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onBackToAccountFromAdvancedSettings}
                  aria-label={t.menu.backToGoogleAccountAria}
                  className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {t.menu.advancedSettings}
                </span>
              </div>

              <button
                type="button"
                onClick={onCloseAdvancedSettingsModal}
                aria-label={t.menu.closeAdvancedSettingsAria}
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </header>

            <AdvancedSettingsView
              variant="mobile"
              hasR2Images={hasR2Images}
              hasActiveApis={hasActiveApis}
              hasPausedApis={hasPausedApis}
              planTier={planTier}
              onPurgeAllR2={onPurgeAllR2}
              onClearBrowserData={onClearBrowserData}
              onDeleteAccount={onDeleteAccount}
              onPauseAllApis={onPauseAllApis}
              onUnfreezeAllApis={onUnfreezeAllApis}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3c-bis. Mobile full-screen white studio Notificaciones view */}
      <AnimatePresence initial={false}>
        {notificationsModalOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.notifications.title}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="fixed inset-0 z-50 lg:hidden bg-white overflow-hidden flex flex-col"
          >
            {!selectedMobileNotificationId && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden bg-white"
              >
                <motion.div
                  initial={false}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="relative w-full h-[43dvh] min-h-[245px] max-h-[380px] overflow-hidden"
                >
                  <img
                    src={notificationsBellBackdropImg}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain object-center brightness-[1.04] contrast-[1.02]"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse 80% 72% at 50% 44%, rgba(255,255,255,0) 46%, rgba(255,255,255,0.74) 78%, #ffffff 100%), linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.88) 88%, #ffffff 100%)',
                    }}
                  />
                </motion.div>
              </div>
            )}

            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col">
              {/* Minimal floating top bar (or crisp reader header when viewing a single notification) */}
              <header
                className={
                  selectedMobileNotificationId
                    ? 'sticky top-0 z-30 flex items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 border-b border-slate-200/75 bg-white/95 backdrop-blur-sm shrink-0'
                    : 'sticky top-0 z-30 flex items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 bg-gradient-to-b from-white/80 via-white/40 to-transparent shrink-0'
                }
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedMobileNotificationId ? (
                    <button
                      type="button"
                      onClick={() => setSelectedMobileNotificationId(null)}
                      aria-label={t.notifications.backToListAria}
                      className="w-11 h-11 -ml-2.5 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    >
                      <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                    </button>
                  ) : (
                    <SearchLinkLogo size="sm" showWordmark={false} />
                  )}
                  <h1 className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                    {t.notifications.title}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={onCloseNotificationsModal}
                  aria-label={t.notifications.closeAria}
                  className="w-11 h-11 -mr-2.5 rounded-full flex items-center justify-center bg-white/75 backdrop-blur-sm text-slate-600 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </header>

              <NotificationsView
                userId={user.id}
                variant="mobile"
                selectedId={selectedMobileNotificationId}
                onSelectNotification={setSelectedMobileNotificationId}
                onOpenActionRoute={(path) => {
                  if (path === PLANS_PATH) {
                    onOpenPlans();
                    return;
                  }
                  const docId = resolveLegalDocRouteFromPathname(path);
                  if (docId) {
                    onOpenDocumentation(docId);
                  }
                }}
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3c-ter. Mobile full-screen white Cuota de imágenes view */}
      <AnimatePresence initial={false}>
        {quotaModalOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.quota.title}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm shrink-0 z-20">
              <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                {t.quota.title}
              </span>

              <button
                type="button"
                onClick={onCloseQuotaModal}
                aria-label={t.quota.closeAria}
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </header>

            <AccountQuotaView
              userId={user.id}
              planTier={planTier}
              variant="mobile"
              onOpenPlans={() => {
                onOpenPlans();
              }}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3c-quater. Mobile full-screen white Instrucciones view (back arrow + IP flag, no X) */}
      <AnimatePresence initial={false}>
        {instructionsModalOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.instructions.title}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white shrink-0 z-20">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={onCloseInstructionsModal}
                  aria-label={t.instructions.backAria}
                  className="w-8 h-8 -ml-1.5 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <ArrowLeft className="w-4.5 h-4.5" aria-hidden="true" />
                </button>
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {t.instructions.title}
                </span>
                <InstructionsInfoButton />
              </div>

              {detectedInstructionCountry?.flag && (
                <span
                  aria-label={t.instructions.detectedCountryAria(
                    detectedInstructionCountry.countryName,
                  )}
                  title={detectedInstructionCountry.countryName}
                  className="text-lg leading-none select-none shrink-0 pr-0.5"
                >
                  {detectedInstructionCountry.flag}
                </span>
              )}
            </header>

            <InstructionsView
              userId={user.id}
              variant="mobile"
              onCountryDetected={setDetectedInstructionCountry}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3c-quinquies. Mobile full-screen white Cloud API view (available from Free trial and up) */}
      <AnimatePresence initial={false}>
        {mobileCloudApiOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={
              mobileCloudApiSubView === 'storage'
                ? t.cloudApi.storageTitle
                : mobileCloudApiSubView === 'images'
                  ? t.cloudApi.imagesTitle
                  : mobileCloudApiSubView === 'instructions'
                    ? t.cloudApi.botInstructionsTitle
                    : t.cloudApi.title
            }
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col"
          >
            <header className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-white shrink-0 z-20">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileCloudApiMenuOpen(false);
                    if (mobileCloudApiSubView !== 'key') {
                      onOpenCloudApiSubView('key');
                      return;
                    }
                    onCloseCloudApiModal();
                  }}
                  aria-label={
                    mobileCloudApiSubView !== 'key'
                      ? t.cloudApi.backToCloudApiAria
                      : t.cloudApi.backToMenuAria
                  }
                  className="w-8 h-8 -ml-1.5 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <ArrowLeft className="w-4.5 h-4.5" aria-hidden="true" />
                </button>

                {mobileCloudApiSubView === 'storage' ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <SearchLinkLogo size="sm" showWordmark={false} />
                    <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                      {t.cloudApi.storageTitle}
                    </span>
                  </div>
                ) : mobileCloudApiSubView === 'images' ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <SearchLinkLogo size="sm" showWordmark={false} />
                    <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                      {t.cloudApi.imagesTitle}
                    </span>
                  </div>
                ) : mobileCloudApiSubView === 'instructions' ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <SearchLinkLogo size="sm" showWordmark={false} />
                    <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                      {t.cloudApi.botInstructionsTitle}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <SearchLinkLogo size="sm" showWordmark={false} />
                    <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                      {t.cloudApi.title}
                    </span>
                    <CloudApiInfoButton />
                  </div>
                )}
              </div>

              {mobileCloudApiSubView === 'key' && (
                <div data-mobile-cloud-api-menu className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileCloudApiMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={mobileCloudApiMenuOpen}
                    aria-label={t.cloudApi.menuAria}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                      mobileCloudApiMenuOpen
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/90'
                    }`}
                  >
                    <MoreVertical className="w-4.5 h-4.5" aria-hidden="true" />
                  </button>

                  <AnimatePresence>
                    {mobileCloudApiMenuOpen && (
                      <motion.div
                        role="menu"
                        aria-label={t.cloudApi.menuAria}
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
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-slate-200/95 bg-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.24)] p-1 z-30"
                      >
                        {mobileCloudApiNoCodeSubmenuOpen ? (
                          <ul className="divide-y divide-slate-100">
                            <li>
                              <button
                                type="button"
                                onClick={() => setMobileCloudApiNoCodeSubmenuOpen(false)}
                                aria-label={t.cloudApi.noCodeBackToMenuAria}
                                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-slate-500 active:bg-slate-50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.cloudApi.menuNoCode}</span>
                              </button>
                            </li>
                            {(
                              [
                                { scope: 'compress', label: t.cloudApi.noCodeScopeCompress },
                                { scope: 'cloud', label: t.cloudApi.noCodeScopeCloud },
                                { scope: 'audio', label: t.cloudApi.noCodeScopeAudio },
                                { scope: 'text', label: t.cloudApi.noCodeScopeText },
                                { scope: 'vision', label: t.cloudApi.noCodeScopeVision },
                                { scope: 'all', label: t.cloudApi.noCodeScopeAll },
                              ] as const
                            ).map((item) => (
                              <li key={item.scope}>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMobileCloudApiMenuOpen(false);
                                    setMobileCloudApiNoCodeSubmenuOpen(false);
                                    if (onSelectCloudApiNoCodeScope) {
                                      onSelectCloudApiNoCodeScope(item.scope);
                                    } else {
                                      onOpenCloudApiSubView('no-code');
                                    }
                                  }}
                                  className={`w-full px-3 py-2.5 rounded-xl text-left text-xs active:bg-slate-50 cursor-pointer whitespace-nowrap ${
                                    item.scope === 'all'
                                      ? 'font-semibold text-slate-900'
                                      : 'font-medium text-slate-800'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <ul className="divide-y divide-slate-100">
                            <li>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setMobileCloudApiMenuOpen(false);
                                  onOpenCloudApiSubView('storage');
                                }}
                                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                              >
                                {t.cloudApi.menuStorage}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setMobileCloudApiMenuOpen(false);
                                  onOpenCloudApiSubView('images');
                                }}
                                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                              >
                                {t.cloudApi.menuViewImages}
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setMobileCloudApiNoCodeSubmenuOpen(true);
                                }}
                                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer flex items-center justify-between gap-2 whitespace-nowrap"
                              >
                                <span>{t.cloudApi.menuNoCode}</span>
                                <ChevronRight
                                  className="w-3.5 h-3.5 text-slate-400 shrink-0"
                                  aria-hidden="true"
                                />
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setMobileCloudApiMenuOpen(false);
                                  onOpenCloudApiSubView('instructions');
                                }}
                                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-800 active:bg-slate-50 cursor-pointer whitespace-nowrap"
                              >
                                {t.cloudApi.menuBotInstructions}
                              </button>
                            </li>
                            {nextCloudApiUpgradePlanId && onOpenPlanDetail && (
                              <li>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMobileCloudApiMenuOpen(false);
                                    onOpenPlanDetail(nextCloudApiUpgradePlanId);
                                  }}
                                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-blue-600 active:bg-blue-50/80 cursor-pointer whitespace-nowrap"
                                >
                                  {t.cloudApi.menuUpgrade}
                                </button>
                              </li>
                            )}
                          </ul>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </header>

            {mobileCloudApiSubView === 'storage' ? (
              <CloudApiStorageView
                userId={user.id}
                planTier={planTier}
                variant="mobile"
                isPanelAdmin={isPanelAdmin}
              />
            ) : mobileCloudApiSubView === 'images' ? (
              <CloudApiImagesView userId={user.id} variant="mobile" />
            ) : mobileCloudApiSubView === 'instructions' ? (
              <CloudApiBotInstructionsView variant="mobile" />
            ) : (
              <CloudApiKeyView
                userId={user.id}
                variant="mobile"
                isPanelAdmin={isPanelAdmin}
              />
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Mobile full-screen white Cloud API No-code OpenAPI 3.1 modal */}
      <AnimatePresence initial={false}>
        {mobileCloudApiOpen && mobileCloudApiSubView === 'no-code' && (
          <MobileJsonEditorModal
            jsonText={cloudApiSchemaJsonText}
            ariaLabel={activeCloudApiNoCodeLabel}
            copyAria={t.cloudApi.copyNoCodeAria}
            copyTitle={t.common.copy}
            downloadZipAria={t.cloudApi.downloadNoCodeZipAria}
            downloadZipTitle={t.cloudApi.downloadNoCodeZipTitle}
            closeAria={t.cloudApi.backToCloudApiAria}
            onDownloadZip={() =>
              downloadCloudApiSchemaZip({
                locale,
                scope: activeCloudApiNoCodeScope,
                includeAudio: true,
                includeText: true,
                includeVision: true,
              })
            }
            onClose={() => onOpenCloudApiSubView('key')}
          />
        )}
      </AnimatePresence>

      {/* 4. Mobile full-screen white studio Idioma interface */}
      <AnimatePresence initial={false}>
        {languageModalOpen && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={t.menu.language}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="fixed inset-0 z-50 lg:hidden bg-white overflow-hidden flex flex-col"
          >
            {/* Studio flags backdrop melting seamlessly into pure white */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden bg-white"
            >
              <motion.div
                initial={false}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative w-full h-[43dvh] min-h-[245px] max-h-[380px] overflow-hidden"
              >
                <img
                  src={languageFlagsBackdropImg}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="w-full h-full object-cover object-[center_60%]"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.84) 88%, #ffffff 100%)',
                  }}
                />
              </motion.div>
            </div>

            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col justify-between">
              {/* Minimal floating top bar */}
              <header className="sticky top-0 z-30 flex items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 bg-gradient-to-b from-white/75 via-white/35 to-transparent shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <SearchLinkLogo size="sm" showWordmark={false} />
                <h1 className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                  {t.menu.language}
                </h1>
              </div>

              <button
                type="button"
                onClick={onCloseLanguageModal}
                aria-label={t.menu.closeMenuAria}
                className="w-11 h-11 -mr-2.5 rounded-full flex items-center justify-center bg-white/75 backdrop-blur-sm text-slate-600 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>

            {/* Airy unboxed language list & bottom note floating on studio floor */}
            <main className="relative z-10 flex-1 w-full max-w-[460px] mx-auto px-6 pt-[34dvh] sm:pt-[36dvh] pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col justify-between">
              <div>
                <p className="text-[14px] text-slate-500 leading-relaxed mb-4">
                  {t.menu.languageSectionPrompt}
                </p>

                <LanguageSelectorList
                  locale={locale}
                  ariaLabel={t.menu.languageOptionsAria}
                  onSelect={setManualLocale}
                  variant="mobile"
                />
              </div>

              <p className="pt-8 text-xs text-slate-400 leading-relaxed text-center">
                {source === 'manual'
                  ? t.menu.languageManualSavedNote
                  : t.menu.languageAutoDetectedNote(countryCode)}
              </p>
            </main>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
