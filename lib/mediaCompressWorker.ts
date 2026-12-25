import crypto from 'node:crypto';
import {
  createPresignedImagePutUrl,
  detectImageMagicFormat,
  isR2Configured,
  UPLOAD_MIME_TO_EXTENSION,
} from './r2Storage.ts';

export const MAX_DIRECT_IMAGE_BYTES = 4 * 1024 * 1024; // Safe ceiling under Vercel 4.5 MB limit
export const MAX_TEMP_UPLOAD_BYTES = 20 * 1024 * 1024; // Matches Vercel worker R2 temp limit
export const DEFAULT_MAX_WIDTH = 1024;
export const DEFAULT_QUALITY = 82;
export const WORKER_REQUEST_TIMEOUT_MS = 55_000;
export const WORKER_HEALTH_TIMEOUT_MS = 8_000;

const TEMP_SOURCE_KEY_PATTERN =
  /^temp\/media-api\/([a-f0-9]{16})\/[a-z0-9][a-z0-9/_-]{2,140}\.(webp|jpe?g|png|gif|avif)$/;
const TARGET_R2_KEY_PATTERN = /^[a-z0-9][a-z0-9/_-]{2,180}\.webp$/;

export type MediaProcessMode = 'binary' | 'r2';
export type MediaResponseFormat = 'json' | 'binary';

export interface CompressWorkerConfig {
  workerUrl: string;
  secret: string;
}

export interface NormalizedMediaProcessInput {
  mode: MediaProcessMode;
  responseFormat: MediaResponseFormat;
  maxWidth: number;
  quality: number;
  sourceKey: string;
  imageBase64: string;
  inputByteLength: number;
  replaceImageId: string;
  replaceR2Key: string;
}

export interface MediaCompressSuccessResult {
  ok: true;
  mode: MediaProcessMode;
  mimeType: 'image/webp';
  width: number;
  height: number;
  bytesBefore: number;
  bytesAfter: number;
  savingsPercent: number;
  tempDeleted: boolean;
  key?: string;
  url?: string;
  dataBase64?: string;
}

export interface MediaCompressErrorResult {
  ok: false;
  status: number;
  code?: string;
  error: string;
}

export type MediaCompressResult =
  | MediaCompressSuccessResult
  | MediaCompressErrorResult;

export interface MediaTempTicketResult {
  ok: true;
  sourceKey: string;
  putUrl: string;
  contentType: string;
  expiresAt: string;
  maxBytes: number;
}

export interface MediaWorkerStatusResult {
  ok: true;
  workerConfigured: boolean;
  r2Configured: boolean;
  workerReachable: boolean;
  workerStatus?: number;
  service?: string;
  runtime?: string;
}

function cleanEnvValue(raw: string | undefined): string {
  return String(raw || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

export function normalizeCompressWorkerUrl(raw: string | undefined): string {
  const value = cleanEnvValue(raw);
  if (!value) return '';
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return '';
  }

  const host = parsed.hostname.toLowerCase();
  const isLocalDev = host === 'localhost' || host === '127.0.0.1';
  if (parsed.protocol === 'https:') {
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return '';
    }
  } else if (!(parsed.protocol === 'http:' && isLocalDev)) {
    return '';
  }

  // Strip trailing slashes and ignore query/hash/credentials.
  if (parsed.username || parsed.password) return '';
  return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
}

export function readCompressWorkerConfig(
  env: Record<string, string | undefined> = process.env,
): CompressWorkerConfig | null {
  const workerUrl = normalizeCompressWorkerUrl(env.COMPRESS_WORKER_URL);
  const secret = cleanEnvValue(env.BOTVEX_WORKER_SECRET);
  if (!workerUrl || !secret) {
    return null;
  }
  return { workerUrl, secret };
}

export function deriveMediaOwnerPrefix(ownerId: string): string {
  const clean = String(ownerId || '').trim();
  if (!clean) {
    throw new Error('Identificador de propietario requerido.');
  }
  return crypto.createHash('sha256').update(`botvex-media:${clean}`).digest('hex').slice(0, 16);
}

