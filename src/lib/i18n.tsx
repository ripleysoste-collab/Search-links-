import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type SupportedLocale = 'es' | 'en' | 'pt';
export type LocaleSource = 'geo' | 'header' | 'default' | 'manual';

export interface LanguageOption {
  code: SupportedLocale;
  nativeLabel: string;
  regionLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'en',
    nativeLabel: 'English',
    regionLabel: 'United States, UK & Global',
  },
  {
    code: 'es',
    nativeLabel: 'Español',
    regionLabel: 'España y Latinoamérica',
  },
  {
    code: 'pt',
    nativeLabel: 'Português',
    regionLabel: 'Brasil e Portugal',
  },
];

export const BENEFIT_IDS = [
  'speed',
  'clean-urls',
  'easy-anywhere',
  'ready-to-share',
] as const;

export type BenefitId = (typeof BENEFIT_IDS)[number];

export interface TranslationDictionary {
  common: {
    accept: string;
    cancel: string;
    close: string;
    continueBtn: string;
    copied: string;
    copiedFem: string;
    copy: string;
    edit: string;
    generalCategory: string;
    loading: string;
    bootSyncError: string;
    retry: string;
    nextBtn: string;
    productFallback: string;
    skip: string;
    userFallback: string;
    notFoundTitle: string;
    forbiddenTitle: string;
    suspendedTitle: string;
    backHome: string;
    serviceReviewHeading: string;
    serviceReviewBody: string;
    serviceReviewSafeNotice: string;
  };
  app: {
    uploadImagesAria: string;
    uploadImagesTitle: string;
    pasteUrlFormAria: string;
    urlPlaceholder: string;
    urlInputAria: string;
    extractingAria: string;
    clearUrlAria: string;
    expandBelowShowcaseAria: string;
    collapseBelowShowcaseAria: string;
    extractEmptyError: string;
    extractNetworkError: string;
    freePlanLimitNotice: (maxImages: number) => string;
    freeRemainingNotice: (remaining: number, total: number) => string;
    freeImageQuotaExceededError: string;
    freeServiceLimitExceededError: string;
    plusPlanLimitNotice: (maxImages: number) => string;
    plusRemainingNotice: (remaining: number, total: number) => string;
    plusImageQuotaExceededError: string;
    plusServiceLimitExceededError: string;
    plusMaxPlanLimitNotice: (maxImages: number) => string;
    plusMaxRemainingNotice: (remaining: number, total: number) => string;
    plusMaxImageQuotaExceededError: string;
    plusMaxServiceLimitExceededError: string;
    proPlanLimitNotice: (maxImages: number) => string;
    proRemainingNotice: (remaining: number, total: number) => string;
    proImageQuotaExceededError: string;
    proServiceLimitExceededError: string;
    proMaxPlanLimitNotice: (maxImages: number) => string;
    proMaxRemainingNotice: (remaining: number, total: number) => string;
    proMaxImageQuotaExceededError: string;
    proMaxServiceLimitExceededError: string;
    guestExtractOnlyNotice: string;
    guestIpBlockedError: string;
    adminExtractOnlyNotice: (count: number) => string;
    domainImagesLoadingStatus: (loaded: number, total: number) => string;
    domainRightsPromptQuestion: string;
    domainRightsPromptAccept: string;
    domainRightsPromptConfirm: string;
    storageFirstDocLink: string;
    domainPromptQuestion: string;
    domainPromptCancel: string;
    domainPromptContinue: string;
    savedCatalogPromptQuestion: string;
    savedCatalogPromptAccept: string;
    serviceDestinationPromptQuestion: string;
    serviceDestinationNewOption: string;
    serviceDestinationChange: string;
    serviceDestinationConfirmNew: string;
    serviceDestinationConfirmExisting: (serviceName: string) => string;
    compressionFormatPromptQuestion: string;
    compressionFormatWebpOption: string;
    compressionFormatJpgOption: string;
    noSavedCatalogImagesError: string;
    savedCatalogAuthRequiredError: string;
    invalidImageFilesError: string;
    uploadImageError: string;
    mapImageError: string;
    serviceDefaultPrefix: (productName: string) => string;
    coreSavedNotice: string;
    coreUpdatedNotice: string;
    imageFallbackAlt: (index: number) => string;
    openAccountMenuAria: (name: string) => string;
    openAuthAria: string;
    openAuthTitle: string;
    imageUploadAria: (status: string, alt: string) => string;
    receiveStatusAria: (status: string, alt: string) => string;
    compressionStatusAria: (status: string, alt: string) => string;
    blockedDomainPolicyError: string;
    pauseStorageError: string;
    pauseUrlError: string;
    pauseBothServicesError: string;
  };
  imageBank: {
    openAria: string;
    openTitle: string;
    brandTitle: string;
    publicBankNotice: string;
    publicBankLinkLabel: string;
    publicBankSecondLinkLabel: string;
    savedAria: string;
    savedTitle: string;
    savedFullTitle: string;
    closeSavedAria: string;
    savedEmptyHint: string;
    placeholder: string;
    inputAria: string;
    clearQueryAria: string;
    closeAria: string;
    panelAria: string;
    searchingAria: string;
    noResultsNotice: string;
    searchErrorFallback: string;
    saveImageAria: (alt: string) => string;
    unsaveImageAria: (alt: string) => string;
    removeSavedAria: (alt: string) => string;
    cooldownNotice: (waitText: string) => string;
    turnstileTitle: string;
    turnstileGuestHint: string;
    turnstileUserHint: string;
    turnstileLoadingLabel: string;
    turnstileVerifyingLabel: string;
    turnstileBotDetectedError: string;
    turnstileRetryButton: string;
    turnstileCancelButton: string;
  };
  examples: {
    sectionAria: string;
    sectionTitle: string;
    sectionSubtitle: string;
    cardAria: (platformLabel: string) => string;
    visitorName: string;
    items: Record<
      | 'whatsapp'
      | 'telegram'
      | 'instagram'
      | 'messenger'
      | 'web'
      | 'discord'
      | 'slack'
      | 'line',
      {
        bottomLabel: string;
        accountType: string;
        headerSubline: string;
        userGreeting: string;
        botGreeting: string;
        userRequest: string;
        botResultText: string;
        products: [
          { name: string; subtitle: string },
          { name: string; subtitle: string },
        ];
      }
    >;
  };
  menu: {
    account: string;
    accountCreatedOn: (formattedDate: string) => string;
    accountMenuAria: string;
    accountOptionsAria: string;
    backToMenuAria: string;
    backToOrgAria: string;
    closeAccountModalAria: string;
    closeMenuAria: string;
    closeOrgAria: string;
    closeStoreAria: string;
    confirmSignOutAria: string;
    confirmSignOutDescDesktop: string;
    confirmSignOutDescMobile: string;
    confirmSignOutTitle: string;
    createdAtLabel: string;
    dateUnavailable: string;
    googleAccount: string;
    googleAccountDetailsAria: string;
    googleAccountLabel: string;
    language: string;
    languageAutoDetectedNote: (countryCode: string | null) => string;
    languageLocalStorageHint: string;
    languageManualSavedNote: string;
    languageOptionsAria: string;
    languageSectionPrompt: string;
    languagesTitle: string;
    myStore: string;
    organization: string;
    quota: string;
    instructions: string;
    signOut: string;
    signOutError: string;
    usernameLabel: string;
    documentation: string;
    companyDocumentation: string;
    privacyAndUse: string;
    termsAndConditions: string;
    contentPolicies: string;
    cookiePolicies: string;
    refundPolicies: string;
    agencyMode: string;
    agencyModeGuide: string;
    agencyModeLiability: string;
    intellectualPropertyAndLiability: string;
    trafficDocumentation: string;
    imageEditDocumentation: string;
    subscriptionsDocumentation: string;
    customerPaymentsDocumentation: string;
    extractionDocumentation: string;
    implementationDocumentation: string;
    cloudApiDocumentation: string;
    contactUs: string;
    comingSoon: string;
    connectServer: string;
    closeConnectServerAria: string;
    notifications: string;
    closeNotificationsAria: string;
    notificationsUnreadBadgeAria: (count: number) => string;
    goToAdvancedSettings: string;
    advancedSettings: string;
    backToGoogleAccountAria: string;
    closeAdvancedSettingsAria: string;
    plans: string;
    connectServerPremiumNotice: string;
    syncSecret: string;
    closeSyncSecretAria: string;
    syncSecretPremiumNotice: string;
    cloudApiPremiumNotice: string;
    premiumFeatureIconAria: string;
    paidAccountCrownAria: string;
  };
  syncSecret: {
    title: string;
    closeAria: string;
    fieldLabel: string;
    fieldAria: string;
    showAria: string;
    hideAria: string;
    copyAria: string;
    moreInfoLink: string;
    helpTitle: string;
    helpBackAria: string;
    helpCloseAria: string;
    rotateAction: string;
    rotatingAction: string;
    rotateConfirmPrompt: string;
    rotateConfirmInputAria: string;
    rotateSuccess: string;
    rotateError: string;
    loadError: string;
    migrationNotice: string;
    helpPurposeTitle: string;
    helpPurposeBody: string;
    helpDifferenceTitle: string;
    helpDifferenceBody: string;
    helpPermissionsTitle: string;
    helpPermissionsItems: string[];
    helpConnectTitle: string;
    helpConnectBody: string;
    helpEndpointLabel: string;
    helpHeaderLabel: string;
    helpScopeAllLabel: string;
    helpScopeSingleLabel: string;
    helpQuickServerTitle: string;
    helpQuickServerBody: string;
    helpExampleTitle: string;
    helpCopyExampleAria: string;
  };
  cloudApi: {
    title: string;
    backToMenuAria: string;
    backToCloudApiAria: string;
    fieldLabel: string;
    fieldAria: string;
    showAria: string;
    hideAria: string;
    copyAria: string;
    rotateAction: string;
    rotatingAction: string;
    rotateConfirmPrompt: string;
    rotateConfirmInputAria: string;
    rotateSuccess: string;
    rotateError: string;
    loadError: string;
    infoAria: string;
    infoDialogAria: string;
    infoTitle: string;
    infoBody: string;
    infoSecondary: string;
    infoAcknowledge: string;
    menuAria: string;
    menuStorage: string;
    menuViewImages: string;
    menuNoCode: string;
    menuUpgrade: string;
    noCodeTitle: string;
    noCodeBackToMenuAria: string;
    noCodeScopeCompress: string;
    noCodeScopeCloud: string;
    noCodeScopeAudio: string;
    noCodeScopeText: string;
    noCodeScopeVision: string;
    noCodeScopeAll: string;
    capabilitiesTitle: string;
    capabilitiesItems: string[];
    copyNoCodeAria: string;
    downloadNoCodeZipAria: string;
    downloadNoCodeZipTitle: string;
    storageTitle: string;
    storagePlanLimitLabel: string;
    storagePlanCompressionsLabel: string;
    storageCompressionsUsedLabel: string;
    storageUsedTotalLabel: string;
    storagePlanAudioLimitLabel: string;
    storageAudioUsedLabel: string;
    storagePlanTextTokensLabel: string;
    storageTextTokensUsedLabel: string;
    storagePlanVisionLimitLabel: string;
    storageVisionUsedLabel: string;
    storageGroupStorageHelp: string;
    storageGroupCompressionsHelp: string;
    storageGroupAudioHelp: string;
    storageGroupTextTokensHelp: string;
    storageGroupVisionHelp: string;
    menuBotInstructions: string;
    botInstructionsTitle: string;
    botInstructionsTextRowLabel: string;
    botInstructionsVisionRowLabel: string;
    botInstructionsSave: string;
    botInstructionsSaving: string;
    botInstructionsSaved: string;
    botInstructionsLoadError: string;
    botInstructionsSaveError: string;
    storageLoadError: string;
    storagePlanDetailsLine: (
      planName: string,
      maxFileLabel: string,
      perMinuteLimit: number,
      imagesCount: number,
    ) => string;
    imagesTitle: string;
    imagesEmpty: string;
    imagesLoadError: string;
    imagesDeleteAria: (sizeLabel: string) => string;
    imagesDeleteConfirmTitle: string;
    imagesDeleteConfirmBody: (sizeLabel: string) => string;
    imagesDeleteConfirmAction: string;
    imagesDeletingAction: string;
    imagesDeleteError: string;
    authRequiredError: string;
    networkError: string;
  };
  quota: {
    title: string;
    closeAria: string;
    imagesConsumedLabel: string;
    imagesPlanTotalLabel: string;
    imagesEditedTotalLabel: string;
    editsPlanTotalLabel: string;
    overLimitImagesNotice: (used: number, limit: number) => string;
    viewPlansLink: string;
  };
  instructions: {
    title: string;
    backAria: string;
    infoAria: string;
    infoTitle: string;
    infoBody: string;
    infoPolicyNote: string;
    infoClose: string;
    detectedCountryAria: (country: string) => string;
    addButton: string;
    cancelButton: string;
    saveButton: string;
    savingButton: string;
    emptyTitle: string;
    emptyBody: string;
    deleteAria: string;
    expandAria: string;
    collapseAria: string;
    savedToast: string;
    limitReachedNotice: (max: number) => string;
    tooShortError: (min: number) => string;
    tooLongError: (max: number) => string;
  };
  notifications: {
    title: string;
    emptyTitle: string;
    emptyDesc: string;
    itemMenuAria: string;
    markUnread: string;
    deleteItem: string;
    backToListAria: string;
    closeAria: string;
    viewRelatedLink: string;
    defaultServiceName: string;
    welcomeTitle: string;
    welcomeBody: string;
    serviceFirstTitle: (serviceName: string) => string;
    serviceFirstBody: (serviceName: string, productCount: number) => string;
    serviceCreatedTitle: (serviceName: string) => string;
    serviceCreatedBody: (serviceName: string, productCount: number) => string;
    serviceUpdatedTitle: (serviceName: string) => string;
    serviceUpdatedBody: (serviceName: string, addedCount: number, totalCount: number) => string;
    serviceRejectedTitle: string;
    serviceRejectedBody: (reason?: string) => string;
    serviceErrorTitle: string;
    serviceErrorBody: string;
    imageEditSuccessTitle: (productName: string) => string;
    imageEditSuccessBody: (productName: string, serviceName: string) => string;
    imageEditRejectedTitle: (productName: string) => string;
    imageEditRejectedBody: (productName: string, reason?: string) => string;
    imageEditErrorTitle: (productName: string) => string;
    imageEditErrorBody: (productName: string) => string;
    trafficFirstRequestTitle: (serviceName: string) => string;
    trafficFirstRequestBody: (serviceName: string) => string;
    trafficLimitHourTitle: (serviceName: string) => string;
    trafficLimitHourBody: (serviceName: string, limit?: number) => string;
    trafficLimitDayTitle: (serviceName: string) => string;
    trafficLimitDayBody: (serviceName: string, limit?: number) => string;
    trafficLimitMonthTitle: (serviceName: string) => string;
    trafficLimitMonthBody: (serviceName: string, limit?: number) => string;
    trafficQuickSecurityTitle: (serviceName: string) => string;
    trafficQuickSecurityBody: (serviceName: string) => string;
    trafficBurstDetectedTitle: (serviceName: string) => string;
    trafficBurstDetectedBody: (serviceName: string) => string;
    trafficBurstPersistedTitle: (serviceName: string) => string;
    trafficBurstPersistedBody: (serviceName: string, cooldownSeconds: number) => string;
    trafficBurstStoppedTitle: (serviceName: string) => string;
    trafficBurstStoppedBody: (serviceName: string) => string;
    serverConnectedTitle: string;
    serverConnectedBody: (servicesCount: number, productsCount: number) => string;
    serverUpdatedTitle: string;
    serverUpdatedBody: (serviceName: string | undefined, servicesCount: number, productsCount: number) => string;
    freePlanLabel: string;
    billingPlanActivatedTitle: (planName: string) => string;
    billingPlanActivatedBody: (planName: string, previousPlanName?: string) => string;
    billingDowngradeScheduledTitle: (planName: string) => string;
    billingDowngradeScheduledBody: (currentPlanName: string, nextPlanName: string, effectiveDate?: string) => string;
    billingCancelScheduledTitle: string;
    billingCancelScheduledBody: (currentPlanName: string, effectiveDate?: string) => string;
    billingPaymentFailedTitle: string;
    billingPaymentFailedBody: (planName: string, graceUntil?: string) => string;
    billingPlanExpiredTitle: string;
    billingPlanExpiredBody: (previousPlanName?: string) => string;
    billingRefundRequestedTitle: string;
    billingRefundRequestedBody: (previousPlanName?: string) => string;
    billingRefundProcessedTitle: string;
    billingRefundProcessedBody: (previousPlanName?: string) => string;
  };
  auth: {
    acceptTermsLabel: string;
    acceptTermsPrefix: string;
    acceptTermsLinkLabel: string;
    acceptTermsMiddle: string;
    acceptPrivacyLinkLabel: string;
    acceptTermsSuffix: string;
    bullet1: string;
    bullet2: string;
    bullet3: string;
    closePanelAria: string;
    connectingGoogle: string;
    continueWithGoogle: string;
    drawerAriaGuest: string;
    errProviderNotEnabled: string;
    errRateLimit: string;
    googleLinkError: string;
    googleSignInError: string;
    googleSignedInSuccess: string;
    loginHeading: string;
    loginSubtitle: string;
    openGoogleNewTab: string;
    popupBlockedError: string;
    supabaseMissingError: string;
    termsError: string;
    turnstileCheckingTitle: string;
    turnstileCheckingSubtitle: string;
    turnstileLoadingLabel: string;
    turnstileVerifyingLabel: string;
    turnstileVerifiedLabel: string;
    turnstileBotDetectedError: string;
    turnstileRetryButton: string;
    turnstileCancelButton: string;
  };
  chat: {
    closeAria: string;
    dailyLimitNotice: string;
    dailyLimitNoticeForLimit: (
      limit: number,
      planTier?: 'free' | 'plus' | 'plus_max' | 'pro' | 'pro_max',
    ) => string;
    dailyLimitPlaceholder: string;
    defaultRequestError: string;
    defaultStreamError: string;
    defaultSuccessReply: string;
    inputAria: string;
    inputPlaceholder: string;
    liveProducts: (count: number) => string;
    networkError: string;
    preparingReply: string;
    queryingCatalog: string;
    receivingReply: string;
    receivingShort: string;
    sendAria: string;
  };
  org: {
    apiHintPrefixDesktop: string;
    apiHintPrefixMobile: string;
    apiHintRaw: string;
    changeLogoAria: string;
    changeLogoTitle: string;
    closeBoxAria: string;
    companyPlaceholder: string;
    congratsBoth: string;
    congratsLogoOnly: string;
    congratsMobileFallback: string;
    congratsNameOnly: string;
    congratsTitle: string;
    copyCurlDesktop: string;
    copyCurlMobile: string;
    curlCopied: string;
    helperArrowPrompt: string;
    logoUploadError: string;
    myServices: string;
    newProduct: string;
    noServicesAvailable: string;
    noServicesDescDesktop: string;
    noServicesDescMobile: string;
    noServicesTitleDesktop: string;
    noServicesTitleMobile: string;
    openStoreAria: string;
    openStoreServicesAria: string;
    orgNamePlaceholder: string;
    orgNameShortPlaceholder: string;
    pasteKeyPlaceholder: string;
    pickStoreAria: string;
    productCount: (count: number) => string;
    productCountShort: (count: number) => string;
    regenerateKeyDesktop: string;
    regenerateKeyMobile: string;
    renameOrgAria: string;
    renameOrgTitle: string;
    renameServiceAria: (name: string) => string;
    renameServiceTitle: string;
    saveOrgNameAria: string;
    saveServiceNameAria: string;
    serviceActiveDesktop: string;
    serviceActiveMobile: string;
    serviceApiLink: string;
    serviceEndpointLink: string;
    servicePausedDesktop: string;
    servicePausedMobile: string;
    testChatAria: (name: string) => string;
    testChatTitle: string;
    testLive: string;
    unnamed: string;
    uploadLogoAria: string;
    uploadLogoTitle: string;
    viewHistoryAria: (name: string) => string;
    viewHistoryTitle: string;
    viewStoreOf: string;
    viewStoreTitle: string;
    welcomeSubtitle: string;
    welcomeTitle: string;
    moreActionsAria: (name: string) => string;
    menuSearchAi: string;
    menuViewProcess: string;
    menuViewSchema: string;
    schemaTitle: string;
    copySchemaAria: string;
    downloadSchemaZipAria: string;
    downloadSchemaZipTitle: string;
    backToOrgSchemaAria: string;
    apiKeyFieldLabel: string;
    endpointFieldLabel: string;
    showApiKeyAria: string;
    hideApiKeyAria: string;
    copyApiKeyAria: string;
    copyEndpointAria: string;
    rotateBtn: string;
    rotatingBtn: string;
    rotateSuccessMsg: string;
    rotateErrorMsg: string;
    testBtn: string;
    testingBtn: string;
    missingKeyForTestNote: string;
    menuImages: string;
    imagesTitle: string;
    imagesTileAria: (name: string) => string;
    imagesMenuAria: string;
    imagesActionDownload: string;
    imagesActionDelete: string;
    imagesEmptyTitle: string;
    imagesDeleteError: string;
    imagesDownloadError: string;
    menuViewApi: string;
    menuTestEndpoint: string;
    apiHelpLink: string;
    apiHelpTitle: string;
    apiHelpCloseAria: string;
    apiHelpUseTitle: string;
    apiHelpUseBody: string;
    apiHelpHeadersLabel: string;
    apiHelpSecurityTitle: string;
    apiHelpSecurityBodyRaw: string;
    apiHelpSecurityBodyPrefixOnly: string;
    apiHelpStatusTitle: string;
    apiHelpStatusBody: string;
    menuDeleteService: string;
    deleteServiceConfirmText: (name: string) => string;
    deleteServiceError: string;
    servicesOverLimitNotice: (count: number, max: number) => string;
    viewPlansLink: string;
    menuTraffic: string;
    menuEdit: string;
    editTitle: string;
    editImageAria: (name: string) => string;
    editMenuAria: string;
    editOptionStorage: string;
    editOptionUrl: string;
    editConfirmText: string;
    editDocLink: string;
    editUrlPlaceholder: string;
    editUrlInputAria: string;
    editStageRedAria: string;
    editStageYellowAria: string;
    editStageGreenAria: string;
    editStageBlueAria: string;
    editStageOrangeAria: string;
    editStageCompletedAria: string;
    editStagePolicyAria: string;
    editStageFailedAria: string;
    freeEditLimitReachedError: string;
    freeEditMonthlyCounter: (used: number, limit: number) => string;
    plusEditMonthlyDailyCounter: (
      monthlyUsed: number,
      monthlyLimit: number,
      dailyUsed: number,
      dailyLimit: number,
    ) => string;
    plusEditMonthlyLimitReachedError: string;
    plusEditDailyLimitReachedError: string;
    plusMaxEditMonthlyLimitReachedError: string;
    plusMaxEditDailyLimitReachedError: string;
    proEditMonthlyLimitReachedError: string;
    proEditDailyLimitReachedError: string;
    proMaxEditMonthlyLimitReachedError: string;
    proMaxEditDailyLimitReachedError: string;
    trafficActionsAria: string;
    trafficTotalLabel: string;
    trafficHourlyLabel: string;
    trafficDailyLabel: string;
    trafficMenuLimit: string;
    trafficMenuSecurity: string;
    trafficMenuFilter: string;
    trafficMenuSuspend: string;
    trafficMenuDownload: string;
    trafficDownloadPremiumNotice: string;
    quickSecurityPremiumNotice: string;
    trafficLimitFreeAntiBurstLockedNote: string;
    trafficLimitTitle: string;
    trafficSecurityTitle: string;
    trafficSecuritySaveError: string;
    backToTrafficAria: string;
    trafficLimitPerMinuteLabel: string;
    trafficLimitPerHourLabel: string;
    trafficLimitDailyLabel: string;
    trafficLimitFreePlanRemainingLabel: string;
    trafficLimitPlusPlanRemainingLabel: string;
    trafficLimitPlusMaxPlanRemainingLabel: string;
    trafficLimitProPlanRemainingLabel: string;
    trafficLimitProMaxPlanRemainingLabel: string;
    trafficLimitQuickSecurityLabel: string;
    trafficLimitQuickSecurityDesc: string;
    trafficLimitQuickSecurityActiveStatus: string;
    trafficLimitQuickSecurityStandbyStatus: string;
    trafficLimitQuickSecurityHeaderLabel: string;
    trafficLimitQuickSecuritySimpleNote: string;
    trafficLimitAntiBurstLabel: string;
    trafficLimitAntiBurstDesc: (maxPerSec: number, maxIn3Sec?: number) => string;
    trafficLimitSecretAria: string;
    trafficLimitShowSecretAria: string;
    trafficLimitHideSecretAria: string;
    trafficLimitCopySecretAria: string;
    trafficLimitCopyHeaderAria: string;
    trafficLimitSaveBtn: string;
    trafficLimitSavingBtn: string;
    trafficLimitSaveError: string;
    trafficLimitQuickSecuritySchemaLink: string;
    trafficLimitQuickSecurityRotateLink: string;
    trafficLimitTrafficDocLink: string;
    trafficLimitQuickSecuritySchemaTitle: string;
    trafficLimitQuickSecuritySchemaCloseAria: string;
    trafficLimitQuickSecuritySchemaCopyAria: string;
    quickSecurityRotateTitle: string;
    quickSecurityRotateCloseAria: string;
    quickSecurityRotateBtn: string;
    quickSecurityRotatingBtn: string;
    quickSecurityRotateSuccess: string;
    quickSecurityRotateError: string;
    quickSecurityGuideIntroTitle: string;
    quickSecurityGuideSteps: Array<{
      title: string;
      body: string;
    }>;
    quickSecurityGuideAutoNote: string;
    quickSecuritySchemaJsonTitle: string;
    serviceEndpointQuickSecretLabel: string;
    serviceEndpointQuickSecretPlaceholder: string;
    trafficSuspendTitle: string;
    trafficSuspendBtn: string;
    trafficResumeBtn: string;
    trafficSuspendAutoResumeLabel: string;
    trafficSuspendAutoResumeDesc: string;
    trafficSuspendHoursLabel: string;
    trafficSuspendMinutesLabel: string;
    trafficSuspendSecondsLabel: string;
    trafficSuspendCustomMsgLabel: string;
    trafficSuspendCustomMsgDesc: string;
    trafficSuspendCustomMsgPlaceholder: string;
    trafficSuspendApplyBtn: string;
    trafficSuspendSavingBtn: string;
    trafficSuspendStatusActive: string;
    trafficSuspendStatusIndefinite: string;
    trafficSuspendStatusCountdown: (formatted: string) => string;
    trafficSuspendNeedDurationError: string;
    trafficSuspendError: string;
    trafficSuspendSavedOk: string;
    trafficSuspendTapOutsideSaveHint: string;
    trafficSuspendDesktopAutoSaveHint: string;
    trafficFilterTitle: string;
    trafficFilterMenuMinute: string;
    trafficFilterMenuHour: string;
    trafficFilterMenuDay: string;
    trafficFilterMenuTotal: string;
    trafficFilterBackToMenuAria: string;
    trafficFilterCardMinuteTitle: string;
    trafficFilterCardHourTitle: string;
    trafficFilterCardDayTitle: string;
    trafficFilterCardTotalTitle: string;
  };
  store: {
    emptyDescDesktop: string;
    emptyDescMobile: string;
    emptyTitle: string;
    noImage: string;
    tapToCollapse: string;
    tapToExpandFull: (name: string) => string;
    unnamedProduct: string;
  };
  pipeline: {
    backToMappedAria: string;
    benefits: Array<{
      id: BenefitId;
      title: string;
      description: string;
    }>;
    clickToViewTitle: (alt: string) => string;
    closeEditorBackAria: string;
    closeEditorTitle: string;
    closeExpandedAria: string;
    closeFullscreenAria: string;
    closeImageAria: string;
    congratsBodyDesktop: (count: number) => string;
    congratsBodyMobile: (count: number) => string;
    congratsTitleDesktop: string;
    congratsTitleMobile: string;
    copyAllJsonAria: string;
    copyApiAria: string;
    copyApiTitle: string;
    copyEndpointAria: string;
    copyEndpointTitle: string;
    copyJsonOfAria: (name: string) => string;
    copyJsonTitle: string;
    copyUrlOfAria: (label: string) => string;
    copyUrlTitle: string;
    couldNotMap: string;
    couldNotReceive: string;
    credentialsReadyHint: string;
    credentialsReadyTitle: string;
    doubleClickFullscreen: (alt: string) => string;
    elementsCount: (count: number) => string;
    enlargeLeftAria: (alt: string) => string;
    expandedImagesAria: string;
    expandedMetadataAria: string;
    generatedApiTitle: string;
    generatedApisLink: string;
    generatedEndpointLink: string;
    generatingApiKey: string;
    generatingEndpoint: string;
    goToLifecycleAria: string;
    mobileCarouselAria: string;
    mobileCompressionAria: string;
    openOriginalImageTitle: (alt: string) => string;
    pdfActions: {
      json: string;
      images: string;
      urls: string;
      metadata: string;
      all: string;
      openEditor: string;
      schema: string;
    };
    productJsonLabel: string;
    readOnlyEditorAria: string;
    searchingImages: string;
    showJsonAria: (isExpanded: boolean, name: string) => string;
    stageCompressingTitle: string;
    stageEditorTitle: string;
    stageImagesTitle: string;
    stageLifecycleFullTitle: string;
    stageLifecycleTitle: string;
    stageMappedDoneTitle: string;
    stageMappingTitle: string;
    stageMetadataTitle: string;
    stageProductivityTitle: string;
    stageReceivingTitle: string;
    stageUploadingTitle: string;
    stageViewApiTitle: string;
    removePreviewImageAria: (name: string) => string;
    tapBorderToExpand: string;
    useAsBackgroundAria: (alt: string) => string;
    viewInBackgroundTitle: (alt: string) => string;
    viewProductAria: (name: string) => string;
    viewYourOrg: string;
    whyUseSearchLink: string;
    whyUseSearchLinkAria: string;
  };
  connectServer: {
    title: string;
    serverUrlLabel: string;
    serverUrlPlaceholder: string;
    serverUrlAria: string;
    showUrlAria: string;
    hideUrlAria: string;
    chooseServiceLabel: string;
    chooseServicePlaceholder: string;
    chooseServiceMenuAria: string;
    allServicesSelected: string;
    syncAllOption: string;
    newServicesSelected: string;
    syncNewServicesOption: string;
    noServicesHint: string;
    secretKeyLabel: string;
    secretKeyAria: string;
    showSecretAria: string;
    hideSecretAria: string;
    copySecretAria: string;
    secretHelpTrigger: string;
    secretHelpTitle: string;
    secretHelpCloseAria: string;
    secretHelpWhyTitle: string;
    secretHelpWhyBody: string;
    secretHelpVarRuleTitle: string;
    secretHelpVarRuleBody: string;
    secretHelpVarNameLabel: string;
    secretHelpExampleValueLabel: string;
    secretHelpExampleValue: string;
    secretHelpExampleHint: string;
    secretHelpProvidersTitle: string;
    secretHelpProviders: Array<{
      id: string;
      name: string;
      steps: string[];
    }>;
    secretHelpFinalStepTitle: string;
    secretHelpFinalStepBody: string;
    syncAction: string;
    syncingAction: string;
    validationUrlRequired: string;
    validationUrlInvalid: string;
    validationServiceRequired: string;
    noServicesToSync: string;
    authRequired: string;
    syncSuccess: (services: number, products: number, durationMs: number) => string;
    syncNewServicesSuccess: (durationMs: number) => string;
    syncNetworkError: string;
    syncLiabilityConfirmText: string;
    disconnectAction: string;
    disconnectingAction: string;
    disconnectConfirmPrompt: string;
    disconnectConfirmPhrase: string;
    disconnectConfirmPlaceholder: string;
    disconnectConfirmInputAria: string;
    disconnectSuccess: string;
    disconnectNetworkError: string;
    quickServerTitle: string;
    quickServerFilesAria: string;
    downloadQuickServerZipAria: string;
    downloadQuickServerZipTitle: string;
    copyQuickServerFileAria: string;
    swipeHintLabel: string;
    swipeToQuickServerAria: string;
    backToConnectServerAria: string;
    testRequestAction: string;
    testServerTitle: string;
    testConsentPrompt: string;
    testRunningLabel: string;
    testEmptyCatalogNote: string;
    testStatusLabel: string;
    testLatencyLabel: string;
    testImagesCountLabel: string;
    testRetryAction: string;
    testCloseAria: string;
    updatesMenuAction: string;
    updatesTitle: string;
    updatesCloseAria: string;
    updatesBackToListAria: string;
    updatesEmptyText: string;
    updatesCopyPayloadAria: string;
    updatesEditorAria: string;
    updatesTitleManualAll: string;
    updatesTitleManualSingle: (name?: string) => string;
    updatesTitleNewHandshake: string;
    updatesTitleServiceCreated: (name?: string) => string;
    updatesTitleServiceUpdated: (name?: string) => string;
    updatesOpenItemAria: (title: string, date: string) => string;
    secretKeyMenuAction: string;
    secretKeyViewTitle: string;
    secretKeyCloseAria: string;
    rotateKeyAction: string;
    rotatingKeyAction: string;
    rotateConfirmPrompt: string;
    rotateConfirmInputAria: string;
    rotateSuccess: string;
    rotateNetworkError: string;
    resyncAction: string;
    resyncingAction: string;
    updatesTitleResync: string;
    testCatalogKeyLabel: string;
    testCatalogKeyPlaceholder: string;
    testCatalogKeyAria: string;
    testShowCatalogKeyAria: string;
    testHideCatalogKeyAria: string;
  };
  advancedSettings: {
    title: string;
    confirmPromptAria: string;
    r2DeleteTitle: string;
    r2DeleteButton: string;
    r2DeleteConfirmText: string;
    clearBrowserDataTitle: string;
    clearBrowserDataButton: string;
    clearBrowserDataConfirmText: string;
    deleteAccountTitle: string;
    deleteAccountButton: string;
    deleteAccountConfirmText: string;
    deleteAccountPaidPlanConfirmText: string;
    pauseAllApisTitle: string;
    pauseAllApisButton: string;
    pauseAllApisConfirmText: string;
    r2PurgeSuccess: (deletedCount: number) => string;
    r2EmptyError: string;
    noActiveApisError: string;
    pauseApisSuccess: (servicesCount: number) => string;
    thingsYouCanDoTitle: string;
    unfreezeApisSubtitle: string;
    unfreezeApisButton: string;
    unfreezeApisSuccess: (servicesCount: number) => string;
    actionErrorFallback: string;
  };
  plans: {
    sectionAria: string;
    sectionTitle: string;
    pageTitleDesktop: string;
    pageTitleMobile: string;
    pageSubtitle: string;
    closePageAria: string;
    perMonth: string;
    getPlanLabel: string;
    buyPlanLabel: string;
    currentPlanLabel: string;
    openingCheckoutLabel: string;
    openingPortalLabel: string;
    manageBillingLabel: string;
    openPortalLinkLabel: string;
    sandboxBadgeLabel: string;
    confirmTextAction: string;
    applyingChangeLabel: string;
    cancelSubscriptionLink: string;
    resumePlanLink: string;
    keepCurrentPlanLink: string;
    viewPlansLink: string;
    scheduledTargetBadge: (date: string | null) => string;
    scheduledDowngradeBanner: (targetPlanName: string, date: string | null) => string;
    scheduledCancelBanner: (date: string | null) => string;
    pastDueBanner: (date: string | null) => string;
    refundPendingBanner: string;
    upgradePreviewPrompt: (targetName: string, amountLabel: string | null) => string;
    downgradePreviewPrompt: (currentName: string, targetName: string, date: string | null) => string;
    restorePreviewPrompt: (planName: string) => string;
    cancelPromptText: (currentName: string, date: string | null) => string;
    cancelAlreadyScheduledNotice: (date: string | null) => string;
    changeUpgradedSuccess: (targetName: string) => string;
    changeDowngradeScheduledSuccess: (targetName: string, date: string | null) => string;
    changeRestoredSuccess: (planName: string) => string;
    cancelScheduledSuccess: (date: string | null) => string;
    resumedSuccess: (planName: string) => string;
    customerPaymentsDocLabel: string;
    freeAlreadyNotice: string;
    freeCancelViaPortalNotice: string;
    checkoutActivatedNotice: (planName: string) => string;
    checkoutSingleMonthActivatedNotice: (planName: string, date: string | null) => string;
    autoRenewPromptText: (planName: string) => string;
    autoRenewAcceptLabel: string;
    autoRenewSingleMonthLabel: string;
    checkoutVerifyingNotice: string;
    sandboxNotConfiguredNotice: (missingKeys: string[]) => string;
    getPlanPendingNotice: (planName: string) => string;
    scrollPrevAria: string;
    scrollNextAria: string;
    docsSectionAria: string;
    subscriptionsDocLabel: string;
    backToPlansLabel: string;
    planDetailsAria: string;
    viewPlanSpecsDoc: string;
    planDocLabels: {
      free: string;
      plus: string;
      plusMax: string;
      pro: string;
      proMax: string;
    };
    free: {
      cardAria: string;
      name: string;
      subtitle: string;
      price: string;
      features: string[];
    };
    plus: {
      cardAria: string;
      name: string;
      subtitle: string;
      price: string;
      features: string[];
    };
    plusMax: {
      cardAria: string;
      name: string;
      subtitle: string;
      price: string;
      features: string[];
    };
    pro: {
      cardAria: string;
      name: string;
      subtitle: string;
      price: string;
      features: string[];
    };
    proMax: {
      cardAria: string;
      name: string;
      subtitle: string;
      price: string;
      features: string[];
    };
  };
  welcomeSurvey: {
    dialogAria: string;
    stepProgress: (step: number, total: number) => string;
    backLabel: string;
    savingLabel: string;
    saveErrorNotice: string;
    thanksMessage: string;
    questions: Record<
      'role' | 'size' | 'source' | 'goal',
      {
        title: string;
        subtitle: string;
        options: Record<string, { label: string; hint: string }>;
      }
    >;
  };
}

const ES_DICTIONARY: TranslationDictionary = {
  common: {
    accept: 'Aceptar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    continueBtn: 'Continuar',
    copied: 'Copiado',
    copiedFem: 'Copiada',
    copy: 'Copiar',
    edit: 'Editar',
    generalCategory: 'General',
    loading: 'Cargando',
    bootSyncError: 'No pudimos confirmar tu cuenta en este momento. Reintenta para continuar.',
    retry: 'Reintentar',
    nextBtn: 'Siguiente',
    productFallback: 'Producto',
    skip: 'Omitir',
    userFallback: 'Usuario',
    notFoundTitle: 'Página no encontrada',
    forbiddenTitle: 'No tienes acceso',
    suspendedTitle: 'Servicio suspendido',
    backHome: 'Volver al inicio',
    serviceReviewHeading: 'En revisión por Search Link Corp',
    serviceReviewBody:
      'Esta página se encuentra temporalmente suspendida mientras el equipo de Search Link Corp realiza ajustes de mantenimiento. Por favor, vuelve más tarde.',
    serviceReviewSafeNotice:
      'Tus datos, imágenes, APIs y configuraciones permanecen completamente seguros e intactos.',
  },
  app: {
    uploadImagesAria: 'Subir imágenes desde el dispositivo',
    uploadImagesTitle: 'Subir imágenes desde tu dispositivo',
    pasteUrlFormAria: 'Pegar URL de página web',
    urlPlaceholder: 'Pega aquí la URL de tu página web...',
    urlInputAria: 'URL de tu página web',
    extractingAria: 'Extrayendo imágenes',
    clearUrlAria: 'Limpiar URL',
    expandBelowShowcaseAria: 'Mostrar ejemplos de productividad, planes y documentación',
    collapseBelowShowcaseAria: 'Ocultar ejemplos de productividad, planes y documentación',
    extractEmptyError: 'No pudimos encontrar imágenes válidas en esa dirección web.',
    extractNetworkError:
      'No se pudo conectar con la página. Verifica la URL e intenta de nuevo.',
    freePlanLimitNotice: (max) =>
      `Plan gratuito: se procesarán ${max === 1 ? 'la imagen disponible' : `las primeras ${max} imágenes`}.`,
    freeRemainingNotice: (remaining, total) =>
      `Plan gratuito: te quedan ${remaining} de ${total} imágenes disponibles.`,
    freeImageQuotaExceededError:
      'Has alcanzado el límite de 20 imágenes del plan gratuito.',
    freeServiceLimitExceededError:
      'Has alcanzado el límite de 3 servicios activos del plan gratuito.',
    plusPlanLimitNotice: (max) =>
      `Plan Plus: se procesarán ${max === 1 ? 'la imagen disponible' : `las primeras ${max} imágenes`}.`,
    plusRemainingNotice: (remaining, total) =>
      `Plan Plus: te quedan ${remaining} de ${total} imágenes activas disponibles.`,
    plusImageQuotaExceededError:
      'Has alcanzado el límite de 80 imágenes activas del plan Plus.',
    plusServiceLimitExceededError:
      'Has alcanzado el límite de 5 servicios activos del plan Plus.',
    plusMaxPlanLimitNotice: (max) =>
      `Plan Plus+: se procesarán ${max === 1 ? 'la imagen disponible' : `las primeras ${max} imágenes`}.`,
    plusMaxRemainingNotice: (remaining, total) =>
      `Plan Plus+: te quedan ${remaining} de ${total} imágenes activas disponibles.`,
    plusMaxImageQuotaExceededError:
      'Has alcanzado el límite de 160 imágenes activas del plan Plus+.',
    plusMaxServiceLimitExceededError:
      'Has alcanzado el límite de 10 servicios activos del plan Plus+.',
    proPlanLimitNotice: (max) =>
      `Plan Pro: se procesarán ${max === 1 ? 'la imagen disponible' : `las primeras ${max} imágenes`}.`,
    proRemainingNotice: (remaining, total) =>
      `Plan Pro: te quedan ${remaining} de ${total} imágenes activas disponibles.`,
    proImageQuotaExceededError:
      'Has alcanzado el límite de 350 imágenes activas del plan Pro.',
    proServiceLimitExceededError:
      'Has alcanzado el límite de 20 servicios activos del plan Pro.',
    proMaxPlanLimitNotice: (max) =>
      `Plan Pro+: se procesarán ${max === 1 ? 'la imagen disponible' : `las primeras ${max} imágenes`}.`,
    proMaxRemainingNotice: (remaining, total) =>
      `Plan Pro+: te quedan ${remaining} de ${total} imágenes activas disponibles.`,
    proMaxImageQuotaExceededError:
      'Has alcanzado el límite de 600 imágenes activas del plan Pro+.',
    proMaxServiceLimitExceededError:
      'Has alcanzado el límite de 50 servicios activos del plan Pro+.',
    guestExtractOnlyNotice:
      'No has iniciado sesión, solo puedes probar este método.',
    guestIpBlockedError: 'Su IP ha sido bloqueado. Inicia sesión.',
    adminExtractOnlyNotice: (count) =>
      `Modo prueba admin: ${count} imagen${count === 1 ? '' : 'es'} extraída${count === 1 ? '' : 's'} del dominio (detenido tras la extracción, sin compresión ni mapeo IA).`,
    domainImagesLoadingStatus: (loaded, total) =>
      `Cargando imágenes (${loaded}/${total})... Cuando terminen de cargar todas, podrás continuar.`,
    domainRightsPromptQuestion:
      'Al confirmar, aceptas que estas imágenes son de tu propiedad o cuentas con licencia y permiso de uso, siendo tu responsabilidad y no de BotVex API.',
    domainRightsPromptAccept: 'Aceptar',
    domainRightsPromptConfirm: 'Confirmar',
    storageFirstDocLink: 'Extracción de catálogo',
    domainPromptQuestion:
      'Si lo deseas, puedes detenerlo y subir desde almacenamiento.',
    domainPromptCancel: 'Cancelar',
    domainPromptContinue: 'Continuar',
    savedCatalogPromptQuestion: '¿Estás seguro de usar las imágenes del catálogo?',
    savedCatalogPromptAccept: 'Aceptar',
    serviceDestinationPromptQuestion: '¿Dónde quieres alojar este servicio?',
    serviceDestinationNewOption: 'Nuevo',
    serviceDestinationChange: 'Cambiar',
    serviceDestinationConfirmNew:
      '¿Confirmas crear un nuevo servicio con estas imágenes?',
    serviceDestinationConfirmExisting: (name) =>
      `¿Confirmas agregar estas imágenes a «${name}»?`,
    compressionFormatPromptQuestion:
      '¿Con qué formato quieres comprimir las imágenes?',
    compressionFormatWebpOption: 'WebP (Web)',
    compressionFormatJpgOption: 'JPG (WhatsApp)',
    noSavedCatalogImagesError: 'No encontramos imágenes guardadas.',
    savedCatalogAuthRequiredError: 'Inicia sesión con Google para procesar tu catálogo.',
    invalidImageFilesError: 'Por favor selecciona archivos de imagen válidos.',
    uploadImageError: 'Error al subir la imagen.',
    mapImageError: 'Error al renderizar y mapear la imagen con IA.',
    serviceDefaultPrefix: (name) => `Servicio ${name}`,
    coreSavedNotice: 'Servicio y API guardados en BotVex API.',
    coreUpdatedNotice: 'Servicio actualizado con los nuevos productos.',
    imageFallbackAlt: (index) => `Imagen ${index}`,
    openAccountMenuAria: (name) => `Abrir menú de cuenta (${name})`,
    openAuthAria: 'Abrir registro de cuenta',
    openAuthTitle: 'Crear cuenta o iniciar sesión',
    imageUploadAria: (status, alt) =>
      status === 'pending'
        ? `En cola para guardar ${alt}`
        : status === 'uploading'
          ? `Guardando ${alt} en la nube`
          : status === 'done'
            ? `${alt} guardada`
            : `Error al guardar ${alt}`,
    receiveStatusAria: (status, alt) =>
      status === 'waiting'
        ? `Recibiendo URL de ${alt}`
        : status === 'received'
          ? `URL recibida para ${alt}`
          : `Error al recibir ${alt}`,
    compressionStatusAria: (status, alt) =>
      status === 'rendering'
        ? `Renderizando ${alt}`
        : status === 'compressing'
          ? `Comprimiendo ${alt}`
          : status === 'done'
            ? `${alt} comprimida`
            : `Error al comprimir ${alt}`,
    blockedDomainPolicyError: 'Este dominio viola nuestras políticas de contenido',
    pauseStorageError:
      'La carga de imágenes desde el almacenamiento está suspendida temporalmente.',
    pauseUrlError:
      'La extracción de imágenes por URL está suspendida temporalmente.',
    pauseBothServicesError:
      'Los servicios están suspendidos temporalmente. Inténtalo de nuevo más tarde.',
  },
  imageBank: {
    openAria: 'Buscar imágenes en banco de imágenes',
    openTitle: 'Buscar imágenes',
    brandTitle: 'BotVex Pexels',
    publicBankNotice:
      'Este servicio utiliza los bancos públicos de Pexels y Pixabay. Al buscar o usar estas imágenes, aceptan que no son de nosotros (BotVex API) ni de ustedes, sino de esos bancos públicos con permiso de uso:',
    publicBankLinkLabel: 'pexels.com',
    publicBankSecondLinkLabel: 'pixabay.com',
    savedAria: 'Ver imágenes guardadas',
    savedTitle: 'Guardado',
    savedFullTitle: 'Guardado',
    closeSavedAria: 'Cerrar Guardado',
    savedEmptyHint: 'Aquí verás las imágenes que guardes para tus catálogos.',
    placeholder: 'Describe la imagen que buscas...',
    inputAria: 'Descripción de la imagen que buscas',
    clearQueryAria: 'Limpiar búsqueda',
    closeAria: 'Cerrar buscador de imágenes',
    panelAria: 'Buscador de imágenes',
    searchingAria: 'Buscando imágenes',
    noResultsNotice: 'No encontramos imágenes para esa búsqueda. Prueba con otra descripción.',
    searchErrorFallback: 'No se pudo completar la búsqueda en el banco público.',
    saveImageAria: (alt) => `Guardar ${alt}`,
    unsaveImageAria: (alt) => `Quitar de Guardado: ${alt}`,
    removeSavedAria: (alt) => `Eliminar de Guardado: ${alt}`,
    cooldownNotice: (waitText) =>
      `Prohibido saturar servidores ajenos. Espera ${waitText}`,
    turnstileTitle: 'Verificación humana rápida',
    turnstileGuestHint: 'Confirma que eres una persona para proteger el banco público.',
    turnstileUserHint: 'Solo se te pedirá esta verificación una vez cada 24 horas en tu cuenta.',
    turnstileLoadingLabel: 'Cargando verificación…',
    turnstileVerifyingLabel: 'Validando…',
    turnstileBotDetectedError: 'No pudimos confirmar la verificación humana. Intenta de nuevo.',
    turnstileRetryButton: 'Reintentar verificación',
    turnstileCancelButton: 'Cancelar',
  },
  examples: {
    sectionAria: 'Ejemplos de automatizaciones',
    sectionTitle: 'Ejemplos de automatizaciones',
    sectionSubtitle: 'Cómo actúa BotVex API en diferentes plataformas',
    cardAria: (platformLabel) => `Ejemplo en ${platformLabel}`,
    visitorName: 'Visitante',
    items: {
      whatsapp: {
        bottomLabel: 'WhatsApp · Chatbots',
        accountType: 'Enterprise',
        headerSubline: 'Catálogo automático',
        userGreeting: 'Hola',
        botGreeting: '¡Hola! ¿Cómo estás? ¿Qué estás buscando hoy?',
        userRequest: 'Quiero ver el catálogo de calzado blanco',
        botResultText: 'Aquí tienes lo que tenemos en catálogo.',
        products: [
          { name: 'Veloce Court', subtitle: 'Cuero blanco' },
          { name: 'Veloce Runner', subtitle: 'Knit marfil' },
        ],
      },
      telegram: {
        bottomLabel: 'Telegram · Bots',
        accountType: 'Bot Oficial',
        headerSubline: 'Concesionario digital',
        userGreeting: 'Hola, busco autos',
        botGreeting: '¡Bienvenido! ¿Prefieres sedán eléctrico o SUV?',
        userRequest: 'Muéstrame los disponibles hoy',
        botResultText: 'Estos dos modelos están listos para entrega.',
        products: [
          { name: 'Apex Air EV', subtitle: 'Sedán eléctrico' },
          { name: 'Apex Terra', subtitle: 'SUV híbrida' },
        ],
      },
      instagram: {
        bottomLabel: 'Instagram · DM Bot',
        accountType: 'Tienda',
        headerSubline: 'Respuestas en DM',
        userGreeting: 'Hola, me gustó su reel',
        botGreeting: '¡Gracias! ¿Qué accesorio quieres revisar?',
        userRequest: 'Relojes y gafas para regalo',
        botResultText: 'Aquí tienes nuestros favoritos de temporada.',
        products: [
          { name: 'Crono Cuero', subtitle: 'Edición clásica' },
          { name: 'Gafas Carey', subtitle: 'Filtro UV400' },
        ],
      },
      messenger: {
        bottomLabel: 'Messenger · Meta Bot',
        accountType: 'Hogar',
        headerSubline: 'Asesor de espacios',
        userGreeting: 'Buenas, vi su anuncio',
        botGreeting: '¡Hola! ¿Para qué espacio buscas piezas?',
        userRequest: 'Algo minimalista para la sala',
        botResultText: 'Estas dos piezas combinan perfecto juntas.',
        products: [
          { name: 'Silla Roble', subtitle: 'Tela beige' },
          { name: 'Monstera Maceta', subtitle: 'Cerámica mate' },
        ],
      },
      web: {
        bottomLabel: 'Chat Web · Tienda',
        accountType: 'Web Widget',
        headerSubline: 'Menú en línea',
        userGreeting: 'Hola, ¿qué recomiendan?',
        botGreeting: '¡Hola! Todo sale recién hecho. ¿Qué te provoca?',
        userRequest: 'Algo rápido para cenar hoy',
        botResultText: 'Nuestros dos platos más pedidos esta noche.',
        products: [
          { name: 'Burger Brioche', subtitle: 'Cheddar maduro' },
          { name: 'Pizza Margarita', subtitle: 'Masa madre' },
        ],
      },
      discord: {
        bottomLabel: 'Discord · Bot API',
        accountType: 'APP',
        headerSubline: '#tienda-hardware',
        userGreeting: 'Hola, busco setup oscuro',
        botGreeting: '¡Qué tal! ¿Buscas audio o periféricos?',
        userRequest: 'Muéstrame teclado y audífonos',
        botResultText: 'Ambos disponibles con envío inmediato.',
        products: [
          { name: 'Pulse Audio Pro', subtitle: 'Negro mate' },
          { name: 'Teclado 65%', subtitle: 'Aluminio ámbar' },
        ],
      },
      slack: {
        bottomLabel: 'Slack · App B2B',
        accountType: 'Empresa',
        headerSubline: '#compras-oficina',
        userGreeting: 'Hola, renovamos oficina',
        botGreeting: 'Con gusto. ¿Qué equipamiento necesitan cotizar?',
        userRequest: 'Sillas ergonómicas y tazas',
        botResultText: 'Catálogo corporativo listo para pedido.',
        products: [
          { name: 'Silla Mesh Pro', subtitle: 'Aluminio B2B' },
          { name: 'Set Cerámica', subtitle: 'Lote oficina' },
        ],
      },
      line: {
        bottomLabel: 'LINE · Official Account',
        accountType: 'Oficial',
        headerSubline: 'Asistente cosmético',
        userGreeting: 'Hola, busco skincare',
        botGreeting: '¡Hola! ¿Te interesa sérum o fragancia?',
        userRequest: 'Muéstrame ambos por favor',
        botResultText: 'Aquí tienes nuestras fórmulas más buscadas.',
        products: [
          { name: 'Sérum Ámbar', subtitle: 'Uso nocturno' },
          { name: 'Esencia Botánica', subtitle: 'Notas cálidas' },
        ],
      },
    },
  },
  menu: {
    account: 'Cuenta',
    accountCreatedOn: (date) => `Creada el ${date}`,
    accountMenuAria: 'Menú de cuenta',
    accountOptionsAria: 'Opciones de cuenta',
    backToMenuAria: 'Volver al menú',
    backToOrgAria: 'Volver a Organización',
    closeAccountModalAria: 'Cerrar cuenta de Google',
    closeMenuAria: 'Cerrar menú',
    closeOrgAria: 'Cerrar Organización',
    closeStoreAria: 'Cerrar Mi tienda',
    confirmSignOutAria: 'Confirmar cierre de sesión',
    confirmSignOutDescDesktop:
      'Tu organización y servicios guardados permanecerán seguros para cuando vuelvas.',
    confirmSignOutDescMobile:
      'Tu organización y servicios permanecerán guardados.',
    confirmSignOutTitle: '¿Cerrar sesión ahora?',
    createdAtLabel: 'Creación de cuenta',
    dateUnavailable: 'Fecha no disponible',
    googleAccount: 'Cuenta de Google',
    googleAccountDetailsAria: 'Detalles de cuenta de Google',
    googleAccountLabel: 'Correo electrónico',
    language: 'Idioma',
    languageAutoDetectedNote: () =>
      'Idioma principal global predeterminado (English).',
    languageLocalStorageHint:
      'Tu elección manual se guarda localmente en este dispositivo.',
    languageManualSavedNote: 'Idioma seleccionado manualmente.',
    languageOptionsAria: 'Idiomas disponibles',
    languageSectionPrompt: 'Elige el idioma de toda la interfaz y de BotVex Asistente.',
    languagesTitle: 'Idiomas disponibles',
    myStore: 'Mi tienda',
    organization: 'Organización',
    quota: 'Cuota',
    instructions: 'Instrucciones',
    signOut: 'Cerrar sesión',
    signOutError: 'No se pudo cerrar sesión. Intenta de nuevo.',
    usernameLabel: 'Nombre',
    documentation: 'Documentaciones',
    companyDocumentation: 'Search Link Core — Empresa oficial',
    privacyAndUse: 'Políticas de privacidad y uso',
    termsAndConditions: 'Términos y condiciones',
    contentPolicies: 'Políticas de contenido',
    cookiePolicies: 'Políticas de cookies',
    refundPolicies: 'Políticas de reembolso',
    agencyMode: 'Modo Agencia',
    agencyModeGuide: 'Cosas a tener en cuenta en Modo Agencia',
    agencyModeLiability: 'Responsabilidad y propiedad en Modo Agencia',
    intellectualPropertyAndLiability: 'Propiedad intelectual y responsabilidad',
    trafficDocumentation: 'Documentación de tráfico',
    imageEditDocumentation: 'Documentación de ediciones de imágenes',
    subscriptionsDocumentation: 'Documentación de suscripciones',
    customerPaymentsDocumentation: 'Documentación de pagos y clientes',
    extractionDocumentation: 'Extracción de catálogo',
    implementationDocumentation: 'Manual de implementación (No-Code y API)',
    cloudApiDocumentation: 'Documentación Cloud API',
    contactUs: 'Contáctanos',
    comingSoon: 'Próximamente',
    connectServer: 'Conecta tu servidor',
    closeConnectServerAria: 'Cerrar Conecta tu servidor',
    notifications: 'Notificaciones',
    closeNotificationsAria: 'Cerrar Notificaciones',
    notificationsUnreadBadgeAria: (count) =>
      `${count} notificación${count === 1 ? '' : 'es'} pendiente${count === 1 ? '' : 's'}`,
    goToAdvancedSettings: 'Ir a ajustes avanzados',
    advancedSettings: 'Ajustes avanzados',
    backToGoogleAccountAria: 'Volver a Cuenta de Google',
    closeAdvancedSettingsAria: 'Cerrar Ajustes avanzados',
    plans: 'Planes',
    connectServerPremiumNotice: 'Conectar tu servidor es una función premium.',
    syncSecret: 'Clave secreta',
    closeSyncSecretAria: 'Cerrar Clave secreta',
    syncSecretPremiumNotice:
      'La clave secreta es una función premium disponible desde el plan Plus.',
    cloudApiPremiumNotice:
      'Cloud API es una función premium disponible desde el plan Plus.',
    premiumFeatureIconAria: 'Función premium',
    paidAccountCrownAria: 'Cuenta con plan de pago',
  },
  syncSecret: {
    title: 'Clave secreta',
    closeAria: 'Cerrar Clave secreta',
    fieldLabel: 'Clave secreta de sincronización',
    fieldAria: 'Clave secreta de sincronización',
    showAria: 'Ver clave secreta',
    hideAria: 'Ocultar clave secreta',
    copyAria: 'Copiar clave secreta',
    moreInfoLink: 'Más información',
    helpTitle: 'Acerca de tu clave secreta',
    helpBackAria: 'Volver a Clave secreta',
    helpCloseAria: 'Cerrar información de clave secreta',
    rotateAction: 'Rotar clave',
    rotatingAction: 'Rotando clave…',
    rotateConfirmPrompt:
      'Al rotar tu clave secreta, la anterior dejará de funcionar de inmediato y deberás actualizarla en cualquier servidor que la utilice para recuperarse automáticamente. Para confirmar, escribe:',
    rotateConfirmInputAria: 'Escribe estoy de acuerdo para rotar tu clave secreta',
    rotateSuccess:
      'Clave secreta rotada. Cópiala y actualízala en tu servidor para mantener la auto-recuperación activa.',
    rotateError:
      'No pudimos rotar tu clave secreta. Intenta de nuevo.',
    loadError:
      'No pudimos cargar tu clave secreta en este momento. Intenta de nuevo.',
    migrationNotice:
      'Falta ejecutar el script SQL supabase/claves_sincronizacion.sql en tu base de datos para activar esta función.',
    helpPurposeTitle: '¿Para qué sirve esta clave secreta?',
    helpPurposeBody:
      'Permite que tu propio servidor le pida automáticamente a BotVex API una copia fresca de tus servicios cuando se reinicia, se duerme o pierde su memoria RAM/disco temporal, sin que tengas que entrar al panel a resincronizar.',
    helpDifferenceTitle: 'Diferencia frente a la Clave de conexión',
    helpDifferenceBody:
      'La Clave de conexión (en Conecta tu servidor) se usa cuando BotVex API envía actualizaciones hacia tu servidor. Esta Clave secreta hace el camino inverso: autoriza a tu servidor a pedirnos tus datos para recuperarse.',
    helpPermissionsTitle: 'Permisos y límites',
    helpPermissionsItems: [
      'Solo lectura de recuperación (no puede crear, editar ni borrar servicios ni productos).',
      'Solo entrega servicios completos o todos tus servicios; no admite consultas por producto individual.',
      'Descuento justo: descuenta 1 petición de tu plan por cada servicio devuelto en la respuesta.',
      'Protección anti-bucles: máximo 6 recuperaciones por minuto y enfriamiento de 10 segundos para la misma consulta.',
    ],
    helpConnectTitle: 'Cómo conectarla en tu servidor',
    helpConnectBody:
      'Envía una petición GET o POST desde tu servidor usando tu clave en el encabezado Authorization: Bearer o en x-sync-key. Guárdala en tus variables de entorno como SEARCHLINK_SYNC_SECRET.',
    helpEndpointLabel: 'Endpoint:',
    helpHeaderLabel: 'Encabezado:',
    helpScopeAllLabel: 'Todos los servicios:',
    helpScopeSingleLabel: 'Un servicio específico:',
    helpQuickServerTitle: '¿Usas nuestro código Rápido y ejecutable?',
    helpQuickServerBody:
      'La plantilla de servidor descargable ya viene lista para recuperarse automáticamente al arrancar cuando detecta que su memoria está vacía. Solo asegúrate de incluir SEARCHLINK_SYNC_SECRET y SEARCHLINK_API_URL en sus variables de entorno.',
    helpExampleTitle: 'Ejemplo rápido (Node.js / fetch)',
    helpCopyExampleAria: 'Copiar ejemplo de código',
  },
  cloudApi: {
    title: 'Cloud API',
    backToMenuAria: 'Volver al menú',
    backToCloudApiAria: 'Volver a Cloud API',
    fieldLabel: 'API Key',
    fieldAria: 'Clave de Cloud API',
    showAria: 'Ver clave',
    hideAria: 'Ocultar clave',
    copyAria: 'Copiar clave de Cloud API',
    rotateAction: 'Rotar clave',
    rotatingAction: 'Rotando…',
    rotateConfirmPrompt:
      'Para invalidar la clave actual y generar una nueva, escribe',
    rotateConfirmInputAria: 'Confirmar rotación de Cloud API',
    rotateSuccess: 'Clave rotada. La clave anterior dejó de funcionar.',
    rotateError:
      'En estos momentos no podemos completar esta acción. Estamos en revisión, intenta más tarde.',
    loadError:
      'En estos momentos no podemos completar esta acción. Estamos en revisión, intenta más tarde.',
    infoAria: 'Información sobre Cloud API',
    infoDialogAria: 'Sobre Cloud API',
    infoTitle: '¿Para qué sirve Cloud API?',
    infoBody:
      'Es una sola API para optimizar y manejar tus imágenes desde cualquier app o automatización. Siempre comprime cada imagen a WebP para reducir al mínimo su peso.',
    infoSecondary:
      'Puedes pedir que te devuelva la imagen WebP comprimida directamente o que la suba a la nube (R2) y te devuelva su URL pública. Si una imagen pesa más de 4 MB, se procesa mediante un espacio temporal que se borra al instante.',
    infoAcknowledge: 'Entendido',
    menuAria: 'Opciones de Cloud API',
    menuStorage: 'Almacenamiento',
    menuViewImages: 'Ver imágenes',
    menuNoCode: 'No-code',
    menuUpgrade: 'Actualizar',
    noCodeTitle: 'No-code',
    noCodeBackToMenuAria: 'Volver al menú de Cloud API',
    noCodeScopeCompress: 'Compresión',
    noCodeScopeCloud: 'Subida a la nube',
    noCodeScopeAudio: 'Análisis de voz',
    noCodeScopeText: 'Análisis de texto',
    noCodeScopeVision: 'Análisis de visión',
    noCodeScopeAll: 'Todos los servicios',
    capabilitiesTitle: '¿Qué hace esta API?',
    capabilitiesItems: [
      'Le responde a tus clientes',
      'Entiende sus notas de voz',
      'Entiende sus imágenes',
      'Comprime imágenes',
      'Sube imágenes a la nube',
    ],
    copyNoCodeAria: 'Copiar no-code',
    downloadNoCodeZipAria: 'Descargar no-code en ZIP',
    downloadNoCodeZipTitle: 'Descargar ZIP',
    storageTitle: 'Almacenamiento',
    storagePlanLimitLabel: 'Almacenamiento del plan',
    storagePlanCompressionsLabel: 'Compresiones del plan',
    storageCompressionsUsedLabel: 'Compresiones consumidas',
    storageUsedTotalLabel: 'Almacenamiento consumido',
    storagePlanAudioLimitLabel: 'Audio del plan',
    storageAudioUsedLabel: 'Audio consumido',
    storagePlanTextTokensLabel: 'Tokens del plan',
    storageTextTokensUsedLabel: 'Tokens consumidos',
    storagePlanVisionLimitLabel: 'Visión del plan',
    storageVisionUsedLabel: 'Visión consumida',
    storageGroupStorageHelp:
      'Aquí ves el espacio total incluido en tu plan y cuánto estás ocupando con las imágenes guardadas en la nube. Cada archivo que subes o guardas en R2 descuenta de este límite y puedes liberar espacio eliminando imágenes en cualquier momento.',
    storageGroupCompressionsHelp:
      'Muestra cuántas compresiones e imágenes optimizadas a WebP incluye tu plan este mes frente a las que ya procesaste. El contador se reinicia automáticamente cada mes para que mantengas el control de tus flujos activos.',
    storageGroupAudioHelp:
      'Indica los segundos totales de transcripción de notas de voz incluidos en tu plan y cuántos has consumido este mes. Sirve para seguir el uso real de los audios que envían tus clientes por WhatsApp u otros canales.',
    storageGroupTextTokensHelp:
      'Resume la bolsa mensual de tokens de texto de tu plan y cuántos se han usado en las respuestas del bot. Cada mensaje procesado descuenta tokens de entrada y salida sin cargos adicionales al llegar al límite.',
    storageGroupVisionHelp:
      'Muestra cuántas imágenes puede analizar la IA en tu plan este mes frente a las que ya procesaste. Cada foto enviada (comprobante, producto o captura) descuenta una unidad y se reinicia automáticamente cada mes.',
    menuBotInstructions: 'Instrucciones del bot',
    botInstructionsTitle: 'Instrucciones del bot',
    botInstructionsTextRowLabel: 'Instrucciones de texto',
    botInstructionsVisionRowLabel: 'Instrucciones de visión',
    botInstructionsSave: 'Guardar',
    botInstructionsSaving: 'Guardando…',
    botInstructionsSaved: 'Guardado',
    botInstructionsLoadError: 'No se pudieron cargar las instrucciones del bot.',
    botInstructionsSaveError: 'No se pudieron guardar las instrucciones del bot.',
    storageLoadError: 'No se pudo cargar tu almacenamiento de Cloud API.',
    storagePlanDetailsLine: (
      planName,
      maxFileLabel,
      perMinuteLimit,
      imagesCount,
    ) =>
      `Plan ${planName} · Máx. ${maxFileLabel} por imagen · ${perMinuteLimit.toLocaleString()}/min · ${imagesCount.toLocaleString()} ${imagesCount === 1 ? 'imagen' : 'imágenes'}`,
    imagesTitle: 'Imágenes',
    imagesEmpty: 'Aún no tienes imágenes guardadas en Cloud API.',
    imagesLoadError: 'No se pudieron cargar tus imágenes de Cloud API.',
    imagesDeleteAria: (sizeLabel) => `Eliminar imagen (${sizeLabel})`,
    imagesDeleteConfirmTitle: '¿Eliminar esta imagen?',
    imagesDeleteConfirmBody: (sizeLabel) =>
      `¿Seguro que quieres eliminar esta imagen? Se liberarán ${sizeLabel} de tu almacenamiento.`,
    imagesDeleteConfirmAction: 'Eliminar',
    imagesDeletingAction: 'Eliminando…',
    imagesDeleteError: 'No se pudo eliminar la imagen. Intenta de nuevo.',
    authRequiredError: 'Inicia sesión para continuar.',
    networkError: 'Error de red al consultar Cloud API.',
  },
  quota: {
    title: 'Cuota de imágenes',
    closeAria: 'Cerrar Cuota de imágenes',
    imagesConsumedLabel: 'Imágenes consumidas',
    imagesPlanTotalLabel: 'Total de imágenes del plan',
    imagesEditedTotalLabel: 'Imágenes editadas en total',
    editsPlanTotalLabel: 'Total de ediciones del plan',
    overLimitImagesNotice: (used, limit) =>
      `Conservas ${used.toLocaleString()} imágenes activas (límite del plan actual: ${limit.toLocaleString()}). Ninguna se borra ni se apaga; para subir nuevas libera espacio o amplía tu plan.`,
    viewPlansLink: 'Ver planes',
  },
  instructions: {
    title: 'Instrucciones',
    backAria: 'Volver',
    infoAria: 'Información sobre Instrucciones',
    infoTitle: '¿Para qué sirven las instrucciones?',
    infoBody:
      'Sirven para enseñarle a los agentes visuales nombres regionales o combinaciones de tu negocio (por ejemplo, que papas con salchicha y salsas son una Salchipapa). Puedes guardar hasta 10 instrucciones en este navegador, cada una de mínimo 150 caracteres. Para guardar varias a la vez, sepáralas con una línea en blanco o doble espacio.',
    infoPolicyNote:
      'Nuestras políticas de contenido siempre tienen prioridad total. Cualquier instrucción que intente ocultar o disfrazar contenido prohibido, violento u ofensivo será ignorada.',
    infoClose: 'Entendido',
    detectedCountryAria: (country) => `País detectado: ${country}`,
    addButton: 'Hacer instrucción',
    cancelButton: 'Cancelar',
    saveButton: 'Guardar instrucción',
    savingButton: 'Guardando…',
    emptyTitle: 'Aún no tienes instrucciones',
    emptyBody:
      'Pulsa «Hacer instrucción» para enseñarles nombres regionales o mezclas de tu negocio.',
    deleteAria: 'Eliminar instrucción',
    expandAria: 'Ver instrucción completa',
    collapseAria: 'Ocultar instrucción',
    savedToast: 'Instrucción guardada.',
    limitReachedNotice: (max) =>
      `Alcanzaste el límite de ${max} instrucciones.`,
    tooShortError: (min) =>
      `Mínimo debes tener ${min} caracteres.`,
    tooLongError: (max) =>
      `Máximo puedes tener ${max} caracteres.`,
  },
  auth: {
    acceptTermsLabel:
      'Acepto los términos y políticas de privacidad de BotVex API, incluido el envío de correos esenciales de cuenta, bienvenida y seguridad.',
    acceptTermsPrefix: 'Acepto los ',
    acceptTermsLinkLabel: 'términos',
    acceptTermsMiddle: ' y ',
    acceptPrivacyLinkLabel: 'políticas de privacidad',
    acceptTermsSuffix: ' de BotVex API, incluido el envío de correos esenciales de cuenta, bienvenida y seguridad.',
    bullet1: 'Sesión segura y cifrada con Google',
    bullet2: 'Catálogos y medios sincronizados en la nube',
    bullet3: 'API Keys y endpoints de BotVex API al instante',
    closePanelAria: 'Cerrar panel de cuenta',
    connectingGoogle: 'Conectando con Google…',
    continueWithGoogle: 'Continuar con Google',
    drawerAriaGuest: 'Iniciar sesión en BotVex API',
    errProviderNotEnabled:
      'Google OAuth aún no está habilitado en este proyecto de Supabase.',
    errRateLimit: 'Demasiados intentos en poco tiempo. Espera un momento.',
    googleLinkError: 'No pudimos generar el enlace de Google OAuth.',
    googleSignInError: 'Ocurrió un error al iniciar sesión con Google.',
    googleSignedInSuccess: 'Sesión iniciada con Google correctamente.',
    loginHeading: 'Guarda tus catálogos y obtén tu API',
    loginSubtitle:
      'Conecta tu cuenta de Google en un clic para sincronizar productos, endpoints y métricas en tiempo real.',
    openGoogleNewTab: 'Abrir Google en pestaña nueva',
    popupBlockedError:
      'El navegador bloqueó la ventana emergente de Google. Usa el enlace de abajo.',
    supabaseMissingError:
      'La configuración de Supabase no está disponible en este entorno.',
    termsError: 'Acepta los términos para continuar con Google.',
    turnstileCheckingTitle: 'Verificación humana',
    turnstileCheckingSubtitle: 'Confirma que eres humano antes de abrir Google.',
    turnstileLoadingLabel: 'Cargando verificación…',
    turnstileVerifyingLabel: 'Confirmando verificación…',
    turnstileVerifiedLabel: 'Verificado. Abriendo Google…',
    turnstileBotDetectedError:
      'La verificación detectó actividad automatizada o expiró. Reintenta para continuar.',
    turnstileRetryButton: 'Reintentar verificación',
    turnstileCancelButton: 'Volver',
  },
  chat: {
    closeAria: 'Cerrar chat de prueba',
    dailyLimitNotice:
      'Has alcanzado el límite diario. Pasa a un plan premium.',
    dailyLimitNoticeForLimit: (limit, planTier) =>
      planTier === 'pro_max'
        ? `Has alcanzado el límite diario de ${limit} consultas del plan Pro+.`
        : planTier === 'pro'
          ? `Has alcanzado el límite diario de ${limit} consultas del plan Pro.`
          : planTier === 'plus_max'
            ? `Has alcanzado el límite diario de ${limit} consultas del plan Plus+.`
            : planTier === 'plus'
              ? `Has alcanzado el límite diario de ${limit} consultas del plan Plus.`
              : `Has alcanzado el límite diario de ${limit} consultas. Pasa a un plan premium.`,
    dailyLimitPlaceholder: 'Límite diario alcanzado...',
    defaultRequestError: 'No se pudo obtener respuesta de BotVex Asistente.',
    defaultStreamError: 'Error durante la respuesta en vivo.',
    defaultSuccessReply: 'Consulta completada.',
    inputAria: 'Escribe una consulta para probar el catálogo',
    inputPlaceholder: 'Pregunta por cualquier producto del catálogo...',
    liveProducts: (count) => `${count} producto${count === 1 ? '' : 's'} en vivo`,
    networkError: 'Error de conexión con BotVex Asistente. Intenta de nuevo.',
    preparingReply: 'Preparando respuesta…',
    queryingCatalog: 'Consultando catálogo en vivo…',
    receivingReply: 'Recibiendo respuesta…',
    receivingShort: 'Recibiendo…',
    sendAria: 'Enviar mensaje',
  },
  org: {
    apiHintPrefixDesktop:
      'Por seguridad solo guardamos el prefijo en la nube. Si necesitas la llave completa, puedes regenerarla al instante.',
    apiHintPrefixMobile:
      'Solo almacenamos el prefijo por seguridad. Puedes regenerar la llave cuando quieras.',
    apiHintRaw:
      'Incluye esta llave en Authorization: Bearer <API_KEY> o x-api-key para consultar este servicio.',
    changeLogoAria: 'Cambiar logo de organización',
    changeLogoTitle: 'Cambiar logo',
    closeBoxAria: 'Cerrar ventana',
    companyPlaceholder: 'Nombre de tu empresa o marca',
    congratsBoth:
      'Ya quedaron guardados tu logo y el nombre de tu organización. Todo está listo para administrar tus servicios.',
    congratsLogoOnly:
      'Tu logo quedó guardado correctamente. Puedes agregar o editar el nombre cuando quieras.',
    congratsMobileFallback:
      'Tu organización ya quedó configurada para publicar catálogos y endpoints.',
    congratsNameOnly:
      'El nombre de tu organización ya quedó guardado. También puedes subir un logo más adelante.',
    congratsTitle: '¡Organización configurada!',
    copyCurlDesktop: 'Copiar comando cURL',
    copyCurlMobile: 'Copiar cURL',
    curlCopied: 'cURL copiado',
    helperArrowPrompt:
      'Sube el logo o escribe el nombre de tu negocio para personalizar tus endpoints y tienda.',
    logoUploadError: 'No se pudo subir el logo.',
    myServices: 'Mis servicios',
    newProduct: 'Nuevo producto',
    noServicesAvailable: 'Aún no hay servicios activos',
    noServicesDescDesktop:
      'Procesa una URL o sube tus imágenes desde la pantalla principal para generar tu primer endpoint en vivo.',
    noServicesDescMobile:
      'Procesa una URL o sube imágenes desde el inicio para ver tus servicios aquí.',
    noServicesTitleDesktop: 'Todavía no tienes servicios generados',
    noServicesTitleMobile: 'Aún no hay servicios',
    openStoreAria: 'Abrir tienda del servicio',
    openStoreServicesAria: 'Abrir selector de Mi tienda',
    orgNamePlaceholder: 'Nombre de la organización',
    orgNameShortPlaceholder: 'Nombre de tu marca',
    pasteKeyPlaceholder: 'Pega aquí tu API Key completa para probar...',
    pickStoreAria: 'Seleccionar tienda de servicio',
    productCount: (count) =>
      `${count} producto${count === 1 ? '' : 's'}`,
    productCountShort: (count) => `${count} prod.`,
    regenerateKeyDesktop: 'Regenerar API Key',
    regenerateKeyMobile: 'Regenerar llave',
    renameOrgAria: 'Cambiar nombre de organización',
    renameOrgTitle: 'Cambiar nombre',
    renameServiceAria: (name) => `Renombrar servicio ${name}`,
    renameServiceTitle: 'Renombrar servicio',
    saveOrgNameAria: 'Guardar nombre de organización',
    saveServiceNameAria: 'Guardar nombre del servicio',
    serviceActiveDesktop: 'Servicio activo',
    serviceActiveMobile: 'Activo',
    serviceApiLink: 'Ver API Key',
    serviceEndpointLink: 'Endpoint & Prueba en vivo',
    servicePausedDesktop: 'Servicio pausado',
    servicePausedMobile: 'Pausado',
    testChatAria: (name) => `Probar ${name} con BotVex Asistente`,
    testChatTitle: 'Probar con BotVex Asistente',
    testLive: 'Probar en vivo',
    unnamed: 'Sin nombre',
    uploadLogoAria: 'Subir logo de organización',
    uploadLogoTitle: 'Subir logo',
    viewHistoryAria: (name) => `Ver catálogo completo de ${name}`,
    viewHistoryTitle: 'Ver historial del servicio',
    viewStoreOf: 'Abrir Mi tienda de:',
    viewStoreTitle: 'Mi tienda',
    welcomeSubtitle:
      'Centraliza tus catálogos, API Keys y chatbot BotVex Asistente en un solo lugar.',
    welcomeTitle: 'Bienvenido a tu Organización',
    moreActionsAria: (name) => `Más opciones para ${name}`,
    menuSearchAi: 'BotVex Asistente',
    menuViewProcess: 'Ver proceso',
    menuViewSchema: 'Ver no-code',
    schemaTitle: 'No-code',
    copySchemaAria: 'Copiar no-code',
    downloadSchemaZipAria: 'Descargar no-code en ZIP',
    downloadSchemaZipTitle: 'Descargar ZIP',
    backToOrgSchemaAria: 'Volver a Organización',
    apiKeyFieldLabel: 'API Key',
    endpointFieldLabel: 'Endpoint',
    showApiKeyAria: 'Mostrar API Key',
    hideApiKeyAria: 'Ocultar API Key',
    copyApiKeyAria: 'Copiar API Key',
    copyEndpointAria: 'Copiar URL del endpoint',
    rotateBtn: 'Rotar',
    rotatingBtn: 'Rotando…',
    rotateSuccessMsg: 'Se generó una nueva API Key. La anterior dejó de funcionar.',
    rotateErrorMsg: 'No se pudo rotar la API Key. Intenta de nuevo.',
    testBtn: 'Probar',
    testingBtn: 'Probando…',
    missingKeyForTestNote: 'Pega tu API Key completa arriba o rótala desde Ver API para ejecutar la prueba.',
    menuImages: 'Imágenes',
    imagesTitle: 'Imágenes',
    imagesTileAria: (name) => `Opciones para ${name}`,
    imagesMenuAria: 'Opciones de imagen',
    imagesActionDownload: 'Descargar',
    imagesActionDelete: 'Eliminar',
    imagesEmptyTitle: 'No hay imágenes en este servicio',
    imagesDeleteError: 'No se pudo eliminar la imagen. Intenta de nuevo.',
    imagesDownloadError: 'No se pudo descargar la imagen. Intenta de nuevo.',
    menuViewApi: 'Ver API',
    menuTestEndpoint: 'Probar endpoint',
    menuTraffic: 'Tráfico',
    menuEdit: 'Edición',
    editTitle: 'Edición',
    editImageAria: (name) => `Editar imagen de ${name}`,
    editMenuAria: 'Opciones de edición de imagen',
    editOptionStorage: 'Almacenamiento',
    editOptionUrl: 'URL',
    editConfirmText:
      '¿Seguro que quieres editar esta imagen y eres consciente de lo que causa?',
    editDocLink: 'Documentación de ediciones de imágenes',
    editUrlPlaceholder: 'https://ejemplo.com/imagen.jpg',
    editUrlInputAria: 'Pegar URL de la nueva imagen',
    editStageRedAria: 'Comprimiendo imagen en el navegador',
    editStageYellowAria: 'Guardando imagen en R2',
    editStageGreenAria: 'Recibiendo URL de R2',
    editStageBlueAria: 'Renderizando imagen',
    editStageOrangeAria: 'Mapeando y verificando políticas con IA',
    editStageCompletedAria: 'Imagen actualizada correctamente',
    editStagePolicyAria: 'Imagen rechazada por políticas de contenido',
    editStageFailedAria: 'No se pudo completar la edición de imagen',
    freeEditLimitReachedError:
      'Has alcanzado el límite de 2 ediciones de imagen al mes del plan gratuito.',
    freeEditMonthlyCounter: (used, limit) =>
      `Ediciones este mes: ${used}/${limit}`,
    plusEditMonthlyDailyCounter: (monthlyUsed, monthlyLimit, dailyUsed, dailyLimit) =>
      `Ediciones este mes: ${monthlyUsed}/${monthlyLimit} · Hoy: ${dailyUsed}/${dailyLimit}`,
    plusEditMonthlyLimitReachedError:
      'Has alcanzado el límite de 12 ediciones de imagen al mes del plan Plus.',
    plusEditDailyLimitReachedError:
      'Has alcanzado el límite de 2 ediciones de imagen al día del plan Plus.',
    plusMaxEditMonthlyLimitReachedError:
      'Has alcanzado el límite de 30 ediciones de imagen al mes del plan Plus+.',
    plusMaxEditDailyLimitReachedError:
      'Has alcanzado el límite de 5 ediciones de imagen al día del plan Plus+.',
    proEditMonthlyLimitReachedError:
      'Has alcanzado el límite de 75 ediciones de imagen al mes del plan Pro.',
    proEditDailyLimitReachedError:
      'Has alcanzado el límite de 10 ediciones de imagen al día del plan Pro.',
    proMaxEditMonthlyLimitReachedError:
      'Has alcanzado el límite de 150 ediciones de imagen al mes del plan Pro+.',
    proMaxEditDailyLimitReachedError:
      'Has alcanzado el límite de 20 ediciones de imagen al día del plan Pro+.',
    trafficActionsAria: 'Funciones de tráfico',
    trafficTotalLabel: 'En total',
    trafficHourlyLabel: 'Por hora',
    trafficDailyLabel: 'En el día',
    trafficMenuLimit: 'Limitar',
    trafficMenuSecurity: 'Seguridad',
    trafficMenuFilter: 'Filtrar',
    trafficMenuSuspend: 'Suspender',
    trafficMenuDownload: 'Descargar',
    trafficDownloadPremiumNotice:
      'Descargar reportes PDF de tráfico es una función premium.',
    quickSecurityPremiumNotice:
      'Seguridad rápida es una función premium.',
    trafficLimitFreeAntiBurstLockedNote:
      'Siempre activo en el plan gratuito.',
    trafficLimitTitle: 'Limitar',
    trafficSecurityTitle: 'Seguridad',
    trafficSecuritySaveError: 'No se pudo actualizar la seguridad.',
    backToTrafficAria: 'Volver a Tráfico',
    trafficLimitPerMinuteLabel: 'Peticiones por minuto',
    trafficLimitPerHourLabel: 'Peticiones por hora',
    trafficLimitDailyLabel: 'Peticiones diarias',
    trafficLimitFreePlanRemainingLabel: 'Plan gratuito',
    trafficLimitPlusPlanRemainingLabel: 'Plan Plus',
    trafficLimitPlusMaxPlanRemainingLabel: 'Plan Plus+',
    trafficLimitProPlanRemainingLabel: 'Plan Pro',
    trafficLimitProMaxPlanRemainingLabel: 'Plan Pro+',
    trafficLimitQuickSecurityLabel: 'Seguridad rápida',
    trafficLimitQuickSecurityDesc:
      'Exige tu clave secreta en la cabecera HTTP (o firma HMAC) para bloquear accesos no autorizados.',
    trafficLimitQuickSecurityActiveStatus: 'Activa',
    trafficLimitQuickSecurityStandbyStatus: 'En espera',
    trafficLimitQuickSecurityHeaderLabel: 'Cabecera HTTP:',
    trafficLimitQuickSecuritySimpleNote:
      'Pega tu clave secreta directo en esa cabecera al llamar tu endpoint (o firma sha256= en POST). Enciende el interruptor para bloquear ya o deja que se active sola al primer uso.',
    trafficLimitAntiBurstLabel: 'Bloqueo anti-ráfagas',
    trafficLimitAntiBurstDesc: (maxPerSec, maxIn3Sec) =>
      `Frena ráfagas mayores a ${maxPerSec}/seg${maxIn3Sec ? ` (${maxIn3Sec} cada 3s)` : ''}, bucles repetidos y bots insistentes`,
    trafficLimitSecretAria: 'Clave secreta de Seguridad rápida',
    trafficLimitShowSecretAria: 'Mostrar clave secreta',
    trafficLimitHideSecretAria: 'Ocultar clave secreta',
    trafficLimitCopySecretAria: 'Copiar clave secreta',
    trafficLimitCopyHeaderAria: 'Copiar cabecera X-SearchLink-Signature',
    trafficLimitSaveBtn: 'Guardar',
    trafficLimitSavingBtn: 'Guardando…',
    trafficLimitSaveError: 'No se pudieron guardar los límites.',
    trafficLimitQuickSecuritySchemaLink: 'No-code',
    trafficLimitQuickSecurityRotateLink: 'Rotar',
    trafficLimitTrafficDocLink: 'Documentación de tráfico',
    trafficLimitQuickSecuritySchemaTitle: 'No-code de Seguridad rápida',
    trafficLimitQuickSecuritySchemaCloseAria: 'Cerrar no-code de Seguridad rápida',
    trafficLimitQuickSecuritySchemaCopyAria: 'Copiar no-code de Seguridad rápida',
    quickSecurityRotateTitle: 'Rotar clave secreta',
    quickSecurityRotateCloseAria: 'Cerrar rotación de clave secreta',
    quickSecurityRotateBtn: 'Rotar',
    quickSecurityRotatingBtn: 'Rotando…',
    quickSecurityRotateSuccess:
      'Nueva clave secreta lista y Seguridad rápida desconectada hasta que tu servidor envíe la primera petición válida nueva.',
    quickSecurityRotateError: 'No se pudo rotar la clave secreta. Intenta de nuevo.',
    quickSecurityGuideIntroTitle: 'Cómo conectarlo fácil (sin complicaciones)',
    quickSecurityGuideSteps: [
      {
        title: '1. Copia tu clave secreta (sl_core_...) en un lugar privado',
        body: 'Cópiala desde Tráfico → Seguridad y guárdala solo en tu servidor, automatización o bot (nunca la expongas en código público del navegador).',
      },
      {
        title: '2. Envía esa clave en la cabecera HTTP X-SearchLink-Signature',
        body: 'No hace falta programar firmas complejas: simplemente agrega la cabecera X-SearchLink-Signature con tu clave secreta (o X-SearchLink-Secret) en tus peticiones POST o GET al endpoint. Si prefieres máxima seguridad criptográfica, también puedes enviar firma HMAC-SHA256 (sha256=...).',
      },
      {
        title: '3. Enciéndela manual o automáticamente',
        body: 'Puedes encender Seguridad rápida con su interruptor para bloquear de inmediato a terceros (se guarda automáticamente), o dejarla en espera: en cuanto llegue la primera petición con tu cabecera válida, se activa sola.',
      },
    ],
    quickSecurityGuideAutoNote:
      'Importante: X-SearchLink-Signature es una cabecera HTTP de tu petición al endpoint (no una variable de entorno de Render). Una vez activa, cualquier petición sin esa cabecera o firma recibe HTTP 403 sin gastar tu plan.',
    quickSecuritySchemaJsonTitle: 'No-code listo para copiar',
    serviceEndpointQuickSecretLabel: 'Clave de Seguridad rápida (opcional)',
    serviceEndpointQuickSecretPlaceholder: 'Pega sl_core_... si Seguridad rápida está activa',
    trafficSuspendTitle: 'Suspender',
    trafficSuspendBtn: 'Suspender',
    trafficResumeBtn: 'Despausar',
    trafficSuspendAutoResumeLabel: 'Tiempo de activación automática',
    trafficSuspendAutoResumeDesc:
      'Levanta la pausa 503 al llegar a cero sin depender de zonas horarias.',
    trafficSuspendHoursLabel: 'Horas',
    trafficSuspendMinutesLabel: 'Minutos',
    trafficSuspendSecondsLabel: 'Segundos',
    trafficSuspendCustomMsgLabel: 'Mensaje personalizado',
    trafficSuspendCustomMsgDesc:
      'Texto devuelto junto con el estado HTTP 503 mientras dure la pausa.',
    trafficSuspendCustomMsgPlaceholder:
      'Servicio suspendido temporalmente. Intenta más tarde.',
    trafficSuspendApplyBtn: 'Aplicar',
    trafficSuspendSavingBtn: 'Guardando…',
    trafficSuspendStatusActive: 'Tráfico pausado (HTTP 503)',
    trafficSuspendStatusIndefinite: 'Activo hasta que pulses Despausar',
    trafficSuspendStatusCountdown: (formatted) =>
      `Se reactiva automáticamente en ${formatted}`,
    trafficSuspendNeedDurationError:
      'Indica al menos 1 hora, minuto o segundo para el temporizador.',
    trafficSuspendError: 'No se pudo actualizar la suspensión del servicio.',
    trafficSuspendSavedOk: 'Guardado',
    trafficSuspendTapOutsideSaveHint: 'Toca fuera para guardar',
    trafficSuspendDesktopAutoSaveHint: 'Se guarda automáticamente al salir',
    trafficFilterTitle: 'Filtrar',
    trafficFilterMenuMinute: 'Por minuto',
    trafficFilterMenuHour: 'Por hora',
    trafficFilterMenuDay: 'Por día',
    trafficFilterMenuTotal: 'En total',
    trafficFilterBackToMenuAria: 'Volver a funciones de tráfico',
    trafficFilterCardMinuteTitle: 'Peticiones por minuto',
    trafficFilterCardHourTitle: 'Peticiones por hora',
    trafficFilterCardDayTitle: 'Peticiones por día',
    trafficFilterCardTotalTitle: 'Peticiones en total',
    menuDeleteService: 'Eliminar',
    deleteServiceConfirmText: (name) =>
      `¿Eliminar "${name}"? Se borrarán su API Key y productos publicados de forma permanente.`,
    deleteServiceError: 'No se pudo eliminar el servicio. Intenta de nuevo.',
    servicesOverLimitNotice: (count, max) =>
      `Conservas ${count} servicios activos (límite actual: ${max}). Siguen funcionando; para crear uno nuevo libera espacio o amplía tu plan.`,
    viewPlansLink: 'Ver planes',
    apiHelpLink: 'Ayuda',
    apiHelpTitle: 'Ayuda',
    apiHelpCloseAria: 'Cerrar ayuda de API',
    apiHelpUseTitle: 'Cómo usar tu API Key',
    apiHelpUseBody:
      'Envía esta llave en tus solicitudes HTTP hacia el endpoint del servicio usando cualquiera de los siguientes encabezados:',
    apiHelpHeadersLabel: 'Encabezados compatibles:',
    apiHelpSecurityTitle: 'Seguridad y rotación',
    apiHelpSecurityBodyRaw:
      'Por seguridad la llave se muestra oculta con puntos. Si necesitas invalidar la actual, usa Rotar para generar una nueva al instante; la llave anterior dejará de funcionar de inmediato.',
    apiHelpSecurityBodyPrefixOnly:
      'Por seguridad solo guardamos el prefijo en la nube después de crear o rotar la llave en otro navegador. Usa Rotar para generar una llave completa nueva y reemplazar la anterior al instante.',
    apiHelpStatusTitle: 'Estado del servicio',
    apiHelpStatusBody:
      'Cuando el servicio está activo responde normalmente a las consultas del endpoint y de BotVex Asistente. Si lo pausas, las peticiones externas serán rechazadas hasta reactivarlo.',
  },
  store: {
    emptyDescDesktop:
      'Este servicio todavía no tiene productos guardados para mostrar.',
    emptyDescMobile: 'Este servicio no tiene productos para mostrar.',
    emptyTitle: 'Sin productos en esta tienda',
    noImage: 'Sin imagen',
    tapToCollapse: 'Toca para contraer el nombre',
    tapToExpandFull: (name) => `Toca para ver completo: ${name}`,
    unnamedProduct: 'Producto sin nombre',
  },
  pipeline: {
    backToMappedAria: 'Volver al mapeo JSON',
    benefits: [
      {
        id: 'speed',
        title: 'Listo en segundos',
        description:
          'Optimiza imágenes a WebP y sube directo al CDN sin configuración manual.',
      },
      {
        id: 'clean-urls',
        title: 'URLs limpias para bots',
        description:
          'Enlaces cortos e inmutables listos para WhatsApp, Telegram o cualquier API.',
      },
      {
        id: 'easy-anywhere',
        title: 'Fácil desde el móvil',
        description:
          'Sube fotos desde tu galería o extrae cualquier sitio web al instante.',
      },
      {
        id: 'ready-to-share',
        title: 'Catálogo estructurado',
        description:
          'IA identifica nombres, categorías y descripciones listas en JSON o PDF.',
      },
    ],
    clickToViewTitle: (alt) => `Clic para ampliar: ${alt}`,
    closeEditorBackAria: 'Cerrar editor y volver',
    closeEditorTitle: 'Cerrar editor',
    closeExpandedAria: 'Contraer vista ampliada',
    closeFullscreenAria: 'Cerrar imagen en pantalla completa',
    closeImageAria: 'Cerrar imagen',
    congratsBodyDesktop: (count) =>
      `Tu catálogo con ${count} producto${count === 1 ? '' : 's'} ya está optimizado, mapeado en BotVex API y listo para conectar a cualquier canal.`,
    congratsBodyMobile: (count) =>
      `${count} producto${count === 1 ? '' : 's'} optimizado${count === 1 ? '' : 's'} y listo${count === 1 ? '' : 's'} para usar en tu chatbot o tienda.`,
    congratsTitleDesktop: '¡Automatización completada!',
    congratsTitleMobile: '¡Todo listo!',
    copyAllJsonAria: 'Copiar todo el JSON del catálogo',
    copyApiAria: 'Copiar API Key',
    copyApiTitle: 'Copiar API Key',
    copyEndpointAria: 'Copiar URL del endpoint',
    copyEndpointTitle: 'Copiar endpoint',
    copyJsonOfAria: (name) => `Copiar JSON de ${name}`,
    copyJsonTitle: 'Copiar JSON',
    copyUrlOfAria: (label) => `Copiar URL de ${label}`,
    copyUrlTitle: 'Copiar URL',
    couldNotMap: 'No se pudo mapear este elemento.',
    couldNotReceive: 'No se pudo obtener la URL final.',
    credentialsReadyHint:
      'Usa esta llave y endpoint en WhatsApp, Telegram o tu servidor backend.',
    credentialsReadyTitle: 'Credenciales en vivo listas',
    doubleClickFullscreen: (alt) => `Doble clic para ver completa: ${alt}`,
    elementsCount: (count) => `${count} elemento${count === 1 ? '' : 's'}`,
    enlargeLeftAria: (alt) => `Ampliar imagen ${alt}`,
    expandedImagesAria: 'Vista ampliada de imágenes',
    expandedMetadataAria: 'Vista ampliada de metadatos',
    generatedApiTitle: 'API Key y Endpoint generados',
    generatedApisLink: 'Ver API Key generada',
    generatedEndpointLink: 'Ver Endpoint en vivo',
    generatingApiKey: 'Generando API Key…',
    generatingEndpoint: 'Generando endpoint…',
    goToLifecycleAria: 'Ver ciclo de vida y credenciales',
    mobileCarouselAria: 'Carrusel de catálogo e IA',
    mobileCompressionAria: 'Progreso de compresión y carga',
    openOriginalImageTitle: (alt) => `Abrir imagen original: ${alt}`,
    pdfActions: {
      json: 'Descargar PDF JSON',
      images: 'Descargar PDF de Imágenes',
      urls: 'Descargar PDF de URLs',
      metadata: 'Descargar PDF de Metadatos',
      all: 'Descargar Catálogo Completo (PDF)',
      openEditor: 'Ver JSON en el editor',
      schema: 'Descargar no-code',
    },
    productJsonLabel: 'JSON del producto',
    readOnlyEditorAria: 'Editor de JSON en solo lectura',
    searchingImages: 'Extrayendo imágenes…',
    showJsonAria: (isExpanded, name) =>
      isExpanded ? `Ocultar JSON de ${name}` : `Ver JSON de ${name}`,
    stageCompressingTitle: 'Comprimiendo imágenes…',
    stageEditorTitle: 'Editor JSON',
    stageImagesTitle: 'Imágenes del catálogo',
    stageLifecycleFullTitle: 'Ciclo de vida · BotVex API',
    stageLifecycleTitle: 'Ciclo de vida',
    stageMappedDoneTitle: 'Mapeo completado',
    stageMappingTitle: 'Mapeando con IA…',
    stageMetadataTitle: 'URLs limpias',
    stageProductivityTitle: 'Productividad',
    stageReceivingTitle: 'Recibiendo URLs finales…',
    stageUploadingTitle: 'Subiendo a BotVex Cloud…',
    stageViewApiTitle: 'Tu API lista',
    removePreviewImageAria: (name) => `Quitar ${name} del lote`,
    tapBorderToExpand: 'Toca el borde para ampliar',
    useAsBackgroundAria: (alt) => `Usar ${alt} como fondo`,
    viewInBackgroundTitle: (alt) => `Ver ${alt} como fondo`,
    viewProductAria: (name) => `Ver producto ${name}`,
    viewYourOrg: 'Abrir Organización y probar en IA',
    whyUseSearchLink: '¿Por qué usar BotVex API?',
    whyUseSearchLinkAria: 'Beneficios de BotVex API',
  },
  connectServer: {
    title: 'Conecta tu servidor',
    serverUrlLabel: 'Pega la URL de tu servidor',
    serverUrlPlaceholder: 'https://tu-servidor.com/webhook',
    serverUrlAria: 'URL de tu servidor',
    showUrlAria: 'Ver URL del servidor',
    hideUrlAria: 'Ocultar URL del servidor',
    chooseServiceLabel: 'Escoge tu servicio',
    chooseServicePlaceholder: 'Selecciona un servicio',
    chooseServiceMenuAria: 'Seleccionar servicio para sincronizar',
    allServicesSelected: 'Todos tus servicios',
    syncAllOption: 'Sincronizar todos',
    newServicesSelected: 'Nuevos servicios',
    syncNewServicesOption: 'Nuevos servicios',
    noServicesHint: 'Todavía no tienes servicios creados',
    secretKeyLabel: 'Clave de conexión',
    secretKeyAria: 'Clave de conexión del servidor',
    showSecretAria: 'Ver clave de conexión',
    hideSecretAria: 'Ocultar clave de conexión',
    copySecretAria: 'Copiar clave de conexión',
    secretHelpTrigger: '¿No sabes qué hacer? Ayuda',
    secretHelpTitle: 'Cómo conectar con tu clave de conexión',
    secretHelpCloseAria: 'Cerrar guía de clave de conexión',
    secretHelpWhyTitle: '¿Para qué sirve esta clave de conexión?',
    secretHelpWhyBody:
      'Es la contraseña privada entre tu cuenta de BotVex API y tu servidor propio. Cada vez que BotVex API envía tus productos, firma el envío con esta clave para que tu servidor confirme que los datos son auténticos y bloquee peticiones de desconocidos.',
    secretHelpVarRuleTitle: 'Qué debes configurar en tu servidor',
    secretHelpVarRuleBody:
      'En casi cualquier plataforma de servidores el proceso es el mismo: entra a las variables de entorno de tu proyecto, crea la variable con el nombre exacto de abajo y pega como valor la clave de conexión que copiaste en Conecta tu servidor.',
    secretHelpVarNameLabel: 'Nombre de la variable:',
    secretHelpExampleValueLabel: 'Ejemplo de clave de conexión:',
    secretHelpExampleValue: 'sl_whsec_ejemplo9f4a2c8b1d07e6a3c5b2f8e1a9d4c7b0',
    secretHelpExampleHint:
      '(Solo es un ejemplo de formato; tú debes pegar tu propia clave de conexión).',
    secretHelpProvidersTitle: 'Cómo hacerlo en los servidores más populares',
    secretHelpProviders: [
      {
        id: 'render',
        name: 'Render',
        steps: [
          'Abre tu Web Service en Render (puedes subir el código de Rápido y ejecutable).',
          'En Build Command deja npm install o vacío, y en Start Command escribe npm start.',
          'Entra a Environment → Environment Variables → Add Environment Variable.',
          'En Key pon SEARCHLINK_WEBHOOK_SECRET y en Value pega tu clave secreta.',
          'Guarda los cambios y espera a que Render termine el deploy en verde.',
        ],
      },
      {
        id: 'cloudflare',
        name: 'Cloudflare',
        steps: [
          'Abre tu proyecto en Cloudflare Workers o Pages desde el panel principal.',
          'Ve a Settings → Variables and Secrets → Add.',
          'Elige el tipo Secret, pon como nombre SEARCHLINK_WEBHOOK_SECRET y pega tu clave secreta.',
          'Guarda y vuelve a desplegar tu Worker para que tome el secreto activo.',
        ],
      },
      {
        id: 'railway',
        name: 'Railway / Fly.io',
        steps: [
          'Selecciona tu servicio dentro de tu proyecto y abre la pestaña Variables.',
          'Agrega una variable nueva llamada SEARCHLINK_WEBHOOK_SECRET.',
          'Pega tu clave secreta como valor y guarda; el servicio se reiniciará automático.',
        ],
      },
      {
        id: 'vercel',
        name: 'Vercel',
        steps: [
          'Entra a tu proyecto en Vercel y abre Settings → Environment Variables.',
          'En Name escribe SEARCHLINK_WEBHOOK_SECRET y en Value pega tu clave secreta.',
          'Guarda la variable y ejecuta un Redeploy para aplicarla en producción.',
        ],
      },
      {
        id: 'vps',
        name: 'VPS / Servidor propio',
        steps: [
          'En la carpeta del servidor, crea o edita el archivo .env junto a server.mjs.',
          'Agrega la línea SEARCHLINK_WEBHOOK_SECRET=tu_clave_secreta y guarda el archivo.',
          'Ejecuta npm start (o reinicia PM2/Docker) para cargar la variable en memoria.',
        ],
      },
    ],
    secretHelpFinalStepTitle: 'Último paso: pegar la URL y sincronizar',
    secretHelpFinalStepBody:
      'Cuando tu servidor esté encendido con esa variable guardada, copia su enlace webhook (por ejemplo https://tu-servidor.onrender.com/webhook), vuelve aquí, pégalo en el campo de URL, escoge qué servicios enviar y toca Sincronizar.',
    syncAction: 'Sincronizar',
    syncingAction: 'Sincronizando…',
    validationUrlRequired: 'Pega primero la URL de tu servidor.',
    validationUrlInvalid: 'Ingresa una URL válida con http:// o https://.',
    validationServiceRequired: 'Escoge un servicio, "Sincronizar todos" o "Nuevos servicios".',
    noServicesToSync: 'Todavía no tienes servicios para sincronizar.',
    authRequired: 'Inicia sesión nuevamente para sincronizar.',
    syncSuccess: (srv, prod, ms) =>
      `Sincronizado: ${srv} ${srv === 1 ? 'servicio' : 'servicios'} (${prod} ${prod === 1 ? 'producto' : 'productos'}) en ${ms} ms.`,
    syncNewServicesSuccess: (ms) =>
      `Conectado en modo Nuevos servicios en ${ms} ms. Cada nuevo servicio que crees se enviará automáticamente.`,
    syncNetworkError: 'No pudimos conectar con BotVex API para enviar la sincronización.',
    syncLiabilityConfirmText:
      'Al aceptar, confirmas que toda la responsabilidad por disponibilidad, caídas, seguridad y clientes atendidos recae únicamente sobre tu servidor bajo cualquier circunstancia.',
    disconnectAction: 'Desconectar',
    disconnectingAction: 'Desconectando…',
    disconnectConfirmPrompt:
      'Al desconectar tu servidor, se detendrán las actualizaciones automáticas y las peticiones de tus APIs volverán a procesarse directamente en BotVex API bajo los límites de tu plan actual. Para continuar, escribe:',
    disconnectConfirmPhrase: 'estoy de acuerdo',
    disconnectConfirmPlaceholder: 'estoy de acuerdo',
    disconnectConfirmInputAria: 'Escribe estoy de acuerdo para desconectar tu servidor',
    disconnectSuccess:
      'Servidor desconectado. Las peticiones ahora se procesan nuevamente en BotVex API.',
    disconnectNetworkError:
      'No pudimos conectar con BotVex API para desconectar tu servidor.',
    quickServerTitle: 'Rápido y ejecutable',
    quickServerFilesAria: 'Archivos del servidor Rápido y ejecutable',
    downloadQuickServerZipAria: 'Descargar servidor Rápido y ejecutable en ZIP',
    downloadQuickServerZipTitle: 'Descargar ZIP',
    copyQuickServerFileAria: 'Copiar código de este archivo',
    swipeHintLabel: 'Desliza',
    swipeToQuickServerAria: 'Desliza para ver el código de Rápido y ejecutable',
    backToConnectServerAria: 'Volver a Conecta tu servidor',
    testRequestAction: 'Hacer petición de prueba',
    testServerTitle: 'Prueba de servidor',
    testConsentPrompt:
      '¿Aceptas que hagamos la evaluación en una petición hacia tu servidor para traer todas las imágenes registradas?',
    testRunningLabel: 'Evaluando respuesta de tu servidor…',
    testEmptyCatalogNote:
      'Tu servidor respondió correctamente, pero todavía no tiene productos ni imágenes almacenadas.',
    testStatusLabel: 'Estado',
    testLatencyLabel: 'Latencia',
    testImagesCountLabel: 'Imágenes',
    testRetryAction: 'Volver a evaluar',
    testCloseAria: 'Cerrar prueba de servidor',
    updatesMenuAction: 'Tus actualizaciones',
    updatesTitle: 'Tus actualizaciones',
    updatesCloseAria: 'Cerrar tus actualizaciones',
    updatesBackToListAria: 'Volver a tus actualizaciones',
    updatesEmptyText: 'No tienes ninguna actualización',
    updatesCopyPayloadAria: 'Copiar texto enviado',
    updatesEditorAria: 'Editor visual de actualización enviada',
    updatesTitleManualAll: 'Sincronización de todos los servicios',
    updatesTitleManualSingle: (name) =>
      name ? `Sincronización: ${name}` : 'Sincronización de servicio',
    updatesTitleNewHandshake: 'Conexión en Nuevos servicios',
    updatesTitleServiceCreated: (name) =>
      name ? `Nuevo servicio: ${name}` : 'Nuevo servicio enviado',
    updatesTitleServiceUpdated: (name) =>
      name ? `Actualización: ${name}` : 'Servicio actualizado',
    updatesOpenItemAria: (title, date) => `Ver actualización ${title} del ${date}`,
    secretKeyMenuAction: 'Tu clave de conexión',
    secretKeyViewTitle: 'Tu clave de conexión',
    secretKeyCloseAria: 'Cerrar tu clave de conexión',
    rotateKeyAction: 'Rotar clave',
    rotatingKeyAction: 'Rotando clave…',
    rotateConfirmPrompt:
      'Al rotar tu clave de conexión, la clave actual dejará de funcionar de inmediato y aceptas que tu servidor se desconectará automáticamente para que puedas reconectarlo con la nueva clave de conexión. Para confirmar, escribe:',
    rotateConfirmInputAria: 'Escribe estoy de acuerdo para rotar tu clave de conexión',
    rotateSuccess:
      'Clave de conexión rotada. Cópiala, actualízala en tu servidor y vuelve a conectar cuando estés listo.',
    rotateNetworkError:
      'No pudimos completar la rotación de tu clave de conexión. Intenta de nuevo.',
    resyncAction: 'Reenviar sincronización',
    resyncingAction: 'Reenviando…',
    updatesTitleResync: 'Reenvío de sincronización',
    testCatalogKeyLabel: 'CATALOG_API_KEY (opcional)',
    testCatalogKeyPlaceholder: 'Solo si protegiste GET /api/catalog',
    testCatalogKeyAria: 'Clave opcional CATALOG_API_KEY para probar tu servidor',
    testShowCatalogKeyAria: 'Mostrar CATALOG_API_KEY',
    testHideCatalogKeyAria: 'Ocultar CATALOG_API_KEY',
  },
  advancedSettings: {
    title: 'Ajustes avanzados',
    confirmPromptAria: 'Confirmación de acción en ajustes avanzados',
    r2DeleteTitle: 'Borrar todas las imágenes de R2',
    r2DeleteButton: 'Borrar',
    r2DeleteConfirmText:
      'Esta acción eliminará de forma permanente todas las imágenes que publicaste y guardaste en R2. Tus enlaces actuales dejarán de cargar y esta operación se ejecuta bajo tu responsabilidad. ¿Deseas continuar?',
    clearBrowserDataTitle: 'Borrar todos los datos de navegación',
    clearBrowserDataButton: 'Confirmar',
    clearBrowserDataConfirmText:
      'Se eliminarán todos los datos locales de navegación, cookies y caché de BotVex API en este dispositivo, cerrando tu sesión actual para que debas iniciar sesión nuevamente con Google. Esta acción se realiza bajo tu responsabilidad.',
    deleteAccountTitle: 'Borrar la cuenta de Google definitivamente',
    deleteAccountButton: 'Confirmar',
    deleteAccountConfirmText:
      'Se eliminará de forma definitiva tu cuenta vinculada a Google junto con tu organización, servicios, claves e imágenes asociadas, sin posibilidad de recuperación. Esta acción se ejecuta bajo tu total responsabilidad.',
    deleteAccountPaidPlanConfirmText:
      'Al confirmar, aceptas que si eliminas tu cuenta perderás tu plan pagado activo (se cancelará tu suscripción) y, si vuelves a entrar a la plataforma, entrarás con el plan gratuito.',
    pauseAllApisTitle: 'Pausar todas las APIs activas',
    pauseAllApisButton: 'Confirmar',
    pauseAllApisConfirmText:
      'Se pausarán de inmediato todas las API Keys activas de todos tus servicios y ninguna responderá peticiones hasta que vuelvas a activarlas manualmente. Esta acción se realiza bajo tu responsabilidad.',
    r2PurgeSuccess: (count) =>
      count > 0
        ? `Se eliminaron ${count} ${count === 1 ? 'imagen' : 'imágenes'} de R2 y se limpiaron tus catálogos publicados.`
        : 'Tus catálogos e imágenes en R2 quedaron completamente limpios.',
    r2EmptyError: 'No tienes imágenes en R2.',
    noActiveApisError: 'No tienes APIs activas para pausar.',
    pauseApisSuccess: (count) =>
      count > 0
        ? `Se pausaron ${count} ${count === 1 ? 'servicio' : 'servicios'} y todas sus API Keys activas dejaron de responder.`
        : 'Todas las API Keys activas quedaron pausadas.',
    thingsYouCanDoTitle: 'Cosas que puedes hacer ahora',
    unfreezeApisSubtitle: 'Despausar tus servicios',
    unfreezeApisButton: 'Descongelar',
    unfreezeApisSuccess: (count) =>
      count > 0
        ? `Se descongelaron ${count} ${count === 1 ? 'servicio' : 'servicios'} y todas tus APIs volvieron a funcionar.`
        : 'Todas tus APIs volvieron a funcionar.',
    actionErrorFallback: 'No se pudo completar la operación. Intenta nuevamente.',
  },
  plans: {
    sectionAria: 'Planes disponibles',
    sectionTitle: 'Planes',
    pageTitleDesktop: 'Planes BotVex API',
    pageTitleMobile: 'Planes',
    pageSubtitle:
      'Capacidades diseñadas para escalar tus catálogos, APIs y herramientas de BotVex API.',
    closePageAria: 'Volver al inicio',
    perMonth: '/mes',
    getPlanLabel: 'Obtener',
    buyPlanLabel: 'Comprar',
    currentPlanLabel: 'Plan actual',
    openingCheckoutLabel: 'Abriendo pago...',
    openingPortalLabel: 'Abriendo portal...',
    manageBillingLabel: 'Gestionar facturación',
    openPortalLinkLabel: 'Abrir portal de facturación',
    sandboxBadgeLabel: 'Modo pruebas Sandbox',
    confirmTextAction: 'Confirmar',
    applyingChangeLabel: 'Aplicando...',
    cancelSubscriptionLink: 'Cancelar suscripción',
    resumePlanLink: 'Reanudar plan',
    keepCurrentPlanLink: 'Conservar plan actual',
    viewPlansLink: 'Ver planes',
    scheduledTargetBadge: (date) =>
      date ? `Programado para el ${date}` : 'Programado para el próximo ciclo',
    scheduledDowngradeBanner: (targetPlanName, date) =>
      date
        ? `Cambio a ${targetPlanName} programado para el ${date}.`
        : `Cambio a ${targetPlanName} programado para el próximo ciclo.`,
    scheduledCancelBanner: (date) =>
      date
        ? `Renovación pausada · conservas tu plan hasta el ${date}.`
        : 'Renovación pausada · volverás a Gratuito al cierre del ciclo.',
    pastDueBanner: (date) =>
      date
        ? `Pago de renovación pendiente · actualiza tu tarjeta antes del ${date}.`
        : 'Pago de renovación pendiente · actualiza tu tarjeta en el portal.',
    refundPendingBanner:
      'Solicitud de reembolso en revisión · tu cuenta regresó al Plan Gratuito mientras se resuelve.',
    upgradePreviewPrompt: (targetName, amountLabel) =>
      amountLabel
        ? `Mejora inmediata a ${targetName}: cobro prorrateado hoy de ${amountLabel}.`
        : `Mejora inmediata a ${targetName} con cobro prorrateado hoy.`,
    downgradePreviewPrompt: (currentName, targetName, date) =>
      date
        ? `Conservas ${currentName} hasta el ${date} y luego pasas a ${targetName}, manteniendo intactos tus servicios e imágenes.`
        : `Conservas ${currentName} hasta terminar tu ciclo actual y luego pasas a ${targetName} sin borrar servicios ni imágenes.`,
    restorePreviewPrompt: (planName) =>
      `Se anulará el cambio programado y conservarás tu plan ${planName} activo sin cobros adicionales hoy.`,
    cancelPromptText: (currentName, date) =>
      date
        ? `¿Pausar la renovación de ${currentName}? Mantendrás el plan hasta el ${date} y luego volverás a Gratuito conservando tus servicios e imágenes.`
        : `¿Pausar la renovación de ${currentName}? Al finalizar el ciclo volverás a Gratuito conservando tus servicios e imágenes.`,
    cancelAlreadyScheduledNotice: (date) =>
      date
        ? `La cancelación ya está programada para el ${date}.`
        : 'La cancelación al final del ciclo ya está programada.',
    changeUpgradedSuccess: (targetName) =>
      `Tu cuenta ya está activa en el plan ${targetName}.`,
    changeDowngradeScheduledSuccess: (targetName, date) =>
      date
        ? `Cambio a ${targetName} programado para el ${date}. Conservas tu plan actual hasta entonces.`
        : `Cambio a ${targetName} programado para tu próximo ciclo de cobro.`,
    changeRestoredSuccess: (planName) =>
      `Tu plan ${planName} vuelve a estar activo sin cambios pendientes.`,
    cancelScheduledSuccess: (date) =>
      date
        ? `Renovación pausada. Tu plan seguirá activo hasta el ${date}.`
        : 'Renovación pausada para el cierre de tu ciclo actual.',
    resumedSuccess: (planName) =>
      `Renovación reanudada. Tu plan ${planName} continúa activo.`,
    customerPaymentsDocLabel: 'Documentación de pagos y clientes',
    freeAlreadyNotice: 'Tu cuenta ya utiliza el plan Gratuito.',
    freeCancelViaPortalNotice:
      'Para volver al plan Gratuito al final de tu ciclo, usa "Gestionar facturación".',
    checkoutActivatedNotice: (planName) =>
      `Pago confirmado. Tu plan ${planName} ya está activo.`,
    checkoutSingleMonthActivatedNotice: (planName, date) =>
      date
        ? `Pago confirmado. Tu plan ${planName} está activo hasta el ${date} sin cobros automáticos el próximo mes.`
        : `Pago confirmado. Tu plan ${planName} está activo por este mes sin cobros automáticos al finalizar el ciclo.`,
    autoRenewPromptText: (planName) =>
      `¿Quieres que se hagan cobros automáticos mensuales a tu cuenta al contratar ${planName}?`,
    autoRenewAcceptLabel: 'Sí, cobros automáticos',
    autoRenewSingleMonthLabel: 'No, solo este mes',
    checkoutVerifyingNotice: 'Confirmando pago y activando tu plan...',
    sandboxNotConfiguredNotice: () =>
      'Los pagos en línea para este plan aún no están configurados en el servidor. Completa las variables de Creem e inténtalo nuevamente.',
    getPlanPendingNotice: (planName) =>
      `El checkout de Creem para ${planName} está temporalmente no disponible. Verifica la configuración del plan e inténtalo nuevamente.`,
    scrollPrevAria: 'Ver planes anteriores',
    scrollNextAria: 'Ver siguientes planes',
    docsSectionAria: 'Documentación de suscripciones y planes',
    subscriptionsDocLabel: 'Documentación de suscripciones',
    backToPlansLabel: 'Volver a planes',
    planDetailsAria: 'Detalles del plan',
    viewPlanSpecsDoc: 'Ver documentación técnica de este plan',
    planDocLabels: {
      free: 'Documentación de plan gratuito',
      plus: 'Documentación de plan Plus',
      plusMax: 'Documentación de plan Plus+',
      pro: 'Documentación de plan Pro',
      proMax: 'Documentación de plan Pro+',
    },
    free: {
      cardAria: 'Plan Gratuito',
      name: 'Gratuito',
      subtitle: 'Ideal para probar BotVex API y publicar tu primer catálogo',
      price: '$0',
      features: [
        '20 imágenes totales en tu cuenta',
        'Hasta 3 servicios y APIs activos',
        '1,000 peticiones/mes en BotVex API',
        'Límites: 20/min · 150/h · 400/día',
        'Anti-ráfagas hasta 8 req/s (12 en 3s)',
        '2 ediciones de imagen de prueba/mes',
        'Mi tienda, API Key y exportación JSON/ZIP',
        'Banco público: 1 búsqueda cada 3 min',
        'BotVex Asistente: 5 consultas/día',
      ],
    },
    plus: {
      cardAria: 'Plan Plus',
      name: 'Plus',
      subtitle: 'Para proyectos en marcha en nuestros servidores o en tu servidor',
      price: '$9',
      features: [
        '80 imágenes totales en tu cuenta',
        'Hasta 5 servicios y APIs activos',
        '8,000 peticiones/mes en BotVex API',
        'Límites: 60/min · 600/h · 2,000/día',
        'Anti-ráfagas hasta 15 req/s (25 en 3s)',
        '12 ediciones de imagen/mes (2/día)',
        'Conecta tu servidor incluido (peticiones ilimitadas + sync)',
        'Modo Agencia, Mi tienda y seguridad rápida HMAC',
        'Banco público: 8 búsquedas/min',
        'BotVex Asistente: 20 consultas/día',
        'Exportación PDF de tráfico, JSON y ZIP completo',
      ],
    },
    plusMax: {
      cardAria: 'Plan Plus+',
      name: 'Plus+',
      subtitle: 'Ideal para catálogos activos con consultas diarias en la nube o tu servidor',
      price: '$15',
      features: [
        '160 imágenes totales en tu cuenta',
        'Hasta 10 servicios y APIs activos',
        '25,000 peticiones/mes en BotVex API',
        'Límites: 120/min · 1,500/h · 5,000/día',
        'Anti-ráfagas hasta 25 req/s (40 en 3s)',
        '30 ediciones de imagen/mes (5/día)',
        'Conecta tu servidor incluido (peticiones ilimitadas + sync)',
        'Modo Agencia, Mi tienda y seguridad rápida HMAC',
        'Banco público: 15 búsquedas/min',
        'BotVex Asistente: 50 consultas/día',
        'Exportación PDF de tráfico, JSON y ZIP completo',
      ],
    },
    pro: {
      cardAria: 'Plan Pro',
      name: 'Pro',
      subtitle: 'Ideal para negocios con tráfico constante y catálogos amplios',
      price: '$29',
      features: [
        '350 imágenes totales en tu cuenta',
        'Hasta 20 servicios y APIs activos',
        '75,000 peticiones/mes en BotVex API',
        'Límites: 200/min · 3,000/h · 12,000/día',
        'Anti-ráfagas hasta 40 req/s (65 en 3s)',
        '75 ediciones de imagen/mes (10/día)',
        'Conecta tu servidor incluido (peticiones ilimitadas + sync)',
        'Modo Agencia, Mi tienda y seguridad rápida HMAC',
        'Banco público: 20 búsquedas/min',
        'BotVex Asistente: 120 consultas/día',
        'Exportación PDF de tráfico, JSON y ZIP completo',
      ],
    },
    proMax: {
      cardAria: 'Plan Pro+',
      name: 'Pro+',
      subtitle: 'Máxima capacidad para operación continua y agencias',
      price: '$49',
      features: [
        '600 imágenes totales en tu cuenta',
        'Hasta 50 servicios y APIs activos',
        '150,000 peticiones/mes en BotVex API',
        'Límites: 300/min · 6,000/h · 25,000/día',
        'Anti-ráfagas hasta 60 req/s (100 en 3s)',
        '150 ediciones de imagen/mes (20/día)',
        'Conecta tu servidor incluido (peticiones ilimitadas + sync)',
        'Modo Agencia, Mi tienda y seguridad rápida HMAC',
        'Banco público: 30 búsquedas/min',
        'BotVex Asistente: 250 consultas/día',
        'Exportación PDF de tráfico, JSON y ZIP completo',
      ],
    },
  },
  notifications: {
    title: 'Notificaciones',
    emptyTitle: 'Sin notificaciones por ahora',
    emptyDesc:
      'Aquí recibirás los avisos oficiales sobre tus servicios, tráfico, ediciones y novedades de BotVex API.',
    itemMenuAria: 'Opciones de la notificación',
    markUnread: 'Marcar como no leído',
    deleteItem: 'Eliminar notificación',
    backToListAria: 'Volver a Notificaciones',
    closeAria: 'Cerrar Notificaciones',
    viewRelatedLink: 'Ver documentación relacionada',
    defaultServiceName: 'tu servicio',
    welcomeTitle: '¡Bienvenido a BotVex API!',
    welcomeBody:
      'Nos alegra tenerte aquí. Puedes convertir tus catálogos en endpoints listos para cualquier IA o bot en segundos. En este espacio recibirás avisos claros sobre tus servicios, tráfico y mejoras. Recuerda que siempre puedes consultar nuestras Políticas de Privacidad en Documentaciones.',
    serviceFirstTitle: (name) => `¡Felicidades por tu primer servicio (${name})!`,
    serviceFirstBody: (name, count) =>
      `Tu primer servicio «${name}» quedó listo con ${count} producto${count === 1 ? '' : 's'} y su API ya está activa para recibir consultas.`,
    serviceCreatedTitle: (name) => `Nuevo servicio creado: ${name}`,
    serviceCreatedBody: (name, count) =>
      `El servicio «${name}» se creó correctamente con ${count} producto${count === 1 ? '' : 's'} mapeado${count === 1 ? '' : 's'} y su endpoint ya está disponible.`,
    serviceUpdatedTitle: (name) => `Servicio actualizado: ${name}`,
    serviceUpdatedBody: (name, added, total) =>
      `Se agregaron ${added} producto${added === 1 ? '' : 's'} nuevo${added === 1 ? '' : 's'} a «${name}» (total: ${total}). Tu endpoint y API Key siguen iguales.`,
    serviceRejectedTitle: 'No pudimos aprobar tu nuevo servicio',
    serviceRejectedBody: (reason) =>
      reason?.trim()
        ? `El catálogo no pudo publicarse porque incumple nuestras políticas de contenido (${reason.trim()}). Si subiste otras imágenes junto a él, el lote se canceló por seguridad.`
        : 'El catálogo no pudo publicarse porque se detectó contenido no permitido por nuestras políticas de uso.',
    serviceErrorTitle: 'No pudimos completar tu servicio en este momento',
    serviceErrorBody:
      'Ocurrió un inconveniente temporal en nuestra plataforma y tus imágenes fueron protegidas sin publicarse a medias. Disculpa las molestias, estamos mejorando BotVex API para ti. Intenta de nuevo en unos instantes.',
    imageEditSuccessTitle: (prod) => `Imagen actualizada: ${prod}`,
    imageEditSuccessBody: (prod, srv) =>
      `La nueva imagen de «${prod}» en ${srv} ya se comprimió, guardó y mapeó correctamente.`,
    imageEditRejectedTitle: (prod) => `Edición rechazada en «${prod}»`,
    imageEditRejectedBody: (prod, reason) =>
      reason?.trim()
        ? `La nueva imagen para «${prod}» fue rechazada porque no cumple nuestras políticas (${reason.trim()}). Conservamos tu imagen anterior sin cambios.`
        : `La nueva imagen para «${prod}» fue rechazada por nuestras políticas de contenido. Conservamos tu imagen anterior intacta.`,
    imageEditErrorTitle: (prod) => `No se pudo editar «${prod}»`,
    imageEditErrorBody: (prod) =>
      `Hubo un problema temporal en nuestra plataforma al procesar «${prod}». Tu imagen anterior sigue intacta y segura. Disculpa las molestias, seguimos mejorando el servicio.`,
    trafficFirstRequestTitle: (srv) => `Primera petición recibida en ${srv}`,
    trafficFirstRequestBody: (srv) =>
      `¡Enhorabuena! El servicio «${srv}» acaba de recibir su primera petición real a través de la API.`,
    trafficLimitHourTitle: (srv) => `Límite por hora alcanzado en ${srv}`,
    trafficLimitHourBody: (srv, limit) =>
      limit
        ? `Tu servicio «${srv}» alcanzó su tope configurado de ${limit.toLocaleString()} peticiones por hora. El tráfico se reanudará automáticamente en la siguiente hora.`
        : `Tu servicio «${srv}» alcanzó su tope de peticiones por hora. El acceso volverá automáticamente al iniciar la próxima hora.`,
    trafficLimitDayTitle: (srv) => `Límite diario alcanzado en ${srv}`,
    trafficLimitDayBody: (srv, limit) =>
      limit
        ? `Tu servicio «${srv}» llegó al máximo de ${limit.toLocaleString()} peticiones diarias. Se restablecerá automáticamente mañana.`
        : `Tu servicio «${srv}» llegó al máximo de peticiones del día. Se restablecerá automáticamente mañana.`,
    trafficLimitMonthTitle: (srv) => `Tope final del plan alcanzado en ${srv}`,
    trafficLimitMonthBody: (srv, limit) =>
      limit
        ? `Tu cuenta alcanzó el tope final mensual de ${limit.toLocaleString()} peticiones mientras «${srv}» recibía tráfico. Puedes ampliar tu plan o conectar tu propio servidor para continuar sin límites.`
        : `Tu cuenta alcanzó el tope final mensual de peticiones de tu plan en «${srv}». Puedes conectar tu propio servidor o ampliar tu plan cuando lo necesites.`,
    trafficQuickSecurityTitle: (srv) => `Seguridad rápida activada en ${srv}`,
    trafficQuickSecurityBody: (srv) =>
      `Tu servidor validó correctamente su primera firma HMAC-SHA256 en «${srv}». Desde ahora solo se aceptarán peticiones firmadas con tu clave secreta.`,
    trafficBurstDetectedTitle: (srv) => `Ráfaga detectada y frenada en ${srv}`,
    trafficBurstDetectedBody: (srv) =>
      `El bloqueo anti-ráfagas detectó peticiones masivas o repetitivas hacia «${srv}». El servidor decidió frenarlas de inmediato para proteger tu servicio; estamos observando si el remitente insiste o se detiene.`,
    trafficBurstPersistedTitle: (srv) => `Bloqueo estricto aplicado en ${srv}`,
    trafficBurstPersistedBody: (srv, secs) =>
      `El origen de la ráfaga en «${srv}» insistió tras la primera advertencia. Como medida automática, el servidor activó un bloqueo temporal de ${secs} segundos para proteger tu cuota.`,
    trafficBurstStoppedTitle: (srv) => `Ráfaga controlada con éxito en ${srv}`,
    trafficBurstStoppedBody: (srv) =>
      `Tras la pausa preventiva aplicada en «${srv}», el origen de las peticiones se detuvo y el tráfico volvió a la normalidad sin necesidad de un bloqueo prolongado.`,
    serverConnectedTitle: 'Servidor propio conectado correctamente',
    serverConnectedBody: (servicesCount, productsCount) =>
      `Tu servidor quedó conectado a BotVex API y sincronizó ${servicesCount} servicio${servicesCount === 1 ? '' : 's'} con ${productsCount} producto${productsCount === 1 ? '' : 's'}.`,
    serverUpdatedTitle: 'Actualización enviada a tu servidor',
    serverUpdatedBody: (serviceName, servicesCount, productsCount) =>
      serviceName
        ? `Enviamos la actualización de «${serviceName}» a tu servidor (${servicesCount} servicio${servicesCount === 1 ? '' : 's'}, ${productsCount} producto${productsCount === 1 ? '' : 's'}).`
        : `Tu servidor recibió una actualización completa con ${servicesCount} servicio${servicesCount === 1 ? '' : 's'} y ${productsCount} producto${productsCount === 1 ? '' : 's'}.`,
    freePlanLabel: 'Gratuito',
    billingPlanActivatedTitle: (planName) => `Plan ${planName} activo`,
    billingPlanActivatedBody: (planName, previousPlanName) =>
      previousPlanName && previousPlanName !== planName
        ? `Tu suscripción cambió de ${previousPlanName} a ${planName}. Todas tus cuotas y herramientas de este nivel ya están activas.`
        : `Tu suscripción al plan ${planName} quedó confirmada y activa en tu cuenta.`,
    billingDowngradeScheduledTitle: (planName) => `Cambio a ${planName} programado`,
    billingDowngradeScheduledBody: (currentPlanName, nextPlanName, effectiveDate) =>
      effectiveDate
        ? `Conservas tu plan ${currentPlanName} completo hasta el ${effectiveDate}. Al iniciar el siguiente ciclo pasarás a ${nextPlanName} sin apagar ni eliminar tus servicios o imágenes existentes.`
        : `Conservas tu plan ${currentPlanName} hasta el final del ciclo actual y luego pasarás a ${nextPlanName}, manteniendo intactos tus servicios e imágenes existentes.`,
    billingCancelScheduledTitle: 'Renovación automática pausada',
    billingCancelScheduledBody: (currentPlanName, effectiveDate) =>
      effectiveDate
        ? `Tu plan ${currentPlanName} seguirá activo hasta el ${effectiveDate}. Después volverás al plan Gratuito conservando tus servicios e imágenes actuales.`
        : `Tu plan ${currentPlanName} seguirá activo hasta finalizar el periodo ya abonado y luego volverás al plan Gratuito sin perder tus servicios ni tus imágenes.`,
    billingPaymentFailedTitle: 'No pudimos cobrar la renovación',
    billingPaymentFailedBody: (planName, graceUntil) =>
      graceUntil
        ? `El cobro de renovación para ${planName} falló. Actualiza tu método de pago antes del ${graceUntil} para evitar que la cuenta vuelva al plan Gratuito.`
        : `El cobro de renovación para ${planName} falló. Actualiza tu tarjeta desde facturación para mantener activo tu plan.`,
    billingPlanExpiredTitle: 'Plan ajustado al nivel Gratuito',
    billingPlanExpiredBody: (previousPlanName) =>
      previousPlanName
        ? `Tu ciclo de ${previousPlanName} finalizó y tu cuenta volvió al plan Gratuito. Tus servicios e imágenes ya guardados siguen activos bajo las cuotas gratuitas.`
        : `Tu suscripción finalizó y tu cuenta volvió al plan Gratuito. Tus servicios e imágenes actuales siguen intactos bajo las cuotas gratuitas.`,
    billingRefundRequestedTitle: 'Solicitud de reembolso recibida',
    billingRefundRequestedBody: (previousPlanName) =>
      previousPlanName
        ? `Registramos tu solicitud de reembolso para ${previousPlanName}. Mientras se revisa, tu cuenta regresó de inmediato al plan Gratuito conservando tus servicios e imágenes.`
        : `Registramos tu solicitud de reembolso. Mientras se revisa, tu cuenta regresó de inmediato al plan Gratuito conservando tus servicios e imágenes.`,
    billingRefundProcessedTitle: 'Reembolso aprobado',
    billingRefundProcessedBody: (previousPlanName) =>
      previousPlanName
        ? `Tu reembolso de ${previousPlanName} fue procesado. Tu cuenta regresó al plan Gratuito conservando tus servicios e imágenes existentes.`
        : `Tu reembolso fue procesado y tu cuenta regresó al plan Gratuito conservando tus servicios e imágenes existentes.`,
  },
  welcomeSurvey: {
    dialogAria: 'Encuesta de bienvenida',
    stepProgress: (step, total) => `${step} de ${total}`,
    backLabel: 'Atrás',
    savingLabel: 'Guardando...',
    saveErrorNotice: 'No se pudo guardar tu respuesta. Intenta tocar la opción de nuevo.',
    thanksMessage: 'Gracias por tu tiempo',
    questions: {
      role: {
        title: '¿Cómo te representas?',
        subtitle: 'Elige el perfil que mejor describe tu trabajo hoy.',
        options: {
          agency: { label: 'Agencia', hint: 'Automatización y clientes' },
          founder: { label: 'Fundador', hint: 'Dueño de tienda o marca' },
          entrepreneur: { label: 'Emprendedor', hint: 'Proyecto independiente' },
          developer: { label: 'Desarrollador', hint: 'Integraciones y APIs' },
        },
      },
      size: {
        title: '¿Qué tan grande es tu agencia o negocio?',
        subtitle: 'Queremos entender el tamaño actual de tu operación.',
        options: {
          solo: { label: 'Solo yo', hint: '1 persona' },
          small_team: { label: 'Equipo pequeño', hint: '2 a 10 personas' },
          growing_team: { label: 'En crecimiento', hint: '11 a 50 personas' },
          enterprise: { label: 'Empresa grande', hint: 'Más de 50 personas' },
        },
      },
      source: {
        title: '¿Por qué supiste de nuestra plataforma?',
        subtitle: 'Selecciona el canal principal por el que nos encontraste.',
        options: {
          search: { label: 'Google o buscador', hint: '' },
          social: { label: 'Redes sociales', hint: '' },
          video: { label: 'YouTube o tutorial', hint: '' },
          referral: { label: 'Recomendación', hint: '' },
        },
      },
      goal: {
        title: '¿Qué quieres lograr primero?',
        subtitle: 'Tu objetivo inicial dentro de la plataforma.',
        options: {
          bot_catalog: { label: 'Catálogo para bots', hint: 'Conectar productos vía API' },
          automation: { label: 'Automatizar con IA', hint: 'Conectar n8n, Make o agentes' },
          agency_mode: { label: 'Modo Agencia', hint: 'Administrar clientes' },
          optimize_images: { label: 'Optimizar imágenes', hint: 'Extraer y comprimir WebP' },
        },
      },
    },
  },
};

const EN_DICTIONARY: TranslationDictionary = {
  common: {
    accept: 'Accept',
    cancel: 'Cancel',
    close: 'Close',
    continueBtn: 'Continue',
    copied: 'Copied',
    copiedFem: 'Copied',
    copy: 'Copy',
    edit: 'Edit',
    generalCategory: 'General',
    loading: 'Loading',
    bootSyncError: 'We could not confirm your account right now. Retry to continue.',
    retry: 'Retry',
    nextBtn: 'Next',
    productFallback: 'Product',
    skip: 'Skip',
    userFallback: 'User',
    notFoundTitle: 'Page not found',
    forbiddenTitle: 'Access denied',
    suspendedTitle: 'Service suspended',
    backHome: 'Back to home',
    serviceReviewHeading: 'Under review by Search Link Corp',
    serviceReviewBody:
      'This page is temporarily suspended while the Search Link Corp team completes scheduled maintenance and adjustments. Please check back later.',
    serviceReviewSafeNotice:
      'Your account data, images, APIs, and configurations remain completely safe and intact.',
  },
  app: {
    uploadImagesAria: 'Upload images from your device',
    uploadImagesTitle: 'Upload images from your device',
    pasteUrlFormAria: 'Paste website URL',
    urlPlaceholder: 'Paste your website URL here...',
    urlInputAria: 'Your website URL',
    extractingAria: 'Extracting images',
    clearUrlAria: 'Clear URL',
    expandBelowShowcaseAria: 'Show productivity examples, plans, and documentation',
    collapseBelowShowcaseAria: 'Hide productivity examples, plans, and documentation',
    extractEmptyError: 'We could not find any valid images on that web address.',
    extractNetworkError:
      'Could not connect to that webpage. Check the URL and try again.',
    freePlanLimitNotice: (max) =>
      `Free plan: the first ${max} ${max === 1 ? 'image' : 'images'} will be processed.`,
    freeRemainingNotice: (remaining, total) =>
      `Free plan: ${remaining} of ${total} images remaining.`,
    freeImageQuotaExceededError:
      'You have reached the 20-image limit for the free plan.',
    freeServiceLimitExceededError:
      'You have reached the 3-active-services limit for the free plan.',
    plusPlanLimitNotice: (max) =>
      `Plus plan: the first ${max} ${max === 1 ? 'image' : 'images'} will be processed.`,
    plusRemainingNotice: (remaining, total) =>
      `Plus plan: ${remaining} of ${total} active images remaining.`,
    plusImageQuotaExceededError:
      'You have reached the 80-active-images limit for the Plus plan.',
    plusServiceLimitExceededError:
      'You have reached the 5-active-services limit for the Plus plan.',
    plusMaxPlanLimitNotice: (max) =>
      `Plus+ plan: the first ${max} ${max === 1 ? 'image' : 'images'} will be processed.`,
    plusMaxRemainingNotice: (remaining, total) =>
      `Plus+ plan: ${remaining} of ${total} active images remaining.`,
    plusMaxImageQuotaExceededError:
      'You have reached the 160-active-images limit for the Plus+ plan.',
    plusMaxServiceLimitExceededError:
      'You have reached the 10-active-services limit for the Plus+ plan.',
    proPlanLimitNotice: (max) =>
      `Pro plan: the first ${max} ${max === 1 ? 'image' : 'images'} will be processed.`,
    proRemainingNotice: (remaining, total) =>
      `Pro plan: ${remaining} of ${total} active images remaining.`,
    proImageQuotaExceededError:
      'You have reached the 350-active-images limit for the Pro plan.',
    proServiceLimitExceededError:
      'You have reached the 20-active-services limit for the Pro plan.',
    proMaxPlanLimitNotice: (max) =>
      `Pro+ plan: the first ${max} ${max === 1 ? 'image' : 'images'} will be processed.`,
    proMaxRemainingNotice: (remaining, total) =>
      `Pro+ plan: ${remaining} of ${total} active images remaining.`,
    proMaxImageQuotaExceededError:
      'You have reached the 600-active-images limit for the Pro+ plan.',
    proMaxServiceLimitExceededError:
      'You have reached the 50-active-services limit for the Pro+ plan.',
    guestExtractOnlyNotice:
      'You are not signed in, you can only test this method.',
    guestIpBlockedError: 'Your IP has been blocked. Sign in.',
    adminExtractOnlyNotice: (count) =>
      `Admin test mode: ${count} image${count === 1 ? '' : 's'} extracted from domain (stopped after extraction, no compression or AI mapping).`,
    domainImagesLoadingStatus: (loaded, total) =>
      `Loading images (${loaded}/${total})... You can continue once all images finish loading.`,
    domainRightsPromptQuestion:
      'By confirming, you agree that you own these images or hold a valid license and permission to use them, under your sole responsibility and not BotVex API’s.',
    domainRightsPromptAccept: 'Accept',
    domainRightsPromptConfirm: 'Confirm',
    storageFirstDocLink: 'Catalog Extraction',
    domainPromptQuestion:
      "If you'd like, you can stop here and upload from storage.",
    domainPromptCancel: 'Cancel',
    domainPromptContinue: 'Continue',
    savedCatalogPromptQuestion: 'Are you sure you want to use the catalog images?',
    savedCatalogPromptAccept: 'Accept',
    serviceDestinationPromptQuestion: 'Where do you want to host this service?',
    serviceDestinationNewOption: 'New',
    serviceDestinationChange: 'Change',
    serviceDestinationConfirmNew:
      'Confirm creating a new service with these images?',
    serviceDestinationConfirmExisting: (name) =>
      `Confirm adding these images to "${name}"?`,
    compressionFormatPromptQuestion:
      'Which format do you want to compress the images into?',
    compressionFormatWebpOption: 'WebP (Web)',
    compressionFormatJpgOption: 'JPG (WhatsApp)',
    noSavedCatalogImagesError: 'No saved images found.',
    savedCatalogAuthRequiredError: 'Sign in with Google to process your catalog.',
    invalidImageFilesError: 'Please select valid image files.',
    uploadImageError: 'Failed to upload image.',
    mapImageError: 'Failed to render and map image with AI.',
    serviceDefaultPrefix: (name) => `${name} Service`,
    coreSavedNotice: 'Service & API saved to BotVex API.',
    coreUpdatedNotice: 'Service updated with your new products.',
    imageFallbackAlt: (index) => `Image ${index}`,
    openAccountMenuAria: (name) => `Open account menu (${name})`,
    openAuthAria: 'Open account sign in',
    openAuthTitle: 'Create account or sign in',
    imageUploadAria: (status, alt) =>
      status === 'pending'
        ? `Queued to save ${alt}`
        : status === 'uploading'
          ? `Saving ${alt} to cloud`
          : status === 'done'
            ? `${alt} saved`
            : `Failed to save ${alt}`,
    receiveStatusAria: (status, alt) =>
      status === 'waiting'
        ? `Receiving URL for ${alt}`
        : status === 'received'
          ? `URL received for ${alt}`
          : `Failed to receive ${alt}`,
    compressionStatusAria: (status, alt) =>
      status === 'rendering'
        ? `Rendering ${alt}`
        : status === 'compressing'
          ? `Compressing ${alt}`
          : status === 'done'
            ? `${alt} compressed`
            : `Failed to compress ${alt}`,
    blockedDomainPolicyError: 'This domain violates our content policies',
    pauseStorageError:
      'Image uploads from storage are temporarily suspended.',
    pauseUrlError:
      'URL image extraction is temporarily suspended.',
    pauseBothServicesError:
      'Services are temporarily suspended. Please try again later.',
  },
  imageBank: {
    openAria: 'Search image bank',
    openTitle: 'Search images',
    brandTitle: 'BotVex Pexels',
    publicBankNotice:
      'This service uses the Pexels and Pixabay public image banks. By using these images, you agree they belong neither to us (BotVex API) nor to you, and belong to those public banks with permission to use:',
    publicBankLinkLabel: 'pexels.com',
    publicBankSecondLinkLabel: 'pixabay.com',
    savedAria: 'View saved images',
    savedTitle: 'Saved',
    savedFullTitle: 'Saved',
    closeSavedAria: 'Close Saved',
    savedEmptyHint: 'Images you save for your catalogs will appear here.',
    placeholder: 'Describe the image you are looking for...',
    inputAria: 'Description of the image you are looking for',
    clearQueryAria: 'Clear search',
    closeAria: 'Close image search',
    panelAria: 'Image search',
    searchingAria: 'Searching images',
    noResultsNotice: 'No images found for that query. Try a different description.',
    searchErrorFallback: 'Unable to complete public image bank search.',
    saveImageAria: (alt) => `Save ${alt}`,
    unsaveImageAria: (alt) => `Remove from Saved: ${alt}`,
    removeSavedAria: (alt) => `Remove from Saved: ${alt}`,
    cooldownNotice: (waitText) =>
      `Do not overload external servers. Wait ${waitText}`,
    turnstileTitle: 'Quick human check',
    turnstileGuestHint: 'Confirm you are human to protect the public image bank.',
    turnstileUserHint: 'Your signed-in account will only see this check once every 24 hours.',
    turnstileLoadingLabel: 'Loading verification…',
    turnstileVerifyingLabel: 'Checking…',
    turnstileBotDetectedError: 'We could not confirm human verification. Please try again.',
    turnstileRetryButton: 'Retry check',
    turnstileCancelButton: 'Cancel',
  },
  examples: {
    sectionAria: 'Automation examples',
    sectionTitle: 'Automation examples',
    sectionSubtitle: 'How BotVex API works across different messaging platforms',
    cardAria: (platformLabel) => `${platformLabel} example`,
    visitorName: 'Visitor',
    items: {
      whatsapp: {
        bottomLabel: 'WhatsApp · Chatbots',
        accountType: 'Enterprise',
        headerSubline: 'Automated catalog',
        userGreeting: 'Hi',
        botGreeting: 'Hello! How are you? What are you looking for today?',
        userRequest: 'I want to see the white footwear catalog',
        botResultText: 'Here are the matching items in our catalog.',
        products: [
          { name: 'Veloce Court', subtitle: 'White leather' },
          { name: 'Veloce Runner', subtitle: 'Ivory knit' },
        ],
      },
      telegram: {
        bottomLabel: 'Telegram · Bots',
        accountType: 'Official Bot',
        headerSubline: 'Digital dealership',
        userGreeting: 'Hi, looking for cars',
        botGreeting: 'Welcome! Do you prefer an electric sedan or an SUV?',
        userRequest: 'Show me what is available today',
        botResultText: 'These two models are ready for delivery.',
        products: [
          { name: 'Apex Air EV', subtitle: 'Electric sedan' },
          { name: 'Apex Terra', subtitle: 'Hybrid SUV' },
        ],
      },
      instagram: {
        bottomLabel: 'Instagram · DM Bot',
        accountType: 'Shop',
        headerSubline: 'Automated DM replies',
        userGreeting: 'Hi, loved your reel',
        botGreeting: 'Thanks! Which accessory would you like to check?',
        userRequest: 'Watches and sunglasses for a gift',
        botResultText: 'Here are our seasonal favorites.',
        products: [
          { name: 'Chrono Leather', subtitle: 'Classic edition' },
          { name: 'Tortoise Shades', subtitle: 'UV400 filter' },
        ],
      },
      messenger: {
        bottomLabel: 'Messenger · Meta Bot',
        accountType: 'Home',
        headerSubline: 'Space advisor',
        userGreeting: 'Hi there, saw your ad',
        botGreeting: 'Hello! Which room are you shopping for?',
        userRequest: 'Something minimal for the living room',
        botResultText: 'These two pieces pair effortlessly together.',
        products: [
          { name: 'Oak Chair', subtitle: 'Beige fabric' },
          { name: 'Potted Monstera', subtitle: 'Matte ceramic' },
        ],
      },
      web: {
        bottomLabel: 'Web Chat · Storefront',
        accountType: 'Web Widget',
        headerSubline: 'Online menu',
        userGreeting: 'Hi, what do you recommend?',
        botGreeting: 'Hello! Everything is made fresh. What are you craving?',
        userRequest: 'Something quick for dinner tonight',
        botResultText: 'Our two most popular dishes tonight.',
        products: [
          { name: 'Brioche Burger', subtitle: 'Aged cheddar' },
          { name: 'Margherita Pizza', subtitle: 'Sourdough crust' },
        ],
      },
      discord: {
        bottomLabel: 'Discord · Bot API',
        accountType: 'APP',
        headerSubline: '#hardware-store',
        userGreeting: 'Hi, building a dark setup',
        botGreeting: 'Hey! Looking for audio gear or peripherals?',
        userRequest: 'Show me keyboard and headphones',
        botResultText: 'Both in stock for same-day shipping.',
        products: [
          { name: 'Pulse Audio Pro', subtitle: 'Matte black' },
          { name: '65% Keyboard', subtitle: 'Amber aluminum' },
        ],
      },
      slack: {
        bottomLabel: 'Slack · B2B App',
        accountType: 'Enterprise',
        headerSubline: '#office-procurement',
        userGreeting: 'Hi, refreshing our office',
        botGreeting: 'Happy to help. Which equipment should we quote?',
        userRequest: 'Ergonomic chairs and mugs',
        botResultText: 'Corporate catalog ready for your order.',
        products: [
          { name: 'Mesh Pro Chair', subtitle: 'B2B aluminum' },
          { name: 'Ceramic Set', subtitle: 'Office pack' },
        ],
      },
      line: {
        bottomLabel: 'LINE · Official Account',
        accountType: 'Official',
        headerSubline: 'Skincare assistant',
        userGreeting: 'Hi, looking for skincare',
        botGreeting: 'Hello! Interested in a serum or fragrance?',
        userRequest: 'Show me both please',
        botResultText: 'Here are our top-rated formulas.',
        products: [
          { name: 'Amber Serum', subtitle: 'Night repair' },
          { name: 'Botanical Scent', subtitle: 'Warm notes' },
        ],
      },
    },
  },
  menu: {
    account: 'Account',
    accountCreatedOn: (date) => `Created on ${date}`,
    accountMenuAria: 'Account menu',
    accountOptionsAria: 'Account options',
    backToMenuAria: 'Back to menu',
    backToOrgAria: 'Back to Organization',
    closeAccountModalAria: 'Close Google Account modal',
    closeMenuAria: 'Close menu',
    closeOrgAria: 'Close Organization',
    closeStoreAria: 'Close My store',
    confirmSignOutAria: 'Confirm sign out',
    confirmSignOutDescDesktop:
      'Your organization and saved services will remain safely stored until you return.',
    confirmSignOutDescMobile:
      'Your organization and services will remain safely saved.',
    confirmSignOutTitle: 'Sign out now?',
    createdAtLabel: 'Account created',
    dateUnavailable: 'Date unavailable',
    googleAccount: 'Google Account',
    googleAccountDetailsAria: 'Google Account details',
    googleAccountLabel: 'Email address',
    language: 'Language',
    languageAutoDetectedNote: () =>
      'Global default platform language (English).',
    languageLocalStorageHint:
      'Your manual selection is saved locally on this device.',
    languageManualSavedNote: 'Language manually selected.',
    languageOptionsAria: 'Available languages',
    languageSectionPrompt:
      'Choose the language for the entire interface and BotVex AI.',
    languagesTitle: 'Available languages',
    myStore: 'My store',
    organization: 'Organization',
    quota: 'Quota',
    instructions: 'Instructions',
    signOut: 'Sign out',
    signOutError: 'Could not sign out. Please try again.',
    usernameLabel: 'Name',
    documentation: 'Documentation',
    companyDocumentation: 'Search Link Core — Official Company',
    privacyAndUse: 'Privacy and Usage Policies',
    termsAndConditions: 'Terms and Conditions',
    contentPolicies: 'Content Policies',
    cookiePolicies: 'Cookie Policies',
    refundPolicies: 'Refund Policy',
    agencyMode: 'Agency Mode',
    agencyModeGuide: 'Things to Keep in Mind in Agency Mode',
    agencyModeLiability: 'Agency Mode Liability and Intellectual Property',
    intellectualPropertyAndLiability: 'Intellectual Property and Liability',
    trafficDocumentation: 'Traffic documentation',
    imageEditDocumentation: 'Image editing documentation',
    subscriptionsDocumentation: 'Subscriptions documentation',
    customerPaymentsDocumentation: 'Customer & Payments Documentation',
    extractionDocumentation: 'Catalog Extraction',
    implementationDocumentation: 'Implementation Manual (No-Code & API)',
    cloudApiDocumentation: 'Cloud API Documentation',
    contactUs: 'Contact us',
    comingSoon: 'Coming soon',
    connectServer: 'Connect your server',
    closeConnectServerAria: 'Close Connect your server',
    notifications: 'Notifications',
    closeNotificationsAria: 'Close Notifications',
    notificationsUnreadBadgeAria: (count) =>
      `${count} pending notification${count === 1 ? '' : 's'}`,
    goToAdvancedSettings: 'Go to advanced settings',
    advancedSettings: 'Advanced settings',
    backToGoogleAccountAria: 'Back to Google Account',
    closeAdvancedSettingsAria: 'Close Advanced settings',
    plans: 'Plans',
    connectServerPremiumNotice: 'Connect your server is a premium feature.',
    syncSecret: 'Secret key',
    closeSyncSecretAria: 'Close Secret key',
    syncSecretPremiumNotice:
      'Secret key is a premium feature available from the Plus plan.',
    cloudApiPremiumNotice:
      'Cloud API is a premium feature available from the Plus plan.',
    premiumFeatureIconAria: 'Premium feature',
    paidAccountCrownAria: 'Paid plan account',
  },
  syncSecret: {
    title: 'Secret key',
    closeAria: 'Close Secret key',
    fieldLabel: 'Sync secret key',
    fieldAria: 'Sync secret key',
    showAria: 'Show secret key',
    hideAria: 'Hide secret key',
    copyAria: 'Copy secret key',
    moreInfoLink: 'More information',
    helpTitle: 'About your secret key',
    helpBackAria: 'Back to Secret key',
    helpCloseAria: 'Close secret key information',
    rotateAction: 'Rotate key',
    rotatingAction: 'Rotating key…',
    rotateConfirmPrompt:
      'Rotating your secret key immediately invalidates the previous key, and you must update it on any server using it for automatic recovery. To confirm, type:',
    rotateConfirmInputAria: 'Type I agree to rotate your secret key',
    rotateSuccess:
      'Secret key rotated. Copy it and update your server environment variable to keep auto-recovery active.',
    rotateError:
      'Could not rotate your secret key. Please try again.',
    loadError:
      'Could not load your secret key right now. Please try again.',
    migrationNotice:
      'Please run supabase/claves_sincronizacion.sql in your database to enable this feature.',
    helpPurposeTitle: 'What is this secret key for?',
    helpPurposeBody:
      'It lets your own server automatically request a fresh copy of your services from BotVex API whenever it restarts, wakes up, or loses its RAM/ephemeral disk—without manually re-syncing from the dashboard.',
    helpDifferenceTitle: 'Difference from the Connection key',
    helpDifferenceBody:
      'The Connection key (in Connect your server) is used when BotVex API pushes updates to your server. This Secret key works in reverse: it authorizes your server to pull your data back from us to recover.',
    helpPermissionsTitle: 'Permissions and limits',
    helpPermissionsItems: [
      'Read-only recovery access (cannot create, edit, or delete services or products).',
      'Returns full services or all services only; single-product queries are blocked.',
      'Fair usage: deducts 1 plan request per service returned in the response.',
      'Anti-loop protection: max 6 recoveries per minute and 10-second cooldown for identical requests.',
    ],
    helpConnectTitle: 'How to connect it on your server',
    helpConnectBody:
      'Send a GET or POST request from your server with your key in Authorization: Bearer or x-sync-key. Store it in your environment variables as SEARCHLINK_SYNC_SECRET.',
    helpEndpointLabel: 'Endpoint:',
    helpHeaderLabel: 'Header:',
    helpScopeAllLabel: 'All services:',
    helpScopeSingleLabel: 'Single service:',
    helpQuickServerTitle: 'Using our Quick & runnable server?',
    helpQuickServerBody:
      'The downloadable server template now auto-recovers on startup whenever its local store is empty. Just make sure SEARCHLINK_SYNC_SECRET and SEARCHLINK_API_URL are set in its environment variables.',
    helpExampleTitle: 'Quick example (Node.js / fetch)',
    helpCopyExampleAria: 'Copy code example',
  },
  cloudApi: {
    title: 'Cloud API',
    backToMenuAria: 'Back to menu',
    backToCloudApiAria: 'Back to Cloud API',
    fieldLabel: 'API Key',
    fieldAria: 'Cloud API key',
    showAria: 'Show key',
    hideAria: 'Hide key',
    copyAria: 'Copy Cloud API key',
    rotateAction: 'Rotate key',
    rotatingAction: 'Rotating…',
    rotateConfirmPrompt:
      'To invalidate the current key and generate a new one, type',
    rotateConfirmInputAria: 'Confirm Cloud API key rotation',
    rotateSuccess: 'Key rotated. The previous key stopped working.',
    rotateError:
      "We can't complete this right now. We're reviewing the issue, please try again later.",
    loadError:
      "We can't complete this right now. We're reviewing the issue, please try again later.",
    infoAria: 'About Cloud API',
    infoDialogAria: 'About Cloud API',
    infoTitle: 'What is Cloud API for?',
    infoBody:
      'It is a single API to optimize and manage your images from any app or automation. Every image is compressed to WebP to keep file size to a minimum.',
    infoSecondary:
      'You can request the compressed WebP image directly or store it in the cloud (R2) and receive its public URL. Images larger than 4 MB are processed through temporary storage that is deleted immediately.',
    infoAcknowledge: 'Got it',
    menuAria: 'Cloud API options',
    menuStorage: 'Storage',
    menuViewImages: 'View images',
    menuNoCode: 'No-code',
    menuUpgrade: 'Upgrade',
    noCodeTitle: 'No-code',
    noCodeBackToMenuAria: 'Back to Cloud API menu',
    noCodeScopeCompress: 'Compression',
    noCodeScopeCloud: 'Cloud upload',
    noCodeScopeAudio: 'Voice analysis',
    noCodeScopeText: 'Text analysis',
    noCodeScopeVision: 'Vision analysis',
    noCodeScopeAll: 'All services',
    capabilitiesTitle: 'What does this API do?',
    capabilitiesItems: [
      'Replies to your customers',
      'Understands their voice notes',
      'Understands their images',
      'Compresses images',
      'Uploads images to the cloud',
    ],
    copyNoCodeAria: 'Copy no-code',
    downloadNoCodeZipAria: 'Download no-code ZIP',
    downloadNoCodeZipTitle: 'Download ZIP',
    storageTitle: 'Storage',
    storagePlanLimitLabel: 'Plan storage',
    storagePlanCompressionsLabel: 'Plan compressions',
    storageCompressionsUsedLabel: 'Compressions used',
    storageUsedTotalLabel: 'Storage used',
    storagePlanAudioLimitLabel: 'Plan audio',
    storageAudioUsedLabel: 'Audio used',
    storagePlanTextTokensLabel: 'Plan tokens',
    storageTextTokensUsedLabel: 'Tokens used',
    storagePlanVisionLimitLabel: 'Plan vision',
    storageVisionUsedLabel: 'Vision used',
    storageGroupStorageHelp:
      'Shows the total cloud storage included in your plan and how much space your saved images are currently using. Every image stored in R2 counts toward this limit, and you can free space anytime by deleting files.',
    storageGroupCompressionsHelp:
      'Tracks how many WebP image compressions your plan includes each month compared with what you have already processed. The counter resets automatically every month so you can monitor active automations.',
    storageGroupAudioHelp:
      'Displays the total voice-note transcription seconds included in your plan and how many you have used this month. Helps you follow real usage from customer audio messages across WhatsApp and other channels.',
    storageGroupTextTokensHelp:
      'Summarizes your monthly text token pool and how many tokens your bot replies have consumed so far. Every message uses input and output tokens with no extra overage charges when the limit is reached.',
    storageGroupVisionHelp:
      'Shows how many images AI can analyze under your plan this month compared with what you have already processed. Each submitted photo counts as one analysis and resets automatically every month.',
    menuBotInstructions: 'Bot instructions',
    botInstructionsTitle: 'Bot instructions',
    botInstructionsTextRowLabel: 'Text instructions',
    botInstructionsVisionRowLabel: 'Vision instructions',
    botInstructionsSave: 'Save',
    botInstructionsSaving: 'Saving…',
    botInstructionsSaved: 'Saved',
    botInstructionsLoadError: 'Could not load bot instructions.',
    botInstructionsSaveError: 'Could not save bot instructions.',
    storageLoadError: 'Could not load your Cloud API storage.',
    storagePlanDetailsLine: (
      planName,
      maxFileLabel,
      perMinuteLimit,
      imagesCount,
    ) =>
      `${planName} plan · Max ${maxFileLabel} per image · ${perMinuteLimit.toLocaleString()}/min · ${imagesCount.toLocaleString()} ${imagesCount === 1 ? 'image' : 'images'}`,
    imagesTitle: 'Images',
    imagesEmpty: 'You do not have any saved Cloud API images yet.',
    imagesLoadError: 'Could not load your Cloud API images.',
    imagesDeleteAria: (sizeLabel) => `Delete image (${sizeLabel})`,
    imagesDeleteConfirmTitle: 'Delete this image?',
    imagesDeleteConfirmBody: (sizeLabel) =>
      `Are you sure you want to delete this image? ${sizeLabel} of your storage will be freed.`,
    imagesDeleteConfirmAction: 'Delete',
    imagesDeletingAction: 'Deleting…',
    imagesDeleteError: 'Could not delete the image. Please try again.',
    authRequiredError: 'Sign in to continue.',
    networkError: 'Network error contacting Cloud API.',
  },
  quota: {
    title: 'Image quota',
    closeAria: 'Close Image quota',
    imagesConsumedLabel: 'Images consumed',
    imagesPlanTotalLabel: 'Total plan images',
    imagesEditedTotalLabel: 'Total edited images',
    editsPlanTotalLabel: 'Total plan edits',
    overLimitImagesNotice: (used, limit) =>
      `You keep ${used.toLocaleString()} active images (current plan limit: ${limit.toLocaleString()}). Existing images remain live; free up space or upgrade to upload new ones.`,
    viewPlansLink: 'View plans',
  },
  instructions: {
    title: 'Instructions',
    backAria: 'Go back',
    infoAria: 'About Instructions',
    infoTitle: 'What are instructions for?',
    infoBody:
      'Use them to teach our vision agents regional dish names or product combinations for your store (for example, fries with sliced sausage and sauces as Salchipapa). You can save up to 10 instructions in this browser, at least 150 characters each. Separate multiple entries with a blank line or double space.',
    infoPolicyNote:
      'Our content policies always take full priority. Any instruction attempting to disguise or excuse prohibited, violent, or offensive content will be ignored.',
    infoClose: 'Got it',
    detectedCountryAria: (country) => `Detected country: ${country}`,
    addButton: 'Add instruction',
    cancelButton: 'Cancel',
    saveButton: 'Save instruction',
    savingButton: 'Saving…',
    emptyTitle: 'No instructions yet',
    emptyBody:
      'Tap "Add instruction" to teach the engine your regional names or product combinations.',
    deleteAria: 'Delete instruction',
    expandAria: 'Show full instruction',
    collapseAria: 'Hide instruction',
    savedToast: 'Instruction saved.',
    limitReachedNotice: (max) =>
      `You reached the limit of ${max} instructions.`,
    tooShortError: (min) =>
      `You must enter at least ${min} characters.`,
    tooLongError: (max) =>
      `Maximum ${max} characters allowed.`,
  },
  auth: {
    acceptTermsLabel:
      'I accept the BotVex API terms of service and privacy policy, including essential account, welcome, and security emails.',
    acceptTermsPrefix: 'I accept the BotVex API ',
    acceptTermsLinkLabel: 'terms of service',
    acceptTermsMiddle: ' and ',
    acceptPrivacyLinkLabel: 'privacy policy',
    acceptTermsSuffix: ', including essential account, welcome, and security emails.',
    bullet1: 'Encrypted Google authentication',
    bullet2: 'Cloud-synced catalogs & optimized media',
    bullet3: 'Instant BotVex API Keys & endpoints',
    closePanelAria: 'Close account panel',
    connectingGoogle: 'Connecting with Google…',
    continueWithGoogle: 'Continue with Google',
    drawerAriaGuest: 'Sign in to BotVex API',
    errProviderNotEnabled:
      'Google OAuth is not enabled yet on this Supabase project.',
    errRateLimit: 'Too many requests. Please wait a moment.',
    googleLinkError: 'Could not generate the Google OAuth link.',
    googleSignInError: 'An error occurred while signing in with Google.',
    googleSignedInSuccess: 'Signed in with Google successfully.',
    loginHeading: 'Save your catalogs & get your API',
    loginSubtitle:
      'Connect your Google account in one click to sync products, endpoints, and live usage.',
    openGoogleNewTab: 'Open Google in a new tab',
    popupBlockedError:
      'Your browser blocked the Google popup window. Use the link below instead.',
    supabaseMissingError:
      'Supabase configuration is unavailable in this environment.',
    termsError: 'Please accept the terms to continue with Google.',
    turnstileCheckingTitle: 'Human verification',
    turnstileCheckingSubtitle: 'Confirm you are human before continuing to Google.',
    turnstileLoadingLabel: 'Loading verification…',
    turnstileVerifyingLabel: 'Verifying…',
    turnstileVerifiedLabel: 'Verified. Opening Google…',
    turnstileBotDetectedError:
      'Verification detected automated activity or expired. Please retry to continue.',
    turnstileRetryButton: 'Retry check',
    turnstileCancelButton: 'Back',
  },
  chat: {
    closeAria: 'Close test chat',
    dailyLimitNotice:
      'Your daily limit has been reached. Upgrade to a premium plan.',
    dailyLimitNoticeForLimit: (limit, planTier) =>
      planTier === 'pro_max'
        ? `You reached the daily limit of ${limit} queries on the Pro+ plan.`
        : planTier === 'pro'
          ? `You reached the daily limit of ${limit} queries on the Pro plan.`
          : planTier === 'plus_max'
            ? `You reached the daily limit of ${limit} queries on the Plus+ plan.`
            : planTier === 'plus'
              ? `You reached the daily limit of ${limit} queries on the Plus plan.`
              : `You reached the daily limit of ${limit} queries. Upgrade to a premium plan.`,
    dailyLimitPlaceholder: 'Daily limit reached...',
    defaultRequestError: 'Could not get a response from BotVex AI.',
    defaultStreamError: 'Error during live response stream.',
    defaultSuccessReply: 'Query completed.',
    inputAria: 'Ask a question to test your catalog',
    inputPlaceholder: 'Ask about any product in the catalog...',
    liveProducts: (count) =>
      `${count} live product${count === 1 ? '' : 's'}`,
    networkError: 'Connection error with BotVex AI. Please try again.',
    preparingReply: 'Preparing reply…',
    queryingCatalog: 'Querying live catalog…',
    receivingReply: 'Receiving reply…',
    receivingShort: 'Receiving…',
    sendAria: 'Send message',
  },
  org: {
    apiHintPrefixDesktop:
      'For security, only the key prefix is stored in the cloud. You can regenerate a full key anytime.',
    apiHintPrefixMobile:
      'Only the prefix is stored for security. You can regenerate your key anytime.',
    apiHintRaw:
      'Include this key in Authorization: Bearer <API_KEY> or x-api-key to query this service.',
    changeLogoAria: 'Change organization logo',
    changeLogoTitle: 'Change logo',
    closeBoxAria: 'Close dialog',
    companyPlaceholder: 'Your company or brand name',
    congratsBoth:
      'Both your logo and organization name are saved. Everything is ready to manage your services.',
    congratsLogoOnly:
      'Your logo has been saved. You can add or update your organization name anytime.',
    congratsMobileFallback:
      'Your organization is configured and ready to publish catalogs and endpoints.',
    congratsNameOnly:
      'Your organization name is saved. You can also upload a logo later.',
    congratsTitle: 'Organization ready!',
    copyCurlDesktop: 'Copy cURL command',
    copyCurlMobile: 'Copy cURL',
    curlCopied: 'cURL copied',
    helperArrowPrompt:
      'Upload your logo or type your business name to brand your endpoints and storefront.',
    logoUploadError: 'Could not upload the logo.',
    myServices: 'My services',
    newProduct: 'New product',
    noServicesAvailable: 'No active services yet',
    noServicesDescDesktop:
      'Process a URL or upload images from the home screen to generate your first live endpoint.',
    noServicesDescMobile:
      'Process a URL or upload images from home to see your services here.',
    noServicesTitleDesktop: 'You do not have any services yet',
    noServicesTitleMobile: 'No services yet',
    openStoreAria: 'Open service storefront',
    openStoreServicesAria: 'Open My store picker',
    orgNamePlaceholder: 'Organization name',
    orgNameShortPlaceholder: 'Your brand name',
    pasteKeyPlaceholder: 'Paste your full API Key here to test...',
    pickStoreAria: 'Select service store',
    productCount: (count) =>
      `${count} product${count === 1 ? '' : 's'}`,
    productCountShort: (count) => `${count} items`,
    regenerateKeyDesktop: 'Regenerate API Key',
    regenerateKeyMobile: 'Regenerate key',
    renameOrgAria: 'Rename organization',
    renameOrgTitle: 'Rename',
    renameServiceAria: (name) => `Rename service ${name}`,
    renameServiceTitle: 'Rename service',
    saveOrgNameAria: 'Save organization name',
    saveServiceNameAria: 'Save service name',
    serviceActiveDesktop: 'Service active',
    serviceActiveMobile: 'Active',
    serviceApiLink: 'View API Key',
    serviceEndpointLink: 'Endpoint & Live Test',
    servicePausedDesktop: 'Service paused',
    servicePausedMobile: 'Paused',
    testChatAria: (name) => `Test ${name} with BotVex AI`,
    testChatTitle: 'Test with BotVex AI',
    testLive: 'Test live',
    unnamed: 'Unnamed',
    uploadLogoAria: 'Upload organization logo',
    uploadLogoTitle: 'Upload logo',
    viewHistoryAria: (name) => `View full catalog of ${name}`,
    viewHistoryTitle: 'View service history',
    viewStoreOf: 'Open My store for:',
    viewStoreTitle: 'My store',
    welcomeSubtitle:
      'Centralize your catalogs, API Keys, and BotVex AI chatbot in one place.',
    welcomeTitle: 'Welcome to your Organization',
    moreActionsAria: (name) => `More options for ${name}`,
    menuSearchAi: 'BotVex AI',
    menuViewProcess: 'View process',
    menuViewSchema: 'View no-code',
    schemaTitle: 'No-code',
    copySchemaAria: 'Copy no-code',
    downloadSchemaZipAria: 'Download no-code ZIP',
    downloadSchemaZipTitle: 'Download ZIP',
    backToOrgSchemaAria: 'Back to Organization',
    apiKeyFieldLabel: 'API Key',
    endpointFieldLabel: 'Endpoint',
    showApiKeyAria: 'Show API Key',
    hideApiKeyAria: 'Hide API Key',
    copyApiKeyAria: 'Copy API Key',
    copyEndpointAria: 'Copy endpoint URL',
    rotateBtn: 'Rotate',
    rotatingBtn: 'Rotating…',
    rotateSuccessMsg: 'A new API Key has been generated. The previous key is no longer active.',
    rotateErrorMsg: 'Could not rotate the API Key. Please try again.',
    testBtn: 'Test',
    testingBtn: 'Testing…',
    missingKeyForTestNote: 'Paste your full API Key above or rotate it in View API to run the test.',
    menuImages: 'Images',
    imagesTitle: 'Images',
    imagesTileAria: (name) => `Options for ${name}`,
    imagesMenuAria: 'Image options',
    imagesActionDownload: 'Download',
    imagesActionDelete: 'Delete',
    imagesEmptyTitle: 'No images in this service',
    imagesDeleteError: 'Could not delete the image. Try again.',
    imagesDownloadError: 'Could not download the image. Try again.',
    menuViewApi: 'View API',
    menuTestEndpoint: 'Test endpoint',
    menuTraffic: 'Traffic',
    menuEdit: 'Edit',
    editTitle: 'Edit',
    editImageAria: (name) => `Edit image for ${name}`,
    editMenuAria: 'Image edit options',
    editOptionStorage: 'Storage',
    editOptionUrl: 'URL',
    editConfirmText:
      'Are you sure you want to edit this image and understand what it changes?',
    editDocLink: 'Image editing documentation',
    editUrlPlaceholder: 'https://example.com/image.jpg',
    editUrlInputAria: 'Paste new image URL',
    editStageRedAria: 'Compressing image in browser',
    editStageYellowAria: 'Saving image to R2',
    editStageGreenAria: 'Receiving R2 URL',
    editStageBlueAria: 'Rendering image',
    editStageOrangeAria: 'Mapping and checking policies with AI',
    editStageCompletedAria: 'Image updated successfully',
    editStagePolicyAria: 'Image blocked by content policies',
    editStageFailedAria: 'Image edit could not be completed',
    freeEditLimitReachedError:
      'You have reached the 2 monthly image edits limit on the free plan.',
    freeEditMonthlyCounter: (used, limit) =>
      `Edits this month: ${used}/${limit}`,
    plusEditMonthlyDailyCounter: (monthlyUsed, monthlyLimit, dailyUsed, dailyLimit) =>
      `Edits this month: ${monthlyUsed}/${monthlyLimit} · Today: ${dailyUsed}/${dailyLimit}`,
    plusEditMonthlyLimitReachedError:
      'You have reached the 12 monthly image edits limit on the Plus plan.',
    plusEditDailyLimitReachedError:
      'You have reached the 2 daily image edits limit on the Plus plan.',
    plusMaxEditMonthlyLimitReachedError:
      'You have reached the 30 monthly image edits limit on the Plus+ plan.',
    plusMaxEditDailyLimitReachedError:
      'You have reached the 5 daily image edits limit on the Plus+ plan.',
    proEditMonthlyLimitReachedError:
      'You have reached the 75 monthly image edits limit on the Pro plan.',
    proEditDailyLimitReachedError:
      'You have reached the 10 daily image edits limit on the Pro plan.',
    proMaxEditMonthlyLimitReachedError:
      'You have reached the 150 monthly image edits limit on the Pro+ plan.',
    proMaxEditDailyLimitReachedError:
      'You have reached the 20 daily image edits limit on the Pro+ plan.',
    trafficActionsAria: 'Traffic options',
    trafficTotalLabel: 'Total',
    trafficHourlyLabel: 'Per hour',
    trafficDailyLabel: 'Today',
    trafficMenuLimit: 'Limit',
    trafficMenuSecurity: 'Security',
    trafficMenuFilter: 'Filter',
    trafficMenuSuspend: 'Suspend',
    trafficMenuDownload: 'Download',
    trafficDownloadPremiumNotice:
      'Downloading PDF traffic reports is a premium feature.',
    quickSecurityPremiumNotice:
      'Quick security is a premium feature.',
    trafficLimitFreeAntiBurstLockedNote:
      'Always enabled on the free plan.',
    trafficLimitTitle: 'Limit',
    trafficSecurityTitle: 'Security',
    trafficSecuritySaveError: 'Could not update security.',
    backToTrafficAria: 'Back to Traffic',
    trafficLimitPerMinuteLabel: 'Requests per minute',
    trafficLimitPerHourLabel: 'Requests per hour',
    trafficLimitDailyLabel: 'Daily requests',
    trafficLimitFreePlanRemainingLabel: 'Free plan',
    trafficLimitPlusPlanRemainingLabel: 'Plus plan',
    trafficLimitPlusMaxPlanRemainingLabel: 'Plus+ plan',
    trafficLimitProPlanRemainingLabel: 'Pro plan',
    trafficLimitProMaxPlanRemainingLabel: 'Pro+ plan',
    trafficLimitQuickSecurityLabel: 'Quick security',
    trafficLimitQuickSecurityDesc:
      'Require your secret key in the HTTP header (or HMAC signature) to block unauthorized callers.',
    trafficLimitQuickSecurityActiveStatus: 'Active',
    trafficLimitQuickSecurityStandbyStatus: 'Standby',
    trafficLimitQuickSecurityHeaderLabel: 'HTTP header:',
    trafficLimitQuickSecuritySimpleNote:
      'Paste your secret key directly into that HTTP header (or send sha256= signature on POST). Turn the switch on to lock right away or let it auto-arm on first valid use.',
    trafficLimitAntiBurstLabel: 'Anti-burst protection',
    trafficLimitAntiBurstDesc: (maxPerSec, maxIn3Sec) =>
      `Stops spikes above ${maxPerSec}/sec${maxIn3Sec ? ` (${maxIn3Sec} in 3s)` : ''}, repeated loops, and aggressive bots`,
    trafficLimitSecretAria: 'Quick security secret key',
    trafficLimitShowSecretAria: 'Show secret key',
    trafficLimitHideSecretAria: 'Hide secret key',
    trafficLimitCopySecretAria: 'Copy secret key',
    trafficLimitCopyHeaderAria: 'Copy X-SearchLink-Signature header',
    trafficLimitSaveBtn: 'Save',
    trafficLimitSavingBtn: 'Saving…',
    trafficLimitSaveError: 'Could not save limits.',
    trafficLimitQuickSecuritySchemaLink: 'No-code',
    trafficLimitQuickSecurityRotateLink: 'Rotate',
    trafficLimitTrafficDocLink: 'Traffic documentation',
    trafficLimitQuickSecuritySchemaTitle: 'Quick security no-code',
    trafficLimitQuickSecuritySchemaCloseAria: 'Close quick security no-code',
    trafficLimitQuickSecuritySchemaCopyAria: 'Copy quick security no-code',
    quickSecurityRotateTitle: 'Rotate secret key',
    quickSecurityRotateCloseAria: 'Close secret key rotation',
    quickSecurityRotateBtn: 'Rotate',
    quickSecurityRotatingBtn: 'Rotating…',
    quickSecurityRotateSuccess:
      'New secret key ready and Quick security paused until your server sends the first valid request with it.',
    quickSecurityRotateError: 'Could not rotate the secret key. Please try again.',
    quickSecurityGuideIntroTitle: 'How to connect it easily',
    quickSecurityGuideSteps: [
      {
        title: '1. Keep your secret key (sl_core_...) private',
        body: 'Copy the key from Traffic → Security and store it privately on your server, workflow, or bot (never expose it in public browser code).',
      },
      {
        title: '2. Send that key in the HTTP header X-SearchLink-Signature',
        body: 'No crypto math required: simply pass X-SearchLink-Signature: <your_secret_key> (or X-SearchLink-Secret) in your POST or GET requests to the endpoint. For extra cryptographic verification, HMAC-SHA256 (sha256=...) on POST is also supported.',
      },
      {
        title: '3. Enable manually or auto-arm on first valid call',
        body: 'Flip the Quick security toggle on to block third parties right away (saved automatically), or leave it on standby so it arms automatically on the first request bearing your valid header.',
      },
    ],
    quickSecurityGuideAutoNote:
      'Important: X-SearchLink-Signature is an HTTP header sent in your request to the endpoint (not a Render environment variable). Once active, calls without a valid header or signature receive HTTP 403 with zero quota spent.',
    quickSecuritySchemaJsonTitle: 'No-code ready to copy',
    serviceEndpointQuickSecretLabel: 'Quick security key (optional)',
    serviceEndpointQuickSecretPlaceholder: 'Paste sl_core_... if Quick security is active',
    trafficSuspendTitle: 'Suspend',
    trafficSuspendBtn: 'Suspend',
    trafficResumeBtn: 'Resume',
    trafficSuspendAutoResumeLabel: 'Automatic reactivation timer',
    trafficSuspendAutoResumeDesc:
      'Lifts the HTTP 503 pause at zero without depending on timezones.',
    trafficSuspendHoursLabel: 'Hours',
    trafficSuspendMinutesLabel: 'Minutes',
    trafficSuspendSecondsLabel: 'Seconds',
    trafficSuspendCustomMsgLabel: 'Custom message',
    trafficSuspendCustomMsgDesc:
      'Message returned together with HTTP 503 while traffic is paused.',
    trafficSuspendCustomMsgPlaceholder:
      'Service temporarily suspended. Please try again later.',
    trafficSuspendApplyBtn: 'Apply',
    trafficSuspendSavingBtn: 'Saving…',
    trafficSuspendStatusActive: 'Traffic paused (HTTP 503)',
    trafficSuspendStatusIndefinite: 'Paused until you click Resume',
    trafficSuspendStatusCountdown: (formatted) =>
      `Automatically resumes in ${formatted}`,
    trafficSuspendNeedDurationError:
      'Enter at least 1 hour, minute, or second for the timer.',
    trafficSuspendError: 'Could not update service suspension.',
    trafficSuspendSavedOk: 'Saved',
    trafficSuspendTapOutsideSaveHint: 'Tap outside to save',
    trafficSuspendDesktopAutoSaveHint: 'Saves automatically when you leave the field',
    trafficFilterTitle: 'Filter',
    trafficFilterMenuMinute: 'Per minute',
    trafficFilterMenuHour: 'Per hour',
    trafficFilterMenuDay: 'Per day',
    trafficFilterMenuTotal: 'Total',
    trafficFilterBackToMenuAria: 'Back to traffic options',
    trafficFilterCardMinuteTitle: 'Requests per minute',
    trafficFilterCardHourTitle: 'Requests per hour',
    trafficFilterCardDayTitle: 'Requests per day',
    trafficFilterCardTotalTitle: 'Total requests',
    menuDeleteService: 'Delete',
    deleteServiceConfirmText: (name) =>
      `Delete "${name}"? Its API Key and published products will be permanently deleted.`,
    deleteServiceError: 'Could not delete the service. Please try again.',
    servicesOverLimitNotice: (count, max) =>
      `You keep ${count} active services (current plan limit: ${max}). All stay online; remove unused ones or upgrade to create a new service.`,
    viewPlansLink: 'View plans',
    apiHelpLink: 'Help',
    apiHelpTitle: 'Help',
    apiHelpCloseAria: 'Close API help',
    apiHelpUseTitle: 'How to use your API Key',
    apiHelpUseBody:
      'Send this key in your HTTP requests to the service endpoint using either of the following headers:',
    apiHelpHeadersLabel: 'Supported headers:',
    apiHelpSecurityTitle: 'Security & rotation',
    apiHelpSecurityBodyRaw:
      'For security, the key is masked with dots. If you need to invalidate the current key, tap Rotate to generate a new one immediately—the previous key stops working right away.',
    apiHelpSecurityBodyPrefixOnly:
      'For security, only the key prefix is stored in the cloud after being created or rotated in another browser. Use Rotate to generate a brand-new full key and replace the previous one immediately.',
    apiHelpStatusTitle: 'Service status',
    apiHelpStatusBody:
      'When active, this service responds normally to endpoint and BotVex AI requests. If paused, external API calls are rejected until you turn it back on.',
  },
  store: {
    emptyDescDesktop: 'This service does not have any saved products yet.',
    emptyDescMobile: 'This service has no products to display yet.',
    emptyTitle: 'No products in this store',
    noImage: 'No image',
    tapToCollapse: 'Tap to collapse name',
    tapToExpandFull: (name) => `Tap to view full name: ${name}`,
    unnamedProduct: 'Unnamed product',
  },
  pipeline: {
    backToMappedAria: 'Back to JSON mapping',
    benefits: [
      {
        id: 'speed',
        title: 'Ready in seconds',
        description:
          'Optimizes images to WebP and uploads straight to CDN with zero setup.',
      },
      {
        id: 'clean-urls',
        title: 'Clean URLs for bots',
        description:
          'Short, immutable links tailored for WhatsApp, Telegram, or any API.',
      },
      {
        id: 'easy-anywhere',
        title: 'Easy on mobile',
        description:
          'Upload photos from your gallery or extract any website instantly.',
      },
      {
        id: 'ready-to-share',
        title: 'Structured catalog',
        description:
          'AI extracts titles, categories, and descriptions ready in JSON or PDF.',
      },
    ],
    clickToViewTitle: (alt) => `Click to enlarge: ${alt}`,
    closeEditorBackAria: 'Close editor and go back',
    closeEditorTitle: 'Close editor',
    closeExpandedAria: 'Collapse expanded view',
    closeFullscreenAria: 'Close fullscreen image',
    closeImageAria: 'Close image',
    congratsBodyDesktop: (count) =>
      `Your catalog with ${count} product${count === 1 ? '' : 's'} is optimized, mapped in BotVex API, and ready to connect to any channel.`,
    congratsBodyMobile: (count) =>
      `${count} product${count === 1 ? '' : 's'} optimized and ready to use in your chatbot or store.`,
    congratsTitleDesktop: 'Automation complete!',
    congratsTitleMobile: 'All set!',
    copyAllJsonAria: 'Copy entire catalog JSON',
    copyApiAria: 'Copy API Key',
    copyApiTitle: 'Copy API Key',
    copyEndpointAria: 'Copy endpoint URL',
    copyEndpointTitle: 'Copy endpoint',
    copyJsonOfAria: (name) => `Copy JSON for ${name}`,
    copyJsonTitle: 'Copy JSON',
    copyUrlOfAria: (label) => `Copy URL for ${label}`,
    copyUrlTitle: 'Copy URL',
    couldNotMap: 'Could not map this item.',
    couldNotReceive: 'Could not retrieve the final URL.',
    credentialsReadyHint:
      'Use this key and endpoint in WhatsApp, Telegram, or your backend server.',
    credentialsReadyTitle: 'Live credentials ready',
    doubleClickFullscreen: (alt) => `Double-click for fullscreen: ${alt}`,
    elementsCount: (count) => `${count} item${count === 1 ? '' : 's'}`,
    enlargeLeftAria: (alt) => `Enlarge image ${alt}`,
    expandedImagesAria: 'Expanded images view',
    expandedMetadataAria: 'Expanded metadata view',
    generatedApiTitle: 'Generated API Key & Endpoint',
    generatedApisLink: 'View generated API Key',
    generatedEndpointLink: 'View live Endpoint',
    generatingApiKey: 'Generating API Key…',
    generatingEndpoint: 'Generating endpoint…',
    goToLifecycleAria: 'View lifecycle and credentials',
    mobileCarouselAria: 'Catalog & AI carousel',
    mobileCompressionAria: 'Compression and upload progress',
    openOriginalImageTitle: (alt) => `Open original image: ${alt}`,
    pdfActions: {
      json: 'Download JSON PDF',
      images: 'Download Images PDF',
      urls: 'Download URLs PDF',
      metadata: 'Download Metadata PDF',
      all: 'Download Full Catalog (PDF)',
      openEditor: 'View JSON in editor',
      schema: 'Download no-code',
    },
    productJsonLabel: 'Product JSON',
    readOnlyEditorAria: 'Read-only JSON editor',
    searchingImages: 'Extracting images…',
    showJsonAria: (isExpanded, name) =>
      isExpanded ? `Hide JSON for ${name}` : `View JSON for ${name}`,
    stageCompressingTitle: 'Compressing images…',
    stageEditorTitle: 'JSON Editor',
    stageImagesTitle: 'Catalog images',
    stageLifecycleFullTitle: 'Lifecycle · BotVex API',
    stageLifecycleTitle: 'Lifecycle',
    stageMappedDoneTitle: 'Mapping complete',
    stageMappingTitle: 'Mapping with AI…',
    stageMetadataTitle: 'Clean URLs',
    stageProductivityTitle: 'Productivity',
    stageReceivingTitle: 'Receiving final URLs…',
    stageUploadingTitle: 'Uploading to BotVex Cloud…',
    stageViewApiTitle: 'Your API ready',
    removePreviewImageAria: (name) => `Remove ${name} from batch`,
    tapBorderToExpand: 'Tap border to expand',
    useAsBackgroundAria: (alt) => `Use ${alt} as background`,
    viewInBackgroundTitle: (alt) => `Preview ${alt} as background`,
    viewProductAria: (name) => `View product ${name}`,
    viewYourOrg: 'Open Organization & test in AI',
    whyUseSearchLink: 'Why use BotVex API?',
    whyUseSearchLinkAria: 'BotVex API benefits',
  },
  connectServer: {
    title: 'Connect your server',
    serverUrlLabel: 'Paste your server URL',
    serverUrlPlaceholder: 'https://your-server.com/webhook',
    serverUrlAria: 'Your server URL',
    showUrlAria: 'Show server URL',
    hideUrlAria: 'Hide server URL',
    chooseServiceLabel: 'Choose your service',
    chooseServicePlaceholder: 'Select a service',
    chooseServiceMenuAria: 'Select service to sync',
    allServicesSelected: 'All your services',
    syncAllOption: 'Sync all',
    newServicesSelected: 'New services',
    syncNewServicesOption: 'New services',
    noServicesHint: 'You do not have any services yet',
    secretKeyLabel: 'Connection key',
    secretKeyAria: 'Server connection key',
    showSecretAria: 'Show connection key',
    hideSecretAria: 'Hide connection key',
    copySecretAria: 'Copy connection key',
    secretHelpTrigger: "Don't know what to do? Help",
    secretHelpTitle: 'How to connect with your connection key',
    secretHelpCloseAria: 'Close connection key guide',
    secretHelpWhyTitle: 'What is this connection key for?',
    secretHelpWhyBody:
      'It is a private password shared only between BotVex API and your server. Every time BotVex API sends catalog updates, it signs the request with this key so your server can verify it came from your account and block strangers.',
    secretHelpVarRuleTitle: 'What to set on your server',
    secretHelpVarRuleBody:
      'On almost every server host the setup is identical: open your project environment variables, create the variable with the exact name below, and paste the connection key you copied from Connect your server as its value.',
    secretHelpVarNameLabel: 'Variable name:',
    secretHelpExampleValueLabel: 'Example connection key:',
    secretHelpExampleValue: 'sl_whsec_example9f4a2c8b1d07e6a3c5b2f8e1a9d4c7b0',
    secretHelpExampleHint:
      '(This is just a format example; paste your own secret key there.)',
    secretHelpProvidersTitle: 'How to set it on popular servers',
    secretHelpProviders: [
      {
        id: 'render',
        name: 'Render',
        steps: [
          'Open your Web Service in Render (you can upload the Quick & Runnable code).',
          'Leave Build Command empty or npm install, and set Start Command to npm start.',
          'Go to Environment → Environment Variables → Add Environment Variable.',
          'Set Key to SEARCHLINK_WEBHOOK_SECRET and paste your secret key as Value.',
          'Save changes and wait until Render finishes deploying.',
        ],
      },
      {
        id: 'cloudflare',
        name: 'Cloudflare',
        steps: [
          'Open your project in Cloudflare Workers or Pages from your dashboard.',
          'Go to Settings → Variables and Secrets → Add.',
          'Choose Secret type, name it SEARCHLINK_WEBHOOK_SECRET, and paste your secret key.',
          'Save and redeploy your Worker so the active secret takes effect.',
        ],
      },
      {
        id: 'railway',
        name: 'Railway / Fly.io',
        steps: [
          'Select your service inside the project and open the Variables tab.',
          'Create a new variable named SEARCHLINK_WEBHOOK_SECRET.',
          'Paste your secret key as the value and save; the server restarts automatically.',
        ],
      },
      {
        id: 'vercel',
        name: 'Vercel',
        steps: [
          'Open your Vercel project and go to Settings → Environment Variables.',
          'Enter SEARCHLINK_WEBHOOK_SECRET as Name and paste your secret key in Value.',
          'Save the variable and trigger a Redeploy for production.',
        ],
      },
      {
        id: 'vps',
        name: 'VPS / Self-hosted',
        steps: [
          'Inside your server folder, create or edit the .env file next to server.mjs.',
          'Add SEARCHLINK_WEBHOOK_SECRET=your_secret_key and save the file.',
          'Run npm start (or restart PM2/Docker) so the server loads the variable.',
        ],
      },
    ],
    secretHelpFinalStepTitle: 'Final step: paste your URL and sync',
    secretHelpFinalStepBody:
      'Once your server is live with that variable saved, copy its webhook URL (for example https://your-server.onrender.com/webhook), return here, paste it in the URL box, choose which services to sync, and tap Sync.',
    syncAction: 'Sync',
    syncingAction: 'Syncing…',
    validationUrlRequired: 'Paste your server URL first.',
    validationUrlInvalid: 'Enter a valid URL starting with http:// or https://.',
    validationServiceRequired: 'Choose a service, "Sync all", or "New services".',
    noServicesToSync: 'You do not have any services to sync yet.',
    authRequired: 'Sign in again to sync.',
    syncSuccess: (srv, prod, ms) =>
      `Synced: ${srv} ${srv === 1 ? 'service' : 'services'} (${prod} ${prod === 1 ? 'product' : 'products'}) in ${ms} ms.`,
    syncNewServicesSuccess: (ms) =>
      `Connected in New services mode in ${ms} ms. Any new service you create will sync automatically.`,
    syncNetworkError: 'Could not reach BotVex API to run the sync.',
    syncLiabilityConfirmText:
      'By accepting, you confirm that full responsibility for availability, downtime, security, and served clients rests solely with your server under any circumstances.',
    disconnectAction: 'Disconnect',
    disconnectingAction: 'Disconnecting…',
    disconnectConfirmPrompt:
      'Disconnecting your server stops automatic updates and routes your API requests back to BotVex API under your current plan limits. To continue, type:',
    disconnectConfirmPhrase: 'I agree',
    disconnectConfirmPlaceholder: 'I agree',
    disconnectConfirmInputAria: 'Type I agree to disconnect your server',
    disconnectSuccess:
      'Server disconnected. Requests are now handled again by BotVex API.',
    disconnectNetworkError:
      'Could not reach BotVex API to disconnect your server.',
    quickServerTitle: 'Quick & Runnable',
    quickServerFilesAria: 'Quick & Runnable server files',
    downloadQuickServerZipAria: 'Download Quick & Runnable server ZIP',
    downloadQuickServerZipTitle: 'Download ZIP',
    copyQuickServerFileAria: 'Copy file source code',
    swipeHintLabel: 'Swipe',
    swipeToQuickServerAria: 'Swipe to view Quick & Runnable server code',
    backToConnectServerAria: 'Back to Connect your server',
    testRequestAction: 'Run test request',
    testServerTitle: 'Server test',
    testConsentPrompt:
      'Do you agree for us to send an evaluation request to your server to fetch all registered images?',
    testRunningLabel: 'Testing your server response…',
    testEmptyCatalogNote:
      'Your server responded properly, though it does not have any products or images stored yet.',
    testStatusLabel: 'Status',
    testLatencyLabel: 'Latency',
    testImagesCountLabel: 'Images',
    testRetryAction: 'Run again',
    testCloseAria: 'Close server test',
    updatesMenuAction: 'Your updates',
    updatesTitle: 'Your updates',
    updatesCloseAria: 'Close your updates',
    updatesBackToListAria: 'Back to your updates',
    updatesEmptyText: 'You do not have any updates',
    updatesCopyPayloadAria: 'Copy sent payload',
    updatesEditorAria: 'Visual viewer for sent update',
    updatesTitleManualAll: 'Sync of all services',
    updatesTitleManualSingle: (name) =>
      name ? `Sync: ${name}` : 'Service sync',
    updatesTitleNewHandshake: 'Connected in New services mode',
    updatesTitleServiceCreated: (name) =>
      name ? `New service: ${name}` : 'New service sent',
    updatesTitleServiceUpdated: (name) =>
      name ? `Update: ${name}` : 'Service updated',
    updatesOpenItemAria: (title, date) => `View update ${title} from ${date}`,
    secretKeyMenuAction: 'Your connection key',
    secretKeyViewTitle: 'Your connection key',
    secretKeyCloseAria: 'Close your connection key',
    rotateKeyAction: 'Rotate key',
    rotatingKeyAction: 'Rotating key…',
    rotateConfirmPrompt:
      'Rotating your connection key immediately invalidates the current key, and you agree that your server will automatically disconnect so you can reconnect it using the new connection key. To confirm, type:',
    rotateConfirmInputAria: 'Type I agree to rotate your connection key',
    rotateSuccess:
      'Connection key rotated. Copy it, update your server environment variable, and reconnect when ready.',
    rotateNetworkError:
      'Could not complete connection key rotation. Please try again.',
    resyncAction: 'Re-send sync',
    resyncingAction: 'Re-sending…',
    updatesTitleResync: 'Catalog sync re-sent',
    testCatalogKeyLabel: 'CATALOG_API_KEY (optional)',
    testCatalogKeyPlaceholder: 'Only if you protected GET /api/catalog',
    testCatalogKeyAria: 'Optional CATALOG_API_KEY to test your server',
    testShowCatalogKeyAria: 'Show CATALOG_API_KEY',
    testHideCatalogKeyAria: 'Hide CATALOG_API_KEY',
  },
  advancedSettings: {
    title: 'Advanced settings',
    confirmPromptAria: 'Advanced settings action confirmation',
    r2DeleteTitle: 'Delete all images from R2',
    r2DeleteButton: 'Delete',
    r2DeleteConfirmText:
      'This will permanently delete all images you published and stored in R2. Existing image links will stop loading, and this action is carried out under your responsibility. Do you want to continue?',
    clearBrowserDataTitle: 'Clear all browsing data',
    clearBrowserDataButton: 'Confirm',
    clearBrowserDataConfirmText:
      'All local BotVex API browsing data, cookies, and cached storage on this device will be cleared, signing you out so you must sign in again with Google. This action is carried out under your responsibility.',
    deleteAccountTitle: 'Permanently delete Google account',
    deleteAccountButton: 'Confirm',
    deleteAccountConfirmText:
      'Your Google-linked account, organization, services, API keys, and associated images will be permanently deleted with no recovery option. This action is carried out under your sole responsibility.',
    deleteAccountPaidPlanConfirmText:
      'By confirming, you accept that deleting your account means losing your active paid plan (your subscription will be canceled) and if you sign in to the platform again, you will enter on the Free plan.',
    pauseAllApisTitle: 'Pause all active APIs',
    pauseAllApisButton: 'Confirm',
    pauseAllApisConfirmText:
      'All active API keys across all of your services will be paused immediately and will reject requests until manually re-enabled. This action is carried out under your responsibility.',
    r2PurgeSuccess: (count) =>
      count > 0
        ? `Deleted ${count} ${count === 1 ? 'image' : 'images'} from R2 and cleared your published catalogs.`
        : 'Your R2 media and published catalogs have been cleared.',
    r2EmptyError: 'You have no images in R2.',
    noActiveApisError: 'You have no active APIs to pause.',
    pauseApisSuccess: (count) =>
      count > 0
        ? `Paused ${count} ${count === 1 ? 'service' : 'services'} and disabled all active API keys.`
        : 'All active API keys have been paused.',
    thingsYouCanDoTitle: 'Things you can do now',
    unfreezeApisSubtitle: 'Unpause your services',
    unfreezeApisButton: 'Unfreeze',
    unfreezeApisSuccess: (count) =>
      count > 0
        ? `Unfroze ${count} ${count === 1 ? 'service' : 'services'} and all your APIs are active again.`
        : 'All your APIs are active again.',
    actionErrorFallback: 'Could not complete the operation. Please try again.',
  },
  plans: {
    sectionAria: 'Available plans',
    sectionTitle: 'Plans',
    pageTitleDesktop: 'BotVex API Plans',
    pageTitleMobile: 'Plans',
    pageSubtitle:
      'Tiers built to scale your catalogs, APIs, and BotVex API developer tools.',
    closePageAria: 'Back to home',
    perMonth: '/mo',
    getPlanLabel: 'Get',
    buyPlanLabel: 'Buy',
    currentPlanLabel: 'Current plan',
    openingCheckoutLabel: 'Opening checkout...',
    openingPortalLabel: 'Opening portal...',
    manageBillingLabel: 'Manage billing',
    openPortalLinkLabel: 'Open billing portal',
    sandboxBadgeLabel: 'Sandbox test mode',
    confirmTextAction: 'Confirm',
    applyingChangeLabel: 'Applying...',
    cancelSubscriptionLink: 'Cancel subscription',
    resumePlanLink: 'Resume plan',
    keepCurrentPlanLink: 'Keep current plan',
    viewPlansLink: 'View plans',
    scheduledTargetBadge: (date) =>
      date ? `Scheduled for ${date}` : 'Scheduled for next cycle',
    scheduledDowngradeBanner: (targetPlanName, date) =>
      date
        ? `Switch to ${targetPlanName} scheduled for ${date}.`
        : `Switch to ${targetPlanName} scheduled for your next cycle.`,
    scheduledCancelBanner: (date) =>
      date
        ? `Auto-renewal paused · active until ${date}.`
        : 'Auto-renewal paused · moves to Free at cycle end.',
    pastDueBanner: (date) =>
      date
        ? `Renewal payment failed · update card before ${date}.`
        : 'Renewal payment failed · update your payment method in the portal.',
    refundPendingBanner:
      'Refund request under review · your account returned to the Free plan while it settles.',
    upgradePreviewPrompt: (targetName, amountLabel) =>
      amountLabel
        ? `Immediate upgrade to ${targetName}: prorated charge today of ${amountLabel}.`
        : `Immediate upgrade to ${targetName} with immediate prorated billing.`,
    downgradePreviewPrompt: (currentName, targetName, date) =>
      date
        ? `You keep ${currentName} until ${date}, then switch to ${targetName} while keeping all existing services and images.`
        : `You keep ${currentName} until your cycle ends, then switch to ${targetName} without deleting services or images.`,
    restorePreviewPrompt: (planName) =>
      `This cancels the scheduled change and keeps your ${planName} plan active with no extra charge today.`,
    cancelPromptText: (currentName, date) =>
      date
        ? `Pause renewal for ${currentName}? You keep access until ${date}, then return to Free while keeping your services and images.`
        : `Pause renewal for ${currentName}? At cycle end your account returns to Free without removing your services or images.`,
    cancelAlreadyScheduledNotice: (date) =>
      date
        ? `Cancellation is already scheduled for ${date}.`
        : 'End-of-cycle cancellation is already scheduled.',
    changeUpgradedSuccess: (targetName) =>
      `Your account is now active on the ${targetName} plan.`,
    changeDowngradeScheduledSuccess: (targetName, date) =>
      date
        ? `Switch to ${targetName} scheduled for ${date}. You keep your current plan until then.`
        : `Switch to ${targetName} scheduled for your next billing cycle.`,
    changeRestoredSuccess: (planName) =>
      `Your ${planName} plan is active again with no pending changes.`,
    cancelScheduledSuccess: (date) =>
      date
        ? `Auto-renewal paused. Your plan stays active until ${date}.`
        : 'Auto-renewal paused for the end of your current cycle.',
    resumedSuccess: (planName) =>
      `Auto-renewal resumed. Your ${planName} plan remains active.`,
    customerPaymentsDocLabel: 'Customer & payments documentation',
    freeAlreadyNotice: 'Your account is already on the Free plan.',
    freeCancelViaPortalNotice:
      'To return to Free at the end of your billing cycle, use "Manage billing".',
    checkoutActivatedNotice: (planName) =>
      `Payment confirmed. Your ${planName} plan is now active.`,
    checkoutSingleMonthActivatedNotice: (planName, date) =>
      date
        ? `Payment confirmed. Your ${planName} plan is active until ${date} with no automatic charge next month.`
        : `Payment confirmed. Your ${planName} plan is active for this month with no automatic renewal at cycle end.`,
    autoRenewPromptText: (planName) =>
      `Do you want automatic monthly charges enabled on your account when subscribing to ${planName}?`,
    autoRenewAcceptLabel: 'Yes, automatic charges',
    autoRenewSingleMonthLabel: 'No, this month only',
    checkoutVerifyingNotice: 'Confirming payment and activating your plan...',
    sandboxNotConfiguredNotice: () =>
      'Online payments for this plan are not configured on the server yet. Complete the Creem settings and try again.',
    getPlanPendingNotice: (planName) =>
      `Creem checkout for ${planName} is temporarily unavailable. Verify your plan setup and try again.`,
    scrollPrevAria: 'Previous plans',
    scrollNextAria: 'Next plans',
    docsSectionAria: 'Subscriptions and plan documentation',
    subscriptionsDocLabel: 'Subscriptions documentation',
    backToPlansLabel: 'Back to plans',
    planDetailsAria: 'Plan details',
    viewPlanSpecsDoc: 'View technical plan documentation',
    planDocLabels: {
      free: 'Free plan documentation',
      plus: 'Plus plan documentation',
      plusMax: 'Plus+ plan documentation',
      pro: 'Pro plan documentation',
      proMax: 'Pro+ plan documentation',
    },
    free: {
      cardAria: 'Free Plan',
      name: 'Free',
      subtitle: 'Ideal to try BotVex API and publish your first catalog',
      price: '$0',
      features: [
        '20 total images in your account',
        'Up to 3 active services & APIs',
        '1,000 requests/mo on BotVex API',
        'Rate limits: 20/min · 150/hr · 400/day',
        'Burst protection up to 8 req/s (12 per 3s)',
        '2 trial image edits/mo',
        'My store, API Key & JSON/ZIP exports',
        'Public bank: 1 search every 3 min',
        'BotVex Asistente: 5 queries/day',
      ],
    },
    plus: {
      cardAria: 'Plus Plan',
      name: 'Plus',
      subtitle: 'For live projects running on our servers or your own server',
      price: '$9',
      features: [
        '80 total images in your account',
        'Up to 5 active services & APIs',
        '8,000 requests/mo on BotVex API',
        'Rate limits: 60/min · 600/hr · 2,000/day',
        'Burst protection up to 15 req/s (25 per 3s)',
        '12 image edits/mo (2/day)',
        'Connect your server included (unlimited requests + sync)',
        'Agency Mode, My store & HMAC fast security',
        'Public bank: 8 searches/min',
        'BotVex Asistente: 20 queries/day',
        'Full PDF traffic reports, JSON & ZIP exports',
      ],
    },
    plusMax: {
      cardAria: 'Plus+ Plan',
      name: 'Plus+',
      subtitle: 'Great for active catalogs with daily cloud traffic or your own server',
      price: '$15',
      features: [
        '160 total images in your account',
        'Up to 10 active services & APIs',
        '25,000 requests/mo on BotVex API',
        'Rate limits: 120/min · 1,500/hr · 5,000/day',
        'Burst protection up to 25 req/s (40 per 3s)',
        '30 image edits/mo (5/day)',
        'Connect your server included (unlimited requests + sync)',
        'Agency Mode, My store & HMAC fast security',
        'Public bank: 15 searches/min',
        'BotVex Asistente: 50 queries/day',
        'Full PDF traffic reports, JSON & ZIP exports',
      ],
    },
    pro: {
      cardAria: 'Pro Plan',
      name: 'Pro',
      subtitle: 'Built for growing businesses with steady traffic and larger catalogs',
      price: '$29',
      features: [
        '350 total images in your account',
        'Up to 20 active services & APIs',
        '75,000 requests/mo on BotVex API',
        'Rate limits: 200/min · 3,000/hr · 12,000/day',
        'Burst protection up to 40 req/s (65 per 3s)',
        '75 image edits/mo (10/day)',
        'Connect your server included (unlimited requests + sync)',
        'Agency Mode, My store & HMAC fast security',
        'Public bank: 20 searches/min',
        'BotVex Asistente: 120 queries/day',
        'Full PDF traffic reports, JSON & ZIP exports',
      ],
    },
    proMax: {
      cardAria: 'Pro+ Plan',
      name: 'Pro+',
      subtitle: 'Maximum capacity for high-scale operations and agencies',
      price: '$49',
      features: [
        '600 total images in your account',
        'Up to 50 active services & APIs',
        '150,000 requests/mo on BotVex API',
        'Rate limits: 300/min · 6,000/hr · 25,000/day',
        'Burst protection up to 60 req/s (100 per 3s)',
        '150 image edits/mo (20/day)',
        'Connect your server included (unlimited requests + sync)',
        'Agency Mode, My store & HMAC fast security',
        'Public bank: 30 searches/min',
        'BotVex Asistente: 250 queries/day',
        'Full PDF traffic reports, JSON & ZIP exports',
      ],
    },
  },
  notifications: {
    title: 'Notifications',
    emptyTitle: 'No notifications yet',
    emptyDesc:
      'Official updates about your services, traffic limits, image edits, and BotVex API improvements will appear here.',
    itemMenuAria: 'Notification options',
    markUnread: 'Mark as unread',
    deleteItem: 'Delete notification',
    backToListAria: 'Back to Notifications',
    closeAria: 'Close Notifications',
    viewRelatedLink: 'Read related documentation',
    defaultServiceName: 'your service',
    welcomeTitle: 'Welcome to BotVex API!',
    welcomeBody:
      'Glad to have you here. You can turn your catalogs into AI-ready APIs in seconds. This is where we keep you informed about your services, traffic, and platform improvements. You can always review our Privacy Policy inside Documentation.',
    serviceFirstTitle: (name) => `Congrats on your first service (${name})!`,
    serviceFirstBody: (name, count) =>
      `Your first service “${name}” is live with ${count} product${count === 1 ? '' : 's'} and ready to answer API requests.`,
    serviceCreatedTitle: (name) => `New service created: ${name}`,
    serviceCreatedBody: (name, count) =>
      `Your service “${name}” was created with ${count} mapped product${count === 1 ? '' : 's'} and its endpoint is now live.`,
    serviceUpdatedTitle: (name) => `Service updated: ${name}`,
    serviceUpdatedBody: (name, added, total) =>
      `Added ${added} new product${added === 1 ? '' : 's'} to “${name}” (${total} total). Your endpoint URL and API key remain unchanged.`,
    serviceRejectedTitle: 'We could not approve your new service',
    serviceRejectedBody: (reason) =>
      reason?.trim()
        ? `The catalog could not be published because it violates our content policies (${reason.trim()}). Any remaining images in that batch were rolled back for safety.`
        : 'The catalog could not be published because prohibited content was detected under our policies.',
    serviceErrorTitle: 'We could not finish creating your service',
    serviceErrorBody:
      'A temporary issue happened on our platform and your images were safely kept out of partial publication. We apologize for the inconvenience—we are continuously improving BotVex API. Please try again shortly.',
    imageEditSuccessTitle: (prod) => `Image updated: ${prod}`,
    imageEditSuccessBody: (prod, srv) =>
      `The new image for “${prod}” in ${srv} was compressed, stored, and mapped successfully.`,
    imageEditRejectedTitle: (prod) => `Edit rejected for “${prod}”`,
    imageEditRejectedBody: (prod, reason) =>
      reason?.trim()
        ? `The new image for “${prod}” was rejected under our content policies (${reason.trim()}). Your previous image remains unchanged.`
        : `The new image for “${prod}” was rejected under our content policies. Your previous image remains unchanged.`,
    imageEditErrorTitle: (prod) => `Could not update “${prod}”`,
    imageEditErrorBody: (prod) =>
      `A temporary platform issue prevented updating “${prod}”. Your previous image remains intact and safe. Sorry for the inconvenience—we are working to improve BotVex API.`,
    trafficFirstRequestTitle: (srv) => `First API request received on ${srv}`,
    trafficFirstRequestBody: (srv) =>
      `Great news! Your service “${srv}” just received its very first real API request.`,
    trafficLimitHourTitle: (srv) => `Hourly limit reached on ${srv}`,
    trafficLimitHourBody: (srv, limit) =>
      limit
        ? `Your service “${srv}” reached its ${limit.toLocaleString()} hourly request limit. Access will automatically resume next hour.`
        : `Your service “${srv}” reached its hourly request limit and will automatically reset next hour.`,
    trafficLimitDayTitle: (srv) => `Daily limit reached on ${srv}`,
    trafficLimitDayBody: (srv, limit) =>
      limit
        ? `Your service “${srv}” reached its ${limit.toLocaleString()} daily request limit and will reset automatically tomorrow.`
        : `Your service “${srv}” reached its daily request limit and will reset automatically tomorrow.`,
    trafficLimitMonthTitle: (srv) => `Monthly plan cap reached on ${srv}`,
    trafficLimitMonthBody: (srv, limit) =>
      limit
        ? `Your account reached its ${limit.toLocaleString()} monthly request cap while “${srv}” was receiving traffic. Upgrade your plan or connect your own server to keep serving without limits.`
        : `Your account reached your plan's monthly cap while serving “${srv}”. Connect your own server or upgrade your plan anytime.`,
    trafficQuickSecurityTitle: (srv) => `Quick Security activated on ${srv}`,
    trafficQuickSecurityBody: (srv) =>
      `Your server successfully verified its first HMAC-SHA256 signature on “${srv}”. Only signed requests are accepted from now on.`,
    trafficBurstDetectedTitle: (srv) => `Traffic burst stopped on ${srv}`,
    trafficBurstDetectedBody: (srv) =>
      `Anti-burst protection detected excessive or repetitive requests hitting “${srv}” and halted them right away while monitoring whether the sender persists or backs off.`,
    trafficBurstPersistedTitle: (srv) => `Strict cooldown enforced on ${srv}`,
    trafficBurstPersistedBody: (srv, secs) =>
      `The burst source on “${srv}” kept insisting after the warning. The server automatically enforced a ${secs}-second block to protect your quota.`,
    trafficBurstStoppedTitle: (srv) => `Burst resolved cleanly on ${srv}`,
    trafficBurstStoppedBody: (srv) =>
      `After the preventive pause on “${srv}”, the sender backed off and traffic returned to normal without needing an extended block.`,
    serverConnectedTitle: 'Own server connected successfully',
    serverConnectedBody: (servicesCount, productsCount) =>
      `Your server is now connected to BotVex API and synced ${servicesCount} service${servicesCount === 1 ? '' : 's'} with ${productsCount} product${productsCount === 1 ? '' : 's'}.`,
    serverUpdatedTitle: 'Server update delivered',
    serverUpdatedBody: (serviceName, servicesCount, productsCount) =>
      serviceName
        ? `Sent update for “${serviceName}” to your server (${servicesCount} service${servicesCount === 1 ? '' : 's'}, ${productsCount} product${productsCount === 1 ? '' : 's'}).`
        : `Your server received a full sync with ${servicesCount} service${servicesCount === 1 ? '' : 's'} and ${productsCount} product${productsCount === 1 ? '' : 's'}.`,
    freePlanLabel: 'Free',
    billingPlanActivatedTitle: (planName) => `${planName} plan active`,
    billingPlanActivatedBody: (planName, previousPlanName) =>
      previousPlanName && previousPlanName !== planName
        ? `Your subscription switched from ${previousPlanName} to ${planName}. All quotas and tools for this tier are now active.`
        : `Your ${planName} subscription is confirmed and active on your account.`,
    billingDowngradeScheduledTitle: (planName) => `Change to ${planName} scheduled`,
    billingDowngradeScheduledBody: (currentPlanName, nextPlanName, effectiveDate) =>
      effectiveDate
        ? `You keep your full ${currentPlanName} plan until ${effectiveDate}. At renewal your account switches to ${nextPlanName} without turning off or deleting existing services or images.`
        : `You keep your ${currentPlanName} plan until the end of your current cycle, then switch to ${nextPlanName} while keeping all existing services and images intact.`,
    billingCancelScheduledTitle: 'Auto-renewal canceled',
    billingCancelScheduledBody: (currentPlanName, effectiveDate) =>
      effectiveDate
        ? `Your ${currentPlanName} plan stays active until ${effectiveDate}. Afterward your account moves to Free while keeping your existing services and images.`
        : `Your ${currentPlanName} plan stays active until your paid cycle ends, then moves to Free without removing existing services or images.`,
    billingPaymentFailedTitle: 'Renewal payment failed',
    billingPaymentFailedBody: (planName, graceUntil) =>
      graceUntil
        ? `We could not process the renewal payment for ${planName}. Update your payment method before ${graceUntil} so your account stays active.`
        : `We could not process the renewal payment for ${planName}. Update your card in billing settings to keep your plan active.`,
    billingPlanExpiredTitle: 'Plan moved to Free tier',
    billingPlanExpiredBody: (previousPlanName) =>
      previousPlanName
        ? `Your ${previousPlanName} cycle ended and your account returned to Free. Your saved services and images remain active under Free limits.`
        : `Your subscription ended and your account returned to Free. Your existing services and images remain intact under Free limits.`,
    billingRefundRequestedTitle: 'Refund request received',
    billingRefundRequestedBody: (previousPlanName) =>
      previousPlanName
        ? `We received your refund request for ${previousPlanName}. While it is under review, your account returned immediately to Free while keeping your existing services and images.`
        : `We received your refund request. While it is under review, your account returned immediately to Free while keeping your existing services and images.`,
    billingRefundProcessedTitle: 'Refund processed',
    billingRefundProcessedBody: (previousPlanName) =>
      previousPlanName
        ? `Your refund for ${previousPlanName} was approved. Your account returned to Free while keeping your existing services and images.`
        : `Your refund was approved and your account returned to Free while keeping your existing services and images.`,
  },
  welcomeSurvey: {
    dialogAria: 'Welcome survey',
    stepProgress: (step, total) => `${step} of ${total}`,
    backLabel: 'Back',
    savingLabel: 'Saving...',
    saveErrorNotice: 'Could not save your response. Please select the option again.',
    thanksMessage: 'Thanks for your time',
    questions: {
      role: {
        title: 'How do you represent yourself?',
        subtitle: 'Choose the profile that best matches your current work.',
        options: {
          agency: { label: 'Agency', hint: 'Automation & clients' },
          founder: { label: 'Founder', hint: 'Store or brand owner' },
          entrepreneur: { label: 'Entrepreneur', hint: 'Independent venture' },
          developer: { label: 'Developer', hint: 'APIs & integrations' },
        },
      },
      size: {
        title: 'How large is your agency or business?',
        subtitle: 'Helps us understand your current team scale.',
        options: {
          solo: { label: 'Just me', hint: '1 person' },
          small_team: { label: 'Small team', hint: '2 to 10 people' },
          growing_team: { label: 'Growing team', hint: '11 to 50 people' },
          enterprise: { label: 'Large company', hint: 'More than 50 people' },
        },
      },
      source: {
        title: 'How did you hear about our platform?',
        subtitle: 'Select the main channel where you found us.',
        options: {
          search: { label: 'Google or search', hint: '' },
          social: { label: 'Social media', hint: '' },
          video: { label: 'YouTube or guide', hint: '' },
          referral: { label: 'Recommendation', hint: '' },
        },
      },
      goal: {
        title: 'What do you want to achieve first?',
        subtitle: 'Your main priority inside the platform.',
        options: {
          bot_catalog: { label: 'Bot catalog', hint: 'Serve products via API' },
          automation: { label: 'AI automation', hint: 'Connect n8n, Make or agents' },
          agency_mode: { label: 'Agency Mode', hint: 'Manage client accounts' },
          optimize_images: { label: 'Optimize images', hint: 'Extract & compress WebP' },
        },
      },
    },
  },
};

const PT_DICTIONARY: TranslationDictionary = {
  common: {
    accept: 'Aceitar',
    cancel: 'Cancelar',
    close: 'Fechar',
    continueBtn: 'Continuar',
    copied: 'Copiado',
    copiedFem: 'Copiada',
    copy: 'Copiar',
    edit: 'Editar',
    generalCategory: 'Geral',
    loading: 'Carregando',
    bootSyncError: 'Não foi possível confirmar sua conta agora. Tente novamente para continuar.',
    retry: 'Tentar novamente',
    nextBtn: 'Próximo',
    productFallback: 'Produto',
    skip: 'Pular',
    userFallback: 'Usuário',
    notFoundTitle: 'Página não encontrada',
    forbiddenTitle: 'Acesso negado',
    suspendedTitle: 'Serviço suspenso',
    backHome: 'Voltar ao início',
    serviceReviewHeading: 'Em revisão pela Search Link Corp',
    serviceReviewBody:
      'Esta página está temporariamente suspensa enquanto a equipe da Search Link Corp realiza ajustes de manutenção. Por favor, volte mais tarde.',
    serviceReviewSafeNotice:
      'Seus dados, imagens, APIs e configurações permanecem totalmente seguros e intactos.',
  },
  app: {
    uploadImagesAria: 'Enviar imagens do dispositivo',
    uploadImagesTitle: 'Enviar imagens do seu dispositivo',
    pasteUrlFormAria: 'Colar URL do site',
    urlPlaceholder: 'Cole aqui a URL do seu site...',
    urlInputAria: 'URL do seu site',
    extractingAria: 'Extraindo imagens',
    clearUrlAria: 'Limpar URL',
    expandBelowShowcaseAria: 'Mostrar exemplos de produtividade, planos e documentação',
    collapseBelowShowcaseAria: 'Ocultar exemplos de produtividade, planos e documentação',
    extractEmptyError: 'Não encontramos imagens válidas nesse endereço web.',
    extractNetworkError:
      'Não foi possível conectar ao site. Verifique a URL e tente novamente.',
    freePlanLimitNotice: (max) =>
      `Plano gratuito: ${max === 1 ? 'a imagem disponível será processada' : `as primeiras ${max} imagens serão processadas`}.`,
    freeRemainingNotice: (remaining, total) =>
      `Plano gratuito: restam ${remaining} de ${total} imagens disponíveis.`,
    freeImageQuotaExceededError:
      'Você atingiu o limite de 20 imagens do plano gratuito.',
    freeServiceLimitExceededError:
      'Você atingiu o limite de 3 serviços ativos do plano gratuito.',
    plusPlanLimitNotice: (max) =>
      `Plano Plus: ${max === 1 ? 'a imagem disponível será processada' : `as primeiras ${max} imagens serão processadas`}.`,
    plusRemainingNotice: (remaining, total) =>
      `Plano Plus: restam ${remaining} de ${total} imagens ativas disponíveis.`,
    plusImageQuotaExceededError:
      'Você atingiu o limite de 80 imagens ativas do plano Plus.',
    plusServiceLimitExceededError:
      'Você atingiu o limite de 5 serviços ativos do plano Plus.',
    plusMaxPlanLimitNotice: (max) =>
      `Plano Plus+: ${max === 1 ? 'a imagem disponível será processada' : `as primeiras ${max} imagens serão processadas`}.`,
    plusMaxRemainingNotice: (remaining, total) =>
      `Plano Plus+: restam ${remaining} de ${total} imagens ativas disponíveis.`,
    plusMaxImageQuotaExceededError:
      'Você atingiu o limite de 160 imagens ativas do plano Plus+.',
    plusMaxServiceLimitExceededError:
      'Você atingiu o limite de 10 serviços ativos do plano Plus+.',
    proPlanLimitNotice: (max) =>
      `Plano Pro: ${max === 1 ? 'a imagem disponível será processada' : `as primeiras ${max} imagens serão processadas`}.`,
    proRemainingNotice: (remaining, total) =>
      `Plano Pro: restam ${remaining} de ${total} imagens ativas disponíveis.`,
    proImageQuotaExceededError:
      'Você atingiu o limite de 350 imagens ativas do plano Pro.',
    proServiceLimitExceededError:
      'Você atingiu o limite de 20 serviços ativos do plano Pro.',
    proMaxPlanLimitNotice: (max) =>
      `Plano Pro+: ${max === 1 ? 'a imagem disponível será processada' : `as primeiras ${max} imagens serão processadas`}.`,
    proMaxRemainingNotice: (remaining, total) =>
      `Plano Pro+: restam ${remaining} de ${total} imagens ativas disponíveis.`,
    proMaxImageQuotaExceededError:
      'Você atingiu o limite de 600 imagens ativas do plano Pro+.',
    proMaxServiceLimitExceededError:
      'Você atingiu o limite de 50 serviços ativos do plano Pro+.',
    guestExtractOnlyNotice:
      'Você não iniciou sessão, só pode testar este método.',
    guestIpBlockedError: 'Seu IP foi bloqueado. Inicie sessão.',
    adminExtractOnlyNotice: (count) =>
      `Modo teste admin: ${count} image${count === 1 ? 'm extraída' : 'ns extraídas'} do domínio (parado após a extração, sem compressão nem mapeamento IA).`,
    domainImagesLoadingStatus: (loaded, total) =>
      `Carregando imagens (${loaded}/${total})... Quando todas terminarem de carregar, você poderá continuar.`,
    domainRightsPromptQuestion:
      'Ao confirmar, você concorda que estas imagens são de sua propriedade ou possui licença e permissão de uso, sob sua exclusiva responsabilidade e não da BotVex API.',
    domainRightsPromptAccept: 'Aceitar',
    domainRightsPromptConfirm: 'Confirmar',
    storageFirstDocLink: 'Extração de catálogo',
    domainPromptQuestion:
      'Se quiser, você pode parar aqui e enviar do armazenamento.',
    domainPromptCancel: 'Cancelar',
    domainPromptContinue: 'Continuar',
    savedCatalogPromptQuestion: 'Tem certeza de que deseja usar as imagens do catálogo?',
    savedCatalogPromptAccept: 'Aceitar',
    serviceDestinationPromptQuestion: 'Onde você quer hospedar este serviço?',
    serviceDestinationNewOption: 'Novo',
    serviceDestinationChange: 'Alterar',
    serviceDestinationConfirmNew:
      'Confirmar a criação de um novo serviço com estas imagens?',
    serviceDestinationConfirmExisting: (name) =>
      `Confirmar adicionar estas imagens a "${name}"?`,
    compressionFormatPromptQuestion:
      'Em qual formato você quer comprimir as imagens?',
    compressionFormatWebpOption: 'WebP (Web)',
    compressionFormatJpgOption: 'JPG (WhatsApp)',
    noSavedCatalogImagesError: 'Não encontramos imagens salvas.',
    savedCatalogAuthRequiredError: 'Entre com o Google para processar seu catálogo.',
    invalidImageFilesError: 'Por favor, selecione arquivos de imagem válidos.',
    uploadImageError: 'Erro ao enviar a imagem.',
    mapImageError: 'Erro ao renderizar e mapear a imagem com IA.',
    serviceDefaultPrefix: (name) => `Serviço ${name}`,
    coreSavedNotice: 'Serviço e API salvos na BotVex API.',
    coreUpdatedNotice: 'Serviço atualizado com os novos produtos.',
    imageFallbackAlt: (index) => `Imagem ${index}`,
    openAccountMenuAria: (name) => `Abrir menu da conta (${name})`,
    openAuthAria: 'Abrir cadastro de conta',
    openAuthTitle: 'Criar conta ou entrar',
    imageUploadAria: (status, alt) =>
      status === 'pending'
        ? `Na fila para salvar ${alt}`
        : status === 'uploading'
          ? `Salvando ${alt} na nuvem`
          : status === 'done'
            ? `${alt} salva`
            : `Erro ao salvar ${alt}`,
    receiveStatusAria: (status, alt) =>
      status === 'waiting'
        ? `Recebendo URL de ${alt}`
        : status === 'received'
          ? `URL recebida para ${alt}`
          : `Erro ao receber ${alt}`,
    compressionStatusAria: (status, alt) =>
      status === 'rendering'
        ? `Renderizando ${alt}`
        : status === 'compressing'
          ? `Comprimindo ${alt}`
          : status === 'done'
            ? `${alt} comprimida`
            : `Erro ao comprimir ${alt}`,
    blockedDomainPolicyError: 'Este domínio viola nossas políticas de conteúdo',
    pauseStorageError:
      'O envio de imagens do armazenamento está temporariamente suspenso.',
    pauseUrlError:
      'A extração de imagens por URL está temporariamente suspensa.',
    pauseBothServicesError:
      'Os serviços estão temporariamente suspensos. Tente novamente mais tarde.',
  },
  imageBank: {
    openAria: 'Buscar imagens no banco de imagens',
    openTitle: 'Buscar imagens',
    brandTitle: 'BotVex Pexels',
    publicBankNotice:
      'Este serviço utiliza os bancos públicos do Pexels e Pixabay. Ao usar estas imagens, você aceita que elas não são nossas (BotVex API) nem suas, pertencendo a esses bancos públicos com permissão de uso:',
    publicBankLinkLabel: 'pexels.com',
    publicBankSecondLinkLabel: 'pixabay.com',
    savedAria: 'Ver imagens salvas',
    savedTitle: 'Salvos',
    savedFullTitle: 'Salvos',
    closeSavedAria: 'Fechar Salvos',
    savedEmptyHint: 'Aqui você verá as imagens salvas para os seus catálogos.',
    placeholder: 'Descreva a imagem que procura...',
    inputAria: 'Descrição da imagem que procura',
    clearQueryAria: 'Limpar busca',
    closeAria: 'Fechar buscador de imagens',
    panelAria: 'Buscador de imagens',
    searchingAria: 'Buscando imagens',
    noResultsNotice: 'Nenhuma imagem encontrada para essa busca. Tente outra descrição.',
    searchErrorFallback: 'Não foi possível concluir a busca no banco público.',
    saveImageAria: (alt) => `Salvar ${alt}`,
    unsaveImageAria: (alt) => `Remover de Salvos: ${alt}`,
    removeSavedAria: (alt) => `Remover de Salvos: ${alt}`,
    cooldownNotice: (waitText) =>
      `Proibido sobrecarregar servidores externos. Aguarde ${waitText}`,
    turnstileTitle: 'Verificação humana rápida',
    turnstileGuestHint: 'Confirme que você é humano para proteger o banco público.',
    turnstileUserHint: 'Com sua conta conectada, isso aparece apenas uma vez a cada 24 horas.',
    turnstileLoadingLabel: 'Carregando verificação…',
    turnstileVerifyingLabel: 'Validando…',
    turnstileBotDetectedError: 'Não foi possível confirmar a verificação humana. Tente novamente.',
    turnstileRetryButton: 'Tentar novamente',
    turnstileCancelButton: 'Cancelar',
  },
  examples: {
    sectionAria: 'Exemplos de automações',
    sectionTitle: 'Exemplos de automações',
    sectionSubtitle: 'Como a BotVex API atua em diferentes plataformas',
    cardAria: (platformLabel) => `Exemplo no ${platformLabel}`,
    visitorName: 'Visitante',
    items: {
      whatsapp: {
        bottomLabel: 'WhatsApp · Chatbots',
        accountType: 'Enterprise',
        headerSubline: 'Catálogo automático',
        userGreeting: 'Olá',
        botGreeting: 'Olá! Tudo bem? O que você está procurando hoje?',
        userRequest: 'Quero ver o catálogo de calçados brancos',
        botResultText: 'Aqui estão as opções do nosso catálogo.',
        products: [
          { name: 'Veloce Court', subtitle: 'Couro branco' },
          { name: 'Veloce Runner', subtitle: 'Knit marfim' },
        ],
      },
      telegram: {
        bottomLabel: 'Telegram · Bots',
        accountType: 'Bot Oficial',
        headerSubline: 'Concessionária digital',
        userGreeting: 'Olá, procuro carros',
        botGreeting: 'Bem-vindo! Prefere sedã elétrico ou SUV?',
        userRequest: 'Mostre os disponíveis hoje',
        botResultText: 'Estes dois modelos estão prontos para entrega.',
        products: [
          { name: 'Apex Air EV', subtitle: 'Sedã elétrico' },
          { name: 'Apex Terra', subtitle: 'SUV híbrida' },
        ],
      },
      instagram: {
        bottomLabel: 'Instagram · DM Bot',
        accountType: 'Loja',
        headerSubline: 'Respostas no DM',
        userGreeting: 'Olá, gostei do reel',
        botGreeting: 'Obrigado! Qual acessório você quer conferir?',
        userRequest: 'Relógios e óculos para presente',
        botResultText: 'Aqui estão nossos favoritos da temporada.',
        products: [
          { name: 'Crono Couro', subtitle: 'Edição clássica' },
          { name: 'Óculos Tartaruga', subtitle: 'Filtro UV400' },
        ],
      },
      messenger: {
        bottomLabel: 'Messenger · Meta Bot',
        accountType: 'Casa',
        headerSubline: 'Consultor de espaços',
        userGreeting: 'Oi, vi o anúncio de vocês',
        botGreeting: 'Olá! Para qual ambiente está procurando peças?',
        userRequest: 'Algo minimalista para a sala',
        botResultText: 'Essas duas peças combinam perfeitamente juntas.',
        products: [
          { name: 'Cadeira Carvalho', subtitle: 'Tecido bege' },
          { name: 'Monstera Vaso', subtitle: 'Cerâmica fosca' },
        ],
      },
      web: {
        bottomLabel: 'Chat Web · Loja',
        accountType: 'Web Widget',
        headerSubline: 'Cardápio online',
        userGreeting: 'Olá, o que recomendam?',
        botGreeting: 'Olá! Tudo sai fresquinho. O que você deseja hoje?',
        userRequest: 'Algo rápido para jantar hoje',
        botResultText: 'Nossos dois pratos mais pedidos esta noite.',
        products: [
          { name: 'Burger Brioche', subtitle: 'Cheddar maturado' },
          { name: 'Pizza Margherita', subtitle: 'Fermentação natural' },
        ],
      },
      discord: {
        bottomLabel: 'Discord · Bot API',
        accountType: 'APP',
        headerSubline: '#loja-hardware',
        userGreeting: 'Olá, busco setup escuro',
        botGreeting: 'E aí! Procura áudio ou periféricos?',
        userRequest: 'Mostre teclado e fones de ouvido',
        botResultText: 'Ambos disponíveis com envio imediato.',
        products: [
          { name: 'Pulse Audio Pro', subtitle: 'Preto fosco' },
          { name: 'Teclado 65%', subtitle: 'Alumínio âmbar' },
        ],
      },
      slack: {
        bottomLabel: 'Slack · App B2B',
        accountType: 'Empresa',
        headerSubline: '#compras-escritorio',
        userGreeting: 'Olá, estamos renovando o escritório',
        botGreeting: 'Com certeza. Quais itens precisam cotar?',
        userRequest: 'Cadeiras ergonômicas e canecas',
        botResultText: 'Catálogo corporativo pronto para pedido.',
        products: [
          { name: 'Cadeira Mesh Pro', subtitle: 'Alumínio B2B' },
          { name: 'Kit Cerâmica', subtitle: 'Lote escritório' },
        ],
      },
      line: {
        bottomLabel: 'LINE · Official Account',
        accountType: 'Oficial',
        headerSubline: 'Assistente cosmético',
        userGreeting: 'Olá, procuro skincare',
        botGreeting: 'Olá! Tem interesse em sérum ou fragrância?',
        userRequest: 'Mostre os dois por favor',
        botResultText: 'Aqui estão nossas fórmulas mais procuradas.',
        products: [
          { name: 'Sérum Âmbar', subtitle: 'Uso noturno' },
          { name: 'Essência Botânica', subtitle: 'Notas quentes' },
        ],
      },
    },
  },
  menu: {
    account: 'Conta',
    accountCreatedOn: (date) => `Criada em ${date}`,
    accountMenuAria: 'Menu da conta',
    accountOptionsAria: 'Opções da conta',
    backToMenuAria: 'Voltar ao menu',
    backToOrgAria: 'Voltar para Organização',
    closeAccountModalAria: 'Fechar conta Google',
    closeMenuAria: 'Fechar menu',
    closeOrgAria: 'Fechar Organização',
    closeStoreAria: 'Fechar Minha loja',
    confirmSignOutAria: 'Confirmar saída',
    confirmSignOutDescDesktop:
      'Sua organização e serviços salvos continuarão seguros para quando você voltar.',
    confirmSignOutDescMobile:
      'Sua organização e serviços continuarão salvos.',
    confirmSignOutTitle: 'Sair agora?',
    createdAtLabel: 'Criação da conta',
    dateUnavailable: 'Data indisponível',
    googleAccount: 'Conta Google',
    googleAccountDetailsAria: 'Detalhes da conta Google',
    googleAccountLabel: 'E-mail',
    language: 'Idioma',
    languageAutoDetectedNote: () =>
      'Idioma principal global padrão (English).',
    languageLocalStorageHint:
      'Sua escolha manual fica salva localmente neste dispositivo.',
    languageManualSavedNote: 'Idioma selecionado manualmente.',
    languageOptionsAria: 'Idiomas disponíveis',
    languageSectionPrompt:
      'Escolha o idioma de toda a interface e do BotVex Asistente.',
    languagesTitle: 'Idiomas disponíveis',
    myStore: 'Minha loja',
    organization: 'Organização',
    quota: 'Cota',
    instructions: 'Instruções',
    signOut: 'Sair',
    signOutError: 'Não foi possível sair. Tente novamente.',
    usernameLabel: 'Nome',
    documentation: 'Documentações',
    companyDocumentation: 'Search Link Core — Empresa oficial',
    privacyAndUse: 'Políticas de privacidade e uso',
    termsAndConditions: 'Termos e condições',
    contentPolicies: 'Políticas de conteúdo',
    cookiePolicies: 'Políticas de cookies',
    refundPolicies: 'Políticas de reembolso',
    agencyMode: 'Modo Agência',
    agencyModeGuide: 'O que considerar no Modo Agência',
    agencyModeLiability: 'Responsabilidade e propriedade no Modo Agência',
    intellectualPropertyAndLiability: 'Propriedade intelectual e responsabilidade',
    trafficDocumentation: 'Documentação de tráfego',
    imageEditDocumentation: 'Documentação de edição de imagens',
    subscriptionsDocumentation: 'Documentação de assinaturas',
    customerPaymentsDocumentation: 'Documentação de pagamentos e clientes',
    extractionDocumentation: 'Extração de catálogo',
    implementationDocumentation: 'Manual de implementação (No-Code e API)',
    cloudApiDocumentation: 'Documentação Cloud API',
    contactUs: 'Fale conosco',
    comingSoon: 'Em breve',
    connectServer: 'Conecte seu servidor',
    closeConnectServerAria: 'Fechar Conecte seu servidor',
    notifications: 'Notificações',
    closeNotificationsAria: 'Fechar Notificações',
    notificationsUnreadBadgeAria: (count) =>
      `${count} notificação${count === 1 ? '' : 'ões'} pendente${count === 1 ? '' : 's'}`,
    goToAdvancedSettings: 'Ir para configurações avançadas',
    advancedSettings: 'Configurações avançadas',
    backToGoogleAccountAria: 'Voltar para Conta Google',
    closeAdvancedSettingsAria: 'Fechar Configurações avançadas',
    plans: 'Planos',
    connectServerPremiumNotice: 'Conectar seu servidor é um recurso premium.',
    syncSecret: 'Chave secreta',
    closeSyncSecretAria: 'Fechar Chave secreta',
    syncSecretPremiumNotice:
      'A chave secreta é um recurso premium disponível a partir do plano Plus.',
    cloudApiPremiumNotice:
      'Cloud API é um recurso premium disponível a partir do plano Plus.',
    premiumFeatureIconAria: 'Recurso premium',
    paidAccountCrownAria: 'Conta com plano pago',
  },
  syncSecret: {
    title: 'Chave secreta',
    closeAria: 'Fechar Chave secreta',
    fieldLabel: 'Chave secreta de sincronização',
    fieldAria: 'Chave secreta de sincronização',
    showAria: 'Ver chave secreta',
    hideAria: 'Ocultar chave secreta',
    copyAria: 'Copiar chave secreta',
    moreInfoLink: 'Mais informações',
    helpTitle: 'Sobre sua chave secreta',
    helpBackAria: 'Voltar para Chave secreta',
    helpCloseAria: 'Fechar informações da chave secreta',
    rotateAction: 'Rotacionar chave',
    rotatingAction: 'Rotacionando chave…',
    rotateConfirmPrompt:
      'Ao rotacionar sua chave secreta, a chave anterior deixará de funcionar imediatamente e você deverá atualizá-la em qualquer servidor que a utilize para recuperação automática. Para confirmar, digite:',
    rotateConfirmInputAria: 'Digite estou de acordo para rotacionar sua chave secreta',
    rotateSuccess:
      'Chave secreta rotacionada. Copie-a e atualize no seu servidor para manter a recuperação automática ativa.',
    rotateError:
      'Não foi possível rotacionar sua chave secreta. Tente novamente.',
    loadError:
      'Não foi possível carregar sua chave secreta agora. Tente novamente.',
    migrationNotice:
      'Execute o script SQL supabase/claves_sincronizacion.sql no banco de dados para ativar este recurso.',
    helpPurposeTitle: 'Para que serve esta chave secreta?',
    helpPurposeBody:
      'Permite que seu próprio servidor peça automaticamente à BotVex API uma cópia atualizada dos seus serviços quando reinicia ou perde a memória RAM/disco temporário, sem precisar resincronizar pelo painel.',
    helpDifferenceTitle: 'Diferença em relação à Chave de conexão',
    helpDifferenceBody:
      'A Chave de conexão (em Conecte seu servidor) é usada quando a BotVex API envia atualizações para o seu servidor. Esta Chave secreta faz o caminho inverso: autoriza seu servidor a buscar os dados de volta.',
    helpPermissionsTitle: 'Permissões e limites',
    helpPermissionsItems: [
      'Apenas leitura de recuperação (não cria, edita nem exclui serviços ou produtos).',
      'Retorna serviços completos ou todos os serviços; consultas por produto individual são bloqueadas.',
      'Consumo justo: desconta 1 requisição do seu plano por cada serviço retornado.',
      'Proteção anti-loop: máximo de 6 recuperações por minuto e pausa de 10 segundos para chamadas idênticas.',
    ],
    helpConnectTitle: 'Como conectar no seu servidor',
    helpConnectBody:
      'Envie uma requisição GET ou POST do seu servidor usando a chave no cabeçalho Authorization: Bearer ou x-sync-key. Salve-a nas variáveis de ambiente como SEARCHLINK_SYNC_SECRET.',
    helpEndpointLabel: 'Endpoint:',
    helpHeaderLabel: 'Cabeçalho:',
    helpScopeAllLabel: 'Todos os serviços:',
    helpScopeSingleLabel: 'Um serviço específico:',
    helpQuickServerTitle: 'Usa nosso código Rápido e executável?',
    helpQuickServerBody:
      'O template para download já vem pronto para se recuperar automaticamente ao iniciar quando a memória está vazia. Basta manter SEARCHLINK_SYNC_SECRET e SEARCHLINK_API_URL configuradas.',
    helpExampleTitle: 'Exemplo rápido (Node.js / fetch)',
    helpCopyExampleAria: 'Copiar exemplo de código',
  },
  cloudApi: {
    title: 'Cloud API',
    backToMenuAria: 'Voltar ao menu',
    backToCloudApiAria: 'Voltar para Cloud API',
    fieldLabel: 'API Key',
    fieldAria: 'Chave da Cloud API',
    showAria: 'Ver chave',
    hideAria: 'Ocultar chave',
    copyAria: 'Copiar chave da Cloud API',
    rotateAction: 'Rotacionar chave',
    rotatingAction: 'Rotacionando…',
    rotateConfirmPrompt:
      'Para invalidar a chave atual e gerar uma nova, digite',
    rotateConfirmInputAria: 'Confirmar rotação da Cloud API',
    rotateSuccess: 'Chave rotacionada. A chave anterior parou de funcionar.',
    rotateError:
      'No momento não podemos concluir esta ação. Estamos em revisão, tente novamente mais tarde.',
    loadError:
      'No momento não podemos concluir esta ação. Estamos em revisão, tente novamente mais tarde.',
    infoAria: 'Informações sobre a Cloud API',
    infoDialogAria: 'Sobre a Cloud API',
    infoTitle: 'Para que serve a Cloud API?',
    infoBody:
      'É uma única API para otimizar e gerenciar suas imagens em qualquer aplicativo ou automação. Toda imagem é comprimida para WebP para reduzir o peso ao mínimo.',
    infoSecondary:
      'Você pode solicitar a imagem WebP comprimida diretamente ou salvá-la na nuvem (R2) e receber sua URL pública. Imagens maiores que 4 MB são processadas em armazenamento temporário excluído na hora.',
    infoAcknowledge: 'Entendi',
    menuAria: 'Opções da Cloud API',
    menuStorage: 'Armazenamento',
    menuViewImages: 'Ver imagens',
    menuNoCode: 'No-code',
    menuUpgrade: 'Atualizar',
    noCodeTitle: 'No-code',
    noCodeBackToMenuAria: 'Voltar ao menu da Cloud API',
    noCodeScopeCompress: 'Compressão',
    noCodeScopeCloud: 'Envio à nuvem',
    noCodeScopeAudio: 'Análise de voz',
    noCodeScopeText: 'Análise de texto',
    noCodeScopeVision: 'Análise de visão',
    noCodeScopeAll: 'Todos os serviços',
    capabilitiesTitle: 'O que esta API faz?',
    capabilitiesItems: [
      'Responde aos seus clientes',
      'Entende seus áudios',
      'Entende suas imagens',
      'Comprime imagens',
      'Envia imagens para a nuvem',
    ],
    copyNoCodeAria: 'Copiar no-code',
    downloadNoCodeZipAria: 'Baixar no-code em ZIP',
    downloadNoCodeZipTitle: 'Baixar ZIP',
    storageTitle: 'Armazenamento',
    storagePlanLimitLabel: 'Armazenamento do plano',
    storagePlanCompressionsLabel: 'Compressões do plano',
    storageCompressionsUsedLabel: 'Compressões usadas',
    storageUsedTotalLabel: 'Armazenamento usado',
    storagePlanAudioLimitLabel: 'Áudio do plano',
    storageAudioUsedLabel: 'Áudio usado',
    storagePlanTextTokensLabel: 'Tokens do plano',
    storageTextTokensUsedLabel: 'Tokens usados',
    storagePlanVisionLimitLabel: 'Visão do plano',
    storageVisionUsedLabel: 'Visão usada',
    storageGroupStorageHelp:
      'Mostra o espaço total incluído no seu plano e quanto está sendo ocupado pelas imagens salvas na nuvem. Cada arquivo guardado no R2 desconta deste limite e você pode liberar espaço excluindo imagens a qualquer momento.',
    storageGroupCompressionsHelp:
      'Exibe quantas compressões de imagem em WebP o seu plano inclui neste mês em comparação com o que já foi processado. O contador é reiniciado automaticamente todo mês para acompanhar seus fluxos ativos.',
    storageGroupAudioHelp:
      'Indica os segundos totais de transcrição de áudios incluídos no plano e quantos você já utilizou neste mês. Facilita acompanhar o consumo real das mensagens de voz enviadas pelos seus clientes.',
    storageGroupTextTokensHelp:
      'Resume a cota mensal de tokens de texto do plano e quantos tokens já foram consumidos nas respostas do bot. Cada mensagem desconta entrada e saída sem cobranças extras ao atingir o limite.',
    storageGroupVisionHelp:
      'Mostra quantas imagens a IA pode analisar no seu plano neste mês em comparação com o que já foi processado. Cada foto enviada desconta uma análise e o contador reinicia automaticamente todo mês.',
    menuBotInstructions: 'Instruções do bot',
    botInstructionsTitle: 'Instruções do bot',
    botInstructionsTextRowLabel: 'Instruções de texto',
    botInstructionsVisionRowLabel: 'Instruções de visão',
    botInstructionsSave: 'Salvar',
    botInstructionsSaving: 'Salvando…',
    botInstructionsSaved: 'Salvo',
    botInstructionsLoadError: 'Não foi possível carregar as instruções do bot.',
    botInstructionsSaveError: 'Não foi possível salvar as instruções do bot.',
    storageLoadError: 'Não foi possível carregar seu armazenamento da Cloud API.',
    storagePlanDetailsLine: (
      planName,
      maxFileLabel,
      perMinuteLimit,
      imagesCount,
    ) =>
      `Plano ${planName} · Máx. ${maxFileLabel} por imagem · ${perMinuteLimit.toLocaleString()}/min · ${imagesCount.toLocaleString()} ${imagesCount === 1 ? 'imagem' : 'imagens'}`,
    imagesTitle: 'Imagens',
    imagesEmpty: 'Você ainda não tem imagens salvas na Cloud API.',
    imagesLoadError: 'Não foi possível carregar suas imagens da Cloud API.',
    imagesDeleteAria: (sizeLabel) => `Excluir imagem (${sizeLabel})`,
    imagesDeleteConfirmTitle: 'Excluir esta imagem?',
    imagesDeleteConfirmBody: (sizeLabel) =>
      `Tem certeza de que deseja excluir esta imagem? ${sizeLabel} do seu armazenamento serão liberados.`,
    imagesDeleteConfirmAction: 'Excluir',
    imagesDeletingAction: 'Excluindo…',
    imagesDeleteError: 'Não foi possível excluir a imagem. Tente novamente.',
    authRequiredError: 'Faça login para continuar.',
    networkError: 'Erro de rede ao consultar a Cloud API.',
  },
  quota: {
    title: 'Cota de imagens',
    closeAria: 'Fechar Cota de imagens',
    imagesConsumedLabel: 'Imagens consumidas',
    imagesPlanTotalLabel: 'Total de imagens do plano',
    imagesEditedTotalLabel: 'Imagens editadas no total',
    editsPlanTotalLabel: 'Total de edições do plano',
    overLimitImagesNotice: (used, limit) =>
      `Você mantém ${used.toLocaleString()} imagens ativas (limite atual: ${limit.toLocaleString()}). Nada é apagado; para enviar novas, libere espaço ou atualize seu plano.`,
    viewPlansLink: 'Ver planos',
  },
  instructions: {
    title: 'Instruções',
    backAria: 'Voltar',
    infoAria: 'Informações sobre Instruções',
    infoTitle: 'Para que servem as instruções?',
    infoBody:
      'Servem para ensinar aos agentes visuais nomes regionais ou combinações do seu negócio (por exemplo, batata com salsicha e molhos como Salchipapa). Você pode salvar até 10 instruções neste navegador, com no mínimo 150 caracteres cada. Separe várias com linha em branco ou espaço duplo.',
    infoPolicyNote:
      'Nossas políticas de conteúdo sempre têm prioridade total. Qualquer instrução que tente disfarçar conteúdo proibido, violento ou ofensivo será ignorada.',
    infoClose: 'Entendi',
    detectedCountryAria: (country) => `País detectado: ${country}`,
    addButton: 'Fazer instrução',
    cancelButton: 'Cancelar',
    saveButton: 'Salvar instrução',
    savingButton: 'Salvando…',
    emptyTitle: 'Você ainda não tem instruções',
    emptyBody:
      'Toque em «Fazer instrução» para ensinar nomes regionais ou combinações do seu negócio.',
    deleteAria: 'Excluir instrução',
    expandAria: 'Ver instrução completa',
    collapseAria: 'Ocultar instrução',
    savedToast: 'Instrução salva.',
    limitReachedNotice: (max) =>
      `Você atingiu o limite de ${max} instruções.`,
    tooShortError: (min) =>
      `Mínimo de ${min} caracteres.`,
    tooLongError: (max) =>
      `Máximo de ${max} caracteres.`,
  },
  auth: {
    acceptTermsLabel:
      'Aceito os termos de serviço e a política de privacidade da BotVex API, incluindo o envio de e-mails essenciais da conta, boas-vindas e segurança.',
    acceptTermsPrefix: 'Aceito os ',
    acceptTermsLinkLabel: 'termos de serviço',
    acceptTermsMiddle: ' e a ',
    acceptPrivacyLinkLabel: 'política de privacidade',
    acceptTermsSuffix: ' da BotVex API, incluindo o envio de e-mails essenciais da conta, boas-vindas e segurança.',
    bullet1: 'Sessão segura e criptografada com Google',
    bullet2: 'Catálogos e mídias sincronizados na nuvem',
    bullet3: 'API Keys e endpoints da BotVex API na hora',
    closePanelAria: 'Fechar painel da conta',
    connectingGoogle: 'Conectando com o Google…',
    continueWithGoogle: 'Continuar com o Google',
    drawerAriaGuest: 'Entrar na BotVex API',
    errProviderNotEnabled:
      'O Google OAuth ainda não está ativado neste projeto Supabase.',
    errRateLimit: 'Muitas tentativas seguidas. Aguarde um instante.',
    googleLinkError: 'Não foi possível gerar o link do Google OAuth.',
    googleSignInError: 'Ocorreu um erro ao entrar com o Google.',
    googleSignedInSuccess: 'Login com Google realizado com sucesso.',
    loginHeading: 'Salve seus catálogos e gere sua API',
    loginSubtitle:
      'Conecte sua conta Google em um clique para sincronizar produtos, endpoints e uso em tempo real.',
    openGoogleNewTab: 'Abrir Google em nova aba',
    popupBlockedError:
      'O navegador bloqueou a janela pop-up do Google. Use o link abaixo.',
    supabaseMissingError:
      'A configuração do Supabase não está disponível neste ambiente.',
    termsError: 'Aceite os termos para continuar com o Google.',
    turnstileCheckingTitle: 'Verificação humana',
    turnstileCheckingSubtitle: 'Confirme que você é humano antes de ir para o Google.',
    turnstileLoadingLabel: 'Carregando verificação…',
    turnstileVerifyingLabel: 'Confirmando…',
    turnstileVerifiedLabel: 'Verificado. Abrindo Google…',
    turnstileBotDetectedError:
      'A verificação detectou atividade automatizada ou expirou. Tente novamente para continuar.',
    turnstileRetryButton: 'Tentar novamente',
    turnstileCancelButton: 'Voltar',
  },
  chat: {
    closeAria: 'Fechar chat de teste',
    dailyLimitNotice:
      'Seu limite diário foi atingido. Mude para um plano premium.',
    dailyLimitNoticeForLimit: (limit, planTier) =>
      planTier === 'pro_max'
        ? `Você atingiu o limite diário de ${limit} consultas no plano Pro+.`
        : planTier === 'pro'
          ? `Você atingiu o limite diário de ${limit} consultas no plano Pro.`
          : planTier === 'plus_max'
            ? `Você atingiu o limite diário de ${limit} consultas no plano Plus+.`
            : planTier === 'plus'
              ? `Você atingiu o limite diário de ${limit} consultas no plano Plus.`
              : `Você atingiu o limite diário de ${limit} consultas. Mude para um plano premium.`,
    dailyLimitPlaceholder: 'Limite diário atingido...',
    defaultRequestError: 'Não foi possível obter resposta do BotVex Asistente.',
    defaultStreamError: 'Erro durante a resposta ao vivo.',
    defaultSuccessReply: 'Consulta concluída.',
    inputAria: 'Digite uma pergunta para testar o catálogo',
    inputPlaceholder: 'Pergunte sobre qualquer produto do catálogo...',
    liveProducts: (count) =>
      `${count} produto${count === 1 ? '' : 's'} ao vivo`,
    networkError: 'Erro de conexão com o BotVex Asistente. Tente novamente.',
    preparingReply: 'Preparando resposta…',
    queryingCatalog: 'Consultando catálogo ao vivo…',
    receivingReply: 'Recebendo resposta…',
    receivingShort: 'Recebendo…',
    sendAria: 'Enviar mensagem',
  },
  org: {
    apiHintPrefixDesktop:
      'Por segurança, salvamos apenas o prefixo na nuvem. Se precisar da chave completa, você pode regenerá-la na hora.',
    apiHintPrefixMobile:
      'Armazenamos apenas o prefixo por segurança. Você pode regenerar a chave quando quiser.',
    apiHintRaw:
      'Envie esta chave em Authorization: Bearer <API_KEY> ou x-api-key para consultar este serviço.',
    changeLogoAria: 'Alterar logo da organização',
    changeLogoTitle: 'Alterar logo',
    closeBoxAria: 'Fechar janela',
    companyPlaceholder: 'Nome da sua empresa ou marca',
    congratsBoth:
      'Seu logo e o nome da organização foram salvos. Tudo pronto para gerenciar seus serviços.',
    congratsLogoOnly:
      'Seu logo foi salvo com sucesso. Você pode adicionar ou editar o nome quando quiser.',
    congratsMobileFallback:
      'Sua organização está configurada para publicar catálogos e endpoints.',
    congratsNameOnly:
      'O nome da organização foi salvo. Você também pode enviar um logo depois.',
    congratsTitle: 'Organização configurada!',
    copyCurlDesktop: 'Copiar comando cURL',
    copyCurlMobile: 'Copiar cURL',
    curlCopied: 'cURL copiado',
    helperArrowPrompt:
      'Envie o logo ou digite o nome do seu negócio para personalizar seus endpoints e loja.',
    logoUploadError: 'Não foi possível enviar o logo.',
    myServices: 'Meus serviços',
    newProduct: 'Novo produto',
    noServicesAvailable: 'Nenhum serviço ativo ainda',
    noServicesDescDesktop:
      'Processe uma URL ou envie suas imagens pela tela inicial para gerar seu primeiro endpoint ao vivo.',
    noServicesDescMobile:
      'Processe uma URL ou envie imagens no início para ver seus serviços aqui.',
    noServicesTitleDesktop: 'Você ainda não tem serviços gerados',
    noServicesTitleMobile: 'Nenhum serviço ainda',
    openStoreAria: 'Abrir loja do serviço',
    openStoreServicesAria: 'Abrir seletor de Minha loja',
    orgNamePlaceholder: 'Nome da organização',
    orgNameShortPlaceholder: 'Nome da sua marca',
    pasteKeyPlaceholder: 'Cole aqui sua API Key completa para testar...',
    pickStoreAria: 'Selecionar loja de serviço',
    productCount: (count) =>
      `${count} produto${count === 1 ? '' : 's'}`,
    productCountShort: (count) => `${count} itens`,
    regenerateKeyDesktop: 'Regenerar API Key',
    regenerateKeyMobile: 'Regenerar chave',
    renameOrgAria: 'Renomear organização',
    renameOrgTitle: 'Renomear',
    renameServiceAria: (name) => `Renomear serviço ${name}`,
    renameServiceTitle: 'Renomear serviço',
    saveOrgNameAria: 'Salvar nome da organização',
    saveServiceNameAria: 'Salvar nome do serviço',
    serviceActiveDesktop: 'Serviço ativo',
    serviceActiveMobile: 'Ativo',
    serviceApiLink: 'Ver API Key',
    serviceEndpointLink: 'Endpoint & Teste ao vivo',
    servicePausedDesktop: 'Serviço pausado',
    servicePausedMobile: 'Pausado',
    testChatAria: (name) => `Testar ${name} com BotVex Asistente`,
    testChatTitle: 'Testar com BotVex Asistente',
    testLive: 'Testar ao vivo',
    unnamed: 'Sem nome',
    uploadLogoAria: 'Enviar logo da organização',
    uploadLogoTitle: 'Enviar logo',
    viewHistoryAria: (name) => `Ver catálogo completo de ${name}`,
    viewHistoryTitle: 'Ver histórico do serviço',
    viewStoreOf: 'Abrir Minha loja de:',
    viewStoreTitle: 'Minha loja',
    welcomeSubtitle:
      'Centralize seus catálogos, API Keys e chatbot BotVex Asistente em um só lugar.',
    welcomeTitle: 'Bem-vindo à sua Organização',
    moreActionsAria: (name) => `Mais opções para ${name}`,
    menuSearchAi: 'BotVex Asistente',
    menuViewProcess: 'Ver processo',
    menuViewSchema: 'Ver no-code',
    schemaTitle: 'No-code',
    copySchemaAria: 'Copiar no-code',
    downloadSchemaZipAria: 'Baixar no-code em ZIP',
    downloadSchemaZipTitle: 'Baixar ZIP',
    backToOrgSchemaAria: 'Voltar para Organização',
    apiKeyFieldLabel: 'API Key',
    endpointFieldLabel: 'Endpoint',
    showApiKeyAria: 'Mostrar API Key',
    hideApiKeyAria: 'Ocultar API Key',
    copyApiKeyAria: 'Copiar API Key',
    copyEndpointAria: 'Copiar URL do endpoint',
    rotateBtn: 'Rotacionar',
    rotatingBtn: 'Rotacionando…',
    rotateSuccessMsg: 'Uma nova API Key foi gerada. A chave anterior foi desativada.',
    rotateErrorMsg: 'Não foi possível rotacionar a API Key. Tente novamente.',
    testBtn: 'Testar',
    testingBtn: 'Testando…',
    missingKeyForTestNote: 'Cole sua API Key completa acima ou rotacione em Ver API para executar o teste.',
    menuImages: 'Imagens',
    imagesTitle: 'Imagens',
    imagesTileAria: (name) => `Opções para ${name}`,
    imagesMenuAria: 'Opções da imagem',
    imagesActionDownload: 'Baixar',
    imagesActionDelete: 'Excluir',
    imagesEmptyTitle: 'Não há imagens neste serviço',
    imagesDeleteError: 'Não foi possível excluir a imagem. Tente novamente.',
    imagesDownloadError: 'Não foi possível baixar a imagem. Tente novamente.',
    menuViewApi: 'Ver API',
    menuTestEndpoint: 'Testar endpoint',
    menuTraffic: 'Tráfego',
    menuEdit: 'Edição',
    editTitle: 'Edição',
    editImageAria: (name) => `Editar imagem de ${name}`,
    editMenuAria: 'Opções de edição de imagem',
    editOptionStorage: 'Armazenamento',
    editOptionUrl: 'URL',
    editConfirmText:
      'Tem certeza de que deseja editar esta imagem e está ciente do que isso causa?',
    editDocLink: 'Documentação de edição de imagens',
    editUrlPlaceholder: 'https://exemplo.com/imagem.jpg',
    editUrlInputAria: 'Colar URL da nova imagem',
    editStageRedAria: 'Comprimindo imagem no navegador',
    editStageYellowAria: 'Salvando imagem no R2',
    editStageGreenAria: 'Recebendo URL do R2',
    editStageBlueAria: 'Renderizando imagem',
    editStageOrangeAria: 'Mapeando e verificando políticas com IA',
    editStageCompletedAria: 'Imagem atualizada com sucesso',
    editStagePolicyAria: 'Imagem bloqueada pelas políticas de conteúdo',
    editStageFailedAria: 'Não foi possível concluir a edição da imagem',
    freeEditLimitReachedError:
      'Você atingiu o limite de 2 edições de imagem por mês no plano gratuito.',
    freeEditMonthlyCounter: (used, limit) =>
      `Edições neste mês: ${used}/${limit}`,
    plusEditMonthlyDailyCounter: (monthlyUsed, monthlyLimit, dailyUsed, dailyLimit) =>
      `Edições neste mês: ${monthlyUsed}/${monthlyLimit} · Hoje: ${dailyUsed}/${dailyLimit}`,
    plusEditMonthlyLimitReachedError:
      'Você atingiu o limite de 12 edições de imagem por mês no plano Plus.',
    plusEditDailyLimitReachedError:
      'Você atingiu o limite de 2 edições de imagem por dia no plano Plus.',
    plusMaxEditMonthlyLimitReachedError:
      'Você atingiu o limite de 30 edições de imagem por mês no plano Plus+.',
    plusMaxEditDailyLimitReachedError:
      'Você atingiu o limite de 5 edições de imagem por dia no plano Plus+.',
    proEditMonthlyLimitReachedError:
      'Você atingiu o limite de 75 edições de imagem por mês no plano Pro.',
    proEditDailyLimitReachedError:
      'Você atingiu o limite de 10 edições de imagem por dia no plano Pro.',
    proMaxEditMonthlyLimitReachedError:
      'Você atingiu o limite de 150 edições de imagem por mês no plano Pro+.',
    proMaxEditDailyLimitReachedError:
      'Você atingiu o limite de 20 edições de imagem por dia no plano Pro+.',
    trafficActionsAria: 'Opções de tráfego',
    trafficTotalLabel: 'No total',
    trafficHourlyLabel: 'Por hora',
    trafficDailyLabel: 'No dia',
    trafficMenuLimit: 'Limitar',
    trafficMenuSecurity: 'Segurança',
    trafficMenuFilter: 'Filtrar',
    trafficMenuSuspend: 'Suspender',
    trafficMenuDownload: 'Baixar',
    trafficDownloadPremiumNotice:
      'Baixar relatórios de tráfego em PDF é um recurso premium.',
    quickSecurityPremiumNotice:
      'Segurança rápida é um recurso premium.',
    trafficLimitFreeAntiBurstLockedNote:
      'Sempre ativo no plano gratuito.',
    trafficLimitTitle: 'Limitar',
    trafficSecurityTitle: 'Segurança',
    trafficSecuritySaveError: 'Não foi possível atualizar a segurança.',
    backToTrafficAria: 'Voltar para Tráfego',
    trafficLimitPerMinuteLabel: 'Requisições por minuto',
    trafficLimitPerHourLabel: 'Requisições por hora',
    trafficLimitDailyLabel: 'Requisições diárias',
    trafficLimitFreePlanRemainingLabel: 'Plano gratuito',
    trafficLimitPlusPlanRemainingLabel: 'Plano Plus',
    trafficLimitPlusMaxPlanRemainingLabel: 'Plano Plus+',
    trafficLimitProPlanRemainingLabel: 'Plano Pro',
    trafficLimitProMaxPlanRemainingLabel: 'Plano Pro+',
    trafficLimitQuickSecurityLabel: 'Segurança rápida',
    trafficLimitQuickSecurityDesc:
      'Exige sua chave secreta no cabeçalho HTTP (ou assinatura HMAC) para bloquear acessos sem permissão.',
    trafficLimitQuickSecurityActiveStatus: 'Ativa',
    trafficLimitQuickSecurityStandbyStatus: 'Em espera',
    trafficLimitQuickSecurityHeaderLabel: 'Cabeçalho HTTP:',
    trafficLimitQuickSecuritySimpleNote:
      'Cole sua chave secreta direto nesse cabeçalho ao consultar o endpoint (ou envie assinatura sha256= em POST). Ative a chave manual ou deixe ligar sozinha no primeiro uso.',
    trafficLimitAntiBurstLabel: 'Bloqueio anti-rajadas',
    trafficLimitAntiBurstDesc: (maxPerSec, maxIn3Sec) =>
      `Freia rajadas acima de ${maxPerSec}/seg${maxIn3Sec ? ` (${maxIn3Sec} a cada 3s)` : ''}, loops repetidos e bots insistentes`,
    trafficLimitSecretAria: 'Chave secreta de Segurança rápida',
    trafficLimitShowSecretAria: 'Mostrar chave secreta',
    trafficLimitHideSecretAria: 'Ocultar chave secreta',
    trafficLimitCopySecretAria: 'Copiar chave secreta',
    trafficLimitCopyHeaderAria: 'Copiar cabeçalho X-SearchLink-Signature',
    trafficLimitSaveBtn: 'Salvar',
    trafficLimitSavingBtn: 'Salvando…',
    trafficLimitSaveError: 'Não foi possível salvar os limites.',
    trafficLimitQuickSecuritySchemaLink: 'No-code',
    trafficLimitQuickSecurityRotateLink: 'Rotar',
    trafficLimitTrafficDocLink: 'Documentação de tráfego',
    trafficLimitQuickSecuritySchemaTitle: 'No-code de Segurança rápida',
    trafficLimitQuickSecuritySchemaCloseAria: 'Fechar no-code de Segurança rápida',
    trafficLimitQuickSecuritySchemaCopyAria: 'Copiar no-code de Segurança rápida',
    quickSecurityRotateTitle: 'Rotacionar chave secreta',
    quickSecurityRotateCloseAria: 'Fechar rotação da chave secreta',
    quickSecurityRotateBtn: 'Rotar',
    quickSecurityRotatingBtn: 'Rotacionando…',
    quickSecurityRotateSuccess:
      'Nova chave secreta pronta e Segurança rápida desconectada até seu servidor enviar a primeira requisição válida nova.',
    quickSecurityRotateError: 'Não foi possível rotacionar a chave secreta. Tente novamente.',
    quickSecurityGuideIntroTitle: 'Como conectar de forma simples',
    quickSecurityGuideSteps: [
      {
        title: '1. Guarde sua chave secreta (sl_core_...) em local privado',
        body: 'Copie a chave em Tráfego → Segurança e mantenha-a apenas no seu servidor, automação ou bot (nunca em código público do navegador).',
      },
      {
        title: '2. Envie a chave no cabeçalho HTTP X-SearchLink-Signature',
        body: 'Sem precisar programar criptografia: basta enviar o cabeçalho X-SearchLink-Signature com sua chave secreta (ou X-SearchLink-Secret) nas chamadas POST ou GET ao endpoint. Se preferir assinatura HMAC-SHA256 (sha256=...) em POST, ela também funciona.',
      },
      {
        title: '3. Ative manualmente ou no primeiro envio válido',
        body: 'Ligue a chave de Segurança rápida para bloquear terceiros na hora (salva automaticamente), ou deixe em espera para ativar automaticamente na primeira requisição com o cabeçalho válido.',
      },
    ],
    quickSecurityGuideAutoNote:
      'Importante: X-SearchLink-Signature é um cabeçalho HTTP enviado na requisição ao endpoint (não uma variável de ambiente no Render). Quando ativa, chamadas sem esse cabeçalho ou assinatura recebem HTTP 403 sem gastar cota.',
    quickSecuritySchemaJsonTitle: 'No-code pronto para copiar',
    serviceEndpointQuickSecretLabel: 'Chave de Segurança rápida (opcional)',
    serviceEndpointQuickSecretPlaceholder: 'Cole sl_core_... se a Segurança rápida estiver ativa',
    trafficSuspendTitle: 'Suspender',
    trafficSuspendBtn: 'Suspender',
    trafficResumeBtn: 'Retomar',
    trafficSuspendAutoResumeLabel: 'Tempo de ativação automática',
    trafficSuspendAutoResumeDesc:
      'Remove a pausa 503 ao chegar a zero sem depender de fuso horário.',
    trafficSuspendHoursLabel: 'Horas',
    trafficSuspendMinutesLabel: 'Minutos',
    trafficSuspendSecondsLabel: 'Segundos',
    trafficSuspendCustomMsgLabel: 'Mensagem personalizada',
    trafficSuspendCustomMsgDesc:
      'Texto retornado junto com o HTTP 503 enquanto a pausa estiver ativa.',
    trafficSuspendCustomMsgPlaceholder:
      'Serviço suspenso temporariamente. Tente novamente mais tarde.',
    trafficSuspendApplyBtn: 'Aplicar',
    trafficSuspendSavingBtn: 'Salvando…',
    trafficSuspendStatusActive: 'Tráfego pausado (HTTP 503)',
    trafficSuspendStatusIndefinite: 'Ativo até você clicar em Retomar',
    trafficSuspendStatusCountdown: (formatted) =>
      `Reativação automática em ${formatted}`,
    trafficSuspendNeedDurationError:
      'Informe pelo menos 1 hora, minuto ou segundo para o temporizador.',
    trafficSuspendError: 'Não foi possível atualizar a suspensão do serviço.',
    trafficSuspendSavedOk: 'Salvo',
    trafficSuspendTapOutsideSaveHint: 'Toque fora para salvar',
    trafficSuspendDesktopAutoSaveHint: 'Salva automaticamente ao sair do campo',
    trafficFilterTitle: 'Filtrar',
    trafficFilterMenuMinute: 'Por minuto',
    trafficFilterMenuHour: 'Por hora',
    trafficFilterMenuDay: 'Por dia',
    trafficFilterMenuTotal: 'No total',
    trafficFilterBackToMenuAria: 'Voltar para opções de tráfego',
    trafficFilterCardMinuteTitle: 'Requisições por minuto',
    trafficFilterCardHourTitle: 'Requisições por hora',
    trafficFilterCardDayTitle: 'Requisições por dia',
    trafficFilterCardTotalTitle: 'Requisições no total',
    menuDeleteService: 'Excluir',
    deleteServiceConfirmText: (name) =>
      `Excluir "${name}"? Sua API Key e produtos publicados serão excluídos permanentemente.`,
    deleteServiceError: 'Não foi possível excluir o serviço. Tente novamente.',
    servicesOverLimitNotice: (count, max) =>
      `Você mantém ${count} serviços ativos (limite atual: ${max}). Eles seguem no ar; para criar um novo, libere espaço ou atualize seu plano.`,
    viewPlansLink: 'Ver planos',
    apiHelpLink: 'Ajuda',
    apiHelpTitle: 'Ajuda',
    apiHelpCloseAria: 'Fechar ajuda da API',
    apiHelpUseTitle: 'Como usar sua API Key',
    apiHelpUseBody:
      'Envie esta chave nas suas requisições HTTP para o endpoint do serviço usando qualquer um dos cabeçalhos abaixo:',
    apiHelpHeadersLabel: 'Cabeçalhos compatíveis:',
    apiHelpSecurityTitle: 'Segurança e rotação',
    apiHelpSecurityBodyRaw:
      'Por segurança, a chave fica oculta com pontos. Se precisar invalidar a atual, use Rotacionar para gerar uma nova na hora; a chave anterior deixa de funcionar imediatamente.',
    apiHelpSecurityBodyPrefixOnly:
      'Por segurança, apenas o prefixo é salvo na nuvem após criar ou rotacionar a chave em outro navegador. Use Rotacionar para gerar uma chave completa nova e substituir a anterior na hora.',
    apiHelpStatusTitle: 'Estado do serviço',
    apiHelpStatusBody:
      'Quando o serviço está ativo, ele responde normalmente às consultas do endpoint e do BotVex Asistente. Se for pausado, as requisições externas são recusadas até reativar.',
  },
  store: {
    emptyDescDesktop:
      'Este serviço ainda não possui produtos salvos para exibir.',
    emptyDescMobile: 'Este serviço ainda não possui produtos para exibir.',
    emptyTitle: 'Sem produtos nesta loja',
    noImage: 'Sem imagem',
    tapToCollapse: 'Toque para recolher o nome',
    tapToExpandFull: (name) => `Toque para ver completo: ${name}`,
    unnamedProduct: 'Produto sem nome',
  },
  pipeline: {
    backToMappedAria: 'Voltar ao mapeamento JSON',
    benefits: [
      {
        id: 'speed',
        title: 'Pronto em segundos',
        description:
          'Otimiza imagens em WebP e envia direto para a CDN sem configuração manual.',
      },
      {
        id: 'clean-urls',
        title: 'URLs limpas para bots',
        description:
          'Links curtos e imutáveis prontos para WhatsApp, Telegram ou qualquer API.',
      },
      {
        id: 'easy-anywhere',
        title: 'Fácil pelo celular',
        description:
          'Envie fotos da galeria ou extraia qualquer site instantaneamente.',
      },
      {
        id: 'ready-to-share',
        title: 'Catálogo estruturado',
        description:
          'A IA identifica nomes, categorias e descrições prontos em JSON ou PDF.',
      },
    ],
    clickToViewTitle: (alt) => `Clique para ampliar: ${alt}`,
    closeEditorBackAria: 'Fechar editor e voltar',
    closeEditorTitle: 'Fechar editor',
    closeExpandedAria: 'Recolher visualização ampliada',
    closeFullscreenAria: 'Fechar imagem em tela cheia',
    closeImageAria: 'Fechar imagem',
    congratsBodyDesktop: (count) =>
      `Seu catálogo com ${count} produto${count === 1 ? '' : 's'} está otimizado, mapeado na BotVex API e pronto para conectar a qualquer canal.`,
    congratsBodyMobile: (count) =>
      `${count} produto${count === 1 ? '' : 's'} otimizado${count === 1 ? '' : 's'} e pronto${count === 1 ? '' : 's'} para usar no seu chatbot ou loja.`,
    congratsTitleDesktop: 'Automação concluída!',
    congratsTitleMobile: 'Tudo pronto!',
    copyAllJsonAria: 'Copiar todo o JSON do catálogo',
    copyApiAria: 'Copiar API Key',
    copyApiTitle: 'Copiar API Key',
    copyEndpointAria: 'Copiar URL do endpoint',
    copyEndpointTitle: 'Copiar endpoint',
    copyJsonOfAria: (name) => `Copiar JSON de ${name}`,
    copyJsonTitle: 'Copiar JSON',
    copyUrlOfAria: (label) => `Copiar URL de ${label}`,
    copyUrlTitle: 'Copiar URL',
    couldNotMap: 'Não foi possível mapear este item.',
    couldNotReceive: 'Não foi possível obter a URL final.',
    credentialsReadyHint:
      'Use esta chave e endpoint no WhatsApp, Telegram ou no seu servidor backend.',
    credentialsReadyTitle: 'Credenciais ao vivo prontas',
    doubleClickFullscreen: (alt) => `Clique duplo para tela cheia: ${alt}`,
    elementsCount: (count) => `${count} ite${count === 1 ? 'm' : 'ns'}`,
    enlargeLeftAria: (alt) => `Ampliar imagem ${alt}`,
    expandedImagesAria: 'Visualização ampliada de imagens',
    expandedMetadataAria: 'Visualização ampliada de metadados',
    generatedApiTitle: 'API Key e Endpoint gerados',
    generatedApisLink: 'Ver API Key gerada',
    generatedEndpointLink: 'Ver Endpoint ao vivo',
    generatingApiKey: 'Gerando API Key…',
    generatingEndpoint: 'Gerando endpoint…',
    goToLifecycleAria: 'Ver ciclo de vida e credenciais',
    mobileCarouselAria: 'Carrossel de catálogo e IA',
    mobileCompressionAria: 'Progresso de compressão e envio',
    openOriginalImageTitle: (alt) => `Abrir imagem original: ${alt}`,
    pdfActions: {
      json: 'Baixar PDF JSON',
      images: 'Baixar PDF de Imagens',
      urls: 'Baixar PDF de URLs',
      metadata: 'Baixar PDF de Metadados',
      all: 'Baixar Catálogo Completo (PDF)',
      openEditor: 'Ver JSON no editor',
      schema: 'Baixar no-code',
    },
    productJsonLabel: 'JSON do produto',
    readOnlyEditorAria: 'Editor JSON somente leitura',
    searchingImages: 'Extraindo imagens…',
    showJsonAria: (isExpanded, name) =>
      isExpanded ? `Ocultar JSON de ${name}` : `Ver JSON de ${name}`,
    stageCompressingTitle: 'Comprimindo imagens…',
    stageEditorTitle: 'Editor JSON',
    stageImagesTitle: 'Imagens do catálogo',
    stageLifecycleFullTitle: 'Ciclo de vida · BotVex API',
    stageLifecycleTitle: 'Ciclo de vida',
    stageMappedDoneTitle: 'Mapeamento concluído',
    stageMappingTitle: 'Mapeando com IA…',
    stageMetadataTitle: 'URLs limpas',
    stageProductivityTitle: 'Produtividade',
    stageReceivingTitle: 'Recebendo URLs finais…',
    stageUploadingTitle: 'Enviando para o BotVex Cloud…',
    stageViewApiTitle: 'Sua API pronta',
    removePreviewImageAria: (name) => `Remover ${name} do lote`,
    tapBorderToExpand: 'Toque na borda para ampliar',
    useAsBackgroundAria: (alt) => `Usar ${alt} como fundo`,
    viewInBackgroundTitle: (alt) => `Ver ${alt} como fundo`,
    viewProductAria: (name) => `Ver produto ${name}`,
    viewYourOrg: 'Abrir Organização e testar na IA',
    whyUseSearchLink: 'Por que usar o BotVex API?',
    whyUseSearchLinkAria: 'Benefícios do BotVex API',
  },
  connectServer: {
    title: 'Conecte seu servidor',
    serverUrlLabel: 'Cole a URL do seu servidor',
    serverUrlPlaceholder: 'https://seu-servidor.com/webhook',
    serverUrlAria: 'URL do seu servidor',
    showUrlAria: 'Ver URL do servidor',
    hideUrlAria: 'Ocultar URL do servidor',
    chooseServiceLabel: 'Escolha seu serviço',
    chooseServicePlaceholder: 'Selecione um serviço',
    chooseServiceMenuAria: 'Selecionar serviço para sincronizar',
    allServicesSelected: 'Todos os seus serviços',
    syncAllOption: 'Sincronizar todos',
    newServicesSelected: 'Novos serviços',
    syncNewServicesOption: 'Novos serviços',
    noServicesHint: 'Você ainda não tem serviços criados',
    secretKeyLabel: 'Chave de conexão',
    secretKeyAria: 'Chave de conexão do servidor',
    showSecretAria: 'Ver chave de conexão',
    hideSecretAria: 'Ocultar chave de conexão',
    copySecretAria: 'Copiar chave de conexão',
    secretHelpTrigger: 'Não sabe o que fazer? Ajuda',
    secretHelpTitle: 'Como conectar com sua chave de conexão',
    secretHelpCloseAria: 'Fechar guia da chave de conexão',
    secretHelpWhyTitle: 'Para que serve esta chave de conexão?',
    secretHelpWhyBody:
      'É a senha privada compartilhada apenas entre a BotVex API e o seu servidor. Sempre que a BotVex API envia atualizações, ela assina a requisição com essa chave para que o servidor confirme que veio da sua conta e bloqueie desconhecidos.',
    secretHelpVarRuleTitle: 'O que você precisa configurar no servidor',
    secretHelpVarRuleBody:
      'Em quase todos os provedores o processo é igual: abra as variáveis de ambiente do projeto, crie a variável com o nome exato abaixo e cole como valor a chave de conexão copiada em Conecte seu servidor.',
    secretHelpVarNameLabel: 'Nome da variável:',
    secretHelpExampleValueLabel: 'Exemplo de chave de conexão:',
    secretHelpExampleValue: 'sl_whsec_exemplo9f4a2c8b1d07e6a3c5b2f8e1a9d4c7b0',
    secretHelpExampleHint:
      '(Isto é apenas um exemplo de formato; cole a sua própria chave secreta).',
    secretHelpProvidersTitle: 'Como configurar nos servidores mais usados',
    secretHelpProviders: [
      {
        id: 'render',
        name: 'Render',
        steps: [
          'Abra seu Web Service no Render (você pode usar o código de Rápido e executável).',
          'Deixe Build Command vazio ou npm install, e em Start Command coloque npm start.',
          'Acesse Environment → Environment Variables → Add Environment Variable.',
          'Em Key coloque SEARCHLINK_WEBHOOK_SECRET e em Value cole a sua chave secreta.',
          'Salve as alterações e aguarde o deploy finalizar no Render.',
        ],
      },
      {
        id: 'cloudflare',
        name: 'Cloudflare',
        steps: [
          'Abra seu projeto no Cloudflare Workers ou Pages pelo painel.',
          'Acesse Settings → Variables and Secrets → Add.',
          'Escolha o tipo Secret, nomeie como SEARCHLINK_WEBHOOK_SECRET e cole sua chave secreta.',
          'Salve e faça um novo deploy do Worker para ativar o segredo.',
        ],
      },
      {
        id: 'railway',
        name: 'Railway / Fly.io',
        steps: [
          'Selecione seu serviço no projeto e abra a aba Variables.',
          'Adicione uma nova variável chamada SEARCHLINK_WEBHOOK_SECRET.',
          'Cole a chave secreta como valor e salve; o serviço reinicia automaticamente.',
        ],
      },
      {
        id: 'vercel',
        name: 'Vercel',
        steps: [
          'Abra seu projeto na Vercel e vá em Settings → Environment Variables.',
          'Em Name digite SEARCHLINK_WEBHOOK_SECRET e em Value cole a sua chave secreta.',
          'Salve a variável e faça um Redeploy para aplicar em produção.',
        ],
      },
      {
        id: 'vps',
        name: 'VPS / Servidor próprio',
        steps: [
          'Na pasta do servidor, crie ou edite o arquivo .env ao lado de server.mjs.',
          'Adicione a linha SEARCHLINK_WEBHOOK_SECRET=sua_chave_secreta e salve.',
          'Execute npm start (ou reinicie o PM2/Docker) para carregar a variável.',
        ],
      },
    ],
    secretHelpFinalStepTitle: 'Último passo: colar a URL e sincronizar',
    secretHelpFinalStepBody:
      'Quando o servidor estiver no ar com essa variável salva, copie a URL do webhook (por exemplo https://seu-servidor.onrender.com/webhook), volte aqui, cole no campo URL, escolha quais serviços enviar e toque em Sincronizar.',
    syncAction: 'Sincronizar',
    syncingAction: 'Sincronizando…',
    validationUrlRequired: 'Cole primeiro a URL do seu servidor.',
    validationUrlInvalid: 'Informe uma URL válida com http:// ou https://.',
    validationServiceRequired: 'Escolha um serviço, "Sincronizar todos" ou "Novos serviços".',
    noServicesToSync: 'Você ainda não tem serviços para sincronizar.',
    authRequired: 'Entre novamente para sincronizar.',
    syncSuccess: (srv, prod, ms) =>
      `Sincronizado: ${srv} ${srv === 1 ? 'serviço' : 'serviços'} (${prod} ${prod === 1 ? 'produto' : 'produtos'}) em ${ms} ms.`,
    syncNewServicesSuccess: (ms) =>
      `Conectado no modo Novos serviços em ${ms} ms. Cada novo serviço criado será enviado automaticamente.`,
    syncNetworkError: 'Não foi possível conectar à BotVex API para sincronizar.',
    syncLiabilityConfirmText:
      'Ao aceitar, você confirma que toda a responsabilidade por disponibilidade, quedas, segurança e clientes atendidos recai exclusivamente sobre o seu servidor em qualquer circunstância.',
    disconnectAction: 'Desconectar',
    disconnectingAction: 'Desconectando…',
    disconnectConfirmPrompt:
      'Ao desconectar seu servidor, as atualizações automáticas serão interrompidas e as requisições das suas APIs voltarão a ser processadas diretamente na BotVex API dentro dos limites do seu plano atual. Para continuar, digite:',
    disconnectConfirmPhrase: 'estou de acordo',
    disconnectConfirmPlaceholder: 'estou de acordo',
    disconnectConfirmInputAria: 'Digite estou de acordo para desconectar seu servidor',
    disconnectSuccess:
      'Servidor desconectado. As requisições agora voltam a ser processadas pela BotVex API.',
    disconnectNetworkError:
      'Não foi possível conectar à BotVex API para desconectar seu servidor.',
    quickServerTitle: 'Rápido e executável',
    quickServerFilesAria: 'Arquivos do servidor Rápido e executável',
    downloadQuickServerZipAria: 'Baixar servidor Rápido e executável em ZIP',
    downloadQuickServerZipTitle: 'Baixar ZIP',
    copyQuickServerFileAria: 'Copiar código deste arquivo',
    swipeHintLabel: 'Deslize',
    swipeToQuickServerAria: 'Deslize para ver o código de Rápido e executável',
    backToConnectServerAria: 'Voltar para Conecte seu servidor',
    testRequestAction: 'Fazer requisição de teste',
    testServerTitle: 'Teste de servidor',
    testConsentPrompt:
      'Você aceita que façamos a avaliação enviando uma requisição ao seu servidor para trazer todas as imagens registradas?',
    testRunningLabel: 'Avaliando a resposta do seu servidor…',
    testEmptyCatalogNote:
      'Seu servidor respondeu corretamente, mas ainda não possui produtos nem imagens armazenadas.',
    testStatusLabel: 'Status',
    testLatencyLabel: 'Latência',
    testImagesCountLabel: 'Imagens',
    testRetryAction: 'Avaliar novamente',
    testCloseAria: 'Fechar teste de servidor',
    updatesMenuAction: 'Suas atualizações',
    updatesTitle: 'Suas atualizações',
    updatesCloseAria: 'Fechar suas atualizações',
    updatesBackToListAria: 'Voltar para suas atualizações',
    updatesEmptyText: 'Você não tem nenhuma atualização',
    updatesCopyPayloadAria: 'Copiar texto enviado',
    updatesEditorAria: 'Editor visual da atualização enviada',
    updatesTitleManualAll: 'Sincronização de todos os serviços',
    updatesTitleManualSingle: (name) =>
      name ? `Sincronização: ${name}` : 'Sincronização de serviço',
    updatesTitleNewHandshake: 'Conexão em Novos serviços',
    updatesTitleServiceCreated: (name) =>
      name ? `Novo serviço: ${name}` : 'Novo serviço enviado',
    updatesTitleServiceUpdated: (name) =>
      name ? `Atualização: ${name}` : 'Serviço atualizado',
    updatesOpenItemAria: (title, date) => `Ver atualização ${title} de ${date}`,
    secretKeyMenuAction: 'Sua chave de conexão',
    secretKeyViewTitle: 'Sua chave de conexão',
    secretKeyCloseAria: 'Fechar sua chave de conexão',
    rotateKeyAction: 'Rotacionar chave',
    rotatingKeyAction: 'Rotacionando chave…',
    rotateConfirmPrompt:
      'Ao rotacionar sua chave de conexão, a chave atual deixará de funcionar imediatamente e você aceita que seu servidor será desconectado automaticamente para que você possa reconectá-lo com a nova chave de conexão. Para confirmar, digite:',
    rotateConfirmInputAria: 'Digite estou de acordo para rotacionar sua chave de conexão',
    rotateSuccess:
      'Chave de conexão rotacionada. Copie-a, atualize no seu servidor e reconecte quando estiver pronto.',
    rotateNetworkError:
      'Não foi possível concluir a rotação da sua chave de conexão. Tente novamente.',
    resyncAction: 'Reenviar sincronização',
    resyncingAction: 'Reenviando…',
    updatesTitleResync: 'Reenvio de sincronização',
    testCatalogKeyLabel: 'CATALOG_API_KEY (opcional)',
    testCatalogKeyPlaceholder: 'Apenas se você protegeu GET /api/catalog',
    testCatalogKeyAria: 'Chave opcional CATALOG_API_KEY para testar seu servidor',
    testShowCatalogKeyAria: 'Mostrar CATALOG_API_KEY',
    testHideCatalogKeyAria: 'Ocultar CATALOG_API_KEY',
  },
  advancedSettings: {
    title: 'Configurações avançadas',
    confirmPromptAria: 'Confirmação de ação nas configurações avançadas',
    r2DeleteTitle: 'Apagar todas as imagens do R2',
    r2DeleteButton: 'Apagar',
    r2DeleteConfirmText:
      'Esta ação apagará permanentemente todas as imagens que você publicou e salvou no R2. Seus links atuais deixarão de carregar e esta operação é executada sob sua responsabilidade. Deseja continuar?',
    clearBrowserDataTitle: 'Limpar todos os dados de navegação',
    clearBrowserDataButton: 'Confirmar',
    clearBrowserDataConfirmText:
      'Todos os dados locais de navegação, cookies e cache da BotVex API neste dispositivo serão apagados, encerrando sua sessão para que você precise entrar novamente com o Google. Esta ação é executada sob sua responsabilidade.',
    deleteAccountTitle: 'Excluir conta Google definitivamente',
    deleteAccountButton: 'Confirmar',
    deleteAccountConfirmText:
      'Sua conta vinculada ao Google será excluída definitivamente junto com sua organização, serviços, chaves e imagens associadas, sem possibilidade de recuperação. Esta ação é executada sob sua total responsabilidade.',
    deleteAccountPaidPlanConfirmText:
      'Ao confirmar, você aceita que ao excluir sua conta perderá seu plano pago ativo (sua assinatura será cancelada) e, se entrar novamente na plataforma, entrará com o plano gratuito.',
    pauseAllApisTitle: 'Pausar todas as APIs ativas',
    pauseAllApisButton: 'Confirmar',
    pauseAllApisConfirmText:
      'Todas as API Keys ativas de todos os seus serviços serão pausadas imediatamente e não responderão requisições até que você as reative manualmente. Esta ação é executada sob sua responsabilidade.',
    r2PurgeSuccess: (count) =>
      count > 0
        ? `${count} ${count === 1 ? 'imagem foi removida' : 'imagens foram removidas'} do R2 e seus catálogos publicados foram limpos.`
        : 'Suas mídias no R2 e catálogos publicados foram limpos.',
    r2EmptyError: 'Você não tem imagens no R2.',
    noActiveApisError: 'Você não tem APIs ativas para pausar.',
    pauseApisSuccess: (count) =>
      count > 0
        ? `${count} ${count === 1 ? 'serviço foi pausado' : 'serviços foram pausados'} e todas as API Keys ativas foram desativadas.`
        : 'Todas as API Keys ativas foram pausadas.',
    thingsYouCanDoTitle: 'Coisas que você pode fazer agora',
    unfreezeApisSubtitle: 'Despausar seus serviços',
    unfreezeApisButton: 'Descongelar',
    unfreezeApisSuccess: (count) =>
      count > 0
        ? `${count} ${count === 1 ? 'serviço foi descongelado' : 'serviços foram descongelados'} e todas as suas APIs voltaram a funcionar.`
        : 'Todas as suas APIs voltaram a funcionar.',
    actionErrorFallback: 'Não foi possível concluir a operação. Tente novamente.',
  },
  plans: {
    sectionAria: 'Planos disponíveis',
    sectionTitle: 'Planos',
    pageTitleDesktop: 'Planos BotVex API',
    pageTitleMobile: 'Planos',
    pageSubtitle:
      'Capacidades pensadas para escalar seus catálogos, APIs e ferramentas da BotVex API.',
    closePageAria: 'Voltar ao início',
    perMonth: '/mês',
    getPlanLabel: 'Obter',
    buyPlanLabel: 'Comprar',
    currentPlanLabel: 'Plano atual',
    openingCheckoutLabel: 'Abrindo pagamento...',
    openingPortalLabel: 'Abrindo portal...',
    manageBillingLabel: 'Gerenciar cobrança',
    openPortalLinkLabel: 'Abrir portal de cobrança',
    sandboxBadgeLabel: 'Modo de teste Sandbox',
    confirmTextAction: 'Confirmar',
    applyingChangeLabel: 'Aplicando...',
    cancelSubscriptionLink: 'Cancelar assinatura',
    resumePlanLink: 'Retomar plano',
    keepCurrentPlanLink: 'Manter plano atual',
    viewPlansLink: 'Ver planos',
    scheduledTargetBadge: (date) =>
      date ? `Agendado para ${date}` : 'Agendado para o próximo ciclo',
    scheduledDowngradeBanner: (targetPlanName, date) =>
      date
        ? `Alteração para ${targetPlanName} agendada para ${date}.`
        : `Alteração para ${targetPlanName} agendada para o próximo ciclo.`,
    scheduledCancelBanner: (date) =>
      date
        ? `Renovação pausada · ativo até ${date}.`
        : 'Renovação pausada · volta ao Gratuito no fim do ciclo.',
    pastDueBanner: (date) =>
      date
        ? `Falha na renovação · atualize seu cartão antes de ${date}.`
        : 'Falha na renovação · atualize seu método de pagamento no portal.',
    refundPendingBanner:
      'Solicitação de reembolso em análise · sua conta voltou ao Plano Gratuito enquanto é processada.',
    upgradePreviewPrompt: (targetName, amountLabel) =>
      amountLabel
        ? `Upgrade imediato para ${targetName}: cobrança proporcional hoje de ${amountLabel}.`
        : `Upgrade imediato para ${targetName} com cobrança proporcional hoje.`,
    downgradePreviewPrompt: (currentName, targetName, date) =>
      date
        ? `Você mantém ${currentName} até ${date} e depois muda para ${targetName}, preservando todos os serviços e imagens.`
        : `Você mantém ${currentName} até o fim do ciclo e depois muda para ${targetName} sem apagar serviços nem imagens.`,
    restorePreviewPrompt: (planName) =>
      `A alteração agendada será cancelada e seu plano ${planName} seguirá ativo sem cobrança extra hoje.`,
    cancelPromptText: (currentName, date) =>
      date
        ? `Pausar a renovação do plano ${currentName}? Você segue com acesso até ${date} e depois volta ao Gratuito preservando seus serviços e imagens.`
        : `Pausar a renovação do plano ${currentName}? No fim do ciclo a conta volta ao Gratuito mantendo seus serviços e imagens.`,
    cancelAlreadyScheduledNotice: (date) =>
      date
        ? `O cancelamento já está agendado para ${date}.`
        : 'O cancelamento no fim do ciclo já está agendado.',
    changeUpgradedSuccess: (targetName) =>
      `Sua conta já está ativa no plano ${targetName}.`,
    changeDowngradeScheduledSuccess: (targetName, date) =>
      date
        ? `Mudança para ${targetName} agendada para ${date}. Você mantém o plano atual até lá.`
        : `Mudança para ${targetName} agendada para o próximo ciclo.`,
    changeRestoredSuccess: (planName) =>
      `Seu plano ${planName} voltou a ficar ativo sem alterações pendentes.`,
    cancelScheduledSuccess: (date) =>
      date
        ? `Renovação pausada. Seu plano continua ativo até ${date}.`
        : 'Renovação pausada para o fim do ciclo atual.',
    resumedSuccess: (planName) =>
      `Renovação retomada. Seu plano ${planName} segue ativo.`,
    customerPaymentsDocLabel: 'Documentação de pagamentos e clientes',
    freeAlreadyNotice: 'Sua conta já está no plano Gratuito.',
    freeCancelViaPortalNotice:
      'Para voltar ao plano Gratuito ao fim do ciclo, use "Gerenciar cobrança".',
    checkoutActivatedNotice: (planName) =>
      `Pagamento confirmado. Seu plano ${planName} já está ativo.`,
    checkoutSingleMonthActivatedNotice: (planName, date) =>
      date
        ? `Pagamento confirmado. Seu plano ${planName} está ativo até ${date} sem cobranças automáticas no próximo mês.`
        : `Pagamento confirmado. Seu plano ${planName} está ativo neste mês sem renovação automática ao fim do ciclo.`,
    autoRenewPromptText: (planName) =>
      `Você deseja que sejam feitas cobranças automáticas mensais na sua conta ao contratar ${planName}?`,
    autoRenewAcceptLabel: 'Sim, cobranças automáticas',
    autoRenewSingleMonthLabel: 'Não, só este mês',
    checkoutVerifyingNotice: 'Confirmando pagamento e ativando seu plano...',
    sandboxNotConfiguredNotice: () =>
      'Os pagamentos online para este plano ainda não estão configurados no servidor. Conclua a configuração do Creem e tente novamente.',
    getPlanPendingNotice: (planName) =>
      `O checkout da Creem para o ${planName} está temporariamente indisponível. Verifique a configuração do plano e tente novamente.`,
    scrollPrevAria: 'Ver planos anteriores',
    scrollNextAria: 'Ver próximos planos',
    docsSectionAria: 'Documentação de assinaturas e planos',
    subscriptionsDocLabel: 'Documentação de assinaturas',
    backToPlansLabel: 'Voltar aos planos',
    planDetailsAria: 'Detalhes do plano',
    viewPlanSpecsDoc: 'Ver documentação técnica deste plano',
    planDocLabels: {
      free: 'Documentação do plano gratuito',
      plus: 'Documentação de plano Plus',
      plusMax: 'Documentação de plano Plus+',
      pro: 'Documentação de plano Pro',
      proMax: 'Documentação de plano Pro+',
    },
    free: {
      cardAria: 'Plano Gratuito',
      name: 'Gratuito',
      subtitle: 'Ideal para testar a BotVex API e publicar seu primeiro catálogo',
      price: '$0',
      features: [
        '20 imagens totais na sua conta',
        'Até 3 serviços e APIs ativos',
        '1.000 requisições/mês na BotVex API',
        'Limites: 20/min · 150/h · 400/dia',
        'Anti-rajadas até 8 req/s (12 em 3s)',
        '2 edições de imagem de teste/mês',
        'Minha loja, API Key e exportação JSON/ZIP',
        'Banco público: 1 busca a cada 3 min',
        'BotVex Asistente: 5 consultas/dia',
      ],
    },
    plus: {
      cardAria: 'Plano Plus',
      name: 'Plus',
      subtitle: 'Para projetos ativos em nossos servidores ou no seu servidor',
      price: '$9',
      features: [
        '80 imagens totais na sua conta',
        'Até 5 serviços e APIs ativos',
        '8.000 requisições/mês na BotVex API',
        'Limites: 60/min · 600/h · 2.000/dia',
        'Anti-rajadas até 15 req/s (25 em 3s)',
        '12 edições de imagem/mês (2/dia)',
        'Conecte seu servidor incluído (ilimitado + sync)',
        'Modo Agência, Minha loja e segurança rápida HMAC',
        'Banco público: 8 buscas/min',
        'BotVex Asistente: 20 consultas/dia',
        'Exportação PDF de tráfego, JSON e ZIP completo',
      ],
    },
    plusMax: {
      cardAria: 'Plano Plus+',
      name: 'Plus+',
      subtitle: 'Ideal para catálogos ativos com consultas diárias na nuvem ou seu servidor',
      price: '$15',
      features: [
        '160 imagens totais na sua conta',
        'Até 10 serviços e APIs ativos',
        '25.000 requisições/mês na BotVex API',
        'Limites: 120/min · 1.500/h · 5.000/dia',
        'Anti-rajadas até 25 req/s (40 em 3s)',
        '30 edições de imagem/mês (5/dia)',
        'Conecte seu servidor incluído (ilimitado + sync)',
        'Modo Agência, Minha loja e segurança rápida HMAC',
        'Banco público: 15 buscas/min',
        'BotVex Asistente: 50 consultas/dia',
        'Exportação PDF de tráfego, JSON e ZIP completo',
      ],
    },
    pro: {
      cardAria: 'Plano Pro',
      name: 'Pro',
      subtitle: 'Ideal para negócios em crescimento com tráfego constante',
      price: '$29',
      features: [
        '350 imagens totais na sua conta',
        'Até 20 serviços e APIs ativos',
        '75.000 requisições/mês na BotVex API',
        'Limites: 200/min · 3.000/h · 12.000/dia',
        'Anti-rajadas até 40 req/s (65 em 3s)',
        '75 edições de imagem/mês (10/dia)',
        'Conecte seu servidor incluído (ilimitado + sync)',
        'Modo Agência, Minha loja e segurança rápida HMAC',
        'Banco público: 20 buscas/min',
        'BotVex Asistente: 120 consultas/dia',
        'Exportação PDF de tráfego, JSON e ZIP completo',
      ],
    },
    proMax: {
      cardAria: 'Plano Pro+',
      name: 'Pro+',
      subtitle: 'Capacidade máxima para operação contínua e agências',
      price: '$49',
      features: [
        '600 imagens totais na sua conta',
        'Até 50 serviços e APIs ativos',
        '150.000 requisições/mês na BotVex API',
        'Limites: 300/min · 6.000/h · 25.000/dia',
        'Anti-rajadas até 60 req/s (100 em 3s)',
        '150 edições de imagem/mês (20/dia)',
        'Conecte seu servidor incluído (ilimitado + sync)',
        'Modo Agência, Minha loja e segurança rápida HMAC',
        'Banco público: 30 buscas/min',
        'BotVex Asistente: 250 consultas/dia',
        'Exportação PDF de tráfego, JSON e ZIP completo',
      ],
    },
  },
  notifications: {
    title: 'Notificações',
    emptyTitle: 'Nenhuma notificação por enquanto',
    emptyDesc:
      'Aqui você receberá avisos oficiais sobre seus serviços, limites de tráfego, edições de imagens e novidades da BotVex API.',
    itemMenuAria: 'Opções da notificação',
    markUnread: 'Marcar como não lida',
    deleteItem: 'Excluir notificação',
    backToListAria: 'Voltar para Notificações',
    closeAria: 'Fechar Notificações',
    viewRelatedLink: 'Ver documentação relacionada',
    defaultServiceName: 'seu serviço',
    welcomeTitle: 'Bem-vindo à BotVex API!',
    welcomeBody:
      'Que bom ter você por aqui. Transforme seus catálogos em APIs prontas para qualquer IA ou bot em segundos. Aqui enviaremos avisos claros sobre serviços, tráfego e melhorias. Você pode consultar nossas Políticas de Privacidade em Documentações quando quiser.',
    serviceFirstTitle: (name) => `Parabéns pelo seu primeiro serviço (${name})!`,
    serviceFirstBody: (name, count) =>
      `Seu primeiro serviço “${name}” foi publicado com ${count} produto${count === 1 ? '' : 's'} e já está pronto para receber chamadas.`,
    serviceCreatedTitle: (name) => `Novo serviço criado: ${name}`,
    serviceCreatedBody: (name, count) =>
      `O serviço “${name}” foi criado com ${count} produto${count === 1 ? '' : 's'} mapeado${count === 1 ? '' : 's'} e seu endpoint já está ativo.`,
    serviceUpdatedTitle: (name) => `Serviço atualizado: ${name}`,
    serviceUpdatedBody: (name, added, total) =>
      `Adicionamos ${added} novo${added === 1 ? '' : 's'} produto${added === 1 ? '' : 's'} em “${name}” (total: ${total}). Seu endpoint e chave de API continuam os mesmos.`,
    serviceRejectedTitle: 'Não foi possível aprovar seu novo serviço',
    serviceRejectedBody: (reason) =>
      reason?.trim()
        ? `O catálogo não pôde ser publicado por violar nossas políticas de conteúdo (${reason.trim()}). As imagens restantes desse envio foram canceladas por segurança.`
        : 'O catálogo não pôde ser publicado porque detectamos conteúdo não permitido por nossas políticas.',
    serviceErrorTitle: 'Não foi possível concluir seu serviço agora',
    serviceErrorBody:
      'Ocorreu uma falha temporária na nossa plataforma e suas imagens foram protegidas sem publicação parcial. Pedimos desculpas pelo transtorno — estamos sempre melhorando a BotVex API. Tente novamente em instantes.',
    imageEditSuccessTitle: (prod) => `Imagem atualizada: ${prod}`,
    imageEditSuccessBody: (prod, srv) =>
      `A nova imagem de “${prod}” em ${srv} foi comprimida, salva e mapeada com sucesso.`,
    imageEditRejectedTitle: (prod) => `Edição recusada em “${prod}”`,
    imageEditRejectedBody: (prod, reason) =>
      reason?.trim()
        ? `A nova imagem de “${prod}” foi recusada pelas nossas políticas (${reason.trim()}). Sua imagem anterior foi mantida intacta.`
        : `A nova imagem de “${prod}” foi recusada pelas nossas políticas de conteúdo. Sua imagem anterior foi mantida intacta.`,
    imageEditErrorTitle: (prod) => `Não foi possível editar “${prod}”`,
    imageEditErrorBody: (prod) =>
      `Houve um problema temporário na plataforma ao processar “${prod}”. Sua imagem anterior continua segura. Desculpe o inconveniente — seguimos aprimorando o serviço.`,
    trafficFirstRequestTitle: (srv) => `Primeira requisição recebida em ${srv}`,
    trafficFirstRequestBody: (srv) =>
      `Parabéns! Seu serviço “${srv}” acabou de receber a primeira chamada real pela API.`,
    trafficLimitHourTitle: (srv) => `Limite por hora atingido em ${srv}`,
    trafficLimitHourBody: (srv, limit) =>
      limit
        ? `Seu serviço “${srv}” atingiu o limite de ${limit.toLocaleString()} requisições por hora. O acesso voltará automaticamente na próxima hora.`
        : `Seu serviço “${srv}” atingiu o limite por hora e será liberado automaticamente na próxima hora.`,
    trafficLimitDayTitle: (srv) => `Limite diário atingido em ${srv}`,
    trafficLimitDayBody: (srv, limit) =>
      limit
        ? `Seu serviço “${srv}” atingiu o máximo de ${limit.toLocaleString()} requisições diárias e será reiniciado amanhã.`
        : `Seu serviço “${srv}” atingiu o máximo de requisições do dia e será reiniciado amanhã.`,
    trafficLimitMonthTitle: (srv) => `Teto mensal do plano atingido em ${srv}`,
    trafficLimitMonthBody: (srv, limit) =>
      limit
        ? `Sua conta atingiu o teto mensal de ${limit.toLocaleString()} requisições durante o tráfego em “${srv}”. Conecte seu próprio servidor ou mude de plano para continuar sem limites.`
        : `Sua conta atingiu o teto mensal do plano ao atender “${srv}”. Conecte seu servidor ou atualize seu plano quando quiser.`,
    trafficQuickSecurityTitle: (srv) => `Segurança rápida ativada em ${srv}`,
    trafficQuickSecurityBody: (srv) =>
      `Seu servidor validou a primeira assinatura HMAC-SHA256 em “${srv}”. A partir de agora apenas requisições assinadas serão aceitas.`,
    trafficBurstDetectedTitle: (srv) => `Rajada detectada e freada em ${srv}`,
    trafficBurstDetectedBody: (srv) =>
      `A proteção anti-rajadas detectou requisições em massa ou repetidas em “${srv}” e as interrompeu imediatamente enquanto monitora se a origem insiste ou para.`,
    trafficBurstPersistedTitle: (srv) => `Bloqueio rígido aplicado em ${srv}`,
    trafficBurstPersistedBody: (srv, secs) =>
      `A origem da rajada em “${srv}” insistiu após o aviso. O servidor aplicou um bloqueio automático de ${secs} segundos para proteger sua cota.`,
    trafficBurstStoppedTitle: (srv) => `Rajada encerrada com sucesso em ${srv}`,
    trafficBurstStoppedBody: (srv) =>
      `Após a pausa preventiva em “${srv}”, a origem parou e o tráfego voltou ao normal sem exigir bloqueio prolongado.`,
    serverConnectedTitle: 'Servidor próprio conectado com sucesso',
    serverConnectedBody: (servicesCount, productsCount) =>
      `Seu servidor foi conectado à BotVex API e sincronizou ${servicesCount} serviço${servicesCount === 1 ? '' : 's'} com ${productsCount} produto${productsCount === 1 ? '' : 's'}.`,
    serverUpdatedTitle: 'Atualização enviada ao seu servidor',
    serverUpdatedBody: (serviceName, servicesCount, productsCount) =>
      serviceName
        ? `Enviamos a atualização de “${serviceName}” para o seu servidor (${servicesCount} serviço${servicesCount === 1 ? '' : 's'}, ${productsCount} produto${productsCount === 1 ? '' : 's'}).`
        : `Seu servidor recebeu uma sincronização completa com ${servicesCount} serviço${servicesCount === 1 ? '' : 's'} e ${productsCount} produto${productsCount === 1 ? '' : 's'}.`,
    freePlanLabel: 'Gratuito',
    billingPlanActivatedTitle: (planName) => `Plano ${planName} ativo`,
    billingPlanActivatedBody: (planName, previousPlanName) =>
      previousPlanName && previousPlanName !== planName
        ? `Sua assinatura mudou de ${previousPlanName} para ${planName}. Todas as cotas e ferramentas deste nível já estão ativas.`
        : `Sua assinatura do plano ${planName} foi confirmada e já está ativa na sua conta.`,
    billingDowngradeScheduledTitle: (planName) => `Alteração para ${planName} agendada`,
    billingDowngradeScheduledBody: (currentPlanName, nextPlanName, effectiveDate) =>
      effectiveDate
        ? `Você mantém seu plano ${currentPlanName} completo até ${effectiveDate}. Na renovação a conta muda para ${nextPlanName} sem desligar nem apagar seus serviços ou imagens atuais.`
        : `Você mantém seu plano ${currentPlanName} até o fim do ciclo atual e depois muda para ${nextPlanName}, mantendo seus serviços e imagens existentes intactos.`,
    billingCancelScheduledTitle: 'Renovação automática pausada',
    billingCancelScheduledBody: (currentPlanName, effectiveDate) =>
      effectiveDate
        ? `Seu plano ${currentPlanName} continuará ativo até ${effectiveDate}. Depois a conta volta para o plano Gratuito mantendo seus serviços e imagens atuais.`
        : `Seu plano ${currentPlanName} continuará ativo até o fim do período já pago e depois voltará ao Gratuito sem perder serviços nem imagens.`,
    billingPaymentFailedTitle: 'Falha no pagamento da renovação',
    billingPaymentFailedBody: (planName, graceUntil) =>
      graceUntil
        ? `Não foi possível cobrar a renovação do plano ${planName}. Atualize seu método de pagamento antes de ${graceUntil} para manter o plano ativo.`
        : `Não foi possível cobrar a renovação do plano ${planName}. Atualize seu cartão nas configurações de cobrança para manter o plano ativo.`,
    billingPlanExpiredTitle: 'Plano ajustado para Gratuito',
    billingPlanExpiredBody: (previousPlanName) =>
      previousPlanName
        ? `Seu ciclo de ${previousPlanName} terminou e a conta voltou para o plano Gratuito. Seus serviços e imagens salvos seguem ativos sob as cotas gratuitas.`
        : `Sua assinatura terminou e a conta voltou para o plano Gratuito. Seus serviços e imagens atuais seguem intactos sob as cotas gratuitas.`,
    billingRefundRequestedTitle: 'Solicitação de reembolso recebida',
    billingRefundRequestedBody: (previousPlanName) =>
      previousPlanName
        ? `Recebemos sua solicitação de reembolso para ${previousPlanName}. Enquanto está em análise, sua conta voltou imediatamente ao plano Gratuito mantendo seus serviços e imagens.`
        : `Recebemos sua solicitação de reembolso. Enquanto está em análise, sua conta voltou imediatamente ao plano Gratuito mantendo seus serviços e imagens.`,
    billingRefundProcessedTitle: 'Reembolso aprovado',
    billingRefundProcessedBody: (previousPlanName) =>
      previousPlanName
        ? `Seu reembolso de ${previousPlanName} foi processado. A conta voltou ao plano Gratuito mantendo seus serviços e imagens existentes.`
        : `Seu reembolso foi processado e a conta voltou ao plano Gratuito mantendo seus serviços e imagens existentes.`,
  },
  welcomeSurvey: {
    dialogAria: 'Pesquisa de boas-vindas',
    stepProgress: (step, total) => `${step} de ${total}`,
    backLabel: 'Voltar',
    savingLabel: 'Salvando...',
    saveErrorNotice: 'Não foi possível salvar sua resposta. Toque na opção novamente.',
    thanksMessage: 'Obrigado pelo seu tempo',
    questions: {
      role: {
        title: 'Como você se representa?',
        subtitle: 'Escolha o perfil que melhor descreve seu trabalho hoje.',
        options: {
          agency: { label: 'Agência', hint: 'Automação e clientes' },
          founder: { label: 'Fundador', hint: 'Dono de loja ou marca' },
          entrepreneur: { label: 'Empreendedor', hint: 'Projeto independente' },
          developer: { label: 'Desenvolvedor', hint: 'Integrações e APIs' },
        },
      },
      size: {
        title: 'Qual é o tamanho da sua agência ou negócio?',
        subtitle: 'Ajuda a entender a escala atual da sua operação.',
        options: {
          solo: { label: 'Só eu', hint: '1 pessoa' },
          small_team: { label: 'Equipe pequena', hint: '2 a 10 pessoas' },
          growing_team: { label: 'Em crescimento', hint: '11 a 50 pessoas' },
          enterprise: { label: 'Empresa grande', hint: 'Mais de 50 pessoas' },
        },
      },
      source: {
        title: 'Como você ficou sabendo da nossa plataforma?',
        subtitle: 'Selecione o canal principal por onde nos encontrou.',
        options: {
          search: { label: 'Google ou busca', hint: '' },
          social: { label: 'Redes sociais', hint: '' },
          video: { label: 'YouTube ou tutorial', hint: '' },
          referral: { label: 'Indicação', hint: '' },
        },
      },
      goal: {
        title: 'O que você quer fazer primeiro?',
        subtitle: 'Sua prioridade inicial dentro da plataforma.',
        options: {
          bot_catalog: { label: 'Catálogo para bots', hint: 'Conectar produtos via API' },
          automation: { label: 'Automatizar com IA', hint: 'Conectar n8n, Make ou agentes' },
          agency_mode: { label: 'Modo Agência', hint: 'Gerenciar clientes' },
          optimize_images: { label: 'Otimizar imagens', hint: 'Extrair e comprimir WebP' },
        },
      },
    },
  },
};

const DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  es: ES_DICTIONARY,
  en: EN_DICTIONARY,
  pt: PT_DICTIONARY,
};

const LOCALE_STORAGE_KEY = 'searchlink_locale_override';

function normalizeLocale(raw: string | null | undefined): SupportedLocale | null {
  if (!raw) return null;
  const base = raw.trim().toLowerCase().split(/[-_]/)[0];
  if (base === 'es' || base === 'en' || base === 'pt') return base;
  return null;
}

function getDateLocaleTag(locale: SupportedLocale): string {
  if (locale === 'en') return 'en-US';
  if (locale === 'pt') return 'pt-BR';
  return 'es-ES';
}

export function formatCreationDate(
  iso: string | undefined | null,
  locale: SupportedLocale,
  unavailableLabel: string,
): string {
  if (!iso) return unavailableLabel;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return unavailableLabel;
  try {
    return new Intl.DateTimeFormat(getDateLocaleTag(locale), {
      dateStyle: 'long',
    }).format(date);
  } catch {
    return unavailableLabel;
  }
}

interface I18nContextValue {
  locale: SupportedLocale;
  source: LocaleSource;
  countryCode: string | null;
  setManualLocale: (next: SupportedLocale) => void;
  t: TranslationDictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const GLOBAL_DEFAULT_LOCALE: SupportedLocale = 'en';

export function resolveInitialLocaleState(
  savedManualRaw: string | null | undefined,
): { locale: SupportedLocale; source: LocaleSource } {
  const saved = normalizeLocale(savedManualRaw);
  if (saved) {
    return { locale: saved, source: 'manual' };
  }
  return { locale: GLOBAL_DEFAULT_LOCALE, source: 'default' };
}

function readSavedManualLocale(): SupportedLocale | null {
  if (typeof window === 'undefined') return null;
  try {
    return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const initialState = resolveInitialLocaleState(readSavedManualLocale());

  const [locale, setLocale] = useState<SupportedLocale>(initialState.locale);
  const [source, setSource] = useState<LocaleSource>(initialState.source);
  const countryCode: string | null = null;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setManualLocale = useCallback((next: SupportedLocale) => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors cleanly
    }
    setLocale(next);
    setSource('manual');
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      source,
      countryCode,
      setManualLocale,
      t: DICTIONARIES[locale] ?? EN_DICTIONARY,
    }),
    [locale, source, setManualLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: GLOBAL_DEFAULT_LOCALE,
      source: 'default',
      countryCode: null,
      setManualLocale: () => {},
      t: EN_DICTIONARY,
    };
  }
  return ctx;
}
