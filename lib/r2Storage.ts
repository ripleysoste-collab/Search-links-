import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import {
  type CORSRule,
  DeleteObjectCommand,
  GetBucketCorsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { isOriginAllowed, normalizeExactOrigin } from './originSecurity.ts';
import { getR2UploadProofSigningSecret } from './serverSecrets.ts';

const ALLOWED_KEY_REGEX =
  /^[a-z0-9][a-z0-9/_-]{2,180}\.(webp|jpe?g|png|gif|avif)$/i;

const EXTENSION_CONTENT_TYPES: Record<string, string> = {
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  avif: 'image/avif',
};

export const UPLOAD_MIME_TO_EXTENSION: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

export interface DetectedImageMagicFormat {
  extension: string;
  contentType: string;
}

export function detectImageMagicFormat(
  buffer: Buffer,
): DetectedImageMagicFormat | null {
  if (!buffer || buffer.byteLength < 12) return null;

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

let cachedClient: S3Client | null = null;
let cachedSignature = '';

function cleanEnv(value: string | undefined, varName?: string): string {
  let cleaned = (value || '').trim().replace(/^["']|["']$/g, '').trim();
  if (varName && cleaned) {
    cleaned = cleaned.replace(new RegExp(`^${varName}\\s*=\\s*`, 'i'), '').trim();
  }
  return cleaned;
}

function isPlaceholderValue(value: string): boolean {
  return /^TU_[A-Z0-9_]+$/i.test(value.trim());
}

function normalizeR2Endpoint(rawEndpoint: string, rawAccountId: string): string {
  let candidate = rawEndpoint;
  if ((!candidate || isPlaceholderValue(candidate)) && rawAccountId && !isPlaceholderValue(rawAccountId)) {
    candidate = `https://${rawAccountId}.r2.cloudflarestorage.com`;
  }
  if (!candidate || isPlaceholderValue(candidate)) return '';
  if (!/^https?:\/\//i.test(candidate) && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    // Cloudflare R2 bucket Settings -> "S3 API" copies https://<account>.r2.cloudflarestorage.com/<bucket>
    // S3Client expects ONLY the base origin without the bucket path.
    return parsed.origin;
  } catch {
    return candidate.replace(/\/+$/, '');
  }
}

function normalizeR2PublicBaseUrl(rawUrl: string): string {
  if (!rawUrl || isPlaceholderValue(rawUrl)) return '';
  let candidate = rawUrl;
  if (!/^https?:\/\//i.test(candidate) && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    // Ignore private S3 API domain if pasted into R2_PUBLIC_BASE_URL by mistake
    if (parsed.hostname.endsWith('.r2.cloudflarestorage.com')) {
      return '';
    }
    return parsed.href.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function getR2Env() {
  const accountId = cleanEnv(process.env.R2_ACCOUNT_ID, 'R2_ACCOUNT_ID');
  const endpoint = normalizeR2Endpoint(
    cleanEnv(process.env.R2_ENDPOINT, 'R2_ENDPOINT'),
    accountId,
  );
  const rawAccessKeyId = cleanEnv(process.env.R2_ACCESS_KEY_ID, 'R2_ACCESS_KEY_ID');
  const rawSecretAccessKey = cleanEnv(
    process.env.R2_SECRET_ACCESS_KEY,
    'R2_SECRET_ACCESS_KEY',
  );
  const accessKeyId = isPlaceholderValue(rawAccessKeyId) ? '' : rawAccessKeyId;
  const secretAccessKey = isPlaceholderValue(rawSecretAccessKey)
    ? ''
    : rawSecretAccessKey;
  const rawBucket = cleanEnv(process.env.R2_BUCKET_NAME, 'R2_BUCKET_NAME')
    .replace(/^\/+|\/+$/g, '');
  const bucketName =
    rawBucket && !isPlaceholderValue(rawBucket) ? rawBucket : 'searchlink-media';
  const publicBaseUrl = normalizeR2PublicBaseUrl(
    cleanEnv(process.env.R2_PUBLIC_BASE_URL, 'R2_PUBLIC_BASE_URL'),
  );

  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicBaseUrl,
  };
}

export function isR2Configured(): boolean {
  const { endpoint, accessKeyId, secretAccessKey, bucketName } = getR2Env();
  return Boolean(endpoint && accessKeyId && secretAccessKey && bucketName);
}

export function getMissingR2EnvNames(): string[] {
  const { endpoint, accessKeyId, secretAccessKey } = getR2Env();
  const missing: string[] = [];
  if (!endpoint) missing.push('R2_ENDPOINT');
  if (!accessKeyId) missing.push('R2_ACCESS_KEY_ID');
  if (!secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY');
  return missing;
}

export function getR2BucketName(): string {
  return getR2Env().bucketName;
}

export function getR2PublicBaseUrl(): string {
  return getR2Env().publicBaseUrl;
}

export function getR2Client(): S3Client {
  const { endpoint, accessKeyId, secretAccessKey } = getR2Env();
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error('El almacenamiento multimedia en la nube no está configurado.');
  }

  const signature = `${endpoint}:${accessKeyId}`;
  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
    cachedSignature = signature;
  }

  return cachedClient;
}

export function isValidMediaKey(key: string): boolean {
  if (!key || key.includes('..') || key.includes('//')) return false;
  return ALLOWED_KEY_REGEX.test(key);
}

export function buildSafeObjectKey(options?: {
  prefix?: string;
  extension?: string;
}): string {
  const now = new Date();
  const yearMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const rawPrefix = (options?.prefix || 'uploads')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32) || 'uploads';

  const rawExt = (options?.extension || 'webp')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const safeExt = rawExt in EXTENSION_CONTENT_TYPES ? rawExt : 'webp';

  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return `${rawPrefix}/${yearMonth}/${id}.${safeExt}`;
}

export function resolveMediaUrl(key: string, requestOrigin?: string): string {
  const { publicBaseUrl } = getR2Env();
  if (publicBaseUrl) {
    return `${publicBaseUrl}/${key}`;
  }
  const relativePath = `/api/media?k=${encodeURIComponent(key)}`;
  const cleanOrigin =
    normalizeExactOrigin(requestOrigin) ||
    normalizeExactOrigin(process.env.RENDER_EXTERNAL_URL) ||
    normalizeExactOrigin(process.env.APP_URL);
  if (cleanOrigin) {
    return `${cleanOrigin}${relativePath}`;
  }
  return relativePath;
}

export interface UploadImageToR2Input {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  cacheControl?: string;
  requestOrigin?: string;
}

export interface UploadImageToR2Result {
  key: string;
  url: string;
  sizeBytes: number;
}

export async function uploadImageToR2(
  input: UploadImageToR2Input,
): Promise<UploadImageToR2Result> {
  if (!isValidMediaKey(input.key)) {
    throw new Error('Ruta de archivo no válida para almacenamiento.');
  }
  if (!input.contentType.toLowerCase().startsWith('image/')) {
    throw new Error('Solo se permite subir archivos de imagen.');
  }

  const client = getR2Client();
  const bucketName = getR2BucketName();

  await client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
      CacheControl:
        input.cacheControl || 'public, max-age=31536000, immutable',
    }),
  );

  return {
    key: input.key,
    url: resolveMediaUrl(input.key, input.requestOrigin),
    sizeBytes: input.body.byteLength,
  };
}

