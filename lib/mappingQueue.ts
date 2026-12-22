import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  evaluateCatalogCoherenceWithAgents,
  GeminiMapError,
  mapStoredImageWithGemini,
  type MappedImageMetadata,
  type PolicyReasonKind,
} from './geminiMapper.ts';
import { fetchProxiedImage } from './imageProxy.ts';
import { getUserQuotaSummary } from './accountActions.ts';
import {
  invalidateUserImageQuotaCache,
  isImageKeyTrackedForUser,
  markFreeAccountImageConsumed,
  unmarkFreeAccountImageConsumed,
  type AuthenticatedRequestUser,
} from './planLimits.ts';
import {
  deleteImageFromR2,
  deleteImagesFromR2,
  getMissingR2EnvNames,
  isR2Configured,
} from './r2Storage.ts';
import {
  getSupabaseAdminClient,
  getSupabaseServerConfig,
  invalidateCoreCatalogCache,
} from './supabaseServer.ts';
import { processAndStoreUploadedImage } from './uploadHandler.ts';
import {
  triggerServerAgencyAutoSyncOnServiceCreated,
  triggerServerAgencyAutoSyncOnServiceUpdated,
} from './agencySync.ts';
import { sanitizeUserInstructionsList } from './userInstructionsShared.ts';
import {
  getGlobalAiConcurrency,
  getGlobalMaxActiveJobs,
  getMaxConcurrentJobsPerUser,
  scheduleGlobalAiTask,
  scheduleVisionAgentTask,
  type GlobalAiTaskPriority,
} from './globalAiQueue.ts';

function parseOptionalIntEnv(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  const cleaned = (raw || '').trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned) return fallback;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export const R2_UPLOAD_CONCURRENCY = 4;
export function getQueueBatchBeforePause(): number {
  return parseOptionalIntEnv(process.env.QUEUE_BATCH_BEFORE_PAUSE, 0, 0, 100);
}
export function getQueueCooldownMs(): number {
  return parseOptionalIntEnv(process.env.QUEUE_COOLDOWN_MS, 5_000, 500, 60_000);
}
export const QUEUE_BATCH_BEFORE_PAUSE = 6;
export const QUEUE_COOLDOWN_MS = 5_000;
export const QUEUE_INTER_ITEM_MS = 50;
export const QUEUE_MAX_TRANSIENT_ATTEMPTS = 5;

const TRANSIENT_BACKOFF_MS = [4_000, 10_000, 20_000, 35_000];

export type MappingQueueItemUploadStatus =
  | 'pending'
  | 'uploading'
  | 'done'
  | 'error';

export type MappingQueueItemReceiveStatus =
  | 'waiting'
  | 'received'
  | 'error';

export type MappingQueueItemStatus =
  | 'queued'
  | 'processing'
  | 'retry_wait'
  | 'mapped'
  | 'failed';

export type MappingQueueJobStatus =
  | 'queued'
  | 'uploading_r2'
  | 'running'
  | 'cooling_down'
  | 'completed'
  | 'failed_rolled_back'
  | 'cancelled';

export interface MappingQueueItemInput {
  clientItemId: string;
  r2Key?: string;
  imageUrl?: string;
  sourceImageUrl?: string;
  originalUrl?: string;
  savedPercent: number;
  compressedBytes: number;
}

export interface PendingR2UploadPayload {
  buffer?: Buffer;
  sourceImageUrl?: string;
}

export interface MappingQueueItem {
  clientItemId: string;
  position: number;
  r2Key: string;
  imageUrl: string;
  originalUrl?: string;
  savedPercent: number;
  compressedBytes: number;
  uploadStatus: MappingQueueItemUploadStatus;
  receiveStatus: MappingQueueItemReceiveStatus;
  status: MappingQueueItemStatus;
  attempts: number;
  nextRetryAt: number | null;
  lastError: string | null;
  errorKind: 'transient' | 'fatal' | 'auth' | 'policy' | null;
  policyKind?: PolicyReasonKind | null;
  r2Deleted: boolean;
  persistedInService: boolean;
  mapped: MappedImageMetadata | null;
}

export interface ExistingServiceProductSnapshot {
  id: string;
  position: number;
  nombre: string;
  categoria: string;
  subcategoria: string;
  descripcion: string;
  imageUrl: string;
  r2Key: string | null;
  savedPercent: number;
}

export interface MappingQueueJob {
  id: string;
  userId: string;
  sourceType: 'url' | 'files';
  sourceUrl: string | null;
  serviceId: string | null;
  appendToExistingService?: boolean;
  existingItemCount?: number;
  serviceSlug: string;
  serviceName: string | null;
  keyPrefix: string;
  keyHash: string;
  status: MappingQueueJobStatus;
  totalItems: number;
  mappedCount: number;
  failedCount: number;
  retryingCount: number;
  cooldownUntil: number | null;
  planBRolledBack: boolean;
  planBDeletedKeys: number;
  policyBlocked?: boolean;
  policyReason?: string | null;
  notice: string | null;
  queuePosition?: number | null;
  jobsAhead?: number;
  activeGlobalJobs?: number;
  globalConcurrency?: number;
  createdAt: string;
  updatedAt: string;
  items: MappingQueueItem[];
}

export interface CreateMappingJobInput {
  authUser: AuthenticatedRequestUser;
  requestOrigin?: string;
  sourceType: 'url' | 'files';
  sourceUrl?: string | null;
  targetServiceId?: string | null;
  targetServiceName?: string | null;
  existingBasePosition?: number;
  existingItemCount?: number;
  existingProducts?: ExistingServiceProductSnapshot[];
  additionalKeyHashes?: string[];
  serviceSlug: string;
  keyPrefix: string;
  keyHash: string;
  items: MappingQueueItemInput[];
  pendingUploads?: Map<string, PendingR2UploadPayload>;
  userInstructions?: string[];
}

interface JobRuntimeContext {
  authUser: AuthenticatedRequestUser;
  requestOrigin?: string;
  pendingUploads: Map<string, PendingR2UploadPayload>;
  cancelled: boolean;
  running: boolean;
  mappingJobsTableMissing: boolean;
  appendToExistingService: boolean;
  existingBasePosition: number;
  existingItemCount: number;
  existingProductsSnapshot: ExistingServiceProductSnapshot[];
  additionalKeyHashes: string[];
  serviceWriteChain: Promise<void>;
  severeFailureTriggered: boolean;
  severeFailureReason: string | null;
  userInstructions: string[];
}

const NO_ACTIVE_JOB_CACHE_TTL_MS = 30_000;
const PURGE_OLD_JOBS_COOLDOWN_MS = 60 * 60 * 1000;
const FINISHED_JOB_RETENTION_MS = 12 * 60 * 60 * 1000;

const jobsById = new Map<string, MappingQueueJob>();
const latestJobIdByUser = new Map<string, string>();
const runtimeByJobId = new Map<string, JobRuntimeContext>();
const noActiveJobCache = new Map<string, number>();
const lastJobsPurgeAtByUser = new Map<string, number>();

const activeRunningJobIds = new Set<string>();
const waitingJobQueue: string[] = [];
let isMappingQueueShuttingDown = false;

export function runWithGlobalGeminiTurn<T>(
  fn: () => Promise<T>,
  options?: { userId?: string; priority?: GlobalAiTaskPriority },
): Promise<T> {
  return scheduleGlobalAiTask(
    {
      userId: options?.userId ?? '__legacy_turn__',
      priority: options?.priority ?? 'express',
    },
    fn,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
}

function createUserSupabaseClient(accessToken: string): SupabaseClient | null {
  const { url, key } = getSupabaseServerConfig();
  if (!url || !key || !accessToken) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

function getBackgroundDbClient(accessToken?: string): SupabaseClient | null {
  const admin = getSupabaseAdminClient();
  if (admin) return admin;
  return accessToken ? createUserSupabaseClient(accessToken) : null;
}

function enqueueServiceDbWrite(
  ctx: JobRuntimeContext,
  task: () => Promise<void>,
): Promise<void> {
  const next = ctx.serviceWriteChain.then(task, task);
  ctx.serviceWriteChain = next.catch(() => {});
  return next;
}

function attachQueueTelemetry(job: MappingQueueJob): MappingQueueJob {
  const waitingIdx = waitingJobQueue.indexOf(job.id);
  const isQueued = job.status === 'queued';
  const queuePosition = isQueued && waitingIdx >= 0 ? waitingIdx + 1 : null;
  const jobsAhead = isQueued && waitingIdx >= 0 ? waitingIdx : 0;

  return {
    ...job,
    queuePosition,
    jobsAhead,
    activeGlobalJobs: activeRunningJobIds.size,
    globalConcurrency: getGlobalAiConcurrency(),
  };
}

function refreshQueuedJobNotices(): void {
  waitingJobQueue.forEach((queuedId, idx) => {
    const queuedJob = jobsById.get(queuedId);
    if (!queuedJob || queuedJob.status !== 'queued') return;
    const pos = idx + 1;
    queuedJob.queuePosition = pos;
    queuedJob.jobsAhead = idx;
    queuedJob.notice = `En cola global (posición #${pos}) · Tus imágenes ya están seguras en R2 y comenzarán automáticamente al liberarse un turno.`;
  });
}

function isMissingRelationError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('relation') ||
    msg.includes('schema cache') ||
    msg.includes('could not find the table')
  );
}

function recomputeCounters(job: MappingQueueJob): void {
  let mapped = 0;
  let failed = 0;
  let retrying = 0;

  for (const item of job.items) {
    if (item.status === 'mapped') mapped++;
    else if (item.status === 'failed') failed++;
    else if (item.status === 'retry_wait') retrying++;
  }

  job.mappedCount = mapped;
  job.failedCount = failed;
  job.retryingCount = retrying;
  job.updatedAt = new Date().toISOString();
}

