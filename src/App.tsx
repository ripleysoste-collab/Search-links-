import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { User } from '@supabase/supabase-js';
import { Bookmark, ChevronDown, Link2, Loader2, PenLine, Upload, X } from 'lucide-react';
import { PlanCrownBadge } from './components/PlanCrownBadge';
import desktopDesertBg from './assets/images/bg_desert_desktop_1794853953945.webp';
import { lazyWithPreload, lazyWithRetry } from './lib/lazyWithRetry';
const AuthDrawerLoader = lazyWithPreload(() =>
  import('./components/AuthDrawer').then((m) => ({ default: m.AuthDrawer })),
);
const LazyAuthDrawer = AuthDrawerLoader.Component;
const LazyAutomationExamplesSection = lazyWithRetry(() =>
  import('./components/AutomationExamplesSection').then((m) => ({
    default: m.AutomationExamplesSection,
  })),
);
import type { DesktopMenuView } from './components/DesktopAccountMenu';
const DesktopAccountMenuLoader = lazyWithPreload(() =>
  import('./components/DesktopAccountMenu').then((m) => ({
    default: m.DesktopAccountMenu,
  })),
);
const LazyDesktopAccountMenu = DesktopAccountMenuLoader.Component;
const DesktopImageBankPanelLoader = lazyWithPreload(() =>
  import('./components/DesktopImageBankPanel').then((m) => ({
    default: m.DesktopImageBankPanel,
  })),
);
const LazyDesktopImageBankPanel = DesktopImageBankPanelLoader.Component;
import { ImageBankResultsGrid, ImageBankSavedGrid } from './components/ImageBankGrid';
import { ImageBankTurnstileBox } from './components/ImageBankTurnstileBox';
import type {
  OrganizationProfile,
  OrganizationServiceItem,
  OrganizationServiceSnapshot,
} from './components/DesktopOrganizationView';
import type { ServiceCredentialsDisplay } from './components/DualCatalogShowcase';
const LazyDualCatalogShowcase = lazyWithRetry(() =>
  import('./components/DualCatalogShowcase').then((m) => ({
    default: m.DualCatalogShowcase,
  })),
);
const MobileAccountMenuLoader = lazyWithPreload(() =>
  import('./components/MobileAccountMenu').then((m) => ({
    default: m.MobileAccountMenu,
  })),
);
const LazyMobileAccountMenu = MobileAccountMenuLoader.Component;
const AdminPanelGateViewLoader = lazyWithPreload(() =>
  import('./components/AdminPanelGateView').then((m) => ({
    default: m.AdminPanelGateView,
  })),
);
const LazyAdminPanelGateView = AdminPanelGateViewLoader.Component;
import type { ProductImageUpdatedEvent } from './components/ServiceEditView';
import type { ProductImageDeletedEvent } from './components/ServiceImagesView';
import type { LegalDocId } from './components/LegalDocumentPage';
const LegalDocumentPageLoader = lazyWithPreload(() =>
  import('./components/LegalDocumentPage').then((m) => ({
    default: m.LegalDocumentPage,
  })),
);
const LazyLegalDocumentPage = LegalDocumentPageLoader.Component;
const ContactSupportPageLoader = lazyWithPreload(() =>
  import('./components/ContactSupportPage').then((m) => ({
    default: m.ContactSupportPage,
  })),
);
const LazyContactSupportPage = ContactSupportPageLoader.Component;
const MobilePlatformSketchTourLoader = lazyWithPreload(() =>
  import('./components/MobilePlatformSketchTour').then((m) => ({
    default: m.MobilePlatformSketchTour,
  })),
);
const LazyMobilePlatformSketchTour = MobilePlatformSketchTourLoader.Component;
import { MobileHomeLegalFooter } from './components/MobileHomeLegalFooter';
const LazyPlansSection = lazyWithRetry(() =>
  import('./components/PlansSection').then((m) => ({
    default: m.PlansSection,
  })),
);
const PlanesPageLoader = lazyWithPreload(() =>
  import('./components/PlanesPage').then((m) => ({
    default: m.PlanesPage,
  })),
);
const LazyPlanesPage = PlanesPageLoader.Component;
const PlanDetailPageLoader = lazyWithPreload(() =>
  import('./components/PlanDetailPage').then((m) => ({
    default: m.PlanDetailPage,
  })),
);
const LazyPlanDetailPage = PlanDetailPageLoader.Component;
import type { PlanCardId } from './components/PlanCard';
import { PageCloudLoader, type PageCloudLoaderPlacement } from './components/PageCloudLoader';
import { HttpStatusView } from './components/HttpStatusView';
import { BrowserEndpointJsonView } from './components/BrowserEndpointJsonView';
const DashboardPresentationPageLoader = lazyWithPreload(() =>
  import('./components/DashboardPresentationPage').then((m) => ({
    default: m.DashboardPresentationPage,
  })),
);
const LazyDashboardPresentationPage = DashboardPresentationPageLoader.Component;
const WelcomeSurveyOverlayLoader = lazyWithPreload(() =>
  import('./components/WelcomeSurveyOverlay').then((m) => ({
    default: m.WelcomeSurveyOverlay,
  })),
);
const LazyWelcomeSurveyOverlay = WelcomeSurveyOverlayLoader.Component;
import {
  ADVANCED_SETTINGS_PATH,
  CONNECT_SERVER_PATH,
  DASHBOARD_PATH,
  GOOGLE_ACCOUNT_PATH,
  IMAGE_BANK_PATH,
  LANGUAGE_PATH,
  LOGIN_PATH,
  NOTIFICATIONS_PATH,
  PLANS_PATH,
  QUOTA_PATH,
  INSTRUCTIONS_PATH,
  SEARCH_IA_PATH,
  SYNC_SECRET_PATH,
  type AppRoute,
  type CloudApiSubView,
  type TrafficFilterPeriod,
  buildAppRoutePath,
  cloudApiRouteKindFromSubView,
  cloudApiSubViewFromRouteKind,
  getCanonicalPlanDetailPath,
  isAuthCallbackPathname,
  isCloudApiRouteKind,
  isImageBankPathname,
  isProtectedAppRoute,
  normalizePathname,
  parseAppRoute,
  resolveLegalDocRouteFromPathname,
  resolvePlanDetailRouteFromPathname,
  resolvePlansRouteFromPathname,
} from './lib/appRoutes';
import { syncClientRouteSeo } from './lib/clientSeoSync';
import type {
  CompressedImageMeta,
  ImageCompressionStatus,
  ImageMapStatus,
  ImageReceiveStatus,
  ImageUploadStatus,
} from './components/MobileCatalogCarousel';
const LazyMobileCatalogCarousel = lazyWithRetry(() =>
  import('./components/MobileCatalogCarousel').then((m) => ({
    default: m.MobileCatalogCarousel,
  })),
);
import {
  appendImageRetryParam,
  isCatalogImageUrlLoaded,
  markCatalogImageUrlLoaded,
} from './components/ResilientCatalogImage';
const SearchLinkChatDrawerLoader = lazyWithPreload(() =>
  import('./components/SearchLinkChatDrawer').then((m) => ({
    default: m.SearchLinkChatDrawer,
  })),
);
const LazySearchLinkChatDrawer = SearchLinkChatDrawerLoader.Component;
import { SearchLinkLogo } from './components/SearchLinkLogo';
import { CATALOG_SAMPLE_IMAGES, type CatalogImageItem } from './data/catalogSamples';
import { isBlockedPolicyDomain } from '../lib/blockedDomains';
import { resolveApiUrl } from './lib/apiConfig';
import {
  completeDirectGoogleOAuthFromUrlParams,
  hasPendingDirectGoogleCallbackInUrl,
} from './lib/directGoogleOAuthClient';
import {
  fetchImageBankAccessStatus,
  ImageBankClientError,
  loadSavedImageBankItems,
  saveImageBankItems,
  searchImageBank,
  type ImageBankImageItem,
} from './lib/imageBankClient';
import { useI18n } from './lib/i18n';
import type { CloudApiSchemaScope } from './lib/cloudApiSchema';
import { preloadTurnstileScript } from './lib/turnstileClient';
import {
  cleanupOrphanedR2Uploads,
  compressImageToFormat,
  presignBrowserR2Uploads,
  PresignUploadRequestError,
  renderImageBlobFromUrl,
  uploadBlobDirectOrProxy,
  type CompressedImageResult,
  type ImageCompressionFormat,
  type MappedImageMetadata,
  type OrphanedR2CleanupItem,
  type PresignedBrowserUploadTarget,
} from './lib/imageCompression';
import {
  clearPendingJobTracking,
  fetchActiveMappingJob,
  fetchMappingJobStatus,
  readPendingJobCredentials,
  readUnacknowledgedJobId,
  savePendingJobCredentials,
  startBackgroundMappingJob,
  type MappingQueueJobClient,
  type MappingQueueJobStatus,
} from './lib/mappingQueueClient';
import {
  cacheAccountQuotaSummary,
  clearCachedAccountQuotaSummary,
  fetchAccountQuotaSummary,
  fetchAccountQuotaSummaryWithRetry,
  fetchBrowserEndpointResolution,
  getClientPlanLimitsForTier,
  type AccountModerationInfo,
  type PlanTier,
  requestClearBrowserData,
  requestDeleteAccountPermanently,
  requestDeleteCoreService,
  requestPauseAllApis,
  requestPurgeAllR2Images,
  requestUnfreezeAllApis,
  wipeAccountLocalStorageEntries,
  wipeAllClientBrowsingStorage,
} from './lib/accountActionsClient';
import { AccountModerationScreen } from './components/AccountModerationScreen';
import { AdminRecoveryScreen } from './components/AdminRecoveryScreen';
import { ServiceSuspendedScreen } from './components/ServiceSuspendedScreen';
import {
  clearStoredPanelRecoveryToken,
  readStoredPanelRecoveryToken,
  storePanelRecoveryToken,
  verifyPanelRecoveryRouteRequest,
} from './lib/panelGateClient';
import {
  DEFAULT_CORPORATE_PAUSES,
  resolveEffectiveCorporatePauses,
  type CorporatePausesState,
} from '../lib/corporatePausesShared';
import {
  matchSuspendedRoute,
  type SuspendedServiceEntry,
} from '../lib/suspendedServicesShared';
import {
  clearAccountCreatedInBrowser,
  hasCreatedAccountInBrowser,
  isBootReadyForReveal,
  markAccountCreatedInBrowser,
  shouldShowInitialBootLoader,
  shouldShowLandingDashboard,
} from './lib/dashboardEntryState';
import {
  buildCoreServiceEndpointUrl,
  generateCoreApiKey,
  generateCoreServiceSlug,
  isRawCoreApiKey,
} from './lib/searchLinkCore';
import {
  createCoreServiceInSupabase,
  fetchMyWelcomeSurveyStatusSafe,
  fetchUserCoreServicesSafe,
  fetchUserOrganizationSafe,
  getSupabaseAccessToken,
  renameCoreServiceInSupabase,
  rotateCoreServiceApiKeyInSupabase,
  submitMyWelcomeSurveySafe,
  supabase,
  toggleCoreServiceActiveInSupabase,
  upsertUserOrganization,
} from './lib/supabaseClient';
import type { WelcomeSurveyCodes } from './lib/welcomeSurvey';
import {
  AGENCY_SYNC_UPDATED_EVENT,
  hydrateAgencyConnectionFromCloud,
  loadAgencyConnectionState,
  triggerAgencyAutoSyncIfMatched,
  triggerAgencyAutoSyncOnBulkToggle,
} from './lib/agencySyncClient';
import {
  addNotification,
  ensureWelcomeNotification,
  hasHandledJobNotification,
  markHandledJobNotification,
  pullAndIngestServerNotifications,
  syncPlatformReleaseNotifications,
  useNotifications,
} from './lib/notificationsStore';

const MAX_GUEST_EXTRACT_IMAGES = 10;
const MAX_ADMIN_EXTRACT_IMAGES = 150;
const ADMIN_EXTRACT_ONLY_EMAIL = '';
const COMPRESSION_START_DELAY_MS = 180;
const UPLOAD_START_DELAY_MS = 100;
const COMPRESS_CONCURRENCY = 6;
const R2_BROWSER_UPLOAD_CONCURRENCY = 4;
const JOB_POLL_INTERVAL_MS = 950;

function parseImmediatePaidTierString(
  raw: string,
): Exclude<PlanTier, 'free'> | null {
  const clean = raw.trim().toLowerCase();
  if (!clean || clean === 'free' || clean === 'none') return null;
  if (clean === 'pro_max' || clean === 'promax' || clean === 'pro+') {
    return 'pro_max';
  }
  if (clean === 'pro') return 'pro';
  if (clean === 'plus_max' || clean === 'plusmax' || clean === 'plus+') {
    return 'plus_max';
  }
  return 'plus';
}

function getImmediatePaidPlanTierHint(
  user: User | null,
): Exclude<PlanTier, 'free'> | null {
  if (!user) return null;
  const plan =
    typeof user.app_metadata?.plan === 'string' ? user.app_metadata.plan : '';
  const tier =
    typeof user.app_metadata?.tier === 'string' ? user.app_metadata.tier : '';
  return (
    parseImmediatePaidTierString(tier) ?? parseImmediatePaidTierString(plan)
  );
}

type BatchImageSource =
  | { kind: 'file'; file: File }
  | { kind: 'url'; url: string };

function isSavedCatalogCommand(value: string): boolean {
  return /^\/(?:cat[aá]logo|borrador)\/?$/i.test(value.trim());
}

function isPotentialRecoveryPathname(pathname: string): boolean {
  const trimmed = pathname.replace(/^\/+|\/+$/g, '');
  return trimmed.length >= 100 && trimmed.length <= 512;
}

async function preloadRouteModule(
  route: AppRoute,
  options?: {
    isDesktop?: boolean;
    showLandingDashboard?: boolean;
    showWelcomeSurvey?: boolean;
  },
): Promise<void> {
  const isDesktop = options?.isDesktop ?? true;
  if (route.kind === 'doc') {
    await (route.docId === 'contact'
      ? ContactSupportPageLoader.preload()
      : LegalDocumentPageLoader.preload());
    return;
  }
  if (route.kind === 'plans') {
    await PlanesPageLoader.preload();
    return;
  }
  if (route.kind === 'plan-detail') {
    await PlanDetailPageLoader.preload();
    return;
  }
  if (route.kind === 'dashboard') {
    await DashboardPresentationPageLoader.preload();
    return;
  }
  if (route.kind === 'image-bank') {
    if (isDesktop) {
      await DesktopImageBankPanelLoader.preload();
    }
    return;
  }
  if (route.kind === 'login') {
    await Promise.all([
      AuthDrawerLoader.preload(),
      options?.showLandingDashboard
        ? DashboardPresentationPageLoader.preload()
        : Promise.resolve(),
    ]);
    return;
  }
  if (route.kind === 'home') {
    const tasks: Promise<unknown>[] = [];
    if (options?.showWelcomeSurvey) {
      tasks.push(WelcomeSurveyOverlayLoader.preload());
    } else if (options?.showLandingDashboard) {
      tasks.push(DashboardPresentationPageLoader.preload());
    } else if (!isDesktop) {
      tasks.push(MobilePlatformSketchTourLoader.preload());
    }
    await Promise.all(tasks);
    return;
  }
  if (route.kind === 'search-ia') {
    await SearchLinkChatDrawerLoader.preload();
    return;
  }
  if (isProtectedAppRoute(route)) {
    await (isDesktop
      ? DesktopAccountMenuLoader.preload()
      : MobileAccountMenuLoader.preload());
  }
}