export function buildTempSourceKey(ownerId: string, extension: string): string {
  const ownerPrefix = deriveMediaOwnerPrefix(ownerId);
  const cleanExt = extension.trim().toLowerCase().replace(/^\./, '');
  const normalizedExt = cleanExt === 'jpeg' ? 'jpg' : cleanExt;
  if (!['webp', 'jpg', 'png', 'gif', 'avif'].includes(normalizedExt)) {
    throw new Error('Extensión de imagen no compatible.');
  }
  const randomId = crypto.randomBytes(12).toString('hex');
  const key = `temp/media-api/${ownerPrefix}/${randomId}.${normalizedExt}`;
  if (!TEMP_SOURCE_KEY_PATTERN.test(key)) {
    throw new Error('No se pudo generar la ruta temporal.');
  }
  return key;
}

export function buildTargetWebpKey(
  ownerId: string,
  now: Date = new Date(),
): string {
  const ownerPrefix = deriveMediaOwnerPrefix(ownerId);
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomId = crypto.randomBytes(12).toString('hex');
  const key = `media-api/${ownerPrefix}/${datePart}/${randomId}.webp`;
  if (!TARGET_R2_KEY_PATTERN.test(key)) {
    throw new Error('No se pudo generar la ruta de destino.');
  }
  return key;
}

export function isOwnedTempSourceKey(key: string, ownerId: string): boolean {
  if (typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\0')) {
    return false;
  }
  const match = TEMP_SOURCE_KEY_PATTERN.exec(clean);
  if (!match) return false;
  return match[1] === deriveMediaOwnerPrefix(ownerId);
}

export function computeWorkerHmacSignature(
  secret: string,
  timestamp: string,
  bodyBuffer: Buffer,
): string {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(`${timestamp}.`);
  hmac.update(bodyBuffer);
  return hmac.digest('hex');
}

export function signWorkerRequestHeaders(
  secret: string,
  bodyBuffer: Buffer,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): { 'X-BotVex-Timestamp': string; 'X-BotVex-Signature': string } {
  const timestamp = String(nowSeconds);
  return {
    'X-BotVex-Timestamp': timestamp,
    'X-BotVex-Signature': computeWorkerHmacSignature(secret, timestamp, bodyBuffer),
  };
}

export function clampMediaOptions(raw: Record<string, unknown> = {}): {
  mode: MediaProcessMode;
  responseFormat: MediaResponseFormat;
  maxWidth: number;
  quality: number;
} {
  const modeRaw = String(raw.mode || '').trim().toLowerCase();
  const mode: MediaProcessMode =
    modeRaw === 'r2' || modeRaw === 'url' || modeRaw === 'store'
      ? 'r2'
      : 'binary';

  const responseRaw = String(raw.responseFormat || '').trim().toLowerCase();
  const responseFormat: MediaResponseFormat =
    mode === 'binary' && responseRaw === 'binary' ? 'binary' : 'json';

  const rawWidth = Number(raw.maxWidth);
  const rawQuality = Number(raw.quality);
  const maxWidth =
    Number.isFinite(rawWidth) && rawWidth > 0
      ? Math.max(64, Math.min(2048, Math.round(rawWidth)))
      : DEFAULT_MAX_WIDTH;
  const quality =
    Number.isFinite(rawQuality) && rawQuality > 0
      ? Math.max(40, Math.min(95, Math.round(rawQuality)))
      : DEFAULT_QUALITY;

  return { mode, responseFormat, maxWidth, quality };
}