function invalidateJobServiceCaches(
  job: MappingQueueJob,
  ctx?: JobRuntimeContext,
): void {
  invalidateCoreCatalogCache({ slug: job.serviceSlug, keyHash: job.keyHash });
  if (ctx?.additionalKeyHashes) {
    for (const extraHash of ctx.additionalKeyHashes) {
      if (extraHash && extraHash !== job.keyHash) {
        invalidateCoreCatalogCache({ keyHash: extraHash });
      }
    }
  }
}

function buildExistingOnlySnapshot(
  existingProducts: ExistingServiceProductSnapshot[],
) {
  const sorted = [...existingProducts].sort((a, b) => a.position - b.position);
  const images = sorted.map((prod) => ({
    id: prod.id,
    url: prod.imageUrl,
    cleanUrl: prod.imageUrl,
    alt: prod.nombre || 'Producto catalogado',
  }));
  const compressionStatuses: Record<string, 'done'> = {};
  const uploadStatuses: Record<string, 'done'> = {};
  const receiveStatuses: Record<string, 'received'> = {};
  const mapStatuses: Record<string, 'mapped'> = {};
  const mappedResults: Record<string, MappedImageMetadata> = {};
  const compressionResults: Record<
    string,
    {
      url: string;
      cleanUrl: string;
      savedPercent: number;
      compressedBytes: number;
    }
  > = {};

  for (const prod of sorted) {
    compressionStatuses[prod.id] = 'done';
    uploadStatuses[prod.id] = 'done';
    receiveStatuses[prod.id] = 'received';
    mapStatuses[prod.id] = 'mapped';
    mappedResults[prod.id] = {
      nombre: prod.nombre,
      categoria: prod.categoria,
      subcategoria: prod.subcategoria || prod.categoria,
      descripcion: prod.descripcion,
      url: prod.imageUrl,
    };
    compressionResults[prod.id] = {
      url: prod.imageUrl,
      cleanUrl: prod.imageUrl,
      savedPercent: prod.savedPercent || 0,
      compressedBytes: 0,
    };
  }

  return {
    images,
    compressionStatuses,
    uploadStatuses,
    receiveStatuses,
    mapStatuses,
    mappedResults,
    compressionResults,
  };
}

function buildServiceSnapshotPayload(
  job: MappingQueueJob,
  ctx?: JobRuntimeContext,
  options?: { excludeDeletedFailed?: boolean },
) {
  const existingBase =
    ctx?.appendToExistingService && ctx.existingProductsSnapshot.length > 0
      ? buildExistingOnlySnapshot(ctx.existingProductsSnapshot)
      : null;

  const excludeDeletedFailed = options?.excludeDeletedFailed === true;
  const includedItems = excludeDeletedFailed
    ? job.items.filter((item) => !(item.status === 'failed' && item.r2Deleted))
    : job.items;

  const images = [
    ...(existingBase?.images ?? []),
    ...includedItems.map((item) => ({
      id: item.clientItemId,
      url: item.imageUrl,
      cleanUrl: item.imageUrl,
      sourcePageUrl: item.originalUrl,
      alt: item.mapped?.nombre || 'Producto catalogado',
    })),
  ];

  const compressionStatuses: Record<string, 'done' | 'error'> = {
    ...(existingBase?.compressionStatuses ?? {}),
  };
  const uploadStatuses: Record<string, 'done' | 'error'> = {
    ...(existingBase?.uploadStatuses ?? {}),
  };
  const receiveStatuses: Record<string, 'received' | 'error'> = {
    ...(existingBase?.receiveStatuses ?? {}),
  };
  const mapStatuses: Record<string, 'waiting' | 'mapping' | 'mapped' | 'error'> = {
    ...(existingBase?.mapStatuses ?? {}),
  };
  const mappedResults: Record<string, MappedImageMetadata> = {
    ...(existingBase?.mappedResults ?? {}),
  };
  const compressionResults: Record<
    string,
    {
      url: string;
      cleanUrl: string;
      savedPercent: number;
      compressedBytes: number;
    }
  > = {
    ...(existingBase?.compressionResults ?? {}),
  };

  for (const item of includedItems) {
    const uploadFailed = item.r2Deleted || item.uploadStatus === 'error' || !item.imageUrl;
    compressionStatuses[item.clientItemId] = uploadFailed ? 'error' : 'done';
    uploadStatuses[item.clientItemId] = uploadFailed ? 'error' : 'done';
    receiveStatuses[item.clientItemId] = uploadFailed ? 'error' : 'received';

    if (item.status === 'mapped' && item.mapped) {
      mapStatuses[item.clientItemId] = 'mapped';
      mappedResults[item.clientItemId] = item.mapped;
    } else if (item.status === 'failed') {
      mapStatuses[item.clientItemId] = 'error';
    } else if (item.status === 'processing') {
      mapStatuses[item.clientItemId] = 'mapping';
    } else {
      mapStatuses[item.clientItemId] = 'waiting';
    }

    if (!uploadFailed) {
      compressionResults[item.clientItemId] = {
        url: item.imageUrl,
        cleanUrl: item.imageUrl,
        savedPercent: item.savedPercent,
        compressedBytes: item.compressedBytes,
      };
    }
  }

  return {
    images,
    compressionStatuses,
    uploadStatuses,
    receiveStatuses,
    mapStatuses,
    mappedResults,
    compressionResults,
  };
}

async function persistJobRecordToSupabase(
  job: MappingQueueJob,
  ctx: JobRuntimeContext,
): Promise<void> {
  if (ctx.mappingJobsTableMissing) return;
  const supabase = getBackgroundDbClient(ctx.authUser.accessToken);
  if (!supabase) return;

  const basePayload = {
    id: job.id,
    user_id: job.userId,
    servicio_id: job.serviceId,
    service_slug: job.serviceSlug,
    service_name: job.serviceName,
    key_prefix: job.keyPrefix,
    key_hash: job.keyHash,
    source_type: job.sourceType,
    source_url: job.sourceUrl,
    status: job.status,
    total_items: job.totalItems,
    mapped_count: job.mappedCount,
    failed_count: job.failedCount,
    retrying_count: job.retryingCount,
    cooldown_until: job.cooldownUntil
      ? new Date(job.cooldownUntil).toISOString()
      : null,
    plan_b_rolled_back: job.planBRolledBack,
    plan_b_deleted_keys: job.planBDeletedKeys,
    notice: job.notice,
    items_json: job.items,
    updated_at: job.updatedAt,
  };

  try {
    const { error } = await supabase
      .from('mapping_jobs')
      .upsert(basePayload, { onConflict: 'id' });

    if (error) {
      if (isMissingRelationError(error)) {
        ctx.mappingJobsTableMissing = true;
      } else if (error.code === '23514' && job.status === 'queued') {
        // Fallback if Supabase mapping_jobs CHECK constraint predates 'queued' status
        await supabase
          .from('mapping_jobs')
          .upsert({ ...basePayload, status: 'running' }, { onConflict: 'id' });
      }
    }
  } catch {
    // Non-fatal: in-memory job remains authoritative while server is alive
  }
}

async function persistSingleMappedProductToSupabase(
  job: MappingQueueJob,
  item: MappingQueueItem,
  ctx: JobRuntimeContext,
): Promise<void> {
  if (!item.mapped || item.persistedInService) return;
  const supabase = getBackgroundDbClient(ctx.authUser.accessToken);
  if (!supabase) return;

  try {
    await enqueueServiceDbWrite(ctx, async () => {
      if (ctx.cancelled || ctx.severeFailureTriggered || item.persistedInService || !item.mapped) {
        return;
      }

      if (!job.serviceId) {
        const snapshot = buildServiceSnapshotPayload(job, ctx);
        const firstName = item.mapped.nombre.trim() || 'Producto catalogado';
        const defaultServiceName = `Servicio · ${firstName}`;
        job.serviceName = defaultServiceName;

        const { data: orgRow } = await supabase
          .from('organizacion')
          .select('id')
          .eq('user_id', job.userId)
          .maybeSingle();

        const { data: serviceRow, error: serviceError } = await supabase
          .from('servicios')
          .insert({
            user_id: job.userId,
            organizacion_id: (orgRow?.id as string | undefined) ?? null,
            public_slug: job.serviceSlug,
            nombre: defaultServiceName,
            source_type: job.sourceType,
            source_url: job.sourceUrl,
            item_count: job.mappedCount,
            is_active: true,
            snapshot_json: snapshot,
          })
          .select('id')
          .single();

        if (serviceError || !serviceRow?.id) {
          if (serviceError?.code === 'P0001') {
            ctx.severeFailureTriggered = true;
            ctx.severeFailureReason =
              serviceError.message ||
              'Has alcanzado el límite de servicios activos permitido en tu plan.';
          }
          return;
        }

        job.serviceId = serviceRow.id as string;

        await supabase.from('servicio_api_keys').insert({
          servicio_id: job.serviceId,
          user_id: job.userId,
          label: 'Llave principal',
          key_prefix: job.keyPrefix,
          key_hash: job.keyHash,
          is_active: true,
        });

        invalidateJobServiceCaches(job, ctx);
      } else {
        const totalItemCount =
          (ctx.appendToExistingService ? ctx.existingItemCount : 0) +
          job.mappedCount;
        // Throttle heavy snapshot_json writes to every 5th mapped item (final snapshot is synced on completion)
        const updatePayload: Record<string, unknown> = {
          item_count: totalItemCount,
          updated_at: new Date().toISOString(),
        };
        if (job.mappedCount % 5 === 0) {
          updatePayload.snapshot_json = buildServiceSnapshotPayload(job, ctx);
        }
        await supabase
          .from('servicios')
          .update(updatePayload)
          .eq('id', job.serviceId)
          .eq('user_id', job.userId);
      }
    });

    if (!job.serviceId || ctx.cancelled || ctx.severeFailureTriggered || item.persistedInService) {
      return;
    }

    const { error: prodError } = await supabase
      .from('servicio_productos')
      .insert({
        servicio_id: job.serviceId,
        user_id: job.userId,
        position: item.position,
        nombre: item.mapped.nombre,
        categoria: item.mapped.categoria,
        subcategoria: item.mapped.subcategoria,
        descripcion: item.mapped.descripcion,
        image_url: item.imageUrl,
        r2_key: item.r2Key || null,
        saved_percent: item.savedPercent,
      });

    if (!prodError) {
      item.persistedInService = true;
    } else if (prodError.code === 'P0001') {
      ctx.severeFailureTriggered = true;
      ctx.severeFailureReason =
        prodError.message ||
        'Has alcanzado el límite de imágenes activas permitido en tu plan.';
    }
  } catch {
    // Retry sync cleanly on next item or completion
  }
}