export default function App() {
  const initialRoute = useMemo<AppRoute>(() => {
    if (typeof window === 'undefined') return { kind: 'home' };
    return parseAppRoute(window.location.pathname);
  }, []);

  const [url, setUrl] = useState('');
  const [catalogImages, setCatalogImages] = useState<CatalogImageItem[]>(
    CATALOG_SAMPLE_IMAGES,
  );
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [corporatePauses, setCorporatePauses] = useState<CorporatePausesState>(
    DEFAULT_CORPORATE_PAUSES,
  );
  const [suspendedServices, setSuspendedServices] = useState<SuspendedServiceEntry[]>([]);
  const [isRuntimeStatusResolved, setIsRuntimeStatusResolved] = useState<boolean>(
    () => typeof window === 'undefined',
  );
  const initialRuntimeStatusPromiseRef = useRef<Promise<void> | null>(null);
  const [pauseClockMs, setPauseClockMs] = useState<number>(() => Date.now());
  const [activeBgImage, setActiveBgImage] = useState<CatalogImageItem | null>(null);
  const [hasAnimatedFirstBg, setHasAnimatedFirstBg] = useState(false);
  const [shouldAnimateBgEntry, setShouldAnimateBgEntry] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(initialRoute.kind === 'login');
  const [shouldMountAuthDrawer, setShouldMountAuthDrawer] = useState(
    initialRoute.kind === 'login',
  );
  const [externalAuthError, setExternalAuthError] = useState<string | null>(null);
  const [activeDocRoute, setActiveDocRoute] = useState<LegalDocId | null>(
    initialRoute.kind === 'doc' ? initialRoute.docId : null,
  );
  const [isPlansRoute, setIsPlansRoute] = useState(initialRoute.kind === 'plans');
  const [activePlanDetailId, setActivePlanDetailId] = useState<PlanCardId | null>(
    initialRoute.kind === 'plan-detail' ? initialRoute.planId : null,
  );
  const [planAutoRenew, setPlanAutoRenew] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.sessionStorage.getItem('botvex_plan_auto_renew') !== 'false';
    } catch {
      return true;
    }
  });
  const handleChangePlanAutoRenew = (nextValue: boolean) => {
    setPlanAutoRenew(nextValue);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(
          'botvex_plan_auto_renew',
          nextValue ? 'true' : 'false',
        );
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
  };
  const [isDashboardRoute, setIsDashboardRoute] = useState<boolean>(() =>
    shouldShowLandingDashboard({
      routeKind: initialRoute.kind,
      isAuthenticated: false,
      hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
      fromDashboard:
        initialRoute.kind === 'login' &&
        typeof window !== 'undefined' &&
        Boolean((window.history.state as { fromDashboard?: boolean } | null)?.fromDashboard),
    }),
  );
  const [httpStatusPage, setHttpStatusPage] = useState<{
    status: 403 | 404 | 503;
    suspendMessage?: string;
  } | null>(() => {
    if (initialRoute.kind !== 'not-found') return null;
    if (
      typeof window !== 'undefined' &&
      (isPotentialRecoveryPathname(window.location.pathname) ||
        Boolean(readStoredPanelRecoveryToken()))
    ) {
      return null;
    }
    return { status: 404 };
  });
  const [browserEndpointPayload, setBrowserEndpointPayload] = useState<unknown | null>(null);
  const [isDesktopMenuOpen, setIsDesktopMenuOpen] = useState(false);
  const [desktopMenuView, setDesktopMenuView] = useState<DesktopMenuView>('menu');
  const [isImageBankOpen, setIsImageBankOpen] = useState(
    initialRoute.kind === 'image-bank',
  );
  const [imageBankQuery, setImageBankQuery] = useState('');
  const [imageBankResults, setImageBankResults] = useState<ImageBankImageItem[]>([]);
  const [isImageBankSearching, setIsImageBankSearching] = useState(false);
  const [hasSearchedImageBank, setHasSearchedImageBank] = useState(false);
  const [imageBankError, setImageBankError] = useState<string | null>(null);
  const [imageBankGuestIpBlocked, setImageBankGuestIpBlocked] = useState(false);
  const [imageBankCooldownUntilMs, setImageBankCooldownUntilMs] = useState<number>(0);
  const [showImageBankCooldownNotice, setShowImageBankCooldownNotice] = useState(false);
  const [imageBankCooldownRemainingSec, setImageBankCooldownRemainingSec] = useState(0);
  const [savedImageBankItems, setSavedImageBankItems] = useState<ImageBankImageItem[]>(
    () => loadSavedImageBankItems(),
  );
  const [isImageBankSavedView, setIsImageBankSavedView] = useState(false);
  const [imageBankTurnstileConfig, setImageBankTurnstileConfig] = useState<{
    enabled: boolean;
    siteKey: string;
  }>({ enabled: false, siteKey: '' });
  const [imageBankUserVerified, setImageBankUserVerified] = useState(false);
  const [imageBankTurnstilePrompt, setImageBankTurnstilePrompt] = useState<{
    kind: 'search';
    query: string;
    error: string | null;
    resetKey: number;
    verifying: boolean;
  } | null>(null);
  const [isDesktopViewport, setIsDesktopViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileNotificationsOpen, setIsMobileNotificationsOpen] = useState(false);
  const [isMobileQuotaOpen, setIsMobileQuotaOpen] = useState(false);
  const [isMobileInstructionsOpen, setIsMobileInstructionsOpen] = useState(false);
  const [isMobileCloudApiOpen, setIsMobileCloudApiOpen] = useState(false);
  const [mobileCloudApiSubView, setMobileCloudApiSubView] =
    useState<CloudApiSubView>('key');
  const [cloudApiNoCodeScope, setCloudApiNoCodeScope] =
    useState<CloudApiSchemaScope>('all');
  const [isMobileAccountModalOpen, setIsMobileAccountModalOpen] = useState(false);
  const [isMobileLanguageModalOpen, setIsMobileLanguageModalOpen] = useState(false);
  const [isMobileConnectServerOpen, setIsMobileConnectServerOpen] = useState(false);
  const [isMobileSyncSecretOpen, setIsMobileSyncSecretOpen] = useState(false);
  const [isMobileAdvancedSettingsOpen, setIsMobileAdvancedSettingsOpen] = useState(false);
  const [isMobilePanelOpen, setIsMobilePanelOpen] = useState(false);
  const [mobilePanelSubView, setMobilePanelSubView] = useState<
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
    | 'service-edit'
  >('organization');
  const [selectedStoreServiceId, setSelectedStoreServiceId] = useState<string | null>(
    null,
  );
  const [selectedSchemaServiceId, setSelectedSchemaServiceId] = useState<string | null>(
    null,
  );
  const [selectedApiKeyServiceId, setSelectedApiKeyServiceId] = useState<string | null>(
    null,
  );
  const [selectedEndpointTestServiceId, setSelectedEndpointTestServiceId] = useState<
    string | null
  >(null);
  const [selectedTrafficServiceId, setSelectedTrafficServiceId] = useState<string | null>(
    null,
  );
  const [selectedTrafficLimitServiceId, setSelectedTrafficLimitServiceId] = useState<
    string | null
  >(null);
  const [selectedTrafficSecurityServiceId, setSelectedTrafficSecurityServiceId] =
    useState<string | null>(null);
  const [selectedTrafficFilterServiceId, setSelectedTrafficFilterServiceId] = useState<
    string | null
  >(null);
  const [trafficFilterPeriod, setTrafficFilterPeriod] =
    useState<TrafficFilterPeriod>(() =>
      initialRoute.kind === 'traffic-filter' ? initialRoute.period : 'minute',
    );
  const [selectedTrafficSuspendServiceId, setSelectedTrafficSuspendServiceId] = useState<
    string | null
  >(null);
  const [selectedImagesServiceId, setSelectedImagesServiceId] = useState<string | null>(
    null,
  );
  const [selectedEditServiceId, setSelectedEditServiceId] = useState<string | null>(
    null,
  );
  const [batchNotice, setBatchNotice] = useState<string | null>(null);
  const [isFileUploadFlow, setIsFileUploadFlow] = useState(false);
  const [isReadOnlyReplay, setIsReadOnlyReplay] = useState(false);
  const [showCompressionBox, setShowCompressionBox] = useState(false);
  const [compressionStatuses, setCompressionStatuses] = useState<
    Record<string, ImageCompressionStatus>
  >({});
  const [showUploadBox, setShowUploadBox] = useState(false);
  const [uploadStatuses, setUploadStatuses] = useState<
    Record<string, ImageUploadStatus>
  >({});
  const [showReceiveBox, setShowReceiveBox] = useState(false);
  const [receiveStatuses, setReceiveStatuses] = useState<
    Record<string, ImageReceiveStatus>
  >({});
  const [showMapBox, setShowMapBox] = useState(false);
  const [mapStatuses, setMapStatuses] = useState<
    Record<string, ImageMapStatus>
  >({});
  const [mappedResults, setMappedResults] = useState<
    Record<string, MappedImageMetadata>
  >({});
  const [compressionResults, setCompressionResults] = useState<
    Record<string, CompressedImageMeta>
  >({});
  const [activeJobStatus, setActiveJobStatus] =
    useState<MappingQueueJobStatus | null>(null);
  const [jobPlanBRolledBack, setJobPlanBRolledBack] = useState(false);
  const [jobPolicyBlocked, setJobPolicyBlocked] = useState(false);
  const [jobLifecycleNotice, setJobLifecycleNotice] = useState<string | null>(
    null,
  );
  const [pendingDomainBatch, setPendingDomainBatch] = useState<{
    items: CatalogImageItem[];
    sources: BatchImageSource[];
    originUrl: string | null;
    overflowNotice: string | null;
    promptKind: 'domain' | 'savedCatalog' | 'files';
    step: 'rights' | 'continue' | 'destination' | 'confirm_destination' | 'format';
    selectedTargetServiceId: string | null;
    selectedTargetServiceName: string | null;
  } | null>(null);
  const [domainImageLoadStates, setDomainImageLoadStates] = useState<
    Record<string, 'loading' | 'loaded' | 'error'>
  >({});
  const domainPreloadCleanupsRef = useRef<Map<string, () => void>>(new Map());
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [orgProfile, setOrgProfile] = useState<OrganizationProfile>({
    name: 'Sin nombre',
    logoUrl: null,
    logoR2Key: null,
    hasCompletedSetup: false,
  });
  const [orgServices, setOrgServices] = useState<OrganizationServiceItem[]>([]);
  const [carriedFreeImagesUsed, setCarriedFreeImagesUsed] = useState(0);
  const [accountPlanTier, setAccountPlanTier] = useState<PlanTier>('free');
  const [isPlanTierResolved, setIsPlanTierResolved] = useState(false);
  const [isPanelAdmin, setIsPanelAdmin] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [recoveryProbeStatus, setRecoveryProbeStatus] = useState<
    'idle' | 'checking' | 'active'
  >(() => {
    if (typeof window === 'undefined') return 'idle';
    if (readStoredPanelRecoveryToken()) return 'checking';
    if (
      initialRoute.kind === 'not-found' &&
      isPotentialRecoveryPathname(window.location.pathname)
    ) {
      return 'checking';
    }
    return 'idle';
  });
  const recoveryProbeStatusRef = useRef<'idle' | 'checking' | 'active'>(
    recoveryProbeStatus,
  );
  recoveryProbeStatusRef.current = recoveryProbeStatus;
  const recoveryAutoAuthPromptedRef = useRef(false);
  const [isSwitchingRecoveryAccount, setIsSwitchingRecoveryAccount] =
    useState(false);
  const [accountModeration, setAccountModeration] =
    useState<AccountModerationInfo | null>(null);
  const [freeEditsUsed, setFreeEditsUsed] = useState(0);
  const [freeEditsLimit, setFreeEditsLimit] = useState(2);
  const [dailyEditsUsed, setDailyEditsUsed] = useState(0);
  const [dailyEditsLimit, setDailyEditsLimit] = useState(2);
  const [activeChatServiceId, setActiveChatServiceId] = useState<string | null>(
    null,
  );
  const [activeServiceCredentials, setActiveServiceCredentials] =
    useState<ServiceCredentialsDisplay | null>(null);
  const [guestIpBlocked, setGuestIpBlocked] = useState(false);
  const isDevSurveyPreview = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isLocalHost) return false;
    return new URLSearchParams(window.location.search).get('test_survey') === '1';
  }, []);
  const devChannelsPreview = useMemo<'chat' | 'pipeline' | null>(() => {
    if (typeof window === 'undefined') return null;
    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isLocalHost) return null;
    const mode = new URLSearchParams(window.location.search).get('test_channels');
    return mode === 'chat' || mode === 'pipeline' ? mode : null;
  }, []);
  const devOrgAmbientPreview = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isLocalHost) return null;
    const mode = new URLSearchParams(window.location.search).get('test_org_ambient');
    if (mode !== '1' && mode !== 'empty') return null;
    const previewUser = {
      id: 'local-org-preview-user',
      email: 'preview@localhost.local',
      user_metadata: { full_name: 'FastBite Studio' },
    } as unknown as User;
    const previewServices: OrganizationServiceItem[] =
      mode === 'empty'
        ? []
        : [
            {
              id: 'preview-srv-fastbite',
              slug: 'fastbite-menu',
              name: 'FastBite Grill',
              apiKey: 'sl_core_preview_fastbite',
              endpointUrl: 'https://botvexapi.com/api/v1/fastbite-menu',
              isActive: true,
              itemCount: 8,
              createdAt: '2026-12-25T10:00:00.000Z',
              products: CATALOG_SAMPLE_IMAGES.slice(0, 8).map((img) => ({
                id: img.id,
                nombre: img.alt,
                categoria: 'Fast Food',
                subcategoria: 'Grill',
                descripcion: img.alt,
                url: img.url,
              })),
            },
            {
              id: 'preview-srv-drinks',
              slug: 'sweet-bar',
              name: 'Dulce & Café',
              apiKey: 'sl_core_preview_sweet',
              endpointUrl: 'https://botvexapi.com/api/v1/sweet-bar',
              isActive: true,
              itemCount: 4,
              createdAt: '2026-12-25T11:00:00.000Z',
              products: CATALOG_SAMPLE_IMAGES.slice(11, 15).map((img) => ({
                id: img.id,
                nombre: img.alt,
                categoria: 'Postres & Bebidas',
                subcategoria: 'Café',
                descripcion: img.alt,
                url: img.url,
              })),
            },
          ];
    return {
      user: previewUser,
      orgProfile: {
        name: 'FastBite Studio',
        logoUrl: null,
        hasCompletedSetup: true,
      },
      services: previewServices,
    };
  }, []);
  const devPipelinePreviewProps = useMemo(() => {
    if (devChannelsPreview !== 'pipeline') return null;
    const compStatuses: Record<string, 'done'> = {};
    const upStatuses: Record<string, 'done'> = {};
    const recStatuses: Record<string, 'received'> = {};
    const mStatuses: Record<string, 'mapped'> = {};
    const mResults: Record<
      string,
      {
        nombre: string;
        categoria: string;
        subcategoria: string;
        descripcion: string;
        url: string;
      }
    > = {};
    const cResults: Record<
      string,
      {
        url: string;
        cleanUrl: string;
        savedPercent: number;
        compressedBytes: number;
      }
    > = {};
    for (const item of CATALOG_SAMPLE_IMAGES) {
      compStatuses[item.id] = 'done';
      upStatuses[item.id] = 'done';
      recStatuses[item.id] = 'received';
      mStatuses[item.id] = 'mapped';
      mResults[item.id] = {
        nombre: item.alt,
        categoria: 'Fast Food',
        subcategoria: 'Fast Food',
        descripcion: item.alt,
        url: item.cleanUrl,
      };
      cResults[item.id] = {
        url: item.cleanUrl,
        cleanUrl: item.cleanUrl,
        savedPercent: 42,
        compressedBytes: 94000,
      };
    }
    return {
      compStatuses,
      upStatuses,
      recStatuses,
      mStatuses,
      mResults,
      cResults,
      credentials: {
        serviceName: 'FastBite Demo',
        apiKey: 'sl_core_demo_preview_key',
        endpointUrl: 'https://botvexapi.com/api/v1/fastbite-demo',
        slug: 'fastbite-demo',
      },
    };
  }, [devChannelsPreview]);
  const [showWelcomeSurvey, setShowWelcomeSurvey] = useState<boolean>(false);
  const [isCheckingWelcomeSurvey, setIsCheckingWelcomeSurvey] =
    useState<boolean>(false);
  const [isRouteBootLoading, setIsRouteBootLoading] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const hasOAuthHashOrCode =
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=');
    return shouldShowInitialBootLoader({
      routeKind: initialRoute.kind,
      hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
      hasOAuthCallbackInUrl: hasOAuthHashOrCode,
    });
  });
  const [isInterfaceTransitionLoading, setIsInterfaceTransitionLoading] =
    useState(false);
  const [bootSyncError, setBootSyncError] = useState<string | null>(null);
  const [bootRetryTick, setBootRetryTick] = useState(0);
  const [cloudLoaderPlacement, setCloudLoaderPlacement] =
    useState<PageCloudLoaderPlacement>('full');
  const [showDesktopBelowShowcase, setShowDesktopBelowShowcase] =
    useState(false);
  const [isLoadingDesktopBelowShowcase, setIsLoadingDesktopBelowShowcase] =
    useState(false);
  const belowShowcaseTimerRef = useRef<number | null>(null);
  const belowShowcaseAnchorRef = useRef<HTMLDivElement | null>(null);
  const authUserRef = useRef<User | null>(null);
  const checkedSurveyEmailRef = useRef<string | null>(null);
  const accountPlanTierRef = useRef<PlanTier>('free');
  const isPlanTierResolvedRef = useRef<boolean>(false);
  const isPanelAdminRef = useRef<boolean>(false);
  const authResolvedRef = useRef<boolean>(!supabase);
  const [isAuthResolved, setIsAuthResolved] = useState<boolean>(!supabase);
  const pendingInitialHydrationRef = useRef<boolean>(isRouteBootLoading);
  const interfaceNavSeqRef = useRef(0);
  const orgServicesRef = useRef<OrganizationServiceItem[]>([]);
  const isDesktopViewportRef = useRef<boolean>(isDesktopViewport);
  const pendingProtectedRouteRef = useRef<AppRoute | null>(
    isProtectedAppRoute(initialRoute) ? initialRoute : null,
  );
  const pendingServiceSlugRef = useRef<{
    kind:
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
      | 'search-ia';
    slug?: string;
  } | null>(
    initialRoute.kind === 'store' ||
      initialRoute.kind === 'schema' ||
      initialRoute.kind === 'api-key' ||
      initialRoute.kind === 'endpoint-test' ||
      initialRoute.kind === 'traffic' ||
      initialRoute.kind === 'traffic-limit' ||
      initialRoute.kind === 'traffic-security' ||
      initialRoute.kind === 'traffic-filter' ||
      initialRoute.kind === 'traffic-suspend' ||
      initialRoute.kind === 'service-images' ||
      initialRoute.kind === 'service-edit' ||
      initialRoute.kind === 'search-ia'
      ? { kind: initialRoute.kind, slug: initialRoute.slug }
      : null,
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const imageBankMobileInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageBankAbortRef = useRef<AbortController | null>(null);
  const extractAbortRef = useRef<AbortController | null>(null);
  const compressionAbortRef = useRef<AbortController | null>(null);
  const compressionTimerRef = useRef<number | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const jobPollTimerRef = useRef<number | null>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const docReturnToAuthRef = useRef(false);
  const docReturnToPlansRef = useRef(false);
  const docReturnToPlanDetailRef = useRef<PlanCardId | null>(null);
  const docReturnToDashboardRef = useRef(false);
  const plansReturnToDashboardRef = useRef(false);
  const authReturnToDashboardRef = useRef(
    initialRoute.kind === 'login' &&
      typeof window !== 'undefined' &&
      Boolean((window.history.state as { fromDashboard?: boolean } | null)?.fromDashboard),
  );
  const isFullScreenRouteActiveRef = useRef(false);
  const shouldReduceMotion = useReducedMotion();
  const { t, locale } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const { unreadCount: unreadNotificationsCount } = useNotifications(authUser?.id ?? null);

  const savedImageBankIds = useMemo(
    () => new Set(savedImageBankItems.map((item) => item.id)),
    [savedImageBankItems],
  );

  const isMobileImageBankActive = isImageBankOpen && !isDesktopViewport;
  const isDesktopImageBankActive = isImageBankOpen && isDesktopViewport;
  const [shouldMountImageBankPanel, setShouldMountImageBankPanel] = useState(
    () => isImageBankOpen && isDesktopViewport,
  );
  const [shouldMountChatDrawer, setShouldMountChatDrawer] = useState(
    () => Boolean(activeChatServiceId) || devChannelsPreview === 'chat',
  );

  useEffect(() => {
    if (isAuthOpen && !shouldMountAuthDrawer) {
      setShouldMountAuthDrawer(true);
    }
  }, [isAuthOpen, shouldMountAuthDrawer]);

  useEffect(() => {
    if (isDesktopImageBankActive && !shouldMountImageBankPanel) {
      setShouldMountImageBankPanel(true);
    }
  }, [isDesktopImageBankActive, shouldMountImageBankPanel]);

  useEffect(() => {
    if (
      (activeChatServiceId || devChannelsPreview === 'chat') &&
      !shouldMountChatDrawer
    ) {
      setShouldMountChatDrawer(true);
    }
  }, [activeChatServiceId, devChannelsPreview, shouldMountChatDrawer]);

  useEffect(() => {
    isDesktopViewportRef.current = isDesktopViewport;
  }, [isDesktopViewport]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncViewport = () => {
      const nextDesktop = mq.matches;
      isDesktopViewportRef.current = nextDesktop;
      setIsDesktopViewport(nextDesktop);
      if (authUserRef.current) {
        const currentRoute = parseAppRoute(window.location.pathname);
        if (isProtectedAppRoute(currentRoute) && currentRoute.kind !== 'search-ia') {
          applyRouteToState(currentRoute, { isDesktop: nextDesktop });
        }
      }
    };
    syncViewport();
    mq.addEventListener('change', syncViewport);
    return () => mq.removeEventListener('change', syncViewport);
  }, []);

  useEffect(() => {
    if (!isMobileImageBankActive) return;
    const focusTimer = window.setTimeout(() => {
      if (!isImageBankSavedView) {
        imageBankMobileInputRef.current?.focus();
      }
    }, 220);

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (isImageBankSavedView) {
          setIsImageBankSavedView(false);
        } else {
          setIsImageBankOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isMobileImageBankActive, isImageBankSavedView]);

  useEffect(() => {
    if (imageBankCooldownUntilMs <= 0) {
      setImageBankCooldownRemainingSec(0);
      setShowImageBankCooldownNotice(false);
      return;
    }

    const updateRemaining = () => {
      const remainingMs = imageBankCooldownUntilMs - Date.now();
      if (remainingMs <= 0) {
        setImageBankCooldownRemainingSec(0);
        setImageBankCooldownUntilMs(0);
        setShowImageBankCooldownNotice(false);
      } else {
        setImageBankCooldownRemainingSec(Math.ceil(remainingMs / 1000));
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [imageBankCooldownUntilMs]);

  const formatCooldownWaitText = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    if (mins > 0 && secs > 0) return `${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m`;
    return `${secs}s`;
  };

  useEffect(() => {
    let active = true;
    if (authUser) {
      setImageBankGuestIpBlocked(false);
    }
    setImageBankUserVerified(false);
    setImageBankTurnstilePrompt(null);

    void fetchImageBankAccessStatus()
      .then((status) => {
        if (!active) return;
        setImageBankGuestIpBlocked(authUser ? false : status.guestIpBlocked);
        setImageBankTurnstileConfig({
          enabled: status.turnstileEnabled,
          siteKey: status.turnstileSiteKey,
        });
        setImageBankUserVerified(Boolean(authUser && status.turnstileVerifiedForUser));
        if (status.turnstileEnabled && status.turnstileSiteKey) {
          void preloadTurnstileScript().catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authUser]);

  const imageBankCooldownMessage =
    showImageBankCooldownNotice && imageBankCooldownRemainingSec > 0
      ? t.imageBank.cooldownNotice(formatCooldownWaitText(imageBankCooldownRemainingSec))
      : null;

  const imageBankGuestIpBlockedNotice =
    !authUser && imageBankGuestIpBlocked ? t.app.guestIpBlockedError : null;

  const activeOrgImages = orgServices.reduce(
    (sum, srv) => sum + (srv.itemCount || srv.products?.length || 0),
    0,
  );
  const usedFreeImages = carriedFreeImagesUsed + activeOrgImages;
  const getRemainingFreeImages = (user: User | null): number => {
    if (!user) return MAX_GUEST_EXTRACT_IMAGES;
    if (
      Boolean(ADMIN_EXTRACT_ONLY_EMAIL) &&
      user.email?.trim().toLowerCase() === ADMIN_EXTRACT_ONLY_EMAIL
    ) {
      return MAX_ADMIN_EXTRACT_IMAGES;
    }
    const tier = accountPlanTierRef.current;
    const maxImages = getClientPlanLimitsForTier(tier).maxImages;
    if (tier !== 'free') {
      return Math.max(0, maxImages - activeOrgImages);
    }
    return Math.max(0, maxImages - usedFreeImages);
  };

  const inFlightNewServiceCount =
    activeJobStatus === 'queued' ||
    activeJobStatus === 'uploading_r2' ||
    activeJobStatus === 'running' ||
    activeJobStatus === 'cooling_down'
      ? 1
      : 0;

  const isFreeServiceLimitReached = (user: User | null): boolean => {
    if (!user) return false;
    if (
      Boolean(ADMIN_EXTRACT_ONLY_EMAIL) &&
      user.email?.trim().toLowerCase() === ADMIN_EXTRACT_ONLY_EMAIL
    ) {
      return false;
    }
    const totalServices = orgServicesRef.current.length + inFlightNewServiceCount;
    const maxServices = getClientPlanLimitsForTier(
      accountPlanTierRef.current,
    ).maxServices;
    return totalServices >= maxServices;
  };

  const canCreateOrAppendService = (user: User | null): boolean => {
    if (!user) return true;
    if (!isFreeServiceLimitReached(user)) return true;
    return orgServicesRef.current.length > 0;
  };

  const getServiceLimitErrorText = (): string => {
    switch (accountPlanTierRef.current) {
      case 'pro_max':
        return t.app.proMaxServiceLimitExceededError;
      case 'pro':
        return t.app.proServiceLimitExceededError;
      case 'plus_max':
        return t.app.plusMaxServiceLimitExceededError;
      case 'plus':
        return t.app.plusServiceLimitExceededError;
      default:
        return t.app.freeServiceLimitExceededError;
    }
  };

  const getImageQuotaErrorText = (): string => {
    switch (accountPlanTierRef.current) {
      case 'pro_max':
        return t.app.proMaxImageQuotaExceededError;
      case 'pro':
        return t.app.proImageQuotaExceededError;
      case 'plus_max':
        return t.app.plusMaxImageQuotaExceededError;
      case 'plus':
        return t.app.plusImageQuotaExceededError;
      default:
        return t.app.freeImageQuotaExceededError;
    }
  };

  const getOverflowLimitNoticeText = (
    activeLimit: number,
    tierMaxImages: number,
    hasActiveUsage: boolean,
  ): string => {
    switch (accountPlanTierRef.current) {
      case 'pro_max':
        return hasActiveUsage
          ? t.app.proMaxRemainingNotice(activeLimit, tierMaxImages)
          : t.app.proMaxPlanLimitNotice(activeLimit);
      case 'pro':
        return hasActiveUsage
          ? t.app.proRemainingNotice(activeLimit, tierMaxImages)
          : t.app.proPlanLimitNotice(activeLimit);
      case 'plus_max':
        return hasActiveUsage
          ? t.app.plusMaxRemainingNotice(activeLimit, tierMaxImages)
          : t.app.plusMaxPlanLimitNotice(activeLimit);
      case 'plus':
        return hasActiveUsage
          ? t.app.plusRemainingNotice(activeLimit, tierMaxImages)
          : t.app.plusPlanLimitNotice(activeLimit);
      default:
        return hasActiveUsage
          ? t.app.freeRemainingNotice(activeLimit, tierMaxImages)
          : t.app.freePlanLimitNotice(activeLimit);
    }
  };

  const resolvedPaidCrownTier: Exclude<PlanTier, 'free'> | null = useMemo(() => {
    if (!authUser) return null;
    if (isPlanTierResolved) {
      return accountPlanTier !== 'free' ? accountPlanTier : null;
    }
    return getImmediatePaidPlanTierHint(authUser);
  }, [authUser, isPlanTierResolved, accountPlanTier]);

  const hasPaidAccountCrown = resolvedPaidCrownTier !== null;

  const cancelOngoingCompression = () => {
    if (compressionTimerRef.current !== null) {
      window.clearTimeout(compressionTimerRef.current);
      compressionTimerRef.current = null;
    }
    if (jobPollTimerRef.current !== null) {
      window.clearTimeout(jobPollTimerRef.current);
      jobPollTimerRef.current = null;
    }
    activeJobIdRef.current = null;
    compressionAbortRef.current?.abort();
    compressionAbortRef.current = null;
  };

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  useEffect(() => {
    accountPlanTierRef.current = accountPlanTier;
  }, [accountPlanTier]);

  useEffect(() => {
    isPlanTierResolvedRef.current = isPlanTierResolved;
  }, [isPlanTierResolved]);

  useEffect(() => {
    const cleanups = domainPreloadCleanupsRef.current;

    if (!pendingDomainBatch || pendingDomainBatch.promptKind !== 'domain') {
      cleanups.forEach((cleanup) => cleanup());
      cleanups.clear();
      setDomainImageLoadStates((prev) =>
        Object.keys(prev).length > 0 ? {} : prev,
      );
      return;
    }

    const activeKeys = new Set(
      pendingDomainBatch.items.map((item) => `${item.id}|${item.url}`),
    );
    cleanups.forEach((cleanup, key) => {
      if (!activeKeys.has(key)) {
        cleanup();
        cleanups.delete(key);
      }
    });

    const initialUpdates: Record<string, 'loading' | 'loaded' | 'error'> = {};
    const retryDelays = [700, 1800, 3500];

    for (const item of pendingDomainBatch.items) {
      const trackKey = `${item.id}|${item.url}`;
      if (!item.url) {
        initialUpdates[item.id] = 'error';
        continue;
      }
      if (isCatalogImageUrlLoaded(item.url)) {
        initialUpdates[item.id] = 'loaded';
        continue;
      }
      if (cleanups.has(trackKey)) {
        continue;
      }

      initialUpdates[item.id] = 'loading';
      let disposed = false;
      let retryTimer: number | null = null;
      let safetyTimer: number | null = null;
      let activeImg: HTMLImageElement | null = null;

      const finish = (status: 'loaded' | 'error') => {
        if (disposed) return;
        disposed = true;
        if (retryTimer !== null) {
          window.clearTimeout(retryTimer);
          retryTimer = null;
        }
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        if (activeImg) {
          activeImg.onload = null;
          activeImg.onerror = null;
          activeImg = null;
        }
        cleanups.delete(trackKey);
        if (status === 'loaded') {
          markCatalogImageUrlLoaded(item.url);
        }
        setDomainImageLoadStates((prev) =>
          prev[item.id] === status ? prev : { ...prev, [item.id]: status },
        );
      };

      const startAttempt = (attempt: number) => {
        if (disposed) return;
        const img = new Image();
        activeImg = img;
        img.referrerPolicy = 'no-referrer';
        img.decoding = 'async';
        img.onload = () => finish('loaded');
        img.onerror = () => {
          if (disposed) return;
          if (attempt < retryDelays.length) {
            const delay = retryDelays[attempt] ?? 1800;
            retryTimer = window.setTimeout(() => {
              retryTimer = null;
              startAttempt(attempt + 1);
            }, delay);
          } else {
            finish('error');
          }
        };
        img.src = appendImageRetryParam(item.url, attempt);
        if (img.complete && img.naturalWidth > 0) {
          finish('loaded');
        }
      };

      safetyTimer = window.setTimeout(() => {
        finish('error');
      }, 35_000);

      cleanups.set(trackKey, () => {
        disposed = true;
        if (retryTimer !== null) {
          window.clearTimeout(retryTimer);
          retryTimer = null;
        }
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        if (activeImg) {
          activeImg.onload = null;
          activeImg.onerror = null;
          activeImg = null;
        }
      });

      startAttempt(0);
    }

    if (Object.keys(initialUpdates).length > 0) {
      setDomainImageLoadStates((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [id, status] of Object.entries(initialUpdates)) {
          if (prev[id] !== status) {
            next[id] = status;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, [pendingDomainBatch]);

  useEffect(() => {
    const cleanups = domainPreloadCleanupsRef.current;
    return () => {
      cleanups.forEach((cleanup) => cleanup());
      cleanups.clear();
    };
  }, []);

  const applyRuntimeStatusPayload = useCallback(
    (
      raw: {
        ipBlocked?: boolean;
        pauses?: unknown;
        suspendedServices?: unknown;
      },
      options?: { isAuthenticated?: boolean },
    ) => {
      if (!options?.isAuthenticated && raw.ipBlocked) {
        setGuestIpBlocked(true);
      }
      if (raw.pauses && typeof raw.pauses === 'object') {
        const obj = raw.pauses as Record<string, unknown>;
        setCorporatePauses({
          pauseStorage: obj.pauseStorage === true,
          pauseUrl: obj.pauseUrl === true,
          storageResumeAt:
            typeof obj.storageResumeAt === 'string' && obj.storageResumeAt.trim()
              ? obj.storageResumeAt.trim()
              : null,
          urlResumeAt:
            typeof obj.urlResumeAt === 'string' && obj.urlResumeAt.trim()
              ? obj.urlResumeAt.trim()
              : null,
          updatedAt:
            typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
              ? obj.updatedAt.trim()
              : null,
        });
        setPauseClockMs(Date.now());
      }
      if (Array.isArray(raw.suspendedServices)) {
        setSuspendedServices(raw.suspendedServices as SuspendedServiceEntry[]);
      }
    },
    [],
  );

  // Immediately fetch initial pauses & suspendedServices on mount so PageCloudLoader
  // holds until platform/route suspensions are known (zero Home flash on reload).
  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsRuntimeStatusResolved(true);
      return;
    }
    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 4500);

    const bootFetchPromise = (async () => {
      try {
        const bootToken = await Promise.race([
          getSupabaseAccessToken().catch(() => null),
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2000)),
        ]);
        const res = await fetch(resolveApiUrl('/api/extract'), {
          method: 'GET',
          credentials: 'include',
          headers: bootToken ? { Authorization: `Bearer ${bootToken}` } : undefined,
          cache: 'no-store',
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => ({}))) as {
          ipBlocked?: boolean;
          pauses?: unknown;
          suspendedServices?: unknown;
        };
        if (active) {
          applyRuntimeStatusPayload(data, {
            isAuthenticated: Boolean(authUserRef.current || bootToken),
          });
        }
      } catch {
        // Recover cleanly if initial status check fails or times out
      } finally {
        window.clearTimeout(timeoutId);
        if (active) {
          setIsRuntimeStatusResolved(true);
        }
      }
    })();

    initialRuntimeStatusPromiseRef.current = bootFetchPromise;

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [applyRuntimeStatusPayload]);

  // Refresh authenticated extract status silently when signed-in state changes after boot.
  useEffect(() => {
    if (!authUser) return;
    let active = true;
    setGuestIpBlocked(false);
    setExtractError(null);
    if (pendingInitialHydrationRef.current) {
      return () => {
        active = false;
      };
    }
    void (async () => {
      const token = await getSupabaseAccessToken();
      if (!token || !active) return;
      try {
        const res = await fetch(resolveApiUrl('/api/extract'), {
          method: 'GET',
          credentials: 'include',
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const data = (await res.json().catch(() => ({}))) as {
          pauses?: unknown;
          suspendedServices?: unknown;
        };
        if (active) {
          applyRuntimeStatusPayload(data, { isAuthenticated: true });
        }
      } catch {
        // Ignore background authenticated status check errors
      }
    })();

    return () => {
      active = false;
    };
  }, [authUser, applyRuntimeStatusPayload]);

  // Only run a timer while a scheduled auto-resume timestamp is active.
  useEffect(() => {
    if (!corporatePauses.storageResumeAt && !corporatePauses.urlResumeAt) {
      return;
    }
    const id = window.setInterval(() => {
      setPauseClockMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(id);
  }, [corporatePauses.storageResumeAt, corporatePauses.urlResumeAt]);

  const effectiveCorporatePauses = resolveEffectiveCorporatePauses(
    corporatePauses,
    pauseClockMs,
  );

  const getPauseAttemptErrorText = (
    attempt: 'url' | 'storage',
    forceBoth = false,
  ): string => {
    if (
      forceBoth ||
      (effectiveCorporatePauses.pauseStorage && effectiveCorporatePauses.pauseUrl)
    ) {
      return t.app.pauseBothServicesError;
    }
    return attempt === 'url' ? t.app.pauseUrlError : t.app.pauseStorageError;
  };

  const handleCorporatePausesChanged = useCallback(
    (next: CorporatePausesState) => {
      setCorporatePauses((prev) => {
        if (
          prev.pauseStorage === next.pauseStorage &&
          prev.pauseUrl === next.pauseUrl &&
          prev.storageResumeAt === next.storageResumeAt &&
          prev.urlResumeAt === next.urlResumeAt &&
          prev.updatedAt === next.updatedAt
        ) {
          return prev;
        }
        return next;
      });
      setPauseClockMs(Date.now());
    },
    [],
  );

  const handleSuspendedServicesChanged = useCallback(
    (items: SuspendedServiceEntry[]) => {
      setSuspendedServices(items);
    },
    [],
  );

  const exitRecoveryMode = useCallback(() => {
    clearStoredPanelRecoveryToken();
    recoveryAutoAuthPromptedRef.current = false;
    recoveryProbeStatusRef.current = 'idle';
    setRecoveryProbeStatus('idle');
    setIsSwitchingRecoveryAccount(false);
    setIsAdminPanelOpen(false);
    setIsAuthOpen(false);
    setHttpStatusPage(null);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.replaceState(null, '', '/');
    }
  }, []);

  const handleCloseAdminPanel = useCallback(() => {
    if (recoveryProbeStatusRef.current !== 'idle') {
      exitRecoveryMode();
      return;
    }
    setIsAdminPanelOpen(false);
  }, [exitRecoveryMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (recoveryProbeStatusRef.current !== 'checking') return;

    let active = true;
    const storedToken = readStoredPanelRecoveryToken();
    const currentPathname = window.location.pathname;

    void (async () => {
      let result = storedToken
        ? await verifyPanelRecoveryRouteRequest({ recoveryToken: storedToken })
        : { ok: true as const, matched: false };

      if (
        active &&
        (!result.ok || !result.matched) &&
        isPotentialRecoveryPathname(currentPathname)
      ) {
        if (storedToken) {
          clearStoredPanelRecoveryToken();
        }
        result = await verifyPanelRecoveryRouteRequest({
          pathname: currentPathname,
        });
      }

      if (!active) return;

      if (result.ok && result.matched) {
        if (result.recoveryToken) {
          storePanelRecoveryToken(result.recoveryToken);
        }
        recoveryProbeStatusRef.current = 'active';
        setRecoveryProbeStatus('active');
        setHttpStatusPage(null);
        setIsDashboardRoute(false);
        return;
      }

      clearStoredPanelRecoveryToken();
      recoveryProbeStatusRef.current = 'idle';
      setRecoveryProbeStatus('idle');
      if (parseAppRoute(currentPathname).kind === 'not-found') {
        setHttpStatusPage({ status: 404 });
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (recoveryProbeStatus !== 'active') return;
    setHttpStatusPage(null);
    setIsDashboardRoute(false);

    if (authUser && isPlanTierResolved && isPanelAdmin) {
      setIsAuthOpen(false);
      setIsAdminPanelOpen(true);
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.history.replaceState(null, '', '/');
      }
      return;
    }

    if (
      isAuthResolved &&
      !authUser &&
      !recoveryAutoAuthPromptedRef.current
    ) {
      recoveryAutoAuthPromptedRef.current = true;
      setShouldMountAuthDrawer(true);
      setIsAuthOpen(true);
    }
  }, [recoveryProbeStatus, isAuthResolved, authUser, isPlanTierResolved, isPanelAdmin]);

  // TEMPORARY ADMIN FULLSCREEN TAP FOR VIDEO RECORDING — remove when user confirms
  useEffect(() => {
    if (!authUser || !isPlanTierResolved || !isPanelAdmin) return;
    if (typeof document === 'undefined' || !document.fullscreenEnabled) return;

    const handleAdminTapFullscreen = () => {
      if (document.fullscreenElement) return;
      const root = document.documentElement;
      if (!root || typeof root.requestFullscreen !== 'function') return;
      try {
        const maybePromise = root.requestFullscreen({
          navigationUI: 'hide',
        } as FullscreenOptions);
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {
            root.requestFullscreen().catch(() => undefined);
          });
        }
      } catch {
        try {
          root.requestFullscreen().catch(() => undefined);
        } catch {
          // Ignore fullscreen rejection silently
        }
      }
    };

    document.addEventListener('click', handleAdminTapFullscreen, true);
    return () => {
      document.removeEventListener('click', handleAdminTapFullscreen, true);
    };
  }, [authUser, isPlanTierResolved, isPanelAdmin]);

  useEffect(() => {
    orgServicesRef.current = orgServices;
  }, [orgServices]);

  useEffect(() => {
    const uid = authUser?.id;
    if (!uid) return;

    ensureWelcomeNotification(uid, tRef.current);
    syncPlatformReleaseNotifications(uid, localeRef.current);
    void pullAndIngestServerNotifications(uid, tRef.current);

    // One-time welcome email trigger for newly registered accounts (server enforces idempotency via app_metadata).
    const welcomeEmailKey = `searchlink_welcome_email_done_${uid}`;
    let alreadyCheckedLocal = false;
    try {
      alreadyCheckedLocal = window.localStorage.getItem(welcomeEmailKey) === '1';
    } catch {
      alreadyCheckedLocal = false;
    }
    if (!alreadyCheckedLocal) {
      const createdAtMs = authUser.created_at ? Date.parse(authUser.created_at) : Number.NaN;
      const maxAgeMs = 24 * 60 * 60 * 1000;
      const ageMs = Number.isFinite(createdAtMs) ? Date.now() - createdAtMs : Number.POSITIVE_INFINITY;
      if (ageMs < -5 * 60 * 1000 || ageMs > maxAgeMs) {
        try {
          window.localStorage.setItem(welcomeEmailKey, '1');
        } catch {
          // ignore storage restrictions
        }
      } else {
        void (async () => {
          try {
            const accessToken = await getSupabaseAccessToken();
            if (!accessToken) return;
            const res = await fetch(resolveApiUrl('/api/account/welcome-email'), {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: 'application/json',
              },
              cache: 'no-store',
            });
            const data = (await res.json().catch(() => null)) as {
              ok?: boolean;
              status?: string;
            } | null;
            if (
              res.ok &&
              data?.ok === true &&
              data.status &&
              data.status !== 'send_failed' &&
              data.status !== 'in_progress'
            ) {
              try {
                window.localStorage.setItem(welcomeEmailKey, '1');
              } catch {
                // ignore storage restrictions
              }
            }
          } catch {
            // Silent fail — server retries on next session if needed
          }
        })();
      }
    }

    const handlePullNow = () => {
      void pullAndIngestServerNotifications(uid, tRef.current);
    };

    const handleLocalEditOutcome = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          dedupeId?: string;
          isPolicy?: boolean;
          productName?: string;
          reason?: string;
        }>
      ).detail;
      if (!detail) return;
      const prodName = detail.productName || tRef.current.common.productFallback;
      if (detail.isPolicy) {
        addNotification(uid, {
          dedupeId: detail.dedupeId,
          category: 'image_edit_rejected',
          emoji: '⚠️',
          title: tRef.current.notifications.imageEditRejectedTitle(prodName),
          body: tRef.current.notifications.imageEditRejectedBody(
            prodName,
            detail.reason,
          ),
          actionRoute: '/documentacion-edicion-de-imagenes',
        });
      } else {
        addNotification(uid, {
          dedupeId: detail.dedupeId,
          category: 'image_edit_error',
          emoji: '🛠️',
          title: tRef.current.notifications.imageEditErrorTitle(prodName),
          body: tRef.current.notifications.imageEditErrorBody(prodName),
        });
      }
    };

    const pollInterval = window.setInterval(handlePullNow, 15_000);
    window.addEventListener('focus', handlePullNow);
    window.addEventListener(AGENCY_SYNC_UPDATED_EVENT, handlePullNow);
    window.addEventListener('searchlink:notifications-pull-now', handlePullNow);
    window.addEventListener(
      'searchlink:local-image-edit-outcome',
      handleLocalEditOutcome,
    );

    return () => {
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', handlePullNow);
      window.removeEventListener(AGENCY_SYNC_UPDATED_EVENT, handlePullNow);
      window.removeEventListener('searchlink:notifications-pull-now', handlePullNow);
      window.removeEventListener(
        'searchlink:local-image-edit-outcome',
        handleLocalEditOutcome,
      );
    };
  }, [authUser?.id]);

  const routeBootFinishSeqRef = useRef(0);

  const finishRouteBootLoading = async (
    routeToPreload?: AppRoute,
    preloadOptions?: {
      isDesktop?: boolean;
      showLandingDashboard?: boolean;
      showWelcomeSurvey?: boolean;
    },
  ) => {
    const bootSeq = ++routeBootFinishSeqRef.current;
    try {
      await Promise.all([
        initialRuntimeStatusPromiseRef.current?.catch(() => undefined) ?? Promise.resolve(),
        routeToPreload
          ? preloadRouteModule(routeToPreload, {
              isDesktop: preloadOptions?.isDesktop ?? isDesktopViewportRef.current,
              showLandingDashboard: preloadOptions?.showLandingDashboard,
              showWelcomeSurvey: preloadOptions?.showWelcomeSurvey,
            }).catch(() => undefined)
          : Promise.resolve(),
      ]);
    } catch {
      // Keep boot recovery resilient
    }
    if (bootSeq !== routeBootFinishSeqRef.current) return;
    pendingInitialHydrationRef.current = false;
    if (typeof window === 'undefined') {
      setIsRouteBootLoading(false);
      return;
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (bootSeq === routeBootFinishSeqRef.current) {
          setIsRouteBootLoading(false);
        }
      });
    });
  };

  const getRouteLoaderPlacement = (
    routeKind: AppRoute['kind'] | DesktopMenuView,
    currentUserId?: string,
  ): PageCloudLoaderPlacement => {
    if (routeKind === 'image-bank') return 'left-half';
    if (
      routeKind === 'login' ||
      routeKind === 'notifications' ||
      routeKind === 'google-account' ||
      routeKind === 'advanced-settings' ||
      routeKind === 'organization' ||
      routeKind === 'quota' ||
      routeKind === 'instructions' ||
      routeKind === 'store' ||
      routeKind === 'schema' ||
      routeKind === 'api-key' ||
      routeKind === 'endpoint-test' ||
      routeKind === 'traffic' ||
      routeKind === 'traffic-limit' ||
      routeKind === 'traffic-security' ||
      routeKind === 'traffic-filter' ||
      routeKind === 'language' ||
      routeKind === 'cloud-api' ||
      routeKind === 'cloud-api-storage' ||
      routeKind === 'cloud-api-no-code' ||
      routeKind === 'cloud-api-instructions'
    ) {
      return 'right-half';
    }
    if (
      routeKind === 'connect-server' &&
      currentUserId &&
      loadAgencyConnectionState(currentUserId).autoSyncEnabled
    ) {
      return 'right-half';
    }
    return 'full';
  };

  const getCurrentlyOpenHalfPlacement = (): 'right-half' | 'left-half' | null => {
    if (!isDesktopViewportRef.current) return null;
    if (isImageBankOpen) return 'left-half';
    if (isAuthOpen && !authUserRef.current) return 'right-half';
    if (isDesktopMenuOpen && authUserRef.current && desktopMenuView !== 'menu') {
      const currentPlacement = getRouteLoaderPlacement(
        desktopMenuView,
        authUserRef.current.id,
      );
      if (currentPlacement === 'right-half') return 'right-half';
    }
    return null;
  };

  const resolveNavigationLoaderPlacement = (
    targetKind: AppRoute['kind'] | DesktopMenuView,
    targetUserId?: string,
  ): PageCloudLoaderPlacement => {
    if (!isDesktopViewportRef.current) return 'full';
    const targetPlacement = getRouteLoaderPlacement(targetKind, targetUserId);
    if (targetPlacement === 'full') return 'full';
    const currentHalf = getCurrentlyOpenHalfPlacement();
    if (currentHalf !== null && currentHalf === targetPlacement) {
      return targetPlacement;
    }
    return 'full';
  };

  const belowShowcaseMinDoneRef = useRef(false);
  const belowShowcaseReadyCountRef = useRef(0);

  const finalizeBelowShowcaseReveal = () => {
    if (!belowShowcaseMinDoneRef.current || belowShowcaseReadyCountRef.current < 2) {
      return;
    }
    setIsLoadingDesktopBelowShowcase(false);
    window.requestAnimationFrame(() => {
      belowShowcaseAnchorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const handleBelowShowcaseChunkReady = () => {
    belowShowcaseReadyCountRef.current += 1;
    finalizeBelowShowcaseReveal();
  };

  useEffect(() => {
    return () => {
      if (belowShowcaseTimerRef.current !== null) {
        window.clearTimeout(belowShowcaseTimerRef.current);
      }
    };
  }, []);

  const handleToggleDesktopBelowShowcase = () => {
    if (belowShowcaseTimerRef.current !== null) {
      window.clearTimeout(belowShowcaseTimerRef.current);
      belowShowcaseTimerRef.current = null;
    }
    if (showDesktopBelowShowcase) {
      belowShowcaseMinDoneRef.current = false;
      belowShowcaseReadyCountRef.current = 0;
      setIsLoadingDesktopBelowShowcase(false);
      setShowDesktopBelowShowcase(false);
      return;
    }
    belowShowcaseMinDoneRef.current = false;
    belowShowcaseReadyCountRef.current = 0;
    setShowDesktopBelowShowcase(true);
    setIsLoadingDesktopBelowShowcase(true);
    belowShowcaseTimerRef.current = window.setTimeout(() => {
      belowShowcaseTimerRef.current = null;
      belowShowcaseMinDoneRef.current = true;
      finalizeBelowShowcaseReveal();
    }, 360);
  };

  const finishInterfaceTransitionLoading = (seq: number) => {
    if (typeof window === 'undefined') {
      if (seq === interfaceNavSeqRef.current) {
        setIsInterfaceTransitionLoading(false);
      }
      return;
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (seq === interfaceNavSeqRef.current) {
          setIsInterfaceTransitionLoading(false);
        }
      });
    });
  };

  const triggerBriefInterfaceLoader = (
    applyUpdate: () => void,
    durationMs = 200,
    placement: PageCloudLoaderPlacement = 'full',
    preload?: () => Promise<unknown>,
  ) => {
    const seq = ++interfaceNavSeqRef.current;
    setCloudLoaderPlacement(isDesktopViewportRef.current ? placement : 'full');
    setIsInterfaceTransitionLoading(true);
    if (typeof window === 'undefined') {
      applyUpdate();
      finishInterfaceTransitionLoading(seq);
      return;
    }
    const minDelayPromise = new Promise<void>((resolve) => {
      window.setTimeout(resolve, durationMs);
    });
    const preloadPromise = preload
      ? preload().catch(() => undefined)
      : Promise.resolve();
    const paintCoverPromise = new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => resolve());
    });
    void Promise.all([minDelayPromise, preloadPromise, paintCoverPromise]).then(() => {
      if (seq !== interfaceNavSeqRef.current) return;
      applyUpdate();
      finishInterfaceTransitionLoading(seq);
    });
  };

  useEffect(() => {
    if (!isRouteBootLoading && !(authUser && !isPlanTierResolved)) return;
    const safetyTimer = window.setTimeout(() => {
      authResolvedRef.current = true;
      setIsAuthResolved(true);
      setIsCheckingWelcomeSurvey(false);
      if (authUserRef.current && !isPlanTierResolvedRef.current) {
        setBootSyncError(tRef.current.common.bootSyncError);
        return;
      }
      pendingInitialHydrationRef.current = false;
      setIsRuntimeStatusResolved(true);
      setIsRouteBootLoading(false);
    }, 15000);
    return () => window.clearTimeout(safetyTimer);
  }, [authUser, isPlanTierResolved, isRouteBootLoading, bootRetryTick]);

  useEffect(() => {
    if (!isInterfaceTransitionLoading) return;
    const safetyTimer = window.setTimeout(() => {
      setIsInterfaceTransitionLoading(false);
    }, 7000);
    return () => window.clearTimeout(safetyTimer);
  }, [isInterfaceTransitionLoading]);

  useEffect(() => {
    if (!isCheckingWelcomeSurvey) return;
    const safetyTimer = window.setTimeout(() => {
      setIsCheckingWelcomeSurvey(false);
    }, 7000);
    return () => window.clearTimeout(safetyTimer);
  }, [isCheckingWelcomeSurvey]);

  const syncAccountWorkspaceFromServer = async (
    currentUser: User,
    localOrgFallback: OrganizationProfile | null = null,
    localServicesFallback: OrganizationServiceItem[] = orgServicesRef.current,
  ): Promise<{
    resolvedTier: PlanTier;
    planConfirmed: boolean;
    latestServices: OrganizationServiceItem[];
  }> => {
    const [
      { organization, tableMissing: orgMissing },
      { services: remoteServices, tableMissing: srvMissing },
      quotaResult,
    ] = await Promise.all([
      fetchUserOrganizationSafe(),
      fetchUserCoreServicesSafe(),
      fetchAccountQuotaSummaryWithRetry({
        maxAttempts: 4,
        baseDelayMs: 450,
      }),
    ]);

    const quotaSummary = quotaResult.ok ? quotaResult.data : null;
    const planConfirmed = quotaResult.ok;
    const resolvedTier: PlanTier = quotaSummary
      ? (quotaSummary.planTier ?? 'free')
      : accountPlanTierRef.current;

    if (quotaSummary) {
      cacheAccountQuotaSummary(currentUser.id, quotaSummary);
      accountPlanTierRef.current = resolvedTier;
      setAccountPlanTier(resolvedTier);
      isPlanTierResolvedRef.current = true;
      setIsPlanTierResolved(true);
      setBootSyncError(null);
      const nextIsPanelAdmin = quotaSummary.isPanelAdmin === true;
      isPanelAdminRef.current = nextIsPanelAdmin;
      setIsPanelAdmin(nextIsPanelAdmin);
      if (quotaSummary.moderation) {
        setAccountModeration(quotaSummary.moderation);
      }

      const tierLimits = getClientPlanLimitsForTier(resolvedTier);
      setCarriedFreeImagesUsed(quotaSummary.carriedFreeImagesUsed);
      setFreeEditsUsed(quotaSummary.freeEditsUsed ?? 0);
      setFreeEditsLimit(
        quotaSummary.freeEditsLimit ?? tierLimits.maxImageEditsMonthly,
      );
      setDailyEditsUsed(quotaSummary.dailyEditsUsed ?? 0);
      setDailyEditsLimit(
        quotaSummary.dailyEditsLimit ?? tierLimits.maxImageEditsDaily,
      );
    }

    if (planConfirmed && resolvedTier !== 'free') {
      setImageBankCooldownUntilMs(0);
      setImageBankCooldownRemainingSec(0);
      setShowImageBankCooldownNotice(false);
      void hydrateAgencyConnectionFromCloud(currentUser.id);
    }

    if (!orgMissing) {
      if (organization) {
        const remoteProfile: OrganizationProfile = {
          name: organization.nombre?.trim() || 'Sin nombre',
          logoUrl: organization.logo_url ?? null,
          logoR2Key: organization.logo_r2_key ?? null,
          hasCompletedSetup: Boolean(organization.has_completed_setup),
        };
        setOrgProfile(remoteProfile);
        try {
          window.localStorage.setItem(
            `searchlink_org_${currentUser.id}`,
            JSON.stringify(remoteProfile),
          );
        } catch {
          // Ignore storage quota errors
        }
      } else if (localOrgFallback?.hasCompletedSetup) {
        await upsertUserOrganization(localOrgFallback);
      }
    }

    let latestServices = localServicesFallback;
    if (!srvMissing && remoteServices.length > 0) {
      const mergedServices: OrganizationServiceItem[] = remoteServices.map((row) => {
        const activeKeyRow =
          row.servicio_api_keys.find((k) => k.is_active) ??
          row.servicio_api_keys[0] ??
          null;
        const localMatch = localServicesFallback.find(
          (s) => s.id === row.id || (s.slug && s.slug === row.public_slug),
        );
        const preserveLocalRawKey =
          localMatch &&
          isRawCoreApiKey(localMatch.apiKey) &&
          (!activeKeyRow || localMatch.keyPrefix === activeKeyRow.key_prefix);

        const totalRequests = row.servicio_api_keys.reduce(
          (sum, k) => sum + (k.requests_count || 0),
          0,
        );

        return {
          id: row.id,
          slug: row.public_slug,
          name: row.nombre,
          apiKey: preserveLocalRawKey
            ? localMatch!.apiKey
            : activeKeyRow?.key_prefix || 'sl_core_...',
          keyPrefix: activeKeyRow?.key_prefix,
          endpointUrl: buildCoreServiceEndpointUrl(row.public_slug),
          isActive: row.is_active,
          requestsCount: totalRequests,
          itemCount: row.item_count || row.servicio_productos.length,
          createdAt: row.created_at,
          products: row.servicio_productos.map((prod) => ({
            id: prod.id,
            nombre: prod.nombre,
            categoria: prod.categoria,
            subcategoria: prod.subcategoria?.trim() || prod.categoria,
            descripcion: prod.descripcion,
            url: prod.image_url,
          })),
          snapshot:
            localMatch?.snapshot ??
            ((row.snapshot_json as OrganizationServiceSnapshot | null) || undefined),
        };
      });

      latestServices = mergedServices;
      orgServicesRef.current = mergedServices;
      setOrgServices(mergedServices);
      try {
        window.localStorage.setItem(
          `searchlink_services_${currentUser.id}`,
          JSON.stringify(mergedServices),
        );
      } catch {
        // Ignore storage quota errors
      }
    } else if (!srvMissing && remoteServices.length === 0) {
      latestServices = [];
      orgServicesRef.current = [];
      setOrgServices([]);
      try {
        window.localStorage.setItem(
          `searchlink_services_${currentUser.id}`,
          JSON.stringify([]),
        );
      } catch {
        // Ignore storage quota errors
      }
    }

    return { resolvedTier, planConfirmed, latestServices };
  };

  useEffect(() => {
    if (!authUser) {
      checkedSurveyEmailRef.current = null;
      setIsCheckingWelcomeSurvey(false);
      setShowWelcomeSurvey(isDevSurveyPreview);
      setOrgProfile({
        name: 'Sin nombre',
        logoUrl: null,
        logoR2Key: null,
        hasCompletedSetup: false,
      });
      orgServicesRef.current = [];
      setOrgServices([]);
      setCarriedFreeImagesUsed(0);
      clearCachedAccountQuotaSummary();
      accountPlanTierRef.current = 'free';
      setAccountPlanTier('free');
      isPlanTierResolvedRef.current = false;
      setIsPlanTierResolved(false);
      setBootSyncError(null);
      isPanelAdminRef.current = false;
      setIsPanelAdmin(false);
      setIsAdminPanelOpen(false);
      setAccountModeration(null);
      setFreeEditsUsed(0);
      setFreeEditsLimit(2);
      setDailyEditsUsed(0);
      setDailyEditsLimit(2);
      return;
    }

    let localOrgProfile: OrganizationProfile | null = null;
    let localServicesList: OrganizationServiceItem[] = [];

    try {
      const savedOrg = window.localStorage.getItem(`searchlink_org_${authUser.id}`);
      if (savedOrg) {
        const parsed = JSON.parse(savedOrg) as Partial<OrganizationProfile>;
        localOrgProfile = {
          name: typeof parsed.name === 'string' && parsed.name ? parsed.name : 'Sin nombre',
          logoUrl: typeof parsed.logoUrl === 'string' ? parsed.logoUrl : null,
          logoR2Key: typeof parsed.logoR2Key === 'string' ? parsed.logoR2Key : null,
          hasCompletedSetup: Boolean(parsed.hasCompletedSetup),
        };
        setOrgProfile(localOrgProfile);
      } else {
        setOrgProfile({
          name: 'Sin nombre',
          logoUrl: null,
          logoR2Key: null,
          hasCompletedSetup: false,
        });
      }

      const savedServices = window.localStorage.getItem(
        `searchlink_services_${authUser.id}`,
      );
      if (savedServices) {
        const parsedServices = JSON.parse(savedServices) as OrganizationServiceItem[];
        localServicesList = Array.isArray(parsedServices) ? parsedServices : [];
        orgServicesRef.current = localServicesList;
        setOrgServices(localServicesList);
      } else {
        orgServicesRef.current = [];
        setOrgServices([]);
      }
    } catch {
      setOrgProfile({
        name: 'Sin nombre',
        logoUrl: null,
        logoR2Key: null,
        hasCompletedSetup: false,
      });
      orgServicesRef.current = [];
      setOrgServices([]);
    }

    let active = true;
    void (async () => {
      let shouldCheckSurvey = false;
      let didDispatchBootFinish = false;
      try {
        const currentPathnameRoute =
          typeof window !== 'undefined' ? parseAppRoute(window.location.pathname) : null;

        if (
          currentPathnameRoute?.kind === 'not-found' &&
          !isPotentialRecoveryPathname(window.location.pathname) &&
          recoveryProbeStatusRef.current === 'idle'
        ) {
          if (!active) return;
          pendingProtectedRouteRef.current = null;
          pendingServiceSlugRef.current = null;
          setBrowserEndpointPayload(null);
          setHttpStatusPage({ status: 404 });
          if (pendingInitialHydrationRef.current) {
            didDispatchBootFinish = true;
            void finishRouteBootLoading();
          }
          return;
        }

        if (currentPathnameRoute?.kind === 'api-endpoint') {
          const endpointSearch =
            typeof window !== 'undefined' ? window.location.search : '';
          const [workspaceSync, endpointRes] = await Promise.all([
            syncAccountWorkspaceFromServer(
              authUser,
              localOrgProfile,
              localServicesList,
            ),
            fetchBrowserEndpointResolution(
              currentPathnameRoute.slug,
              endpointSearch,
            ),
          ]);
          void workspaceSync;
          if (!active) return;
          pendingProtectedRouteRef.current = null;
          pendingServiceSlugRef.current = null;
          if (endpointRes.ok) {
            setHttpStatusPage(null);
            setBrowserEndpointPayload(endpointRes.data);
          } else {
            setBrowserEndpointPayload(null);
            setHttpStatusPage({
              status: endpointRes.status,
              suspendMessage: endpointRes.suspendMessage,
            });
          }
          if (pendingInitialHydrationRef.current) {
            didDispatchBootFinish = true;
            void finishRouteBootLoading();
          }
          return;
        }

        const normalizedEmailKey =
          authUser.email?.trim().toLowerCase() || authUser.id;
        shouldCheckSurvey =
          recoveryProbeStatusRef.current === 'idle' &&
          !isPotentialRecoveryPathname(window.location.pathname) &&
          checkedSurveyEmailRef.current !== normalizedEmailKey;
        if (shouldCheckSurvey && !pendingInitialHydrationRef.current) {
          setIsCheckingWelcomeSurvey(true);
        }

        const shouldCheckBackgroundJob = !activeJobIdRef.current;
        const [{ resolvedTier, planConfirmed, latestServices }, activeJob, surveyStatus] =
          await Promise.all([
            syncAccountWorkspaceFromServer(
              authUser,
              localOrgProfile,
              localServicesList,
            ),
            shouldCheckBackgroundJob
              ? fetchActiveMappingJob().catch(() => null)
              : Promise.resolve(null),
            shouldCheckSurvey
              ? fetchMyWelcomeSurveyStatusSafe()
              : Promise.resolve({ completed: true, checked: false }),
          ]);

        if (!active) return;

        if (!planConfirmed && !isPlanTierResolvedRef.current) {
          setBootSyncError(tRef.current.common.bootSyncError);
          return;
        }

        if (shouldCheckSurvey) {
          checkedSurveyEmailRef.current = normalizedEmailKey;
          if (isDevSurveyPreview) {
            setShowWelcomeSurvey(true);
          } else if (surveyStatus.checked && !surveyStatus.completed) {
            setShowWelcomeSurvey(true);
          } else {
            setShowWelcomeSurvey(false);
          }
        }

        if (planConfirmed && resolvedTier !== 'free') {
          if (pendingProtectedRouteRef.current?.kind === 'connect-server') {
            pendingProtectedRouteRef.current = null;
            applyRouteToState({ kind: 'connect-server' }, { services: latestServices });
          } else if (pendingProtectedRouteRef.current?.kind === 'sync-secret') {
            pendingProtectedRouteRef.current = null;
            applyRouteToState({ kind: 'sync-secret' }, { services: latestServices });
          }
        } else if (
          planConfirmed &&
          (pendingProtectedRouteRef.current?.kind === 'connect-server' ||
            currentPathnameRoute?.kind === 'connect-server' ||
            pendingProtectedRouteRef.current?.kind === 'sync-secret' ||
            currentPathnameRoute?.kind === 'sync-secret')
        ) {
          const isSyncSecretAttempt =
            pendingProtectedRouteRef.current?.kind === 'sync-secret' ||
            currentPathnameRoute?.kind === 'sync-secret';
          pendingProtectedRouteRef.current = null;
          setIsDesktopMenuOpen(false);
          setDesktopMenuView('menu');
          setIsMobileConnectServerOpen(false);
          setIsMobileSyncSecretOpen(false);
          pushRouteUrl({ kind: 'home' }, 'replace');
          setExtractError(
            isSyncSecretAttempt
              ? tRef.current.menu.syncSecretPremiumNotice
              : tRef.current.menu.connectServerPremiumNotice,
          );
        }

        if (
          planConfirmed &&
          (pendingProtectedRouteRef.current?.kind === 'cloud-api-instructions' ||
            currentPathnameRoute?.kind === 'cloud-api-instructions')
        ) {
          if (isPanelAdminRef.current) {
            if (pendingProtectedRouteRef.current?.kind === 'cloud-api-instructions') {
              pendingProtectedRouteRef.current = null;
              applyRouteToState(
                { kind: 'cloud-api-instructions' },
                { services: latestServices },
              );
            }
          } else {
            pendingProtectedRouteRef.current = null;
            applyRouteToState({ kind: 'cloud-api' }, { services: latestServices });
            pushRouteUrl({ kind: 'cloud-api' }, 'replace');
          }
        }

        if (
          planConfirmed &&
          ((pendingProtectedRouteRef.current?.kind === 'cloud-api-no-code' &&
            (pendingProtectedRouteRef.current.scope === 'text' ||
              pendingProtectedRouteRef.current.scope === 'vision')) ||
            (currentPathnameRoute?.kind === 'cloud-api-no-code' &&
              (currentPathnameRoute.scope === 'text' ||
                currentPathnameRoute.scope === 'vision')))
        ) {
          if (isPanelAdminRef.current) {
            if (
              pendingProtectedRouteRef.current?.kind === 'cloud-api-no-code' &&
              (pendingProtectedRouteRef.current.scope === 'text' ||
                pendingProtectedRouteRef.current.scope === 'vision')
            ) {
              const targetScope = pendingProtectedRouteRef.current.scope;
              pendingProtectedRouteRef.current = null;
              applyRouteToState(
                { kind: 'cloud-api-no-code', scope: targetScope },
                { services: latestServices },
              );
            }
          } else {
            pendingProtectedRouteRef.current = null;
            applyRouteToState(
              { kind: 'cloud-api-no-code' },
              { services: latestServices },
            );
            pushRouteUrl({ kind: 'cloud-api-no-code' }, 'replace');
          }
        }

        // Restore or resume any background mapping job BEFORE dismissing the boot loader
        if (activeJob && !activeJobIdRef.current) {
          try {
            const pendingTrackedId = readUnacknowledgedJobId(authUser.id);
            const isRunning =
              activeJob.status === 'queued' ||
              activeJob.status === 'uploading_r2' ||
              activeJob.status === 'running' ||
              activeJob.status === 'cooling_down';
            const shouldRestoreFinished =
              pendingTrackedId === activeJob.id &&
              (activeJob.status === 'completed' ||
                activeJob.status === 'failed_rolled_back');

            if (isRunning || shouldRestoreFinished) {
              hydrateStateFromQueueJob(activeJob);
              if (isRunning) {
                activeJobIdRef.current = activeJob.id;
                const controller = new AbortController();
                compressionAbortRef.current = controller;
                void monitorBackgroundMappingJob(
                  activeJob,
                  controller.signal,
                  authUser.id,
                );
              } else {
                await finalizeCompletedQueueJob(activeJob, authUser.id);
              }
            }
          } catch {
            // Ignore non-critical resume errors
          }
        }

        if (!active) return;

        const willShowWelcomeSurvey =
          shouldCheckSurvey &&
          (isDevSurveyPreview || (surveyStatus.checked && !surveyStatus.completed));

        if (pendingInitialHydrationRef.current) {
          const pendingRoute = pendingProtectedRouteRef.current;
          pendingProtectedRouteRef.current = null;
          const currentPath =
            typeof window !== 'undefined' ? window.location.pathname : '/';
          let bootTargetRoute: AppRoute = { kind: 'home' };
          if (
            isAuthCallbackPathname(currentPath) ||
            normalizePathname(currentPath) === '/login' ||
            normalizePathname(currentPath) === DASHBOARD_PATH
          ) {
            window.history.replaceState(null, '', '/');
            applyRouteToState({ kind: 'home' }, { services: latestServices });
            bootTargetRoute = { kind: 'home' };
          } else {
            const routeToApply =
              pendingRoute ??
              (currentPathnameRoute && currentPathnameRoute.kind !== 'home'
                ? currentPathnameRoute
                : null);

            const explicitSlug =
              routeToApply && 'slug' in routeToApply ? routeToApply.slug : undefined;

            if (
              explicitSlug &&
              !resolveServiceBySlug(explicitSlug, latestServices)
            ) {
              pendingServiceSlugRef.current = null;
              setBrowserEndpointPayload(null);
              setHttpStatusPage({
                status: 404,
              });
              bootTargetRoute = { kind: 'not-found' };
            } else if (
              routeToApply &&
              isProtectedAppRoute(routeToApply) &&
              ((routeToApply.kind !== 'connect-server' &&
                routeToApply.kind !== 'sync-secret') ||
                resolvedTier !== 'free')
            ) {
              if (
                routeToApply.kind === 'cloud-api-instructions' &&
                !isPanelAdminRef.current
              ) {
                const fallbackCloudApiRoute: AppRoute = { kind: 'cloud-api' };
                applyRouteToState(fallbackCloudApiRoute, { services: latestServices });
                pushRouteUrl(fallbackCloudApiRoute, 'replace');
                bootTargetRoute = fallbackCloudApiRoute;
              } else if (
                routeToApply.kind === 'cloud-api-no-code' &&
                (routeToApply.scope === 'text' ||
                  routeToApply.scope === 'vision') &&
                !isPanelAdminRef.current
              ) {
                const fallbackNoCodeRoute: AppRoute = { kind: 'cloud-api-no-code' };
                applyRouteToState(fallbackNoCodeRoute, { services: latestServices });
                pushRouteUrl(fallbackNoCodeRoute, 'replace');
                bootTargetRoute = fallbackNoCodeRoute;
              } else {
                applyRouteToState(routeToApply, { services: latestServices });
                bootTargetRoute = routeToApply;
              }
            } else if (routeToApply && !isProtectedAppRoute(routeToApply)) {
              applyRouteToState(routeToApply, { services: latestServices });
              bootTargetRoute = routeToApply;
            }
          }
          didDispatchBootFinish = true;
          void finishRouteBootLoading(bootTargetRoute, {
            isDesktop: isDesktopViewportRef.current,
            showLandingDashboard: false,
            showWelcomeSurvey: willShowWelcomeSurvey,
          });
        }
      } catch {
        // Ensure boot loader and survey gating always recover cleanly on unexpected failure
      } finally {
        if (active) {
          const canFinalizeBoot =
            !authUserRef.current || isPlanTierResolvedRef.current;
          if (!didDispatchBootFinish && pendingInitialHydrationRef.current && canFinalizeBoot) {
            const fallbackRoute =
              typeof window !== 'undefined'
                ? parseAppRoute(window.location.pathname)
                : ({ kind: 'home' } as AppRoute);
            void finishRouteBootLoading(fallbackRoute);
          }
          if (shouldCheckSurvey) {
            if (typeof window === 'undefined') {
              setIsCheckingWelcomeSurvey(false);
            } else {
              window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                  if (active) setIsCheckingWelcomeSurvey(false);
                });
              });
            }
          }
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [authUser?.id, bootRetryTick]);

  const applyQueueJobProgress = (job: MappingQueueJobClient) => {
    const nextUploadStatuses: Record<string, ImageUploadStatus> = {};
    const nextReceiveStatuses: Record<string, ImageReceiveStatus> = {};
    const nextMapStatuses: Record<string, ImageMapStatus> = {};
    const nextMappedResults: Record<string, MappedImageMetadata> = {};
    const nextCompressionResults: Record<string, CompressedImageMeta> = {};

    for (const item of job.items) {
      const fallbackUploadDone =
        !item.r2Deleted && Boolean(item.r2Key) && Boolean(item.imageUrl);
      const uStatus: ImageUploadStatus = item.r2Deleted
        ? 'error'
        : item.uploadStatus || (fallbackUploadDone ? 'done' : 'pending');
      const rStatus: ImageReceiveStatus = item.r2Deleted
        ? 'error'
        : item.receiveStatus || (item.imageUrl ? 'received' : 'waiting');

      nextUploadStatuses[item.clientItemId] = uStatus;
      nextReceiveStatuses[item.clientItemId] = rStatus;

      if (item.status === 'mapped' && item.mapped) {
        nextMapStatuses[item.clientItemId] = 'mapped';
        nextMappedResults[item.clientItemId] = item.mapped;
      } else if (item.status === 'failed') {
        nextMapStatuses[item.clientItemId] = 'error';
      } else if (item.status === 'processing') {
        nextMapStatuses[item.clientItemId] = 'mapping';
      } else {
        nextMapStatuses[item.clientItemId] = 'waiting';
      }

      if (!item.r2Deleted && item.imageUrl) {
        nextCompressionResults[item.clientItemId] = {
          url: item.imageUrl,
          cleanUrl: item.imageUrl,
          savedPercent: item.savedPercent,
          compressedBytes: item.compressedBytes,
        };
      }
    }

    setUploadStatuses((prev) => ({ ...prev, ...nextUploadStatuses }));
    setReceiveStatuses((prev) => ({ ...prev, ...nextReceiveStatuses }));
    setMapStatuses(nextMapStatuses);
    setMappedResults(nextMappedResults);
    setCompressionResults((prev) => ({
      ...prev,
      ...nextCompressionResults,
    }));

    setActiveJobStatus(job.status);
    setJobPlanBRolledBack(
      Boolean(job.planBRolledBack || job.status === 'failed_rolled_back'),
    );
    const isWholeBatchPolicyStopped = Boolean(
      job.policyBlocked &&
        (job.planBRolledBack ||
          job.status === 'failed_rolled_back' ||
          job.mappedCount === 0),
    );
    setJobPolicyBlocked(isWholeBatchPolicyStopped);
    setJobLifecycleNotice(job.policyReason || job.notice || null);

    if (
      job.status !== 'uploading_r2' ||
      job.planBRolledBack ||
      job.policyBlocked
    ) {
      setShowReceiveBox(true);
      setShowMapBox(true);
    }

    if (job.status === 'cooling_down' && job.cooldownUntil) {
      const secs = Math.max(
        1,
        Math.ceil((job.cooldownUntil - Date.now()) / 1000),
      );
      setBatchNotice(
        `Cola en segundo plano (${job.mappedCount}/${job.totalItems}): pausa de ${secs}s para evitar saturación 503...`,
      );
    } else if (job.status === 'queued') {
      const posLabel =
        typeof job.queuePosition === 'number' && job.queuePosition > 0
          ? `posición #${job.queuePosition}`
          : 'en turno';
      setBatchNotice(
        job.notice ||
          `En cola global (${posLabel}) · Tus imágenes ya están seguras en R2 y comenzarán automáticamente.`,
      );
    } else if (job.notice) {
      setBatchNotice(job.notice);
    } else if (job.status === 'running') {
      setBatchNotice(
        `Mapeando en segundo plano (${job.mappedCount}/${job.totalItems}) · Puedes salir y volver cuando quieras.`,
      );
    }
  };

  const hydrateStateFromQueueJob = (job: MappingQueueJobClient) => {
    const hydratedImages: CatalogImageItem[] = job.items.map((item, idx) => ({
      id: item.clientItemId,
      url: item.imageUrl || item.originalUrl || '',
      cleanUrl: item.imageUrl || item.originalUrl || '',
      sourcePageUrl: item.originalUrl,
      alt: item.mapped?.nombre || t.app.imageFallbackAlt(idx + 1),
    }));

    const compStatuses: Record<string, ImageCompressionStatus> = {};
    for (const item of job.items) {
      compStatuses[item.clientItemId] =
        item.r2Deleted || item.uploadStatus === 'error' ? 'error' : 'done';
    }

    setHasSearched(true);
    setIsReadOnlyReplay(false);
    setIsFileUploadFlow(true);
    setCatalogImages(hydratedImages);
    setCatalogVersion((prev) => prev + 1);
    setShowCompressionBox(true);
    setShowUploadBox(true);
    setShowReceiveBox(job.status !== 'uploading_r2');
    setShowMapBox(
      job.status === 'queued' ||
        job.status === 'running' ||
        job.status === 'cooling_down' ||
        job.status === 'completed' ||
        job.status === 'failed_rolled_back' ||
        job.status === 'cancelled',
    );
    setCompressionStatuses(compStatuses);
    applyQueueJobProgress(job);
  };

  const finalizeCompletedQueueJob = async (
    job: MappingQueueJobClient,
    userId: string,
    mintedCredentials?: {
      rawKey: string;
      keyPrefix: string;
      keyHash: string;
      endpointUrl: string;
    },
  ) => {
    activeJobIdRef.current = null;
    applyQueueJobProgress(job);

    if (job.status === 'failed_rolled_back' || job.planBRolledBack) {
      const isPolicy = Boolean(
        job.policyBlocked || job.items.some((i) => i.errorKind === 'policy'),
      );
      setJobPlanBRolledBack(true);
      setJobPolicyBlocked(isPolicy);
      const rollbackReason =
        job.policyReason ||
        job.notice ||
        'Plan B activado: el mapeo falló definitivamente y se eliminaron las imágenes de R2.';
      setJobLifecycleNotice(rollbackReason);
      setBatchNotice(rollbackReason);
      if (!hasHandledJobNotification(userId, job.id)) {
        markHandledJobNotification(userId, job.id);
        if (isPolicy) {
          addNotification(userId, {
            dedupeId: `job-reject:${job.id}`,
            category: 'service_rejected',
            emoji: '⚠️',
            title: tRef.current.notifications.serviceRejectedTitle,
            body: tRef.current.notifications.serviceRejectedBody(
              job.policyReason || undefined,
            ),
          });
        } else {
          addNotification(userId, {
            dedupeId: `job-err:${job.id}`,
            category: 'service_error',
            emoji: '🛠️',
            title: tRef.current.notifications.serviceErrorTitle,
            body: tRef.current.notifications.serviceErrorBody,
          });
        }
      }
      clearPendingJobTracking(userId, job.id);
      return;
    }

    const mappedItems = job.items
      .filter((item) => item.status === 'mapped' && item.mapped)
      .map((item) => ({
        ...item.mapped!,
        r2Key: item.r2Key,
        savedPercent: item.savedPercent,
      }));

    if (mappedItems.length === 0) {
      clearPendingJobTracking(userId, job.id);
      return;
    }

    const isAppendJob = Boolean(job.appendToExistingService);
    const existingLocalMatch = orgServicesRef.current.find(
      (srv) =>
        (job.serviceId && srv.id === job.serviceId) ||
        (srv.slug && srv.slug === job.serviceSlug),
    );

    const cachedCreds = readPendingJobCredentials(userId, job.id);
    const endpointUrl =
      mintedCredentials?.endpointUrl ||
      cachedCreds?.endpointUrl ||
      existingLocalMatch?.endpointUrl ||
      buildCoreServiceEndpointUrl(job.serviceSlug);
    const displayKey =
      (isAppendJob &&
      existingLocalMatch &&
      isRawCoreApiKey(existingLocalMatch.apiKey)
        ? existingLocalMatch.apiKey
        : null) ||
      mintedCredentials?.rawKey ||
      cachedCreds?.apiKey ||
      existingLocalMatch?.keyPrefix ||
      'sl_core_...';
    const keyPrefix =
      mintedCredentials?.keyPrefix ||
      cachedCreds?.keyPrefix ||
      existingLocalMatch?.keyPrefix ||
      '';

    const firstProductName =
      mappedItems[0]?.nombre?.trim() || t.common.productFallback;
    const defaultServiceName =
      (isAppendJob && existingLocalMatch?.name) ||
      job.serviceName?.trim() ||
      (/^(?:servicio|service|serviço)\s+/i.test(firstProductName)
        ? firstProductName
        : t.app.serviceDefaultPrefix(firstProductName));

    if (isRawCoreApiKey(displayKey)) {
      setActiveServiceCredentials({
        serviceName: defaultServiceName,
        apiKey: displayKey,
        endpointUrl,
        slug: job.serviceSlug,
      });
    }

    const survivingBatchItems = job.items.filter(
      (item) => !(item.status === 'failed' && item.r2Deleted),
    );

    const snapshotImages: CatalogImageItem[] = survivingBatchItems.map((item, idx) => ({
      id: item.clientItemId,
      url: item.imageUrl,
      cleanUrl: item.imageUrl,
      sourcePageUrl: item.originalUrl,
      alt: item.mapped?.nombre || t.app.imageFallbackAlt(idx + 1),
    }));

    const batchSnapshot: OrganizationServiceSnapshot = {
      images: snapshotImages,
      compressionStatuses: Object.fromEntries(
        survivingBatchItems.map((i) => [i.clientItemId, i.r2Deleted ? 'error' : 'done']),
      ),
      uploadStatuses: Object.fromEntries(
        survivingBatchItems.map((i) => [i.clientItemId, i.r2Deleted ? 'error' : 'done']),
      ),
      receiveStatuses: Object.fromEntries(
        survivingBatchItems.map((i) => [
          i.clientItemId,
          i.r2Deleted ? 'error' : 'received',
        ]),
      ),
      mapStatuses: Object.fromEntries(
        survivingBatchItems.map((i) => [
          i.clientItemId,
          i.status === 'mapped' ? 'mapped' : 'error',
        ]),
      ),
      mappedResults: Object.fromEntries(
        survivingBatchItems
          .filter((i) => i.status === 'mapped' && i.mapped)
          .map((i) => [i.clientItemId, i.mapped!]),
      ),
      compressionResults: Object.fromEntries(
        survivingBatchItems
          .filter((i) => !i.r2Deleted)
          .map((i) => [
            i.clientItemId,
            {
              url: i.imageUrl,
              cleanUrl: itemSafeUrl(i.imageUrl),
              savedPercent: i.savedPercent,
              compressedBytes: i.compressedBytes,
            },
          ]),
      ),
    };

    function itemSafeUrl(u: string) {
      return u;
    }

    const serviceSnapshot: OrganizationServiceSnapshot =
      isAppendJob && existingLocalMatch?.snapshot
        ? {
            images: [
              ...existingLocalMatch.snapshot.images,
              ...batchSnapshot.images,
            ],
            compressionStatuses: {
              ...existingLocalMatch.snapshot.compressionStatuses,
              ...batchSnapshot.compressionStatuses,
            },
            uploadStatuses: {
              ...existingLocalMatch.snapshot.uploadStatuses,
              ...batchSnapshot.uploadStatuses,
            },
            receiveStatuses: {
              ...existingLocalMatch.snapshot.receiveStatuses,
              ...batchSnapshot.receiveStatuses,
            },
            mapStatuses: {
              ...existingLocalMatch.snapshot.mapStatuses,
              ...batchSnapshot.mapStatuses,
            },
            mappedResults: {
              ...existingLocalMatch.snapshot.mappedResults,
              ...batchSnapshot.mappedResults,
            },
            compressionResults: {
              ...existingLocalMatch.snapshot.compressionResults,
              ...batchSnapshot.compressionResults,
            },
          }
        : batchSnapshot;

    let resolvedServiceId = job.serviceId;
    if (!isAppendJob && !resolvedServiceId && mintedCredentials) {
      const coreSave = await createCoreServiceInSupabase({
        publicSlug: job.serviceSlug,
        nombre: defaultServiceName,
        sourceType: job.sourceType,
        sourceUrl: job.sourceUrl,
        keyPrefix: mintedCredentials.keyPrefix,
        keyHash: mintedCredentials.keyHash,
        snapshotJson: serviceSnapshot,
        items: mappedItems,
      });
      if (coreSave.saved && coreSave.serviceId) {
        resolvedServiceId = coreSave.serviceId;
      }
    }

    const finalServiceId =
      resolvedServiceId || `srv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const newlyAddedProducts = mappedItems.map((item, idx) => ({
      id: `prod-${Date.now()}-${idx}`,
      nombre: item.nombre,
      categoria: item.categoria,
      subcategoria: item.subcategoria?.trim() || item.categoria,
      descripcion: item.descripcion,
      url: item.url,
    }));

    const combinedProducts =
      isAppendJob && existingLocalMatch
        ? [...(existingLocalMatch.products ?? []), ...newlyAddedProducts]
        : newlyAddedProducts;

    const updatedItemCount =
      isAppendJob && existingLocalMatch
        ? Math.max(
            combinedProducts.length,
            (job.existingItemCount ?? existingLocalMatch.itemCount) +
              mappedItems.length,
          )
        : mappedItems.length;

    const newService: OrganizationServiceItem = {
      id: finalServiceId,
      slug: job.serviceSlug,
      name: defaultServiceName,
      apiKey: displayKey,
      keyPrefix: keyPrefix || undefined,
      endpointUrl,
      isActive: true,
      requestsCount: existingLocalMatch?.requestsCount ?? 0,
      itemCount: updatedItemCount,
      createdAt: existingLocalMatch?.createdAt || job.createdAt || new Date().toISOString(),
      products: combinedProducts,
      snapshot: serviceSnapshot,
    };

    const priorCountBeforeAdd = orgServicesRef.current.filter(
      (srv) => srv.id !== finalServiceId && srv.slug !== job.serviceSlug,
    ).length;

    const nextServicesList =
      isAppendJob && existingLocalMatch
        ? orgServicesRef.current.map((srv) =>
            srv.id === finalServiceId || srv.slug === job.serviceSlug
              ? newService
              : srv,
          )
        : [
            newService,
            ...orgServicesRef.current.filter(
              (srv) => srv.id !== finalServiceId && srv.slug !== job.serviceSlug,
            ),
          ];
    orgServicesRef.current = nextServicesList;
    setOrgServices(nextServicesList);
    try {
      window.localStorage.setItem(
        `searchlink_services_${userId}`,
        JSON.stringify(nextServicesList),
      );
    } catch {
      // Ignore storage errors
    }

    if (!hasHandledJobNotification(userId, job.id)) {
      markHandledJobNotification(userId, job.id);
      if (isAppendJob) {
        addNotification(userId, {
          dedupeId: `job-updated:${job.id}`,
          category: 'service_created',
          emoji: '✨',
          title: tRef.current.notifications.serviceUpdatedTitle(defaultServiceName),
          body: tRef.current.notifications.serviceUpdatedBody(
            defaultServiceName,
            mappedItems.length,
            updatedItemCount,
          ),
        });
      } else {
        const firstSrvKey = `searchlink_notif_first_srv_${userId}`;
        let isFirstService = false;
        try {
          isFirstService =
            priorCountBeforeAdd === 0 &&
            window.localStorage.getItem(firstSrvKey) !== '1';
          if (isFirstService) {
            window.localStorage.setItem(firstSrvKey, '1');
          }
        } catch {
          isFirstService = priorCountBeforeAdd === 0;
        }

        if (isFirstService) {
          addNotification(userId, {
            dedupeId: `job-first:${job.id}`,
            category: 'service_first',
            emoji: '🎉',
            title: tRef.current.notifications.serviceFirstTitle(defaultServiceName),
            body: tRef.current.notifications.serviceFirstBody(
              defaultServiceName,
              mappedItems.length,
            ),
          });
        } else {
          addNotification(userId, {
            dedupeId: `job-created:${job.id}`,
            category: 'service_created',
            emoji: '✨',
            title: tRef.current.notifications.serviceCreatedTitle(defaultServiceName),
            body: tRef.current.notifications.serviceCreatedBody(
              defaultServiceName,
              mappedItems.length,
            ),
          });
        }
      }
    }

    if (mappedItems.length > 0 && accountPlanTierRef.current !== 'free') {
      void triggerAgencyAutoSyncIfMatched({
        userId,
        eventType: isAppendJob ? 'service.updated' : 'service.created',
        serviceId: finalServiceId,
        services: nextServicesList,
      });
    }

    if (!job.notice) {
      setBatchNotice(
        isAppendJob ? t.app.coreUpdatedNotice : t.app.coreSavedNotice,
      );
    }
    clearPendingJobTracking(userId, job.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
    }
  };

  const monitorBackgroundMappingJob = async (
    initialJob: MappingQueueJobClient,
    signal: AbortSignal,
    userId: string,
    mintedCredentials?: {
      rawKey: string;
      keyPrefix: string;
      keyHash: string;
      endpointUrl: string;
    },
  ) => {
    let latestJob = initialJob;
    applyQueueJobProgress(latestJob);

    while (
      !signal.aborted &&
      (latestJob.status === 'queued' ||
        latestJob.status === 'uploading_r2' ||
        latestJob.status === 'running' ||
        latestJob.status === 'cooling_down')
    ) {
      await new Promise<void>((resolve) => {
        jobPollTimerRef.current = window.setTimeout(() => {
          jobPollTimerRef.current = null;
          resolve();
        }, JOB_POLL_INTERVAL_MS);
      });

      if (signal.aborted) return;

      try {
        const fetched = await fetchMappingJobStatus(latestJob.id, signal);
        if (!fetched) break;
        latestJob = fetched;
        applyQueueJobProgress(latestJob);
      } catch {
        // Transient network hiccup while polling; keep retrying while Render continues
      }
    }

    if (signal.aborted) return;
    await finalizeCompletedQueueJob(latestJob, userId, mintedCredentials);
  };

  const handleSaveOrgProfile = (next: OrganizationProfile) => {
    setOrgProfile(next);
    const currentUser = authUserRef.current;
    if (currentUser) {
      try {
        window.localStorage.setItem(
          `searchlink_org_${currentUser.id}`,
          JSON.stringify(next),
        );
      } catch {
        // Ignore storage quota errors cleanly
      }
      void upsertUserOrganization(next);
    }
  };

  const notifyServiceEditedForAgencySync = (
    serviceId: string,
    updatedServices: OrganizationServiceItem[],
  ) => {
    const currentUser = authUserRef.current;
    if (!currentUser || accountPlanTierRef.current === 'free') return;
    void triggerAgencyAutoSyncIfMatched({
      userId: currentUser.id,
      eventType: 'service.updated',
      serviceId,
      services: updatedServices,
    });
  };

  const handleRenameService = (serviceId: string, nextName: string) => {
    const updated = orgServicesRef.current.map((srv) =>
      srv.id === serviceId ? { ...srv, name: nextName } : srv,
    );
    orgServicesRef.current = updated;
    setOrgServices(updated);
    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    void renameCoreServiceInSupabase(serviceId, nextName).finally(() => {
      notifyServiceEditedForAgencySync(serviceId, updated);
    });
  };

  const handleRotateServiceKey = async (
    serviceId: string,
  ): Promise<string | null> => {
    const minted = await generateCoreApiKey();
    const updated = orgServicesRef.current.map((srv) =>
      srv.id === serviceId
        ? { ...srv, apiKey: minted.rawKey, keyPrefix: minted.keyPrefix }
        : srv,
    );
    orgServicesRef.current = updated;
    setOrgServices(updated);
    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    setActiveServiceCredentials((prev) =>
      prev ? { ...prev, apiKey: minted.rawKey } : prev,
    );
    await rotateCoreServiceApiKeyInSupabase({
      serviceId,
      keyPrefix: minted.keyPrefix,
      keyHash: minted.keyHash,
    });
    return minted.rawKey;
  };

  const handleToggleServiceActive = async (
    serviceId: string,
    nextActive: boolean,
  ): Promise<void> => {
    const updated = orgServicesRef.current.map((srv) =>
      srv.id === serviceId ? { ...srv, isActive: nextActive } : srv,
    );
    orgServicesRef.current = updated;
    setOrgServices(updated);
    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    await toggleCoreServiceActiveInSupabase(serviceId, nextActive);
    notifyServiceEditedForAgencySync(serviceId, updated);
  };

  const handleDeleteService = async (serviceId: string): Promise<void> => {
    const deletedService = orgServicesRef.current.find(
      (srv) => srv.id === serviceId,
    );
    await requestDeleteCoreService(serviceId);

    const updated = orgServicesRef.current.filter((srv) => srv.id !== serviceId);
    orgServicesRef.current = updated;
    setOrgServices(updated);

    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage quota errors
      }
    }

    setSelectedStoreServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedSchemaServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedApiKeyServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedEndpointTestServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedTrafficServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedTrafficLimitServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedTrafficSecurityServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedImagesServiceId((prev) => (prev === serviceId ? null : prev));
    setSelectedEditServiceId((prev) => (prev === serviceId ? null : prev));
    setActiveChatServiceId((prev) => (prev === serviceId ? null : prev));
    if (deletedService) {
      setActiveServiceCredentials((prev) =>
        prev && prev.endpointUrl === deletedService.endpointUrl ? null : prev,
      );
    }

    if (
      authUserRef.current &&
      updated.length > 0 &&
      accountPlanTierRef.current !== 'free'
    ) {
      void triggerAgencyAutoSyncOnBulkToggle({
        userId: authUserRef.current.id,
        services: updated,
      });
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
    }
  };

  const handleProductImageUpdated = (event: ProductImageUpdatedEvent) => {
    const updated = orgServicesRef.current.map((srv) => {
      if (srv.id !== event.serviceId) return srv;

      const updatedProducts = srv.products?.map((prod, idx) => {
        const matches =
          prod.id === event.productId ||
          (event.productPosition !== null && idx === event.productPosition);
        if (!matches) return prod;
        return {
          ...prod,
          url: event.newImageUrl,
          nombre: event.mappedProduct?.nombre || prod.nombre,
          categoria: event.mappedProduct?.categoria || prod.categoria,
          subcategoria:
            event.mappedProduct?.subcategoria ||
            event.mappedProduct?.categoria ||
            prod.subcategoria ||
            prod.categoria,
          descripcion: event.mappedProduct?.descripcion || prod.descripcion,
        };
      });

      const updatedSnapshot = srv.snapshot
        ? {
            ...srv.snapshot,
            images: srv.snapshot.images.map((img, idx) => {
              const matches =
                img.id === event.productId ||
                (event.productPosition !== null && idx === event.productPosition);
              if (!matches) return img;
              return {
                ...img,
                url: event.newImageUrl,
                cleanUrl: event.newImageUrl,
                alt: event.mappedProduct?.nombre || img.alt,
              };
            }),
            mappedResults:
              event.mappedProduct && srv.snapshot.mappedResults
                ? {
                    ...srv.snapshot.mappedResults,
                    [event.productId]: {
                      ...(srv.snapshot.mappedResults[event.productId] ?? {}),
                      ...event.mappedProduct,
                      url: event.newImageUrl,
                    },
                  }
                : srv.snapshot.mappedResults,
          }
        : undefined;

      return {
        ...srv,
        products: updatedProducts,
        snapshot: updatedSnapshot,
      };
    });

    orgServicesRef.current = updated;
    setOrgServices(updated);

    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage quota errors
      }
      void pullAndIngestServerNotifications(authUserRef.current.id, tRef.current);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
    }
  };

  const handleProductImageDeleted = (event: ProductImageDeletedEvent) => {
    const updated = orgServicesRef.current.map((srv) => {
      if (srv.id !== event.serviceId) return srv;

      const updatedProducts = srv.products
        ? srv.products.filter((prod, idx) => {
            const matches =
              prod.id === event.productId ||
              (event.productPosition !== null && idx === event.productPosition);
            return !matches;
          })
        : undefined;

      const updatedSnapshot = srv.snapshot
        ? {
            ...srv.snapshot,
            images: srv.snapshot.images.filter((img, idx) => {
              const matches =
                img.id === event.productId ||
                (event.productPosition !== null && idx === event.productPosition);
              return !matches;
            }),
            mappedResults: srv.snapshot.mappedResults
              ? Object.fromEntries(
                  Object.entries(srv.snapshot.mappedResults).filter(
                    ([key]) => key !== event.productId,
                  ),
                )
              : srv.snapshot.mappedResults,
          }
        : undefined;

      const nextCount =
        typeof event.remainingCount === 'number'
          ? event.remainingCount
          : updatedProducts
            ? updatedProducts.length
            : Math.max(0, srv.itemCount - 1);

      return {
        ...srv,
        itemCount: nextCount,
        products: updatedProducts,
        snapshot: updatedSnapshot,
      };
    });

    orgServicesRef.current = updated;
    setOrgServices(updated);

    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage quota errors
      }
      void fetchAccountQuotaSummary().then((summary) => {
        if (!summary) return;
        setCarriedFreeImagesUsed(summary.carriedFreeImagesUsed);
        if (typeof summary.freeEditsUsed === 'number') {
          setFreeEditsUsed(summary.freeEditsUsed);
        }
        if (typeof summary.dailyEditsUsed === 'number') {
          setDailyEditsUsed(summary.dailyEditsUsed);
        }
      });
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
    }
  };

  const handleStartNewProduct = () => {
    extractAbortRef.current?.abort();
    cancelOngoingCompression();
    setIsDesktopMenuOpen(false);
    setDesktopMenuView('menu');
    setIsMobileMenuOpen(false);
    setIsMobileNotificationsOpen(false);
    setIsMobileQuotaOpen(false);
    setIsMobileInstructionsOpen(false);
    setIsMobileCloudApiOpen(false);
    setIsMobileAccountModalOpen(false);
    setIsMobileLanguageModalOpen(false);
    setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
    setIsMobileAdvancedSettingsOpen(false);
    setIsMobilePanelOpen(false);
    setMobilePanelSubView('organization');
    setSelectedStoreServiceId(null);
    setSelectedSchemaServiceId(null);
    setSelectedApiKeyServiceId(null);
    setSelectedEndpointTestServiceId(null);
    setSelectedTrafficServiceId(null);
    setSelectedTrafficLimitServiceId(null);
    setSelectedTrafficSecurityServiceId(null);
    setSelectedImagesServiceId(null);
    setSelectedEditServiceId(null);
    setActiveChatServiceId(null);
    pushRouteUrl({ kind: 'home' });
    setIsExtracting(false);
    setPendingDomainBatch(null);
    setExtractError(
      isFreeServiceLimitReached(authUserRef.current)
        ? getServiceLimitErrorText()
        : null,
    );
    setBatchNotice(null);
    setUrl('');
    setHasSearched(false);
    setIsFileUploadFlow(false);
    setIsReadOnlyReplay(false);
    setShowCompressionBox(false);
    setShowUploadBox(false);
    setShowReceiveBox(false);
    setShowMapBox(false);
    setCompressionStatuses({});
    setUploadStatuses({});
    setReceiveStatuses({});
    setMapStatuses({});
    setMappedResults({});
    setCompressionResults({});
    setActiveJobStatus(null);
    setJobPlanBRolledBack(false);
    setJobPolicyBlocked(false);
    setJobLifecycleNotice(null);
    setActiveServiceCredentials(null);
    setCatalogImages(CATALOG_SAMPLE_IMAGES);
    setCatalogVersion((prev) => prev + 1);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
  };

  const buildFallbackServiceSnapshot = (
    service: OrganizationServiceItem,
  ): OrganizationServiceSnapshot => {
    const products = service.products ?? [];
    const images: CatalogImageItem[] = products.map((prod, idx) => ({
      id: prod.id || `replay-${service.id}-${idx}`,
      url: prod.url,
      cleanUrl: prod.url,
      alt: prod.nombre || `${t.common.productFallback} ${idx + 1}`,
    }));

    const nextCompressionStatuses: Record<string, ImageCompressionStatus> = {};
    const nextUploadStatuses: Record<string, ImageUploadStatus> = {};
    const nextReceiveStatuses: Record<string, ImageReceiveStatus> = {};
    const nextMapStatuses: Record<string, ImageMapStatus> = {};
    const nextMappedResults: Record<string, MappedImageMetadata> = {};
    const nextCompressionResults: Record<string, CompressedImageMeta> = {};

    products.forEach((prod, idx) => {
      const item = images[idx];
      nextCompressionStatuses[item.id] = 'done';
      nextUploadStatuses[item.id] = 'done';
      nextReceiveStatuses[item.id] = 'received';
      nextMapStatuses[item.id] = 'mapped';
      nextMappedResults[item.id] = {
        nombre: prod.nombre,
        categoria: prod.categoria,
        subcategoria: prod.subcategoria || prod.categoria,
        descripcion: prod.descripcion,
        url: prod.url,
      };
      nextCompressionResults[item.id] = {
        url: prod.url,
        cleanUrl: prod.url,
        savedPercent: 0,
        compressedBytes: 0,
      };
    });

    return {
      images,
      compressionStatuses: nextCompressionStatuses,
      uploadStatuses: nextUploadStatuses,
      receiveStatuses: nextReceiveStatuses,
      mapStatuses: nextMapStatuses,
      mappedResults: nextMappedResults,
      compressionResults: nextCompressionResults,
    };
  };

  const handleViewServiceHistory = (service: OrganizationServiceItem) => {
    extractAbortRef.current?.abort();
    cancelOngoingCompression();

    const snapshot =
      service.snapshot && service.snapshot.images.length > 0
        ? service.snapshot
        : buildFallbackServiceSnapshot(service);

    setIsDesktopMenuOpen(false);
    setDesktopMenuView('menu');
    setIsMobileMenuOpen(false);
    setIsMobileNotificationsOpen(false);
    setIsMobileCloudApiOpen(false);
    setIsMobileAccountModalOpen(false);
    setIsMobileLanguageModalOpen(false);
    setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
    setIsMobileAdvancedSettingsOpen(false);
    setIsMobilePanelOpen(false);
    setMobilePanelSubView('organization');
    setSelectedStoreServiceId(null);
    setSelectedSchemaServiceId(null);
    setActiveChatServiceId(null);
    pushRouteUrl({ kind: 'home' });
    setIsExtracting(false);
    setPendingDomainBatch(null);
    setExtractError(null);
    setBatchNotice(null);
    setIsReadOnlyReplay(true);
    setHasSearched(true);
    setIsFileUploadFlow(true);
    setShowCompressionBox(true);
    setShowUploadBox(true);
    setShowReceiveBox(true);
    setShowMapBox(true);
    setCompressionStatuses(snapshot.compressionStatuses);
    setUploadStatuses(snapshot.uploadStatuses);
    setReceiveStatuses(snapshot.receiveStatuses);
    setMapStatuses(snapshot.mapStatuses);
    setMappedResults(snapshot.mappedResults);
    setCompressionResults(snapshot.compressionResults);
    setActiveServiceCredentials({
      serviceName: service.name,
      apiKey: isRawCoreApiKey(service.apiKey)
        ? service.apiKey
        : service.keyPrefix || service.apiKey,
      endpointUrl: service.endpointUrl,
      slug: service.slug,
    });
    setCatalogImages(
      snapshot.images.length > 0 ? snapshot.images : CATALOG_SAMPLE_IMAGES,
    );
    setCatalogVersion((prev) => prev + 1);
  };

  const pushRouteUrl = (route: AppRoute, mode: 'push' | 'replace' = 'push') => {
    if (typeof window === 'undefined') return;
    if (isAuthCallbackPathname(window.location.pathname)) return;
    const targetPath = buildAppRoutePath(route);
    if (normalizePathname(window.location.pathname) === normalizePathname(targetPath)) {
      return;
    }
    if (mode === 'replace') {
      window.history.replaceState(null, '', targetPath);
    } else {
      window.history.pushState(null, '', targetPath);
    }
  };

  const resolveServiceBySlug = (
    slug: string | undefined,
    servicesList: OrganizationServiceItem[],
  ): OrganizationServiceItem | null => {
    if (servicesList.length === 0) return null;
    if (slug) {
      const targetSlug = slug.toLowerCase();
      const matched = servicesList.find(
        (srv) =>
          (srv.slug ?? '').toLowerCase() === targetSlug ||
          srv.id.toLowerCase() === targetSlug,
      );
      return matched ?? null;
    }
    return servicesList[0] ?? null;
  };

  const applyRouteToState = (
    route: AppRoute,
    options?: { isDesktop?: boolean; services?: OrganizationServiceItem[] },
  ) => {
    const isDesktop = options?.isDesktop ?? isDesktopViewportRef.current;
    const servicesList = options?.services ?? orgServicesRef.current;

    if (route.kind === 'not-found') {
      setIsDesktopMenuOpen(false);
      setIsMobileMenuOpen(false);
      setIsImageBankOpen(false);
      setIsImageBankSavedView(false);
      setActiveChatServiceId(null);
      setIsPlansRoute(false);
      setActivePlanDetailId(null);
      setIsDashboardRoute(false);
      setActiveDocRoute(null);
      setBrowserEndpointPayload(null);
      setHttpStatusPage({ status: 404 });
      return;
    }

    if (route.kind === 'api-endpoint') {
      return;
    }

    setHttpStatusPage(null);
    setBrowserEndpointPayload(null);

    if (route.kind === 'doc') {
      setIsDesktopMenuOpen(false);
      setIsMobileMenuOpen(false);
      setIsMobileCloudApiOpen(false);
      setIsImageBankOpen(false);
      setIsImageBankSavedView(false);
      setActiveChatServiceId(null);
      setIsPlansRoute(false);
      setActivePlanDetailId(null);
      setIsDashboardRoute(false);
      setActiveDocRoute(route.docId);
      return;
    }

    setActiveDocRoute(null);

    if (route.kind === 'plans') {
      setIsAuthOpen(false);
      setIsDesktopMenuOpen(false);
      setDesktopMenuView('menu');
      setIsMobileMenuOpen(false);
      setIsMobileNotificationsOpen(false);
      setIsMobileQuotaOpen(false);
      setIsMobileInstructionsOpen(false);
      setIsMobileCloudApiOpen(false);
      setIsMobileAccountModalOpen(false);
      setIsMobileLanguageModalOpen(false);
      setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
      setIsMobileAdvancedSettingsOpen(false);
      setIsMobilePanelOpen(false);
      setIsImageBankOpen(false);
      setIsImageBankSavedView(false);
      setActiveChatServiceId(null);
      setIsDashboardRoute(false);
      setActivePlanDetailId(null);
      setIsPlansRoute(true);
      return;
    }

    if (route.kind === 'plan-detail') {
      setIsAuthOpen(false);
      setIsDesktopMenuOpen(false);
      setDesktopMenuView('menu');
      setIsMobileMenuOpen(false);
      setIsMobileNotificationsOpen(false);
      setIsMobileQuotaOpen(false);
      setIsMobileInstructionsOpen(false);
      setIsMobileCloudApiOpen(false);
      setIsMobileAccountModalOpen(false);
      setIsMobileLanguageModalOpen(false);
      setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
      setIsMobileAdvancedSettingsOpen(false);
      setIsMobilePanelOpen(false);
      setIsImageBankOpen(false);
      setIsImageBankSavedView(false);
      setActiveChatServiceId(null);
      setIsDashboardRoute(false);
      setIsPlansRoute(false);
      setActivePlanDetailId(route.planId);
      return;
    }

    setIsPlansRoute(false);
    setActivePlanDetailId(null);

    if (route.kind === 'dashboard') {
      if (authUserRef.current) {
        if (
          typeof window !== 'undefined' &&
          normalizePathname(window.location.pathname) === DASHBOARD_PATH
        ) {
          window.history.replaceState(null, '', '/');
        }
        setIsAuthOpen(false);
        setActiveChatServiceId(null);
        setIsDesktopMenuOpen(false);
        setDesktopMenuView('menu');
        setIsMobileMenuOpen(false);
        setIsMobileNotificationsOpen(false);
        setIsMobileQuotaOpen(false);
        setIsMobileInstructionsOpen(false);
        setIsMobileCloudApiOpen(false);
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(false);
        setIsImageBankOpen(false);
        setIsImageBankSavedView(false);
        setIsDashboardRoute(false);
        return;
      }
      setIsAuthOpen(false);
      setActiveChatServiceId(null);
      setIsDesktopMenuOpen(false);
      setDesktopMenuView('menu');
      setIsMobileMenuOpen(false);
      setIsMobileNotificationsOpen(false);
      setIsMobileQuotaOpen(false);
      setIsMobileInstructionsOpen(false);
      setIsMobileCloudApiOpen(false);
      setIsMobileAccountModalOpen(false);
      setIsMobileLanguageModalOpen(false);
      setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
      setIsMobileAdvancedSettingsOpen(false);
      setIsMobilePanelOpen(false);
      setIsImageBankOpen(false);
      setIsImageBankSavedView(false);
      setIsDashboardRoute(true);
      return;
    }

    if (route.kind === 'image-bank') {
      setIsAuthOpen(false);
      setActiveChatServiceId(null);
      setIsDesktopMenuOpen(false);
      setDesktopMenuView('menu');
      setIsMobileMenuOpen(false);
      setIsMobileNotificationsOpen(false);
      setIsMobileQuotaOpen(false);
      setIsMobileInstructionsOpen(false);
      setIsMobileCloudApiOpen(false);
      setIsMobileAccountModalOpen(false);
      setIsMobileLanguageModalOpen(false);
      setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
      setIsMobileAdvancedSettingsOpen(false);
      setIsMobilePanelOpen(false);
      setIsDashboardRoute(false);
      setIsImageBankOpen(true);
      return;
    }

    setIsImageBankOpen(false);
    setIsImageBankSavedView(false);

    if (route.kind === 'login') {
      setActiveChatServiceId(null);
      if (!authUserRef.current) {
        const fromDashboardState =
          authReturnToDashboardRef.current ||
          (typeof window !== 'undefined' &&
            Boolean((window.history.state as { fromDashboard?: boolean } | null)?.fromDashboard));
        setIsDashboardRoute(
          shouldShowLandingDashboard({
            routeKind: 'login',
            isAuthenticated: false,
            hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
            fromDashboard: fromDashboardState,
          }),
        );
        setIsAuthOpen(true);
      } else {
        setIsDashboardRoute(false);
        setIsAuthOpen(false);
      }
      return;
    }

    if (route.kind === 'home') {
      setIsAuthOpen(false);
      setActiveChatServiceId(null);
      setIsDesktopMenuOpen(false);
      setDesktopMenuView('menu');
      setIsMobileMenuOpen(false);
      setIsMobileNotificationsOpen(false);
      setIsMobileQuotaOpen(false);
      setIsMobileInstructionsOpen(false);
      setIsMobileCloudApiOpen(false);
      setIsMobileAccountModalOpen(false);
      setIsMobileLanguageModalOpen(false);
      setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
      setIsMobileAdvancedSettingsOpen(false);
      setIsMobilePanelOpen(false);
      setMobilePanelSubView('organization');
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      setIsDashboardRoute(
        shouldShowLandingDashboard({
          routeKind: 'home',
          isAuthenticated: Boolean(authUserRef.current),
          hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
        }),
      );
      return;
    }

    setIsDashboardRoute(false);

    // Protected application routes
    setIsAuthOpen(false);
    setIsMobileMenuOpen(false);

    if (route.kind === 'search-ia') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setActiveChatServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'search-ia', slug: route.slug };
      }
      return;
    }

    setActiveChatServiceId(null);
    if (!isCloudApiRouteKind(route.kind)) {
      setIsMobileCloudApiOpen(false);
    }

    if (route.kind === 'store') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedStoreServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'store', slug: route.slug };
        setSelectedStoreServiceId(null);
      }
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('store');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('store');
      }
      return;
    }

    if (route.kind === 'schema') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedSchemaServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'schema', slug: route.slug };
        setSelectedSchemaServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('schema');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('organization');
      }
      return;
    }

    if (route.kind === 'api-key') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedApiKeyServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'api-key', slug: route.slug };
        setSelectedApiKeyServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('api-key');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('api-key');
      }
      return;
    }

    if (route.kind === 'endpoint-test') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedEndpointTestServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'endpoint-test', slug: route.slug };
        setSelectedEndpointTestServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('endpoint-test');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('endpoint-test');
      }
      return;
    }

    if (route.kind === 'traffic') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedTrafficServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'traffic', slug: route.slug };
        setSelectedTrafficServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('traffic');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('traffic');
      }
      return;
    }

    if (route.kind === 'traffic-limit') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedTrafficLimitServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'traffic-limit', slug: route.slug };
        setSelectedTrafficLimitServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('traffic-limit');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('traffic-limit');
      }
      return;
    }

    if (route.kind === 'traffic-security') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedTrafficSecurityServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = {
          kind: 'traffic-security',
          slug: route.slug,
        };
        setSelectedTrafficSecurityServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('traffic-security');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('traffic-security');
      }
      return;
    }

    if (route.kind === 'traffic-filter') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedTrafficFilterServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'traffic-filter', slug: route.slug };
        setSelectedTrafficFilterServiceId(null);
      }
      setTrafficFilterPeriod(route.period);
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('traffic-filter');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('traffic-filter');
      }
      return;
    }

    if (route.kind === 'traffic-suspend') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedTrafficSuspendServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'traffic-suspend', slug: route.slug };
        setSelectedTrafficSuspendServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('traffic-suspend');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('traffic-suspend');
      }
      return;
    }

    if (route.kind === 'service-images') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedImagesServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'service-images', slug: route.slug };
        setSelectedImagesServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedEditServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('service-images');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('service-images');
      }
      return;
    }

    if (route.kind === 'service-edit') {
      const matched = resolveServiceBySlug(route.slug, servicesList);
      if (matched) {
        pendingServiceSlugRef.current = null;
        setSelectedEditServiceId(matched.id);
      } else {
        pendingServiceSlugRef.current = { kind: 'service-edit', slug: route.slug };
        setSelectedEditServiceId(null);
      }
      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView('service-edit');
      } else {
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(true);
        setMobilePanelSubView('service-edit');
      }
      return;
    }

    if (route.kind === 'connect-server' || route.kind === 'sync-secret') {
      if (!isPlanTierResolvedRef.current) {
        pendingProtectedRouteRef.current = route;
        return;
      }
      if (accountPlanTierRef.current === 'free') {
        pendingProtectedRouteRef.current = null;
        setIsDesktopMenuOpen(false);
        setDesktopMenuView('menu');
        setIsMobileNotificationsOpen(false);
        setIsMobileQuotaOpen(false);
        setIsMobileInstructionsOpen(false);
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
        setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(false);
        setExtractError(
          route.kind === 'sync-secret'
            ? tRef.current.menu.syncSecretPremiumNotice
            : tRef.current.menu.connectServerPremiumNotice,
        );
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', '/');
        }
        return;
      }
    }

    if (isCloudApiRouteKind(route.kind)) {
      if (route.kind === 'cloud-api-instructions') {
        if (!isPlanTierResolvedRef.current) {
          pendingProtectedRouteRef.current = route;
          return;
        }
        if (!isPanelAdminRef.current) {
          pendingProtectedRouteRef.current = null;
          if (typeof window !== 'undefined') {
            window.history.replaceState(
              null,
              '',
              buildAppRoutePath({ kind: 'cloud-api' }),
            );
          }
          if (isDesktop) {
            setIsDesktopMenuOpen(true);
            setDesktopMenuView('cloud-api');
          } else {
            setIsMobileNotificationsOpen(false);
            setIsMobileQuotaOpen(false);
            setIsMobileInstructionsOpen(false);
            setIsMobileAccountModalOpen(false);
            setIsMobileAdvancedSettingsOpen(false);
            setIsMobilePanelOpen(false);
            setIsMobileConnectServerOpen(false);
            setIsMobileSyncSecretOpen(false);
            setIsMobileLanguageModalOpen(false);
            setMobileCloudApiSubView('key');
            setIsMobileCloudApiOpen(true);
          }
          return;
        }
      }

      if (route.kind === 'cloud-api-no-code') {
        let requestedScope: CloudApiSchemaScope = route.scope ?? 'all';
        if (requestedScope === 'text' || requestedScope === 'vision') {
          if (!isPlanTierResolvedRef.current) {
            pendingProtectedRouteRef.current = route;
            return;
          }
          if (!isPanelAdminRef.current) {
            pendingProtectedRouteRef.current = null;
            requestedScope = 'all';
            if (typeof window !== 'undefined') {
              window.history.replaceState(
                null,
                '',
                buildAppRoutePath({ kind: 'cloud-api-no-code' }),
              );
            }
          }
        }
        setCloudApiNoCodeScope(requestedScope);
      }

      setSelectedStoreServiceId(null);
      setSelectedSchemaServiceId(null);
      setSelectedApiKeyServiceId(null);
      setSelectedEndpointTestServiceId(null);
      setSelectedTrafficServiceId(null);
      setSelectedTrafficLimitServiceId(null);
      setSelectedTrafficSecurityServiceId(null);
      setSelectedTrafficFilterServiceId(null);
      setSelectedTrafficSuspendServiceId(null);
      setSelectedImagesServiceId(null);
      setSelectedEditServiceId(null);
      setMobilePanelSubView('organization');

      if (isDesktop) {
        setIsDesktopMenuOpen(true);
        setDesktopMenuView(route.kind);
        return;
      }

      setIsMobileNotificationsOpen(false);
      setIsMobileQuotaOpen(false);
      setIsMobileInstructionsOpen(false);
      setIsMobileAccountModalOpen(false);
      setIsMobileAdvancedSettingsOpen(false);
      setIsMobilePanelOpen(false);
      setIsMobileConnectServerOpen(false);
      setIsMobileSyncSecretOpen(false);
      setIsMobileLanguageModalOpen(false);
      setMobileCloudApiSubView(cloudApiSubViewFromRouteKind(route.kind));
      setIsMobileCloudApiOpen(true);
      return;
    }

    // notifications | google-account | advanced-settings | organization | quota | connect-server | language
    setSelectedStoreServiceId(null);
    setSelectedSchemaServiceId(null);
    setSelectedApiKeyServiceId(null);
    setSelectedEndpointTestServiceId(null);
    setSelectedTrafficServiceId(null);
    setSelectedTrafficLimitServiceId(null);
    setSelectedTrafficSecurityServiceId(null);
    setSelectedTrafficFilterServiceId(null);
    setSelectedTrafficSuspendServiceId(null);
    setSelectedImagesServiceId(null);
    setSelectedEditServiceId(null);
    setMobilePanelSubView('organization');

    if (isDesktop) {
      setIsDesktopMenuOpen(true);
      setDesktopMenuView(route.kind);
      return;
    }

    setIsMobileNotificationsOpen(route.kind === 'notifications');
    setIsMobileQuotaOpen(route.kind === 'quota');
    setIsMobileInstructionsOpen(route.kind === 'instructions');
    setIsMobileCloudApiOpen(false);
    setIsMobileAccountModalOpen(route.kind === 'google-account');
    setIsMobileAdvancedSettingsOpen(route.kind === 'advanced-settings');
    setIsMobilePanelOpen(route.kind === 'organization');
    setIsMobileConnectServerOpen(route.kind === 'connect-server');
    setIsMobileSyncSecretOpen(route.kind === 'sync-secret');
    setIsMobileLanguageModalOpen(route.kind === 'language');
  };

  const isProtectedWorkspaceCurrentlyOpen = (): boolean =>
    Boolean(
      (isDesktopMenuOpen && desktopMenuView !== 'menu') ||
        isMobilePanelOpen ||
        isMobileNotificationsOpen ||
        isMobileQuotaOpen ||
        isMobileInstructionsOpen ||
        isMobileCloudApiOpen ||
        isMobileAccountModalOpen ||
        isMobileLanguageModalOpen ||
        isMobileConnectServerOpen ||
        isMobileSyncSecretOpen ||
        isMobileAdvancedSettingsOpen ||
        activeChatServiceId,
    );

  const navigateWithWorkspaceRefresh = (
    route: AppRoute,
    mode: 'push' | 'replace' = 'push',
  ) => {
    const currentUser = authUserRef.current;
    if (!currentUser || !isProtectedAppRoute(route)) {
      applyRouteToState(route);
      pushRouteUrl(route, mode);
      return;
    }

    const seq = ++interfaceNavSeqRef.current;
    setCloudLoaderPlacement(
      resolveNavigationLoaderPlacement(route.kind, currentUser.id),
    );
    setIsInterfaceTransitionLoading(true);
    setIsMobileMenuOpen(false);
    pushRouteUrl(route, mode);

    void Promise.all([
      syncAccountWorkspaceFromServer(currentUser),
      preloadRouteModule(route, { isDesktop: isDesktopViewportRef.current }),
    ])
      .then(([{ resolvedTier, planConfirmed, latestServices }]) => {
        if (seq !== interfaceNavSeqRef.current) return;
        if (
          (route.kind === 'connect-server' || route.kind === 'sync-secret') &&
          planConfirmed &&
          resolvedTier === 'free'
        ) {
          applyRouteToState(route, { services: latestServices });
          pushRouteUrl({ kind: 'home' }, 'replace');
          return;
        }
        applyRouteToState(route, { services: latestServices });
      })
      .finally(() => {
        finishInterfaceTransitionLoading(seq);
      });
  };

  const navigateToAppRoute = (
    route: AppRoute,
    mode: 'push' | 'replace' = 'push',
  ) => {
    if (
      authUserRef.current &&
      isProtectedAppRoute(route) &&
      (!isPlanTierResolvedRef.current || !isProtectedWorkspaceCurrentlyOpen())
    ) {
      navigateWithWorkspaceRefresh(route, mode);
      return;
    }

    if (
      (route.kind === 'connect-server' || route.kind === 'sync-secret') &&
      accountPlanTierRef.current === 'free'
    ) {
      applyRouteToState(route);
      pushRouteUrl({ kind: 'home' }, 'replace');
      return;
    }

    const nextLandingDashboard =
      route.kind === 'home'
        ? shouldShowLandingDashboard({
            routeKind: 'home',
            isAuthenticated: Boolean(authUserRef.current),
            hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
          })
        : route.kind === 'dashboard'
          ? !authUserRef.current
          : false;

    const leavingFullScreenPage = Boolean(
      isPlansRoute ||
        activePlanDetailId ||
        activeDocRoute ||
        isDashboardRoute ||
        httpStatusPage ||
        browserEndpointPayload !== null,
    );

    if (route.kind !== 'home' && !isProtectedAppRoute(route)) {
      triggerBriefInterfaceLoader(
        () => {
          applyRouteToState(route);
          pushRouteUrl(route, mode);
        },
        200,
        resolveNavigationLoaderPlacement(route.kind, authUserRef.current?.id),
        () =>
          preloadRouteModule(route, {
            isDesktop: isDesktopViewportRef.current,
            showLandingDashboard: nextLandingDashboard,
          }),
      );
      return;
    }

    if (route.kind === 'home' && leavingFullScreenPage) {
      triggerBriefInterfaceLoader(
        () => {
          applyRouteToState(route);
          pushRouteUrl(route, mode);
        },
        180,
        'full',
        () =>
          preloadRouteModule(route, {
            isDesktop: isDesktopViewportRef.current,
            showLandingDashboard: nextLandingDashboard,
          }),
      );
      return;
    }

    if (route.kind !== 'home' && isDesktopViewportRef.current) {
      triggerBriefInterfaceLoader(
        () => {
          applyRouteToState(route);
          pushRouteUrl(route, mode);
        },
        180,
        resolveNavigationLoaderPlacement(route.kind, authUserRef.current?.id),
        () =>
          preloadRouteModule(route, {
            isDesktop: isDesktopViewportRef.current,
          }),
      );
      return;
    }

    applyRouteToState(route);
    pushRouteUrl(route, mode);
  };

  const getUnderlyingRouteWithoutChat = (): AppRoute => {
    if (isDesktopViewportRef.current) {
      if (!isDesktopMenuOpen || desktopMenuView === 'menu') return { kind: 'home' };
      if (desktopMenuView === 'store') {
        const srv = orgServicesRef.current.find((s) => s.id === selectedStoreServiceId);
        return { kind: 'store', slug: srv?.slug };
      }
      if (desktopMenuView === 'schema') {
        const srv = orgServicesRef.current.find((s) => s.id === selectedSchemaServiceId);
        return { kind: 'schema', slug: srv?.slug };
      }
      if (desktopMenuView === 'api-key') {
        const srv = orgServicesRef.current.find((s) => s.id === selectedApiKeyServiceId);
        return { kind: 'api-key', slug: srv?.slug };
      }
      if (desktopMenuView === 'endpoint-test') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedEndpointTestServiceId,
        );
        return { kind: 'endpoint-test', slug: srv?.slug };
      }
      if (desktopMenuView === 'traffic') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficServiceId,
        );
        return { kind: 'traffic', slug: srv?.slug };
      }
      if (desktopMenuView === 'traffic-limit') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficLimitServiceId,
        );
        return { kind: 'traffic-limit', slug: srv?.slug };
      }
      if (desktopMenuView === 'traffic-security') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficSecurityServiceId,
        );
        return { kind: 'traffic-security', slug: srv?.slug };
      }
      if (desktopMenuView === 'traffic-filter') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficFilterServiceId,
        );
        return { kind: 'traffic-filter', period: trafficFilterPeriod, slug: srv?.slug };
      }
      if (desktopMenuView === 'traffic-suspend') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficSuspendServiceId,
        );
        return { kind: 'traffic-suspend', slug: srv?.slug };
      }
      if (desktopMenuView === 'service-images') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedImagesServiceId,
        );
        return { kind: 'service-images', slug: srv?.slug };
      }
      if (desktopMenuView === 'service-edit') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedEditServiceId,
        );
        return { kind: 'service-edit', slug: srv?.slug };
      }
      if (desktopMenuView === 'cloud-api-no-code') {
        return cloudApiNoCodeScope === 'all'
          ? { kind: 'cloud-api-no-code' }
          : { kind: 'cloud-api-no-code', scope: cloudApiNoCodeScope };
      }
      return { kind: desktopMenuView };
    }
    if (isMobilePanelOpen) {
      if (selectedSchemaServiceId) {
        const srv = orgServicesRef.current.find((s) => s.id === selectedSchemaServiceId);
        return { kind: 'schema', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'store') {
        const srv = orgServicesRef.current.find((s) => s.id === selectedStoreServiceId);
        return { kind: 'store', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'api-key') {
        const srv = orgServicesRef.current.find((s) => s.id === selectedApiKeyServiceId);
        return { kind: 'api-key', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'endpoint-test') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedEndpointTestServiceId,
        );
        return { kind: 'endpoint-test', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'traffic') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficServiceId,
        );
        return { kind: 'traffic', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'traffic-limit') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficLimitServiceId,
        );
        return { kind: 'traffic-limit', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'traffic-security') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficSecurityServiceId,
        );
        return { kind: 'traffic-security', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'traffic-filter') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficFilterServiceId,
        );
        return { kind: 'traffic-filter', period: trafficFilterPeriod, slug: srv?.slug };
      }
      if (mobilePanelSubView === 'traffic-suspend') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedTrafficSuspendServiceId,
        );
        return { kind: 'traffic-suspend', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'service-images') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedImagesServiceId,
        );
        return { kind: 'service-images', slug: srv?.slug };
      }
      if (mobilePanelSubView === 'service-edit') {
        const srv = orgServicesRef.current.find(
          (s) => s.id === selectedEditServiceId,
        );
        return { kind: 'service-edit', slug: srv?.slug };
      }
      return { kind: 'organization' };
    }
    if (isMobileNotificationsOpen) return { kind: 'notifications' };
    if (isMobileQuotaOpen) return { kind: 'quota' };
    if (isMobileInstructionsOpen) return { kind: 'instructions' };
    if (isMobileCloudApiOpen) {
      const cloudKind = cloudApiRouteKindFromSubView(mobileCloudApiSubView);
      if (cloudKind === 'cloud-api-no-code') {
        return cloudApiNoCodeScope === 'all'
          ? { kind: 'cloud-api-no-code' }
          : { kind: 'cloud-api-no-code', scope: cloudApiNoCodeScope };
      }
      return { kind: cloudKind };
    }
    if (isMobileConnectServerOpen) return { kind: 'connect-server' };
    if (isMobileSyncSecretOpen) return { kind: 'sync-secret' };
    if (isMobileAdvancedSettingsOpen) return { kind: 'advanced-settings' };
    if (isMobileAccountModalOpen) return { kind: 'google-account' };
    if (isMobileLanguageModalOpen) return { kind: 'language' };
    return { kind: 'home' };
  };

  const handleOpenServiceChat = (service: OrganizationServiceItem) => {
    pendingServiceSlugRef.current = null;
    setActiveChatServiceId(service.id);
    pushRouteUrl({ kind: 'search-ia', slug: service.slug }, 'push');
  };

  const handleCloseServiceChat = () => {
    setActiveChatServiceId(null);
    pushRouteUrl(getUnderlyingRouteWithoutChat(), 'push');
  };

  const openAuthFlow = () => {
    if (authUserRef.current) return;
    if (recoveryProbeStatusRef.current === 'active') {
      setShouldMountAuthDrawer(true);
      setIsAuthOpen(true);
      return;
    }
    const currentPath =
      typeof window !== 'undefined' ? normalizePathname(window.location.pathname) : '/';
    if (currentPath !== LOGIN_PATH) {
      authReturnToDashboardRef.current = currentPath === DASHBOARD_PATH;
    }
    setIsImageBankOpen(false);
    setIsImageBankSavedView(false);
    if (typeof window !== 'undefined' && currentPath !== LOGIN_PATH) {
      window.history.pushState(
        { authRoute: true, fromDashboard: authReturnToDashboardRef.current },
        '',
        LOGIN_PATH,
      );
    }
    setIsAuthOpen(true);
  };

  const closeImageBank = () => {
    imageBankAbortRef.current?.abort();
    setImageBankTurnstilePrompt(null);
    setIsImageBankOpen(false);
    setIsImageBankSavedView(false);
    if (typeof window !== 'undefined' && isImageBankPathname(window.location.pathname)) {
      window.history.pushState(null, '', '/');
    }
  };

  const handleImageBankQueryChange = (next: string) => {
    setImageBankQuery(next);
    if (imageBankTurnstilePrompt) setImageBankTurnstilePrompt(null);
  };

  const executeImageBankSearch = async (
    clean: string,
    turnstileToken?: string | null,
  ) => {
    imageBankAbortRef.current?.abort();
    const controller = new AbortController();
    imageBankAbortRef.current = controller;

    setIsImageBankSearching(true);
    setImageBankError(null);
    setShowImageBankCooldownNotice(false);

    try {
      const result = await searchImageBank(clean, controller.signal, turnstileToken);
      if (controller.signal.aborted) return;
      setImageBankResults(result.items);
      setHasSearchedImageBank(true);
      const cooldownSec = result.cooldownSeconds ?? 180;
      setImageBankCooldownUntilMs(Date.now() + cooldownSec * 1000);
      setImageBankTurnstilePrompt(null);
      if (authUserRef.current) {
        setImageBankUserVerified(true);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof ImageBankClientError && err.turnstileRequired) {
        if (authUserRef.current) {
          setImageBankUserVerified(false);
        }
        setImageBankTurnstilePrompt((prev) => ({
          kind: 'search',
          query: clean,
          error: err.botDetected
            ? err.message || t.imageBank.turnstileBotDetectedError
            : null,
          resetKey: (prev?.resetKey ?? 0) + 1,
          verifying: false,
        }));
        return;
      }
      setImageBankTurnstilePrompt(null);
      if (err instanceof ImageBankClientError && err.ipBlocked) {
        setImageBankGuestIpBlocked(true);
        setShowImageBankCooldownNotice(false);
        return;
      }
      if (err instanceof ImageBankClientError && err.rateLimited) {
        const retrySec = err.retryAfterSeconds ?? 180;
        setImageBankCooldownUntilMs(Date.now() + retrySec * 1000);
        setImageBankCooldownRemainingSec(retrySec);
        setShowImageBankCooldownNotice(true);
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : t.imageBank.searchErrorFallback;
      setImageBankError(message);
    } finally {
      if (!controller.signal.aborted) {
        setIsImageBankSearching(false);
      }
    }
  };

  const handleImageBankSearch = async () => {
    const clean = imageBankQuery.trim();
    if (!clean) return;

    if (!authUserRef.current && imageBankGuestIpBlocked) {
      return;
    }

    const remainingMs = imageBankCooldownUntilMs - Date.now();
    if (remainingMs > 0) {
      setImageBankCooldownRemainingSec(Math.ceil(remainingMs / 1000));
      setShowImageBankCooldownNotice(true);
      return;
    }

    const requiresTurnstile = Boolean(
      imageBankTurnstileConfig.enabled &&
        imageBankTurnstileConfig.siteKey &&
        (!authUserRef.current || !imageBankUserVerified),
    );
    if (requiresTurnstile) {
      setImageBankError(null);
      setImageBankTurnstilePrompt((prev) => ({
        kind: 'search',
        query: clean,
        error: null,
        resetKey: (prev?.resetKey ?? 0) + 1,
        verifying: false,
      }));
      return;
    }

    await executeImageBankSearch(clean);
  };

  const handleImageBankTurnstileToken = (token: string) => {
    const pending = imageBankTurnstilePrompt;
    if (!pending) return;
    setImageBankTurnstilePrompt((prev) =>
      prev ? { ...prev, verifying: true, error: null } : null,
    );
    void executeImageBankSearch(pending.query, token);
  };

  const handleImageBankTurnstileWidgetError = () => {
    setImageBankTurnstilePrompt((prev) =>
      prev
        ? {
            ...prev,
            verifying: false,
            error: t.imageBank.turnstileBotDetectedError,
          }
        : null,
    );
  };

  const handleImageBankTurnstileRetry = () => {
    setImageBankTurnstilePrompt((prev) =>
      prev
        ? {
            ...prev,
            error: null,
            verifying: false,
            resetKey: prev.resetKey + 1,
          }
        : null,
    );
  };

  const handleImageBankTurnstileCancel = () => {
    setImageBankTurnstilePrompt(null);
  };

  const handleToggleSaveImageBankItem = (item: ImageBankImageItem) => {
    setSavedImageBankItems((prev) => {
      const exists = prev.some((entry) => entry.id === item.id);
      const next = exists
        ? prev.filter((entry) => entry.id !== item.id)
        : [item, ...prev];
      saveImageBankItems(next);
      return next;
    });
  };

  const handleRemoveSavedImageBankItem = (id: string) => {
    setSavedImageBankItems((prev) => {
      const next = prev.filter((entry) => entry.id !== id);
      saveImageBankItems(next);
      return next;
    });
  };

  const handleToggleImageBank = () => {
    const next = !isImageBankOpen;
    if (!next) {
      imageBankAbortRef.current?.abort();
      setIsImageBankSavedView(false);
      if (typeof window !== 'undefined' && isImageBankPathname(window.location.pathname)) {
        window.history.pushState(null, '', '/');
      }
      setIsImageBankOpen(false);
      return;
    }

    triggerBriefInterfaceLoader(
      () => {
        if (isDesktopViewport) {
          setIsDesktopMenuOpen(false);
          setDesktopMenuView('menu');
          setIsAuthOpen(false);
        }
        if (typeof window !== 'undefined' && !isImageBankPathname(window.location.pathname)) {
          window.history.pushState({ imageBankRoute: true }, '', IMAGE_BANK_PATH);
        }
        setIsImageBankOpen(true);
      },
      200,
      resolveNavigationLoaderPlacement('image-bank', authUserRef.current?.id),
      () =>
        preloadRouteModule(
          { kind: 'image-bank' },
          { isDesktop: isDesktopViewportRef.current },
        ),
    );
  };

  const closeAuthFlow = () => {
    setIsAuthOpen(false);
    if (recoveryProbeStatusRef.current !== 'idle') {
      return;
    }
    const returnDashboard = authReturnToDashboardRef.current;
    authReturnToDashboardRef.current = false;
    if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) === LOGIN_PATH) {
      const targetPath = activePlanDetailId
        ? getCanonicalPlanDetailPath(activePlanDetailId)
        : isPlansRoute
          ? PLANS_PATH
          : returnDashboard
            ? DASHBOARD_PATH
            : '/';
      window.history.replaceState(null, '', targetPath);
    }
    if (activePlanDetailId || isPlansRoute) {
      setIsDashboardRoute(false);
      return;
    }
    setIsDashboardRoute(
      shouldShowLandingDashboard({
        routeKind: returnDashboard ? 'dashboard' : 'home',
        isAuthenticated: Boolean(authUserRef.current),
        hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
      }),
    );
  };

  const openDocumentationRoute = (
    docId: LegalDocId,
    options?:
      | boolean
      | {
          fromAuth?: boolean;
          fromPlans?: boolean;
          fromPlanDetail?: PlanCardId | null;
          fromDashboard?: boolean;
        },
  ) => {
    const fromAuth = typeof options === 'boolean' ? options : Boolean(options?.fromAuth);
    const fromPlans = typeof options === 'object' ? Boolean(options?.fromPlans) : false;
    const fromPlanDetail =
      typeof options === 'object' ? (options?.fromPlanDetail ?? null) : null;
    const isExplicitDashboardPath =
      typeof window !== 'undefined' &&
      normalizePathname(window.location.pathname) === DASHBOARD_PATH;
    const fromDashboard =
      typeof options === 'object' && typeof options?.fromDashboard === 'boolean'
        ? options.fromDashboard && isExplicitDashboardPath
        : isExplicitDashboardPath;
    triggerBriefInterfaceLoader(
      () => {
        setIsDesktopMenuOpen(false);
        setDesktopMenuView('menu');
        setIsMobileMenuOpen(false);
        setIsMobileNotificationsOpen(false);
        setIsMobileQuotaOpen(false);
        setIsMobileInstructionsOpen(false);
        setIsMobileCloudApiOpen(false);
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
        setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(false);
        docReturnToAuthRef.current = fromAuth;
        docReturnToPlansRef.current = fromPlans;
        docReturnToPlanDetailRef.current = fromPlanDetail;
        docReturnToDashboardRef.current = fromDashboard;
        if (!fromAuth) {
          setIsAuthOpen(false);
        }
        setIsPlansRoute(false);
        setActivePlanDetailId(null);
        const targetPath = buildAppRoutePath({ kind: 'doc', docId });
        if (
          typeof window !== 'undefined' &&
          resolveLegalDocRouteFromPathname(window.location.pathname) !== docId
        ) {
          window.history.pushState(
            { docRoute: docId, fromAuth, fromPlans, fromPlanDetail, fromDashboard },
            '',
            targetPath,
          );
        }
        setActiveDocRoute(docId);
      },
      200,
      'full',
      () => preloadRouteModule({ kind: 'doc', docId }),
    );
  };

  const closeDocumentationRoute = () => {
    const returnToAuth = docReturnToAuthRef.current && !authUserRef.current;
    const returnToPlans = docReturnToPlansRef.current;
    const returnToPlanDetail = docReturnToPlanDetailRef.current;
    const returnToDashboard = docReturnToDashboardRef.current;
    docReturnToAuthRef.current = false;
    docReturnToPlansRef.current = false;
    docReturnToPlanDetailRef.current = null;
    docReturnToDashboardRef.current = false;

    const showLanding = shouldShowLandingDashboard({
      routeKind: returnToDashboard ? 'dashboard' : 'home',
      isAuthenticated: Boolean(authUserRef.current),
      hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
    });

    const preloadTarget = returnToPlanDetail
      ? () => preloadRouteModule({ kind: 'plan-detail', planId: returnToPlanDetail })
      : returnToPlans
        ? () => preloadRouteModule({ kind: 'plans' })
        : returnToAuth
          ? () =>
              preloadRouteModule(
                { kind: 'login' },
                { showLandingDashboard: showLanding },
              )
          : () =>
              preloadRouteModule(
                { kind: returnToDashboard ? 'dashboard' : 'home' },
                {
                  isDesktop: isDesktopViewportRef.current,
                  showLandingDashboard: showLanding,
                },
              );

    triggerBriefInterfaceLoader(
      () => {
        setActiveDocRoute(null);
        if (returnToPlanDetail) {
          const targetPath = getCanonicalPlanDetailPath(returnToPlanDetail);
          if (
            typeof window !== 'undefined' &&
            resolvePlanDetailRouteFromPathname(window.location.pathname) !== returnToPlanDetail
          ) {
            window.history.pushState({ planDetailRoute: returnToPlanDetail }, '', targetPath);
          }
          setActivePlanDetailId(returnToPlanDetail);
          return;
        }
        if (returnToPlans) {
          if (
            typeof window !== 'undefined' &&
            !resolvePlansRouteFromPathname(window.location.pathname)
          ) {
            window.history.pushState({ plansRoute: true }, '', PLANS_PATH);
          }
          setIsPlansRoute(true);
          return;
        }
        if (typeof window !== 'undefined' && resolveLegalDocRouteFromPathname(window.location.pathname)) {
          if (returnToAuth) {
            window.history.pushState({ authRoute: true, fromDashboard: returnToDashboard }, '', LOGIN_PATH);
          } else {
            window.history.pushState(null, '', returnToDashboard ? DASHBOARD_PATH : '/');
          }
        }
        setIsDashboardRoute(showLanding);
        if (returnToAuth) {
          setIsAuthOpen(true);
        }
      },
      180,
      'full',
      preloadTarget,
    );
  };

  const openPlansRoute = (fromDashboardOverride?: boolean) => {
    const isExplicitDashboardPath =
      typeof window !== 'undefined' &&
      normalizePathname(window.location.pathname) === DASHBOARD_PATH;
    const fromDashboard =
      typeof fromDashboardOverride === 'boolean'
        ? fromDashboardOverride && isExplicitDashboardPath
        : isExplicitDashboardPath;
    triggerBriefInterfaceLoader(
      () => {
        setIsDesktopMenuOpen(false);
        setDesktopMenuView('menu');
        setIsMobileMenuOpen(false);
        setIsMobileNotificationsOpen(false);
        setIsMobileQuotaOpen(false);
        setIsMobileInstructionsOpen(false);
        setIsMobileCloudApiOpen(false);
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
        setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(false);
        setIsAuthOpen(false);
        docReturnToAuthRef.current = false;
        docReturnToPlansRef.current = false;
        docReturnToPlanDetailRef.current = null;
        docReturnToDashboardRef.current = false;
        plansReturnToDashboardRef.current = fromDashboard;
        setActiveDocRoute(null);
        setActivePlanDetailId(null);
        if (
          typeof window !== 'undefined' &&
          !resolvePlansRouteFromPathname(window.location.pathname)
        ) {
          window.history.pushState({ plansRoute: true, fromDashboard }, '', PLANS_PATH);
        }
        setIsPlansRoute(true);
      },
      200,
      'full',
      () => preloadRouteModule({ kind: 'plans' }),
    );
  };

  const closePlansRoute = () => {
    const returnToDashboard = plansReturnToDashboardRef.current;
    plansReturnToDashboardRef.current = false;
    const targetRouteKind = returnToDashboard ? 'dashboard' : 'home';
    const showLanding = shouldShowLandingDashboard({
      routeKind: targetRouteKind,
      isAuthenticated: Boolean(authUserRef.current),
      hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
    });
    triggerBriefInterfaceLoader(
      () => {
        setIsPlansRoute(false);
        setActivePlanDetailId(null);
        if (
          typeof window !== 'undefined' &&
          resolvePlansRouteFromPathname(window.location.pathname)
        ) {
          window.history.pushState(null, '', returnToDashboard ? DASHBOARD_PATH : '/');
        }
        setIsDashboardRoute(showLanding);
      },
      180,
      'full',
      () =>
        preloadRouteModule(
          { kind: targetRouteKind },
          {
            isDesktop: isDesktopViewportRef.current,
            showLandingDashboard: showLanding,
          },
        ),
    );
  };

  const openPlanDetailRoute = (
    planId: PlanCardId,
    options?: { autoRenew?: boolean },
  ) => {
    if (typeof options?.autoRenew === 'boolean') {
      handleChangePlanAutoRenew(options.autoRenew);
    }
    const isExplicitDashboardPath =
      typeof window !== 'undefined' &&
      normalizePathname(window.location.pathname) === DASHBOARD_PATH;
    triggerBriefInterfaceLoader(
      () => {
        setIsDesktopMenuOpen(false);
        setDesktopMenuView('menu');
        setIsMobileMenuOpen(false);
        setIsMobileNotificationsOpen(false);
        setIsMobileQuotaOpen(false);
        setIsMobileInstructionsOpen(false);
        setIsMobileCloudApiOpen(false);
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
        setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(false);
        setIsAuthOpen(false);
        docReturnToAuthRef.current = false;
        docReturnToPlansRef.current = false;
        docReturnToPlanDetailRef.current = null;
        docReturnToDashboardRef.current = false;
        if (isExplicitDashboardPath) {
          plansReturnToDashboardRef.current = true;
        }
        setActiveDocRoute(null);
        setIsPlansRoute(false);
        const targetPath = getCanonicalPlanDetailPath(planId);
        if (
          typeof window !== 'undefined' &&
          resolvePlanDetailRouteFromPathname(window.location.pathname) !== planId
        ) {
          window.history.pushState({ planDetailRoute: planId }, '', targetPath);
        }
        setActivePlanDetailId(planId);
      },
      200,
      'full',
      () => preloadRouteModule({ kind: 'plan-detail', planId }),
    );
  };

  const closePlanDetailRoute = () => {
    triggerBriefInterfaceLoader(
      () => {
        docReturnToAuthRef.current = false;
        docReturnToPlansRef.current = false;
        docReturnToPlanDetailRef.current = null;
        setActiveDocRoute(null);
        setActivePlanDetailId(null);
        if (
          typeof window !== 'undefined' &&
          !resolvePlansRouteFromPathname(window.location.pathname)
        ) {
          window.history.pushState({ plansRoute: true }, '', PLANS_PATH);
        }
        setIsPlansRoute(true);
      },
      200,
      'full',
      () => preloadRouteModule({ kind: 'plans' }),
    );
  };

  useEffect(() => {
    if (authUser && pendingServiceSlugRef.current && orgServices.length > 0) {
      const pending = pendingServiceSlugRef.current;
      pendingServiceSlugRef.current = null;
      const matched = resolveServiceBySlug(pending.slug, orgServices);
      if (matched) {
        if (pending.kind === 'store') {
          setSelectedStoreServiceId(matched.id);
        } else if (pending.kind === 'schema') {
          setSelectedSchemaServiceId(matched.id);
        } else if (pending.kind === 'api-key') {
          setSelectedApiKeyServiceId(matched.id);
        } else if (pending.kind === 'endpoint-test') {
          setSelectedEndpointTestServiceId(matched.id);
        } else if (pending.kind === 'traffic') {
          setSelectedTrafficServiceId(matched.id);
        } else if (pending.kind === 'traffic-limit') {
          setSelectedTrafficLimitServiceId(matched.id);
        } else if (pending.kind === 'traffic-security') {
          setSelectedTrafficSecurityServiceId(matched.id);
        } else if (pending.kind === 'traffic-filter') {
          setSelectedTrafficFilterServiceId(matched.id);
        } else if (pending.kind === 'traffic-suspend') {
          setSelectedTrafficSuspendServiceId(matched.id);
        } else if (pending.kind === 'service-images') {
          setSelectedImagesServiceId(matched.id);
        } else if (pending.kind === 'service-edit') {
          setSelectedEditServiceId(matched.id);
        } else if (pending.kind === 'search-ia') {
          setActiveChatServiceId(matched.id);
        }
      }
    }
  }, [authUser, orgServices]);

  useEffect(() => {
    const handleUnauthenticatedBoot = async () => {
      const currentRoute =
        typeof window !== 'undefined'
          ? parseAppRoute(window.location.pathname)
          : { kind: 'home' as const };

      if (currentRoute.kind === 'not-found') {
        pendingProtectedRouteRef.current = null;
        pendingServiceSlugRef.current = null;
        setBrowserEndpointPayload(null);
        if (
          recoveryProbeStatusRef.current === 'idle' &&
          !isPotentialRecoveryPathname(window.location.pathname)
        ) {
          setHttpStatusPage({ status: 404 });
        }
        void finishRouteBootLoading({ kind: 'not-found' });
        return;
      }

      if (currentRoute.kind === 'api-endpoint') {
        pendingProtectedRouteRef.current = null;
        pendingServiceSlugRef.current = null;
        const endpointSearch =
          typeof window !== 'undefined' ? window.location.search : '';
        const res = await fetchBrowserEndpointResolution(
          currentRoute.slug,
          endpointSearch,
        );
        if (res.ok) {
          setHttpStatusPage(null);
          setBrowserEndpointPayload(res.data);
        } else {
          setBrowserEndpointPayload(null);
          setHttpStatusPage({
            status: res.status,
            suspendMessage: res.suspendMessage,
          });
        }
        void finishRouteBootLoading();
        return;
      }

      let effectiveBootRoute: AppRoute = currentRoute;
      if (pendingProtectedRouteRef.current) {
        pendingProtectedRouteRef.current = null;
        effectiveBootRoute = { kind: 'login' };
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', LOGIN_PATH);
        }
        setIsDashboardRoute(
          shouldShowLandingDashboard({
            routeKind: 'login',
            isAuthenticated: false,
            hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
          }),
        );
        setIsAuthOpen(true);
      } else if (
        typeof window !== 'undefined' &&
        isAuthCallbackPathname(window.location.pathname)
      ) {
        effectiveBootRoute = { kind: 'home' };
        window.history.replaceState(null, '', '/');
      }
      const hasPendingOAuthHash =
        typeof window !== 'undefined' &&
        (window.location.hash.includes('access_token=') ||
          window.location.search.includes('code='));
      if (!hasPendingOAuthHash) {
        const showLanding = shouldShowLandingDashboard({
          routeKind: effectiveBootRoute.kind,
          isAuthenticated: false,
          hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
          fromDashboard:
            effectiveBootRoute.kind === 'login' &&
            typeof window !== 'undefined' &&
            Boolean(
              (window.history.state as { fromDashboard?: boolean } | null)?.fromDashboard,
            ),
        });
        void finishRouteBootLoading(effectiveBootRoute, {
          isDesktop: isDesktopViewportRef.current,
          showLandingDashboard: showLanding,
        });
      }
    };

    if (!supabase) {
      authResolvedRef.current = true;
      setIsAuthResolved(true);
      void handleUnauthenticatedBoot();
      return;
    }
    const supabaseClient = supabase;
    let active = true;
    const directGooglePromise =
      typeof window !== 'undefined' && hasPendingDirectGoogleCallbackInUrl()
        ? (() => {
            const pendingSearch = window.location.search;
            const pendingHash = window.location.hash;
            window.history.replaceState(null, '', '/');
            return completeDirectGoogleOAuthFromUrlParams(
              pendingSearch,
              pendingHash,
              supabaseClient,
            );
          })()
        : null;

    let initialAuthHandled = false;
    const resolveInitialSessionFallbackTimer = window.setTimeout(() => {
      if (!active || initialAuthHandled) return;
      initialAuthHandled = true;
      authResolvedRef.current = true;
      setIsAuthResolved(true);
      void handleUnauthenticatedBoot();
    }, 4500);

    void supabaseClient.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active || initialAuthHandled) return;
        initialAuthHandled = true;
        window.clearTimeout(resolveInitialSessionFallbackTimer);
        if (!data.session?.user && directGooglePromise) {
          const directRes = await directGooglePromise;
          if (!active) return;
          if (directRes.handled && directRes.ok) {
            const refreshed = await supabaseClient.auth.getSession();
            if (!active) return;
            if (refreshed.data.session?.user) {
              authResolvedRef.current = true;
              setIsAuthResolved(true);
              const refreshedUser = refreshed.data.session.user;
              authUserRef.current = refreshedUser;
              setAuthUser(refreshedUser);
              markAccountCreatedInBrowser();
              setIsDashboardRoute(false);
              setIsAuthOpen(false);
              setExternalAuthError(null);
              return;
            }
          } else if (directRes.handled && !directRes.ok) {
            authResolvedRef.current = true;
            setIsAuthResolved(true);
            setExternalAuthError(directRes.error);
            setIsAuthOpen(true);
            finishRouteBootLoading();
            return;
          }
        }

        authResolvedRef.current = true;
        setIsAuthResolved(true);
        const sessionUser = data.session?.user ?? null;
        authUserRef.current = sessionUser;
        setAuthUser(sessionUser);
        if (sessionUser) {
          markAccountCreatedInBrowser();
          setIsDashboardRoute(false);
          setIsAuthOpen(false);
          setExternalAuthError(null);
          const pendingRoute = pendingProtectedRouteRef.current;
          if (pendingRoute) {
            if (!pendingInitialHydrationRef.current) {
              pendingProtectedRouteRef.current = null;
              applyRouteToState(pendingRoute);
            }
          } else if (
            normalizePathname(window.location.pathname) === '/login' ||
            normalizePathname(window.location.pathname) === DASHBOARD_PATH ||
            isAuthCallbackPathname(window.location.pathname)
          ) {
            if (!pendingInitialHydrationRef.current) {
              window.history.replaceState(null, '', '/');
            }
          }
        } else {
          const currentRoute =
            typeof window !== 'undefined'
              ? parseAppRoute(window.location.pathname)
              : { kind: 'home' as const };
          setIsDashboardRoute(
            shouldShowLandingDashboard({
              routeKind: currentRoute.kind,
              isAuthenticated: false,
              hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
              fromDashboard:
                currentRoute.kind === 'login' &&
                typeof window !== 'undefined' &&
                Boolean((window.history.state as { fromDashboard?: boolean } | null)?.fromDashboard),
            }),
          );
          void handleUnauthenticatedBoot();
        }
      })
      .catch(() => {
        if (!active || initialAuthHandled) return;
        initialAuthHandled = true;
        window.clearTimeout(resolveInitialSessionFallbackTimer);
        authResolvedRef.current = true;
        setIsAuthResolved(true);
        void handleUnauthenticatedBoot();
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      authUserRef.current = nextUser;
      setAuthUser(nextUser);
      if (nextUser) {
        markAccountCreatedInBrowser();
        setIsDashboardRoute(false);
        const nextEmailKey = nextUser.email?.trim().toLowerCase() || nextUser.id;
        const currentRouteCheck = parseAppRoute(window.location.pathname);
        if (
          !pendingInitialHydrationRef.current &&
          recoveryProbeStatusRef.current === 'idle' &&
          !isPotentialRecoveryPathname(window.location.pathname) &&
          checkedSurveyEmailRef.current !== nextEmailKey &&
          currentRouteCheck.kind !== 'api-endpoint' &&
          currentRouteCheck.kind !== 'not-found'
        ) {
          setIsCheckingWelcomeSurvey(true);
        }
        setIsAuthOpen(false);
        const pendingRoute = pendingProtectedRouteRef.current;
        if (pendingRoute) {
          if (!pendingInitialHydrationRef.current) {
            pendingProtectedRouteRef.current = null;
            applyRouteToState(pendingRoute);
          }
        } else {
          const currentRoute = parseAppRoute(window.location.pathname);
          if (isProtectedAppRoute(currentRoute)) {
            if (!pendingInitialHydrationRef.current) {
              applyRouteToState(currentRoute);
            }
          } else if (
            normalizePathname(window.location.pathname) === '/login' ||
            normalizePathname(window.location.pathname) === DASHBOARD_PATH ||
            isAuthCallbackPathname(window.location.pathname)
          ) {
            if (!pendingInitialHydrationRef.current) {
              window.history.replaceState(null, '', '/');
            }
          }
        }
      } else {
        setShowWelcomeSurvey(isDevSurveyPreview);
        setIsCheckingWelcomeSurvey(false);
        if (event !== 'INITIAL_SESSION' && !pendingInitialHydrationRef.current) {
          setIsRouteBootLoading(false);
          setIsInterfaceTransitionLoading(false);
        }
        if (event === 'SIGNED_OUT') {
          clearAccountCreatedInBrowser();
          if (recoveryProbeStatusRef.current === 'idle') {
            setIsDashboardRoute(true);
          }
        }
        setIsDesktopMenuOpen(false);
        setDesktopMenuView('menu');
        setIsMobileMenuOpen(false);
        setIsMobileNotificationsOpen(false);
        setIsMobileCloudApiOpen(false);
        setIsMobileAccountModalOpen(false);
        setIsMobileLanguageModalOpen(false);
        setIsMobileConnectServerOpen(false);
        setIsMobileSyncSecretOpen(false);
        setIsMobileAdvancedSettingsOpen(false);
        setIsMobilePanelOpen(false);
        setMobilePanelSubView('organization');
        setSelectedStoreServiceId(null);
        setSelectedSchemaServiceId(null);
        setSelectedImagesServiceId(null);
        setSelectedEditServiceId(null);
        setActiveChatServiceId(null);
        if (authResolvedRef.current && isProtectedAppRoute(parseAppRoute(window.location.pathname))) {
          window.history.replaceState(null, '', '/');
        }
      }
    });

    return () => {
      active = false;
      window.clearTimeout(resolveInitialSessionFallbackTimer);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = parseAppRoute(window.location.pathname);

      if (nextRoute.kind === 'not-found') {
        const candidatePath = window.location.pathname;
        if (isPotentialRecoveryPathname(candidatePath)) {
          recoveryProbeStatusRef.current = 'checking';
          setRecoveryProbeStatus('checking');
          void verifyPanelRecoveryRouteRequest({ pathname: candidatePath }).then(
            (res) => {
              if (res.ok && res.matched) {
                if (res.recoveryToken) {
                  storePanelRecoveryToken(res.recoveryToken);
                }
                recoveryProbeStatusRef.current = 'active';
                setRecoveryProbeStatus('active');
                setHttpStatusPage(null);
                setIsDashboardRoute(false);
              } else {
                clearStoredPanelRecoveryToken();
                recoveryProbeStatusRef.current = 'idle';
                setRecoveryProbeStatus('idle');
                applyRouteToState(nextRoute);
              }
            },
          );
          return;
        }
        triggerBriefInterfaceLoader(() => {
          applyRouteToState(nextRoute);
        });
        return;
      }

      if (nextRoute.kind === 'api-endpoint') {
        const seq = ++interfaceNavSeqRef.current;
        setCloudLoaderPlacement('full');
        setIsInterfaceTransitionLoading(true);
        const search = window.location.search || '';
        void fetchBrowserEndpointResolution(nextRoute.slug, search)
          .then((res) => {
            if (seq !== interfaceNavSeqRef.current) return;
            if (res.ok) {
              setHttpStatusPage(null);
              setBrowserEndpointPayload(res.data);
            } else {
              setBrowserEndpointPayload(null);
              setHttpStatusPage({
                status: res.status,
                suspendMessage: res.suspendMessage,
              });
            }
          })
          .finally(() => {
            finishInterfaceTransitionLoading(seq);
          });
        return;
      }

      if (nextRoute.kind === 'doc') {
        triggerBriefInterfaceLoader(
          () => {
            applyRouteToState(nextRoute);
          },
          200,
          'full',
          () => preloadRouteModule(nextRoute),
        );
        return;
      }

      if (nextRoute.kind === 'plans') {
        triggerBriefInterfaceLoader(
          () => {
            docReturnToPlansRef.current = false;
            docReturnToPlanDetailRef.current = null;
            applyRouteToState(nextRoute);
          },
          200,
          'full',
          () => preloadRouteModule(nextRoute),
        );
        return;
      }

      if (nextRoute.kind === 'plan-detail') {
        triggerBriefInterfaceLoader(
          () => {
            docReturnToPlansRef.current = false;
            docReturnToPlanDetailRef.current = null;
            applyRouteToState(nextRoute);
          },
          200,
          'full',
          () => preloadRouteModule(nextRoute),
        );
        return;
      }

      if (nextRoute.kind === 'dashboard') {
        if (authUserRef.current) {
          window.history.replaceState(null, '', '/');
          triggerBriefInterfaceLoader(
            () => {
              applyRouteToState({ kind: 'home' });
            },
            180,
            'full',
            () =>
              preloadRouteModule(
                { kind: 'home' },
                { isDesktop: isDesktopViewportRef.current },
              ),
          );
          return;
        }
        triggerBriefInterfaceLoader(
          () => {
            applyRouteToState(nextRoute);
          },
          200,
          'full',
          () => preloadRouteModule(nextRoute),
        );
        return;
      }

      if (nextRoute.kind === 'image-bank') {
        triggerBriefInterfaceLoader(
          () => {
            applyRouteToState(nextRoute);
          },
          200,
          resolveNavigationLoaderPlacement('image-bank', authUserRef.current?.id),
          () =>
            preloadRouteModule(nextRoute, {
              isDesktop: isDesktopViewportRef.current,
            }),
        );
        return;
      }

      if (nextRoute.kind === 'login') {
        if (!authUserRef.current) {
          const fromDash = Boolean(
            (window.history.state as { fromDashboard?: boolean } | null)?.fromDashboard,
          );
          const showLanding = shouldShowLandingDashboard({
            routeKind: 'login',
            isAuthenticated: false,
            hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
            fromDashboard: fromDash,
          });
          triggerBriefInterfaceLoader(
            () => {
              applyRouteToState(nextRoute);
            },
            180,
            resolveNavigationLoaderPlacement('login', undefined),
            () =>
              preloadRouteModule(nextRoute, {
                isDesktop: isDesktopViewportRef.current,
                showLandingDashboard: showLanding,
              }),
          );
        } else {
          window.history.replaceState(null, '', '/');
          applyRouteToState({ kind: 'home' });
        }
        return;
      }

      if (isProtectedAppRoute(nextRoute)) {
        if (authUserRef.current) {
          if (!isPlanTierResolvedRef.current || !isProtectedWorkspaceCurrentlyOpen()) {
            const currentUser = authUserRef.current;
            const seq = ++interfaceNavSeqRef.current;
            setCloudLoaderPlacement(
              resolveNavigationLoaderPlacement(nextRoute.kind, currentUser.id),
            );
            setIsInterfaceTransitionLoading(true);
            void Promise.all([
              syncAccountWorkspaceFromServer(currentUser),
              preloadRouteModule(nextRoute, {
                isDesktop: isDesktopViewportRef.current,
              }),
            ])
              .then(async ([{ resolvedTier, planConfirmed, latestServices }]) => {
                if (seq !== interfaceNavSeqRef.current) return;
                if (
                  (nextRoute.kind === 'connect-server' ||
                    nextRoute.kind === 'sync-secret') &&
                  planConfirmed &&
                  resolvedTier === 'free'
                ) {
                  applyRouteToState(nextRoute, { services: latestServices });
                  pushRouteUrl({ kind: 'home' }, 'replace');
                  return;
                }
                const explicitSlug =
                  'slug' in nextRoute ? nextRoute.slug : undefined;
                if (
                  explicitSlug &&
                  !resolveServiceBySlug(explicitSlug, latestServices)
                ) {
                  setBrowserEndpointPayload(null);
                  setHttpStatusPage({
                    status: 404,
                  });
                  return;
                }
                applyRouteToState(nextRoute, { services: latestServices });
              })
              .catch(() => undefined)
              .finally(() => {
                finishInterfaceTransitionLoading(seq);
              });
          } else {
            const explicitSlug =
              'slug' in nextRoute ? nextRoute.slug : undefined;
            if (
              explicitSlug &&
              !resolveServiceBySlug(explicitSlug, orgServicesRef.current)
            ) {
              setBrowserEndpointPayload(null);
              setHttpStatusPage({
                status: 404,
              });
            } else if (isDesktopViewportRef.current) {
              triggerBriefInterfaceLoader(
                () => {
                  applyRouteToState(nextRoute);
                },
                160,
                resolveNavigationLoaderPlacement(
                  nextRoute.kind,
                  authUserRef.current.id,
                ),
              );
            } else {
              applyRouteToState(nextRoute);
            }
          }
        } else if (authResolvedRef.current) {
          window.history.replaceState(null, '', LOGIN_PATH);
          setActiveDocRoute(null);
          setIsImageBankOpen(false);
          setIsDashboardRoute(
            shouldShowLandingDashboard({
              routeKind: 'login',
              isAuthenticated: false,
              hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
            }),
          );
          setIsAuthOpen(true);
        } else {
          pendingProtectedRouteRef.current = nextRoute;
        }
        return;
      }

      // Home route
      if (docReturnToAuthRef.current && !authUserRef.current) {
        docReturnToAuthRef.current = false;
        docReturnToPlansRef.current = false;
        const showLanding = shouldShowLandingDashboard({
          routeKind: 'login',
          isAuthenticated: false,
          hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
        });
        triggerBriefInterfaceLoader(
          () => {
            setActiveDocRoute(null);
            setIsDashboardRoute(showLanding);
            setIsAuthOpen(true);
          },
          180,
          'full',
          () =>
            preloadRouteModule(
              { kind: 'login' },
              {
                isDesktop: isDesktopViewportRef.current,
                showLandingDashboard: showLanding,
              },
            ),
        );
        return;
      }

      docReturnToPlansRef.current = false;
      if (isFullScreenRouteActiveRef.current) {
        const showLanding = shouldShowLandingDashboard({
          routeKind: 'home',
          isAuthenticated: Boolean(authUserRef.current),
          hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
        });
        triggerBriefInterfaceLoader(
          () => {
            applyRouteToState({ kind: 'home' });
          },
          180,
          'full',
          () =>
            preloadRouteModule(
              { kind: 'home' },
              {
                isDesktop: isDesktopViewportRef.current,
                showLandingDashboard: showLanding,
              },
            ),
        );
        return;
      }
      applyRouteToState({ kind: 'home' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    return () => {
      extractAbortRef.current?.abort();
      cancelOngoingCompression();
      objectUrlsRef.current.forEach((blobUrl) => URL.revokeObjectURL(blobUrl));
    };
  }, []);

  const resetSignedOutWorkspace = () => {
    clearAccountCreatedInBrowser();
    authUserRef.current = null;
    setAuthUser(null);
    setCarriedFreeImagesUsed(0);
    setActiveChatServiceId(null);
    setIsDesktopMenuOpen(false);
    setDesktopMenuView('menu');
    setIsMobileMenuOpen(false);
    setIsMobileNotificationsOpen(false);
    setIsMobileQuotaOpen(false);
    setIsMobileInstructionsOpen(false);
    setIsMobileCloudApiOpen(false);
    setIsMobileAccountModalOpen(false);
    setIsMobileLanguageModalOpen(false);
    setIsMobileConnectServerOpen(false);
    setIsMobileSyncSecretOpen(false);
    setIsMobileAdvancedSettingsOpen(false);
    setIsMobilePanelOpen(false);
    setMobilePanelSubView('organization');
    setSelectedStoreServiceId(null);
    setSelectedSchemaServiceId(null);
    setSelectedImagesServiceId(null);
    setSelectedEditServiceId(null);
    setIsDashboardRoute(true);
    pushRouteUrl({ kind: 'home' }, 'replace');
  };

  const handleSignOut = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    resetSignedOutWorkspace();
  };

  const handlePurgeAllR2 = async (): Promise<{ deletedR2Count: number }> => {
    const res = await requestPurgeAllR2Images();
    const currentUserId = authUserRef.current?.id;

    orgServicesRef.current = [];
    setOrgServices([]);
    setCarriedFreeImagesUsed(res.quota.carriedFreeImagesUsed);
    setActiveChatServiceId(null);
    setActiveServiceCredentials(null);

    if (res.clearedLogo) {
      setOrgProfile((prev) => {
        const next: OrganizationProfile = {
          ...prev,
          logoUrl: null,
          logoR2Key: null,
        };
        if (currentUserId) {
          try {
            window.localStorage.setItem(
              `searchlink_org_${currentUserId}`,
              JSON.stringify(next),
            );
          } catch {
            // Ignore storage errors
          }
        }
        return next;
      });
    }

    if (currentUserId) {
      try {
        window.localStorage.removeItem(`searchlink_services_${currentUserId}`);
      } catch {
        // Ignore storage errors
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
    }

    return { deletedR2Count: res.deletedR2Count };
  };

  const handlePauseAllApis = async (): Promise<{ pausedServicesCount: number }> => {
    const res = await requestPauseAllApis();
    const updated = orgServicesRef.current.map((srv) => ({
      ...srv,
      isActive: false,
    }));
    orgServicesRef.current = updated;
    setOrgServices(updated);
    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage errors
      }
      if (accountPlanTierRef.current !== 'free') {
        void triggerAgencyAutoSyncOnBulkToggle({
          userId: authUserRef.current.id,
          services: updated,
        });
      }
    }
    return { pausedServicesCount: res.pausedServicesCount };
  };

  const handleUnfreezeAllApis = async (): Promise<{ unfrozenServicesCount: number }> => {
    const res = await requestUnfreezeAllApis();
    const updated = orgServicesRef.current.map((srv) => ({
      ...srv,
      isActive: true,
    }));
    orgServicesRef.current = updated;
    setOrgServices(updated);
    if (authUserRef.current) {
      try {
        window.localStorage.setItem(
          `searchlink_services_${authUserRef.current.id}`,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage errors
      }
      if (accountPlanTierRef.current !== 'free') {
        void triggerAgencyAutoSyncOnBulkToggle({
          userId: authUserRef.current.id,
          services: updated,
        });
      }
    }
    return { unfrozenServicesCount: res.unfrozenServicesCount };
  };

  const hasR2Images =
    Boolean(orgProfile.logoR2Key?.trim()) ||
    (typeof orgProfile.logoUrl === 'string' &&
      (orgProfile.logoUrl.includes('.r2.dev/') ||
        orgProfile.logoUrl.includes('/api/media?'))) ||
    orgServices.some((srv) => srv.itemCount > 0 || (srv.products?.length ?? 0) > 0);

  const hasActiveApis = orgServices.some((srv) => srv.isActive);
  const hasPausedApis = orgServices.some((srv) => !srv.isActive);

  const handleClearBrowserData = async (): Promise<void> => {
    await requestClearBrowserData();
    if (supabase) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    }
    wipeAllClientBrowsingStorage();
    setSavedImageBankItems([]);
    setActiveServiceCredentials(null);
    setPendingDomainBatch(null);
    setHasSearched(false);
    setUrl('');
    resetSignedOutWorkspace();
  };

  const handleDeleteAccountPermanently = async (): Promise<void> => {
    const currentUserId = authUserRef.current?.id;
    await requestDeleteAccountPermanently();
    if (supabase) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    }
    if (currentUserId) {
      wipeAccountLocalStorageEntries(currentUserId);
    }
    setSavedImageBankItems([]);
    setActiveServiceCredentials(null);
    setPendingDomainBatch(null);
    setHasSearched(false);
    setUrl('');
    resetSignedOutWorkspace();
  };

  useEffect(() => {
    if (
      !isAuthOpen &&
      !isDesktopMenuOpen &&
      !isMobileMenuOpen &&
      !isMobileNotificationsOpen &&
      !isMobileQuotaOpen &&
      !isMobileInstructionsOpen &&
      !isMobileCloudApiOpen &&
      !isMobileAccountModalOpen &&
      !isMobileLanguageModalOpen &&
      !isMobileConnectServerOpen &&
      !isMobileSyncSecretOpen &&
      !isMobileAdvancedSettingsOpen &&
      !isMobilePanelOpen &&
      !activeChatServiceId
    ) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (activeChatServiceId) {
          handleCloseServiceChat();
          return;
        }
        if (isDesktopMenuOpen && desktopMenuView === 'traffic-limit') {
          const srv = orgServices.find((s) => s.id === selectedTrafficLimitServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (isDesktopMenuOpen && desktopMenuView === 'traffic-security') {
          const srv = orgServices.find((s) => s.id === selectedTrafficSecurityServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (isDesktopMenuOpen && desktopMenuView === 'traffic-filter') {
          const srv = orgServices.find((s) => s.id === selectedTrafficFilterServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (isDesktopMenuOpen && desktopMenuView === 'traffic-suspend') {
          const srv = orgServices.find((s) => s.id === selectedTrafficSuspendServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (isMobilePanelOpen && mobilePanelSubView === 'traffic-limit') {
          const srv = orgServices.find((s) => s.id === selectedTrafficLimitServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (isMobilePanelOpen && mobilePanelSubView === 'traffic-security') {
          const srv = orgServices.find((s) => s.id === selectedTrafficSecurityServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (isMobilePanelOpen && mobilePanelSubView === 'traffic-filter') {
          const srv = orgServices.find((s) => s.id === selectedTrafficFilterServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (isMobilePanelOpen && mobilePanelSubView === 'traffic-suspend') {
          const srv = orgServices.find((s) => s.id === selectedTrafficSuspendServiceId);
          navigateToAppRoute({ kind: 'traffic', slug: srv?.slug });
          return;
        }
        if (
          isDesktopMenuOpen &&
          (desktopMenuView === 'schema' ||
            desktopMenuView === 'api-key' ||
            desktopMenuView === 'endpoint-test' ||
            desktopMenuView === 'traffic' ||
            desktopMenuView === 'service-images' ||
            desktopMenuView === 'service-edit')
        ) {
          navigateToAppRoute({ kind: 'organization' });
          return;
        }
        if (
          isMobilePanelOpen &&
          (selectedSchemaServiceId ||
            mobilePanelSubView === 'api-key' ||
            mobilePanelSubView === 'endpoint-test' ||
            mobilePanelSubView === 'traffic' ||
            mobilePanelSubView === 'service-images' ||
            mobilePanelSubView === 'service-edit')
        ) {
          navigateToAppRoute({ kind: 'organization' });
          return;
        }
        if (isAuthOpen) closeAuthFlow();
        if (
          isDesktopMenuOpen &&
          isCloudApiRouteKind(desktopMenuView) &&
          desktopMenuView !== 'cloud-api'
        ) {
          navigateToAppRoute({ kind: 'cloud-api' });
          return;
        }
        if (isMobileCloudApiOpen && mobileCloudApiSubView !== 'key') {
          navigateToAppRoute({ kind: 'cloud-api' });
          return;
        }
        if (
          isDesktopMenuOpen ||
          isMobileNotificationsOpen ||
          isMobileQuotaOpen ||
          isMobileInstructionsOpen ||
          isMobileCloudApiOpen ||
          isMobileAccountModalOpen ||
          isMobileLanguageModalOpen ||
          isMobileConnectServerOpen ||
          isMobileSyncSecretOpen ||
          isMobileAdvancedSettingsOpen ||
          isMobilePanelOpen
        ) {
          navigateToAppRoute({ kind: 'home' });
          return;
        }
        if (isMobileMenuOpen) setIsMobileMenuOpen(false);
        return;
      }

      if (
        isAuthOpen &&
        event.ctrlKey &&
        !event.altKey &&
        !event.metaKey &&
        event.key.toLowerCase() === 'x'
      ) {
        event.preventDefault();
        closeAuthFlow();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isAuthOpen,
    isDesktopMenuOpen,
    desktopMenuView,
    isMobileMenuOpen,
    isMobileNotificationsOpen,
    isMobileQuotaOpen,
    isMobileInstructionsOpen,
    isMobileCloudApiOpen,
    mobileCloudApiSubView,
    isMobileAccountModalOpen,
    isMobileLanguageModalOpen,
    isMobileConnectServerOpen,
    isMobileSyncSecretOpen,
    isMobileAdvancedSettingsOpen,
    isMobilePanelOpen,
    mobilePanelSubView,
    selectedSchemaServiceId,
    activeChatServiceId,
  ]);

  const rejectIfBlockedDomain = (candidate: string): boolean => {
    if (!candidate.trim()) return false;
    if (!isBlockedPolicyDomain(candidate).blocked) return false;
    setUrl('');
    setPendingDomainBatch(null);
    setBatchNotice(null);
    setExtractError(t.app.blockedDomainPolicyError);
    return true;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed || isExtracting) return;

    if (isSavedCatalogCommand(trimmed)) {
      setExtractError(null);
      setBatchNotice(null);
      setPendingDomainBatch(null);

      const savedCatalog =
        savedImageBankItems.length > 0
          ? savedImageBankItems
          : loadSavedImageBankItems();

      if (savedCatalog.length === 0) {
        setExtractError(t.app.noSavedCatalogImagesError);
        return;
      }

      const currentUser = authUserRef.current;
      if (currentUser && !canCreateOrAppendService(currentUser)) {
        setExtractError(getServiceLimitErrorText());
        return;
      }

      const isAdminAccount =
        Boolean(ADMIN_EXTRACT_ONLY_EMAIL) &&
        currentUser?.email?.trim().toLowerCase() === ADMIN_EXTRACT_ONLY_EMAIL;
      const activeTier = accountPlanTierRef.current;
      const tierMaxImages = getClientPlanLimitsForTier(activeTier).maxImages;
      const remainingQuota = currentUser
        ? getRemainingFreeImages(currentUser)
        : savedCatalog.length;

      if (currentUser && !isAdminAccount && remainingQuota <= 0) {
        setExtractError(getImageQuotaErrorText());
        return;
      }

      const activeLimit = !currentUser
        ? savedCatalog.length
        : isAdminAccount
          ? MAX_ADMIN_EXTRACT_IMAGES
          : Math.min(tierMaxImages, remainingQuota);
      const selectedSaved = savedCatalog.slice(0, activeLimit);
      const tierActiveUsed =
        activeTier !== 'free' ? activeOrgImages : usedFreeImages;
      const overflowNotice =
        savedCatalog.length > activeLimit
          ? getOverflowLimitNoticeText(
              activeLimit,
              tierMaxImages,
              tierActiveUsed > 0,
            )
          : null;

      const preparedImages: CatalogImageItem[] = selectedSaved.map((item, idx) => {
        const targetUrl = item.fullUrl || item.previewUrl;
        return {
          id: `saved-cat-${Date.now()}-${idx}-${item.id}`,
          url: targetUrl,
          cleanUrl: targetUrl,
          sourcePageUrl: item.sourcePageUrl || undefined,
          alt: item.alt || t.app.imageFallbackAlt(idx + 1),
        };
      });

      if (isImageBankOpen) {
        closeImageBank();
      }
      cancelOngoingCompression();
      setIsFileUploadFlow(false);
      setIsReadOnlyReplay(false);
      setShowCompressionBox(false);
      setCompressionStatuses({});
      setShowUploadBox(false);
      setUploadStatuses({});
      setShowReceiveBox(false);
      setReceiveStatuses({});
      setShowMapBox(false);
      setMapStatuses({});
      setMappedResults({});
      setCompressionResults({});
      setActiveJobStatus(null);
      setJobPlanBRolledBack(false);
      setJobPolicyBlocked(false);
      setJobLifecycleNotice(null);
      setActiveServiceCredentials(null);
      setBatchNotice(overflowNotice);
      setHasSearched(true);
      setCatalogImages(preparedImages);
      setCatalogVersion((prev) => prev + 1);
      setPendingDomainBatch({
        items: preparedImages,
        sources: preparedImages.map((img) => ({ kind: 'url', url: img.url })),
        originUrl: trimmed.toLowerCase(),
        overflowNotice,
        promptKind: 'savedCatalog',
        step: 'continue',
        selectedTargetServiceId: null,
        selectedTargetServiceName: null,
      });
      inputRef.current?.blur();
      return;
    }

    if (rejectIfBlockedDomain(trimmed)) {
      return;
    }

    if (effectiveCorporatePauses.pauseUrl) {
      setExtractError(getPauseAttemptErrorText('url'));
      return;
    }

    const currentUser = authUserRef.current;
    if (!currentUser && guestIpBlocked) {
      setExtractError(t.app.guestIpBlockedError);
      return;
    }

    if (currentUser && !canCreateOrAppendService(currentUser)) {
      setExtractError(getServiceLimitErrorText());
      return;
    }

    const isAdminExtractAccount =
      Boolean(ADMIN_EXTRACT_ONLY_EMAIL) &&
      currentUser?.email?.trim().toLowerCase() === ADMIN_EXTRACT_ONLY_EMAIL;
    const activeTier = accountPlanTierRef.current;
    const tierLimitsForExtract = getClientPlanLimitsForTier(activeTier);
    const tierExtractMaxForUrl = tierLimitsForExtract.maxExtractImagesPerUrl;
    const tierAccountMaxImages = tierLimitsForExtract.maxImages;
    const remainingQuota = getRemainingFreeImages(currentUser);

    if (currentUser && !isAdminExtractAccount && remainingQuota <= 0) {
      setExtractError(getImageQuotaErrorText());
      return;
    }

    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    setPendingDomainBatch(null);
    cancelOngoingCompression();
    setBatchNotice(null);
    setIsFileUploadFlow(false);
    setIsReadOnlyReplay(false);
    setShowCompressionBox(false);
    setCompressionStatuses({});
    setShowUploadBox(false);
    setUploadStatuses({});
    setShowReceiveBox(false);
    setReceiveStatuses({});
    setShowMapBox(false);
    setMapStatuses({});
    setMappedResults({});
    setCompressionResults({});
    setActiveJobStatus(null);
    setJobPlanBRolledBack(false);
    setJobPolicyBlocked(false);
    setJobLifecycleNotice(null);
    setActiveServiceCredentials(null);
    setUrl(normalized);
    setHasSearched(true);
    setExtractError(null);
    setIsExtracting(true);

    extractAbortRef.current?.abort();
    const controller = new AbortController();
    extractAbortRef.current = controller;

    const activeLimit = !currentUser
      ? MAX_GUEST_EXTRACT_IMAGES
      : isAdminExtractAccount
        ? MAX_ADMIN_EXTRACT_IMAGES
        : Math.min(tierExtractMaxForUrl, remainingQuota);

    try {
      const accessToken = currentUser ? await getSupabaseAccessToken() : null;
      const response = await fetch(resolveApiUrl('/api/extract'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: normalized,
          maxResults: activeLimit,
        }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as {
        images?: CatalogImageItem[];
        totalCandidates?: number;
        extractLimit?: number;
        ipBlocked?: boolean;
        policyBlocked?: boolean;
        servicePaused?: boolean;
        pauseBoth?: boolean;
        resumeAt?: string | null;
        error?: string;
      };

      if (response.status === 503 && data.servicePaused) {
        const bothPaused = Boolean(
          data.pauseBoth || effectiveCorporatePauses.pauseStorage,
        );
        setCorporatePauses((prev) => ({
          ...prev,
          pauseUrl: true,
          pauseStorage: data.pauseBoth ? true : prev.pauseStorage,
          urlResumeAt:
            typeof data.resumeAt === 'string' ? data.resumeAt : prev.urlResumeAt,
        }));
        setPauseClockMs(Date.now());
        setExtractError(getPauseAttemptErrorText('url', bothPaused));
        return;
      }

      if (response.status === 403 && data.policyBlocked) {
        setUrl('');
        setExtractError(t.app.blockedDomainPolicyError);
        return;
      }

      if (response.status === 429 && (data.ipBlocked || !currentUser)) {
        setGuestIpBlocked(true);
        setExtractError(t.app.guestIpBlockedError);
        return;
      }

      if (!response.ok || !Array.isArray(data.images) || data.images.length === 0) {
        setExtractError(data.error || t.app.extractEmptyError);
        return;
      }

      const extractedImages = data.images.slice(0, activeLimit).map((item) => ({
        ...item,
        url: resolveApiUrl(item.url),
        ...(item.cleanUrl ? { cleanUrl: resolveApiUrl(item.cleanUrl) } : {}),
      }));
      inputRef.current?.blur();

      // Guest (not signed in): extract max 10 images only, stop immediately without compression/upload/AI mapping
      if (!currentUser) {
        setIsFileUploadFlow(false);
        setIsReadOnlyReplay(false);
        setShowCompressionBox(false);
        setShowUploadBox(false);
        setShowReceiveBox(false);
        setShowMapBox(false);
        setBatchNotice(t.app.guestExtractOnlyNotice);
        setHasSearched(true);
        setCatalogImages(extractedImages);
        setCatalogVersion((prev) => prev + 1);
        return;
      }

      // Admin test account: stop right after domain extraction (skip compression, R2 upload, and Gemini mapping)
      if (isAdminExtractAccount) {
        setIsFileUploadFlow(false);
        setIsReadOnlyReplay(false);
        setShowCompressionBox(false);
        setShowUploadBox(false);
        setShowReceiveBox(false);
        setShowMapBox(false);
        setBatchNotice(t.app.adminExtractOnlyNotice(extractedImages.length));
        setHasSearched(true);
        setCatalogImages(extractedImages);
        setCatalogVersion((prev) => prev + 1);
        return;
      }

      const serverFoundMore =
        (typeof data.totalCandidates === 'number' &&
          data.totalCandidates > extractedImages.length &&
          extractedImages.length >= activeLimit) ||
        data.images.length > activeLimit;
      const isRemainingAccountLimitTighter = remainingQuota < tierExtractMaxForUrl;
      const overflowNotice = serverFoundMore
        ? getOverflowLimitNoticeText(
            activeLimit,
            tierAccountMaxImages,
            isRemainingAccountLimitTighter,
          )
        : null;

      // Pause after domain extraction: show extracted images and wait for Continuar / Cancelar
      setIsFileUploadFlow(false);
      setIsReadOnlyReplay(false);
      setShowCompressionBox(false);
      setShowUploadBox(false);
      setShowReceiveBox(false);
      setShowMapBox(false);
      setBatchNotice(overflowNotice);
      setHasSearched(true);
      setCatalogImages(extractedImages);
      setCatalogVersion((prev) => prev + 1);
      setPendingDomainBatch({
        items: extractedImages,
        sources: extractedImages.map((img) => ({ kind: 'url', url: img.url })),
        originUrl: normalized,
        overflowNotice,
        promptKind: 'domain',
        step: 'rights',
        selectedTargetServiceId: null,
        selectedTargetServiceName: null,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setExtractError(t.app.extractNetworkError);
    } finally {
      if (extractAbortRef.current === controller) {
        setIsExtracting(false);
      }
    }
  };

  const launchConfirmedBatch = (
    batch: NonNullable<typeof pendingDomainBatch>,
    targetServiceId: string | null,
    compressionFormat: ImageCompressionFormat = 'webp',
  ) => {
    const currentUser = authUserRef.current;
    if (!currentUser) {
      const wasSavedCatalog = batch.promptKind === 'savedCatalog';
      setPendingDomainBatch(null);
      if (wasSavedCatalog) {
        setExtractError(t.app.savedCatalogAuthRequiredError);
      } else {
        setBatchNotice(t.app.guestExtractOnlyNotice);
      }
      return;
    }
    const isAdmin =
      Boolean(ADMIN_EXTRACT_ONLY_EMAIL) &&
      currentUser.email?.trim().toLowerCase() === ADMIN_EXTRACT_ONLY_EMAIL;
    if (!targetServiceId && !isAdmin && isFreeServiceLimitReached(currentUser)) {
      setPendingDomainBatch(null);
      setExtractError(getServiceLimitErrorText());
      return;
    }
    if (!isAdmin && getRemainingFreeImages(currentUser) <= 0) {
      setPendingDomainBatch(null);
      setExtractError(getImageQuotaErrorText());
      return;
    }

    setPendingDomainBatch(null);
    startAutomatedBatchPipeline(
      batch.items,
      batch.sources,
      batch.overflowNotice,
      batch.originUrl,
      targetServiceId,
      compressionFormat,
    );
  };

  const pendingDomainItems =
    pendingDomainBatch?.promptKind === 'domain' ? pendingDomainBatch.items : [];
  const pendingDomainSettledCount = pendingDomainItems.filter((item) => {
    const status = domainImageLoadStates[item.id];
    return status === 'loaded' || status === 'error';
  }).length;
  const isWaitingPendingDomainImages =
    pendingDomainItems.length > 0 &&
    pendingDomainSettledCount < pendingDomainItems.length;

  const handleAcceptDomainRights = () => {
    if (!pendingDomainBatch || isWaitingPendingDomainImages) return;
    if (pendingDomainBatch.promptKind === 'files') {
      if (!authUserRef.current) {
        launchConfirmedBatch(pendingDomainBatch, null);
        return;
      }
      if (orgServicesRef.current.length === 0) {
        setPendingDomainBatch((prev) =>
          prev
            ? {
                ...prev,
                step: 'format',
                selectedTargetServiceId: null,
                selectedTargetServiceName: null,
              }
            : prev,
        );
        return;
      }
      setPendingDomainBatch((prev) =>
        prev ? { ...prev, step: 'destination' } : prev,
      );
      return;
    }
    setPendingDomainBatch((prev) =>
      prev ? { ...prev, step: 'continue' } : prev,
    );
  };

  const handleConfirmDomainContinue = () => {
    if (!pendingDomainBatch || isWaitingPendingDomainImages) return;
    if (pendingDomainBatch.step === 'rights') {
      handleAcceptDomainRights();
      return;
    }
    if (!authUserRef.current) {
      launchConfirmedBatch(pendingDomainBatch, null);
      return;
    }
    if (orgServicesRef.current.length === 0) {
      setPendingDomainBatch((prev) =>
        prev
          ? {
              ...prev,
              step: 'format',
              selectedTargetServiceId: null,
              selectedTargetServiceName: null,
            }
          : prev,
      );
      return;
    }
    setPendingDomainBatch((prev) =>
      prev ? { ...prev, step: 'destination' } : prev,
    );
  };

  const handleSelectBatchDestination = (
    targetService: OrganizationServiceItem | null,
  ) => {
    setPendingDomainBatch((prev) =>
      prev
        ? {
            ...prev,
            step: 'confirm_destination',
            selectedTargetServiceId: targetService?.id ?? null,
            selectedTargetServiceName: targetService?.name ?? null,
          }
        : prev,
    );
  };

  const handleBackToDestinationSelection = () => {
    setPendingDomainBatch((prev) =>
      prev
        ? {
            ...prev,
            step: 'destination',
          }
        : prev,
    );
  };

  const handleConfirmBatchDestination = () => {
    if (!pendingDomainBatch) return;
    if (!authUserRef.current) {
      launchConfirmedBatch(
        pendingDomainBatch,
        pendingDomainBatch.selectedTargetServiceId,
      );
      return;
    }
    setPendingDomainBatch((prev) =>
      prev ? { ...prev, step: 'format' } : prev,
    );
  };

  const handleSelectBatchCompressionFormat = (format: ImageCompressionFormat) => {
    if (!pendingDomainBatch) return;
    launchConfirmedBatch(
      pendingDomainBatch,
      pendingDomainBatch.selectedTargetServiceId,
      format,
    );
  };

  const handleCancelDomainBatch = () => {
    const activeBgUrl = activeBgImage?.url ?? null;
    objectUrlsRef.current.forEach((oldUrl) => {
      if (oldUrl !== activeBgUrl && oldUrl.startsWith('blob:')) {
        URL.revokeObjectURL(oldUrl);
      }
    });
    objectUrlsRef.current =
      activeBgUrl && activeBgUrl.startsWith('blob:') ? [activeBgUrl] : [];
    setPendingDomainBatch(null);
    cancelOngoingCompression();
    setBatchNotice(null);
    setExtractError(null);
    setIsFileUploadFlow(false);
    setIsReadOnlyReplay(false);
    setHasSearched(false);
    setCatalogImages(CATALOG_SAMPLE_IMAGES);
    setCatalogVersion(0);
    setUrl('');
  };

  const handleRemovePendingBatchImage = (imageId: string) => {
    if (!pendingDomainBatch || isFileUploadFlow || isExtracting) return;
    const targetIdx = pendingDomainBatch.items.findIndex(
      (item) => item.id === imageId,
    );
    if (targetIdx < 0) return;

    const removedItem = pendingDomainBatch.items[targetIdx];
    const remainingItems = pendingDomainBatch.items.filter(
      (item) => item.id !== imageId,
    );
    const remainingSources = pendingDomainBatch.sources.filter(
      (_, idx) => idx !== targetIdx,
    );

    if (remainingItems.length === 0) {
      handleCancelDomainBatch();
      return;
    }

    if (removedItem?.url.startsWith('blob:')) {
      URL.revokeObjectURL(removedItem.url);
      objectUrlsRef.current = objectUrlsRef.current.filter(
        (u) => u !== removedItem.url,
      );
      if (activeBgImage?.id === removedItem.id) {
        setActiveBgImage(null);
      }
    }

    setPendingDomainBatch((prev) =>
      prev
        ? {
            ...prev,
            items: remainingItems,
            sources: remainingSources,
          }
        : null,
    );
    setCatalogImages(remainingItems);
  };

  const startAutomatedBatchPipeline = (
    items: CatalogImageItem[],
    sources: BatchImageSource[],
    initialNotice: string | null = null,
    originPageUrl: string | null = null,
    targetServiceId: string | null = null,
    compressionFormat: ImageCompressionFormat = 'webp',
  ) => {
    const initialCompressionStatuses: Record<string, ImageCompressionStatus> = {};
    const initialUploadStatuses: Record<string, ImageUploadStatus> = {};
    const initialReceiveStatuses: Record<string, ImageReceiveStatus> = {};
    const initialMapStatuses: Record<string, ImageMapStatus> = {};

    items.forEach((item) => {
      initialCompressionStatuses[item.id] = 'pending';
      initialUploadStatuses[item.id] = 'pending';
      initialReceiveStatuses[item.id] = 'waiting';
      initialMapStatuses[item.id] = 'waiting';
    });

    setBatchNotice(initialNotice);
    setIsFileUploadFlow(true);
    setIsReadOnlyReplay(false);
    setShowCompressionBox(false);
    setShowUploadBox(false);
    setShowReceiveBox(false);
    setShowMapBox(false);
    setCompressionStatuses(initialCompressionStatuses);
    setUploadStatuses(initialUploadStatuses);
    setReceiveStatuses(initialReceiveStatuses);
    setMapStatuses(initialMapStatuses);
    setMappedResults({});
    setCompressionResults({});
    setActiveJobStatus(null);
    setJobPlanBRolledBack(false);
    setJobPolicyBlocked(false);
    setJobLifecycleNotice(null);
    setActiveServiceCredentials(null);
    setHasSearched(true);
    setCatalogImages(items);
    setCatalogVersion((prev) => prev + 1);

    const controller = new AbortController();
    compressionAbortRef.current = controller;

    // Start Stage 2 quickly: parallel render + WebP compression, then launch Render background job at R2 start
    compressionTimerRef.current = window.setTimeout(() => {
      compressionTimerRef.current = null;
      if (controller.signal.aborted) return;

      setShowCompressionBox(true);

      void (async () => {
        const compressedPayloads: Array<CompressedImageResult | null> = new Array(
          items.length,
        ).fill(null);

        let workerCursor = 0;
        const workerCount = Math.min(COMPRESS_CONCURRENCY, sources.length);
        const workers = Array.from({ length: workerCount }, async () => {
          while (workerCursor < sources.length && !controller.signal.aborted) {
            const index = workerCursor++;
            const item = items[index];
            const source = sources[index];
            if (!item || !source) continue;

            try {
              let sourceBlob: Blob;
              if (source.kind === 'url') {
                setCompressionStatuses((prev) => ({
                  ...prev,
                  [item.id]: 'rendering',
                }));
                sourceBlob = await renderImageBlobFromUrl(
                  source.url,
                  controller.signal,
                );
              } else {
                sourceBlob = source.file;
              }

              if (controller.signal.aborted) return;

              setCompressionStatuses((prev) => ({
                ...prev,
                [item.id]: 'compressing',
              }));

              const compressed = await compressImageToFormat(
                sourceBlob,
                compressionFormat,
              );
              if (controller.signal.aborted) return;

              compressedPayloads[index] = compressed;
              setCompressionStatuses((prev) => ({
                ...prev,
                [item.id]: 'done',
              }));
            } catch {
              if (!controller.signal.aborted) {
                setCompressionStatuses((prev) => ({
                  ...prev,
                  [item.id]: 'error',
                }));
              }
            }
          }
        });

        await Promise.all(workers);
        if (controller.signal.aborted) return;

        await new Promise<void>((resolve) => {
          compressionTimerRef.current = window.setTimeout(() => {
            compressionTimerRef.current = null;
            resolve();
          }, UPLOAD_START_DELAY_MS);
        });

        if (controller.signal.aborted) return;

        // Stage 3 (R2): Upload compressed images directly from browser to R2 (with binary proxy fallback)
        setShowUploadBox(true);

        const compressedEntries = items
          .map((item, idx) => ({
            item,
            idx,
            compressed: compressedPayloads[idx],
            source: sources[idx],
          }))
          .filter(
            (entry): entry is {
              item: CatalogImageItem;
              idx: number;
              compressed: CompressedImageResult;
              source: BatchImageSource;
            } => Boolean(entry.compressed),
          );

        const fallbackUrlEntries = items
          .map((item, idx) => ({
            item,
            idx,
            compressed: compressedPayloads[idx],
            source: sources[idx],
          }))
          .filter(
            (entry): entry is {
              item: CatalogImageItem;
              idx: number;
              compressed: null;
              source: { kind: 'url'; url: string };
            } => !entry.compressed && entry.source?.kind === 'url',
          );

        if (compressedEntries.length === 0 && fallbackUrlEntries.length === 0) {
          setUploadStatuses(
            Object.fromEntries(items.map((item) => [item.id, 'error' as const])),
          );
          setBatchNotice(t.app.uploadImageError);
          return;
        }

        const currentUserId = authUserRef.current?.id;
        if (!currentUserId) return;

        const initialQueuedUploadStatuses: Record<string, ImageUploadStatus> = {};
        for (const item of items) {
          const isIncluded =
            compressedEntries.some((e) => e.item.id === item.id) ||
            fallbackUrlEntries.some((e) => e.item.id === item.id);
          initialQueuedUploadStatuses[item.id] = isIncluded ? 'pending' : 'error';
        }
        setUploadStatuses(initialQueuedUploadStatuses);

        let presignedTargets: Record<string, PresignedBrowserUploadTarget> = {};
        if (compressedEntries.length > 0) {
          try {
            presignedTargets = await presignBrowserR2Uploads(
              compressedEntries.map((entry) => ({
                clientItemId: entry.item.id,
                mimeType: entry.compressed.mimeType,
                sizeBytes: entry.compressed.blob.size,
              })),
              'catalog',
              controller.signal,
            );
          } catch (err) {
            if (
              controller.signal.aborted ||
              (err instanceof DOMException && err.name === 'AbortError')
            ) {
              return;
            }
            if (
              err instanceof PresignUploadRequestError &&
              (err.servicePaused ||
                err.quotaExceeded ||
                err.statusCode === 401 ||
                err.statusCode === 400)
            ) {
              if (err.servicePaused) {
                const bothPaused = Boolean(
                  err.pauseBoth || effectiveCorporatePauses.pauseUrl,
                );
                const localizedPauseMsg = getPauseAttemptErrorText(
                  'storage',
                  bothPaused,
                );
                setCorporatePauses((prev) => ({
                  ...prev,
                  pauseStorage: true,
                  pauseUrl: err.pauseBoth ? true : prev.pauseUrl,
                }));
                setPauseClockMs(Date.now());
                setExtractError(localizedPauseMsg);
                setBatchNotice(localizedPauseMsg);
              } else {
                setBatchNotice(err.message);
              }
              setUploadStatuses(
                Object.fromEntries(items.map((item) => [item.id, 'error' as const])),
              );
              return;
            }
          }
        }

        const browserUploadedCleanupList: OrphanedR2CleanupItem[] = [];
        const uploadedItemsById = new Map<
          string,
          {
            r2Key: string;
            imageUrl: string;
            uploadProof: string;
            savedPercent: number;
            compressedBytes: number;
          }
        >();

        let uploadCursor = 0;
        let firstBrowserUploadError: string | null = null;
        const uploadWorkersCount = Math.min(
          R2_BROWSER_UPLOAD_CONCURRENCY,
          Math.max(1, compressedEntries.length),
        );

        await Promise.all(
          Array.from({ length: uploadWorkersCount }, async () => {
            while (uploadCursor < compressedEntries.length && !controller.signal.aborted) {
              const entry = compressedEntries[uploadCursor++];
              if (!entry) continue;

              setUploadStatuses((prev) => ({
                ...prev,
                [entry.item.id]: 'uploading',
              }));

              try {
                const uploaded = await uploadBlobDirectOrProxy({
                  blob: entry.compressed.blob,
                  mimeType: entry.compressed.mimeType,
                  folder: 'catalog',
                  presignedTarget: presignedTargets[entry.item.id] ?? null,
                  signal: controller.signal,
                });

                if (uploaded.uploadProof) {
                  browserUploadedCleanupList.push({
                    r2Key: uploaded.key,
                    uploadProof: uploaded.uploadProof,
                  });
                }

                const finalBytes =
                  uploaded.sizeBytes || entry.compressed.compressedBytes;
                uploadedItemsById.set(entry.item.id, {
                  r2Key: uploaded.key,
                  imageUrl: uploaded.url,
                  uploadProof: uploaded.uploadProof,
                  savedPercent: entry.compressed.savedPercent,
                  compressedBytes: finalBytes,
                });

                setCompressionResults((prev) => ({
                  ...prev,
                  [entry.item.id]: {
                    url: uploaded.url,
                    cleanUrl: uploaded.url,
                    savedPercent: entry.compressed.savedPercent,
                    compressedBytes: finalBytes,
                  },
                }));
                setUploadStatuses((prev) => ({
                  ...prev,
                  [entry.item.id]: 'done',
                }));
              } catch (err) {
                if (
                  controller.signal.aborted ||
                  (err instanceof DOMException && err.name === 'AbortError')
                ) {
                  return;
                }
                if (!firstBrowserUploadError && err instanceof Error && err.message) {
                  firstBrowserUploadError = err.message;
                }
                setUploadStatuses((prev) => ({
                  ...prev,
                  [entry.item.id]: 'error',
                }));
              }
            }
          }),
        );

        if (controller.signal.aborted) {
          void cleanupOrphanedR2Uploads(browserUploadedCleanupList, { keepalive: true });
          return;
        }

        const totalReadyForMapping =
          uploadedItemsById.size + fallbackUrlEntries.length;
        const r2UploadFailures =
          compressedEntries.length - uploadedItemsById.size;

        if (
          totalReadyForMapping === 0 ||
          (r2UploadFailures > 0 &&
            totalReadyForMapping / Math.max(1, items.length) <= 0.6)
        ) {
          void cleanupOrphanedR2Uploads(browserUploadedCleanupList);
          setBatchNotice(firstBrowserUploadError || t.app.uploadImageError);
          setUploadStatuses((prev) => {
            const next = { ...prev };
            for (const item of items) {
              if (next[item.id] !== 'done') {
                next[item.id] = 'error';
              }
            }
            return next;
          });
          return;
        }

        const queueItems = items
          .map((item, idx) => {
            const uploaded = uploadedItemsById.get(item.id);
            if (uploaded) {
              return {
                clientItemId: item.id,
                r2Key: uploaded.r2Key,
                imageUrl: uploaded.imageUrl,
                uploadProof: uploaded.uploadProof,
                originalUrl: item.sourcePageUrl,
                savedPercent: uploaded.savedPercent,
                compressedBytes: uploaded.compressedBytes,
              };
            }
            const source = sources[idx];
            if (source?.kind === 'url') {
              return {
                clientItemId: item.id,
                sourceImageUrl: source.url,
                originalUrl: item.sourcePageUrl,
                savedPercent: 0,
                compressedBytes: 0,
              };
            }
            return null;
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

        if (queueItems.length === 0) {
          void cleanupOrphanedR2Uploads(browserUploadedCleanupList);
          setBatchNotice(t.app.uploadImageError);
          return;
        }

        const allUploadedInBrowser = fallbackUrlEntries.length === 0;
        if (allUploadedInBrowser) {
          const vanishHoldMs = Math.min(520, 180 + Math.min(items.length, 10) * 42);
          await new Promise<void>((resolve) => {
            compressionTimerRef.current = window.setTimeout(() => {
              compressionTimerRef.current = null;
              resolve();
            }, vanishHoldMs);
          });

          if (controller.signal.aborted) {
            void cleanupOrphanedR2Uploads(browserUploadedCleanupList, { keepalive: true });
            return;
          }

          const readyReceiveStatuses: Record<string, ImageReceiveStatus> = {};
          for (const item of items) {
            readyReceiveStatuses[item.id] = uploadedItemsById.has(item.id)
              ? 'received'
              : 'error';
          }
          setReceiveStatuses(readyReceiveStatuses);
          setShowReceiveBox(true);
        }

        const targetExistingService = targetServiceId
          ? orgServicesRef.current.find((srv) => srv.id === targetServiceId) ?? null
          : null;

        const existingSlugFallback = targetExistingService
          ? targetExistingService.slug?.trim() ||
            targetExistingService.endpointUrl.split('/').filter(Boolean).pop() ||
            ''
          : '';
        const serviceSlug = existingSlugFallback || generateCoreServiceSlug();
        const mintedKey = targetExistingService ? null : await generateCoreApiKey();
        const endpointUrl = targetExistingService
          ? targetExistingService.endpointUrl
          : buildCoreServiceEndpointUrl(serviceSlug);
        const jobKeyPrefix = targetExistingService
          ? targetExistingService.keyPrefix || ''
          : mintedKey!.keyPrefix;
        const jobKeyHash = targetExistingService ? '' : mintedKey!.keyHash;

        let serverAcceptedJob = false;
        try {
          const receiveBeatPromise = allUploadedInBrowser
            ? new Promise<void>((resolve) => {
                compressionTimerRef.current = window.setTimeout(() => {
                  compressionTimerRef.current = null;
                  resolve();
                }, 480);
              })
            : Promise.resolve();

          const [startedJob] = await Promise.all([
            startBackgroundMappingJob(
              {
                sourceType: originPageUrl ? 'url' : 'files',
                sourceUrl: originPageUrl,
                targetServiceId: targetExistingService?.id ?? null,
                serviceSlug,
                keyPrefix: jobKeyPrefix,
                keyHash: jobKeyHash,
                items: queueItems,
              },
              controller.signal,
            ),
            receiveBeatPromise,
          ]);

          serverAcceptedJob = true;
          if (controller.signal.aborted) return;

          activeJobIdRef.current = startedJob.id;
          const displayCreds = {
            rawKey: targetExistingService
              ? targetExistingService.apiKey
              : mintedKey!.rawKey,
            keyPrefix: jobKeyPrefix,
            keyHash: jobKeyHash,
            endpointUrl,
          };
          savePendingJobCredentials(currentUserId, {
            jobId: startedJob.id,
            slug: serviceSlug,
            apiKey: displayCreds.rawKey,
            keyPrefix: jobKeyPrefix,
            endpointUrl,
          });

          await monitorBackgroundMappingJob(
            startedJob,
            controller.signal,
            currentUserId,
            displayCreds,
          );
        } catch (err) {
          if (!serverAcceptedJob) {
            void cleanupOrphanedR2Uploads(browserUploadedCleanupList, {
              keepalive: controller.signal.aborted,
            });
          }
          if (
            controller.signal.aborted ||
            (err instanceof DOMException && err.name === 'AbortError')
          ) {
            return;
          }
          const msg = err instanceof Error ? err.message : t.app.uploadImageError;
          setBatchNotice(msg);
          const isPolicyErr = /(pol[íi]tica|policy|prohibid|forbidden)/i.test(msg);
          addNotification(currentUserId, {
            category: isPolicyErr ? 'service_rejected' : 'service_error',
            emoji: isPolicyErr ? '⚠️' : '🛠️',
            title: isPolicyErr
              ? tRef.current.notifications.serviceRejectedTitle
              : tRef.current.notifications.serviceErrorTitle,
            body: isPolicyErr
              ? tRef.current.notifications.serviceRejectedBody(msg)
              : tRef.current.notifications.serviceErrorBody,
          });
          setUploadStatuses((prev) => {
            const next = { ...prev };
            for (const qItem of queueItems) {
              next[qItem.clientItemId] = 'error';
            }
            return next;
          });
        }
      })();
    }, COMPRESSION_START_DELAY_MS);
  };

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!authUserRef.current) {
      event.target.value = '';
      return;
    }
    if (effectiveCorporatePauses.pauseStorage) {
      event.target.value = '';
      setExtractError(getPauseAttemptErrorText('storage'));
      return;
    }
    if (!fileList || fileList.length === 0) return;

    const allValidFiles = Array.from(fileList).filter(
      (file) =>
        file.type.startsWith('image/') ||
        /\.(jpe?g|png|webp|gif|avif|bmp|svg)$/i.test(file.name),
    );

    event.target.value = '';

    if (allValidFiles.length === 0) {
      setExtractError(t.app.invalidImageFilesError);
      return;
    }

    const currentUser = authUserRef.current;
    if (!canCreateOrAppendService(currentUser)) {
      setExtractError(getServiceLimitErrorText());
      return;
    }

    const isAdminExtractAccount =
      Boolean(ADMIN_EXTRACT_ONLY_EMAIL) &&
      currentUser?.email?.trim().toLowerCase() === ADMIN_EXTRACT_ONLY_EMAIL;
    const activeTier = accountPlanTierRef.current;
    const tierMaxImages = getClientPlanLimitsForTier(activeTier).maxImages;
    const remainingQuota = getRemainingFreeImages(currentUser);

    if (!isAdminExtractAccount && remainingQuota <= 0) {
      setExtractError(getImageQuotaErrorText());
      return;
    }

    const activeLimit = isAdminExtractAccount
      ? MAX_ADMIN_EXTRACT_IMAGES
      : remainingQuota;

    const validFiles = allValidFiles.slice(0, activeLimit);
    const tierActiveUsed =
      activeTier !== 'free' ? activeOrgImages : usedFreeImages;
    const overflowNotice =
      allValidFiles.length > activeLimit
        ? getOverflowLimitNoticeText(
            activeLimit,
            tierMaxImages,
            tierActiveUsed > 0,
          )
        : null;

    setPendingDomainBatch(null);
    extractAbortRef.current?.abort();
    cancelOngoingCompression();
    setIsExtracting(false);
    setExtractError(null);

    const activeBgUrl = activeBgImage?.url ?? null;
    objectUrlsRef.current.forEach((oldUrl) => {
      if (oldUrl !== activeBgUrl) {
        URL.revokeObjectURL(oldUrl);
      }
    });

    const newBlobUrls: string[] = [];
    const batchStamp = Date.now();
    const uploadedItems: CatalogImageItem[] = validFiles.map((file, idx) => {
      const objectUrl = URL.createObjectURL(file);
      newBlobUrls.push(objectUrl);

      const cleanTitle =
        file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim() || t.app.imageFallbackAlt(idx + 1);

      return {
        id: `local-${batchStamp}-${idx}-${file.lastModified}`,
        url: objectUrl,
        cleanUrl: `archivo/${file.name}`,
        alt: cleanTitle,
        originalBytes: file.size,
      };
    });

    objectUrlsRef.current =
      activeBgUrl && activeBgUrl.startsWith('blob:')
        ? [activeBgUrl, ...newBlobUrls]
        : newBlobUrls;

    setIsFileUploadFlow(false);
    setIsReadOnlyReplay(false);
    setShowCompressionBox(false);
    setCompressionStatuses({});
    setShowUploadBox(false);
    setUploadStatuses({});
    setShowReceiveBox(false);
    setReceiveStatuses({});
    setShowMapBox(false);
    setMapStatuses({});
    setMappedResults({});
    setCompressionResults({});
    setActiveJobStatus(null);
    setJobPlanBRolledBack(false);
    setJobPolicyBlocked(false);
    setJobLifecycleNotice(null);
    setActiveServiceCredentials(null);
    setBatchNotice(overflowNotice);
    setHasSearched(true);
    setCatalogImages(uploadedItems);
    setCatalogVersion((prev) => prev + 1);
    setPendingDomainBatch({
      items: uploadedItems,
      sources: validFiles.map((file) => ({ kind: 'file', file })),
      originUrl: null,
      overflowNotice,
      promptKind: 'files',
      step: 'rights',
      selectedTargetServiceId: null,
      selectedTargetServiceName: null,
    });
  };

  const handleSelectBackground = (item: CatalogImageItem) => {
    if (!hasAnimatedFirstBg) {
      setShouldAnimateBgEntry(true);
      setHasAnimatedFirstBg(true);
    } else {
      setShouldAnimateBgEntry(false);
    }
    setActiveBgImage(item);
  };

  const isDesktopSplitActive = isFileUploadFlow && showMapBox;
  isFullScreenRouteActiveRef.current = Boolean(
    isPlansRoute ||
      activePlanDetailId ||
      activeDocRoute ||
      isDashboardRoute ||
      httpStatusPage ||
      browserEndpointPayload !== null,
  );
  const showInitialBootMask = !isBootReadyForReveal({
    isRuntimeStatusResolved,
    isAuthResolved,
    isRecoveryChecking: recoveryProbeStatus === 'checking',
    isRouteBootLoading,
    isCheckingWelcomeSurvey:
      isCheckingWelcomeSurvey &&
      !activeDocRoute &&
      !isPlansRoute &&
      !activePlanDetailId,
    isAuthenticated: Boolean(authUser),
    isPlanTierResolved,
    hasBootSyncError: Boolean(bootSyncError),
  });
  const isCloudPageLoading = showInitialBootMask || isInterfaceTransitionLoading;
  const handleRetryBootSync = () => {
    setBootSyncError(null);
    pendingInitialHydrationRef.current = true;
    setIsRouteBootLoading(true);
    setBootRetryTick((tick) => tick + 1);
  };

  const handleReturnHomeFromStatus = () => {
    const showLanding = shouldShowLandingDashboard({
      routeKind: 'home',
      isAuthenticated: Boolean(authUserRef.current),
      hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
    });
    triggerBriefInterfaceLoader(
      () => {
        setHttpStatusPage(null);
        setBrowserEndpointPayload(null);
        applyRouteToState({ kind: 'home' });
        pushRouteUrl({ kind: 'home' }, 'push');
      },
      200,
      'full',
      () =>
        preloadRouteModule(
          { kind: 'home' },
          {
            isDesktop: isDesktopViewportRef.current,
            showLandingDashboard: showLanding,
          },
        ),
    );
  };

  const handleSubmitWelcomeSurvey = async (codes: WelcomeSurveyCodes) => {
    if (isDevSurveyPreview) {
      return { ok: true };
    }
    return submitMyWelcomeSurveySafe(codes);
  };

  const handleFinishWelcomeSurveyTransition = () => {
    const showLanding = shouldShowLandingDashboard({
      routeKind: 'home',
      isAuthenticated: Boolean(authUserRef.current),
      hasBrowserAccountFlag: hasCreatedAccountInBrowser(),
    });
    triggerBriefInterfaceLoader(
      () => {
        setShowWelcomeSurvey(false);
        if (typeof window !== 'undefined' && isDevSurveyPreview) {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('test_survey');
          window.history.replaceState(
            null,
            '',
            cleanUrl.pathname + cleanUrl.search + cleanUrl.hash,
          );
        }
      },
      260,
      'full',
      () =>
        preloadRouteModule(
          { kind: 'home' },
          {
            isDesktop: isDesktopViewportRef.current,
            showLandingDashboard: showLanding,
          },
        ),
    );
  };

  useEffect(() => {
    if (typeof window === 'undefined' || isRouteBootLoading) return;
    let effectivePath = window.location.pathname;
    if (httpStatusPage || browserEndpointPayload !== null) {
      effectivePath = window.location.pathname;
    } else if (activeDocRoute) {
      effectivePath = buildAppRoutePath({ kind: 'doc', docId: activeDocRoute });
    } else if (activePlanDetailId) {
      effectivePath = getCanonicalPlanDetailPath(activePlanDetailId);
    } else if (isPlansRoute) {
      effectivePath = PLANS_PATH;
    } else if (isImageBankOpen) {
      effectivePath = IMAGE_BANK_PATH;
    } else if (isAuthOpen && !authUser) {
      effectivePath = LOGIN_PATH;
    } else if (isDashboardRoute) {
      effectivePath = '/';
    }

    syncClientRouteSeo(effectivePath, {
      preserveTitle: Boolean(activeDocRoute || isPlansRoute || activePlanDetailId),
    });
  }, [
    activeDocRoute,
    activePlanDetailId,
    authUser,
    browserEndpointPayload,
    httpStatusPage,
    isAuthOpen,
    isDashboardRoute,
    isImageBankOpen,
    isPlansRoute,
    isRouteBootLoading,
  ]);

  const currentEffectiveViewPath = (() => {
    if (httpStatusPage || browserEndpointPayload !== null) {
      return typeof window !== 'undefined' ? window.location.pathname : '/';
    }
    if (activeDocRoute) {
      return buildAppRoutePath({ kind: 'doc', docId: activeDocRoute });
    }
    if (activePlanDetailId) {
      return getCanonicalPlanDetailPath(activePlanDetailId);
    }
    if (isPlansRoute) {
      return PLANS_PATH;
    }
    if (isImageBankOpen) {
      return IMAGE_BANK_PATH;
    }
    if (isAuthOpen && !authUser) {
      return LOGIN_PATH;
    }
    if (activeChatServiceId) {
      return SEARCH_IA_PATH;
    }
    if (isDesktopMenuOpen && desktopMenuView !== 'menu') {
      if (desktopMenuView === 'traffic-filter') {
        return buildAppRoutePath({
          kind: 'traffic-filter',
          period: trafficFilterPeriod,
        });
      }
      if (desktopMenuView === 'cloud-api-no-code') {
        return buildAppRoutePath(
          cloudApiNoCodeScope === 'all'
            ? { kind: 'cloud-api-no-code' }
            : { kind: 'cloud-api-no-code', scope: cloudApiNoCodeScope },
        );
      }
      return buildAppRoutePath({ kind: desktopMenuView });
    }
    if (isMobileNotificationsOpen) return NOTIFICATIONS_PATH;
    if (isMobileQuotaOpen) return QUOTA_PATH;
    if (isMobileInstructionsOpen) return INSTRUCTIONS_PATH;
    if (isMobileCloudApiOpen) {
      const cloudKind = cloudApiRouteKindFromSubView(mobileCloudApiSubView);
      if (cloudKind === 'cloud-api-no-code') {
        return buildAppRoutePath(
          cloudApiNoCodeScope === 'all'
            ? { kind: 'cloud-api-no-code' }
            : { kind: 'cloud-api-no-code', scope: cloudApiNoCodeScope },
        );
      }
      return buildAppRoutePath({ kind: cloudKind });
    }
    if (isMobileAccountModalOpen) return GOOGLE_ACCOUNT_PATH;
    if (isMobileLanguageModalOpen) return LANGUAGE_PATH;
    if (isMobileConnectServerOpen) return CONNECT_SERVER_PATH;
    if (isMobileSyncSecretOpen) return SYNC_SECRET_PATH;
    if (isMobileAdvancedSettingsOpen) return ADVANCED_SETTINGS_PATH;
    if (isMobilePanelOpen) {
      if (mobilePanelSubView === 'traffic-filter') {
        return buildAppRoutePath({
          kind: 'traffic-filter',
          period: trafficFilterPeriod,
        });
      }
      return buildAppRoutePath({ kind: mobilePanelSubView });
    }
    if (isDashboardRoute) {
      return DASHBOARD_PATH;
    }
    return typeof window !== 'undefined' ? window.location.pathname : '/';
  })();

  const isRecoveryActive = recoveryProbeStatus === 'active';
  const activeSuspension = useMemo(
    () =>
      activeDocRoute
        ? null
        : matchSuspendedRoute(currentEffectiveViewPath, suspendedServices),
    [activeDocRoute, currentEffectiveViewPath, suspendedServices],
  );
  const effectiveSuspension = isRecoveryActive ? null : activeSuspension;

  const canReturnHomeFromSuspension = useMemo(() => {
    if (!effectiveSuspension || effectiveSuspension.targetType !== 'route') {
      return false;
    }
    if (matchSuspendedRoute('/', suspendedServices)) {
      return false;
    }
    const homeFallsBackToDashboard = !authUser && !hasCreatedAccountInBrowser();
    if (homeFallsBackToDashboard && matchSuspendedRoute(DASHBOARD_PATH, suspendedServices)) {
      return false;
    }
    return true;
  }, [effectiveSuspension, suspendedServices, authUser]);

  const handleRecoverySwitchAccount = async () => {
    if (isSwitchingRecoveryAccount) return;
    setIsSwitchingRecoveryAccount(true);
    try {
      await handleSignOut();
      recoveryAutoAuthPromptedRef.current = true;
      setShouldMountAuthDrawer(true);
      setIsAuthOpen(true);
    } finally {
      setIsSwitchingRecoveryAccount(false);
    }
  };

  return (
    <>
      <PageCloudLoader
        visible={isCloudPageLoading}
        placement={showInitialBootMask ? 'full' : cloudLoaderPlacement}
        errorMessage={showInitialBootMask ? bootSyncError : null}
        onRetry={showInitialBootMask && bootSyncError ? handleRetryBootSync : undefined}
      />
      {showInitialBootMask ? null : isRecoveryActive ? (
        authUser && isPlanTierResolved && isPanelAdmin && isAdminPanelOpen ? (
          <div className="min-h-dvh w-full bg-white" />
        ) : (
          <AdminRecoveryScreen
            mode={
              !isAuthResolved || (authUser && !isPlanTierResolved)
                ? 'loading'
                : authUser && isPlanTierResolved && !isPanelAdmin
                  ? 'unauthorized'
                  : 'sign-in'
            }
            userEmail={authUser?.email || ''}
            switchingAccount={isSwitchingRecoveryAccount}
            onOpenSignIn={() => {
              setShouldMountAuthDrawer(true);
              setIsAuthOpen(true);
            }}
            onSwitchAccount={() => void handleRecoverySwitchAccount()}
            onExit={exitRecoveryMode}
          />
        )
      ) : authUser &&
        accountModeration &&
        (accountModeration.status === 'review' ||
          accountModeration.status === 'blocked') ? (
        <AccountModerationScreen
          email={authUser.email || ''}
          moderation={accountModeration}
          onSignOut={() => void handleSignOut()}
        />
      ) : effectiveSuspension ? (
        <ServiceSuspendedScreen
          scope={effectiveSuspension.targetType}
          onGoHome={
            canReturnHomeFromSuspension
              ? () => navigateToAppRoute({ kind: 'home' })
              : undefined
          }
        />
      ) : httpStatusPage ? (
        <HttpStatusView
          status={httpStatusPage.status}
          suspendMessage={httpStatusPage.suspendMessage}
          onGoHome={handleReturnHomeFromStatus}
        />
      ) : browserEndpointPayload !== null ? (
        <BrowserEndpointJsonView
          data={browserEndpointPayload}
          onGoHome={handleReturnHomeFromStatus}
        />
      ) : activeDocRoute === 'contact' ? (
        <Suspense fallback={<div className="min-h-dvh w-full bg-white" />}>
          <LazyContactSupportPage
            onClose={closeDocumentationRoute}
            onNavigateDoc={(nextDocId) =>
              openDocumentationRoute(nextDocId, {
                fromAuth: docReturnToAuthRef.current,
                fromPlans: docReturnToPlansRef.current,
                fromPlanDetail: docReturnToPlanDetailRef.current,
                fromDashboard: docReturnToDashboardRef.current,
              })
            }
          />
        </Suspense>
      ) : activeDocRoute ? (
        <Suspense fallback={<div className="min-h-dvh w-full bg-white" />}>
          <LazyLegalDocumentPage
            docId={activeDocRoute}
            onClose={closeDocumentationRoute}
            onNavigateDoc={(nextDocId) =>
              openDocumentationRoute(nextDocId, {
                fromAuth: docReturnToAuthRef.current,
                fromPlans: docReturnToPlansRef.current,
                fromPlanDetail: docReturnToPlanDetailRef.current,
                fromDashboard: docReturnToDashboardRef.current,
              })
            }
          />
        </Suspense>
      ) : activePlanDetailId ? (
        <Suspense fallback={<div className="min-h-dvh w-full bg-white" />}>
          <LazyPlanDetailPage
            planId={activePlanDetailId}
            autoRenew={planAutoRenew}
            onBackToPlans={closePlanDetailRoute}
            onOpenDocumentation={(docId) =>
              openDocumentationRoute(docId, {
                fromPlanDetail: activePlanDetailId,
                fromDashboard: plansReturnToDashboardRef.current,
              })
            }
            isAuthenticated={Boolean(authUser)}
            currentPlanTier={accountPlanTier}
            onRequireAuth={openAuthFlow}
            onBillingUpdated={async () => {
              if (authUserRef.current) {
                await syncAccountWorkspaceFromServer(authUserRef.current);
                void pullAndIngestServerNotifications(authUserRef.current.id, tRef.current);
              }
            }}
          />
        </Suspense>
      ) : isPlansRoute ? (
        <Suspense fallback={<div className="min-h-dvh w-full bg-white" />}>
          <LazyPlanesPage
            onClose={closePlansRoute}
            onOpenPlanDetail={openPlanDetailRoute}
            onOpenDocumentation={(docId) =>
              openDocumentationRoute(docId, {
                fromPlans: true,
                fromDashboard: plansReturnToDashboardRef.current,
              })
            }
            autoRenew={planAutoRenew}
            onChangeAutoRenew={handleChangePlanAutoRenew}
            isAuthenticated={Boolean(authUser)}
            currentPlanTier={accountPlanTier}
            onRequireAuth={openAuthFlow}
            onBillingUpdated={async () => {
              if (authUserRef.current) {
                await syncAccountWorkspaceFromServer(authUserRef.current);
                void pullAndIngestServerNotifications(authUserRef.current.id, tRef.current);
              }
            }}
          />
        </Suspense>
      ) : showWelcomeSurvey ? (
        <Suspense fallback={<div className="min-h-dvh w-full bg-white" />}>
          <LazyWelcomeSurveyOverlay
            open={showWelcomeSurvey}
            onSubmitAnswers={handleSubmitWelcomeSurvey}
            onFinishTransition={handleFinishWelcomeSurveyTransition}
          />
        </Suspense>
      ) : isDashboardRoute && !devOrgAmbientPreview ? (
        <Suspense fallback={<div className="min-h-dvh w-full bg-white" />}>
          <LazyDashboardPresentationPage
            isAuthenticated={Boolean(authUser)}
            onOpenAuth={openAuthFlow}
            onOpenWorkspace={() => navigateToAppRoute({ kind: 'home' })}
            onOpenPlans={() => openPlansRoute(true)}
            onOpenDocumentation={(docId) =>
              openDocumentationRoute(docId, { fromDashboard: true })
            }
          />
        </Suspense>
      ) : (
        <main
          className={`bg-white lg:bg-[#0e1013] relative min-h-dvh w-full overflow-x-hidden flex flex-row items-stretch ${
            isDesktopSplitActive ? 'lg:h-dvh lg:overflow-hidden' : ''
          }`}
        >
      {/* Mobile-only clean white backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden bg-white lg:hidden"
      />

      {/* Desktop-only AI-generated daytime desert background */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 hidden lg:block overflow-hidden bg-[#0e1013]"
      >
        <img
          src={desktopDesertBg}
          alt=""
          width={1600}
          height={900}
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/40" />
      </div>

      {/* Desktop URL-selected background override activated via eye icon */}
      {activeBgImage && (
        <motion.div
          key={shouldAnimateBgEntry ? 'first-bg-reveal' : 'instant-bg-swap'}
          aria-hidden="true"
          initial={
            shouldAnimateBgEntry && !shouldReduceMotion
              ? {
                  clipPath: 'inset(3% 1.25% 3% 85% round 22px)',
                  opacity: 0,
                }
              : false
          }
          animate={
            shouldAnimateBgEntry && !shouldReduceMotion
              ? {
                  clipPath: [
                    'inset(3% 1.25% 3% 85% round 22px)',
                    'inset(3% 1.25% 3% 85% round 22px)',
                    'inset(0% 0% 0% 0% round 0px)',
                  ],
                  opacity: [0, 1, 1],
                }
              : {
                  clipPath: 'inset(0% 0% 0% 0% round 0px)',
                  opacity: 1,
                }
          }
          transition={
            shouldAnimateBgEntry && !shouldReduceMotion
              ? {
                  duration: 1.25,
                  times: [0, 0.24, 1],
                  ease: [0.22, 1, 0.36, 1],
                }
              : { duration: 0 }
          }
          className="pointer-events-none select-none fixed inset-0 z-[2] hidden lg:block overflow-hidden"
        >
          <img
            src={activeBgImage.url}
            alt=""
            referrerPolicy="no-referrer"
            decoding="sync"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-slate-950/20" />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/35" />
        </motion.div>
      )}

      {/* Desktop-only left-to-right 50% Image Bank panel with matching background */}
      {shouldMountImageBankPanel && (
        <Suspense fallback={null}>
          <LazyDesktopImageBankPanel
            open={isDesktopImageBankActive}
            query={imageBankQuery}
            onChangeQuery={handleImageBankQueryChange}
            onSearchSubmit={() => void handleImageBankSearch()}
            results={imageBankResults}
            isSearching={isImageBankSearching}
            hasSearched={hasSearchedImageBank}
            searchError={imageBankError}
            cooldownMessage={imageBankCooldownMessage}
            guestIpBlockedNotice={imageBankGuestIpBlockedNotice}
            savedImages={savedImageBankItems}
            savedIds={savedImageBankIds}
            onToggleSaveImage={handleToggleSaveImageBankItem}
            onRemoveSavedImage={handleRemoveSavedImageBankItem}
            showSaved={isImageBankSavedView}
            onToggleSaved={() => setIsImageBankSavedView((prev) => !prev)}
            onCloseSaved={() => setIsImageBankSavedView(false)}
            backgroundUrl={activeBgImage?.url || desktopDesertBg}
            onClose={closeImageBank}
            turnstileOpen={Boolean(imageBankTurnstilePrompt)}
            turnstileSiteKey={imageBankTurnstileConfig.siteKey}
            turnstileIsSignedIn={Boolean(authUser)}
            turnstileVerifying={Boolean(imageBankTurnstilePrompt?.verifying)}
            turnstileError={imageBankTurnstilePrompt?.error ?? null}
            turnstileResetKey={imageBankTurnstilePrompt?.resetKey ?? 0}
            onTurnstileToken={handleImageBankTurnstileToken}
            onTurnstileWidgetError={handleImageBankTurnstileWidgetError}
            onTurnstileRetry={handleImageBankTurnstileRetry}
            onTurnstileCancel={handleImageBankTurnstileCancel}
          />
        </Suspense>
      )}

      {/* Primary workspace column: shifts smoothly left/right when either 50% desktop panel opens */}
      <div
        className={`relative z-10 flex-1 min-w-0 flex flex-col items-center px-4 sm:px-5 lg:px-6 pt-3.5 sm:pt-4 lg:pt-5 pb-6 lg:pb-8 ${
          isDesktopSplitActive ? 'lg:h-dvh lg:overflow-hidden' : 'min-h-dvh'
        }`}
      >
        {/* Top header: corners hug edges; URL bar shifts compactly left when split Stage 5 is active on desktop */}
        <header
          className={`relative z-30 w-full shrink-0 flex flex-col gap-2.5 lg:items-center lg:gap-4 transition-all duration-500 ${
            isDesktopSplitActive
              ? 'lg:grid lg:grid-cols-[auto_minmax(0,360px)_1fr]'
              : 'lg:grid lg:grid-cols-[1fr_minmax(0,768px)_1fr] lg:gap-6'
          }`}
        >
        {/* Top row on mobile (Logo left + Guest icon right); split into outer grid tracks on desktop */}
        <div className="flex items-center justify-between lg:contents">
          <div className="flex items-center justify-start lg:justify-self-start shrink-0">
            <SearchLinkLogo onDarkBackground="desktop" />
          </div>

          {/* Mobile top-right guest sketch or interactive authenticated avatar */}
          <div className="flex items-center justify-end lg:hidden">
            <GuestAvatarSketch
              variant="light"
              expanded={authUser ? isMobileMenuOpen : isAuthOpen}
              user={authUser}
              hasPaidPlan={hasPaidAccountCrown}
              paidPlanTier={resolvedPaidCrownTier}
              unreadCount={unreadNotificationsCount}
              onClick={() => {
                if (authUser) {
                  setIsMobileMenuOpen((prev) => !prev);
                } else {
                  openAuthFlow();
                }
              }}
            />
          </div>
        </div>

        <motion.div
          layout
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`w-full flex flex-col ${
            isDesktopSplitActive
              ? 'max-w-3xl mx-auto lg:max-w-[360px] lg:mx-0'
              : 'max-w-3xl mx-auto'
          }`}
        >
          <div className="flex items-center w-full">
            <motion.button
              type="button"
              onClick={() => {
                if (!authUser || isMobileImageBankActive) return;
                if (effectiveCorporatePauses.pauseStorage) {
                  setExtractError(getPauseAttemptErrorText('storage'));
                  return;
                }
                fileInputRef.current?.click();
              }}
              disabled={isExtracting || isMobileImageBankActive}
              aria-disabled={!authUser || isMobileImageBankActive}
              aria-hidden={isMobileImageBankActive}
              tabIndex={isMobileImageBankActive ? -1 : undefined}
              aria-label={t.app.uploadImagesAria}
              title={authUser ? t.app.uploadImagesTitle : undefined}
              initial={false}
              animate={{
                width: isMobileImageBankActive
                  ? 0
                  : isDesktopViewport
                    ? isDesktopSplitActive
                      ? 44
                      : 48
                    : 44,
                marginRight: isMobileImageBankActive
                  ? 0
                  : isDesktopViewport
                    ? 12
                    : 8,
                opacity: isMobileImageBankActive ? 0 : 1,
                scale: isMobileImageBankActive ? 0.65 : 1,
                borderWidth: isMobileImageBankActive ? 0 : 1,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
              }
              className={`order-1 ${
                isDesktopSplitActive ? 'h-11' : 'h-11 lg:h-12'
              } ${
                isMobileImageBankActive
                  ? 'overflow-hidden pointer-events-none'
                  : 'ring-1 ring-inset ring-white/85 lg:ring-0'
              } shrink-0 rounded-full flex items-center justify-center bg-white/40 lg:bg-white/95 backdrop-blur-xl lg:backdrop-blur-md border border-slate-900/12 lg:border-white/85 text-blue-600/85 lg:text-slate-600 shadow-[0_8px_28px_-6px_rgba(37,99,235,0.12),0_2px_8px_-2px_rgba(15,23,42,0.06)] lg:shadow-[0_12px_36px_-6px_rgba(0,0,0,0.4)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 lg:focus-visible:ring-white disabled:opacity-60 disabled:cursor-not-allowed ${
                authUser
                  ? 'hover:bg-white/75 lg:hover:bg-white hover:text-blue-700 lg:hover:text-slate-900 active:scale-95 cursor-pointer'
                  : 'opacity-45 lg:opacity-55 cursor-default'
              }`}
            >
              <Upload className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
            </motion.button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              disabled={!authUser}
              onChange={handleFilesSelected}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />

            <form
              onSubmit={
                isMobileImageBankActive
                  ? (e) => {
                      e.preventDefault();
                      void handleImageBankSearch();
                    }
                  : handleSubmit
              }
              role="search"
              aria-label={
                isMobileImageBankActive
                  ? t.imageBank.panelAria
                  : t.app.pasteUrlFormAria
              }
              className="order-3 lg:order-2 flex-1 min-w-0"
            >
              <div
                className={`group flex items-center ${
                  isDesktopSplitActive ? 'h-11' : 'h-11 lg:h-12'
                } w-full rounded-full px-4 lg:px-4.5 bg-white/40 lg:bg-white/95 backdrop-blur-xl lg:backdrop-blur-md border border-slate-900/12 lg:border-white/85 ring-1 ring-inset ring-white/85 lg:ring-0 shadow-[0_8px_28px_-6px_rgba(37,99,235,0.12),0_2px_8px_-2px_rgba(15,23,42,0.06)] lg:shadow-[0_12px_36px_-6px_rgba(0,0,0,0.4)] transition-all duration-150 focus-within:bg-white/75 lg:focus-within:bg-white focus-within:border-blue-500/45 lg:focus-within:border-white focus-within:shadow-[0_10px_34px_-6px_rgba(37,99,235,0.2)] lg:focus-within:shadow-[0_14px_42px_-6px_rgba(0,0,0,0.48)]`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isMobileImageBankActive ? (
                    <motion.div
                      key="mobile-image-bank-bar"
                      initial={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                      }
                      transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                      className="flex items-center gap-2.5 w-full min-w-0"
                    >
                      <PenLine
                        className="w-4 h-4 text-blue-600/85 shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        ref={imageBankMobileInputRef}
                        type="text"
                        enterKeyHint="search"
                        value={imageBankQuery}
                        onChange={(e) => handleImageBankQueryChange(e.target.value)}
                        placeholder={t.imageBank.placeholder}
                        aria-label={t.imageBank.inputAria}
                        spellCheck={false}
                        className="flex-1 min-w-0 bg-transparent text-[14px] sm:text-[15px] font-normal text-slate-900 placeholder:text-slate-500 focus:outline-none"
                      />
                      {isImageBankSearching && (
                        <Loader2
                          className="w-4 h-4 text-blue-600 animate-spin shrink-0"
                          aria-label={t.imageBank.searchingAria}
                        />
                      )}
                      <button
                        type="button"
                        onClick={closeImageBank}
                        aria-label={t.imageBank.closeAria}
                        className="flex items-center justify-center w-7 h-7 -mr-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-white/60 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="url-input-bar"
                      initial={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                      }
                      transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                      className="flex items-center gap-2.5 lg:gap-3 w-full min-w-0"
                    >
                      <Link2
                        className="w-4 h-4 text-blue-600/75 lg:text-slate-400 shrink-0 transition-colors duration-150 group-focus-within:text-blue-600 lg:group-focus-within:text-slate-700"
                        aria-hidden="true"
                      />
                      <input
                        ref={inputRef}
                        type="text"
                        inputMode="url"
                        value={url}
                        onPaste={(e) => {
                          const pasted = e.clipboardData?.getData('text') ?? '';
                          if (pasted && rejectIfBlockedDomain(pasted)) {
                            e.preventDefault();
                          }
                        }}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          if (rejectIfBlockedDomain(nextVal)) return;
                          setUrl(nextVal);
                          if (extractError) setExtractError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.currentTarget.blur();
                          }
                        }}
                        placeholder={t.app.urlPlaceholder}
                        aria-label={t.app.urlInputAria}
                        autoComplete="url"
                        spellCheck={false}
                        className="flex-1 min-w-0 bg-transparent text-[14px] sm:text-[15px] font-normal text-slate-900 placeholder:text-slate-500 lg:placeholder:text-slate-400 focus:outline-none"
                      />
                      {isExtracting ? (
                        <Loader2
                          className="w-4 h-4 text-blue-600 lg:text-slate-700 animate-spin shrink-0"
                          aria-label={t.app.extractingAria}
                        />
                      ) : (
                        url.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setUrl('');
                              setExtractError(null);
                            }}
                            aria-label={t.app.clearUrlAria}
                            className="flex items-center justify-center w-7 h-7 -mr-1.5 rounded-full text-slate-500 lg:text-slate-400 hover:text-slate-800 hover:bg-white/60 lg:hover:bg-slate-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 lg:focus-visible:ring-slate-400 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </form>

            {/* Image Bank icon button: sits beside Upload on mobile left, symmetric right on desktop */}
            <motion.button
              type="button"
              onClick={handleToggleImageBank}
              disabled={isMobileImageBankActive}
              aria-hidden={isMobileImageBankActive}
              tabIndex={isMobileImageBankActive ? -1 : undefined}
              aria-expanded={isImageBankOpen}
              aria-label={t.imageBank.openAria}
              title={t.imageBank.openTitle}
              initial={false}
              animate={{
                width: isMobileImageBankActive
                  ? 0
                  : isDesktopViewport
                    ? isDesktopSplitActive
                      ? 44
                      : 48
                    : 44,
                marginLeft: isMobileImageBankActive
                  ? 0
                  : isDesktopViewport
                    ? 12
                    : 0,
                marginRight: isMobileImageBankActive
                  ? 0
                  : isDesktopViewport
                    ? 0
                    : 10,
                opacity: isMobileImageBankActive ? 0 : 1,
                scale: isMobileImageBankActive ? 0.65 : 1,
                borderWidth: isMobileImageBankActive ? 0 : 1,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
              }
              className={`order-2 lg:order-3 ${
                isDesktopSplitActive ? 'h-11' : 'h-11 lg:h-12'
              } ${
                isMobileImageBankActive
                  ? 'overflow-hidden pointer-events-none'
                  : 'ring-1 ring-inset ring-white/85 lg:ring-0'
              } shrink-0 rounded-full flex items-center justify-center backdrop-blur-xl lg:backdrop-blur-md border shadow-[0_8px_28px_-6px_rgba(37,99,235,0.12),0_2px_8px_-2px_rgba(15,23,42,0.06)] lg:shadow-[0_12px_36px_-6px_rgba(0,0,0,0.4)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 lg:focus-visible:ring-white cursor-pointer hover:bg-white/75 lg:hover:bg-white hover:text-blue-700 lg:hover:text-slate-900 active:scale-95 ${
                isDesktopImageBankActive
                  ? 'bg-white/75 lg:bg-white border-blue-500/40 lg:border-white text-blue-700 lg:text-slate-950'
                  : 'bg-white/40 lg:bg-white/95 border-slate-900/12 lg:border-white/85 text-blue-600/85 lg:text-slate-600'
              }`}
            >
              <PenLine className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
            </motion.button>

            {/* Mobile-only Saved Images icon button right next to the Pexels input */}
            <motion.button
              type="button"
              onClick={() => {
                if (!isMobileImageBankActive) return;
                setIsImageBankSavedView((prev) => !prev);
              }}
              disabled={!isMobileImageBankActive}
              aria-hidden={!isMobileImageBankActive}
              aria-pressed={isImageBankSavedView}
              tabIndex={isMobileImageBankActive ? undefined : -1}
              aria-label={t.imageBank.savedAria}
              title={t.imageBank.savedTitle}
              initial={false}
              animate={{
                width: isMobileImageBankActive ? 44 : 0,
                marginLeft: isMobileImageBankActive ? 10 : 0,
                opacity: isMobileImageBankActive ? 1 : 0,
                scale: isMobileImageBankActive ? 1 : 0.65,
                borderWidth: isMobileImageBankActive ? 1 : 0,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
              }
              className={`order-4 relative lg:hidden h-11 ${
                isMobileImageBankActive
                  ? 'ring-1 ring-inset ring-white/85'
                  : 'overflow-hidden pointer-events-none'
              } shrink-0 rounded-full flex items-center justify-center backdrop-blur-xl border shadow-[0_8px_28px_-6px_rgba(37,99,235,0.12),0_2px_8px_-2px_rgba(15,23,42,0.06)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 cursor-pointer active:scale-95 ${
                isImageBankSavedView
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white/40 border-slate-900/12 text-blue-600/85 hover:bg-white/75 hover:text-blue-700'
              }`}
            >
              <Bookmark
                className={`w-4.5 h-4.5 shrink-0 ${isImageBankSavedView ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              {isMobileImageBankActive && savedImageBankItems.length > 0 && !isImageBankSavedView && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-950 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums shadow"
                >
                  {savedImageBankItems.length}
                </span>
              )}
            </motion.button>
          </div>

          {isMobileImageBankActive ? (
            <div className="mt-2.5 px-3 text-center">
              {imageBankGuestIpBlockedNotice ? (
                <p
                  role="alert"
                  className="mb-2 px-2 text-[11px] sm:text-xs font-medium leading-snug text-red-600 text-center"
                >
                  {imageBankGuestIpBlockedNotice}
                </p>
              ) : (
                imageBankCooldownMessage && (
                  <p
                    role="status"
                    className="mb-2 px-2 text-[11px] sm:text-xs font-medium leading-snug text-red-600 text-center tabular-nums"
                  >
                    {imageBankCooldownMessage}
                  </p>
                )
              )}
              <p className="text-xs font-semibold tracking-tight text-black">
                {t.imageBank.brandTitle}
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs font-normal leading-snug text-black">
                {t.imageBank.publicBankNotice}{' '}
                <a
                  href="https://www.pexels.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
                >
                  {t.imageBank.publicBankLinkLabel}
                </a>
                {' · '}
                <a
                  href="https://pixabay.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
                >
                  {t.imageBank.publicBankSecondLinkLabel}
                </a>
              </p>

              {imageBankTurnstilePrompt && (
                <div className="mt-3">
                  <ImageBankTurnstileBox
                    open={Boolean(imageBankTurnstilePrompt)}
                    siteKey={imageBankTurnstileConfig.siteKey}
                    isSignedIn={Boolean(authUser)}
                    isVerifying={imageBankTurnstilePrompt.verifying}
                    error={imageBankTurnstilePrompt.error}
                    resetKey={imageBankTurnstilePrompt.resetKey}
                    variant="mobile"
                    onToken={handleImageBankTurnstileToken}
                    onWidgetError={handleImageBankTurnstileWidgetError}
                    onRetry={handleImageBankTurnstileRetry}
                    onCancel={handleImageBankTurnstileCancel}
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              {!authUser && guestIpBlocked ? (
                <p
                  role="alert"
                  className="mt-2 px-3 text-[11px] sm:text-xs font-medium leading-snug text-rose-600 lg:text-rose-200 lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center"
                >
                  {t.app.guestIpBlockedError}
                </p>
              ) : extractError ? (
                <p
                  role="alert"
                  className="mt-2 px-4 text-xs font-medium text-rose-600 lg:text-rose-200 lg:drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] text-center"
                >
                  {extractError}
                </p>
              ) : pendingDomainBatch ? (
                isWaitingPendingDomainImages ? (
                  <p
                    role="status"
                    className="mt-2 px-3 text-[11px] sm:text-xs font-normal leading-snug text-black lg:text-white lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center tabular-nums"
                  >
                    <span>
                      {t.app.domainImagesLoadingStatus(
                        pendingDomainSettledCount,
                        pendingDomainItems.length,
                      )}
                    </span>{' '}
                    <button
                      type="button"
                      onClick={handleCancelDomainBatch}
                      className="bg-transparent border-0 p-0 ml-1.5 text-[11px] sm:text-xs font-semibold text-red-600 lg:text-red-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                    >
                      {t.app.domainPromptCancel}
                    </button>
                  </p>
                ) : pendingDomainBatch.step === 'rights' ? (
                  <p
                    role="status"
                    className="mt-2 px-3 text-[11px] sm:text-xs font-normal leading-snug text-black lg:text-white lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center"
                  >
                    <span>{t.app.domainRightsPromptQuestion}</span>{' '}
                    <span className="inline-flex items-center gap-3.5 ml-1.5">
                      <button
                        type="button"
                        onClick={handleCancelDomainBatch}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-red-600 lg:text-red-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.domainPromptCancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleAcceptDomainRights}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-blue-600 lg:text-sky-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.domainRightsPromptConfirm}
                      </button>
                    </span>
                  </p>
                ) : pendingDomainBatch.step === 'continue' ? (
                  <p
                    role="status"
                    className="mt-2 px-3 text-[11px] sm:text-xs font-normal leading-snug text-black lg:text-white lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center"
                  >
                    <span>
                      {pendingDomainBatch.promptKind === 'savedCatalog'
                        ? t.app.savedCatalogPromptQuestion
                        : t.app.domainPromptQuestion}
                    </span>{' '}
                    <span className="inline-flex items-center gap-3.5 ml-1.5">
                      <button
                        type="button"
                        onClick={handleCancelDomainBatch}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-red-600 lg:text-red-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.domainPromptCancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDomainContinue}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-blue-600 lg:text-sky-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {pendingDomainBatch.promptKind === 'savedCatalog'
                          ? t.app.domainRightsPromptConfirm
                          : t.app.domainPromptContinue}
                      </button>
                    </span>
                  </p>
                ) : pendingDomainBatch.step === 'destination' ? (
                  <p
                    role="status"
                    className="mt-2 px-3 text-[11px] sm:text-xs font-normal leading-snug text-black lg:text-white lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center"
                  >
                    <span>{t.app.serviceDestinationPromptQuestion}</span>{' '}
                    <span className="inline-flex flex-wrap items-center justify-center gap-y-1 ml-1">
                      {!isFreeServiceLimitReached(authUser) && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSelectBatchDestination(null)}
                            className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-blue-600 lg:text-sky-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                          >
                            {t.app.serviceDestinationNewOption}
                          </button>
                          {orgServices.length > 0 && (
                            <span className="mr-1.5 opacity-75">,</span>
                          )}
                        </>
                      )}
                      {orgServices.map((srv, idx) => (
                        <span key={srv.id} className="inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => handleSelectBatchDestination(srv)}
                            className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-blue-600 lg:text-sky-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                          >
                            {srv.name}
                          </button>
                          {idx < orgServices.length - 1 && (
                            <span className="mr-1.5 opacity-75">,</span>
                          )}
                        </span>
                      ))}
                      <button
                        type="button"
                        onClick={handleCancelDomainBatch}
                        className="bg-transparent border-0 p-0 ml-3 text-[11px] sm:text-xs font-semibold text-red-600 lg:text-red-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.domainPromptCancel}
                      </button>
                    </span>
                  </p>
                ) : pendingDomainBatch.step === 'confirm_destination' ? (
                  <p
                    role="status"
                    className="mt-2 px-3 text-[11px] sm:text-xs font-normal leading-snug text-black lg:text-white lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center"
                  >
                    <span>
                      {pendingDomainBatch.selectedTargetServiceId === null
                        ? t.app.serviceDestinationConfirmNew
                        : t.app.serviceDestinationConfirmExisting(
                            pendingDomainBatch.selectedTargetServiceName ||
                              t.notifications.defaultServiceName,
                          )}
                    </span>{' '}
                    <span className="inline-flex items-center gap-3.5 ml-1.5">
                      <button
                        type="button"
                        onClick={handleBackToDestinationSelection}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-slate-600 lg:text-slate-300 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.serviceDestinationChange}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelDomainBatch}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-red-600 lg:text-red-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.domainPromptCancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmBatchDestination}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-blue-600 lg:text-sky-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.domainRightsPromptConfirm}
                      </button>
                    </span>
                  </p>
                ) : (
                  <p
                    role="status"
                    className="mt-2 px-3 text-[11px] sm:text-xs font-normal leading-snug text-black lg:text-white lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center"
                  >
                    <span>{t.app.compressionFormatPromptQuestion}</span>{' '}
                    <span className="inline-flex items-center gap-3.5 ml-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectBatchCompressionFormat('webp')}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-blue-600 lg:text-sky-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.compressionFormatWebpOption}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectBatchCompressionFormat('jpeg')}
                        className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-semibold text-red-600 lg:text-red-400 hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {t.app.compressionFormatJpgOption}
                      </button>
                    </span>
                  </p>
                )
              ) : (
                batchNotice ? (
                  <p
                    role="status"
                    className="mt-2 px-3 text-[11px] sm:text-xs font-normal leading-snug text-black lg:text-white lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-center"
                  >
                    {batchNotice}
                  </p>
                ) : (
                  <p className="mt-2 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => openDocumentationRoute('catalog-extraction')}
                      className="bg-transparent border-0 p-0 text-[11px] sm:text-xs font-medium leading-snug text-blue-600 lg:text-sky-400 lg:drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
                    >
                      {t.app.storageFirstDocLink}
                    </button>
                  </p>
                )
              )}
            </>
          )}
        </motion.div>

        {/* Desktop top-right guest sketch or interactive Google avatar */}
        <div className="hidden lg:flex lg:justify-self-end items-center justify-end">
          <GuestAvatarSketch
            variant="dark"
            expanded={authUser ? isDesktopMenuOpen : isAuthOpen}
            user={authUser}
            hasPaidPlan={hasPaidAccountCrown}
            paidPlanTier={resolvedPaidCrownTier}
            unreadCount={unreadNotificationsCount}
            onClick={() => {
              closeImageBank();
              if (authUser) {
                if (isDesktopMenuOpen) {
                  navigateToAppRoute({ kind: 'home' });
                } else {
                  setDesktopMenuView('menu');
                  setIsDesktopMenuOpen(true);
                }
              } else {
                openAuthFlow();
              }
            }}
          />
        </div>
      </header>

      {/* Desktop-only dual showcase boxes with cross-gap animations & Stage 5 split workspace */}
      {isDesktopViewport && (
        <Suspense fallback={null}>
          <LazyDualCatalogShowcase
            key={`desktop-catalog-${catalogVersion}`}
            images={catalogImages}
            activeBackgroundId={activeBgImage?.id ?? null}
            onSelectBackground={handleSelectBackground}
            hasUserCatalog={hasSearched || Boolean(devPipelinePreviewProps)}
            suspendShortcuts={
              (isAuthOpen && !authUser) ||
              (isDesktopMenuOpen && Boolean(authUser)) ||
              isImageBankOpen
            }
            isFileUploadFlow={devPipelinePreviewProps ? true : isFileUploadFlow}
            showCompressionBox={devPipelinePreviewProps ? true : showCompressionBox}
            compressionStatuses={
              devPipelinePreviewProps?.compStatuses ?? compressionStatuses
            }
            showUploadBox={devPipelinePreviewProps ? true : showUploadBox}
            uploadStatuses={devPipelinePreviewProps?.upStatuses ?? uploadStatuses}
            showReceiveBox={devPipelinePreviewProps ? true : showReceiveBox}
            receiveStatuses={
              devPipelinePreviewProps?.recStatuses ?? receiveStatuses
            }
            showMapBox={devPipelinePreviewProps ? true : showMapBox}
            mapStatuses={devPipelinePreviewProps?.mStatuses ?? mapStatuses}
            mappedResults={devPipelinePreviewProps?.mResults ?? mappedResults}
            compressionResults={
              devPipelinePreviewProps?.cResults ?? compressionResults
            }
            isReadOnlyReplay={devPipelinePreviewProps ? true : isReadOnlyReplay}
            serviceCredentials={
              devPipelinePreviewProps?.credentials ?? activeServiceCredentials
            }
            organizationName={
              devPipelinePreviewProps ? 'FastBite Demo' : orgProfile.name
            }
            jobStatus={activeJobStatus}
            planBRolledBack={jobPlanBRolledBack}
            policyBlocked={jobPolicyBlocked}
            jobNotice={jobLifecycleNotice}
            onRemoveImage={
              pendingDomainBatch && !isFileUploadFlow && !isExtracting
                ? handleRemovePendingBatchImage
                : undefined
            }
          />
        </Suspense>
      )}

      {/* Desktop-only bottom-left transparent icon to reveal/collapse below-fold sections on demand */}
      {isDesktopViewport &&
        !hasSearched &&
        !isFileUploadFlow &&
        !isExtracting &&
        !isMobileImageBankActive && (
          <div className="hidden lg:flex w-full items-center justify-start mt-auto pt-3">
            <button
              type="button"
              onClick={handleToggleDesktopBelowShowcase}
              aria-expanded={showDesktopBelowShowcase}
              aria-label={
                showDesktopBelowShowcase
                  ? t.app.collapseBelowShowcaseAria
                  : t.app.expandBelowShowcaseAria
              }
              title={
                showDesktopBelowShowcase
                  ? t.app.collapseBelowShowcaseAria
                  : t.app.expandBelowShowcaseAria
              }
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white/80 hover:text-white backdrop-blur-sm flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  showDesktopBelowShowcase ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        )}

      {/* Compact inline loading spinner at the bottom while lazy-loading below-fold cards & plans */}
      {isDesktopViewport &&
        isLoadingDesktopBelowShowcase &&
        !hasSearched &&
        !isFileUploadFlow &&
        !isExtracting &&
        !isMobileImageBankActive && (
          <div
            role="status"
            aria-label={t.common.loading}
            className="hidden lg:flex w-full items-center justify-center py-4"
          >
            <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          </div>
        )}

      {/* Desktop-only animated automation examples below the home showcase; lazy-loaded only when expanded */}
      {isDesktopViewport &&
        showDesktopBelowShowcase &&
        !hasSearched &&
        !isFileUploadFlow &&
        !isExtracting &&
        !isMobileImageBankActive && (
          <div
            ref={belowShowcaseAnchorRef}
            className={
              isLoadingDesktopBelowShowcase
                ? 'hidden'
                : 'hidden lg:contents'
            }
          >
            <Suspense fallback={null}>
              <LazyAutomationExamplesSection visible />
              <BelowShowcaseReadySignal onReady={handleBelowShowcaseChunkReady} />
            </Suspense>
          </div>
        )}

      {/* Mobile-only: either empty open gallery canvas when unified Image Bank is active, or swipeable catalog carousel */}
      <AnimatePresence mode="wait" initial={false}>
        {isMobileImageBankActive ? (
          <motion.section
            key="mobile-image-bank-empty-canvas"
            aria-label={t.imageBank.panelAria}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
            className="lg:hidden relative z-10 w-full flex-1 min-h-0 pt-5 pb-6"
          >
            <ImageBankResultsGrid
              items={imageBankResults}
              savedIds={savedImageBankIds}
              isSearching={isImageBankSearching}
              hasSearched={hasSearchedImageBank}
              error={imageBankError}
              onToggleSave={handleToggleSaveImageBankItem}
              variant="mobile"
            />
          </motion.section>
        ) : (
          <motion.div
            key="mobile-catalog-wrapper"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            className="lg:hidden w-full"
          >
            {!isDesktopViewport && (
              <Suspense fallback={null}>
                <LazyMobileCatalogCarousel
                  key={
                    devPipelinePreviewProps || isReadOnlyReplay
                      ? `mobile-replay-${catalogVersion}-${devChannelsPreview || 'live'}`
                      : 'mobile-live'
                  }
                  images={catalogImages}
                  isUnified={devPipelinePreviewProps ? true : hasSearched}
                  isExtracting={devPipelinePreviewProps ? false : isExtracting}
                  extractError={extractError}
                  hasExtractedResults={
                    devPipelinePreviewProps ? true : catalogVersion > 0
                  }
                  showCompressionBox={
                    devPipelinePreviewProps ? true : showCompressionBox
                  }
                  compressionStatuses={
                    devPipelinePreviewProps?.compStatuses ?? compressionStatuses
                  }
                  showUploadBox={devPipelinePreviewProps ? true : showUploadBox}
                  uploadStatuses={
                    devPipelinePreviewProps?.upStatuses ?? uploadStatuses
                  }
                  showReceiveBox={devPipelinePreviewProps ? true : showReceiveBox}
                  receiveStatuses={
                    devPipelinePreviewProps?.recStatuses ?? receiveStatuses
                  }
                  showMapBox={devPipelinePreviewProps ? true : showMapBox}
                  mapStatuses={devPipelinePreviewProps?.mStatuses ?? mapStatuses}
                  mappedResults={
                    devPipelinePreviewProps?.mResults ?? mappedResults
                  }
                  compressionResults={
                    devPipelinePreviewProps?.cResults ?? compressionResults
                  }
                  isReadOnlyReplay={
                    devPipelinePreviewProps ? true : isReadOnlyReplay
                  }
                  serviceCredentials={
                    devPipelinePreviewProps?.credentials ?? activeServiceCredentials
                  }
                  organizationName={
                    devPipelinePreviewProps ? 'FastBite Demo' : orgProfile.name
                  }
                  jobStatus={activeJobStatus}
                  planBRolledBack={jobPlanBRolledBack}
                  policyBlocked={jobPolicyBlocked}
                  jobNotice={jobLifecycleNotice}
                  onRemoveImage={
                    pendingDomainBatch && !isFileUploadFlow && !isExtracting
                      ? handleRemovePendingBatchImage
                      : undefined
                  }
                  onOpenOrganization={() => {
                    if (authUser) {
                      navigateToAppRoute({ kind: 'organization' });
                    } else {
                      openAuthFlow();
                    }
                  }}
                />
              </Suspense>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile-only: Google-wireframe style non-interactive guided sketch animation below showcase boxes */}
      <AnimatePresence initial={false}>
        {!isDesktopViewport &&
          !hasSearched &&
          !isFileUploadFlow &&
          !isExtracting &&
          !isMobileImageBankActive &&
          !isMobileNotificationsOpen &&
          !isMobileQuotaOpen &&
          !isMobileInstructionsOpen &&
          !isMobileAccountModalOpen &&
          !isMobileLanguageModalOpen &&
          !isMobileConnectServerOpen &&
          !isMobileSyncSecretOpen &&
          !isMobileAdvancedSettingsOpen &&
          !isMobilePanelOpen &&
          !isAuthOpen &&
          !activeChatServiceId && (
            <Suspense fallback={null}>
              <LazyMobilePlatformSketchTour
                key="mobile-sketch-tour"
                visible
                paused={isMobileMenuOpen}
              />
            </Suspense>
          )}
      </AnimatePresence>

      {/* Mobile-only: minimalist two-column legal & content documentation footer */}
      <MobileHomeLegalFooter
        visible={
          !isDesktopViewport &&
          !hasSearched &&
          !isFileUploadFlow &&
          !isExtracting &&
          !isMobileImageBankActive
        }
        onOpenDocumentation={(docId) => openDocumentationRoute(docId)}
      />

      {/* Plans section: desktop only, lazy-loaded when the user expands below-fold home sections */}
      {isDesktopViewport &&
        showDesktopBelowShowcase &&
        !hasSearched &&
        !isFileUploadFlow &&
        !isExtracting &&
        !isMobileImageBankActive && (
          <div
            className={
              isLoadingDesktopBelowShowcase
                ? 'hidden'
                : 'hidden lg:contents'
            }
          >
            <Suspense fallback={null}>
              <LazyPlansSection
                visible
                onOpenPlanDetail={openPlanDetailRoute}
                onOpenDocumentation={(docId) => openDocumentationRoute(docId)}
                isAuthenticated={Boolean(authUser)}
                currentPlanTier={accountPlanTier}
                onRequireAuth={openAuthFlow}
                onBillingUpdated={async () => {
                  if (authUserRef.current) {
                    await syncAccountWorkspaceFromServer(authUserRef.current);
                    void pullAndIngestServerNotifications(
                      authUserRef.current.id,
                      tRef.current,
                    );
                  }
                }}
              />
              <BelowShowcaseReadySignal onReady={handleBelowShowcaseChunkReady} />
            </Suspense>
          </div>
        )}
      </div>

      {/* Desktop-only push-docked right menu (expands 25% -> 50% rounded on account / organization views) */}
      {(authUser || devOrgAmbientPreview) && isDesktopViewport && (
        <Suspense fallback={null}>
          <LazyDesktopAccountMenu
          open={devOrgAmbientPreview ? true : isDesktopMenuOpen}
          view={devOrgAmbientPreview ? 'organization' : desktopMenuView}
          selectedStoreServiceId={selectedStoreServiceId}
          selectedSchemaServiceId={selectedSchemaServiceId}
          selectedApiKeyServiceId={selectedApiKeyServiceId}
          selectedEndpointTestServiceId={selectedEndpointTestServiceId}
          selectedTrafficServiceId={selectedTrafficServiceId}
          selectedTrafficLimitServiceId={selectedTrafficLimitServiceId}
          selectedTrafficSecurityServiceId={selectedTrafficSecurityServiceId}
          selectedTrafficFilterServiceId={selectedTrafficFilterServiceId}
          trafficFilterPeriod={trafficFilterPeriod}
          selectedTrafficSuspendServiceId={selectedTrafficSuspendServiceId}
          selectedImagesServiceId={selectedImagesServiceId}
          selectedEditServiceId={selectedEditServiceId}
          cloudApiNoCodeScope={cloudApiNoCodeScope}
          onSelectCloudApiNoCodeScope={(scope) =>
            navigateToAppRoute(
              scope === 'all'
                ? { kind: 'cloud-api-no-code' }
                : { kind: 'cloud-api-no-code', scope },
            )
          }
          onSelectTrafficFilter={(service, period) =>
            navigateToAppRoute({
              kind: 'traffic-filter',
              period,
              slug: service.slug,
            })
          }
          onViewChange={(nextView, service) => {
            if (nextView === 'menu') {
              setDesktopMenuView('menu');
              setSelectedStoreServiceId(null);
              setSelectedSchemaServiceId(null);
              setSelectedApiKeyServiceId(null);
              setSelectedEndpointTestServiceId(null);
              setSelectedTrafficServiceId(null);
              setSelectedTrafficLimitServiceId(null);
              setSelectedTrafficSecurityServiceId(null);
              setSelectedTrafficFilterServiceId(null);
              setSelectedTrafficSuspendServiceId(null);
              setSelectedImagesServiceId(null);
              setSelectedEditServiceId(null);
              pushRouteUrl({ kind: 'home' });
              return;
            }
            if (isCloudApiRouteKind(nextView)) {
              navigateToAppRoute({ kind: nextView });
              return;
            }
            if (
              desktopMenuView === 'menu' &&
              (nextView === 'notifications' ||
                nextView === 'google-account' ||
                nextView === 'advanced-settings' ||
                nextView === 'organization' ||
                nextView === 'quota' ||
                nextView === 'connect-server' ||
                nextView === 'sync-secret' ||
                nextView === 'language')
            ) {
              navigateToAppRoute({ kind: nextView });
              return;
            }

            const transitionPlacement = resolveNavigationLoaderPlacement(
              nextView,
              (authUser ?? devOrgAmbientPreview!.user).id,
            );
            triggerBriefInterfaceLoader(
              () => {
                if (nextView === 'store') {
                  const target =
                    service ??
                    orgServices.find((srv) => srv.id === selectedStoreServiceId) ??
                    orgServices[0];
                  setSelectedStoreServiceId(target?.id ?? null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('store');
                  pushRouteUrl({ kind: 'store', slug: target?.slug });
                  return;
                }
                if (nextView === 'schema') {
                  const target =
                    service ??
                    orgServices.find((srv) => srv.id === selectedSchemaServiceId) ??
                    orgServices[0];
                  setSelectedSchemaServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('schema');
                  pushRouteUrl({ kind: 'schema', slug: target?.slug });
                  return;
                }
                if (nextView === 'api-key') {
                  const target =
                    service ??
                    orgServices.find((srv) => srv.id === selectedApiKeyServiceId) ??
                    orgServices[0];
                  setSelectedApiKeyServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('api-key');
                  pushRouteUrl({ kind: 'api-key', slug: target?.slug });
                  return;
                }
                if (nextView === 'endpoint-test') {
                  const target =
                    service ??
                    orgServices.find(
                      (srv) => srv.id === selectedEndpointTestServiceId,
                    ) ??
                    orgServices[0];
                  setSelectedEndpointTestServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('endpoint-test');
                  pushRouteUrl({ kind: 'endpoint-test', slug: target?.slug });
                  return;
                }
                if (nextView === 'traffic') {
                  const target =
                    service ??
                    orgServices.find((srv) => srv.id === selectedTrafficServiceId) ??
                    orgServices[0];
                  setSelectedTrafficServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('traffic');
                  pushRouteUrl({ kind: 'traffic', slug: target?.slug });
                  return;
                }
                if (nextView === 'traffic-limit') {
                  const target =
                    service ??
                    orgServices.find(
                      (srv) => srv.id === selectedTrafficLimitServiceId,
                    ) ??
                    orgServices[0];
                  setSelectedTrafficLimitServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('traffic-limit');
                  pushRouteUrl({ kind: 'traffic-limit', slug: target?.slug });
                  return;
                }
                if (nextView === 'traffic-security') {
                  const target =
                    service ??
                    orgServices.find(
                      (srv) => srv.id === selectedTrafficSecurityServiceId,
                    ) ??
                    orgServices[0];
                  setSelectedTrafficSecurityServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('traffic-security');
                  pushRouteUrl({ kind: 'traffic-security', slug: target?.slug });
                  return;
                }
                if (nextView === 'traffic-filter') {
                  const target =
                    service ??
                    orgServices.find(
                      (srv) => srv.id === selectedTrafficFilterServiceId,
                    ) ??
                    orgServices[0];
                  setSelectedTrafficFilterServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('traffic-filter');
                  pushRouteUrl({
                    kind: 'traffic-filter',
                    period: trafficFilterPeriod,
                    slug: target?.slug,
                  });
                  return;
                }
                if (nextView === 'traffic-suspend') {
                  const target =
                    service ??
                    orgServices.find(
                      (srv) => srv.id === selectedTrafficSuspendServiceId,
                    ) ??
                    orgServices[0];
                  setSelectedTrafficSuspendServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedImagesServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('traffic-suspend');
                  pushRouteUrl({ kind: 'traffic-suspend', slug: target?.slug });
                  return;
                }
                if (nextView === 'service-images') {
                  const target =
                    service ??
                    orgServices.find((srv) => srv.id === selectedImagesServiceId) ??
                    orgServices[0];
                  setSelectedImagesServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedEditServiceId(null);
                  setDesktopMenuView('service-images');
                  pushRouteUrl({ kind: 'service-images', slug: target?.slug });
                  return;
                }
                if (nextView === 'service-edit') {
                  const target =
                    service ??
                    orgServices.find((srv) => srv.id === selectedEditServiceId) ??
                    orgServices[0];
                  setSelectedEditServiceId(target?.id ?? null);
                  setSelectedStoreServiceId(null);
                  setSelectedSchemaServiceId(null);
                  setSelectedApiKeyServiceId(null);
                  setSelectedEndpointTestServiceId(null);
                  setSelectedTrafficServiceId(null);
                  setSelectedTrafficLimitServiceId(null);
                  setSelectedTrafficSecurityServiceId(null);
                  setSelectedTrafficFilterServiceId(null);
                  setSelectedTrafficSuspendServiceId(null);
                  setSelectedImagesServiceId(null);
                  setDesktopMenuView('service-edit');
                  pushRouteUrl({ kind: 'service-edit', slug: target?.slug });
                  return;
                }
                setSelectedStoreServiceId(null);
                setSelectedSchemaServiceId(null);
                setSelectedApiKeyServiceId(null);
                setSelectedEndpointTestServiceId(null);
                setSelectedTrafficServiceId(null);
                setSelectedTrafficLimitServiceId(null);
                setSelectedTrafficSecurityServiceId(null);
                setSelectedTrafficFilterServiceId(null);
                setSelectedTrafficSuspendServiceId(null);
                setSelectedImagesServiceId(null);
                setSelectedEditServiceId(null);
                setDesktopMenuView(nextView);
                pushRouteUrl({ kind: nextView });
              },
              180,
              transitionPlacement,
            );
          }}
          user={devOrgAmbientPreview?.user ?? authUser!}
          orgProfile={devOrgAmbientPreview?.orgProfile ?? orgProfile}
          services={devOrgAmbientPreview?.services ?? orgServices}
          onSaveOrgProfile={handleSaveOrgProfile}
          onRenameService={handleRenameService}
          onNewProduct={handleStartNewProduct}
          onViewServiceHistory={handleViewServiceHistory}
          onOpenServiceChat={handleOpenServiceChat}
          onRotateServiceKey={handleRotateServiceKey}
          onToggleServiceActive={handleToggleServiceActive}
          onDeleteService={handleDeleteService}
          onProductImageUpdated={handleProductImageUpdated}
          onProductImageDeleted={handleProductImageDeleted}
          onOpenDocumentation={openDocumentationRoute}
          onOpenPlans={() => openPlansRoute()}
          onOpenPlanDetail={openPlanDetailRoute}
          onClose={() => navigateToAppRoute({ kind: 'home' })}
          onSignOut={handleSignOut}
          onPurgeAllR2={handlePurgeAllR2}
          onClearBrowserData={handleClearBrowserData}
          onDeleteAccount={handleDeleteAccountPermanently}
          onPauseAllApis={handlePauseAllApis}
          onUnfreezeAllApis={handleUnfreezeAllApis}
          hasR2Images={hasR2Images}
          hasActiveApis={hasActiveApis}
          hasPausedApis={hasPausedApis}
          planTier={accountPlanTier}
          isPanelAdmin={isPanelAdmin}
          onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
          freeEditsUsed={freeEditsUsed}
          freeEditsLimit={freeEditsLimit}
          dailyEditsUsed={dailyEditsUsed}
          dailyEditsLimit={dailyEditsLimit}
          onFreeEditConsumed={() => {
            setFreeEditsUsed((prev) => prev + 1);
            setDailyEditsUsed((prev) => prev + 1);
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
            }
            void fetchAccountQuotaSummary().then((summary) => {
              if (!summary) return;
              if (typeof summary.freeEditsUsed === 'number') {
                setFreeEditsUsed(summary.freeEditsUsed);
              }
              if (typeof summary.dailyEditsUsed === 'number') {
                setDailyEditsUsed(summary.dailyEditsUsed);
              }
            });
          }}
        />
        </Suspense>
      )}

      {/* Mobile-only slim right menu + centered Google account modal + full-screen Organización & Mi tienda */}
      {(authUser || devOrgAmbientPreview) && !isDesktopViewport && (
        <Suspense fallback={null}>
          <LazyMobileAccountMenu
          menuOpen={devOrgAmbientPreview ? false : isMobileMenuOpen}
          notificationsModalOpen={isMobileNotificationsOpen}
          quotaModalOpen={isMobileQuotaOpen}
          instructionsModalOpen={isMobileInstructionsOpen}
          cloudApiModalOpen={isMobileCloudApiOpen}
          cloudApiSubView={mobileCloudApiSubView}
          cloudApiNoCodeScope={cloudApiNoCodeScope}
          accountModalOpen={isMobileAccountModalOpen}
          languageModalOpen={isMobileLanguageModalOpen}
          connectServerModalOpen={isMobileConnectServerOpen}
          syncSecretModalOpen={isMobileSyncSecretOpen}
          advancedSettingsModalOpen={isMobileAdvancedSettingsOpen}
          panelOpen={devOrgAmbientPreview ? true : isMobilePanelOpen}
          panelSubView={devOrgAmbientPreview ? 'organization' : mobilePanelSubView}
          selectedStoreServiceId={selectedStoreServiceId}
          selectedSchemaServiceId={selectedSchemaServiceId}
          selectedApiKeyServiceId={selectedApiKeyServiceId}
          selectedEndpointTestServiceId={selectedEndpointTestServiceId}
          selectedTrafficServiceId={selectedTrafficServiceId}
          selectedTrafficLimitServiceId={selectedTrafficLimitServiceId}
          selectedTrafficSecurityServiceId={selectedTrafficSecurityServiceId}
          selectedTrafficFilterServiceId={selectedTrafficFilterServiceId}
          trafficFilterPeriod={trafficFilterPeriod}
          selectedTrafficSuspendServiceId={selectedTrafficSuspendServiceId}
          selectedImagesServiceId={selectedImagesServiceId}
          selectedEditServiceId={selectedEditServiceId}
          user={devOrgAmbientPreview?.user ?? authUser!}
          orgProfile={devOrgAmbientPreview?.orgProfile ?? orgProfile}
          services={devOrgAmbientPreview?.services ?? orgServices}
          onSaveOrgProfile={handleSaveOrgProfile}
          onRenameService={handleRenameService}
          onNewProduct={handleStartNewProduct}
          onViewServiceHistory={handleViewServiceHistory}
          onOpenServiceChat={handleOpenServiceChat}
          onRotateServiceKey={handleRotateServiceKey}
          onToggleServiceActive={handleToggleServiceActive}
          onDeleteService={handleDeleteService}
          onProductImageUpdated={handleProductImageUpdated}
          onProductImageDeleted={handleProductImageDeleted}
          onCloseMenu={() => setIsMobileMenuOpen(false)}
          onOpenNotificationsModal={() =>
            navigateToAppRoute({ kind: 'notifications' })
          }
          onCloseNotificationsModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenQuotaModal={() => navigateToAppRoute({ kind: 'quota' })}
          onCloseQuotaModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenInstructionsModal={() => navigateToAppRoute({ kind: 'instructions' })}
          onCloseInstructionsModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenCloudApiSubView={(subView) =>
            navigateToAppRoute({ kind: cloudApiRouteKindFromSubView(subView) })
          }
          onSelectCloudApiNoCodeScope={(scope) =>
            navigateToAppRoute(
              scope === 'all'
                ? { kind: 'cloud-api-no-code' }
                : { kind: 'cloud-api-no-code', scope },
            )
          }
          onCloseCloudApiModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenAccountModal={() => navigateToAppRoute({ kind: 'google-account' })}
          onCloseAccountModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenLanguageModal={() => navigateToAppRoute({ kind: 'language' })}
          onCloseLanguageModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenConnectServerModal={() => navigateToAppRoute({ kind: 'connect-server' })}
          onCloseConnectServerModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenSyncSecretModal={() => navigateToAppRoute({ kind: 'sync-secret' })}
          onCloseSyncSecretModal={() => navigateToAppRoute({ kind: 'home' })}
          onOpenAdvancedSettingsModal={() =>
            navigateToAppRoute({ kind: 'advanced-settings' })
          }
          onCloseAdvancedSettingsModal={() => navigateToAppRoute({ kind: 'home' })}
          onBackToAccountFromAdvancedSettings={() =>
            navigateToAppRoute({ kind: 'google-account' })
          }
          onOpenPanel={() => navigateToAppRoute({ kind: 'organization' })}
          onClosePanel={() => navigateToAppRoute({ kind: 'home' })}
          onOpenStore={(service) =>
            navigateToAppRoute({ kind: 'store', slug: service.slug })
          }
          onOpenApiKey={(service) =>
            navigateToAppRoute({ kind: 'api-key', slug: service.slug })
          }
          onOpenEndpointTest={(service) =>
            navigateToAppRoute({ kind: 'endpoint-test', slug: service.slug })
          }
          onOpenTraffic={(service) =>
            navigateToAppRoute({ kind: 'traffic', slug: service.slug })
          }
          onOpenTrafficLimit={(service) =>
            navigateToAppRoute({ kind: 'traffic-limit', slug: service.slug })
          }
          onOpenTrafficSecurity={(service) =>
            navigateToAppRoute({ kind: 'traffic-security', slug: service.slug })
          }
          onOpenTrafficFilter={(service, period) =>
            navigateToAppRoute({
              kind: 'traffic-filter',
              period,
              slug: service.slug,
            })
          }
          onOpenTrafficSuspend={(service) =>
            navigateToAppRoute({ kind: 'traffic-suspend', slug: service.slug })
          }
          onOpenImages={(service) =>
            navigateToAppRoute({ kind: 'service-images', slug: service.slug })
          }
          onOpenEdit={(service) =>
            navigateToAppRoute({ kind: 'service-edit', slug: service.slug })
          }
          onBackToOrganization={() => navigateToAppRoute({ kind: 'organization' })}
          onOpenSchema={(service) =>
            navigateToAppRoute({ kind: 'schema', slug: service.slug })
          }
          onCloseSchema={() => navigateToAppRoute({ kind: 'organization' })}
          onOpenDocumentation={openDocumentationRoute}
          onOpenPlans={() => openPlansRoute()}
          onOpenPlanDetail={openPlanDetailRoute}
          onSignOut={handleSignOut}
          onPurgeAllR2={handlePurgeAllR2}
          onClearBrowserData={handleClearBrowserData}
          onDeleteAccount={handleDeleteAccountPermanently}
          onPauseAllApis={handlePauseAllApis}
          onUnfreezeAllApis={handleUnfreezeAllApis}
          hasR2Images={hasR2Images}
          hasActiveApis={hasActiveApis}
          hasPausedApis={hasPausedApis}
          planTier={accountPlanTier}
          isPanelAdmin={isPanelAdmin}
          onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
          freeEditsUsed={freeEditsUsed}
          freeEditsLimit={freeEditsLimit}
          dailyEditsUsed={dailyEditsUsed}
          dailyEditsLimit={dailyEditsLimit}
          onFreeEditConsumed={() => {
            setFreeEditsUsed((prev) => prev + 1);
            setDailyEditsUsed((prev) => prev + 1);
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('searchlink:quota-updated'));
            }
            void fetchAccountQuotaSummary().then((summary) => {
              if (!summary) return;
              if (typeof summary.freeEditsUsed === 'number') {
                setFreeEditsUsed(summary.freeEditsUsed);
              }
              if (typeof summary.dailyEditsUsed === 'number') {
                setDailyEditsUsed(summary.dailyEditsUsed);
              }
            });
          }}
        />
        </Suspense>
      )}

      {/* Search Link IA public chatbot simulator pre-configured with Search Link Core API & Endpoint */}
      {shouldMountChatDrawer && (
        <Suspense fallback={null}>
          <LazySearchLinkChatDrawer
            service={
              activeChatServiceId
                ? orgServices.find((srv) => srv.id === activeChatServiceId) ?? null
                : devChannelsPreview === 'chat'
                  ? {
                      id: 'dev-preview-fastbite',
                      name: 'FastBite Menu',
                      slug: 'fastbite-menu',
                      apiKey: 'sl_core_preview',
                      endpointUrl: 'https://botvexapi.com/api/v1/fastbite-menu',
                      itemCount: CATALOG_SAMPLE_IMAGES.length,
                      products: CATALOG_SAMPLE_IMAGES.map((img) => ({
                        id: img.id,
                        nombre: img.alt,
                        categoria: 'Fast Food',
                        subcategoria: 'Fast Food',
                        descripcion: img.alt,
                        url: img.cleanUrl,
                        cleanUrl: img.cleanUrl,
                      })),
                      createdAt: new Date().toISOString(),
                    }
                  : null
            }
            organizationName={
              devChannelsPreview === 'chat' ? 'FastBite' : orgProfile.name
            }
            userId={authUser?.id}
            planTier={accountPlanTier}
            onClose={handleCloseServiceChat}
          />
        </Suspense>
      )}

      {/* Mobile-only full-screen white Guardado interface opened from the saved icon */}
      <AnimatePresence>
        {isMobileImageBankActive && isImageBankSavedView && (
          <motion.div
            key="mobile-image-bank-saved-fullscreen"
            role="dialog"
            aria-modal="true"
            aria-label={t.imageBank.savedFullTitle}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col"
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-3.5 border-b border-slate-200/75 bg-white shrink-0">
              <h2 className="text-base font-semibold tracking-tight text-slate-950">
                {t.imageBank.savedFullTitle}
              </h2>
              <button
                type="button"
                onClick={() => setIsImageBankSavedView(false)}
                aria-label={t.imageBank.closeSavedAria}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5">
              <ImageBankSavedGrid
                items={savedImageBankItems}
                onRemove={handleRemoveSavedImageBankItem}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
      )}
      {/* Auth view: shared across Home, /dashboard, and isolated recovery presentation */}
      {shouldMountAuthDrawer && !effectiveSuspension && (
        <Suspense fallback={null}>
          <LazyAuthDrawer
            open={isAuthOpen && !authUser}
            onClose={closeAuthFlow}
            externalAuthError={externalAuthError}
            onClearExternalAuthError={() => setExternalAuthError(null)}
            onOpenLegalDoc={(docId) =>
              openDocumentationRoute(docId, {
                fromAuth: true,
                fromDashboard: isDashboardRoute,
              })
            }
          />
        </Suspense>
      )}

      {authUser && isPanelAdmin && isAdminPanelOpen && (
        <Suspense fallback={null}>
          <LazyAdminPanelGateView
            open={isAdminPanelOpen}
            userEmail={authUser.email || ''}
            onClose={handleCloseAdminPanel}
            onPausesChanged={handleCorporatePausesChanged}
            onSuspendedServicesChanged={handleSuspendedServicesChanged}
          />
        </Suspense>
      )}
    </>
  );
}

