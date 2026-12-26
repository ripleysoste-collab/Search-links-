import crypto from 'node:crypto';
import {
  AUDIO_UPLOAD_MIME_TO_EXTENSION,
  createPresignedAudioPutUrl,
  isR2Configured,
} from './r2Storage.ts';
import {
  deriveMediaOwnerPrefix,
  signWorkerRequestHeaders,
} from './mediaCompressWorker.ts';

export const MAX_DIRECT_AUDIO_BYTES = 4 * 1024 * 1024; // Safe ceiling under Vercel 4.5 MB limit
export const MAX_TEMP_AUDIO_UPLOAD_BYTES = 15 * 1024 * 1024; // Matches vercel-audio R2 temp limit
export const MAX_MULTIPART_AUDIO_REQUEST_BYTES = 4.6 * 1024 * 1024;
export const AUDIO_WORKER_REQUEST_TIMEOUT_MS = 55_000;
export const AUDIO_WORKER_HEALTH_TIMEOUT_MS = 8_000;
export const MAX_AUDIO_PROMPT_CHARS = 400;

const TEMP_AUDIO_SOURCE_KEY_PATTERN =
  /^temp-audio\/([a-f0-9]{16})\/[a-z0-9][a-z0-9/_-]{2,140}\.(ogg|oga|opus|mp3|m4a|wav|webm|flac|aac|amr)$/;

const MP4_AUDIO_BRANDS = new Set([
  'm4a ',
  'm4b ',
  'mp41',
  'mp42',
  'isom',
  'iso2',
  'iso5',
  'dash',
  'qt  ',
  '3gp4',
  '3gp5',
]);

export interface AudioWorkerConfig {
  workerUrl: string;
  secret: string;
}

export interface DetectedAudioFormat {
  extension: string;
  contentType: string;
}

export interface NormalizedAudioTranscribeInput {
  sourceKey: string;
  audioBase64: string;
  inputByteLength: number;
  language: string;
  prompt: string;
}

export interface AudioTranscribeSuccessResult {
  ok: true;
  text: string;
  seconds: number;
  language: string | null;
  format: string;
  mimeType: string;
  bytes: number;
  provider: string;
  model: string;
  latencyMs: number;
  attempts: number;
  tempDeleted: boolean;
}

export interface AudioTranscribeErrorResult {
  ok: false;
  status: number;
  code?: string;
  error: string;
}

export type AudioTranscribeResult =
  | AudioTranscribeSuccessResult
  | AudioTranscribeErrorResult;

export interface AudioTempTicketResult {
  ok: true;
  sourceKey: string;
  putUrl: string;
  contentType: string;
  expiresAt: string;
  maxBytes: number;
}

export interface AudioWorkerStatusResult {
  ok: true;
  workerConfigured: boolean;
  r2Configured: boolean;
  workerReachable: boolean;
  workerStatus?: number;
  service?: string;
  runtime?: string;
  configured?: {
    workerSecret?: boolean;
    transcriptionProviders?: number;
    openRouter?: boolean;
    groq?: boolean;
    r2Temp?: boolean;
  };
}

function cleanEnvValue(raw: string | undefined): string {
  return String(raw || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

export function normalizeAudioWorkerUrl(raw: string | undefined): string {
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

  if (parsed.username || parsed.password) return '';
  return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
}

export function readAudioWorkerConfig(
  env: Record<string, string | undefined> = process.env,
): AudioWorkerConfig | null {
  const workerUrl = normalizeAudioWorkerUrl(env.AUDIO_WORKER_URL);
  const secret = cleanEnvValue(env.BOTVEX_WORKER_SECRET);
  if (!workerUrl || !secret) {
    return null;
  }
  return { workerUrl, secret };
}

export function detectAudioMagicFormat(
  buffer: Buffer,
): DetectedAudioFormat | null {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength < 12) return null;

  if (buffer.subarray(0, 4).toString('ascii') === 'OggS') {
    return { extension: 'ogg', contentType: 'audio/ogg' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return { extension: 'wav', contentType: 'audio/wav' };
  }
  if (buffer.subarray(0, 4).toString('ascii') === 'fLaC') {
    return { extension: 'flac', contentType: 'audio/flac' };
  }
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { extension: 'webm', contentType: 'audio/webm' };
  }
  if (buffer.subarray(0, 5).toString('ascii') === '#!AMR') {
    return { extension: 'amr', contentType: 'audio/amr' };
  }
  if (buffer.subarray(0, 3).toString('ascii') === 'ID3') {
    return { extension: 'mp3', contentType: 'audio/mpeg' };
  }
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (MP4_AUDIO_BRANDS.has(brand)) {
      return { extension: 'm4a', contentType: 'audio/mp4' };
    }
    return null;
  }
  if (buffer[0] === 0xff && (buffer[1] & 0xf6) === 0xf0) {
    return { extension: 'aac', contentType: 'audio/aac' };
  }
  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0 && (buffer[1] & 0x06) !== 0) {
    return { extension: 'mp3', contentType: 'audio/mpeg' };
  }

  return null;
}