export interface StoredR2Image {
  buffer: Buffer;
  contentType: string;
  etag?: string;
}

export type StreamedR2ImageResult =
  | {
      notModified: true;
      etag?: string;
    }
  | {
      notModified: false;
      stream: Readable;
      contentType: string;
      contentLength?: number;
      etag?: string;
    };

export async function openImageStreamFromR2(
  key: string,
  options?: { ifNoneMatch?: string },
): Promise<StreamedR2ImageResult> {
  if (!isValidMediaKey(key)) {
    throw new Error('Clave de archivo no válida.');
  }

  const client = getR2Client();
  const bucketName = getR2BucketName();
  const ifNoneMatch = options?.ifNoneMatch?.trim() || undefined;

  let result;
  try {
    result = await client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
        ...(ifNoneMatch ? { IfNoneMatch: ifNoneMatch } : {}),
      }),
    );
  } catch (err) {
    const metaStatus = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata
      ?.httpStatusCode;
    const errName = err instanceof Error ? err.name : '';
    if (metaStatus === 304 || errName === 'NotModified' || errName === '304') {
      return {
        notModified: true,
        etag: ifNoneMatch,
      };
    }
    throw err;
  }

  if (!result.Body) {
    throw new Error('Archivo no encontrado.');
  }

  const ext = key.split('.').pop()?.toLowerCase() || 'webp';
  const fallbackType = EXTENSION_CONTENT_TYPES[ext] || 'image/webp';
  const rawType = (result.ContentType || fallbackType).toLowerCase();
  const contentType = rawType.startsWith('image/') ? rawType : fallbackType;

  const stream =
    result.Body instanceof Readable
      ? result.Body
      : Readable.from(result.Body as unknown as AsyncIterable<Uint8Array>);

  return {
    notModified: false,
    stream,
    contentType,
    contentLength:
      typeof result.ContentLength === 'number' && Number.isFinite(result.ContentLength)
        ? Math.max(0, Math.trunc(result.ContentLength))
        : undefined,
    etag: result.ETag,
  };
}