interface GuestAvatarSketchProps {
  variant: 'light' | 'dark';
  expanded: boolean;
  user: User | null;
  hasPaidPlan?: boolean;
  paidPlanTier?: Exclude<PlanTier, 'free'> | null;
  unreadCount?: number;
  onClick: () => void;
}

function GuestAvatarSketch({
  variant,
  expanded,
  user,
  hasPaidPlan = false,
  paidPlanTier = null,
  unreadCount = 0,
  onClick,
}: GuestAvatarSketchProps) {
  const { t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);

  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const appMeta = (user?.app_metadata ?? {}) as Record<string, unknown>;
  const provider =
    typeof appMeta.provider === 'string' ? appMeta.provider : 'email';

  const rawGooglePhoto =
    typeof meta.avatar_url === 'string' && meta.avatar_url.trim()
      ? meta.avatar_url.trim()
      : typeof meta.picture === 'string' && meta.picture.trim()
        ? meta.picture.trim()
        : null;

  useEffect(() => {
    setImgFailed(false);
  }, [rawGooglePhoto]);

  const showGooglePhoto = Boolean(
    user && (provider === 'google' || rawGooglePhoto) && rawGooglePhoto && !imgFailed,
  );

  if (user) {
    const rawName =
      (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta.name === 'string' && meta.name.trim()) ||
      user.email?.split('@')[0] ||
      'U';
    const initialLetter = rawName.trim().charAt(0).toUpperCase() || 'U';
    const ringClass =
      variant === 'light'
        ? 'border-slate-300/90 shadow-[0_2px_10px_rgba(15,23,42,0.12)]'
        : 'border-white/75 shadow-[0_2px_12px_rgba(0,0,0,0.35)]';
    const letterBgClass =
      variant === 'light'
        ? 'bg-slate-900 text-white'
        : 'bg-white text-slate-950';
    const badgeRingClass = variant === 'light' ? 'ring-white' : 'ring-slate-900/90';

    const avatarContent =
      showGooglePhoto && rawGooglePhoto ? (
        <img
          src={rawGooglePhoto}
          alt={rawName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-xs sm:text-sm font-semibold leading-none tracking-tight">
          {initialLetter}
        </span>
      );

    return (
      <button
        type="button"
        onClick={onClick}
        aria-expanded={expanded}
        aria-label={t.app.openAccountMenuAria(rawName)}
        title={rawName}
        className="relative inline-flex items-center justify-center shrink-0 cursor-pointer group focus-visible:outline-none"
      >
        <span
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border overflow-hidden flex items-center justify-center select-none transition-transform duration-150 group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-white/85 ${ringClass} ${
            showGooglePhoto ? 'bg-slate-100' : letterBgClass
          }`}
        >
          {avatarContent}
        </span>
        {hasPaidPlan && (
          <PlanCrownBadge
            planTier={paidPlanTier ?? 'plus'}
            size="sm"
            variant={variant}
            label={t.menu.paidAccountCrownAria}
          />
        )}
        {unreadCount > 0 && (
          <span
            aria-label={t.menu.notificationsUnreadBadgeAria(unreadCount)}
            className={`absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-blue-600 text-white text-[9.5px] font-semibold inline-flex items-center justify-center tabular-nums leading-none ring-2 pointer-events-none ${badgeRingClass}`}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
    );
  }

  const toneClass =
    variant === 'light'
      ? 'border-slate-300/90 bg-white/85 text-slate-700 shadow-[0_2px_10px_rgba(15,23,42,0.08)] hover:border-slate-400 hover:bg-white focus-visible:ring-slate-400'
      : 'border-white/50 bg-black/25 text-white/90 shadow-[0_2px_10px_rgba(0,0,0,0.28)] hover:border-white/85 hover:bg-black/35 focus-visible:ring-white/80';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      aria-haspopup="dialog"
      aria-label={t.app.openAuthAria}
      title={t.app.openAuthTitle}
      className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border backdrop-blur-sm flex items-center justify-center cursor-pointer select-none transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 shrink-0 ${toneClass}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-4.5 h-4.5 sm:w-5 sm:h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="8.5" r="3.25" />
        <path d="M5.75 19.25a6.5 6.5 0 0 1 12.5 0" />
      </svg>
    </button>
  );
}

function BelowShowcaseReadySignal({ onReady }: { onReady: () => void }) {
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  useEffect(() => {
    onReadyRef.current();
  }, []);
  return null;
}
