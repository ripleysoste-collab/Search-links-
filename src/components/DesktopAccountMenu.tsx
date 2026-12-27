import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { User } from '@supabase/supabase-js';
import { ArrowLeft, Calendar, Check, ChevronDown, ChevronRight, Copy, Crown, FileArchive, Loader2, Mail, MoreHorizontal, MoreVertical, User as UserIcon, X } from 'lucide-react';
import { PlanCrownBadge } from './PlanCrownBadge';
import type { PlanCardId } from './PlanCard';

import {
  DesktopOrganizationView,
  type OrganizationProfile,
  type OrganizationServiceItem,
} from './DesktopOrganizationView';
import type { LegalDocId } from './LegalDocumentPage';
import { DesktopStoreView } from './DesktopStoreView';
import { ConnectServerView } from './ConnectServerView';
import { QuickServerCodeViewer } from './QuickServerCodeViewer';
import { ServerTestView } from './ServerTestView';
import { ServerSecretHelpView } from './ServerSecretHelpView';
import {
  ServerUpdatesView,
  formatAgencyUpdateDate,
  formatAgencyUpdateTitle,
} from './ServerUpdatesView';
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
  cloudApiRouteKindFromSubView,
  cloudApiSubViewFromRouteKind,
  isCloudApiRouteKind,
  PLANS_PATH,
  resolveLegalDocRouteFromPathname,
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
import { LIGHT_TOKEN_CLASSES, tokenizeJsonLine } from './MobileJsonEditorModal';
import {
  AGENCY_SYNC_UPDATED_EVENT,
  hydrateAgencyConnectionFromCloud,
  loadAgencyConnectionState,
  type AgencyConnectionState,
  type AgencyServerUpdateRecord,
} from '../lib/agencySyncClient';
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

export type DesktopMenuView =
  | 'menu'
  | 'notifications'
  | 'google-account'
  | 'advanced-settings'
  | 'organization'
  | 'quota'
  | 'instructions'
  | 'connect-server'
  | 'sync-secret'
  | 'store'
  | 'schema'
  | 'api-key'
  | 'endpoint-test'
  | 'traffic'
  | 'traffic-limit'
  | 'traffic-security'
  | 'traffic-filter'
  | 'traffic-suspend'
  | 'service-images'
  | 'service-edit'
  | 'language'
  | 'cloud-api'
  | 'cloud-api-storage'
  | 'cloud-api-images'
  | 'cloud-api-no-code'
  | 'cloud-api-instructions';