export async function readImageFromR2(key: string): Promise<StoredR2Image> {
  if (!isValidMediaKey(key)) {
    throw new Error('Clave de archivo no válida.');
  }

  const client = getR2Client();
  const bucketName = getR2BucketName();

  const result = await client.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    }),
  );

  if (!result.Body) {
    throw new Error('Archivo no encontrado.');
  }

  const bytes = await result.Body.transformToByteArray();
  const ext = key.split('.').pop()?.toLowerCase() || 'webp';
  const fallbackType = EXTENSION_CONTENT_TYPES[ext] || 'image/webp';
  const rawType = (result.ContentType || fallbackType).toLowerCase();
  const contentType = rawType.startsWith('image/') ? rawType : fallbackType;

  return {
    buffer: Buffer.from(bytes),
    contentType,
    etag: result.ETag,
  };
}

export async function deleteImageFromR2(key: string): Promise<boolean> {
  if (!key || !isValidMediaKey(key) || !isR2Configured()) {
    return false;
  }

  try {
    const client = getR2Client();
    const bucketName = getR2BucketName();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export async function deleteImagesFromR2(keys: string[]): Promise<number> {
  const uniqueKeys = Array.from(
    new Set(keys.filter((k) => typeof k === 'string' && isValidMediaKey(k))),
  );
  if (uniqueKeys.length === 0 || !isR2Configured()) return 0;

  let deletedCount = 0;
  for (const key of uniqueKeys) {
    const ok = await deleteImageFromR2(key);
    if (ok) deletedCount++;
  }
  return deletedCount;
}

export function signUploadProof(
  userId: string,
  key: string,
  ttlSeconds = 3600,
): string {
  if (!userId || !isValidMediaKey(key)) {
    throw new Error('No se pudo firmar la referencia del archivo.');
  }
  const exp = Math.floor(Date.now() / 1000) + Math.max(60, Math.trunc(ttlSeconds));
  const payload = `${userId}|${key}|${exp}`;
  const sig = crypto
    .createHmac('sha256', getR2UploadProofSigningSecret())
    .update(payload)
    .digest('hex');
  return `${exp.toString(36)}.${sig}`;
}

export function verifyUploadProof(
  userId: string,
  key: string,
  proof: unknown,
): boolean {
  if (
    !userId ||
    !isValidMediaKey(key) ||
    typeof proof !== 'string' ||
    !proof.includes('.')
  ) {
    return false;
  }
  const dotIdx = proof.indexOf('.');
  const expPart = proof.slice(0, dotIdx);
  const sigPart = proof.slice(dotIdx + 1);
  if (!expPart || !/^[0-9a-f]{64}$/i.test(sigPart)) {
    return false;
  }
  const exp = Number.parseInt(expPart, 36);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', getR2UploadProofSigningSecret())
    .update(`${userId}|${key}|${exp}`)
    .digest('hex');

  const a = Buffer.from(sigPart.toLowerCase(), 'utf8');
  const b = Buffer.from(expectedHex.toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface PresignedImageUploadTarget {
  key: string;
  putUrl: string;
  publicUrl: string;
  contentType: string;
  expiresAt: string;
}

export async function createPresignedImagePutUrl(options: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
  requestOrigin?: string;
}): Promise<PresignedImageUploadTarget> {
  if (!isValidMediaKey(options.key)) {
    throw new Error('Ruta de archivo no válida para almacenamiento.');
  }
  const normalizedType = options.contentType.trim().toLowerCase();
  if (!(normalizedType in UPLOAD_MIME_TO_EXTENSION)) {
    throw new Error('Solo se permite subir archivos de imagen válidos.');
  }

  const client = getR2Client();
  const bucketName = getR2BucketName();
  const expiresIn = Math.max(60, Math.min(900, Math.trunc(options.expiresInSeconds ?? 300)));

  const putUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucketName,
      Key: options.key,
      ContentType: normalizedType,
    }),
    { expiresIn },
  );

  return {
    key: options.key,
    putUrl,
    publicUrl: resolveMediaUrl(options.key, options.requestOrigin),
    contentType: normalizedType,
    expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
  };
}

