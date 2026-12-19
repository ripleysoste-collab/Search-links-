import { getApiBaseUrl, resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';

export interface CompressedImageResult {
  blob: Blob;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
  savedPercent: number;
}

export interface UploadedCompressedImage extends CompressedImageResult {
  key: string;
  url: string;
}

export type ImageCompressionFormat = 'webp' | 'jpeg';

const MAX_EDGE_PX = 1600;
const PRIMARY_WEBP_QUALITY = 0.8;
const SECONDARY_WEBP_QUALITY = 0.68;
const PRIMARY_JPEG_QUALITY = 0.84;
const SECONDARY_JPEG_QUALITY = 0.74;

async function decodeImageSource(
  source: Blob,
): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(source);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement decoding
    }
  }

  const objectUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      el.src = objectUrl;
    });

    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function renderImageBlobFromUrl(
  imageUrl: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const tryFetchBlob = async (targetUrl: string): Promise<Blob> => {
    const response = await fetch(targetUrl, {
      mode: 'cors',
      signal,
    });
    if (!response.ok) {
      throw new Error(`No se pudo renderizar la imagen (${response.status}).`);
    }
    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new Error('La imagen descargada está vacía.');
    }
    return blob;
  };

  let blob: Blob;
  const isAlreadyProxied = imageUrl.startsWith('/api/image-proxy');
  const isRemoteHttp = /^https?:\/\//i.test(imageUrl);

  if (isAlreadyProxied || !isRemoteHttp) {
    blob = await tryFetchBlob(resolveApiUrl(imageUrl));
  } else {
    try {
      blob = await tryFetchBlob(imageUrl);
    } catch (err) {
      if (signal?.aborted) throw err;
      blob = await tryFetchBlob(
        resolveApiUrl(`/api/image-proxy?url=${encodeURIComponent(imageUrl)}`),
      );
    }
  }

  // Verify the downloaded bytes actually decode/render as a valid image
  const decoded = await decodeImageSource(blob);
  decoded.cleanup();
  return blob;
}

export async function compressImageToFormat(
  source: Blob,
  format: ImageCompressionFormat = 'webp',
): Promise<CompressedImageResult> {
  const originalBytes = source.size;
  const decoded = await decodeImageSource(source);

  try {
    const srcW = Math.max(1, decoded.width);
    const srcH = Math.max(1, decoded.height);
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo inicializar el motor gráfico de compresión.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (format === 'jpeg') {
      // Prevent transparent PNG/WebP backgrounds from turning solid black in JPEG
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    decoded.draw(ctx, targetW, targetH);

    let bestBlob: Blob | null = null;
    let chosenMime = 'image/webp';
    let chosenExt = 'webp';

    if (format === 'jpeg') {
      chosenMime = 'image/jpeg';
      chosenExt = 'jpg';
      bestBlob = await canvasToBlob(canvas, 'image/jpeg', PRIMARY_JPEG_QUALITY);
      if (
        bestBlob &&
        bestBlob.size > Math.max(260 * 1024, originalBytes * 0.45)
      ) {
        const smallerBlob = await canvasToBlob(
          canvas,
          'image/jpeg',
          SECONDARY_JPEG_QUALITY,
        );
        if (smallerBlob && smallerBlob.size < bestBlob.size) {
          bestBlob = smallerBlob;
        }
      }
    } else {
      // Encode to WebP (modern smallest lossless-like perceptual format)
      bestBlob = await canvasToBlob(canvas, 'image/webp', PRIMARY_WEBP_QUALITY);

      // Fallback to JPEG only if the browser does not support WebP encoding
      if (!bestBlob || bestBlob.type !== 'image/webp') {
        bestBlob = await canvasToBlob(canvas, 'image/jpeg', PRIMARY_JPEG_QUALITY);
        chosenMime = 'image/jpeg';
        chosenExt = 'jpg';
      } else if (
        bestBlob.size > Math.max(220 * 1024, originalBytes * 0.35)
      ) {
        // Adaptive second pass if still larger than expected while preserving sharpness
        const smallerBlob = await canvasToBlob(
          canvas,
          'image/webp',
          SECONDARY_WEBP_QUALITY,
        );
        if (smallerBlob && smallerBlob.size < bestBlob.size) {
          bestBlob = smallerBlob;
        }
      }
    }

    if (!bestBlob) {
      throw new Error('No se pudo comprimir la imagen.');
    }

    // If an already tiny image in the exact target format became larger after re-encode, keep original bytes
    const targetMime = format === 'jpeg' ? 'image/jpeg' : 'image/webp';
    const shouldKeepOriginal =
      source.type === targetMime &&
      scale === 1 &&
      originalBytes <= bestBlob.size &&
      originalBytes <= 3.5 * 1024 * 1024;

    const finalBlob: Blob = shouldKeepOriginal ? source : bestBlob;
    const finalMime = shouldKeepOriginal ? targetMime : chosenMime;
    const finalExt = shouldKeepOriginal
      ? format === 'jpeg'
        ? 'jpg'
        : 'webp'
      : chosenExt;
    const compressedBytes = finalBlob.size;

    const savedPercent =
      originalBytes > 0
        ? Math.max(
            0,
            Math.min(
              99,
              Math.round(((originalBytes - compressedBytes) / originalBytes) * 100),
            ),
          )
        : 0;

    return {
      blob: finalBlob,
      mimeType: finalMime,
      extension: finalExt,
      width: targetW,
      height: targetH,
      originalBytes,
      compressedBytes,
      savedPercent,
    };
  } finally {
    decoded.cleanup();
  }
}

export async function compressImageToWebp(
  source: Blob,
): Promise<CompressedImageResult> {
  return compressImageToFormat(source, 'webp');
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen comprimida.'));
      }
    };
    reader.onerror = () => reject(new Error('No se pudo preparar la imagen para subir.'));
    reader.readAsDataURL(blob);
  });
}

