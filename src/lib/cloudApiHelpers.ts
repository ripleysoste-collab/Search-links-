export type CloudApiPlanTier =
  | 'free'
  | 'plus'
  | 'plus_max'
  | 'pro'
  | 'pro_max';

export type CloudApiUpgradePlanId = 'plus' | 'plusMax' | 'pro' | 'proMax';

export interface CloudApiImageItem {
  id: string;
  r2Key: string;
  publicUrl: string;
  width: number;
  height: number;
  bytesBefore: number;
  bytesAfter: number;
  savingsPercent: number;
  createdAt: string;
}

export interface CloudApiUsageSummary {
  planTier: CloudApiPlanTier;
  displayName: string;
  cloudApiEnabled: boolean;
  storageUsedBytes: number;
  storageLimitBytes: number;
  maxFileBytes: number;
  compressionsMonth: number;
  compressionsTotal: number;
  monthlyCompressionsLimit: number;
  perMinuteLimit: number;
  imagesCount: number;
  audioEnabled?: boolean;
  audioSecondsUsed?: number;
  audioSecondsTotal?: number;
  monthlyAudioSecondsLimit?: number;
  maxAudioBytes?: number;
  maxAudioSecondsPerFile?: number;
  audioPerMinuteLimit?: number;
  audioRequestsTotal?: number;
  textEnabled?: boolean;
  textTokensUsed?: number;
  textTokensTotal?: number;
  monthlyTextTokensLimit?: number;
  maxTextOutputTokens?: number;
  textPerMinuteLimit?: number;
  textRequestsTotal?: number;
  visionEnabled?: boolean;
  visionImagesUsed?: number;
  visionImagesTotal?: number;
  monthlyVisionImagesLimit?: number;
  maxVisionFileBytes?: number;
  maxVisionOutputTokens?: number;
  visionPerMinuteLimit?: number;
  visionTokensUsed?: number;
  visionTokensTotal?: number;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const CLOUD_API_PLAN_FALLBACKS: Record<
  CloudApiPlanTier,
  Omit<
    CloudApiUsageSummary,
    | 'storageUsedBytes'
    | 'compressionsMonth'
    | 'compressionsTotal'
    | 'imagesCount'
    | 'audioSecondsUsed'
    | 'audioSecondsTotal'
    | 'audioRequestsTotal'
    | 'textTokensUsed'
    | 'textTokensTotal'
    | 'textRequestsTotal'
    | 'visionImagesUsed'
    | 'visionImagesTotal'
    | 'visionTokensUsed'
    | 'visionTokensTotal'
  >
> = {
  free: {
    planTier: 'free',
    displayName: 'Gratuito',
    cloudApiEnabled: true,
    storageLimitBytes: 5_242_880,
    maxFileBytes: 4_194_304,
    monthlyCompressionsLimit: 20,
    perMinuteLimit: 5,
    audioEnabled: true,
    monthlyAudioSecondsLimit: 300,
    maxAudioBytes: 4_194_304,
    maxAudioSecondsPerFile: 60,
    audioPerMinuteLimit: 5,
    textEnabled: true,
    monthlyTextTokensLimit: 100_000,
    maxTextOutputTokens: 600,
    textPerMinuteLimit: 5,
    visionEnabled: true,
    monthlyVisionImagesLimit: 20,
    maxVisionFileBytes: 4_194_304,
    maxVisionOutputTokens: 500,
    visionPerMinuteLimit: 5,
  },
  plus: {
    planTier: 'plus',
    displayName: 'Plus',
    cloudApiEnabled: true,
    storageLimitBytes: 52_428_800,
    maxFileBytes: 8_388_608,
    monthlyCompressionsLimit: 400,
    perMinuteLimit: 15,
    audioEnabled: true,
    monthlyAudioSecondsLimit: 10_800,
    maxAudioBytes: 5_242_880,
    maxAudioSecondsPerFile: 120,
    audioPerMinuteLimit: 15,
    textEnabled: true,
    monthlyTextTokensLimit: 5_000_000,
    maxTextOutputTokens: 1000,
    textPerMinuteLimit: 20,
    visionEnabled: true,
    monthlyVisionImagesLimit: 300,
    maxVisionFileBytes: 5_242_880,
    maxVisionOutputTokens: 800,
    visionPerMinuteLimit: 15,
  },
  plus_max: {
    planTier: 'plus_max',
    displayName: 'Plus+',
    cloudApiEnabled: true,
    storageLimitBytes: 157_286_400,
    maxFileBytes: 12_582_912,
    monthlyCompressionsLimit: 1200,
    perMinuteLimit: 30,
    audioEnabled: true,
    monthlyAudioSecondsLimit: 28_800,
    maxAudioBytes: 8_388_608,
    maxAudioSecondsPerFile: 180,
    audioPerMinuteLimit: 30,
    textEnabled: true,
    monthlyTextTokensLimit: 12_000_000,
    maxTextOutputTokens: 1000,
    textPerMinuteLimit: 40,
    visionEnabled: true,
    monthlyVisionImagesLimit: 900,
    maxVisionFileBytes: 8_388_608,
    maxVisionOutputTokens: 1000,
    visionPerMinuteLimit: 30,
  },
  pro: {
    planTier: 'pro',
    displayName: 'Pro',
    cloudApiEnabled: true,
    storageLimitBytes: 524_288_000,
    maxFileBytes: 20_971_520,
    monthlyCompressionsLimit: 4000,
    perMinuteLimit: 60,
    audioEnabled: true,
    monthlyAudioSecondsLimit: 72_000,
    maxAudioBytes: 15_728_640,
    maxAudioSecondsPerFile: 300,
    audioPerMinuteLimit: 60,
    textEnabled: true,
    monthlyTextTokensLimit: 25_000_000,
    maxTextOutputTokens: 1200,
    textPerMinuteLimit: 80,
    visionEnabled: true,
    monthlyVisionImagesLimit: 3000,
    maxVisionFileBytes: 10_485_760,
    maxVisionOutputTokens: 1200,
    visionPerMinuteLimit: 60,
  },
  pro_max: {
    planTier: 'pro_max',
    displayName: 'Pro+',
    cloudApiEnabled: true,
    storageLimitBytes: 1_073_741_824,
    maxFileBytes: 20_971_520,
    monthlyCompressionsLimit: 10000,
    perMinuteLimit: 120,
    audioEnabled: true,
    monthlyAudioSecondsLimit: 180_000,
    maxAudioBytes: 15_728_640,
    maxAudioSecondsPerFile: 300,
    audioPerMinuteLimit: 120,
    textEnabled: true,
    monthlyTextTokensLimit: 50_000_000,
    maxTextOutputTokens: 1500,
    textPerMinuteLimit: 150,
    visionEnabled: true,
    monthlyVisionImagesLimit: 7500,
    maxVisionFileBytes: 10_485_760,
    maxVisionOutputTokens: 1500,
    visionPerMinuteLimit: 120,
  },
};

export function normalizeCloudApiPlanTier(raw?: string | null): CloudApiPlanTier {
  switch (raw) {
    case 'plus':
    case 'plus_max':
    case 'pro':
    case 'pro_max':
      return raw;
    default:
      return 'free';
  }
}

export function getCloudApiFallbackUsage(
  planTier?: string | null,
): CloudApiUsageSummary {
  const tier = normalizeCloudApiPlanTier(planTier);
  return {
    ...CLOUD_API_PLAN_FALLBACKS[tier],
    storageUsedBytes: 0,
    compressionsMonth: 0,
    compressionsTotal: 0,
    imagesCount: 0,
    audioSecondsUsed: 0,
    audioSecondsTotal: 0,
    audioRequestsTotal: 0,
    textTokensUsed: 0,
    textTokensTotal: 0,
    textRequestsTotal: 0,
    visionImagesUsed: 0,
    visionImagesTotal: 0,
    visionTokensUsed: 0,
    visionTokensTotal: 0,
  };
}

export function isCloudApiImageUuid(value: string): boolean {
  return UUID_REGEX.test(String(value || '').trim());
}

/**
 * Resolves the exact next upgrade plan route ID from the current account plan tier.
 * Returns null on 'pro_max' (highest plan) so the "Actualizar" menu action is hidden.
 */
export function getNextCloudApiUpgradePlanId(
  planTier?: string | null,
): CloudApiUpgradePlanId | null {
  switch (planTier) {
    case 'free':
      return 'plus';
    case 'plus':
      return 'plusMax';
    case 'plus_max':
      return 'pro';
    case 'pro':
      return 'proMax';
    case 'pro_max':
      return null;
    default:
      return null;
  }
}

/**
 * Formats byte size into crisp compact text shown beneath each Cloud API image tile.
 */
export function formatCloudImageBytes(rawBytes: number): string {
  const bytes = Number.isFinite(rawBytes) && rawBytes > 0 ? rawBytes : 0;
  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return kb >= 100 ? `${Math.round(kb)} KB` : `${Number(kb.toFixed(1))} KB`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${Number(mb.toFixed(mb >= 10 ? 1 : 2))} MB`;
  }
  const gb = mb / 1024;
  return `${Number(gb.toFixed(2))} GB`;
}

/**
 * Formats storage limits cleanly (e.g. 50 MB, 150 MB, 500 MB, 1 GB, or 0 MB).
 */
export function formatCloudStorageLimit(rawBytes: number): string {
  const bytes = Number.isFinite(rawBytes) && rawBytes > 0 ? rawBytes : 0;
  if (bytes === 0) return '0 MB';
  return formatCloudImageBytes(bytes);
}

/**
 * Formats Cloud API audio seconds cleanly (e.g. "0 s", "4.2 s", "3,600 s", "72,000 s").
 */
export function formatCloudAudioSeconds(rawSeconds: number): string {
  const seconds = Number.isFinite(rawSeconds) && rawSeconds > 0 ? rawSeconds : 0;
  if (seconds === 0) return '0 s';
  if (seconds < 100 && !Number.isInteger(seconds)) {
    return `${Number(seconds.toFixed(1))} s`;
  }
  return `${Math.round(seconds).toLocaleString()} s`;
}

/**
 * Formats Cloud API monthly text tokens cleanly (e.g. "0", "850", "100K", "1.2M", "5M", "50M").
 */
export function formatCloudTextTokens(rawTokens: number): string {
  const tokens = Number.isFinite(rawTokens) && rawTokens > 0 ? Math.round(rawTokens) : 0;
  if (tokens < 1000) return tokens.toLocaleString();
  if (tokens < 1_000_000) {
    const k = tokens / 1000;
    return `${Number(k.toFixed(k >= 100 || Number.isInteger(k) ? 0 : 1))}K`;
  }
  const m = tokens / 1_000_000;
  return `${Number(m.toFixed(m >= 10 || Number.isInteger(m) ? 0 : 1))}M`;
}
