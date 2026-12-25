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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