async function updatePersistedProductTaxonomyInSupabase(
  job: MappingQueueJob,
  item: MappingQueueItem,
  ctx: JobRuntimeContext,
): Promise<void> {
  if (!job.serviceId || !item.persistedInService || !item.mapped) return;
  const supabase = getBackgroundDbClient(ctx.authUser.accessToken);
  if (!supabase) return;

  try {
    await enqueueServiceDbWrite(ctx, async () => {
      if (!job.serviceId || !item.persistedInService || !item.mapped) return;
      await supabase
        .from('servicio_productos')
        .update({
          categoria: item.mapped.categoria,
          subcategoria: item.mapped.subcategoria,
        })
        .eq('servicio_id', job.serviceId)
        .eq('user_id', job.userId)
        .eq('position', item.position);
    });
  } catch {
    // Non-fatal update error; final snapshot still carries unified taxonomy
  }
}

async function deleteSingleMappedProductFromSupabase(
  job: MappingQueueJob,
  item: MappingQueueItem,
  ctx: JobRuntimeContext,
): Promise<void> {
  if (!job.serviceId || !item.persistedInService) return;
  const supabase = getBackgroundDbClient(ctx.authUser.accessToken);
  if (!supabase) return;

  try {
    await enqueueServiceDbWrite(ctx, async () => {
      if (!job.serviceId || !item.persistedInService) return;
      await supabase
        .from('servicio_productos')
        .delete()
        .eq('servicio_id', job.serviceId)
        .eq('user_id', job.userId)
        .eq('position', item.position);
      item.persistedInService = false;
    });
  } catch {
    // Non-fatal cleanup error; final snapshot & R2 deletion still protect integrity
  }
}

async function syncFinalSnapshotToSupabase(
  job: MappingQueueJob,
  ctx: JobRuntimeContext,
): Promise<void> {
  if (!job.serviceId) return;
  const supabase = getBackgroundDbClient(ctx.authUser.accessToken);
  if (!supabase) return;

  try {
    await enqueueServiceDbWrite(ctx, async () => {
      if (!job.serviceId) return;
      const totalItemCount =
        (ctx.appendToExistingService ? ctx.existingItemCount : 0) +
        job.mappedCount;
      await supabase
        .from('servicios')
        .update({
          item_count: totalItemCount,
          snapshot_json: buildServiceSnapshotPayload(job, ctx, {
            excludeDeletedFailed: true,
          }),
          updated_at: new Date().toISOString(),
        })
        .eq('id', job.serviceId)
        .eq('user_id', job.userId);
    });
  } catch {
    // Ignore transient snapshot update error
  }
}

async function rollbackDraftServiceInSupabase(
  job: MappingQueueJob,
  ctx: JobRuntimeContext,
): Promise<void> {
  if (!job.serviceId) return;
  const supabase = getBackgroundDbClient(ctx.authUser.accessToken);
  if (!supabase) return;

  try {
    await enqueueServiceDbWrite(ctx, async () => {
      if (!job.serviceId) return;
      if (ctx.appendToExistingService) {
        // Never delete the pre-existing service on append Plan B: remove only this batch's appended products and restore original count/snapshot
        await supabase
          .from('servicio_productos')
          .delete()
          .eq('servicio_id', job.serviceId)
          .eq('user_id', job.userId)
          .gte('position', ctx.existingBasePosition);

        await supabase
          .from('servicios')
          .update({
            item_count: ctx.existingItemCount,
            snapshot_json: buildExistingOnlySnapshot(ctx.existingProductsSnapshot),
            updated_at: new Date().toISOString(),
          })
          .eq('id', job.serviceId)
          .eq('user_id', job.userId);
        return;
      }

      await supabase
        .from('servicios')
        .delete()
        .eq('id', job.serviceId)
        .eq('user_id', job.userId);
      job.serviceId = null;
    });
  } catch {
    // Ignore rollback cleanup failure
  }
}

async function executePlanBForSingleItem(
  job: MappingQueueJob,
  item: MappingQueueItem,
): Promise<void> {
  if (item.r2Deleted || !item.r2Key) return;
  const deleted = await deleteImageFromR2(item.r2Key);
  if (deleted) {
    item.r2Deleted = true;
    job.planBDeletedKeys += 1;
    unmarkFreeAccountImageConsumed(job.userId, item.r2Key);
  }
}

async function executePlanBForSevereBatchFailure(
  job: MappingQueueJob,
  ctx: JobRuntimeContext,
  reasonNotice: string,
): Promise<void> {
  ctx.pendingUploads.clear();
  const keysToDelete = job.items
    .filter((item) => !item.r2Deleted && Boolean(item.r2Key))
    .map((item) => item.r2Key);

  if (keysToDelete.length > 0) {
    const deletedCount = await deleteImagesFromR2(keysToDelete);
    job.planBDeletedKeys += deletedCount;
    for (const item of job.items) {
      if (!item.r2Deleted && item.r2Key) {
        item.r2Deleted = true;
        unmarkFreeAccountImageConsumed(job.userId, item.r2Key);
      }
    }
  }

  await rollbackDraftServiceInSupabase(job, ctx);
  invalidateJobServiceCaches(job, ctx);
  invalidateUserImageQuotaCache(job.userId);

  job.planBRolledBack = true;
  job.status = 'failed_rolled_back';
  job.cooldownUntil = null;
  job.notice = reasonNotice;
  recomputeCounters(job);
  await persistJobRecordToSupabase(job, ctx);
}

async function runPhase1R2Uploads(
  job: MappingQueueJob,
  ctx: JobRuntimeContext,
): Promise<boolean> {
  const pendingItems = job.items.filter(
    (item) => item.uploadStatus !== 'done' || !item.r2Key || !item.imageUrl,
  );
  if (pendingItems.length === 0) {
    return true;
  }

  if (!isR2Configured()) {
    const missing = getMissingR2EnvNames();
    const errMsg = `Faltan variables de R2 en Render (${missing.join(', ')}). Revisa Environment en Render y guarda los cambios.`;
    for (const item of pendingItems) {
      item.uploadStatus = 'error';
      item.receiveStatus = 'error';
      item.status = 'failed';
      item.errorKind = 'fatal';
      item.lastError = errMsg;
    }
    await executePlanBForSevereBatchFailure(job, ctx, errMsg);
    return false;
  }

  job.status = 'uploading_r2';
  let uploadedSoFar = job.items.filter((i) => i.uploadStatus === 'done').length;
  job.notice = `Subiendo a R2 en segundo plano (${uploadedSoFar}/${job.totalItems}) · Puedes salir y volver cuando quieras.`;
  recomputeCounters(job);
  await persistJobRecordToSupabase(job, ctx);

  let cursor = 0;
  let firstUploadError: string | null = null;
  const workerCount = Math.min(R2_UPLOAD_CONCURRENCY, pendingItems.length);

  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < pendingItems.length && !ctx.cancelled) {
      const item = pendingItems[cursor++];
      if (!item) continue;

      item.uploadStatus = 'uploading';
      job.updatedAt = new Date().toISOString();

      try {
        const pending = ctx.pendingUploads.get(item.clientItemId);
        let buffer = pending?.buffer;

        if (!buffer && pending?.sourceImageUrl) {
          const proxied = await fetchProxiedImage(
            pending.sourceImageUrl,
            item.originalUrl,
          );
          buffer = proxied.buffer;
        }

        if (!buffer || buffer.byteLength === 0) {
          throw new Error('No se recibieron bytes válidos para guardar en R2.');
        }

        const stored = await processAndStoreUploadedImage(
          buffer,
          ctx.requestOrigin,
          'catalog',
        );

        item.r2Key = stored.key;
        item.imageUrl = stored.url;
        item.compressedBytes = stored.sizeBytes;
        item.uploadStatus = 'done';
        item.receiveStatus = 'received';
        markFreeAccountImageConsumed(ctx.authUser, stored.key);

        uploadedSoFar += 1;
        job.notice = `Subiendo a R2 en segundo plano (${uploadedSoFar}/${job.totalItems}) · Puedes salir y volver cuando quieras.`;
        job.updatedAt = new Date().toISOString();
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'No se pudo subir la imagen a R2.';
        if (!firstUploadError) firstUploadError = msg;
        item.uploadStatus = 'error';
        item.receiveStatus = 'error';
        item.status = 'failed';
        item.errorKind = 'fatal';
        item.lastError = msg;
        recomputeCounters(job);
      } finally {
        ctx.pendingUploads.delete(item.clientItemId);
      }
    }
  });

  await Promise.all(workers);
  ctx.pendingUploads.clear();

  if (ctx.cancelled) {
    return false;
  }

  const uploadedCount = job.items.filter(
    (item) => item.uploadStatus === 'done' && Boolean(item.r2Key),
  ).length;
  const r2FailedCount = pendingItems.filter(
    (item) => item.uploadStatus === 'error',
  ).length;

  if (
    uploadedCount === 0 ||
    (r2FailedCount > 0 && uploadedCount / Math.max(1, job.totalItems) <= 0.6)
  ) {
    const reason =
      uploadedCount === 0
        ? firstUploadError ||
          'Plan B activado: falló la subida a R2 y se limpiaron los archivos temporales.'
        : `Plan B activado: demasiados fallos al subir a R2 (${uploadedCount}/${job.totalItems} válidas); se eliminaron las imágenes ya subidas.`;
    await executePlanBForSevereBatchFailure(job, ctx, reason);
    return false;
  }

  job.status = 'running';
  job.notice = `Mapeando en segundo plano (0/${job.totalItems}) · Puedes salir y volver cuando quieras.`;
  recomputeCounters(job);
  await persistJobRecordToSupabase(job, ctx);
  return true;
}