export function buildTempAudioSourceKey(ownerId: string, extension: string): string {
  const ownerPrefix = deriveMediaOwnerPrefix(ownerId);
  const normalizedExt = extension.trim().toLowerCase().replace(/^\./, '');
  if (
    !['ogg', 'oga', 'opus', 'mp3', 'm4a', 'wav', 'webm', 'flac', 'aac', 'amr'].includes(
      normalizedExt,
    )
  ) {
    throw new Error('Extensión de audio no compatible.');
  }
  const randomId = crypto.randomBytes(12).toString('hex');
  const key = `temp-audio/${ownerPrefix}/${randomId}.${normalizedExt}`;
  if (!TEMP_AUDIO_SOURCE_KEY_PATTERN.test(key)) {
    throw new Error('No se pudo generar la ruta temporal de audio.');
  }
  return key;
}

export function isOwnedTempAudioSourceKey(key: string, ownerId: string): boolean {
  if (typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\0')) {
    return false;
  }
  const match = TEMP_AUDIO_SOURCE_KEY_PATTERN.exec(clean);
  if (!match) return false;
  return match[1] === deriveMediaOwnerPrefix(ownerId);
}

export function sanitizeAudioLanguage(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const match = raw.trim().match(/^([a-zA-Z]{2})(?:[-_]([a-zA-Z]{2}))?$/);
  return match ? match[1].toLowerCase() : '';
}

export function sanitizeAudioPrompt(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, MAX_AUDIO_PROMPT_CHARS);
}

/**
 * Lightweight zero-dependency parser for multipart/form-data uploads (e.g. curl -F file=@nota.ogg, n8n, Make).
 */
export function parseMultipartAudioFormData(
  rawBody: Buffer,
  contentTypeHeader: string,
): { fileBuffer: Buffer | null; fields: Record<string, string> } {
  const fields: Record<string, string> = {};
  const boundaryMatch = contentTypeHeader.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  const boundary = (boundaryMatch?.[1] || boundaryMatch?.[2] || '').trim();
  if (!boundary || rawBody.byteLength === 0) {
    return { fileBuffer: null, fields };
  }

  const delimiter = Buffer.from(`--${boundary}`);
  const headerEndMarker = Buffer.from('\r\n\r\n');
  let fileBuffer: Buffer | null = null;
  let cursor = rawBody.indexOf(delimiter);

  while (cursor !== -1) {
    let partStart = cursor + delimiter.byteLength;
    if (rawBody.subarray(partStart, partStart + 2).toString('ascii') === '--') {
      break;
    }
    if (rawBody.subarray(partStart, partStart + 2).toString('ascii') === '\r\n') {
      partStart += 2;
    }

    const nextDelimiter = rawBody.indexOf(delimiter, partStart);
    if (nextDelimiter === -1) break;

    let partEnd = nextDelimiter;
    if (partEnd >= 2 && rawBody[partEnd - 2] === 0x0d && rawBody[partEnd - 1] === 0x0a) {
      partEnd -= 2;
    }

    const part = rawBody.subarray(partStart, partEnd);
    const headerEnd = part.indexOf(headerEndMarker);
    if (headerEnd !== -1) {
      const headersText = part.subarray(0, headerEnd).toString('utf8');
      const bodyPart = part.subarray(headerEnd + 4);
      const nameMatch = headersText.match(/name="([^"]+)"/i);
      const fieldName = (nameMatch?.[1] || '').trim().toLowerCase();
      const hasFilename = /filename="/i.test(headersText);

      if (hasFilename || fieldName === 'file' || fieldName === 'audio') {
        if (!fileBuffer && bodyPart.byteLength > 0) {
          fileBuffer = Buffer.from(bodyPart);
        }
      } else if (fieldName) {
        fields[fieldName] = bodyPart.toString('utf8').trim();
      }
    }

    cursor = nextDelimiter;
  }

  return { fileBuffer, fields };
}

