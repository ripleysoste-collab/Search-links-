import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { triggerServerAgencyAutoSyncOnServiceUpdated } from './agencySync.ts';
import { GeminiMapError, mapStoredImageWithGemini } from './geminiMapper.ts';
import { scheduleVisionAgentTask } from './globalAiQueue.ts';
import {
  FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY,
  getCurrentDayKey,
  getCurrentMonthKey,
  getPlanDisplayName,
  getPlanLimitsForTier,
  invalidateUserImageQuotaCache,
  markFreeAccountImageConsumed,
  type PlanTier,
  resolveUserPlanTier,
  unmarkFreeAccountImageConsumed,
  type AuthenticatedRequestUser,
} from './planLimits.ts';
import {
  deleteImageFromR2,
  getMissingR2EnvNames,
  isR2Configured,
  isValidMediaKey,
  readImageFromR2,
  resolveMediaUrl,
} from './r2Storage.ts';
import {
  getSupabaseAdminClient,
  getSupabaseServerConfig,
  invalidateCoreCatalogCache,
} from './supabaseServer.ts';
import { detectImageFormat, processAndStoreUploadedImage } from './uploadHandler.ts';
import { pushServerNotification } from './serverNotificationsFeed.ts';
import { sanitizeUserInstructionsList } from './userInstructionsShared.ts';

export type ImageEditStage =
  | 'yellow_uploading_r2'
  | 'green_r2_url'
  | 'blue_rendering'
  | 'orange_mapping'
  | 'completed'
  | 'policy_blocked'
  | 'failed';

export interface ServiceImageEditJob {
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
    subcategoria: string;
    descripcion: string;
    url: string;
  } | null;
  errorMessage: string | null;
  policyBlocked: boolean;
  seenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StartServiceImageEditInput {
  authUser: AuthenticatedRequestUser;
  requestOrigin?: string;
  serviceId: string;
  productId: string;
  productPosition?: number | null;
  sourceType: 'storage' | 'url';
  oldImageUrl?: string;
  buffer?: Buffer;
  preUploadedR2Key?: string;
  preUploadedSizeBytes?: number;
  savedPercent: number;
  userInstructions?: string[];
}

const VISUAL_STAGE_BEAT_MS = 420;
const editJobsById = new Map<string, ServiceImageEditJob>();
const activeJobKeys = new Set<string>();
const editJobsTableMissingByUser = new Map<string, boolean>();
const editsTotalMemoryByUser = new Map<string, number>();

export function clearUserEditQuotaMemory(userId: string): void {
  if (!userId) return;
  editsTotalMemoryByUser.delete(userId);
  editJobsTableMissingByUser.delete(userId);
}