function claimNextReadyItem(
  queue: MappingQueueItem[],
  now: number,
): {
  item: MappingQueueItem | null;
  earliestWaitMs: number | null;
  hasInFlightProcessing: boolean;
} {
  let hasInFlightProcessing = false;
  for (const candidate of queue) {
    if (candidate.status === 'processing') {
      hasInFlightProcessing = true;
    } else if (candidate.status === 'queued') {
      candidate.status = 'processing';
      return {
        item: candidate,
        earliestWaitMs: null,
        hasInFlightProcessing: true,
      };
    }
  }

  let soonestAt: number | null = null;
  for (const candidate of queue) {
    if (candidate.status !== 'retry_wait') continue;
    const readyAt = candidate.nextRetryAt ?? now;
    if (readyAt <= now) {
      candidate.status = 'processing';
      return {
        item: candidate,
        earliestWaitMs: null,
        hasInFlightProcessing: true,
      };
    }
    if (soonestAt === null || readyAt < soonestAt) {
      soonestAt = readyAt;
    }
  }

  return {
    item: null,
    earliestWaitMs: soonestAt !== null ? Math.max(250, soonestAt - now) : null,
    hasInFlightProcessing,
  };
}

function pumpWaitingGlobalJobs(): void {
  const maxActive = getGlobalMaxActiveJobs();
  while (activeRunningJobIds.size < maxActive && waitingJobQueue.length > 0) {
    const nextJobId = waitingJobQueue.shift();
    if (!nextJobId) continue;

    const nextJob = jobsById.get(nextJobId);
    const nextCtx = runtimeByJobId.get(nextJobId);
    if (!nextJob || !nextCtx || nextCtx.cancelled) {
      continue;
    }

    nextJob.status = 'running';
    nextJob.queuePosition = null;
    nextJob.jobsAhead = 0;
    nextJob.notice = `Mapeando en segundo plano (${nextJob.mappedCount}/${nextJob.totalItems}) · Puedes salir y volver cuando quieras.`;
    nextJob.updatedAt = new Date().toISOString();
    activeRunningJobIds.add(nextJobId);
    void persistJobRecordToSupabase(nextJob, nextCtx);
    void runQueueWorker(nextJobId);
  }
  refreshQueuedJobNotices();
}

function enqueueOrStartJob(jobId: string): void {
  const job = jobsById.get(jobId);
  if (!job) return;

  if (
    activeRunningJobIds.size >= getGlobalMaxActiveJobs() &&
    job.status !== 'uploading_r2'
  ) {
    job.status = 'queued';
    if (!waitingJobQueue.includes(jobId)) {
      waitingJobQueue.push(jobId);
    }
    refreshQueuedJobNotices();
    return;
  }

  if (job.status === 'queued') {
    job.status = 'running';
  }
  activeRunningJobIds.add(jobId);
  void runQueueWorker(jobId);
}