function decodeAndValidateDirectAudioBase64(
  rawBase64: string,
): { ok: true; compactBase64: string; byteLength: number } | AudioTranscribeErrorResult {
  const trimmed = rawBase64.trim();
  const commaIdx = trimmed.startsWith('data:') ? trimmed.indexOf(',') : -1;
  const compact = (commaIdx >= 0 ? trimmed.slice(commaIdx + 1) : trimmed).replace(/\s+/g, '');

  if (!compact || !/^[A-Za-z0-9+/=]+$/.test(compact)) {
    return {
      ok: false,
      status: 400,
      error: 'audioBase64 contiene caracteres inválidos.',
    };
  }

  const buffer = Buffer.from(compact, 'base64');
  if (buffer.byteLength === 0) {
    return { ok: false, status: 400, error: 'El audio está vacío.' };
  }
  if (buffer.byteLength > MAX_DIRECT_AUDIO_BYTES) {
    return {
      ok: false,
      status: 413,
      code: 'USE_R2_TEMP_UPLOAD',
      error: 'El audio supera 4 MB directo. Solicita /api/v1/audio/upload-ticket para subirlo a temp-audio/.',
    };
  }
  if (!detectAudioMagicFormat(buffer)) {
    return {
      ok: false,
      status: 415,
      error: 'Formato de audio no compatible. Envía OGG/Opus, MP3, M4A, WAV, WebM, FLAC, AAC o AMR válido.',
    };
  }

  return { ok: true, compactBase64: compact, byteLength: buffer.byteLength };
}

export function normalizeAudioTranscribePayload(input: {
  ownerId: string;
  body?: Record<string, unknown>;
  rawAudioBuffer?: Buffer | null;
  queryOptions?: Record<string, unknown>;
}): { ok: true; value: NormalizedAudioTranscribeInput } | AudioTranscribeErrorResult {
  const query = input.queryOptions || {};
  const body = input.body || {};

  if (input.rawAudioBuffer) {
    if (input.rawAudioBuffer.byteLength === 0) {
      return { ok: false, status: 400, error: 'El audio está vacío.' };
    }
    if (input.rawAudioBuffer.byteLength > MAX_DIRECT_AUDIO_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'USE_R2_TEMP_UPLOAD',
        error: 'El audio supera 4 MB directo. Solicita /api/v1/audio/upload-ticket para subirlo a temp-audio/.',
      };
    }
    if (!detectAudioMagicFormat(input.rawAudioBuffer)) {
      return {
        ok: false,
        status: 415,
        error: 'Formato de audio no compatible. Envía OGG/Opus, MP3, M4A, WAV, WebM, FLAC, AAC o AMR válido.',
      };
    }
    return {
      ok: true,
      value: {
        sourceKey: '',
        audioBase64: input.rawAudioBuffer.toString('base64'),
        inputByteLength: input.rawAudioBuffer.byteLength,
        language: sanitizeAudioLanguage(query.language ?? body.language),
        prompt: sanitizeAudioPrompt(query.prompt ?? body.prompt),
      },
    };
  }

  const language = sanitizeAudioLanguage(body.language ?? query.language);
  const prompt = sanitizeAudioPrompt(body.prompt ?? query.prompt);
  const sourceKey = typeof body.sourceKey === 'string' ? body.sourceKey.trim() : '';

  if (sourceKey) {
    if (!isOwnedTempAudioSourceKey(sourceKey, input.ownerId)) {
      return {
        ok: false,
        status: 400,
        error: 'sourceKey inválido o no pertenece a tu sesión.',
      };
    }
    return {
      ok: true,
      value: {
        sourceKey,
        audioBase64: '',
        inputByteLength: 0,
        language,
        prompt,
      },
    };
  }

  const rawBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
  if (!rawBase64.trim()) {
    return {
      ok: false,
      status: 400,
      error: 'Envía un archivo de audio, audioBase64 (<= 4 MB) o sourceKey (en temp-audio/).',
    };
  }

  const decoded = decodeAndValidateDirectAudioBase64(rawBase64);
  if (!decoded.ok) {
    return decoded;
  }

  return {
    ok: true,
    value: {
      sourceKey: '',
      audioBase64: decoded.compactBase64,
      inputByteLength: decoded.byteLength,
      language,
      prompt,
    },
  };
}