export type UploadFolderPrefix = 'catalog' | 'org-logos';
export type UploadPresignPurpose = 'catalog' | 'edit' | 'org-logos';

export interface PresignBrowserUploadItem {
  clientItemId: string;
  mimeType: string;
  sizeBytes: number;
}

export interface PresignedBrowserUploadTarget {
  clientItemId: string;
  key: string;
  putUrl: string;
  publicUrl: string;
  contentType: string;
  uploadProof: string;
  expiresAt: string;
}

export interface BrowserUploadedImageResult {
  key: string;
  url: string;
  uploadProof: string;
  sizeBytes: number;
  method: 'direct-r2' | 'proxy-binary';
}

export interface OrphanedR2CleanupItem {
  r2Key: string;
  uploadProof: string;
}

// Coordinate the first direct-R2 upload check so concurrent workers don't fire
// multiple failing CORS preflights if the bucket isn't configured for direct PUT.
let directR2CorsConfirmed = false;
let directR2CorsUnavailable = false;
let directR2ProbeInFlight: Promise<BrowserUploadedImageResult | null> | null = null;

function toAbsoluteMediaUrl(rawUrl: string): string {
  const mediaOrigin = getApiBaseUrl() || window.location.origin;
  return rawUrl.startsWith('/') ? `${mediaOrigin}${rawUrl}` : rawUrl;
}

export class PresignUploadRequestError extends Error {
  quotaExceeded?: boolean;
  servicePaused?: boolean;
  pauseBoth?: boolean;
  editLimitReached?: boolean;
  period?: 'day' | 'month';
  used?: number;
  limit?: number;
  statusCode: number;

  constructor(
    message: string,
    statusCode: number,
    meta?: {
      quotaExceeded?: boolean;
      servicePaused?: boolean;
      pauseBoth?: boolean;
      editLimitReached?: boolean;
      period?: 'day' | 'month';
      used?: number;
      limit?: number;
    },
  ) {
    super(message);
    this.statusCode = statusCode;
    this.quotaExceeded = meta?.quotaExceeded;
    this.servicePaused = meta?.servicePaused;
    this.pauseBoth = meta?.pauseBoth;
    this.editLimitReached = meta?.editLimitReached;
    this.period = meta?.period;
    this.used = meta?.used;
    this.limit = meta?.limit;
  }
}