async function runQueueWorker(jobId: string): Promise<void> {
  const job = jobsById.get(jobId);
  const ctx = runtimeByJobId.get(jobId);
  if (!job || !ctx || ctx.running) {
    activeRunningJobIds.delete(jobId);
    pumpWaitingGlobalJobs();
    return;
  }
  ctx.running = true;
  activeRunningJobIds.add(jobId);

  try {
    // Phase 1: Background R2 Upload (no-op when browser already uploaded all images directly to R2)
    const r2Ok = await runPhase1R2Uploads(job, ctx);
    if (!r2Ok) {
      if (ctx.cancelled) {
        const uploadedKeys = job.items
          .filter((i) => !i.r2Deleted && Boolean(i.r2Key))
          .map((i) => i.r2Key);
        if (uploadedKeys.length > 0) {
          const deleted = await deleteImagesFromR2(uploadedKeys);
          job.planBDeletedKeys += deleted;
          for (const i of job.items) {
            if (!i.r2Deleted && i.r2Key) {
              i.r2Deleted = true;
              unmarkFreeAccountImageConsumed(job.userId, i.r2Key);
            }
          }
        }
        job.status = 'cancelled';
        job.cooldownUntil = null;
        recomputeCounters(job);
        await persistJobRecordToSupabase(job, ctx);
      }
      return;
    }

    // Phase 2: Parallel Fair-Share Global Gemini AI Mapping + Adaptive Anti-503 + Incremental Save + Plan B
    const workQueue: MappingQueueItem[] = [...job.items];
    const configuredBatchPause = getQueueBatchBeforePause();
    const configuredCooldownMs = getQueueCooldownMs();
    let processedInBurst = 0;
    let burstCooldownPromise: Promise<void> | null = null;
    let safetyPolicyStrikes = workQueue.filter(
      (i) => i.errorKind === 'policy' && i.policyKind !== 'irrelevant',
    ).length;

    const appendServiceContextHint =
      ctx.appendToExistingService && ctx.existingProductsSnapshot.length > 0
        ? [
            job.serviceName ? `Servicio: ${job.serviceName}` : '',
            `Productos ya publicados: ${ctx.existingProductsSnapshot
              .slice(0, 12)
              .map((p) => `${p.nombre} [${p.categoria} / ${p.subcategoria || p.categoria}]`)
              .join(', ')}`,
          ]
            .filter(Boolean)
            .join(' · ')
        : undefined;

    const userInstructions = ctx.userInstructions;

    const waitOptionalBurstCooldown = async () => {
      if (configuredBatchPause <= 0 || configuredCooldownMs <= 0) return;
      if (burstCooldownPromise) {
        await burstCooldownPromise;
        return;
      }
      if (processedInBurst >= configuredBatchPause) {
        processedInBurst = 0;
        burstCooldownPromise = (async () => {
          const until = Date.now() + configuredCooldownMs;
          job.status = 'cooling_down';
          job.cooldownUntil = until;
          job.notice = `Pausa preventiva de ${Math.round(configuredCooldownMs / 1000)}s cada ${configuredBatchPause} imágenes para evitar error 503.`;
          recomputeCounters(job);
          await persistJobRecordToSupabase(job, ctx);

          while (!ctx.cancelled && !ctx.severeFailureTriggered && Date.now() < until) {
            await sleep(Math.min(1000, until - Date.now()));
          }
        })().finally(() => {
          burstCooldownPromise = null;
        });
        await burstCooldownPromise;
      }
    };

    const itemPumpCount = Math.max(
      1,
      Math.min(getGlobalAiConcurrency(), workQueue.length),
    );

    const runItemPump = async () => {
      while (!ctx.cancelled && !ctx.severeFailureTriggered && !isMappingQueueShuttingDown) {
        await waitOptionalBurstCooldown();
        if (ctx.cancelled || ctx.severeFailureTriggered || isMappingQueueShuttingDown) break;

        const now = Date.now();
        const { item, earliestWaitMs, hasInFlightProcessing } =
          claimNextReadyItem(workQueue, now);

        if (!item) {
          if (hasInFlightProcessing) {
            await sleep(250);
            continue;
          }
          if (earliestWaitMs !== null) {
            job.status = 'cooling_down';
            job.cooldownUntil = Date.now() + earliestWaitMs;
            job.notice =
              'Reintentando imágenes con saturación temporal en unos segundos sin perder las ya mapeadas...';
            recomputeCounters(job);
            void persistJobRecordToSupabase(job, ctx);
            await sleep(Math.min(earliestWaitMs, 4_000));
            continue;
          }
          break;
        }

        job.status = 'running';
        job.cooldownUntil = null;
        item.attempts += 1;
        item.lastError = null;
        item.errorKind = null;
        recomputeCounters(job);
        void persistJobRecordToSupabase(job, ctx);

        try {
          const mapped = await scheduleVisionAgentTask(
            { userId: job.userId, priority: 'normal' },
            (assignedAgent) =>
              mapStoredImageWithGemini({
                key: item.r2Key,
                imageUrl: item.imageUrl,
                preferredAgent: assignedAgent,
                maxAttempts: 3,
                serviceContextHint: appendServiceContextHint,
                userInstructions,
              }),
          );

          if (ctx.cancelled || ctx.severeFailureTriggered) {
            item.status = 'failed';
            break;
          }
          if (isMappingQueueShuttingDown) {
            item.status = 'mapped';
            item.mapped = mapped;
            recomputeCounters(job);
            await persistSingleMappedProductToSupabase(job, item, ctx);
            break;
          }

          item.status = 'mapped';
          item.mapped = mapped;
          item.nextRetryAt = null;
          item.lastError = null;
          item.errorKind = null;
          processedInBurst += 1;

          recomputeCounters(job);
          job.notice = `Mapeando en segundo plano (${job.mappedCount}/${job.totalItems}) · Puedes salir y volver cuando quieras.`;
          await persistSingleMappedProductToSupabase(job, item, ctx);
          void persistJobRecordToSupabase(job, ctx);
        } catch (err) {
          if (isMappingQueueShuttingDown) {
            item.status = 'queued';
            break;
          }
          if (ctx.cancelled || ctx.severeFailureTriggered) {
            item.status = 'failed';
            break;
          }

          const errorKind =
            err instanceof GeminiMapError ? err.kind : 'fatal';
          const message =
            err instanceof Error
              ? err.message
              : 'No se pudo mapear la imagen con IA.';

          item.lastError = message;
          item.errorKind = errorKind;
          processedInBurst += 1;

          if (errorKind === 'auth') {
            item.status = 'failed';
            if (!ctx.severeFailureTriggered) {
              ctx.severeFailureTriggered = true;
              ctx.severeFailureReason = message;
              for (const pending of workQueue) {
                if (
                  pending.status === 'queued' ||
                  pending.status === 'retry_wait'
                ) {
                  pending.status = 'failed';
                  pending.errorKind = 'auth';
                  pending.lastError = message;
                }
              }
            }
            break;
          }

          if (errorKind === 'policy') {
            const policyReasonKind: PolicyReasonKind =
              err instanceof GeminiMapError && err.policyReasonKind
                ? err.policyReasonKind
                : 'safety';

            item.status = 'failed';
            item.policyKind = policyReasonKind;
            item.nextRetryAt = null;
            await executePlanBForSingleItem(job, item);

            if (policyReasonKind === 'safety') {
              safetyPolicyStrikes += 1;

              const isExtremeViolation =
                err instanceof GeminiMapError && err.policySeverity === 'extreme';

              if (isExtremeViolation || safetyPolicyStrikes >= 2) {
                if (!ctx.severeFailureTriggered) {
                  const stopReason =
                    safetyPolicyStrikes >= 2
                      ? `Proceso detenido por políticas de seguridad: se detectaron varias imágenes con contenido no permitido (${message}). Todas las imágenes fueron eliminadas de R2 y no se guardó el catálogo.`
                      : `Proceso detenido por políticas de seguridad: ${message} Todas las imágenes fueron eliminadas de R2 y no se guardó el catálogo.`;
                  ctx.severeFailureTriggered = true;
                  ctx.severeFailureReason = stopReason;
                  job.policyBlocked = true;
                  job.policyReason = stopReason;
                  for (const pending of workQueue) {
                    if (
                      pending.status === 'queued' ||
                      pending.status === 'retry_wait'
                    ) {
                      pending.status = 'failed';
                      pending.errorKind = 'policy';
                      pending.policyKind = 'safety';
                      pending.lastError =
                        'Proceso detenido por incumplimiento de nuestras políticas de seguridad.';
                    }
                  }
                }
                break;
              }

              recomputeCounters(job);
              job.notice = `Una imagen infringió nuestras políticas de seguridad y fue eliminada de R2 (${message}). Revisando el resto del lote...`;
              void persistJobRecordToSupabase(job, ctx);
            } else {
              recomputeCounters(job);
              job.notice = `Se descartó una imagen sin valor comercial (${message}). Continuando con los productos válidos...`;
              void persistJobRecordToSupabase(job, ctx);
            }
          } else if (
            errorKind === 'transient' &&
            item.attempts < QUEUE_MAX_TRANSIENT_ATTEMPTS
          ) {
            const backoffIdx = Math.min(
              item.attempts - 1,
              TRANSIENT_BACKOFF_MS.length - 1,
            );
            const delayMs = TRANSIENT_BACKOFF_MS[backoffIdx];
            item.status = 'retry_wait';
            item.nextRetryAt = Date.now() + delayMs;
            job.notice = `Error temporal en una imagen; enviada al final de la fila para reintento automático (intento ${item.attempts}/${QUEUE_MAX_TRANSIENT_ATTEMPTS}).`;

            const idx = workQueue.indexOf(item);
            if (idx !== -1) {
              workQueue.splice(idx, 1);
              workQueue.push(item);
            }

            recomputeCounters(job);
            void persistJobRecordToSupabase(job, ctx);
          } else {
            item.status = 'failed';
            item.nextRetryAt = null;
            await executePlanBForSingleItem(job, item);
            recomputeCounters(job);
            void persistJobRecordToSupabase(job, ctx);
          }
        }

        if (!ctx.cancelled && !ctx.severeFailureTriggered) {
          await sleep(QUEUE_INTER_ITEM_MS);
        }
      }
    };

    await Promise.all(
      Array.from({ length: itemPumpCount }, () => runItemPump()),
    );

    if (isMappingQueueShuttingDown) {
      for (const it of job.items) {
        if (it.status === 'processing') {
          it.status = 'queued';
        }
      }
      recomputeCounters(job);
      job.notice = 'Reinicio del servidor en curso; el progreso quedó guardado y continuará automáticamente al encender.';
      await ctx.serviceWriteChain.catch(() => {});
      await persistJobRecordToSupabase(job, ctx);
      return;
    }

    if (ctx.severeFailureTriggered) {
      await executePlanBForSevereBatchFailure(
        job,
        ctx,
        ctx.severeFailureReason ||
          'Plan B activado: el lote fue detenido y las imágenes temporales se limpiaron de R2.',
      );
      return;
    }

    if (ctx.cancelled) {
      job.status = 'cancelled';
      job.cooldownUntil = null;
      const unmappedKeys = job.items
        .filter((i) => i.status !== 'mapped' && !i.r2Deleted && Boolean(i.r2Key))
        .map((i) => i.r2Key);
      if (unmappedKeys.length > 0) {
        const deleted = await deleteImagesFromR2(unmappedKeys);
        job.planBDeletedKeys += deleted;
        for (const i of job.items) {
          if (i.status !== 'mapped' && !i.r2Deleted && i.r2Key) {
            i.r2Deleted = true;
            unmarkFreeAccountImageConsumed(job.userId, i.r2Key);
          }
        }
      }
      if (job.mappedCount === 0) {
        await rollbackDraftServiceInSupabase(job, ctx);
      } else {
        await syncFinalSnapshotToSupabase(job, ctx);
      }
      invalidateJobServiceCaches(job, ctx);
      invalidateUserImageQuotaCache(job.userId);
      void getUserQuotaSummary(ctx.authUser).catch(() => {});
      recomputeCounters(job);
      await persistJobRecordToSupabase(job, ctx);
      return;
    }

    recomputeCounters(job);

    // Phase 2.5: Multi-Agent Catalog Coherence & Cross-Agent Taxonomy Unification
    const mappedForCoherence = job.items.filter(
      (i) => i.status === 'mapped' && Boolean(i.mapped),
    );
    const hasSurfaceCandidate = mappedForCoherence.some(
      (i) => i.mapped?.clasificacion_comercial === 'superficie_o_material',
    );
    const shouldCheckCoherence =
      mappedForCoherence.length > 0 &&
      (hasSurfaceCandidate ||
        mappedForCoherence.length >= 2 ||
        ctx.appendToExistingService);

    let coherenceBatchReason: string | null = null;
    if (shouldCheckCoherence) {
      const coherenceReview = await evaluateCatalogCoherenceWithAgents({
        batchItems: mappedForCoherence.map((i) => ({
          clientItemId: i.clientItemId,
          nombre: i.mapped!.nombre,
          categoria: i.mapped!.categoria,
          subcategoria: i.mapped!.subcategoria,
          descripcion: i.mapped!.descripcion,
          clasificacion_comercial: i.mapped!.clasificacion_comercial,
        })),
        existingItems: ctx.appendToExistingService
          ? ctx.existingProductsSnapshot.map((p) => ({
              nombre: p.nombre,
              categoria: p.categoria,
              subcategoria: p.subcategoria || p.categoria,
            }))
          : undefined,
        serviceName: job.serviceName,
        sourceUrl: job.sourceUrl,
      });

      if (
        coherenceReview.wholeBatchIrrelevant ||
        coherenceReview.rejectedClientItemIds.length > 0
      ) {
        const rejectSet = new Set(coherenceReview.rejectedClientItemIds);
        for (const item of job.items) {
          if (item.status !== 'mapped' || !rejectSet.has(item.clientItemId)) {
            continue;
          }
          await deleteSingleMappedProductFromSupabase(job, item, ctx);
          await executePlanBForSingleItem(job, item);
          item.status = 'failed';
          item.errorKind = 'policy';
          item.policyKind = 'irrelevant';
          item.lastError =
            coherenceReview.reason ||
            'Esta imagen no guarda coherencia comercial con un catálogo de productos vendibles y fue descartada.';
          item.mapped = null;
        }
        if (coherenceReview.reason) {
          coherenceBatchReason = coherenceReview.reason;
        }
        recomputeCounters(job);
      }

      // Apply unified category & subcategory across surviving batch items & persist changes to servicio_productos
      for (const item of job.items) {
        if (item.status !== 'mapped' || !item.mapped) continue;
        const normalizedTax =
          coherenceReview.normalizedTaxonomyByClientId[item.clientItemId];
        if (!normalizedTax) continue;
        const changed =
          normalizedTax.categoria !== item.mapped.categoria ||
          normalizedTax.subcategoria !== item.mapped.subcategoria;
        if (changed) {
          item.mapped = {
            ...item.mapped,
            categoria: normalizedTax.categoria,
            subcategoria: normalizedTax.subcategoria,
          };
          await updatePersistedProductTaxonomyInSupabase(job, item, ctx);
        }
      }
    }

    const successRatio =
      job.totalItems > 0 ? job.mappedCount / job.totalItems : 0;
    const hasNonPolicyFatalFailure = job.items.some(
      (i) =>
        i.status === 'failed' &&
        (i.errorKind === 'fatal' || i.errorKind === 'auth'),
    );
    const hasSafetyPolicyFailure = job.items.some(
      (i) =>
        i.status === 'failed' &&
        i.errorKind === 'policy' &&
        i.policyKind !== 'irrelevant',
    );
    const hasAnyPolicyFailure = job.items.some(
      (i) => i.status === 'failed' && i.errorKind === 'policy',
    );
    const rejectedIrrelevantCount = job.items.filter(
      (i) =>
        i.status === 'failed' &&
        i.errorKind === 'policy' &&
        i.policyKind === 'irrelevant',
    ).length;

    if (
      job.mappedCount === 0 ||
      ((hasNonPolicyFatalFailure || hasSafetyPolicyFailure) &&
        successRatio <= 0.6)
    ) {
      let reason: string;
      if (job.mappedCount === 0 && hasAnyPolicyFailure) {
        const lastPolicyMsg =
          coherenceBatchReason ||
          job.items.find((i) => i.errorKind === 'policy' && i.lastError)?.lastError ||
          '';
        job.policyBlocked = true;
        reason = ctx.appendToExistingService
          ? `Ninguna imagen nueva mostró contenido comercial válido o permitido (${lastPolicyMsg || 'revisado por políticas de contenido'}); se eliminaron de R2 sin afectar tu servicio existente.`
          : hasSafetyPolicyFailure
            ? `Proceso detenido por políticas de seguridad: ${lastPolicyMsg || 'contenido prohibido detectado'}. Todas las imágenes fueron eliminadas de R2.`
            : `Ninguna imagen mostraba un producto vendible o catálogo comercial coherente; todo el lote fue rechazado y eliminado de R2.${lastPolicyMsg ? ` (${lastPolicyMsg})` : ''}`;
        job.policyReason = reason;
      } else {
        reason = ctx.appendToExistingService
          ? job.mappedCount === 0
            ? 'Plan B activado: ninguna imagen nueva pudo mapearse; se limpiaron de R2 sin afectar tu servicio existente.'
            : `Plan B activado: el lote nuevo cayó por debajo del umbral mínimo (${job.mappedCount}/${job.totalItems} válidas); se limpiaron solo las imágenes nuevas sin afectar tu servicio existente.`
          : job.mappedCount === 0
            ? 'Plan B activado: ninguna imagen pudo mapearse correctamente; se eliminaron de R2 automáticamente para no dejar archivos huérfanos.'
            : `Plan B activado: el lote cayó por debajo del umbral mínimo (${job.mappedCount}/${job.totalItems} válidas) por fallos definitivos; se limpiaron las imágenes de R2.`;
      }
      await executePlanBForSevereBatchFailure(job, ctx, reason);
      return;
    }

    await syncFinalSnapshotToSupabase(job, ctx);
    invalidateJobServiceCaches(job, ctx);
    invalidateUserImageQuotaCache(job.userId);
    void getUserQuotaSummary(ctx.authUser).catch(() => {});
    job.status = 'completed';
    job.policyBlocked = false;
    job.policyReason = null;
    job.cooldownUntil = null;
    if (job.failedCount > 0) {
      if (rejectedIrrelevantCount === job.failedCount) {
        job.notice = ctx.appendToExistingService
          ? `Servicio actualizado con ${job.mappedCount} producto(s) válido(s). Se descartaron y eliminaron de R2 ${rejectedIrrelevantCount} imagen(es) sin relevancia comercial.`
          : `Catálogo publicado con ${job.mappedCount} producto(s) vendible(s). Se descartaron y eliminaron de R2 ${rejectedIrrelevantCount} imagen(es) no relevantes.`;
      } else {
        job.notice = ctx.appendToExistingService
          ? `Servicio actualizado con ${job.mappedCount} productos nuevos válidos. Plan B eliminó ${job.planBDeletedKeys} imagen(es) inválida(s) de R2.`
          : `Catálogo guardado con ${job.mappedCount} productos válidos. Plan B eliminó ${job.planBDeletedKeys} imagen(es) inválida(s) de R2.`;
      }
    } else {
      job.notice = null;
    }
    recomputeCounters(job);
    await persistJobRecordToSupabase(job, ctx);
    if (job.serviceId) {
      if (ctx.appendToExistingService) {
        void triggerServerAgencyAutoSyncOnServiceUpdated({
          authUser: ctx.authUser,
          serviceId: job.serviceId,
          dedupeKey: `service.updated:${job.serviceId}:${job.id}`,
        });
      } else {
        void triggerServerAgencyAutoSyncOnServiceCreated({
          authUser: ctx.authUser,
          serviceId: job.serviceId,
          fallbackService: {
            id: job.serviceId,
            slug: job.serviceSlug,
            name: job.serviceName || 'Servicio BotVex API',
            createdAt: job.createdAt,
            products: job.items
              .filter((it) => it.status === 'mapped' && Boolean(it.mapped))
              .map((it) => ({
                id: it.clientItemId,
                nombre: it.mapped!.nombre,
                categoria: it.mapped!.categoria,
                subcategoria: it.mapped!.subcategoria,
                descripcion: it.mapped!.descripcion,
                url: it.imageUrl,
              })),
          },
        });
      }
    }
  } finally {
    ctx.pendingUploads.clear();
    ctx.running = false;
    activeRunningJobIds.delete(jobId);
    pumpWaitingGlobalJobs();
  }
}