async function recordCompletedUserImageEdit(
  authUser: AuthenticatedRequestUser,
): Promise<void> {
  const prevMem = editsTotalMemoryByUser.get(authUser.userId) ?? 0;
  editsTotalMemoryByUser.set(authUser.userId, prevMem + 1);

  const monthKey = getCurrentMonthKey();
  const dayKey = getCurrentDayKey();
  const admin = getSupabaseAdminClient();

  if (admin) {
    try {
      const { data, error } = await admin.rpc('record_user_completed_image_edit', {
        p_user_id: authUser.userId,
        p_month_key: monthKey,
        p_day_key: dayKey,
      });
      if (!error && data && typeof data === 'object') {
        const editsTotal = Number((data as Record<string, unknown>).edits_total);
        if (Number.isFinite(editsTotal)) {
          editsTotalMemoryByUser.set(
            authUser.userId,
            Math.max(prevMem + 1, Math.trunc(editsTotal)),
          );
        }
        return;
      }
    } catch {
      // Fallback below
    }
  }

  const userClient = createUserSupabaseClient(authUser.accessToken);
  if (!userClient) return;
  try {
    const { data, error } = await userClient.rpc('record_my_completed_image_edit', {
      p_month_key: monthKey,
      p_day_key: dayKey,
    });
    if (!error && data && typeof data === 'object') {
      const editsTotal = Number((data as Record<string, unknown>).edits_total);
      if (Number.isFinite(editsTotal)) {
        editsTotalMemoryByUser.set(
          authUser.userId,
          Math.max(prevMem + 1, Math.trunc(editsTotal)),
        );
      }
    }
  } catch {
    // Keep non-fatal in-memory counter if SQL migration hasn't been executed yet
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
}

async function ensureMinimumBeat(startedAt: number, minMs = VISUAL_STAGE_BEAT_MS): Promise<void> {
  const elapsed = Date.now() - startedAt;
  if (elapsed < minMs) {
    await sleep(minMs - elapsed);
  }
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

function extractR2KeyFromMediaUrl(imageUrl: string | null | undefined): string | null {
  if (!imageUrl) return null;
  try {
    const parsed = new URL(imageUrl, 'http://localhost');
    const kParam = parsed.searchParams.get('k');
    if (kParam && isValidMediaKey(kParam)) {
      return kParam;
    }
    const cleanPath = parsed.pathname.replace(/^\/+/, '');
    if (isValidMediaKey(cleanPath)) {
      return cleanPath;
    }
  } catch {
    // Ignore malformed URLs
  }
  return null;
}

export function isTerminalImageEditStage(stage: ImageEditStage): boolean {
  return (
    stage === 'completed' ||
    stage === 'policy_blocked' ||
    stage === 'failed'
  );
}

function isActiveImageEditStage(stage: ImageEditStage): boolean {
  return !isTerminalImageEditStage(stage);
}

async function persistEditJobToSupabase(
  job: ServiceImageEditJob,
  accessToken: string,
): Promise<void> {
  if (editJobsTableMissingByUser.get(job.userId)) return;
  const supabase = getBackgroundDbClient(accessToken);
  if (!supabase) return;

  try {
    const { error } = await supabase.from('servicio_edicion_trabajos').upsert(
      {
        id: job.id,
        user_id: job.userId,
        servicio_id: job.serviceId,
        product_id: job.productId,
        product_position: job.productPosition,
        source_type: job.sourceType,
        stage: job.stage,
        old_image_url: job.oldImageUrl,
        old_r2_key: job.oldR2Key,
        new_image_url: job.newImageUrl,
        new_r2_key: job.newR2Key,
        mapped_nombre: job.mappedProduct?.nombre ?? null,
        mapped_categoria: job.mappedProduct?.categoria ?? null,
        mapped_subcategoria: job.mappedProduct?.subcategoria ?? null,
        mapped_descripcion: job.mappedProduct?.descripcion ?? null,
        error_message: job.errorMessage,
        policy_blocked: job.policyBlocked,
        seen_at: job.seenAt,
        updated_at: job.updatedAt,
      },
      { onConflict: 'id' },
    );

    if (isMissingRelationError(error)) {
      editJobsTableMissingByUser.set(job.userId, true);
    }
  } catch {
    // Keep non-fatal in-memory state if migration hasn't been executed yet
  }
}

async function markEarlierUnseenJobsSeen(
  userId: string,
  serviceId: string,
  productId: string,
  currentJobId: string,
  accessToken: string,
): Promise<void> {
  const nowIso = new Date().toISOString();
  for (const existing of editJobsById.values()) {
    if (
      existing.userId === userId &&
      existing.serviceId === serviceId &&
      existing.productId === productId &&
      existing.id !== currentJobId &&
      isTerminalImageEditStage(existing.stage) &&
      !existing.seenAt
    ) {
      existing.seenAt = nowIso;
      existing.updatedAt = nowIso;
    }
  }

  if (editJobsTableMissingByUser.get(userId)) return;
  const supabase = createUserSupabaseClient(accessToken);
  if (!supabase) return;

  try {
    const { error } = await supabase
      .from('servicio_edicion_trabajos')
      .update({ seen_at: nowIso, updated_at: nowIso })
      .eq('user_id', userId)
      .eq('servicio_id', serviceId)
      .eq('product_id', productId)
      .neq('id', currentJobId)
      .is('seen_at', null);

    if (isMissingRelationError(error)) {
      editJobsTableMissingByUser.set(userId, true);
    }
  } catch {
    // Ignore non-fatal error
  }
}

function mapSupabaseRowToJob(
  row: Record<string, unknown>,
  serviceSlug = '',
): ServiceImageEditJob | null {
  const id = typeof row.id === 'string' ? row.id : '';
  const userId = typeof row.user_id === 'string' ? row.user_id : '';
  const serviceId = typeof row.servicio_id === 'string' ? row.servicio_id : '';
  const productId = typeof row.product_id === 'string' ? row.product_id : '';
  const stage = typeof row.stage === 'string' ? (row.stage as ImageEditStage) : null;
  if (!id || !userId || !serviceId || !productId || !stage) return null;

  const newImageUrl =
    typeof row.new_image_url === 'string' && row.new_image_url.trim()
      ? row.new_image_url.trim()
      : null;

  const mappedNombre =
    typeof row.mapped_nombre === 'string' && row.mapped_nombre.trim()
      ? row.mapped_nombre.trim()
      : null;

  return {
    id,
    userId,
    serviceId,
    serviceSlug,
    productId,
    productPosition:
      typeof row.product_position === 'number' && Number.isFinite(row.product_position)
        ? Math.trunc(row.product_position)
        : null,
    sourceType: row.source_type === 'url' ? 'url' : 'storage',
    stage,
    oldImageUrl: typeof row.old_image_url === 'string' ? row.old_image_url : '',
    oldR2Key:
      typeof row.old_r2_key === 'string' && row.old_r2_key.trim()
        ? row.old_r2_key.trim()
        : null,
    newImageUrl,
    newR2Key:
      typeof row.new_r2_key === 'string' && row.new_r2_key.trim()
        ? row.new_r2_key.trim()
        : null,
    mappedProduct:
      mappedNombre && newImageUrl
        ? (() => {
            const cat =
              typeof row.mapped_categoria === 'string' && row.mapped_categoria.trim()
                ? row.mapped_categoria.trim()
                : 'General';
            const subcat =
              typeof row.mapped_subcategoria === 'string' &&
              row.mapped_subcategoria.trim()
                ? row.mapped_subcategoria.trim()
                : cat;
            return {
              nombre: mappedNombre,
              categoria: cat,
              subcategoria: subcat,
              descripcion:
                typeof row.mapped_descripcion === 'string' &&
                row.mapped_descripcion.trim()
                  ? row.mapped_descripcion.trim()
                  : '',
              url: newImageUrl,
            };
          })()
        : null,
    errorMessage:
      typeof row.error_message === 'string' && row.error_message.trim()
        ? row.error_message.trim()
        : null,
    policyBlocked: row.policy_blocked === true,
    seenAt: typeof row.seen_at === 'string' ? row.seen_at : null,
    createdAt:
      typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    updatedAt:
      typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
  };
}

async function resolveServiceAndTargetProduct(
  supabase: SupabaseClient,
  job: ServiceImageEditJob,
): Promise<{
  serviceRow: {
    id: string;
    nombre: string;
    public_slug: string;
    snapshot_json: Record<string, unknown> | null;
  };
  productRow: {
    id: string;
    position: number;
    nombre: string;
    categoria: string;
    subcategoria: string;
    descripcion: string;
    image_url: string;
    r2_key: string | null;
  } | null;
  siblingProducts: Array<{
    nombre: string;
    categoria: string;
    subcategoria: string;
  }>;
} | null> {
  const { data: srv, error: srvErr } = await supabase
    .from('servicios')
    .select('id, nombre, public_slug, snapshot_json')
    .eq('id', job.serviceId)
    .eq('user_id', job.userId)
    .maybeSingle();

  if (srvErr || !srv) {
    return null;
  }

  const { data: productRows } = await supabase
    .from('servicio_productos')
    .select('id, position, nombre, categoria, subcategoria, descripcion, image_url, r2_key')
    .eq('servicio_id', job.serviceId)
    .eq('user_id', job.userId)
    .order('position', { ascending: true });

  const list = Array.isArray(productRows) ? productRows : [];

  let matched = list.find((p) => String(p.id) === job.productId) ?? null;
  if (!matched && job.productPosition !== null) {
    matched =
      list.find((p) => Number(p.position) === job.productPosition) ??
      list[job.productPosition] ??
      null;
  }
  if (!matched && job.oldImageUrl) {
    matched = list.find((p) => String(p.image_url) === job.oldImageUrl) ?? null;
  }

  const siblingProducts = list
    .filter((p) => !matched || String(p.id) !== String(matched.id))
    .slice(0, 12)
    .map((p) => {
      const cat = String(p.categoria || 'General');
      const subcat =
        typeof p.subcategoria === 'string' && p.subcategoria.trim()
          ? p.subcategoria.trim()
          : cat;
      return {
        nombre: String(p.nombre || ''),
        categoria: cat,
        subcategoria: subcat,
      };
    })
    .filter((p) => Boolean(p.nombre));

  return {
    serviceRow: {
      id: String(srv.id),
      nombre: typeof srv.nombre === 'string' ? srv.nombre : '',
      public_slug: String(srv.public_slug || ''),
      snapshot_json:
        srv.snapshot_json && typeof srv.snapshot_json === 'object'
          ? (srv.snapshot_json as Record<string, unknown>)
          : null,
    },
    productRow: matched
      ? (() => {
          const cat = String(matched.categoria || 'General');
          const subcat =
            typeof matched.subcategoria === 'string' && matched.subcategoria.trim()
              ? matched.subcategoria.trim()
              : cat;
          return {
            id: String(matched.id),
            position:
              typeof matched.position === 'number'
                ? Math.trunc(matched.position)
                : 0,
            nombre: String(matched.nombre || ''),
            categoria: cat,
            subcategoria: subcat,
            descripcion: String(matched.descripcion || ''),
            image_url: String(matched.image_url || ''),
            r2_key:
              typeof matched.r2_key === 'string' && matched.r2_key.trim()
                ? matched.r2_key.trim()
                : null,
          };
        })()
      : null,
    siblingProducts,
  };
}

function buildUpdatedServiceSnapshot(
  rawSnapshot: Record<string, unknown> | null,
  options: {
    productId: string;
    productPosition: number | null;
    oldImageUrl: string;
    newImageUrl: string;
    savedPercent: number;
    compressedBytes: number;
    mapped: {
      nombre: string;
      categoria: string;
      subcategoria: string;
      descripcion: string;
      palabras_clave?: string[];
      especificaciones?: string[];
      analisis_visual?: unknown;
    };
  },
): Record<string, unknown> | null {
  if (!rawSnapshot || typeof rawSnapshot !== 'object') return rawSnapshot;

  const nextSnapshot: Record<string, unknown> = { ...rawSnapshot };
  const rawImages = Array.isArray(rawSnapshot.images) ? rawSnapshot.images : [];
  let matchedImageId: string | null = null;

  const updatedImages = rawImages.map((entry, idx) => {
    if (!entry || typeof entry !== 'object') return entry;
    const img = entry as Record<string, unknown>;
    const imgId = typeof img.id === 'string' ? img.id : '';
    const imgUrl = typeof img.url === 'string' ? img.url : '';
    const imgClean = typeof img.cleanUrl === 'string' ? img.cleanUrl : '';

    const isMatch =
      imgId === options.productId ||
      (options.productPosition !== null && idx === options.productPosition) ||
      (options.oldImageUrl &&
        (imgUrl === options.oldImageUrl || imgClean === options.oldImageUrl));

    if (!isMatch) return entry;
    if (imgId) matchedImageId = imgId;

    return {
      ...img,
      url: options.newImageUrl,
      cleanUrl: options.newImageUrl,
      alt: options.mapped.nombre,
    };
  });

  nextSnapshot.images = updatedImages;

  const targetKeys = Array.from(
    new Set([options.productId, matchedImageId].filter((v): v is string => Boolean(v))),
  );

  for (const key of targetKeys) {
    if (
      nextSnapshot.compressionStatuses &&
      typeof nextSnapshot.compressionStatuses === 'object'
    ) {
      nextSnapshot.compressionStatuses = {
        ...(nextSnapshot.compressionStatuses as Record<string, unknown>),
        [key]: 'done',
      };
    }
    if (
      nextSnapshot.uploadStatuses &&
      typeof nextSnapshot.uploadStatuses === 'object'
    ) {
      nextSnapshot.uploadStatuses = {
        ...(nextSnapshot.uploadStatuses as Record<string, unknown>),
        [key]: 'done',
      };
    }
    if (
      nextSnapshot.receiveStatuses &&
      typeof nextSnapshot.receiveStatuses === 'object'
    ) {
      nextSnapshot.receiveStatuses = {
        ...(nextSnapshot.receiveStatuses as Record<string, unknown>),
        [key]: 'received',
      };
    }
    if (nextSnapshot.mapStatuses && typeof nextSnapshot.mapStatuses === 'object') {
      nextSnapshot.mapStatuses = {
        ...(nextSnapshot.mapStatuses as Record<string, unknown>),
        [key]: 'mapped',
      };
    }
    if (
      nextSnapshot.mappedResults &&
      typeof nextSnapshot.mappedResults === 'object'
    ) {
      nextSnapshot.mappedResults = {
        ...(nextSnapshot.mappedResults as Record<string, unknown>),
        [key]: options.mapped,
      };
    }
    if (
      nextSnapshot.compressionResults &&
      typeof nextSnapshot.compressionResults === 'object'
    ) {
      nextSnapshot.compressionResults = {
        ...(nextSnapshot.compressionResults as Record<string, unknown>),
        [key]: {
          url: options.newImageUrl,
          cleanUrl: options.newImageUrl,
          savedPercent: options.savedPercent,
          compressedBytes: options.compressedBytes,
        },
      };
    }
  }

  return nextSnapshot;
}

async function runEditImageWorker(options: {
  job: ServiceImageEditJob;
  authUser: AuthenticatedRequestUser;
  requestOrigin?: string;
  buffer?: Buffer;
  preUploadedR2Key?: string;
  preUploadedSizeBytes?: number;
  savedPercent: number;
  userInstructions?: string[];
}): Promise<void> {
  const {
    job,
    authUser,
    requestOrigin,
    buffer,
    preUploadedR2Key,
    preUploadedSizeBytes,
    savedPercent,
    userInstructions: rawUserInstructions,
  } = options;
  const activeKey = `${job.userId}:${job.serviceId}:${job.productId}`;
  let uploadedNewR2Key: string | null = preUploadedR2Key || null;
  let resolvedServiceName: string | undefined;
  let resolvedProductName: string | undefined;

  try {
    const supabase = getBackgroundDbClient(authUser.accessToken);
    if (!supabase) {
      throw new Error('No se pudo autenticar la sesión con la base de datos.');
    }

    // STAGE 1: YELLOW — Uploading compressed image to R2 (or using browser-uploaded key)
    const yellowStarted = Date.now();
    const resolved = await resolveServiceAndTargetProduct(supabase, job);
    if (!resolved) {
      throw new Error('No se encontró el servicio en tu cuenta.');
    }

    job.serviceSlug = resolved.serviceRow.public_slug;
    resolvedServiceName = resolved.serviceRow.nombre || undefined;
    if (resolved.productRow) {
      resolvedProductName = resolved.productRow.nombre || undefined;
      job.oldImageUrl = resolved.productRow.image_url || job.oldImageUrl;
      job.oldR2Key =
        resolved.productRow.r2_key || extractR2KeyFromMediaUrl(job.oldImageUrl);
      job.productPosition = resolved.productRow.position;
    } else {
      job.oldR2Key = extractR2KeyFromMediaUrl(job.oldImageUrl);
    }

    if (!isR2Configured()) {
      const missing = getMissingR2EnvNames();
      throw new Error(
        `Faltan variables de R2 (${missing.join(', ')}). Revisa la configuración del servidor.`,
      );
    }

    let stored: { key: string; url: string; sizeBytes: number };
    if (preUploadedR2Key && isValidMediaKey(preUploadedR2Key)) {
      stored = {
        key: preUploadedR2Key,
        url: resolveMediaUrl(preUploadedR2Key, requestOrigin),
        sizeBytes: Math.max(0, Math.trunc(preUploadedSizeBytes ?? 0)),
      };
      uploadedNewR2Key = stored.key;
      markFreeAccountImageConsumed(authUser, stored.key);
    } else if (buffer && buffer.byteLength > 0) {
      const uploaded = await processAndStoreUploadedImage(
        buffer,
        requestOrigin,
        'catalog',
      );
      stored = {
        key: uploaded.key,
        url: uploaded.url,
        sizeBytes: uploaded.sizeBytes,
      };
      uploadedNewR2Key = stored.key;
      markFreeAccountImageConsumed(authUser, stored.key);
      await ensureMinimumBeat(yellowStarted);
    } else {
      throw new Error('No se recibió una imagen válida para actualizar.');
    }

    // STAGE 2: GREEN — Receiving R2 URL
    const greenStarted = Date.now();
    job.stage = 'green_r2_url';
    job.newR2Key = stored.key;
    job.newImageUrl = stored.url;
    job.updatedAt = new Date().toISOString();
    await persistEditJobToSupabase(job, authUser.accessToken);
    if (!preUploadedR2Key) {
      await ensureMinimumBeat(greenStarted);
    }

    // STAGE 3: BLUE — Verifying/rendering image bytes from R2
    const blueStarted = Date.now();
    job.stage = 'blue_rendering';
    job.updatedAt = new Date().toISOString();
    await persistEditJobToSupabase(job, authUser.accessToken);

    const verifiedStored = await readImageFromR2(stored.key);
    if (
      !verifiedStored.buffer ||
      verifiedStored.buffer.byteLength === 0 ||
      !detectImageFormat(verifiedStored.buffer)
    ) {
      throw new Error('La imagen almacenada no se pudo renderizar correctamente.');
    }
    await ensureMinimumBeat(blueStarted);

    // STAGE 4: ORANGE (ZAPOTE) — AI Mapping + Content Policy Moderation
    job.stage = 'orange_mapping';
    job.updatedAt = new Date().toISOString();
    await persistEditJobToSupabase(job, authUser.accessToken);

    const editContextParts = [
      resolvedServiceName ? `Servicio: ${resolvedServiceName}` : '',
      resolved.siblingProducts.length > 0
        ? `Otros artículos en este catálogo: ${resolved.siblingProducts
            .map((p) => `${p.nombre} [${p.categoria} / ${p.subcategoria}]`)
            .join(', ')}`
        : resolvedProductName
          ? `Producto que se está reemplazando: ${resolvedProductName} [${resolved.productRow?.categoria || 'General'} / ${resolved.productRow?.subcategoria || resolved.productRow?.categoria || 'General'}]`
          : '',
    ].filter(Boolean);
    const editContextHint =
      editContextParts.length > 0 ? editContextParts.join(' · ') : undefined;

    const userInstructions = sanitizeUserInstructionsList(rawUserInstructions);
    const mapped = await scheduleVisionAgentTask(
      { userId: job.userId, priority: 'express' },
      (assignedAgent) =>
        mapStoredImageWithGemini({
          key: stored.key,
          imageUrl: stored.url,
          preferredAgent: assignedAgent,
          maxAttempts: 3,
          serviceContextHint: editContextHint,
          userInstructions,
        }),
    );

    // APPROVED! Now atomically update servicio_productos & snapshot_json BEFORE deleting old R2 key
    if (resolved.productRow) {
      const { error: prodUpdateErr } = await supabase
        .from('servicio_productos')
        .update({
          image_url: stored.url,
          r2_key: stored.key,
          nombre: mapped.nombre,
          categoria: mapped.categoria,
          subcategoria: mapped.subcategoria,
          descripcion: mapped.descripcion,
          saved_percent: savedPercent,
        })
        .eq('id', resolved.productRow.id)
        .eq('user_id', job.userId);

      if (prodUpdateErr) {
        throw new Error(
          `No se pudo actualizar el producto en la base de datos: ${prodUpdateErr.message}`,
        );
      }
    }

    const updatedSnapshot = buildUpdatedServiceSnapshot(
      resolved.serviceRow.snapshot_json,
      {
        productId: resolved.productRow?.id || job.productId,
        productPosition: job.productPosition,
        oldImageUrl: job.oldImageUrl,
        newImageUrl: stored.url,
        savedPercent,
        compressedBytes: stored.sizeBytes,
        mapped,
      },
    );

    await supabase
      .from('servicios')
      .update({
        ...(updatedSnapshot ? { snapshot_json: updatedSnapshot } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', job.serviceId)
      .eq('user_id', job.userId);

    invalidateCoreCatalogCache({ slug: resolved.serviceRow.public_slug });

    // Replacement updated an existing product row, so clear temporary tracking for stored.key to avoid 120s double-counting
    unmarkFreeAccountImageConsumed(job.userId, stored.key);
    if (job.oldR2Key && job.oldR2Key !== stored.key) {
      const oldDeleted = await deleteImageFromR2(job.oldR2Key);
      if (oldDeleted) {
        unmarkFreeAccountImageConsumed(job.userId, job.oldR2Key);
      }
    }
    invalidateUserImageQuotaCache(job.userId);

    // Push live update webhook if Modo Agencia external server auto-sync is enabled
    void triggerServerAgencyAutoSyncOnServiceUpdated({
      authUser,
      serviceId: job.serviceId,
      dedupeKey: `service.updated:${job.id}`,
    });

    job.stage = 'completed';
    job.policyBlocked = false;
    job.errorMessage = null;
    job.mappedProduct = {
      nombre: mapped.nombre,
      categoria: mapped.categoria,
      subcategoria: mapped.subcategoria,
      descripcion: mapped.descripcion,
      url: stored.url,
    };
    job.updatedAt = new Date().toISOString();
    await persistEditJobToSupabase(job, authUser.accessToken);
    await recordCompletedUserImageEdit(authUser);

    pushServerNotification({
      userId: job.userId,
      category: 'image_edit_success',
      dedupeKey: `edit_done:${job.id}`,
      dedupeCooldownMs: 24 * 60 * 60 * 1000,
      meta: {
        serviceId: job.serviceId,
        serviceName: resolvedServiceName,
        serviceSlug: job.serviceSlug,
        productName: mapped.nombre || resolvedProductName,
        jobId: job.id,
      },
    });
  } catch (err) {
    // PLAN B SAFETY ROLLBACK: Always delete the temporary new R2 key & preserve old image untouched!
    if (uploadedNewR2Key) {
      const rolledBack = await deleteImageFromR2(uploadedNewR2Key);
      if (rolledBack) {
        unmarkFreeAccountImageConsumed(job.userId, uploadedNewR2Key);
      }
      invalidateUserImageQuotaCache(job.userId);
    }

    const isPolicy = err instanceof GeminiMapError && err.kind === 'policy';
    const message =
      err instanceof Error
        ? err.message
        : 'No se pudo completar la edición de la imagen.';

    job.stage = isPolicy ? 'policy_blocked' : 'failed';
    job.policyBlocked = isPolicy;
    job.errorMessage = message;
    job.newImageUrl = null;
    job.newR2Key = null;
    job.mappedProduct = null;
    job.updatedAt = new Date().toISOString();
    await persistEditJobToSupabase(job, authUser.accessToken);

    pushServerNotification({
      userId: job.userId,
      category: isPolicy ? 'image_edit_rejected' : 'image_edit_error',
      dedupeKey: `edit_fail:${job.id}`,
      dedupeCooldownMs: 24 * 60 * 60 * 1000,
      meta: {
        serviceId: job.serviceId,
        serviceName: resolvedServiceName,
        serviceSlug: job.serviceSlug,
        productName: resolvedProductName,
        reason: isPolicy ? message : undefined,
        jobId: job.id,
      },
    });
  } finally {
    activeJobKeys.delete(activeKey);
  }
}

export class FreeImageEditQuotaError extends Error {
  used: number;
  limit: number;
  planTier: PlanTier;
  period: 'day' | 'month';
  constructor(
    used: number,
    limit: number,
    planTier: PlanTier = 'free',
    period: 'day' | 'month' = 'month',
  ) {
    const planLabel = getPlanDisplayName(planTier);
    const message =
      planTier !== 'free'
        ? period === 'day'
          ? `Has alcanzado el límite de ${limit} ediciones de imagen por día en tu plan ${planLabel}.`
          : `Has alcanzado el límite de ${limit} ediciones de imagen este mes en tu plan ${planLabel}.`
        : `Has alcanzado el límite de ${limit} ediciones de imagen este mes en el plan gratuito.`;
    super(message);
    this.name = 'FreeImageEditQuotaError';
    this.used = used;
    this.limit = limit;
    this.planTier = planTier;
    this.period = period;
  }
}

export async function countUserImageEdits(
  authUser: AuthenticatedRequestUser,
): Promise<{ monthlyUsed: number; dailyUsed: number }> {
  const monthPrefix = getCurrentMonthKey();
  const dayPrefix = getCurrentDayKey();
  const monthStartIso = `${monthPrefix}-01T00:00:00.000Z`;
  const monthlyJobIds = new Set<string>();
  const dailyJobIds = new Set<string>();

  for (const job of editJobsById.values()) {
    if (job.userId !== authUser.userId) continue;
    if (!job.createdAt.startsWith(monthPrefix)) continue;
    if (job.stage === 'failed' || job.stage === 'policy_blocked') continue;
    monthlyJobIds.add(job.id);
    if (job.createdAt.startsWith(dayPrefix)) {
      dailyJobIds.add(job.id);
    }
  }

  if (!editJobsTableMissingByUser.get(authUser.userId)) {
    const supabase = createUserSupabaseClient(authUser.accessToken);
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('servicio_edicion_trabajos')
          .select('id, stage, created_at')
          .eq('user_id', authUser.userId)
          .gte('created_at', monthStartIso);

        if (isMissingRelationError(error)) {
          editJobsTableMissingByUser.set(authUser.userId, true);
        } else if (Array.isArray(data)) {
          for (const row of data) {
            const id = typeof row?.id === 'string' ? row.id : '';
            const stage = typeof row?.stage === 'string' ? row.stage : '';
            const createdAt = typeof row?.created_at === 'string' ? row.created_at : '';
            if (!id) continue;
            if (stage === 'failed' || stage === 'policy_blocked') continue;
            monthlyJobIds.add(id);
            if (createdAt.startsWith(dayPrefix)) {
              dailyJobIds.add(id);
            }
          }
        }
      } catch {
        // Non-fatal DB read fallback; in-memory edits still count
      }
    }
  }

  return {
    monthlyUsed: monthlyJobIds.size,
    dailyUsed: dailyJobIds.size,
  };
}

export async function getUserTotalImageEdits(
  authUser: AuthenticatedRequestUser,
): Promise<number> {
  const memTotal = editsTotalMemoryByUser.get(authUser.userId) ?? 0;
  let validInMemJobs = 0;
  for (const job of editJobsById.values()) {
    if (job.userId !== authUser.userId) continue;
    if (job.stage === 'failed' || job.stage === 'policy_blocked') continue;
    validInMemJobs += 1;
  }

  let dbCounterTotal = 0;
  let historicalJobsTotal = 0;

  const supabase = createUserSupabaseClient(authUser.accessToken);
  if (supabase) {
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc(
        'get_my_account_quota_counters',
      );
      if (!rpcErr && rpcData && typeof rpcData === 'object') {
        const parsed = Number((rpcData as Record<string, unknown>).edits_total);
        if (Number.isFinite(parsed) && parsed >= 0) {
          dbCounterTotal = Math.trunc(parsed);
        }
      }
    } catch {
      // Non-fatal fallback
    }

    if (!editJobsTableMissingByUser.get(authUser.userId)) {
      try {
        const { count, error } = await supabase
          .from('servicio_edicion_trabajos')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', authUser.userId)
          .neq('stage', 'failed')
          .neq('stage', 'policy_blocked');

        if (isMissingRelationError(error)) {
          editJobsTableMissingByUser.set(authUser.userId, true);
        } else if (typeof count === 'number' && Number.isFinite(count)) {
          historicalJobsTotal = Math.max(0, Math.trunc(count));
        }
      } catch {
        // Non-fatal fallback
      }
    }
  }

  const resolved = Math.max(
    memTotal,
    validInMemJobs,
    dbCounterTotal,
    historicalJobsTotal,
  );
  if (resolved > memTotal) {
    editsTotalMemoryByUser.set(authUser.userId, resolved);
  }
  return resolved;
}

export async function countUserMonthlyImageEdits(
  authUser: AuthenticatedRequestUser,
): Promise<number> {
  const counts = await countUserImageEdits(authUser);
  return counts.monthlyUsed;
}

export async function startServiceImageEditJob(
  input: StartServiceImageEditInput,
): Promise<ServiceImageEditJob> {
  const activeKey = `${input.authUser.userId}:${input.serviceId}:${input.productId}`;
  if (activeJobKeys.has(activeKey)) {
    throw new Error('Ya hay una edición en curso para esta imagen.');
  }

  const planTier = resolveUserPlanTier(
    input.authUser.email,
    input.authUser.appMetadata,
  );
  if (planTier === 'free') {
    const { monthlyUsed } = await countUserImageEdits(input.authUser);
    if (monthlyUsed >= FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY) {
      throw new FreeImageEditQuotaError(
        monthlyUsed,
        FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY,
        'free',
        'month',
      );
    }
  } else {
    const limits = getPlanLimitsForTier(planTier);
    const dailyLimit = limits.maxImageEditsDaily;
    const monthlyLimit = limits.maxImageEditsMonthly;
    const { monthlyUsed, dailyUsed } = await countUserImageEdits(input.authUser);
    if (dailyUsed >= dailyLimit) {
      throw new FreeImageEditQuotaError(dailyUsed, dailyLimit, planTier, 'day');
    }
    if (monthlyUsed >= monthlyLimit) {
      throw new FreeImageEditQuotaError(
        monthlyUsed,
        monthlyLimit,
        planTier,
        'month',
      );
    }
  }

  activeJobKeys.add(activeKey);
  const nowIso = new Date().toISOString();
  const jobId = crypto.randomUUID();

  const hasPreUploaded = Boolean(
    input.preUploadedR2Key && isValidMediaKey(input.preUploadedR2Key),
  );
  const preUploadedUrl = hasPreUploaded
    ? resolveMediaUrl(input.preUploadedR2Key!, input.requestOrigin)
    : null;

  const job: ServiceImageEditJob = {
    id: jobId,
    userId: input.authUser.userId,
    serviceId: input.serviceId,
    serviceSlug: '',
    productId: input.productId,
    productPosition:
      typeof input.productPosition === 'number' && Number.isFinite(input.productPosition)
        ? Math.trunc(input.productPosition)
        : null,
    sourceType: input.sourceType,
    stage: hasPreUploaded ? 'green_r2_url' : 'yellow_uploading_r2',
    oldImageUrl: (input.oldImageUrl || '').trim(),
    oldR2Key: extractR2KeyFromMediaUrl(input.oldImageUrl),
    newImageUrl: preUploadedUrl,
    newR2Key: hasPreUploaded ? input.preUploadedR2Key! : null,
    mappedProduct: null,
    errorMessage: null,
    policyBlocked: false,
    seenAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  editJobsById.set(jobId, job);
  void markEarlierUnseenJobsSeen(
    input.authUser.userId,
    input.serviceId,
    input.productId,
    jobId,
    input.authUser.accessToken,
  );
  await persistEditJobToSupabase(job, input.authUser.accessToken);

  void runEditImageWorker({
    job,
    authUser: input.authUser,
    requestOrigin: input.requestOrigin,
    buffer: input.buffer,
    preUploadedR2Key: input.preUploadedR2Key,
    preUploadedSizeBytes: input.preUploadedSizeBytes,
    savedPercent: input.savedPercent,
    userInstructions: sanitizeUserInstructionsList(input.userInstructions),
  });

  return job;
}

export async function listServiceImageEditJobs(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
): Promise<ServiceImageEditJob[]> {
  const byProduct = new Map<string, ServiceImageEditJob>();

  const consider = (candidate: ServiceImageEditJob) => {
    if (candidate.userId !== authUser.userId || candidate.serviceId !== serviceId) {
      return;
    }
    if (candidate.seenAt) return;
    const prev = byProduct.get(candidate.productId);
    if (!prev) {
      byProduct.set(candidate.productId, candidate);
      return;
    }
    // Always prioritize in-flight memory workers or fresher updates
    if (isActiveImageEditStage(candidate.stage) && !isActiveImageEditStage(prev.stage)) {
      byProduct.set(candidate.productId, candidate);
      return;
    }
    if (
      isActiveImageEditStage(prev.stage) === isActiveImageEditStage(candidate.stage) &&
      candidate.updatedAt > prev.updatedAt
    ) {
      byProduct.set(candidate.productId, candidate);
    }
  };

  for (const job of editJobsById.values()) {
    consider(job);
  }

  if (!editJobsTableMissingByUser.get(authUser.userId)) {
    const supabase = createUserSupabaseClient(authUser.accessToken);
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('servicio_edicion_trabajos')
          .select('*')
          .eq('user_id', authUser.userId)
          .eq('servicio_id', serviceId)
          .is('seen_at', null)
          .order('updated_at', { ascending: false })
          .limit(100);

        if (isMissingRelationError(error)) {
          editJobsTableMissingByUser.set(authUser.userId, true);
        } else if (Array.isArray(data)) {
          for (const rawRow of data) {
            if (!rawRow || typeof rawRow !== 'object') continue;
            const parsed = mapSupabaseRowToJob(rawRow as Record<string, unknown>);
            if (!parsed) continue;
            // Do not overwrite an actively running in-memory worker with an older DB snapshot
            const inMem = editJobsById.get(parsed.id);
            if (inMem && isActiveImageEditStage(inMem.stage)) {
              consider(inMem);
            } else {
              editJobsById.set(parsed.id, parsed);
              consider(parsed);
            }
          }
        }
      } catch {
        // Non-fatal DB read fallback
      }
    }
  }

  return Array.from(byProduct.values());
}

export async function markServiceImageEditJobSeen(
  authUser: AuthenticatedRequestUser,
  serviceId: string,
  jobId: string,
): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const inMem = editJobsById.get(jobId);
  if (inMem && inMem.userId === authUser.userId && inMem.serviceId === serviceId) {
    inMem.seenAt = nowIso;
    inMem.updatedAt = nowIso;
  }

  if (editJobsTableMissingByUser.get(authUser.userId)) {
    return Boolean(inMem);
  }

  const supabase = createUserSupabaseClient(authUser.accessToken);
  if (!supabase) return Boolean(inMem);

  try {
    const { error } = await supabase
      .from('servicio_edicion_trabajos')
      .update({ seen_at: nowIso, updated_at: nowIso })
      .eq('id', jobId)
      .eq('user_id', authUser.userId)
      .eq('servicio_id', serviceId);

    if (isMissingRelationError(error)) {
      editJobsTableMissingByUser.set(authUser.userId, true);
    }
    return !error || Boolean(inMem);
  } catch {
    return Boolean(inMem);
  }
}