export async function presignBrowserR2Uploads(
  items: PresignBrowserUploadItem[],
  purpose: UploadPresignPurpose = 'catalog',
  signal?: AbortSignal,
): Promise<Record<string, PresignedBrowserUploadTarget>> {
  if (items.length === 0) return {};
  const accessToken = await getSupabaseAccessToken();
  if (!accessToken) {
    throw new PresignUploadRequestError(
      'Inicia sesión con Google para subir imágenes.',
      401,
    );
  }

  const response = await fetch(resolveApiUrl('/api/upload/presign'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ purpose, items }),
    signal,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    uploads?: PresignedBrowserUploadTarget[];
    error?: string;
    quotaExceeded?: boolean;
    servicePaused?: boolean;
    pauseBoth?: boolean;
    editLimitReached?: boolean;
    period?: 'day' | 'month';
    used?: number;
    limit?: number;
  };

  if (!response.ok || !Array.isArray(payload.uploads)) {
    throw new PresignUploadRequestError(
      payload.error ||
        `Error HTTP ${response.status} al preparar la subida directa a R2.`,
      response.status,
      {
        quotaExceeded: payload.quotaExceeded || response.status === 429,
        servicePaused: payload.servicePaused || response.status === 503,
        pauseBoth: Boolean(payload.pauseBoth),
        editLimitReached: payload.editLimitReached,
        period: payload.period,
        used: payload.used,
        limit: payload.limit,
      },
    );
  }

  const byClientId: Record<string, PresignedBrowserUploadTarget> = {};
  for (const target of payload.uploads) {
    if (target?.clientItemId && target?.key && target?.putUrl) {
      byClientId[target.clientItemId] = target;
    }
  }
  return byClientId;
}

export async function cleanupOrphanedR2Uploads(
  items: OrphanedR2CleanupItem[],
  options?: { keepalive?: boolean },
): Promise<void> {
  const validItems = items.filter((it) => it.r2Key && it.uploadProof);
  if (validItems.length === 0) return;

  const accessToken = await getSupabaseAccessToken();
  if (!accessToken) return;

  await fetch(resolveApiUrl('/api/upload/cleanup'), {
    method: 'POST',
    credentials: 'include',
    keepalive: Boolean(options?.keepalive),
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ items: validItems }),
  }).catch(() => {
    // Non-fatal cleanup request
  });
}

async function uploadBinaryViaProxyEndpoint(options: {
  blob: Blob;
  mimeType: string;
  folder: UploadFolderPrefix;
  signal?: AbortSignal;
}): Promise<BrowserUploadedImageResult> {
  const accessToken = await getSupabaseAccessToken();
  const authHeaders: Record<string, string> = accessToken
    ? { Authorization: `Bearer ${accessToken}` }
    : {};

  const uploadEndpoint = resolveApiUrl('/api/upload');
  const useRawBinary = options.blob.size <= 4 * 1024 * 1024;
  const response = useRawBinary
    ? await fetch(uploadEndpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...authHeaders,
          'Content-Type': options.mimeType,
          'X-Upload-Folder': options.folder,
        },
        body: options.blob,
        signal: options.signal,
      })
    : await fetch(uploadEndpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json',
          'X-Upload-Folder': options.folder,
        },
        body: JSON.stringify({
          folder: options.folder,
          mimeType: options.mimeType,
          dataBase64: await blobToDataUrl(options.blob),
        }),
        signal: options.signal,
      });

  const rawBody = await response.text();
  let payload: {
    key?: string;
    url?: string;
    sizeBytes?: number;
    uploadProof?: string;
    error?: string;
  } = {};

  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    payload = {};
  }

  if (!response.ok || !payload.key || !payload.url) {
    throw new Error(
      payload.error ||
        `Error HTTP ${response.status} al guardar la imagen en la nube.`,
    );
  }

  return {
    key: payload.key,
    url: toAbsoluteMediaUrl(payload.url),
    uploadProof: payload.uploadProof || '',
    sizeBytes: payload.sizeBytes ?? options.blob.size,
    method: 'proxy-binary',
  };
}