async function purgeOldFinishedMappingJobs(
  userId: string,
  accessToken: string,
): Promise<void> {
  const now = Date.now();
  const lastPurge = lastJobsPurgeAtByUser.get(userId) ?? 0;
  if (now - lastPurge < PURGE_OLD_JOBS_COOLDOWN_MS) return;

  if (lastJobsPurgeAtByUser.size >= 2000) {
    const oldestKey = lastJobsPurgeAtByUser.keys().next().value;
    if (oldestKey) lastJobsPurgeAtByUser.delete(oldestKey);
  }
  lastJobsPurgeAtByUser.set(userId, now);

  const supabase = getBackgroundDbClient(accessToken);
  if (!supabase) return;

  try {
    const cutoffIso = new Date(now - FINISHED_JOB_RETENTION_MS).toISOString();
    await supabase
      .from('mapping_jobs')
      .delete()
      .eq('user_id', userId)
      .in('status', ['completed', 'failed_rolled_back', 'cancelled'])
      .lt('updated_at', cutoffIso);
  } catch {
    // Non-fatal cleanup
  }
}

export async function createAndStartMappingJob(
  input: CreateMappingJobInput,
): Promise<MappingQueueJob> {
  const nowIso = new Date().toISOString();
  const jobId = `job_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;

  const appendToExistingService = Boolean(
    input.targetServiceId && input.targetServiceId.trim(),
  );
  const existingBasePosition = appendToExistingService
    ? Math.max(0, Math.trunc(input.existingBasePosition ?? 0))
    : 0;
  const existingItemCount = appendToExistingService
    ? Math.max(0, Math.trunc(input.existingItemCount ?? 0))
    : 0;

  const items: MappingQueueItem[] = input.items.map((item, idx) => {
    const alreadyInR2 = Boolean(item.r2Key && item.imageUrl);
    return {
      clientItemId: item.clientItemId,
      position: existingBasePosition + idx,
      r2Key: item.r2Key || '',
      imageUrl: item.imageUrl || '',
      originalUrl: item.originalUrl,
      savedPercent: item.savedPercent,
      compressedBytes: item.compressedBytes,
      uploadStatus: alreadyInR2 ? 'done' : 'pending',
      receiveStatus: alreadyInR2 ? 'received' : 'waiting',
      status: 'queued',
      attempts: 0,
      nextRetryAt: null,
      lastError: null,
      errorKind: null,
      r2Deleted: false,
      persistedInService: false,
      mapped: null,
    };
  });

  const needsR2Upload = items.some((item) => item.uploadStatus !== 'done');
  const shouldQueueGlobally =
    !needsR2Upload && activeRunningJobIds.size >= getGlobalMaxActiveJobs();

  const job: MappingQueueJob = {
    id: jobId,
    userId: input.authUser.userId,
    sourceType: input.sourceType,
    sourceUrl: input.sourceUrl ?? null,
    serviceId: appendToExistingService ? input.targetServiceId!.trim() : null,
    appendToExistingService,
    existingItemCount: appendToExistingService ? existingItemCount : undefined,
    serviceSlug: input.serviceSlug,
    serviceName: appendToExistingService ? input.targetServiceName ?? null : null,
    keyPrefix: input.keyPrefix,
    keyHash: input.keyHash,
    status: needsR2Upload
      ? 'uploading_r2'
      : shouldQueueGlobally
        ? 'queued'
        : 'running',
    totalItems: items.length,
    mappedCount: 0,
    failedCount: 0,
    retryingCount: 0,
    cooldownUntil: null,
    planBRolledBack: false,
    planBDeletedKeys: 0,
    policyBlocked: false,
    policyReason: null,
    notice: needsR2Upload
      ? `Subiendo a R2 en segundo plano (0/${items.length}) · Puedes salir y volver cuando quieras.`
      : shouldQueueGlobally
        ? `En cola global (posición #${waitingJobQueue.length + 1}) · Tus imágenes ya están seguras en R2 y comenzarán automáticamente al liberarse un turno.`
        : `Mapeando en segundo plano (0/${items.length}) · Puedes salir y volver cuando quieras.`,
    createdAt: nowIso,
    updatedAt: nowIso,
    items,
  };

  const ctx: JobRuntimeContext = {
    authUser: input.authUser,
    requestOrigin: input.requestOrigin,
    pendingUploads: input.pendingUploads ?? new Map(),
    cancelled: false,
    running: false,
    mappingJobsTableMissing: false,
    appendToExistingService,
    existingBasePosition,
    existingItemCount,
    existingProductsSnapshot: appendToExistingService
      ? [...(input.existingProducts ?? [])]
      : [],
    additionalKeyHashes: appendToExistingService
      ? [...(input.additionalKeyHashes ?? [])]
      : [],
    serviceWriteChain: Promise.resolve(),
    severeFailureTriggered: false,
    severeFailureReason: null,
    userInstructions: sanitizeUserInstructionsList(input.userInstructions),
  };

  noActiveJobCache.delete(input.authUser.userId);
  invalidateUserImageQuotaCache(input.authUser.userId);
  invalidateJobServiceCaches(job, ctx);

  jobsById.set(jobId, job);
  if (latestJobIdByUser.size > 2000) {
    const oldestUser = latestJobIdByUser.keys().next().value;
    if (oldestUser) latestJobIdByUser.delete(oldestUser);
  }
  latestJobIdByUser.set(input.authUser.userId, jobId);
  runtimeByJobId.set(jobId, ctx);

  if (jobsById.size > 400) {
    for (const oldId of jobsById.keys()) {
      const oldCtx = runtimeByJobId.get(oldId);
      const oldJob = jobsById.get(oldId);
      if (
        !oldCtx?.running &&
        oldJob?.status !== 'queued' &&
        oldId !== jobId
      ) {
        jobsById.delete(oldId);
        runtimeByJobId.delete(oldId);
        if (jobsById.size <= 250) break;
      }
    }
  }

  enqueueOrStartJob(jobId);
  await persistJobRecordToSupabase(job, ctx);
  void purgeOldFinishedMappingJobs(
    input.authUser.userId,
    input.authUser.accessToken,
  );

  return attachQueueTelemetry(job);
}