export async function verifyImageObjectExistsInR2(
  key: string,
  options?: {
    verifyMagicBytes?: boolean;
    deleteOnInvalidBytes?: boolean;
  },
): Promise<{
  exists: boolean;
  sizeBytes: number;
  contentType: string;
  validImageBytes: boolean;
}> {
  if (!key || !isValidMediaKey(key) || !isR2Configured()) {
    return {
      exists: false,
      sizeBytes: 0,
      contentType: '',
      validImageBytes: false,
    };
  }
  try {
    const client = getR2Client();
    const bucketName = getR2BucketName();
    const result = await client.send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    const sizeBytes =
      typeof result.ContentLength === 'number' &&
      Number.isFinite(result.ContentLength)
        ? Math.max(0, Math.trunc(result.ContentLength))
        : 0;
    const headContentType =
      typeof result.ContentType === 'string' ? result.ContentType : '';

    if (!options?.verifyMagicBytes) {
      return {
        exists: true,
        sizeBytes,
        contentType: headContentType,
        validImageBytes: sizeBytes > 0,
      };
    }

    if (sizeBytes < 12) {
      if (options.deleteOnInvalidBytes !== false) {
        await client
          .send(new DeleteObjectCommand({ Bucket: bucketName, Key: key }))
          .catch(() => {});
      }
      return {
        exists: true,
        sizeBytes,
        contentType: headContentType,
        validImageBytes: false,
      };
    }

    const headerObj = await client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
        Range: 'bytes=0-31',
      }),
    );
    const headerBytes = headerObj.Body
      ? Buffer.from(await headerObj.Body.transformToByteArray())
      : Buffer.alloc(0);
    const detected = detectImageMagicFormat(headerBytes);

    if (!detected) {
      if (options.deleteOnInvalidBytes !== false) {
        await client
          .send(new DeleteObjectCommand({ Bucket: bucketName, Key: key }))
          .catch(() => {});
      }
      return {
        exists: true,
        sizeBytes,
        contentType: headContentType,
        validImageBytes: false,
      };
    }

    return {
      exists: true,
      sizeBytes,
      contentType: detected.contentType,
      validImageBytes: true,
    };
  } catch {
    return {
      exists: false,
      sizeBytes: 0,
      contentType: '',
      validImageBytes: false,
    };
  }
}

const corsEnsuredOrigins = new Set<string>();
const corsInFlightByOrigin = new Map<string, Promise<boolean>>();

function corsRuleCoversOriginPut(rule: CORSRule, origin: string): boolean {
  const origins = Array.isArray(rule.AllowedOrigins) ? rule.AllowedOrigins : [];
  const methods = Array.isArray(rule.AllowedMethods)
    ? rule.AllowedMethods.map((m) => m.toUpperCase())
    : [];
  const headers = Array.isArray(rule.AllowedHeaders)
    ? rule.AllowedHeaders.map((h) => h.toLowerCase())
    : [];

  const matchesOrigin = origins.some(
    (entry) => entry === '*' || entry.trim().replace(/\/+$/, '').toLowerCase() === origin.toLowerCase(),
  );
  const matchesMethod = methods.includes('PUT');
  const matchesHeader =
    headers.includes('*') || headers.includes('content-type');

  return matchesOrigin && matchesMethod && matchesHeader;
}