export async function uploadBlobDirectOrProxy(options: {
  blob: Blob;
  mimeType: string;
  folder?: UploadFolderPrefix;
  presignedTarget?: PresignedBrowserUploadTarget | null;
  signal?: AbortSignal;
}): Promise<BrowserUploadedImageResult> {
  const folder = options.folder ?? 'catalog';
  const target = options.presignedTarget;

  const tryDirectPut = async (
    putTarget: PresignedBrowserUploadTarget,
  ): Promise<BrowserUploadedImageResult | null> => {
    try {
      const directResponse = await fetch(putTarget.putUrl, {
        method: 'PUT',
        mode: 'cors',
        headers: {
          'Content-Type': putTarget.contentType || options.mimeType,
        },
        body: options.blob,
        signal: options.signal,
      });

      if (directResponse.ok) {
        directR2CorsConfirmed = true;
        return {
          key: putTarget.key,
          url: toAbsoluteMediaUrl(putTarget.publicUrl),
          uploadProof: putTarget.uploadProof,
          sizeBytes: options.blob.size,
          method: 'direct-r2',
        };
      }
      return null;
    } catch (err) {
      if (options.signal?.aborted) throw err;
      if (err instanceof TypeError) {
        directR2CorsUnavailable = true;
      }
      return null;
    }
  };

  if (target?.putUrl && !directR2CorsUnavailable) {
    if (directR2CorsConfirmed) {
      const directResult = await tryDirectPut(target);
      if (directResult) return directResult;
    } else if (directR2ProbeInFlight) {
      await directR2ProbeInFlight.catch(() => null);
      if (options.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (!directR2CorsUnavailable && directR2CorsConfirmed) {
        const directResult = await tryDirectPut(target);
        if (directResult) return directResult;
      }
    } else {
      const probePromise = tryDirectPut(target);
      directR2ProbeInFlight = probePromise;
      try {
        const directResult = await probePromise;
        if (directResult) return directResult;
      } finally {
        if (directR2ProbeInFlight === probePromise) {
          directR2ProbeInFlight = null;
        }
      }
    }
  }

  return uploadBinaryViaProxyEndpoint({
    blob: options.blob,
    mimeType: options.mimeType,
    folder,
    signal: options.signal,
  });
}

export async function uploadCompressedImage(
  compressed: CompressedImageResult,
  signal?: AbortSignal,
  folder: UploadFolderPrefix = 'catalog',
): Promise<UploadedCompressedImage> {
  let presignedTarget: PresignedBrowserUploadTarget | null = null;
  if (!directR2CorsUnavailable) {
    try {
      const targets = await presignBrowserR2Uploads(
        [
          {
            clientItemId: 'single-upload',
            mimeType: compressed.mimeType,
            sizeBytes: compressed.blob.size,
          },
        ],
        folder === 'org-logos' ? 'org-logos' : 'catalog',
        signal,
      );
      presignedTarget = targets['single-upload'] ?? null;
    } catch (err) {
      if (signal?.aborted) throw err;
      if (err instanceof PresignUploadRequestError && err.quotaExceeded) {
        throw err;
      }
    }
  }

  const uploaded = await uploadBlobDirectOrProxy({
    blob: compressed.blob,
    mimeType: compressed.mimeType,
    folder,
    presignedTarget,
    signal,
  });

  return {
    ...compressed,
    key: uploaded.key,
    url: uploaded.url,
    compressedBytes: uploaded.sizeBytes || compressed.compressedBytes,
  };
}

export async function compressAndUploadOrgLogo(
  file: File,
  signal?: AbortSignal,
): Promise<UploadedCompressedImage> {
  const compressed = await compressImageToWebp(file);
  return uploadCompressedImage(compressed, signal, 'org-logos');
}

export interface VisualInspectionDetails {
  cantidad_productos_visibles: number;
  conteo_detallado: string;
  colores: string[];
  forma_y_estructura: string;
  materiales_y_texturas: string[];
  tamano_minimo_estimado: string;
  micro_detalles: string;
}

export interface MappedImageMetadata {
  nombre: string;
  categoria: string;
  subcategoria?: string;
  descripcion: string;
  analisis_visual?: VisualInspectionDetails;
  url: string;
}
