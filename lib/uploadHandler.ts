import {
  buildSafeObjectKey,
  createPresignedImagePutUrl,
  getMissingR2EnvNames,
  isR2Configured,
  signUploadProof,
  UPLOAD_MIME_TO_EXTENSION,
  uploadImageToR2,
} from './r2Storage.ts';

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export type UploadFolderPrefix = 'catalog' | 'org-logos';

export function sanitizeUploadFolderPrefix(raw: unknown): UploadFolderPrefix {
  return raw === 'org-logos' ? 'org-logos' : 'catalog';
}

interface DetectedImageFormat {
  extension: string;
  contentType: string;
}

export function detectImageFormat(buffer: Buffer): DetectedImageFormat | null {
  if (buffer.byteLength < 12) return null;

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { extension: 'webp', contentType: 'image/webp' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: 'jpg', contentType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { extension: 'png', contentType: 'image/png' };
  }

  // GIF: GIF87a or GIF89a
  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return { extension: 'gif', contentType: 'image/gif' };
  }

  // AVIF / HEIF ISOBMFF box
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'avif' || brand === 'avis') {
      return { extension: 'avif', contentType: 'image/avif' };
    }
  }

  return null;
}

export interface ImageUploadResponse {
  key: string;
  url: string;
  sizeBytes: number;
  contentType: string;
}

export function getRequestOrigin(headers: {
  host?: string | string[];
  'x-forwarded-host'?: string | string[];
  'x-forwarded-proto'?: string | string[];
}): string | undefined {
  const rawHost = headers['x-forwarded-host'] || headers.host;
  const hostValue = (Array.isArray(rawHost) ? rawHost[0] : rawHost || '')
    .split(',')[0]
    .trim();

  if (!hostValue || /[\s/\\]/.test(hostValue)) {
    return undefined;
  }

  const rawProto = headers['x-forwarded-proto'];
  const protoCandidate = (
    Array.isArray(rawProto) ? rawProto[0] : rawProto || ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  const isLocal =
    hostValue.startsWith('localhost') || hostValue.startsWith('127.0.0.1');
  const proto =
    protoCandidate === 'http' || protoCandidate === 'https'
      ? protoCandidate
      : isLocal
        ? 'http'
        : 'https';

  return `${proto}://${hostValue}`;
}

export function decodeBase64ImagePayload(rawPayload: unknown): Buffer {
  if (!rawPayload || typeof rawPayload !== 'object') {
    throw new Error('Formato de carga inválido.');
  }

  const record = rawPayload as Record<string, unknown>;
  const rawBase64 =
    typeof record.dataBase64 === 'string'
      ? record.dataBase64
      : typeof record.base64 === 'string'
        ? record.base64
        : '';

  const trimmed = rawBase64.trim();
  if (!trimmed) {
    throw new Error('La imagen enviada está vacía.');
  }

  const commaIndex = trimmed.indexOf(',');
  const base64Body =
    trimmed.startsWith('data:') && commaIndex !== -1
      ? trimmed.slice(commaIndex + 1)
      : trimmed;

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.byteLength === 0) {
    throw new Error('No se pudo decodificar la imagen.');
  }
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen supera el límite máximo permitido de 4 MB.');
  }
  return buffer;
}

export async function processAndStoreUploadedImage(
  buffer: Buffer,
  requestOrigin?: string,
  prefix: UploadFolderPrefix = 'catalog',
): Promise<ImageUploadResponse> {
  if (!isR2Configured()) {
    const missing = getMissingR2EnvNames();
    throw new Error(
      `Faltan variables de R2 en el servidor (${missing.join(', ')}). Revisa la configuración de entorno.`,
    );
  }

  if (!buffer || buffer.byteLength === 0) {
    throw new Error('El archivo de imagen está vacío.');
  }

  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen supera el límite máximo permitido de 4 MB.');
  }

  const detected = detectImageFormat(buffer);
  if (!detected) {
    throw new Error('El archivo no corresponde a un formato de imagen válido.');
  }

  const key = buildSafeObjectKey({
    prefix: sanitizeUploadFolderPrefix(prefix),
    extension: detected.extension,
  });

  try {
    const stored = await uploadImageToR2({
      key,
      body: buffer,
      contentType: detected.contentType,
      requestOrigin,
    });

    return {
      key: stored.key,
      url: stored.url,
      sizeBytes: stored.sizeBytes,
      contentType: detected.contentType,
    };
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    const errMessage = err instanceof Error ? err.message : 'Error de conexión';
    throw new Error(
      `No se pudo guardar en R2 (${errName || 'S3Error'}: ${errMessage.slice(0, 120)})`,
    );
  }
}

export interface PresignUploadItemInput {
  clientItemId: string;
  mimeType: string;
  sizeBytes: number;
}

export interface PresignedUploadTargetItem {
  clientItemId: string;
  key: string;
  putUrl: string;
  publicUrl: string;
  contentType: string;
  uploadProof: string;
  expiresAt: string;
}

export async function createPresignedUploadTargetsForUser(options: {
  userId: string;
  folder: UploadFolderPrefix;
  requestOrigin?: string;
  items: PresignUploadItemInput[];
}): Promise<PresignedUploadTargetItem[]> {
  if (!isR2Configured()) {
    const missing = getMissingR2EnvNames();
    throw new Error(
      `Faltan variables de R2 en el servidor (${missing.join(', ')}). Revisa la configuración de entorno.`,
    );
  }

  const folder = sanitizeUploadFolderPrefix(options.folder);
  const targets = await Promise.all(
    options.items.map(async (item) => {
      const normalizedMime = (item.mimeType || '').trim().toLowerCase();
      const ext = UPLOAD_MIME_TO_EXTENSION[normalizedMime];
      if (!ext) {
        throw new Error('Formato de imagen no admitido para subida directa.');
      }
      if (
        !Number.isFinite(item.sizeBytes) ||
        item.sizeBytes <= 0 ||
        item.sizeBytes > MAX_UPLOAD_BYTES
      ) {
        throw new Error('Cada imagen debe pesar entre 1 byte y 4 MB.');
      }

      const key = buildSafeObjectKey({
        prefix: folder,
        extension: ext,
      });
      const presigned = await createPresignedImagePutUrl({
        key,
        contentType: normalizedMime,
        expiresInSeconds: 300,
        requestOrigin: options.requestOrigin,
      });
      const uploadProof = signUploadProof(options.userId, key, 3600);

      return {
        clientItemId: item.clientItemId,
        key: presigned.key,
        putUrl: presigned.putUrl,
        publicUrl: presigned.publicUrl,
        contentType: presigned.contentType,
        uploadProof,
        expiresAt: presigned.expiresAt,
      };
    }),
  );

  return targets;
}

