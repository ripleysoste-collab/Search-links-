import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';
import { readCurrentLocalUserInstructionTexts } from './userInstructionsLocal';

export type ImageEditStage =
  | 'red_compressing'
  | 'yellow_uploading_r2'
  | 'green_r2_url'
  | 'blue_rendering'
  | 'orange_mapping'
  | 'completed'
  | 'policy_blocked'
  | 'failed';

export interface ClientServiceImageEditJob {
  id: string;
  userId: string;
  serviceId: string;
  serviceSlug: string;
  productId: string;
  productPosition: number | null;
  sourceType: 'storage' | 'url';
  stage: ImageEditStage;
  oldImageUrl: string;
  oldR2Key: string | null;
  newImageUrl: string | null;
  newR2Key: string | null;
  mappedProduct: {
    nombre: string;
    categoria: string;
    subcategoria?: string;
    descripcion: string;
    url: string;
  } | null;
  errorMessage: string | null;
  policyBlocked: boolean;
  seenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function isTerminalImageEditStage(stage: ImageEditStage): boolean {
  return (
    stage === 'completed' ||
    stage === 'policy_blocked' ||
    stage === 'failed'
  );
}

export async function startRemoteServiceImageEdit(input: {
  serviceId: string;
  productId: string;
  productPosition: number;
  sourceType: 'storage' | 'url';
  oldImageUrl: string;
  sourceUrl?: string;
  r2Key?: string;
  uploadProof?: string;
  compressedBytes?: number;
  dataBase64?: string;
  savedPercent: number;
}): Promise<ClientServiceImageEditJob> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    throw new Error('Inicia sesión para editar imágenes.');
  }

  const userInstructions = await readCurrentLocalUserInstructionTexts();
  const response = await fetch(
    resolveApiUrl(`/api/services/${encodeURIComponent(input.serviceId)}/edit-image`),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        productId: input.productId,
        productPosition: input.productPosition,
        sourceType: input.sourceType,
        oldImageUrl: input.oldImageUrl,
        sourceUrl: input.sourceUrl,
        ...(input.r2Key
          ? {
              r2Key: input.r2Key,
              uploadProof: input.uploadProof,
              compressedBytes: input.compressedBytes,
            }
          : {
              dataBase64: input.dataBase64,
            }),
        savedPercent: input.savedPercent,
        ...(userInstructions.length > 0 ? { userInstructions } : {}),
      }),
    },
  );

  const json = (await response.json().catch(() => null)) as
    | {
        ok?: boolean;
        job?: ClientServiceImageEditJob;
        error?: string;
        policyBlocked?: boolean;
        quotaExceeded?: boolean;
        editLimitReached?: boolean;
        period?: 'day' | 'month';
        used?: number;
        limit?: number;
      }
    | null;

  if (!response.ok || !json?.ok || !json.job) {
    const err = new Error(
      json?.error || `No se pudo iniciar la edición (${response.status}).`,
    ) as Error & {
      policyBlocked?: boolean;
      quotaExceeded?: boolean;
      editLimitReached?: boolean;
      period?: 'day' | 'month';
      used?: number;
      limit?: number;
    };
    if (json?.policyBlocked || response.status === 403) {
      err.policyBlocked = true;
    }
    if (json?.quotaExceeded || json?.editLimitReached || response.status === 429) {
      err.quotaExceeded = true;
      err.editLimitReached = Boolean(json?.editLimitReached ?? true);
      if (json?.period === 'day' || json?.period === 'month') {
        err.period = json.period;
      }
      if (typeof json?.used === 'number') err.used = json.used;
      if (typeof json?.limit === 'number') err.limit = json.limit;
    }
    throw err;
  }

  return json.job;
}

export async function fetchServiceImageEditJobs(
  serviceId: string,
): Promise<ClientServiceImageEditJob[]> {
  const token = await getSupabaseAccessToken();
  if (!token) return [];

  const response = await fetch(
    resolveApiUrl(`/api/services/${encodeURIComponent(serviceId)}/edit-jobs`),
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    },
  );

  if (!response.ok) return [];
  const json = (await response.json().catch(() => null)) as
    | { ok?: boolean; jobs?: ClientServiceImageEditJob[] }
    | null;

  return Array.isArray(json?.jobs) ? json.jobs : [];
}

export async function markRemoteImageEditJobSeen(
  serviceId: string,
  jobId: string,
): Promise<void> {
  const token = await getSupabaseAccessToken();
  if (!token) return;

  await fetch(
    resolveApiUrl(
      `/api/services/${encodeURIComponent(serviceId)}/edit-jobs/${encodeURIComponent(jobId)}/seen`,
    ),
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  ).catch(() => {
    // Non-fatal acknowledgment failure
  });
}