function hydrateJobFromDbRow(row: Record<string, unknown>): MappingQueueJob {
  const rawItems = Array.isArray(row.items_json)
    ? (row.items_json as Array<Partial<MappingQueueItem>>).map((item, idx) => {
        const r2Key = typeof item.r2Key === 'string' ? item.r2Key : '';
        const imageUrl = typeof item.imageUrl === 'string' ? item.imageUrl : '';
        const r2Deleted = Boolean(item.r2Deleted);
        const uploadStatus: MappingQueueItemUploadStatus =
          item.uploadStatus ||
          (r2Deleted ? 'error' : r2Key && imageUrl ? 'done' : 'pending');
        const receiveStatus: MappingQueueItemReceiveStatus =
          item.receiveStatus ||
          (r2Deleted ? 'error' : imageUrl ? 'received' : 'waiting');

        return {
          clientItemId: String(item.clientItemId || `item-${idx}`),
          position: typeof item.position === 'number' ? item.position : idx,
          r2Key,
          imageUrl,
          originalUrl: item.originalUrl,
          savedPercent: typeof item.savedPercent === 'number' ? item.savedPercent : 0,
          compressedBytes:
            typeof item.compressedBytes === 'number' ? item.compressedBytes : 0,
          uploadStatus,
          receiveStatus,
          status: (item.status as MappingQueueItemStatus) || 'queued',
          attempts: typeof item.attempts === 'number' ? item.attempts : 0,
          nextRetryAt:
            typeof item.nextRetryAt === 'number' ? item.nextRetryAt : null,
          lastError: typeof item.lastError === 'string' ? item.lastError : null,
          errorKind: item.errorKind ?? null,
          policyKind:
            item.policyKind === 'safety' || item.policyKind === 'irrelevant'
              ? item.policyKind
              : null,
          r2Deleted,
          persistedInService: Boolean(item.persistedInService),
          mapped: item.mapped ?? null,
        };
      })
    : [];

  const cooldownRaw =
    typeof row.cooldown_until === 'string' && row.cooldown_until
      ? Date.parse(row.cooldown_until)
      : NaN;

  const noticeText = typeof row.notice === 'string' ? row.notice : null;
  const planBRolledBack = Boolean(row.plan_b_rolled_back);
  const hasPolicyItems = rawItems.some((item) => item.errorKind === 'policy');

  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    sourceType: row.source_type === 'url' ? 'url' : 'files',
    sourceUrl: typeof row.source_url === 'string' ? row.source_url : null,
    serviceId: typeof row.servicio_id === 'string' ? row.servicio_id : null,
    serviceSlug: String(row.service_slug || ''),
    serviceName:
      typeof row.service_name === 'string' ? row.service_name : null,
    keyPrefix: typeof row.key_prefix === 'string' ? row.key_prefix : '',
    keyHash: typeof row.key_hash === 'string' ? row.key_hash : '',
    status: (row.status as MappingQueueJobStatus) || 'completed',
    totalItems: Number(row.total_items) || rawItems.length,
    mappedCount: Number(row.mapped_count) || 0,
    failedCount: Number(row.failed_count) || 0,
    retryingCount: Number(row.retrying_count) || 0,
    cooldownUntil: Number.isFinite(cooldownRaw) ? cooldownRaw : null,
    planBRolledBack,
    planBDeletedKeys: Number(row.plan_b_deleted_keys) || 0,
    policyBlocked: planBRolledBack && hasPolicyItems,
    policyReason: planBRolledBack && hasPolicyItems ? noticeText : null,
    notice: noticeText,
    createdAt:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
    updatedAt:
      typeof row.updated_at === 'string'
        ? row.updated_at
        : new Date().toISOString(),
    items: rawItems,
  };
}

export async function getMappingJobForUser(
  jobId: string,
  userId: string,
  accessToken: string,
): Promise<MappingQueueJob | null> {
  const memJob = jobsById.get(jobId);
  if (memJob && memJob.userId === userId) {
    return attachQueueTelemetry(memJob);
  }

  const supabase = getBackgroundDbClient(accessToken);
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('mapping_jobs')
      .select('*')
      .eq('id', jobId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return attachQueueTelemetry(hydrateJobFromDbRow(data as Record<string, unknown>));
  } catch {
    return null;
  }
}

async function loadExistingServiceAppendContext(
  supabase: SupabaseClient,
  hydrated: MappingQueueJob,
): Promise<{
  appendToExistingService: boolean;
  existingBasePosition: number;
  existingItemCount: number;
  existingProductsSnapshot: ExistingServiceProductSnapshot[];
  additionalKeyHashes: string[];
}> {
  const minBatchPos = hydrated.items.reduce(
    (minPos, it) => Math.min(minPos, it.position),
    hydrated.items[0]?.position ?? 0,
  );

  if (!hydrated.serviceId) {
    return {
      appendToExistingService: false,
      existingBasePosition: minBatchPos,
      existingItemCount: 0,
      existingProductsSnapshot: [],
      additionalKeyHashes: [],
    };
  }

  try {
    const { data: srv } = await supabase
      .from('servicios')
      .select(
        'id, item_count, servicio_productos(id, position, nombre, categoria, subcategoria, descripcion, image_url, r2_key, saved_percent), servicio_api_keys(key_hash)',
      )
      .eq('id', hydrated.serviceId)
      .eq('user_id', hydrated.userId)
      .maybeSingle();

    if (!srv) {
      return {
        appendToExistingService: false,
        existingBasePosition: minBatchPos,
        existingItemCount: 0,
        existingProductsSnapshot: [],
        additionalKeyHashes: [],
      };
    }

    const batchItemIds = new Set(hydrated.items.map((it) => it.clientItemId));
    const rawProds = Array.isArray(srv.servicio_productos)
      ? (srv.servicio_productos as Array<Record<string, unknown>>)
      : [];

    const existingProductsSnapshot: ExistingServiceProductSnapshot[] = rawProds
      .filter((p) => {
        const pos =
          typeof p.position === 'number' && Number.isFinite(p.position)
            ? Math.trunc(p.position)
            : 0;
        const pid = String(p.id || '');
        return pos < minBatchPos && !batchItemIds.has(pid);
      })
      .map((p, idx) => {
        const cat = String(p.categoria || 'General');
        const subcat =
          typeof p.subcategoria === 'string' && p.subcategoria.trim()
            ? p.subcategoria.trim()
            : cat;
        return {
          id: String(p.id || `existing-${idx}`),
          position:
            typeof p.position === 'number' && Number.isFinite(p.position)
              ? Math.trunc(p.position)
              : idx,
          nombre: String(p.nombre || ''),
          categoria: cat,
          subcategoria: subcat,
          descripcion: String(p.descripcion || ''),
          imageUrl: String(p.image_url || ''),
          r2Key: typeof p.r2_key === 'string' && p.r2_key ? p.r2_key : null,
          savedPercent:
            typeof p.saved_percent === 'number' && Number.isFinite(p.saved_percent)
              ? Math.trunc(p.saved_percent)
              : 0,
        };
      });

    // Mark items that already finished persisting before restart
    for (const item of hydrated.items) {
      if (item.status === 'mapped') {
        const alreadyInDb = rawProds.some(
          (p) => Number(p.position) === item.position,
        );
        if (alreadyInDb) {
          item.persistedInService = true;
        }
      }
    }

    const additionalKeyHashes = Array.isArray(srv.servicio_api_keys)
      ? (srv.servicio_api_keys as Array<Record<string, unknown>>)
          .map((k) => (typeof k.key_hash === 'string' ? k.key_hash : ''))
          .filter(Boolean)
      : [];

    const appendToExistingService = minBatchPos > 0 || existingProductsSnapshot.length > 0;

    return {
      appendToExistingService,
      existingBasePosition: minBatchPos,
      existingItemCount: existingProductsSnapshot.length,
      existingProductsSnapshot,
      additionalKeyHashes,
    };
  } catch {
    return {
      appendToExistingService: minBatchPos > 0,
      existingBasePosition: minBatchPos,
      existingItemCount: minBatchPos,
      existingProductsSnapshot: [],
      additionalKeyHashes: [],
    };
  }
}

async function restoreHydratedJobIntoScheduler(
  supabase: SupabaseClient,
  hydrated: MappingQueueJob,
  authUser: AuthenticatedRequestUser,
): Promise<void> {
  if (jobsById.has(hydrated.id) && runtimeByJobId.get(hydrated.id)?.running) {
    return;
  }

  jobsById.set(hydrated.id, hydrated);
  latestJobIdByUser.set(hydrated.userId, hydrated.id);

  if (hydrated.status === 'uploading_r2') {
    const appendCtx = await loadExistingServiceAppendContext(supabase, hydrated);
    const ctx: JobRuntimeContext = {
      authUser,
      pendingUploads: new Map(),
      cancelled: false,
      running: false,
      mappingJobsTableMissing: false,
      ...appendCtx,
      serviceWriteChain: Promise.resolve(),
      severeFailureTriggered: false,
      severeFailureReason: null,
      userInstructions: [],
    };
    runtimeByJobId.set(hydrated.id, ctx);

    const hasAllR2Keys = hydrated.items.every(
      (i) => i.uploadStatus === 'done' && Boolean(i.r2Key) && Boolean(i.imageUrl),
    );
    if (!hasAllR2Keys) {
      await executePlanBForSevereBatchFailure(
        hydrated,
        ctx,
        'Plan B activado: el servidor se reinició durante la subida a R2 y se limpiaron los archivos parciales.',
      );
      return;
    }
    hydrated.status = 'running';
    enqueueOrStartJob(hydrated.id);
    return;
  }

  const hasPending = hydrated.items.some(
    (i) =>
      i.status === 'queued' ||
      i.status === 'processing' ||
      i.status === 'retry_wait',
  );
  if (
    (hydrated.status === 'queued' ||
      hydrated.status === 'running' ||
      hydrated.status === 'cooling_down') &&
    hasPending
  ) {
    for (const item of hydrated.items) {
      if (item.status === 'processing') {
        item.status = 'queued';
      }
    }
    const appendCtx = await loadExistingServiceAppendContext(supabase, hydrated);
    runtimeByJobId.set(hydrated.id, {
      authUser,
      pendingUploads: new Map(),
      cancelled: false,
      running: false,
      mappingJobsTableMissing: false,
      ...appendCtx,
      serviceWriteChain: Promise.resolve(),
      severeFailureTriggered: false,
      severeFailureReason: null,
      userInstructions: [],
    });
    enqueueOrStartJob(hydrated.id);
  }
}