interface DesktopAccountMenuProps {
  open: boolean;
  view: DesktopMenuView;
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
  onViewChange: (nextView: DesktopMenuView, service?: OrganizationServiceItem) => void;
  cloudApiNoCodeScope?: CloudApiSchemaScope;
  onSelectCloudApiNoCodeScope?: (scope: CloudApiSchemaScope) => void;
  onSelectTrafficFilter: (
    service: OrganizationServiceItem,
    period: TrafficFilterPeriod,
  ) => void;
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
  onOpenDocumentation: (docId: LegalDocId) => void;
  onOpenPlans: () => void;
  onOpenPlanDetail?: (planId: PlanCardId) => void;
  onClose: () => void;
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

export function DesktopAccountMenu({
  open,
  view,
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
  onViewChange,
  cloudApiNoCodeScope = 'all',
  onSelectCloudApiNoCodeScope,
  onSelectTrafficFilter,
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
  onOpenDocumentation,
  onOpenPlans,
  onOpenPlanDetail,
  onClose,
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
}: DesktopAccountMenuProps) {
  const shouldReduceMotion = useReducedMotion();
  const { locale, source, countryCode, setManualLocale, t } = useI18n();
  const [detectedInstructionCountry, setDetectedInstructionCountry] = useState<{
    countryCode: string;
    flag: string;
    countryName: string;
  } | null>(null);
  const [docsExpanded, setDocsExpanded] = useState(false);
  const [schemaCopied, setSchemaCopied] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [serverConnState, setServerConnState] = useState<AgencyConnectionState>(() =>
    loadAgencyConnectionState(user.id),
  );
  const [isTestingServer, setIsTestingServer] = useState(false);
  const [isHelpingSecret, setIsHelpingSecret] = useState(false);
  const [isHelpingApiKey, setIsHelpingApiKey] = useState(false);
  const [isHelpingQuickSecurity, setIsHelpingQuickSecurity] = useState(false);
  const [quickSecuritySchemaCopied, setQuickSecuritySchemaCopied] = useState(false);
  const [trafficActionsMenuOpen, setTrafficActionsMenuOpen] = useState(false);
  const [trafficFilterSubmenuOpen, setTrafficFilterSubmenuOpen] = useState(false);
  const [downloadingTrafficPdf, setDownloadingTrafficPdf] = useState(false);
  const [isViewingServerUpdates, setIsViewingServerUpdates] = useState(false);
  const [isViewingSecretKey, setIsViewingSecretKey] = useState(false);
  const [selectedDesktopUpdate, setSelectedDesktopUpdate] =
    useState<AgencyServerUpdateRecord | null>(null);
  const [desktopUpdateCopied, setDesktopUpdateCopied] = useState(false);
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(
    null,
  );
  const [isHelpingSyncSecret, setIsHelpingSyncSecret] = useState(false);
  const desktopCloudApiOpen = isCloudApiRouteKind(view);
  const desktopCloudApiSubView = desktopCloudApiOpen
    ? cloudApiSubViewFromRouteKind(view)
    : 'key';
  const [desktopCloudApiMenuOpen, setDesktopCloudApiMenuOpen] = useState(false);
  const [desktopCloudApiNoCodeSubmenuOpen, setDesktopCloudApiNoCodeSubmenuOpen] =
    useState(false);
  const [cloudSchemaCopied, setCloudSchemaCopied] = useState(false);
  const [connectServerPremiumNotice, setConnectServerPremiumNotice] = useState<string | null>(
    null,
  );
  const [syncSecretPremiumNotice, setSyncSecretPremiumNotice] = useState<string | null>(
    null,
  );
  const [trafficDownloadPremiumNotice, setTrafficDownloadPremiumNotice] = useState<string | null>(
    null,
  );
  const { unreadCount: unreadNotificationsCount } = useNotifications(user.id);
  const isFreePlan = planTier === 'free';
  const isPaidPlan = planTier !== 'free';
  const nextCloudApiUpgradePlanId = getNextCloudApiUpgradePlanId(planTier);

  const info = getUserDisplayInfo(
    user,
    t.common.userFallback,
    locale,
    t.menu.dateUnavailable,
  );

  useEffect(() => {
    setImgFailed(false);
  }, [info.photoUrl]);

  useEffect(() => {
    if (!open || !desktopCloudApiOpen) {
      setDesktopCloudApiMenuOpen(false);
      setDesktopCloudApiNoCodeSubmenuOpen(false);
    }
  }, [open, desktopCloudApiOpen]);

  useEffect(() => {
    if (!desktopCloudApiMenuOpen) {
      setDesktopCloudApiNoCodeSubmenuOpen(false);
      return;
    }
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-desktop-cloud-api-menu]')) {
        setDesktopCloudApiMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setDesktopCloudApiMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape, true);
    };
  }, [desktopCloudApiMenuOpen]);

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
    if (!open || view !== 'connect-server' || isFreePlan) return;
    setServerConnState(loadAgencyConnectionState(user.id));
    let active = true;
    void hydrateAgencyConnectionFromCloud(user.id).then((cloudState) => {
      if (active && cloudState) {
        setServerConnState(cloudState);
      }
    });
    return () => {
      active = false;
    };
  }, [open, view, user.id, isFreePlan]);

  useEffect(() => {
    if (!open || view !== 'menu' || !isFreePlan) {
      setConnectServerPremiumNotice(null);
    }
  }, [open, view, isFreePlan]);

  useEffect(() => {
    if (!open || (view !== 'traffic' && view !== 'traffic-filter') || !isFreePlan) {
      setTrafficDownloadPremiumNotice(null);
    }
  }, [open, view, isFreePlan, selectedTrafficServiceId]);

  useEffect(() => {
    if (!open || view !== 'connect-server' || !serverConnState.autoSyncEnabled) {
      setIsTestingServer(false);
    }
    if (!open || view !== 'connect-server') {
      setIsHelpingSecret(false);
      setIsViewingServerUpdates(false);
      setIsViewingSecretKey(false);
      setSelectedDesktopUpdate(null);
      setDesktopUpdateCopied(false);
    }
    if (!open || view !== 'sync-secret') {
      setIsHelpingSyncSecret(false);
    }
    if (!open || view !== 'api-key') {
      setIsHelpingApiKey(false);
    }
    if (!open || view !== 'traffic-security') {
      setIsHelpingQuickSecurity(false);
      setQuickSecuritySchemaCopied(false);
    }
    if (!open || (view !== 'traffic' && view !== 'traffic-filter')) {
      setTrafficActionsMenuOpen(false);
      setTrafficFilterSubmenuOpen(false);
    }
    if (!open || view !== 'notifications') {
      setSelectedNotificationId(null);
    }
  }, [open, view, serverConnState.autoSyncEnabled]);

  useEffect(() => {
    if (!trafficActionsMenuOpen) {
      setTrafficFilterSubmenuOpen(false);
      return;
    }
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-desktop-traffic-menu]')) {
        setTrafficActionsMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTrafficActionsMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [trafficActionsMenuOpen]);

  useEffect(() => {
    if (!open) {
      setDocsExpanded(false);
      setSchemaCopied(false);
      setConfirmSignOut(false);
      setSigningOut(false);
      setSignOutError(null);
      setIsTestingServer(false);
      setIsHelpingSecret(false);
      setIsViewingServerUpdates(false);
      setIsViewingSecretKey(false);
      setSelectedDesktopUpdate(null);
      setDesktopUpdateCopied(false);
    }
  }, [open]);

  const selectedStoreService =
    services.find((srv) => srv.id === selectedStoreServiceId) ?? services[0] ?? null;

  const selectedSchemaService =
    services.find((srv) => srv.id === selectedSchemaServiceId) ?? services[0] ?? null;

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

  const tokenizedSchemaLines = useMemo(
    () =>
      schemaJsonText
        ? schemaJsonText.split('\n').map((line) => tokenizeJsonLine(line))
        : [],
    [schemaJsonText],
  );

  const handleCopySchema = async () => {
    if (!schemaJsonText) return;
    try {
      await navigator.clipboard.writeText(schemaJsonText);
      setSchemaCopied(true);
      window.setTimeout(() => setSchemaCopied(false), 1600);
    } catch {
      setSchemaCopied(false);
    }
  };

  const activeCloudApiNoCodeScope: CloudApiSchemaScope = isPanelAdmin
    ? cloudApiNoCodeScope
    : 'all';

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
        includeText: isPanelAdmin,
        includeVision: isPanelAdmin,
      }),
    [locale, activeCloudApiNoCodeScope, isPanelAdmin],
  );

  const tokenizedCloudApiSchemaLines = useMemo(
    () => cloudApiSchemaJsonText.split('\n').map((line) => tokenizeJsonLine(line)),
    [cloudApiSchemaJsonText],
  );

  const handleCopyCloudApiSchema = async () => {
    if (!cloudApiSchemaJsonText) return;
    try {
      await navigator.clipboard.writeText(cloudApiSchemaJsonText);
      setCloudSchemaCopied(true);
      window.setTimeout(() => setCloudSchemaCopied(false), 1600);
    } catch {
      setCloudSchemaCopied(false);
    }
  };

  const handleCopyDesktopUpdate = async () => {
    if (!selectedDesktopUpdate?.payloadJson) return;
    try {
      await navigator.clipboard.writeText(selectedDesktopUpdate.payloadJson);
      setDesktopUpdateCopied(true);
      window.setTimeout(() => setDesktopUpdateCopied(false), 1600);
    } catch {
      setDesktopUpdateCopied(false);
    }
  };

  const quickSecuritySchemaJsonText = useMemo(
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

  const handleCopyQuickSecuritySchema = async () => {
    if (!quickSecuritySchemaJsonText) return;
    try {
      await navigator.clipboard.writeText(quickSecuritySchemaJsonText);
      setQuickSecuritySchemaCopied(true);
      window.setTimeout(() => setQuickSecuritySchemaCopied(false), 1600);
    } catch {
      setQuickSecuritySchemaCopied(false);
    }
  };

  const handleDownloadTrafficPdf = async () => {
    if (isFreePlan) {
      setTrafficDownloadPremiumNotice(t.org.trafficDownloadPremiumNotice);
      setTrafficActionsMenuOpen(false);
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
      setTrafficActionsMenuOpen(false);
    }
  };

  const isExpandedPanelView =
    view === 'notifications' ||
    view === 'google-account' ||
    view === 'advanced-settings' ||
    view === 'organization' ||
    view === 'quota' ||
    view === 'instructions' ||
    view === 'connect-server' ||
    view === 'sync-secret' ||
    view === 'store' ||
    view === 'schema' ||
    view === 'api-key' ||
    view === 'endpoint-test' ||
    view === 'traffic' ||
    view === 'traffic-limit' ||
    view === 'traffic-security' ||
    view === 'traffic-filter' ||
    view === 'traffic-suspend' ||
    view === 'service-images' ||
    view === 'service-edit' ||
    view === 'language';
  const isServerConnected = serverConnState.autoSyncEnabled;
  const isDesktopServerTestActive =
    view === 'connect-server' && isServerConnected && isTestingServer;
  const isDesktopServerUpdatesActive =
    view === 'connect-server' &&
    isViewingServerUpdates &&
    !isDesktopServerTestActive;
  const isDesktopSecretKeyActive =
    view === 'connect-server' &&
    isViewingSecretKey &&
    !isDesktopServerTestActive &&
    !isDesktopServerUpdatesActive;
  const isDesktopSecretHelpActive =
    view === 'connect-server' &&
    isHelpingSecret &&
    !isDesktopServerTestActive &&
    !isDesktopServerUpdatesActive &&
    !isDesktopSecretKeyActive;
  const isDesktopApiHelpActive = view === 'api-key' && isHelpingApiKey;
  const isDesktopSyncSecretHelpActive =
    !isFreePlan && view === 'sync-secret' && isHelpingSyncSecret;
  const isDesktopQuickSecuritySchemaActive =
    !isFreePlan && view === 'traffic-security' && isHelpingQuickSecurity;
  const isConnectSplitView =
    view === 'connect-server' &&
    !isServerConnected &&
    !isDesktopServerUpdatesActive &&
    !isDesktopSecretKeyActive;
  const isDesktopCloudApiActive = desktopCloudApiOpen;
  const isDesktopCloudApiImagesActive =
    isDesktopCloudApiActive && desktopCloudApiSubView === 'images';
  const isFullWorkspaceView =
    isConnectSplitView ||
    view === 'traffic-suspend' ||
    view === 'service-images' ||
    view === 'service-edit' ||
    isDesktopCloudApiImagesActive;
  const isDesktopPanelExpanded = isExpandedPanelView || isDesktopCloudApiActive;
  const topTitle =
    view === 'notifications'
      ? t.notifications.title
      : view === 'google-account'
      ? t.menu.googleAccount
      : view === 'advanced-settings'
        ? t.menu.advancedSettings
        : view === 'organization'
          ? t.menu.organization
          : view === 'quota'
            ? t.quota.title
          : view === 'instructions'
            ? t.instructions.title
          : view === 'connect-server'
            ? t.connectServer.title
            : view === 'sync-secret'
              ? t.syncSecret.title
              : view === 'store'
              ? t.menu.myStore
              : view === 'schema'
                ? t.org.schemaTitle
                : view === 'api-key'
                  ? t.org.menuViewApi
                  : view === 'endpoint-test'
                    ? t.org.menuTestEndpoint
                    : view === 'traffic'
                      ? t.org.menuTraffic
                      : view === 'traffic-limit'
                        ? t.org.trafficLimitTitle
                        : view === 'traffic-security'
                          ? t.org.trafficSecurityTitle
                          : view === 'traffic-filter'
                            ? t.org.trafficFilterTitle
                            : view === 'traffic-suspend'
                              ? t.org.trafficSuspendTitle
                            : view === 'service-images'
                              ? t.org.imagesTitle
                              : view === 'service-edit'
                                ? t.org.editTitle
                                : view === 'language'
                                  ? t.menu.language
                                  : t.menu.account;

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
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          aria-label={
            view === 'notifications'
              ? t.notifications.title
              : view === 'google-account'
              ? t.menu.googleAccountDetailsAria
              : view === 'advanced-settings'
                ? t.menu.advancedSettings
                : view === 'organization'
                  ? t.menu.organization
                  : view === 'quota'
                    ? t.quota.title
                  : view === 'instructions'
                    ? t.instructions.title
                  : view === 'connect-server'
                    ? t.connectServer.title
                    : view === 'sync-secret'
                      ? t.syncSecret.title
                      : view === 'store'
                      ? t.menu.myStore
                      : view === 'api-key'
                        ? t.org.menuViewApi
                        : view === 'endpoint-test'
                          ? t.org.menuTestEndpoint
                          : view === 'traffic'
                            ? t.org.menuTraffic
                            : view === 'traffic-limit'
                              ? t.org.trafficLimitTitle
                              : view === 'traffic-security'
                                ? t.org.trafficSecurityTitle
                                : view === 'traffic-filter'
                                  ? t.org.trafficFilterTitle
                                : view === 'traffic-suspend'
                                  ? t.org.trafficSuspendTitle
                                  : view === 'service-images'
                                    ? t.org.imagesTitle
                                    : view === 'service-edit'
                                      ? t.org.editTitle
                                      : view === 'language'
                                        ? t.menu.languagesTitle
                                        : t.menu.accountMenuAria
          }
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : {
                  width: 0,
                  opacity: 0.9,
                  borderTopLeftRadius: 0,
                  borderBottomLeftRadius: 0,
                }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : {
                  width: isFullWorkspaceView
                    ? '100%'
                    : isDesktopPanelExpanded
                      ? '50%'
                      : '25%',
                  opacity: 1,
                  borderTopLeftRadius: isFullWorkspaceView
                    ? 0
                    : isDesktopPanelExpanded
                      ? 28
                      : 0,
                  borderBottomLeftRadius: isFullWorkspaceView
                    ? 0
                    : isDesktopPanelExpanded
                      ? 28
                      : 0,
                }
          }
          exit={
            shouldReduceMotion
              ? { opacity: 0 }
              : {
                  width: 0,
                  opacity: 0.9,
                  borderTopLeftRadius: 0,
                  borderBottomLeftRadius: 0,
                }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
          }
          className="hidden lg:flex shrink-0 h-dvh sticky top-0 overflow-hidden z-20 bg-white/95 backdrop-blur-xl border-l border-slate-200/85 shadow-[-18px_0_48px_-18px_rgba(15,23,42,0.24)] flex-col"
        >
          <div className="w-full min-w-[270px] h-full flex flex-col relative bg-white">
            {/* White-studio backdrop when viewing Google Account, Language, Organization, or Notifications list */}
            {view === 'organization' ? (
              <OrganizationAmbientBackdrop
                variant="desktop"
                services={services}
                backdropImageSrc={organizationStudioBackdropImg}
              />
            ) : (
              (view === 'google-account' ||
                view === 'language' ||
                (view === 'notifications' && !selectedNotificationId)) && (
                <div
                  aria-hidden="true"
                  className={
                    view === 'language'
                      ? 'pointer-events-none select-none absolute inset-x-0 top-0 pt-2 h-[45%] min-h-[245px] max-h-[400px] z-0 overflow-hidden bg-white'
                      : view === 'notifications'
                        ? 'pointer-events-none select-none absolute inset-x-0 top-0 pt-2 h-[44%] min-h-[240px] max-h-[385px] z-0 overflow-hidden bg-white'
                        : 'pointer-events-none select-none absolute inset-x-0 top-0 pt-4 h-[49%] min-h-[265px] max-h-[440px] z-0 overflow-hidden bg-white'
                  }
                >
                  <motion.div
                    key={view}
                    initial={false}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className="relative w-full h-full"
                  >
                    <img
                      src={
                        view === 'language'
                          ? languageFlagsBackdropImg
                          : view === 'notifications'
                            ? notificationsBellBackdropImg
                            : accountRobotBackdropImg
                      }
                      alt=""
                      aria-hidden="true"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={
                        view === 'language'
                          ? 'w-full h-full object-contain object-[center_64%] scale-[1.06]'
                          : view === 'notifications'
                            ? 'w-full h-full object-contain object-center brightness-[1.04] contrast-[1.02]'
                            : 'w-full h-full object-contain object-top'
                      }
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          view === 'notifications'
                            ? 'radial-gradient(ellipse 78% 72% at 50% 44%, rgba(255,255,255,0) 46%, rgba(255,255,255,0.72) 78%, #ffffff 100%), linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.88) 88%, #ffffff 100%)'
                            : 'linear-gradient(180deg, rgba(255,255,255,0) 64%, rgba(255,255,255,0.86) 88%, #ffffff 100%)',
                      }}
                    />
                  </motion.div>
                </div>
              )
            )}

            {/* Top bar */}
            {view === 'schema' && selectedSchemaService ? (
              <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200/75 bg-white shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-semibold tracking-tight text-slate-950 shrink-0">
                    {t.org.schemaTitle}
                  </span>
                  <span className="text-xs text-slate-400 truncate">
                    · {selectedSchemaService.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopySchema()}
                    aria-label={t.org.copySchemaAria}
                    title={t.common.copy}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                  >
                    {schemaCopied ? (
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
                    onClick={() => {
                      if (activeSchemaInput) {
                        downloadServiceSchemaZip(activeSchemaInput);
                      }
                    }}
                    aria-label={t.org.downloadSchemaZipAria}
                    title={t.org.downloadSchemaZipTitle}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                  >
                    <FileArchive className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onViewChange('organization')}
                    aria-label={t.org.backToOrgSchemaAria}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={
                  view === 'google-account' ||
                  view === 'language' ||
                  view === 'organization' ||
                  (view === 'notifications' && !selectedNotificationId)
                    ? 'relative z-20 flex items-center justify-between px-6 pt-5 pb-3 shrink-0 bg-gradient-to-b from-white/85 via-white/45 to-transparent'
                    : 'flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200/75 shrink-0'
                }
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isExpandedPanelView &&
                    !isDesktopServerTestActive &&
                    !isDesktopSecretHelpActive &&
                    !isDesktopApiHelpActive &&
                    !isDesktopSyncSecretHelpActive &&
                    !isDesktopQuickSecuritySchemaActive &&
                    !isDesktopSecretKeyActive &&
                    (!isDesktopServerUpdatesActive || Boolean(selectedDesktopUpdate)) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (view === 'notifications' && selectedNotificationId) {
                            setSelectedNotificationId(null);
                            return;
                          }
                          if (isDesktopServerUpdatesActive && selectedDesktopUpdate) {
                            setSelectedDesktopUpdate(null);
                            setDesktopUpdateCopied(false);
                            return;
                          }
                          setConfirmSignOut(false);
                          setSignOutError(null);
                          if (view === 'traffic-limit') {
                            onViewChange(
                              'traffic',
                              selectedTrafficLimitService ?? undefined,
                            );
                            return;
                          }
                          if (view === 'traffic-security') {
                            onViewChange(
                              'traffic',
                              selectedTrafficSecurityService ?? undefined,
                            );
                            return;
                          }
                          if (view === 'traffic-filter') {
                            onViewChange(
                              'traffic',
                              selectedTrafficFilterService ?? undefined,
                            );
                            return;
                          }
                          if (view === 'traffic-suspend') {
                            onViewChange(
                              'traffic',
                              selectedTrafficSuspendService ?? undefined,
                            );
                            return;
                          }
                          onViewChange(
                            view === 'store' ||
                              view === 'api-key' ||
                              view === 'endpoint-test' ||
                              view === 'traffic' ||
                              view === 'service-images' ||
                              view === 'service-edit'
                              ? 'organization'
                              : view === 'advanced-settings'
                                ? 'google-account'
                                : 'menu',
                          );
                        }}
                        aria-label={
                          view === 'notifications' && selectedNotificationId
                            ? t.notifications.backToListAria
                            : isDesktopServerUpdatesActive && selectedDesktopUpdate
                            ? t.connectServer.updatesBackToListAria
                            : view === 'traffic-limit' ||
                                view === 'traffic-security' ||
                                view === 'traffic-filter' ||
                                view === 'traffic-suspend'
                              ? t.org.backToTrafficAria
                              : view === 'store' ||
                                  view === 'api-key' ||
                                  view === 'endpoint-test' ||
                                  view === 'traffic' ||
                                  view === 'service-images' ||
                                  view === 'service-edit'
                                ? t.menu.backToOrgAria
                                : view === 'advanced-settings'
                                  ? t.menu.backToGoogleAccountAria
                                  : t.menu.backToMenuAria
                        }
                        className="w-7 h-7 -ml-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  {isDesktopServerUpdatesActive && selectedDesktopUpdate ? (
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-semibold tracking-tight text-slate-950 truncate">
                        {formatAgencyUpdateTitle(selectedDesktopUpdate, t)}
                      </span>
                      <span className="text-xs text-slate-400 truncate">
                        · {formatAgencyUpdateDate(selectedDesktopUpdate.syncedAt, locale)}
                      </span>
                    </div>
                  ) : view === 'language' ||
                    view === 'organization' ||
                    (view === 'notifications' && !selectedNotificationId) ? (
                    <div className="flex items-center gap-2 min-w-0">
                      <SearchLinkLogo size="sm" showWordmark={false} />
                      <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                        {topTitle}
                      </span>
                    </div>
                  ) : view === 'instructions' ? (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-semibold tracking-tight text-slate-950 truncate">
                        {t.instructions.title}
                      </span>
                      <InstructionsInfoButton />
                    </div>
                  ) : (
                    <span className="text-sm font-semibold tracking-tight text-slate-950 truncate">
                      {isDesktopServerTestActive
                        ? t.connectServer.testServerTitle
                        : isDesktopServerUpdatesActive
                          ? t.connectServer.updatesTitle
                          : isDesktopSecretKeyActive
                            ? t.connectServer.secretKeyViewTitle
                            : isDesktopSecretHelpActive
                              ? t.connectServer.secretHelpTitle
                              : isDesktopApiHelpActive
                                ? t.org.apiHelpTitle
                                : isDesktopSyncSecretHelpActive
                                  ? t.syncSecret.helpTitle
                                  : isDesktopQuickSecuritySchemaActive
                                    ? t.org.trafficLimitQuickSecuritySchemaTitle
                                    : topTitle}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {(view === 'traffic' || view === 'traffic-filter') && (
                    <div data-desktop-traffic-menu className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTrafficActionsMenuOpen((prev) => {
                            const next = !prev;
                            if (next) {
                              setTrafficFilterSubmenuOpen(view === 'traffic-filter');
                            }
                            return next;
                          });
                        }}
                        aria-haspopup="menu"
                        aria-expanded={trafficActionsMenuOpen}
                        aria-label={t.org.trafficActionsAria}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer ${
                          trafficActionsMenuOpen
                            ? 'bg-slate-100 text-slate-900'
                            : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100/90'
                        }`}
                      >
                        <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <AnimatePresence>
                        {trafficActionsMenuOpen && (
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
                            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute right-0 top-full mt-2 w-44 rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.24)] p-1 z-30"
                          >
                            {trafficFilterSubmenuOpen || view === 'traffic-filter' ? (
                              <ul className="divide-y divide-slate-100">
                                {view === 'traffic' && (
                                  <li>
                                    <button
                                      type="button"
                                      onClick={() => setTrafficFilterSubmenuOpen(false)}
                                      aria-label={t.org.trafficFilterBackToMenuAria}
                                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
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
                                    view === 'traffic-filter' &&
                                    trafficFilterPeriod === item.period;
                                  return (
                                    <li key={item.period}>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setTrafficActionsMenuOpen(false);
                                          setTrafficFilterSubmenuOpen(false);
                                          const target =
                                            view === 'traffic-filter'
                                              ? selectedTrafficFilterService
                                              : selectedTrafficService;
                                          if (target) {
                                            onSelectTrafficFilter(target, item.period);
                                          }
                                        }}
                                        className={`w-full px-3 py-2 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer flex items-center justify-between gap-2 whitespace-nowrap ${
                                          isCurrent
                                            ? 'bg-slate-100/90 text-slate-950 font-semibold'
                                            : 'text-slate-800 hover:bg-slate-50 hover:text-slate-950'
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
                                      setTrafficActionsMenuOpen(false);
                                      onViewChange(
                                        'traffic-limit',
                                        selectedTrafficService ?? undefined,
                                      );
                                    }}
                                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    {t.org.trafficMenuLimit}
                                  </button>
                                </li>
                                <li>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setTrafficActionsMenuOpen(false);
                                      onViewChange(
                                        'traffic-security',
                                        selectedTrafficService ?? undefined,
                                      );
                                    }}
                                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    {t.org.trafficMenuSecurity}
                                  </button>
                                </li>
                                <li>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => setTrafficFilterSubmenuOpen(true)}
                                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    {t.org.trafficMenuFilter}
                                  </button>
                                </li>
                                <li>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setTrafficActionsMenuOpen(false);
                                      onViewChange(
                                        'traffic-suspend',
                                        selectedTrafficService ?? undefined,
                                      );
                                    }}
                                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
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
                                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait flex items-center justify-between gap-2 whitespace-nowrap"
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

                  {isDesktopServerUpdatesActive && selectedDesktopUpdate && (
                    <button
                      type="button"
                      onClick={() => void handleCopyDesktopUpdate()}
                      aria-label={t.connectServer.updatesCopyPayloadAria}
                      title={desktopUpdateCopied ? t.common.copied : t.common.copy}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                    >
                      {desktopUpdateCopied ? (
                        <Check
                          className="w-4 h-4 text-emerald-600 stroke-[2.5]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  )}

                  {isDesktopQuickSecuritySchemaActive && (
                    <button
                      type="button"
                      onClick={() => void handleCopyQuickSecuritySchema()}
                      aria-label={t.org.trafficLimitQuickSecuritySchemaCopyAria}
                      title={quickSecuritySchemaCopied ? t.common.copied : t.common.copy}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                    >
                      {quickSecuritySchemaCopied ? (
                        <Check
                          className="w-4 h-4 text-emerald-600 stroke-[2.5]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  )}

                  {view === 'instructions' ? (
                    detectedInstructionCountry?.flag ? (
                      <span
                        aria-label={t.instructions.detectedCountryAria(
                          detectedInstructionCountry.countryName,
                        )}
                        title={detectedInstructionCountry.countryName}
                        className="text-lg leading-none select-none shrink-0 pr-0.5"
                      >
                        {detectedInstructionCountry.flag}
                      </span>
                    ) : null
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (isDesktopServerTestActive) {
                          setIsTestingServer(false);
                        } else if (isDesktopServerUpdatesActive) {
                          setSelectedDesktopUpdate(null);
                          setDesktopUpdateCopied(false);
                          setIsViewingServerUpdates(false);
                        } else if (isDesktopSecretKeyActive) {
                          setIsViewingSecretKey(false);
                        } else if (isDesktopSecretHelpActive) {
                          setIsHelpingSecret(false);
                        } else if (isDesktopApiHelpActive) {
                          setIsHelpingApiKey(false);
                        } else if (isDesktopSyncSecretHelpActive) {
                          setIsHelpingSyncSecret(false);
                        } else if (isDesktopQuickSecuritySchemaActive) {
                          setIsHelpingQuickSecurity(false);
                        } else {
                          onClose();
                        }
                      }}
                      aria-label={
                        isDesktopServerTestActive
                          ? t.connectServer.testCloseAria
                          : isDesktopServerUpdatesActive
                            ? t.connectServer.updatesCloseAria
                            : isDesktopSecretKeyActive
                              ? t.connectServer.secretKeyCloseAria
                              : isDesktopSecretHelpActive
                                ? t.connectServer.secretHelpCloseAria
                                : isDesktopApiHelpActive
                                  ? t.org.apiHelpCloseAria
                                  : isDesktopSyncSecretHelpActive
                                    ? t.syncSecret.helpCloseAria
                                    : isDesktopQuickSecuritySchemaActive
                                      ? t.org.trafficLimitQuickSecuritySchemaCloseAria
                                      : t.menu.closeMenuAria
                      }
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {(view === 'traffic' || view === 'traffic-filter') &&
              trafficDownloadPremiumNotice &&
              isFreePlan && (
                <div
                  role="status"
                  className="mx-6 mt-3 px-3.5 py-2 rounded-xl border border-amber-200/90 bg-amber-50/90 text-xs font-medium text-amber-800 flex items-center gap-2 shrink-0"
                >
                  <Crown
                    className="w-3.5 h-3.5 text-amber-500 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{trafficDownloadPremiumNotice}</span>
                </div>
              )}

            <AnimatePresence mode="wait" initial={false}>
              {view === 'menu' ? (
                <motion.nav
                  key="desktop-menu-list"
                  aria-label={t.menu.accountOptionsAria}
                  initial={shouldReduceMotion ? undefined : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="flex-1 overflow-y-auto px-6 py-4"
                >
                  <ul className="divide-y divide-slate-200/75">
                    <li>
                      <button
                        type="button"
                        onClick={() => onViewChange('notifications')}
                        className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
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
                        onClick={() => onViewChange('google-account')}
                        className="w-full py-3 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
                      >
                        {t.menu.googleAccount}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onViewChange('organization')}
                        className="w-full py-3 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
                      >
                        {t.menu.organization}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onViewChange('quota')}
                        className="w-full py-3 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
                      >
                        {t.menu.quota}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onViewChange('instructions')}
                        className="w-full py-3 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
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
                          onViewChange('connect-server');
                        }}
                        className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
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
                          onViewChange('sync-secret');
                        }}
                        className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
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
                        onClick={() => onViewChange('language')}
                        className="w-full py-3 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
                      >
                        {t.menu.language}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setDesktopCloudApiMenuOpen(false);
                          onViewChange('cloud-api');
                        }}
                        className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
                      >
                        <span>{t.cloudApi.title}</span>
                      </button>
                    </li>
                    {isPanelAdmin && onOpenAdminPanel && (
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAdminPanel();
                          }}
                          className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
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
                        className="w-full py-3 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
                      >
                        {t.menu.plans}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        aria-expanded={docsExpanded}
                        onClick={() => setDocsExpanded((prev) => !prev)}
                        className="w-full py-3 flex items-center justify-between gap-2 text-left text-[14px] font-medium text-slate-800 hover:text-slate-950 transition-colors duration-150 focus-visible:outline-none focus-visible:text-slate-950 cursor-pointer"
                      >
                        <span>{t.menu.documentation}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                            docsExpanded ? 'rotate-180 text-slate-700' : ''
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
                            <ul className="pl-3 pb-3 pt-0.5 space-y-1 border-l border-slate-200/90 ml-1">
                              <li>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onOpenDocumentation('contact');
                                  }}
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
                                >
                                  {t.menu.contactUs}
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onOpenDocumentation('company');
                                  }}
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                  className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                    className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                      className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                      className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                      className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                      className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
                                    >
                                      {t.menu.implementationDocumentation}
                                    </button>
                                  </li>
                                  <li>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onOpenDocumentation('subscriptions');
                                      }}
                                      className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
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
                                      className="w-full py-1.5 px-2 text-left text-[13px] font-medium text-slate-900 hover:text-black hover:bg-slate-100/75 rounded-lg transition-colors cursor-pointer"
                                    >
                                      {t.menu.customerPaymentsDocumentation}
                                    </button>
                                  </li>
                                </ul>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  </ul>
                </motion.nav>
              ) : view === 'organization' ? (
                <motion.div
                  key="desktop-organization-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex-1 min-h-0 flex flex-col"
                >
                  <DesktopOrganizationView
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
                    onOpenStore={(service) => {
                      onViewChange('store', service);
                    }}
                    onOpenImages={(service) => {
                      onViewChange('service-images', service);
                    }}
                    onOpenApiKey={(service) => {
                      onViewChange('api-key', service);
                    }}
                    onOpenEndpointTest={(service) => {
                      onViewChange('endpoint-test', service);
                    }}
                    onOpenTraffic={(service) => {
                      onViewChange('traffic', service);
                    }}
                    onOpenEdit={(service) => {
                      onViewChange('service-edit', service);
                    }}
                    onViewServiceHistory={onViewServiceHistory}
                    onOpenSchema={(service) => {
                      setSchemaCopied(false);
                      onViewChange('schema', service);
                    }}
                    onOpenServiceChat={onOpenServiceChat}
                    onDeleteService={onDeleteService}
                  />
                </motion.div>
              ) : view === 'connect-server' && !isFreePlan ? (
                isDesktopServerTestActive ? (
                  <motion.div
                    key="desktop-server-test-view"
                    initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="flex-1 min-h-0 bg-white flex flex-col"
                  >
                    <ServerTestView
                      serverUrl={serverConnState.serverUrl}
                      variant="desktop"
                      onClose={() => setIsTestingServer(false)}
                    />
                  </motion.div>
                ) : isDesktopServerUpdatesActive ? (
                  <motion.div
                    key="desktop-server-updates-view"
                    initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="flex-1 min-h-0 bg-white flex flex-col"
                  >
                    <ServerUpdatesView
                      userId={user.id}
                      variant="desktop"
                      selectedUpdate={selectedDesktopUpdate}
                      onSelectUpdate={(upd) => {
                        setDesktopUpdateCopied(false);
                        setSelectedDesktopUpdate(upd);
                      }}
                    />
                  </motion.div>
                ) : isDesktopSecretKeyActive ? (
                  <motion.div
                    key="desktop-server-secret-key-view"
                    initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="flex-1 min-h-0 bg-white flex flex-col"
                  >
                    <ServerSecretKeyView userId={user.id} variant="desktop" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="desktop-connect-server-view"
                    initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`flex-1 min-h-0 bg-white ${
                      isConnectSplitView
                        ? 'grid grid-cols-2 divide-x divide-slate-200/80'
                        : 'flex flex-col'
                    }`}
                  >
                    {isConnectSplitView && (
                      <div className="min-h-0 min-w-0 flex flex-col bg-white">
                        <QuickServerCodeViewer
                          secretKey={serverConnState.secretKey}
                          variant="desktop"
                        />
                      </div>
                    )}
                    <div className="min-h-0 min-w-0 flex flex-col bg-white">
                      {isDesktopSecretHelpActive ? (
                        <ServerSecretHelpView variant="desktop" />
                      ) : (
                        <ConnectServerView
                          userId={user.id}
                          services={services}
                          variant="desktop"
                          onOpenServerTest={
                            isServerConnected
                              ? () => {
                                  setIsHelpingSecret(false);
                                  setIsViewingServerUpdates(false);
                                  setIsViewingSecretKey(false);
                                  setIsTestingServer(true);
                                }
                              : undefined
                          }
                          onOpenSecretHelp={() => {
                            setIsViewingServerUpdates(false);
                            setIsViewingSecretKey(false);
                            setIsHelpingSecret(true);
                          }}
                          onOpenServerUpdates={() => {
                            setIsHelpingSecret(false);
                            setIsTestingServer(false);
                            setIsViewingSecretKey(false);
                            setSelectedDesktopUpdate(null);
                            setIsViewingServerUpdates(true);
                          }}
                          onOpenSecretKey={() => {
                            setIsHelpingSecret(false);
                            setIsTestingServer(false);
                            setIsViewingServerUpdates(false);
                            setIsViewingSecretKey(true);
                          }}
                        />
                      )}
                    </div>
                  </motion.div>
                )
              ) : view === 'sync-secret' && !isFreePlan ? (
                <motion.div
                  key={
                    isDesktopSyncSecretHelpActive
                      ? 'desktop-sync-secret-help-view'
                      : 'desktop-sync-secret-view'
                  }
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  {isDesktopSyncSecretHelpActive ? (
                    <SyncSecretHelpView variant="desktop" />
                  ) : (
                    <SyncSecretKeyView
                      userId={user.id}
                      variant="desktop"
                      onOpenHelp={() => setIsHelpingSyncSecret(true)}
                    />
                  )}
                </motion.div>
              ) : view === 'store' && selectedStoreService ? (
                <motion.div
                  key="desktop-store-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 flex flex-col"
                >
                  <DesktopStoreView
                    service={selectedStoreService}
                    organizationName={orgProfile.name}
                    organizationLogoUrl={orgProfile.logoUrl || info.photoUrl}
                  />
                </motion.div>
              ) : view === 'api-key' && selectedApiKeyService ? (
                <motion.div
                  key={
                    isDesktopApiHelpActive
                      ? 'desktop-api-help-view'
                      : 'desktop-api-key-view'
                  }
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  {isDesktopApiHelpActive ? (
                    <ServiceApiHelpView
                      service={selectedApiKeyService}
                      variant="desktop"
                      onToggleServiceActive={onToggleServiceActive}
                    />
                  ) : (
                    <ServiceApiKeyView
                      service={selectedApiKeyService}
                      variant="desktop"
                      onRotateServiceKey={onRotateServiceKey}
                      onOpenHelp={() => setIsHelpingApiKey(true)}
                    />
                  )}
                </motion.div>
              ) : view === 'endpoint-test' && selectedEndpointTestService ? (
                <motion.div
                  key="desktop-endpoint-test-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <ServiceEndpointTestView
                    service={selectedEndpointTestService}
                    variant="desktop"
                  />
                </motion.div>
              ) : view === 'traffic' && selectedTrafficService ? (
                <motion.div
                  key="desktop-traffic-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <ServiceTrafficView
                    service={selectedTrafficService}
                    totalAccountRequests={totalAccountRequests}
                    planTier={planTier}
                    variant="desktop"
                  />
                </motion.div>
              ) : view === 'traffic-limit' && selectedTrafficLimitService ? (
                <motion.div
                  key="desktop-traffic-limit-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <ServiceTrafficLimitView
                    service={selectedTrafficLimitService}
                    totalAccountRequests={totalAccountRequests}
                    planTier={planTier}
                    variant="desktop"
                    onOpenTrafficDocumentation={() => {
                      onOpenDocumentation('traffic');
                    }}
                  />
                </motion.div>
              ) : view === 'traffic-security' && selectedTrafficSecurityService ? (
                <motion.div
                  key={
                    isDesktopQuickSecuritySchemaActive
                      ? 'desktop-quick-security-schema-view'
                      : 'desktop-traffic-security-view'
                  }
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  {isDesktopQuickSecuritySchemaActive ? (
                    <QuickSecuritySchemaView
                      service={selectedTrafficSecurityService}
                      variant="desktop"
                    />
                  ) : (
                    <ServiceTrafficSecurityView
                      service={selectedTrafficSecurityService}
                      planTier={planTier}
                      variant="desktop"
                      onOpenQuickSecuritySchema={() => {
                        if (isFreePlan) return;
                        setIsHelpingQuickSecurity(true);
                      }}
                      onOpenTrafficDocumentation={() => {
                        onOpenDocumentation('traffic');
                      }}
                    />
                  )}
                </motion.div>
              ) : view === 'traffic-filter' && selectedTrafficFilterService ? (
                <motion.div
                  key={`desktop-traffic-filter-view-${trafficFilterPeriod}`}
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <ServiceTrafficFilterView
                    service={selectedTrafficFilterService}
                    period={trafficFilterPeriod}
                    variant="desktop"
                  />
                </motion.div>
              ) : view === 'traffic-suspend' && selectedTrafficSuspendService ? (
                <motion.div
                  key="desktop-traffic-suspend-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <ServiceTrafficSuspendView
                    service={selectedTrafficSuspendService}
                    variant="desktop"
                    onOpenTrafficDocumentation={() => {
                      onOpenDocumentation('traffic');
                    }}
                  />
                </motion.div>
              ) : view === 'service-images' && selectedImagesService ? (
                <motion.div
                  key="desktop-service-images-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <ServiceImagesView
                    service={selectedImagesService}
                    variant="desktop"
                    onProductImageDeleted={onProductImageDeleted}
                  />
                </motion.div>
              ) : view === 'service-edit' && selectedEditService ? (
                <motion.div
                  key="desktop-service-edit-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <ServiceEditView
                    service={selectedEditService}
                    variant="desktop"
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
                </motion.div>
              ) : view === 'schema' && selectedSchemaService ? (
                <motion.div
                  key="desktop-schema-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <div
                    aria-readonly="true"
                    className="flex-1 min-h-0 overflow-auto py-4 px-4 font-mono text-[12px] leading-[1.65] select-text"
                  >
                    <div className="min-w-max">
                      {tokenizedSchemaLines.map((tokens, idx) => (
                        <div
                          key={`desktop-schema-line-${idx}`}
                          className="flex items-start px-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className="w-8 pr-3 text-right text-[11px] text-slate-300 select-none shrink-0 tabular-nums"
                          >
                            {idx + 1}
                          </span>
                          <pre className="whitespace-pre font-mono">
                            {tokens.length === 0 ? (
                              <span>{' '}</span>
                            ) : (
                              tokens.map((tok, tIdx) => (
                                <span
                                  key={`desktop-schema-tok-${idx}-${tIdx}`}
                                  className={LIGHT_TOKEN_CLASSES[tok.type]}
                                >
                                  {tok.text}
                                </span>
                              ))
                            )}
                          </pre>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ) : view === 'language' ? (
                <motion.div
                  key="desktop-language-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex-1 overflow-y-auto px-8 xl:px-10 pb-7 flex flex-col justify-between"
                >
                  <div className="w-full max-w-[520px] mx-auto pt-[clamp(235px,36dvh,335px)]">
                    <p className="text-[14.5px] text-slate-500 leading-relaxed mb-5">
                      {t.menu.languageSectionPrompt}
                    </p>

                    <LanguageSelectorList
                      locale={locale}
                      ariaLabel={t.menu.languageOptionsAria}
                      onSelect={setManualLocale}
                      variant="desktop"
                    />
                  </div>

                  <div className="w-full max-w-[520px] mx-auto pt-8 space-y-1 text-center">
                    <p className="text-xs font-medium text-slate-600">
                      {source === 'manual'
                        ? t.menu.languageManualSavedNote
                        : t.menu.languageAutoDetectedNote(countryCode)}
                    </p>
                    <p className="text-xs text-slate-400">
                      {t.menu.languageLocalStorageHint}
                    </p>
                  </div>
                </motion.div>
              ) : view === 'quota' ? (
                <motion.div
                  key="desktop-quota-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <AccountQuotaView
                    userId={user.id}
                    planTier={planTier ?? 'free'}
                    variant="desktop"
                    onOpenPlans={() => {
                      onOpenPlans();
                    }}
                  />
                </motion.div>
              ) : view === 'instructions' ? (
                <motion.div
                  key="desktop-instructions-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <InstructionsView
                    userId={user.id}
                    variant="desktop"
                    onCountryDetected={setDetectedInstructionCountry}
                  />
                </motion.div>
              ) : view === 'notifications' ? (
                <motion.div
                  key="desktop-notifications-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex-1 min-h-0 flex flex-col"
                >
                  <NotificationsView
                    userId={user.id}
                    variant="desktop"
                    selectedId={selectedNotificationId}
                    onSelectNotification={setSelectedNotificationId}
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
                </motion.div>
              ) : view === 'advanced-settings' ? (
                <motion.div
                  key="desktop-advanced-settings-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 min-h-0 bg-white flex flex-col"
                >
                  <AdvancedSettingsView
                    variant="desktop"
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
                </motion.div>
              ) : view === 'google-account' ? (
                <motion.div
                  key="desktop-google-account-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: 14 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex-1 overflow-y-auto px-8 xl:px-10 pb-7 flex flex-col justify-between"
                >
                  <div className="w-full max-w-[520px] mx-auto pt-[clamp(190px,31dvh,280px)]">
                    {/* Profile header */}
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
                        <h2 className="text-[1.45rem] font-bold tracking-[-0.025em] leading-tight text-slate-950 truncate">
                          {info.fullName}
                        </h2>
                        {info.email && (
                          <p className="text-sm text-slate-500 truncate mt-0.5">
                            {info.email}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Airy unboxed account details */}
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
                          <dd className="text-sm font-medium text-slate-900 mt-0.5 break-words">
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
                            <dd className="text-sm font-medium text-slate-900 mt-0.5 break-all">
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
                          <dd className="text-sm font-medium text-slate-900 mt-0.5">
                            {t.menu.accountCreatedOn(info.createdAtFormatted)}
                          </dd>
                        </div>
                      </div>
                    </dl>
                  </div>

                  {/* Bottom action dock: confirmation dialog + blue rounded button + centered sign-out text */}
                  <div className="relative w-full max-w-[400px] mx-auto pt-8 flex flex-col items-center">
                    <AnimatePresence>
                      {confirmSignOut && (
                        <motion.div
                          role="alertdialog"
                          aria-label={t.menu.confirmSignOutAria}
                          initial={
                            shouldReduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 8, scale: 0.97 }
                          }
                          animate={
                            shouldReduceMotion
                              ? { opacity: 1 }
                              : { opacity: 1, y: 0, scale: 1 }
                          }
                          exit={
                            shouldReduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 6, scale: 0.97 }
                          }
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full mb-3.5 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.18)]"
                        >
                          <p className="text-sm font-semibold text-slate-900">
                            {t.menu.confirmSignOutTitle}
                          </p>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            {t.menu.confirmSignOutDescDesktop}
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
                        onViewChange('advanced-settings');
                      }}
                      className="w-full min-h-[46px] inline-flex items-center justify-center rounded-full px-6 py-3 text-[14.5px] font-semibold leading-none bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
                    >
                      {t.menu.advancedSettings}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignOutError(null);
                        setConfirmSignOut((prev) => !prev);
                      }}
                      className="mt-2.5 min-h-[38px] px-4 inline-flex items-center justify-center text-sm font-medium text-rose-600 hover:text-rose-700 transition-colors duration-150 focus-visible:outline-none focus-visible:underline cursor-pointer"
                    >
                      {t.menu.signOut}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="desktop-organization-fallback-view"
                  initial={shouldReduceMotion ? undefined : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex-1 min-h-0 flex flex-col"
                >
                  <DesktopOrganizationView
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
                    onOpenStore={(service) => {
                      onViewChange('store', service);
                    }}
                    onOpenImages={(service) => {
                      onViewChange('service-images', service);
                    }}
                    onOpenApiKey={(service) => {
                      onViewChange('api-key', service);
                    }}
                    onOpenEndpointTest={(service) => {
                      onViewChange('endpoint-test', service);
                    }}
                    onOpenTraffic={(service) => {
                      onViewChange('traffic', service);
                    }}
                    onOpenEdit={(service) => {
                      onViewChange('service-edit', service);
                    }}
                    onViewServiceHistory={onViewServiceHistory}
                    onOpenSchema={(service) => {
                      setSchemaCopied(false);
                      onViewChange('schema', service);
                    }}
                    onOpenServiceChat={onOpenServiceChat}
                    onDeleteService={onDeleteService}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {desktopCloudApiOpen && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={
                  desktopCloudApiSubView === 'storage'
                    ? t.cloudApi.storageTitle
                    : desktopCloudApiSubView === 'images'
                      ? t.cloudApi.imagesTitle
                      : desktopCloudApiSubView === 'instructions'
                        ? t.cloudApi.botInstructionsTitle
                        : desktopCloudApiSubView === 'no-code'
                          ? t.cloudApi.noCodeTitle
                          : t.cloudApi.title
                }
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 z-30 bg-white flex flex-col"
              >
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200/80 bg-white shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDesktopCloudApiMenuOpen(false);
                        if (desktopCloudApiSubView !== 'key') {
                          onViewChange('cloud-api');
                          return;
                        }
                        onViewChange('menu');
                      }}
                      aria-label={
                        desktopCloudApiSubView !== 'key'
                          ? t.cloudApi.backToCloudApiAria
                          : t.cloudApi.backToMenuAria
                      }
                      className="w-8 h-8 -ml-1.5 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-950 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    </button>

                    {desktopCloudApiSubView === 'storage' ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <SearchLinkLogo size="sm" showWordmark={false} />
                        <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                          {t.cloudApi.storageTitle}
                        </span>
                      </div>
                    ) : desktopCloudApiSubView === 'images' ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <SearchLinkLogo size="sm" showWordmark={false} />
                        <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                          {t.cloudApi.imagesTitle}
                        </span>
                      </div>
                    ) : desktopCloudApiSubView === 'instructions' ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <SearchLinkLogo size="sm" showWordmark={false} />
                        <span className="text-[15px] font-semibold tracking-tight text-slate-950 truncate">
                          {t.cloudApi.botInstructionsTitle}
                        </span>
                      </div>
                    ) : desktopCloudApiSubView === 'no-code' ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <SearchLinkLogo size="sm" showWordmark={false} />
                        <span className="text-[15px] font-semibold tracking-tight text-slate-950 shrink-0">
                          {activeCloudApiNoCodeLabel}
                        </span>
                        <span className="text-xs text-slate-400 truncate">
                          · {activeCloudApiNoCodeScope === 'all' ? t.cloudApi.title : t.cloudApi.noCodeTitle}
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

                  <div className="flex items-center gap-1.5 shrink-0">
                    {desktopCloudApiSubView === 'no-code' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleCopyCloudApiSchema()}
                          aria-label={t.cloudApi.copyNoCodeAria}
                          title={t.common.copy}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                        >
                          {cloudSchemaCopied ? (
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
                            downloadCloudApiSchemaZip({
                              locale,
                              scope: activeCloudApiNoCodeScope,
                              includeAudio: true,
                              includeText: isPanelAdmin,
                              includeVision: isPanelAdmin,
                            })
                          }
                          aria-label={t.cloudApi.downloadNoCodeZipAria}
                          title={t.cloudApi.downloadNoCodeZipTitle}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                        >
                          <FileArchive className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </>
                    )}

                    {desktopCloudApiSubView === 'key' && (
                      <div data-desktop-cloud-api-menu className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => setDesktopCloudApiMenuOpen((prev) => !prev)}
                          aria-haspopup="menu"
                          aria-expanded={desktopCloudApiMenuOpen}
                          aria-label={t.cloudApi.menuAria}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer ${
                            desktopCloudApiMenuOpen
                              ? 'bg-slate-100 text-slate-900'
                              : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100/90'
                          }`}
                        >
                          <MoreVertical className="w-4 h-4" aria-hidden="true" />
                        </button>

                        <AnimatePresence>
                          {desktopCloudApiMenuOpen && (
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
                              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                              className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_44px_-12px_rgba(15,23,42,0.24)] p-1 z-30"
                            >
                              {isPanelAdmin && desktopCloudApiNoCodeSubmenuOpen ? (
                                <ul className="divide-y divide-slate-100">
                                  <li>
                                    <button
                                      type="button"
                                      onClick={() => setDesktopCloudApiNoCodeSubmenuOpen(false)}
                                      aria-label={t.cloudApi.noCodeBackToMenuAria}
                                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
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
                                          setDesktopCloudApiMenuOpen(false);
                                          setDesktopCloudApiNoCodeSubmenuOpen(false);
                                          setCloudSchemaCopied(false);
                                          if (onSelectCloudApiNoCodeScope) {
                                            onSelectCloudApiNoCodeScope(item.scope);
                                          } else {
                                            onViewChange(cloudApiRouteKindFromSubView('no-code'));
                                          }
                                        }}
                                        className={`w-full px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer whitespace-nowrap ${
                                          item.scope === 'all'
                                            ? 'font-semibold text-slate-900 hover:bg-slate-50'
                                            : 'font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950'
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
                                        setDesktopCloudApiMenuOpen(false);
                                        onViewChange(cloudApiRouteKindFromSubView('storage'));
                                      }}
                                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      {t.cloudApi.menuStorage}
                                    </button>
                                  </li>
                                  <li>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setDesktopCloudApiMenuOpen(false);
                                        onViewChange(cloudApiRouteKindFromSubView('images'));
                                      }}
                                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      {t.cloudApi.menuViewImages}
                                    </button>
                                  </li>
                                  <li>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        if (isPanelAdmin) {
                                          setDesktopCloudApiNoCodeSubmenuOpen(true);
                                          return;
                                        }
                                        setDesktopCloudApiMenuOpen(false);
                                        setCloudSchemaCopied(false);
                                        onViewChange(cloudApiRouteKindFromSubView('no-code'));
                                      }}
                                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer flex items-center justify-between gap-2 whitespace-nowrap"
                                    >
                                      <span>{t.cloudApi.menuNoCode}</span>
                                      {isPanelAdmin && (
                                        <ChevronRight
                                          className="w-3.5 h-3.5 text-slate-400 shrink-0"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  </li>
                                  {isPanelAdmin && (
                                    <li>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setDesktopCloudApiMenuOpen(false);
                                          onViewChange(
                                            cloudApiRouteKindFromSubView('instructions'),
                                          );
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        {t.cloudApi.menuBotInstructions}
                                      </button>
                                    </li>
                                  )}
                                  {nextCloudApiUpgradePlanId && onOpenPlanDetail && (
                                    <li>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setDesktopCloudApiMenuOpen(false);
                                          onOpenPlanDetail(nextCloudApiUpgradePlanId);
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-blue-600 hover:bg-blue-50/80 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap"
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

                    <button
                      type="button"
                      onClick={() => {
                        setDesktopCloudApiMenuOpen(false);
                        onClose();
                      }}
                      aria-label={t.menu.closeMenuAria}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {desktopCloudApiSubView === 'storage' ? (
                  <CloudApiStorageView
                    userId={user.id}
                    planTier={planTier}
                    variant="desktop"
                    isPanelAdmin={isPanelAdmin}
                  />
                ) : desktopCloudApiSubView === 'images' ? (
                  <CloudApiImagesView userId={user.id} variant="desktop" />
                ) : desktopCloudApiSubView === 'instructions' ? (
                  <CloudApiBotInstructionsView variant="desktop" />
                ) : desktopCloudApiSubView === 'no-code' ? (
                  <div
                    aria-readonly="true"
                    className="flex-1 min-h-0 overflow-auto py-4 px-4 font-mono text-[12px] leading-[1.65] select-text bg-white"
                  >
                    <div className="min-w-max">
                      {tokenizedCloudApiSchemaLines.map((tokens, idx) => (
                        <div
                          key={`desktop-cloud-schema-line-${idx}`}
                          className="flex items-start px-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className="w-8 pr-3 text-right text-[11px] text-slate-300 select-none shrink-0 tabular-nums"
                          >
                            {idx + 1}
                          </span>
                          <pre className="whitespace-pre font-mono">
                            {tokens.length === 0 ? (
                              <span>{' '}</span>
                            ) : (
                              tokens.map((tok, tIdx) => (
                                <span
                                  key={`desktop-cloud-schema-tok-${idx}-${tIdx}`}
                                  className={LIGHT_TOKEN_CLASSES[tok.type]}
                                >
                                  {tok.text}
                                </span>
                              ))
                            )}
                          </pre>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <CloudApiKeyView
                    userId={user.id}
                    variant="desktop"
                    isPanelAdmin={isPanelAdmin}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