function decodeAndValidateDirectBase64(
  rawBase64: string,
): { ok: true; compactBase64: string; byteLength: number } | MediaCompressErrorResult {
  const trimmed = rawBase64.trim();
  const commaIdx = trimmed.startsWith('data:') ? trimmed.indexOf(',') : -1;
  const compact = (commaIdx >= 0 ? trimmed.slice(commaIdx + 1) : trimmed).replace(/\s+/g, '');

  if (!compact || !/^[A-Za-z0-9+/=]+$/.test(compact)) {
    return {
      ok: false,
      status: 400,
      error: 'imageBase64 contiene caracteres inválidos.',
    };
  }

  const buffer = Buffer.from(compact, 'base64');
  if (buffer.byteLength === 0) {
    return { ok: false, status: 400, error: 'La imagen está vacía.' };
  }
  if (buffer.byteLength > MAX_DIRECT_IMAGE_BYTES) {
    return {
      ok: false,
      status: 413,
      code: 'USE_R2_TEMP_UPLOAD',
      error: 'La imagen supera 4 MB. Solicita /api/v1/media/upload-ticket para subirla a R2 temp/.',
    };
  }

  const detected = detectImageMagicFormat(buffer);
  if (!detected) {
    return {
      ok: false,
      status: 415,
      error: 'Formato no compatible. Envía JPEG, PNG, WebP, GIF o AVIF válido.',
    };
  }

  return {
    ok: true,
    compactBase64: compact,
    byteLength: buffer.byteLength,
  };
}

export function normalizeMediaProcessPayload(input: {
  ownerId: string;
  body?: Record<string, unknown>;
  rawImageBuffer?: Buffer | null;
  queryOptions?: Record<string, unknown>;
  acceptHeader?: string;
}):
  | { ok: true; value: NormalizedMediaProcessInput }
  | MediaCompressErrorResult {
  const source = input.rawImageBuffer
    ? (input.queryOptions || {})
    : (input.body || {});
  const clamped = clampMediaOptions(source);
  const acceptLower = String(input.acceptHeader || '').toLowerCase();
  const responseFormat: MediaResponseFormat =
    clamped.mode === 'binary' &&
    (clamped.responseFormat === 'binary' ||
      (acceptLower.includes('image/webp') && !acceptLower.includes('application/json')))
      ? 'binary'
      : 'json';

  if (input.rawImageBuffer) {
    if (input.rawImageBuffer.byteLength === 0) {
      return { ok: false, status: 400, error: 'La imagen está vacía.' };
    }
    if (input.rawImageBuffer.byteLength > MAX_DIRECT_IMAGE_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'USE_R2_TEMP_UPLOAD',
        error: 'La imagen supera 4 MB. Solicita /api/v1/media/upload-ticket para subirla a R2 temp/.',
      };
    }
    if (!detectImageMagicFormat(input.rawImageBuffer)) {
      return {
        ok: false,
        status: 415,
        error: 'Formato no compatible. Envía JPEG, PNG, WebP, GIF o AVIF válido.',
      };
    }
    return {
      ok: true,
      value: {
        mode: clamped.mode,
        responseFormat,
        maxWidth: clamped.maxWidth,
        quality: clamped.quality,
        sourceKey: '',
        imageBase64: input.rawImageBuffer.toString('base64'),
        inputByteLength: input.rawImageBuffer.byteLength,
        replaceImageId: String(input.queryOptions?.replaceImageId || '').trim(),
        replaceR2Key: String(input.queryOptions?.replaceR2Key || '').trim(),
      },
    };
  }

  const body = input.body || {};
  const sourceKey =
    typeof body.sourceKey === 'string' ? body.sourceKey.trim() : '';
  const replaceImageId =
    typeof body.replaceImageId === 'string' ? body.replaceImageId.trim() : '';
  const replaceR2Key =
    typeof body.replaceR2Key === 'string' ? body.replaceR2Key.trim() : '';

  if (sourceKey) {
    if (!isOwnedTempSourceKey(sourceKey, input.ownerId)) {
      return {
        ok: false,
        status: 400,
        error: 'sourceKey inválido o no pertenece a tu sesión.',
      };
    }
    return {
      ok: true,
      value: {
        mode: clamped.mode,
        responseFormat,
        maxWidth: clamped.maxWidth,
        quality: clamped.quality,
        sourceKey,
        imageBase64: '',
        inputByteLength: 0,
        replaceImageId,
        replaceR2Key,
      },
    };
  }

  const rawBase64 =
    typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
  if (!rawBase64.trim()) {
    return {
      ok: false,
      status: 400,
      error: 'Envía sourceKey (en temp/) o imageBase64.',
    };
  }

  const decoded = decodeAndValidateDirectBase64(rawBase64);
  if (!decoded.ok) {
    return decoded;
  }

  return {
    ok: true,
    value: {
      mode: clamped.mode,
      responseFormat,
      maxWidth: clamped.maxWidth,
      quality: clamped.quality,
      sourceKey: '',
      imageBase64: decoded.compactBase64,
      inputByteLength: decoded.byteLength,
      replaceImageId,
      replaceR2Key,
    },
  };
}