export async function transcribeAudioViaWorker(options: {
  ownerId: string;
  input: NormalizedAudioTranscribeInput;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  nowSeconds?: number;
}): Promise<AudioTranscribeResult> {
  const config = readAudioWorkerConfig(options.env);
  if (!config) {
    return {
      ok: false,
      status: 503,
      error: 'Worker de audio no configurado (AUDIO_WORKER_URL / BOTVEX_WORKER_SECRET).',
    };
  }

  const workerPayload: Record<string, unknown> = {};
  if (options.input.sourceKey) {
    workerPayload.sourceKey = options.input.sourceKey;
  } else {
    workerPayload.audioBase64 = options.input.audioBase64;
  }
  if (options.input.language) {
    workerPayload.language = options.input.language;
  }
  if (options.input.prompt) {
    workerPayload.prompt = options.input.prompt;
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
    response = await fetchImpl(`${config.workerUrl}/api/transcribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...signatureHeaders,
      },
      body: bodyBuffer,
      signal: AbortSignal.timeout(AUDIO_WORKER_REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError');
    return {
      ok: false,
      status: isTimeout ? 504 : 502,
      error: isTimeout
        ? 'El motor de audio tardó demasiado en responder.'
        : 'No se pudo conectar con el motor de audio.',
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
        : `Error del motor de audio (HTTP ${response.status}).`;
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

  return {
    ok: true,
    text: typeof parsed.text === 'string' ? parsed.text : '',
    seconds: Math.max(0.5, Number(parsed.seconds) || 1),
    language: typeof parsed.language === 'string' ? parsed.language : null,
    format: typeof parsed.format === 'string' ? parsed.format : 'ogg',
    mimeType: typeof parsed.mimeType === 'string' ? parsed.mimeType : 'audio/ogg',
    bytes: Number(parsed.bytes) || 0,
    provider: typeof parsed.provider === 'string' ? parsed.provider : 'openrouter',
    model: typeof parsed.model === 'string' ? parsed.model : '',
    latencyMs: Number(parsed.latencyMs) || 0,
    attempts: Number(parsed.attempts) || 1,
    tempDeleted: Boolean(parsed.tempDeleted),
  };
}

export async function issueAudioUploadTicket(options: {
  ownerId: string;
  contentType: unknown;
  sizeBytes?: unknown;
}): Promise<AudioTempTicketResult | AudioTranscribeErrorResult> {
  if (!isR2Configured()) {
    return {
      ok: false,
      status: 503,
      error: 'Almacenamiento R2 no configurado en el servidor.',
    };
  }

  const normalizedType = String(options.contentType || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const ext = AUDIO_UPLOAD_MIME_TO_EXTENSION[normalizedType];
  if (!ext) {
    return {
      ok: false,
      status: 415,
      error: 'Tipo de audio no compatible. Usa OGG/Opus, MP3, M4A, WAV, WebM, FLAC, AAC o AMR.',
    };
  }

  if (options.sizeBytes !== undefined && options.sizeBytes !== null && options.sizeBytes !== '') {
    const parsedSize = Number(options.sizeBytes);
    if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
      return { ok: false, status: 400, error: 'sizeBytes inválido.' };
    }
    if (parsedSize > MAX_TEMP_AUDIO_UPLOAD_BYTES) {
      return {
        ok: false,
        status: 413,
        error: 'El audio supera el máximo de 15 MB permitido.',
      };
    }
  }

  const sourceKey = buildTempAudioSourceKey(options.ownerId, ext);
  try {
    const target = await createPresignedAudioPutUrl({
      key: sourceKey,
      contentType: normalizedType,
      expiresInSeconds: 300,
    });
    return {
      ok: true,
      sourceKey: target.key,
      putUrl: target.putUrl,
      contentType: target.contentType,
      expiresAt: target.expiresAt,
      maxBytes: MAX_TEMP_AUDIO_UPLOAD_BYTES,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'No se pudo generar el ticket temporal de audio.',
    };
  }
}

export async function checkAudioWorkerHealth(options?: {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<AudioWorkerStatusResult> {
  const config = readAudioWorkerConfig(options?.env);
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
      signal: AbortSignal.timeout(AUDIO_WORKER_HEALTH_TIMEOUT_MS),
    });
    let service: string | undefined;
    let runtime: string | undefined;
    let configured: AudioWorkerStatusResult['configured'];
    try {
      const data = await response.json();
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        if (typeof data.service === 'string') service = data.service;
        if (typeof data.runtime === 'string') runtime = data.runtime;
        if (data.configured && typeof data.configured === 'object') {
          configured = data.configured as AudioWorkerStatusResult['configured'];
        }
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
      ...(configured ? { configured } : {}),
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