export async function resumePendingMappingJobsOnStartup(): Promise<number> {
  const admin = getSupabaseAdminClient();
  if (!admin) return 0;

  try {
    const { data, error } = await admin
      .from('mapping_jobs')
      .select('*')
      .in('status', ['queued', 'uploading_r2', 'running', 'cooling_down'])
      .order('created_at', { ascending: true })
      .limit(100);

    if (error || !Array.isArray(data) || data.length === 0) {
      return 0;
    }

    let resumed = 0;
    for (const rawRow of data) {
      if (!rawRow || typeof rawRow !== 'object') continue;
      const hydrated = hydrateJobFromDbRow(rawRow as Record<string, unknown>);
      if (!hydrated.id || !hydrated.userId) continue;

      const syntheticAuthUser: AuthenticatedRequestUser = {
        userId: hydrated.userId,
        email: '',
        appMetadata: {},
        accessToken: '',
      };

      await restoreHydratedJobIntoScheduler(admin, hydrated, syntheticAuthUser);
      resumed += 1;
    }
    return resumed;
  } catch {
    return 0;
  }
}

export async function getLatestMappingJobForUser(
  authUser: AuthenticatedRequestUser,
): Promise<MappingQueueJob | null> {
  const latestId = latestJobIdByUser.get(authUser.userId);
  if (latestId) {
    const memJob = jobsById.get(latestId);
    if (memJob && memJob.userId === authUser.userId) {
      return attachQueueTelemetry(memJob);
    }
  }

  const now = Date.now();
  const cachedEmptyUntil = noActiveJobCache.get(authUser.userId);
  if (cachedEmptyUntil && cachedEmptyUntil > now) {
    return null;
  }
  if (cachedEmptyUntil) {
    noActiveJobCache.delete(authUser.userId);
  }

  const supabase = getBackgroundDbClient(authUser.accessToken);
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('mapping_jobs')
      .select('*')
      .eq('user_id', authUser.userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) return null;
    if (!data) {
      if (noActiveJobCache.size >= 2000) {
        const oldestKey = noActiveJobCache.keys().next().value;
        if (oldestKey) noActiveJobCache.delete(oldestKey);
      }
      noActiveJobCache.set(authUser.userId, now + NO_ACTIVE_JOB_CACHE_TTL_MS);
      return null;
    }
    const hydrated = hydrateJobFromDbRow(data as Record<string, unknown>);
    await restoreHydratedJobIntoScheduler(supabase, hydrated, authUser);

    return attachQueueTelemetry(jobsById.get(hydrated.id) ?? hydrated);
  } catch {
    return null;
  }
}

export async function cancelMappingJobForUser(
  jobId: string,
  userId: string,
  accessToken: string,
): Promise<MappingQueueJob | null> {
  const memJob = jobsById.get(jobId);
  const ctx = runtimeByJobId.get(jobId);
  if (memJob && memJob.userId === userId && ctx) {
    ctx.cancelled = true;
    const waitIdx = waitingJobQueue.indexOf(jobId);
    if (waitIdx !== -1 && memJob.status === 'queued') {
      waitingJobQueue.splice(waitIdx, 1);
      refreshQueuedJobNotices();
      const unmappedKeys = memJob.items
        .filter((i) => i.status !== 'mapped' && !i.r2Deleted && Boolean(i.r2Key))
        .map((i) => i.r2Key);
      if (unmappedKeys.length > 0) {
        const deleted = await deleteImagesFromR2(unmappedKeys);
        memJob.planBDeletedKeys += deleted;
        for (const i of memJob.items) {
          if (i.status !== 'mapped' && !i.r2Deleted && i.r2Key) {
            i.r2Deleted = true;
            unmarkFreeAccountImageConsumed(memJob.userId, i.r2Key);
          }
        }
      }
      memJob.status = 'cancelled';
      memJob.cooldownUntil = null;
      memJob.queuePosition = null;
      memJob.jobsAhead = 0;
      memJob.notice = 'Trabajo cancelado antes de iniciar el mapeo; imágenes eliminadas de R2.';
      recomputeCounters(memJob);
      invalidateUserImageQuotaCache(memJob.userId);
      await persistJobRecordToSupabase(memJob, ctx);
      pumpWaitingGlobalJobs();
      return attachQueueTelemetry(memJob);
    }

    memJob.notice = 'Trabajo cancelado; limpiando imágenes no completadas en R2.';
    memJob.updatedAt = new Date().toISOString();
    await persistJobRecordToSupabase(memJob, ctx);
    return attachQueueTelemetry(memJob);
  }

  const existing = await getMappingJobForUser(jobId, userId, accessToken);
  if (!existing) return null;
  if (
    existing.status === 'queued' ||
    existing.status === 'uploading_r2' ||
    existing.status === 'running' ||
    existing.status === 'cooling_down'
  ) {
    existing.status = 'cancelled';
    existing.cooldownUntil = null;
    existing.updatedAt = new Date().toISOString();
  }
  return attachQueueTelemetry(existing);
}

export function countUserQueuedOrActiveBatchJobs(userId: string): number {
  if (!userId) return 0;
  let activeCount = 0;
  for (const job of jobsById.values()) {
    if (job.userId !== userId) continue;
    if (
      job.status === 'queued' ||
      job.status === 'uploading_r2' ||
      job.status === 'running' ||
      job.status === 'cooling_down'
    ) {
      activeCount++;
    }
  }
  return activeCount;
}

export function getUserConcurrentJobLimit(isAdmin = false): number {
  return getMaxConcurrentJobsPerUser(isAdmin);
}

export function countActiveMappingJobsForUser(userId: string): number {
  if (!userId) return 0;
  let activeCount = 0;
  for (const job of jobsById.values()) {
    if (job.userId !== userId) continue;
    if (
      !job.serviceId &&
      !job.appendToExistingService &&
      (job.status === 'queued' ||
        job.status === 'uploading_r2' ||
        job.status === 'running' ||
        job.status === 'cooling_down')
    ) {
      activeCount++;
    }
  }
  return activeCount;
}

export function hasActiveAppendJobForService(
  userId: string,
  serviceId: string,
): boolean {
  if (!userId || !serviceId) return false;
  for (const job of jobsById.values()) {
    if (job.userId !== userId || job.serviceId !== serviceId) continue;
    if (
      job.status === 'queued' ||
      job.status === 'uploading_r2' ||
      job.status === 'running' ||
      job.status === 'cooling_down'
    ) {
      return true;
    }
  }
  return false;
}

export function countInFlightMappingImagesForUser(userId: string): number {
  if (!userId) return 0;
  let count = 0;
  for (const job of jobsById.values()) {
    if (job.userId !== userId) continue;
    if (
      job.planBRolledBack ||
      job.status === 'cancelled' ||
      job.status === 'completed' ||
      job.status === 'failed_rolled_back'
    ) {
      continue;
    }
    for (const item of job.items) {
      if (item.persistedInService || item.r2Deleted || item.status === 'failed') {
        continue;
      }
      if (item.r2Key && isImageKeyTrackedForUser(userId, item.r2Key)) {
        continue;
      }
      count++;
    }
  }
  return count;
}

export function pruneFinishedMappingJobsInMemory(): void {
  const now = Date.now();
  for (const [key, expiresAt] of noActiveJobCache.entries()) {
    if (expiresAt <= now) {
      noActiveJobCache.delete(key);
    }
  }
  for (const [id, job] of jobsById.entries()) {
    if (
      job.status === 'completed' ||
      job.status === 'cancelled' ||
      job.status === 'failed_rolled_back'
    ) {
      const updatedMs = Date.parse(job.updatedAt);
      if (Number.isFinite(updatedMs) && now - updatedMs > FINISHED_JOB_RETENTION_MS) {
        jobsById.delete(id);
        runtimeByJobId.delete(id);
        if (latestJobIdByUser.get(job.userId) === id) {
          latestJobIdByUser.delete(job.userId);
        }
      }
    }
  }
}

export async function flushAndPauseMappingJobsForShutdown(
  timeoutMs = 5000,
): Promise<void> {
  isMappingQueueShuttingDown = true;
  const activeJobs: Array<{ job: MappingQueueJob; ctx: JobRuntimeContext }> = [];
  for (const [id, job] of jobsById.entries()) {
    if (
      job.status === 'queued' ||
      job.status === 'uploading_r2' ||
      job.status === 'running' ||
      job.status === 'cooling_down'
    ) {
      const ctx = runtimeByJobId.get(id);
      if (ctx) {
        activeJobs.push({ job, ctx });
      }
    }
  }
  if (activeJobs.length === 0) return;

  const flushAll = Promise.allSettled(
    activeJobs.map(async ({ job, ctx }) => {
      await ctx.serviceWriteChain.catch(() => {});
      for (const item of job.items) {
        if (item.status === 'processing') {
          item.status = 'queued';
        }
      }
      recomputeCounters(job);
      await persistJobRecordToSupabase(job, ctx);
    }),
  );

  await Promise.race([
    flushAll,
    new Promise<void>((resolve) => setTimeout(resolve, Math.max(500, timeoutMs))),
  ]);
}