export async function processMediaViaWorker(options: {
  ownerId: string;
  input: NormalizedMediaProcessInput;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  nowSeconds?: number;
  nowDate?: Date;
}): Promise<MediaCompressResult> {
  const config = readCompressWorkerConfig(options.env);
  if (!config) {
    return {
      ok: false,
      status: 503,
      error: 'Worker de compresión no configurado (COMPRESS_WORKER_URL / BOTVEX_WORKER_SECRET).',
    };
  }

  const workerPayload: Record<string, unknown> = {
    mode: options.input.mode,
    maxWidth: options.input.maxWidth,
    quality: options.input.quality,
  };
  if (options.input.sourceKey) {
    workerPayload.sourceKey = options.input.sourceKey;
  } else {
    workerPayload.imageBase64 = options.input.imageBase64;
  }
  if (options.input.mode === 'r2') {
    workerPayload.targetKey = buildTargetWebpKey(options.ownerId, options.nowDate);
  }

  const bodyBuffer = Buffer.from(JSON.stringify(workerPayload), 'utf8');
  const signatureHeaders = signWorkerRequestHeaders(
    config.secret,
    bodyBuffer,
    options.nowSeconds,
  );
  const fetchImpl = options.fetchImpl || fetch;

  let response: Response;
  try {
    response = await fetchImpl(`${config.workerUrl}/api/compress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...signatureHeaders,
      },
      body: bodyBuffer,
      signal: AbortSignal.timeout(WORKER_REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError');
    return {
      ok: false,
      status: isTimeout ? 504 : 502,
      error: isTimeout
        ? 'El motor de compresión tardó demasiado en responder.'
        : 'No se pudo conectar con el motor de compresión.',
    };
  }

  let parsed: Record<string, unknown> | null = null;
  try {
    const data = await response.json();
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      parsed = data as Record<string, unknown>;
    }
  } catch {
    parsed = null;
  }

  if (!response.ok || !parsed || parsed.ok !== true) {
    const upstreamError =
      parsed && typeof parsed.error === 'string' && parsed.error.trim()
        ? parsed.error.trim()
        : `Error del motor de compresión (HTTP ${response.status}).`;
    const upstreamCode =
      parsed && typeof parsed.code === 'string' && parsed.code.trim()
        ? parsed.code.trim()
        : undefined;
    const status =
      response.status >= 400 && response.status < 600 ? response.status : 502;
    return {
      ok: false,
      status,
      ...(upstreamCode ? { code: upstreamCode } : {}),
      error: upstreamError,
    };
  }

  const width = Number(parsed.width) || 0;
  const height = Number(parsed.height) || 0;
  const bytesBefore = Number(parsed.bytesBefore) || 0;
  const bytesAfter = Number(parsed.bytesAfter) || 0;
  const savingsPercent = Number(parsed.savingsPercent) || 0;
  const tempDeleted = Boolean(parsed.tempDeleted);

  if (options.input.mode === 'r2') {
    const key = typeof parsed.key === 'string' ? parsed.key : '';
    const url = typeof parsed.url === 'string' ? parsed.url : '';
    if (!key || !url) {
      return {
        ok: false,
        status: 502,
        error: 'El motor de compresión no devolvió una URL válida.',
      };
    }
    return {
      ok: true,
      mode: 'r2',
      mimeType: 'image/webp',
      key,
      url,
      width,
      height,
      bytesBefore,
      bytesAfter,
      savingsPercent,
      tempDeleted,
    };
  }

  const dataBase64 = typeof parsed.dataBase64 === 'string' ? parsed.dataBase64 : '';
  if (!dataBase64) {
    return {
      ok: false,
      status: 502,
      error: 'El motor de compresión no devolvió la imagen comprimida.',
    };
  }

  return {
    ok: true,
    mode: 'binary',
    mimeType: 'image/webp',
    width,
    height,
    bytesBefore,
    bytesAfter,
    savingsPercent,
    tempDeleted,
    dataBase64,
  };
}

export async function issueMediaUploadTicket(options: {
  ownerId: string;
  contentType: unknown;
  sizeBytes?: unknown;
  requestOrigin?: string;
}): Promise<MediaTempTicketResult | MediaCompressErrorResult> {
  if (!isR2Configured()) {
    return {
      ok: false,
      status: 503,
      error: 'Almacenamiento R2 no configurado en el servidor.',
    };
  }

  const normalizedType = String(options.contentType || '').trim().toLowerCase();
  const ext = UPLOAD_MIME_TO_EXTENSION[normalizedType];
  if (!ext) {
    return {
      ok: false,
      status: 415,
      error: 'Tipo de imagen no compatible. Usa JPEG, PNG, WebP, GIF o AVIF.',
    };
  }

  if (options.sizeBytes !== undefined && options.sizeBytes !== null && options.sizeBytes !== '') {
    const parsedSize = Number(options.sizeBytes);
    if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
      return { ok: false, status: 400, error: 'sizeBytes inválido.' };
    }
    if (parsedSize > MAX_TEMP_UPLOAD_BYTES) {
      return {
        ok: false,
        status: 413,
        error: 'La imagen supera el máximo de 20 MB permitido.',
      };
    }
  }

  const sourceKey = buildTempSourceKey(options.ownerId, ext);
  try {
    const target = await createPresignedImagePutUrl({
      key: sourceKey,
      contentType: normalizedType,
      expiresInSeconds: 300,
      requestOrigin: options.requestOrigin,
    });
    return {
      ok: true,
      sourceKey: target.key,
      putUrl: target.putUrl,
      contentType: target.contentType,
      expiresAt: target.expiresAt,
      maxBytes: MAX_TEMP_UPLOAD_BYTES,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'No se pudo generar el ticket temporal de subida.',
    };
  }
}

export async function checkCompressWorkerHealth(options?: {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<MediaWorkerStatusResult> {
  const config = readCompressWorkerConfig(options?.env);
  const r2Configured = isR2Configured();
  if (!config) {
    return {
      ok: true,
      workerConfigured: false,
      r2Configured,
      workerReachable: false,
    };
  }

  const fetchImpl = options?.fetchImpl || fetch;
  try {
    const response = await fetchImpl(`${config.workerUrl}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(WORKER_HEALTH_TIMEOUT_MS),
    });
    let service: string | undefined;
    let runtime: string | undefined;
    try {
      const data = await response.json();
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        if (typeof data.service === 'string') service = data.service;
        if (typeof data.runtime === 'string') runtime = data.runtime;
      }
    } catch {
      // Ignore invalid JSON body on health response
    }
    return {
      ok: true,
      workerConfigured: true,
      r2Configured,
      workerReachable: response.ok,
      workerStatus: response.status,
      ...(service ? { service } : {}),
      ...(runtime ? { runtime } : {}),
    };
  } catch {
    return {
      ok: true,
      workerConfigured: true,
      r2Configured,
      workerReachable: false,
    };
  }
}