export async function ensureR2BucketCorsForOrigin(
  rawOrigin?: string,
): Promise<boolean> {
  if (!rawOrigin || !isR2Configured()) return false;
  const cleanOrigin = normalizeExactOrigin(rawOrigin);
  if (!cleanOrigin || !isOriginAllowed(cleanOrigin)) {
    return false;
  }

  if (corsEnsuredOrigins.has(cleanOrigin)) return true;
  const existingPromise = corsInFlightByOrigin.get(cleanOrigin);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    try {
      const client = getR2Client();
      const bucketName = getR2BucketName();
      let existingRules: CORSRule[] = [];

      try {
        const current = await client.send(
          new GetBucketCorsCommand({ Bucket: bucketName }),
        );
        if (Array.isArray(current.CORSRules)) {
          existingRules = current.CORSRules;
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name !== 'NoSuchCORSConfiguration') {
          // R2 key might be Object Read/Write only (no Bucket CORS edit access)
          corsEnsuredOrigins.add(cleanOrigin);
          return false;
        }
      }

      if (existingRules.some((rule) => corsRuleCoversOriginPut(rule, cleanOrigin))) {
        corsEnsuredOrigins.add(cleanOrigin);
        return true;
      }

      const nextRules: CORSRule[] = [
        ...existingRules,
        {
          AllowedOrigins: [cleanOrigin],
          AllowedMethods: ['PUT', 'GET', 'HEAD'],
          AllowedHeaders: ['content-type'],
          ExposeHeaders: ['ETag'],
          MaxAgeSeconds: 3600,
        },
      ];

      await client.send(
        new PutBucketCorsCommand({
          Bucket: bucketName,
          CORSConfiguration: {
            CORSRules: nextRules,
          },
        }),
      );
      corsEnsuredOrigins.add(cleanOrigin);
      return true;
    } catch {
      corsEnsuredOrigins.add(cleanOrigin);
      return false;
    } finally {
      corsInFlightByOrigin.delete(cleanOrigin);
    }
  })();

  corsInFlightByOrigin.set(cleanOrigin, task);
  return task;
}

export const AUDIO_UPLOAD_MIME_TO_EXTENSION: Record<string, string> = {
  'audio/ogg': 'ogg',
  'audio/opus': 'opus',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/webm': 'webm',
  'audio/flac': 'flac',
  'audio/aac': 'aac',
  'audio/amr': 'amr',
};

const ALLOWED_TEMP_AUDIO_KEY_REGEX =
  /^temp-audio\/[a-z0-9][a-z0-9/_-]{2,180}\.(ogg|oga|opus|mp3|m4a|wav|webm|flac|aac|amr)$/i;

export function isValidTempAudioKey(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\0')) {
    return false;
  }
  return ALLOWED_TEMP_AUDIO_KEY_REGEX.test(clean);
}

export async function createPresignedAudioPutUrl(options: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<{
  key: string;
  putUrl: string;
  contentType: string;
  expiresAt: string;
}> {
  if (!isValidTempAudioKey(options.key)) {
    throw new Error('Ruta temporal de audio no válida.');
  }
  const normalizedType = options.contentType.trim().toLowerCase();
  if (!(normalizedType in AUDIO_UPLOAD_MIME_TO_EXTENSION)) {
    throw new Error('Solo se permite subir archivos de audio válidos.');
  }

  const client = getR2Client();
  const bucketName = getR2BucketName();
  const expiresIn = Math.max(60, Math.min(900, Math.trunc(options.expiresInSeconds ?? 300)));

  const putUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucketName,
      Key: options.key,
      ContentType: normalizedType,
    }),
    { expiresIn },
  );

  return {
    key: options.key,
    putUrl,
    contentType: normalizedType,
    expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
  };
}

export async function verifyAudioObjectExistsInR2(key: string): Promise<{
  exists: boolean;
  sizeBytes: number;
  contentType: string;
}> {
  if (!key || !isValidTempAudioKey(key) || !isR2Configured()) {
    return { exists: false, sizeBytes: 0, contentType: '' };
  }
  try {
    const client = getR2Client();
    const bucketName = getR2BucketName();
    const result = await client.send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    const sizeBytes =
      typeof result.ContentLength === 'number' &&
      Number.isFinite(result.ContentLength)
        ? Math.max(0, Math.trunc(result.ContentLength))
        : 0;
    const contentType =
      typeof result.ContentType === 'string' ? result.ContentType : '';
    return { exists: sizeBytes > 0, sizeBytes, contentType };
  } catch {
    return { exists: false, sizeBytes: 0, contentType: '' };
  }
}

export async function deleteAudioObjectFromR2(key: string): Promise<boolean> {
  if (!key || !isValidTempAudioKey(key) || !isR2Configured()) {
    return false;
  }
  try {
    const client = getR2Client();
    const bucketName = getR2BucketName();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

const VISION_UPLOAD_MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const ALLOWED_TEMP_VISION_KEY_REGEX =
  /^temp-vision\/[a-z0-9][a-z0-9/_-]{2,180}\.(jpg|jpeg|png|webp|gif)$/i;

export function isValidTempVisionKey(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\0')) {
    return false;
  }
  return ALLOWED_TEMP_VISION_KEY_REGEX.test(clean);
}

export async function createPresignedVisionPutUrl(options: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<{
  key: string;
  putUrl: string;
  contentType: string;
  expiresAt: string;
}> {
  if (!isValidTempVisionKey(options.key)) {
    throw new Error('Ruta temporal de visión no válida.');
  }
  const normalizedType = options.contentType.trim().toLowerCase();
  if (!(normalizedType in VISION_UPLOAD_MIME_TO_EXTENSION)) {
    throw new Error('Solo se permite subir imágenes JPG, PNG, WebP o GIF.');
  }

  const client = getR2Client();
  const bucketName = getR2BucketName();
  const expiresIn = Math.max(60, Math.min(900, Math.trunc(options.expiresInSeconds ?? 300)));

  const putUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucketName,
      Key: options.key,
      ContentType: normalizedType,
    }),
    { expiresIn },
  );

  return {
    key: options.key,
    putUrl,
    contentType: normalizedType,
    expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
  };
}

export async function verifyVisionObjectExistsInR2(key: string): Promise<{
  exists: boolean;
  sizeBytes: number;
  contentType: string;
}> {
  if (!key || !isValidTempVisionKey(key) || !isR2Configured()) {
    return { exists: false, sizeBytes: 0, contentType: '' };
  }
  try {
    const client = getR2Client();
    const bucketName = getR2BucketName();
    const result = await client.send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    const sizeBytes =
      typeof result.ContentLength === 'number' &&
      Number.isFinite(result.ContentLength)
        ? Math.max(0, Math.trunc(result.ContentLength))
        : 0;
    const contentType =
      typeof result.ContentType === 'string' ? result.ContentType : '';
    return { exists: sizeBytes > 0, sizeBytes, contentType };
  } catch {
    return { exists: false, sizeBytes: 0, contentType: '' };
  }
}

export async function readTempVisionObjectFromR2(key: string): Promise<{
  buffer: Buffer;
  contentType: string;
}> {
  if (!isValidTempVisionKey(key)) {
    throw new Error('Ruta temporal de visión no válida.');
  }
  const client = getR2Client();
  const bucketName = getR2BucketName();
  const result = await client.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    }),
  );
  if (!result.Body) {
    throw new Error('Archivo temporal no encontrado.');
  }
  const bytes = await result.Body.transformToByteArray();
  return {
    buffer: Buffer.from(bytes),
    contentType: typeof result.ContentType === 'string' ? result.ContentType : '',
  };
}

export async function deleteVisionObjectFromR2(key: string): Promise<boolean> {
  if (!key || !isValidTempVisionKey(key) || !isR2Configured()) {
    return false;
  }
  try {
    const client = getR2Client();
    const bucketName = getR2BucketName();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    return true;
  } catch {
    return false;
  }
}





