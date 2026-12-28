import crypto from 'node:crypto';
import {
  createPresignedVisionPutUrl,
  deleteVisionObjectFromR2,
  detectImageMagicFormat,
  isR2Configured,
  isValidTempVisionKey,
  readTempVisionObjectFromR2,
  verifyVisionObjectExistsInR2,
} from './r2Storage.ts';
import { safeFetch } from './urlSafety.ts';
import { estimateTextTokens } from './cloudTextWorker.ts';

export const OPENROUTER_VISION_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const GROQ_VISION_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

export const VISION_MODEL_PRIMARY_OPENROUTER = 'google/gemini-2.5-flash-lite';
export const VISION_MODEL_BACKUP_GROQ = 'meta-llama/llama-4-scout-17b-16e-instruct';
export const VISION_MODEL_BACKUP_OPENROUTER_QWEN = 'qwen/qwen4-35b-a3b';
export const VISION_MODEL_BACKUP_OPENROUTER_GEMMA = 'google/gemma-4-26b-a4b-it';

export const MAX_DIRECT_VISION_BYTES = 4 * 1024 * 1024;
export const MAX_MULTIPART_VISION_REQUEST_BYTES = MAX_DIRECT_VISION_BYTES + 256 * 1024;
export const MAX_VISION_TICKET_BYTES = 10 * 1024 * 1024;
export const MAX_VISION_PROMPT_CHARS = 8_000;
export const MAX_VISION_SYSTEM_PROMPT_CHARS = 4_000;
export const MAX_VISION_INSTRUCTIONS_CHARS = 1_000;
export const DEFAULT_MAX_VISION_OUTPUT_TOKENS = 400;
export const MAX_ALLOWED_VISION_OUTPUT_TOKENS = 1_500;
export const VISION_REQUEST_TIMEOUT_MS = 35_000;
export const VISION_REMOTE_DOWNLOAD_TIMEOUT_MS = 12_000;

export const DEFAULT_VISION_BALANCED_SYSTEM_PROMPT =
  'Analiza imágenes para asistentes de atención y automatización. Responde de forma concisa y directa (máximo ~150 palabras en el idioma de la consulta; español por defecto) dividida exactamente en dos partes equilibradas:\n' +
  '1) Comprensión (50%): qué es la imagen, qué ocurre en conjunto y cuál es el contexto o intención principal.\n' +
  '2) Datos clave (50%): solo textos legibles importantes, precios, cifras, errores, botones principales o rasgos esenciales del producto o sujeto.\n' +
  'Omite describir iconos decorativos del sistema (hora, batería, Wi-Fi, flechas, barras de navegación o relleno) salvo que se pida explícitamente.';

export const DEFAULT_VISION_JSON_SYSTEM_PROMPT =
  'Analiza imágenes de forma concisa (~50% comprensión/intención y ~50% datos clave legibles como textos, precios, errores o atributos esenciales), omitiendo iconos decorativos del sistema (hora, batería, señal, navegación) salvo solicitud expresa. Responde únicamente con JSON válido y breve.';

export const ALLOWED_VISION_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export type VisionProviderName = 'openrouter' | 'groq';

export interface VisionProviderTarget {
  provider: VisionProviderName;
  endpoint: string;
  apiKey: string;
  model: string;
}

export interface CloudVisionStatusResult {
  ok: true;
  configured: {
    openRouter: boolean;
    groq: boolean;
    providersCount: number;
    r2TempConfigured: boolean;
  };
  models: Array<{ provider: VisionProviderName; model: string }>;
}

export interface CloudVisionSuccessResult {
  ok: true;
  text: string;
  provider: VisionProviderName;
  model: string;
  latencyMs: number;
  attempts: number;
  image: {
    mimeType: string;
    bytes: number;
    source: 'binary' | 'multipart' | 'base64' | 'url' | 'r2_temp';
  };
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface CloudVisionErrorResult {
  ok: false;
  status: number;
  code?: string;
  error: string;
}

export type CloudVisionResult = CloudVisionSuccessResult | CloudVisionErrorResult;

function cleanEnvValue(raw: string | undefined): string {
  return String(raw || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

export function buildVisionProviderChain(
  env: Record<string, string | undefined> = process.env,
): VisionProviderTarget[] {
  const openRouterKey = cleanEnvValue(env.OPENROUTER_API_KEY);
  const groqKey = cleanEnvValue(env.GROQ_API_KEY);
  const targets: VisionProviderTarget[] = [];

  if (openRouterKey) {
    targets.push({
      provider: 'openrouter',
      endpoint: OPENROUTER_VISION_ENDPOINT,
      apiKey: openRouterKey,
      model: VISION_MODEL_PRIMARY_OPENROUTER,
    });
  }

  if (groqKey) {
    targets.push({
      provider: 'groq',
      endpoint: GROQ_VISION_ENDPOINT,
      apiKey: groqKey,
      model: VISION_MODEL_BACKUP_GROQ,
    });
  }

  if (openRouterKey) {
    targets.push({
      provider: 'openrouter',
      endpoint: OPENROUTER_VISION_ENDPOINT,
      apiKey: openRouterKey,
      model: VISION_MODEL_BACKUP_OPENROUTER_QWEN,
    });
    targets.push({
      provider: 'openrouter',
      endpoint: OPENROUTER_VISION_ENDPOINT,
      apiKey: openRouterKey,
      model: VISION_MODEL_BACKUP_OPENROUTER_GEMMA,
    });
  }

  return targets;
}

export function getCloudVisionStatus(
  env: Record<string, string | undefined> = process.env,
): CloudVisionStatusResult {
  const targets = buildVisionProviderChain(env);
  return {
    ok: true,
    configured: {
      openRouter: Boolean(cleanEnvValue(env.OPENROUTER_API_KEY)),
      groq: Boolean(cleanEnvValue(env.GROQ_API_KEY)),
      providersCount: targets.length,
      r2TempConfigured: isR2Configured(),
    },
    models: targets.map((t) => ({ provider: t.provider, model: t.model })),
  };
}

export function sanitizeVisionText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim()
    .slice(0, maxLen);
}

export function clampVisionMaxTokens(
  raw: unknown,
  planMaxOutputTokens: number,
): number {
  const ceiling = Math.min(
    MAX_ALLOWED_VISION_OUTPUT_TOKENS,
    Math.max(64, Math.trunc(planMaxOutputTokens || DEFAULT_MAX_VISION_OUTPUT_TOKENS)),
  );
  if (raw === undefined || raw === null || raw === '') {
    return Math.min(ceiling, DEFAULT_MAX_VISION_OUTPUT_TOKENS);
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return Math.min(ceiling, DEFAULT_MAX_VISION_OUTPUT_TOKENS);
  }
  return Math.min(ceiling, Math.max(32, Math.trunc(parsed)));
}

export function clampVisionTemperature(raw: unknown): number {
  if (raw === undefined || raw === null || raw === '') return 0.3;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 0.3;
  return Math.min(1.5, Math.max(0, Number(parsed.toFixed(2))));
}

export function buildOwnerVisionPrefix(ownerId: string): string {
  const hash = crypto
    .createHash('sha256')
    .update(String(ownerId || '').trim())
    .digest('hex')
    .slice(0, 24);
  return `temp-vision/${hash}/`;
}

export function doesTempVisionKeyBelongToOwner(
  key: string,
  ownerId: string,
): boolean {
  if (!isValidTempVisionKey(key) || !ownerId) return false;
  return key.trim().startsWith(buildOwnerVisionPrefix(ownerId));
}

export function normalizeVisionMimeType(raw: unknown): string {
  const lower = String(raw || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (lower === 'image/jpg') return 'image/jpeg';
  return lower;
}

export function extensionForVisionMime(mime: string): string {
  switch (normalizeVisionMimeType(mime)) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    default:
      return 'jpg';
  }
}

export async function issueVisionUploadTicket(input: {
  ownerId: string;
  contentType: unknown;
  sizeBytes: unknown;
  maxAllowedBytes?: number;
}): Promise<
  | {
      ok: true;
      sourceKey: string;
      putUrl: string;
      contentType: string;
      expiresAt: string;
      maxBytes: number;
    }
  | CloudVisionErrorResult
> {
  if (!isR2Configured()) {
    return {
      ok: false,
      status: 503,
      code: 'R2_NOT_CONFIGURED',
      error: 'El almacenamiento temporal no está configurado en el servidor.',
    };
  }

  const normalizedMime = normalizeVisionMimeType(input.contentType);
  if (!ALLOWED_VISION_MIME_TYPES.has(normalizedMime)) {
    return {
      ok: false,
      status: 415,
      code: 'UNSUPPORTED_IMAGE_TYPE',
      error: 'Solo se admiten imágenes JPG, PNG, WebP o GIF.',
    };
  }

  const size = Number(input.sizeBytes);
  const maxBytes = Math.min(
    MAX_VISION_TICKET_BYTES,
    Math.max(1024, Math.trunc(input.maxAllowedBytes || MAX_VISION_TICKET_BYTES)),
  );
  if (!Number.isFinite(size) || size <= 0) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_FILE_SIZE',
      error: 'Indica sizeBytes mayor que cero.',
    };
  }
  if (size > maxBytes) {
    return {
      ok: false,
      status: 413,
      code: 'VISION_FILE_TOO_LARGE',
      error: `La imagen supera el máximo permitido (${Math.round(maxBytes / (1024 * 1024))} MB).`,
    };
  }

  const ext = extensionForVisionMime(normalizedMime);
  const uniqueId = crypto.randomBytes(12).toString('hex');
  const sourceKey = `${buildOwnerVisionPrefix(input.ownerId)}${uniqueId}.${ext}`;

  try {
    const presigned = await createPresignedVisionPutUrl({
      key: sourceKey,
      contentType: normalizedMime,
      expiresInSeconds: 300,
    });
    return {
      ok: true,
      sourceKey: presigned.key,
      putUrl: presigned.putUrl,
      contentType: presigned.contentType,
      expiresAt: presigned.expiresAt,
      maxBytes,
    };
  } catch {
    return {
      ok: false,
      status: 500,
      code: 'UPLOAD_TICKET_ERROR',
      error: 'No se pudo generar el enlace temporal para subir la imagen.',
    };
  }
}

export function decodeBase64VisionImage(rawInput: unknown):
  | { ok: true; buffer: Buffer; mimeType: string }
  | CloudVisionErrorResult {
  if (typeof rawInput !== 'string' || !rawInput.trim()) {
    return {
      ok: false,
      status: 400,
      error: 'Envía una imagen válida en base64.',
    };
  }

  let clean = rawInput.trim();
  const dataUrlMatch = clean.match(/^data:([^;]+);base64,([\s\S]+)$/i);
  if (dataUrlMatch) {
    clean = dataUrlMatch[2].trim();
  }
  const compact = clean.replace(/\s+/g, '');
  if (!compact || !/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BASE64',
      error: 'El campo imageBase64 no tiene formato base64 válido.',
    };
  }
  const maxBase64Chars = Math.ceil((MAX_VISION_TICKET_BYTES * 4) / 3) + 16;
  if (compact.length > maxBase64Chars) {
    return {
      ok: false,
      status: 413,
      code: 'VISION_FILE_TOO_LARGE',
      error: 'La imagen en base64 supera el tamaño máximo permitido.',
    };
  }

  const buffer = Buffer.from(compact, 'base64');
  if (buffer.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_IMAGE',
      error: 'La imagen está vacía.',
    };
  }

  const detected = detectImageMagicFormat(buffer);
  if (!detected || !ALLOWED_VISION_MIME_TYPES.has(detected.contentType)) {
    return {
      ok: false,
      status: 415,
      code: 'UNSUPPORTED_IMAGE_TYPE',
      error: 'El contenido no corresponde a una imagen JPG, PNG, WebP o GIF válida.',
    };
  }

  return { ok: true, buffer, mimeType: detected.contentType };
}

export function parseMultipartVisionFormData(
  body: Buffer,
  contentTypeHeader: string,
): { fileBuffer: Buffer | null; fields: Record<string, string> } {
  const fields: Record<string, string> = {};
  const boundaryMatch = contentTypeHeader.match(
    /boundary=(?:"([^"]+)"|([^;\s]+))/i,
  );
  if (!boundaryMatch) {
    return { fileBuffer: null, fields };
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const boundaryBuf = Buffer.from(`--${boundary}`);
  const headerSep = Buffer.from('\r\n\r\n');

  let fileBuffer: Buffer | null = null;
  let offset = body.indexOf(boundaryBuf);

  while (offset >= 0) {
    const partStart = offset + boundaryBuf.length;
    if (body.subarray(partStart, partStart + 2).toString() === '--') break;
    const nextBoundary = body.indexOf(boundaryBuf, partStart);
    if (nextBoundary < 0) break;

    let part = body.subarray(partStart, nextBoundary);
    if (part.subarray(0, 2).toString() === '\r\n') {
      part = part.subarray(2);
    }
    if (part.subarray(part.length - 2).toString() === '\r\n') {
      part = part.subarray(0, part.length - 2);
    }

    const sepIdx = part.indexOf(headerSep);
    if (sepIdx >= 0) {
      const headerText = part.subarray(0, sepIdx).toString('utf8');
      const payload = part.subarray(sepIdx + 4);
      const nameMatch = headerText.match(/name="([^"]+)"/i);
      const isFilePart =
        /filename=/i.test(headerText) ||
        /content-type:\s*image\//i.test(headerText);
      const fieldName = nameMatch ? nameMatch[1] : '';

      if (isFilePart && !fileBuffer && payload.length > 0) {
        fileBuffer = Buffer.from(payload);
      } else if (fieldName && !isFilePart) {
        fields[fieldName] = payload.toString('utf8').slice(0, MAX_VISION_PROMPT_CHARS);
      }
    }

    offset = nextBoundary;
  }

  return { fileBuffer, fields };
}

export async function downloadSafeRemoteVisionImage(
  rawUrl: string,
  maxBytes: number,
  fetchFn: typeof safeFetch = safeFetch,
): Promise<
  { ok: true; buffer: Buffer; mimeType: string } | CloudVisionErrorResult
> {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_URL',
      error: 'La URL de la imagen debe comenzar con http:// o https://.',
    };
  }

  try {
    const { response } = await fetchFn(trimmed, {
      method: 'GET',
      headers: { Accept: 'image/jpeg,image/png,image/webp,image/gif,*/*;q=0.5' },
      signal: AbortSignal.timeout(VISION_REMOTE_DOWNLOAD_TIMEOUT_MS),
      maxRedirects: 4,
    });
    if (!response.ok) {
      return {
        ok: false,
        status: 400,
        code: 'IMAGE_DOWNLOAD_FAILED',
        error: `No se pudo descargar la imagen desde la URL (HTTP ${response.status}).`,
      };
    }

    const declaredLength = Number(response.headers.get('content-length') || 0);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'VISION_FILE_TOO_LARGE',
        error: 'La imagen remota supera el tamaño máximo permitido para tu plan.',
      };
    }

    const reader = response.body?.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          return {
            ok: false,
            status: 413,
            code: 'VISION_FILE_TOO_LARGE',
            error: 'La imagen remota supera el tamaño máximo permitido para tu plan.',
          };
        }
        chunks.push(value);
      }
    } else {
      const ab = await response.arrayBuffer();
      if (ab.byteLength > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'VISION_FILE_TOO_LARGE',
          error: 'La imagen remota supera el tamaño máximo permitido para tu plan.',
        };
      }
      chunks.push(new Uint8Array(ab));
    }

    const buffer = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    if (buffer.length === 0) {
      return {
        ok: false,
        status: 400,
        code: 'EMPTY_IMAGE',
        error: 'La URL devolvió una imagen vacía.',
      };
    }

    const detected = detectImageMagicFormat(buffer);
    if (!detected || !ALLOWED_VISION_MIME_TYPES.has(detected.contentType)) {
      return {
        ok: false,
        status: 415,
        code: 'UNSUPPORTED_IMAGE_TYPE',
        error: 'La URL no apunta a una imagen JPG, PNG, WebP o GIF válida.',
      };
    }

    return { ok: true, buffer, mimeType: detected.contentType };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'URL de imagen no permitida.';
    return {
      ok: false,
      status: 400,
      code: 'IMAGE_DOWNLOAD_BLOCKED',
      error: msg,
    };
  }
}

export async function loadAndCleanupTempVisionImage(
  sourceKey: string,
  ownerId: string,
  maxBytes: number,
): Promise<
  { ok: true; buffer: Buffer; mimeType: string; cleanup: () => Promise<void> } | CloudVisionErrorResult
> {
  if (!isR2Configured()) {
    return {
      ok: false,
      status: 503,
      code: 'R2_NOT_CONFIGURED',
      error: 'El almacenamiento temporal no está configurado.',
    };
  }
  const cleanKey = String(sourceKey || '').trim();
  if (!doesTempVisionKeyBelongToOwner(cleanKey, ownerId)) {
    return {
      ok: false,
      status: 403,
      code: 'INVALID_SOURCE_KEY',
      error: 'El sourceKey no es válido o no pertenece a tu cuenta.',
    };
  }

  const cleanup = async () => {
    await deleteVisionObjectFromR2(cleanKey).catch(() => undefined);
  };

  const head = await verifyVisionObjectExistsInR2(cleanKey);
  if (!head.exists) {
    return {
      ok: false,
      status: 404,
      code: 'TEMP_IMAGE_NOT_FOUND',
      error: 'La imagen temporal no existe o ya expiró.',
    };
  }
  if (head.sizeBytes > maxBytes) {
    await cleanup();
    return {
      ok: false,
      status: 413,
      code: 'VISION_FILE_TOO_LARGE',
      error: 'La imagen temporal supera el tamaño máximo permitido para tu plan.',
    };
  }

  try {
    const stored = await readTempVisionObjectFromR2(cleanKey);
    if (stored.buffer.length === 0) {
      await cleanup();
      return {
        ok: false,
        status: 400,
        code: 'EMPTY_IMAGE',
        error: 'La imagen temporal está vacía.',
      };
    }
    if (stored.buffer.length > maxBytes) {
      await cleanup();
      return {
        ok: false,
        status: 413,
        code: 'VISION_FILE_TOO_LARGE',
        error: 'La imagen temporal supera el tamaño máximo permitido para tu plan.',
      };
    }
    const detected = detectImageMagicFormat(stored.buffer);
    if (!detected || !ALLOWED_VISION_MIME_TYPES.has(detected.contentType)) {
      await cleanup();
      return {
        ok: false,
        status: 415,
        code: 'UNSUPPORTED_IMAGE_TYPE',
        error: 'El archivo temporal no es una imagen JPG, PNG, WebP o GIF válida.',
      };
    }
    return {
      ok: true,
      buffer: stored.buffer,
      mimeType: detected.contentType,
      cleanup,
    };
  } catch {
    await cleanup();
    return {
      ok: false,
      status: 500,
      code: 'TEMP_IMAGE_READ_ERROR',
      error: 'No se pudo leer la imagen temporal para analizarla.',
    };
  }
}

export function buildMergedVisionSystemPrompt(
  savedVisionInstructions: string,
  requestSystemPrompt?: string,
  options?: { jsonMode?: boolean },
): string {
  const baseDirective = options?.jsonMode
    ? DEFAULT_VISION_JSON_SYSTEM_PROMPT
    : DEFAULT_VISION_BALANCED_SYSTEM_PROMPT;
  const saved = sanitizeVisionText(
    savedVisionInstructions,
    MAX_VISION_INSTRUCTIONS_CHARS,
  );
  const reqSys = sanitizeVisionText(
    requestSystemPrompt,
    MAX_VISION_SYSTEM_PROMPT_CHARS,
  );
  const customParts: string[] = [];
  if (saved && reqSys) {
    customParts.push(reqSys.includes(saved) ? reqSys : `${saved}\n\n${reqSys}`);
  } else if (saved || reqSys) {
    customParts.push(saved || reqSys);
  }
  return [baseDirective, ...customParts].join('\n\n');
}

function extractReplyText(payload: Record<string, unknown>): string {
  const choices = payload.choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';
  const first = choices[0];
  if (!first || typeof first !== 'object') return '';
  const message = (first as Record<string, unknown>).message;
  if (!message || typeof message !== 'object') return '';
  const content = (message as Record<string, unknown>).content;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (
          part &&
          typeof part === 'object' &&
          typeof (part as Record<string, unknown>).text === 'string'
        ) {
          return String((part as Record<string, unknown>).text);
        }
        return '';
      })
      .join('')
      .trim();
  }
  return '';
}

function extractUsageTokens(
  payload: Record<string, unknown>,
  promptText: string,
  replyText: string,
): { promptTokens: number; completionTokens: number; totalTokens: number } {
  const usage =
    payload.usage && typeof payload.usage === 'object'
      ? (payload.usage as Record<string, unknown>)
      : null;

  const rawPrompt = usage ? Number(usage.prompt_tokens) : NaN;
  const rawCompletion = usage ? Number(usage.completion_tokens) : NaN;
  const rawTotal = usage ? Number(usage.total_tokens) : NaN;

  const promptTokens =
    Number.isFinite(rawPrompt) && rawPrompt >= 0
      ? Math.round(rawPrompt)
      : estimateTextTokens(promptText) + 280;
  const completionTokens =
    Number.isFinite(rawCompletion) && rawCompletion >= 0
      ? Math.round(rawCompletion)
      : estimateTextTokens(replyText);
  const totalTokens =
    Number.isFinite(rawTotal) && rawTotal > 0
      ? Math.round(rawTotal)
      : promptTokens + completionTokens;

  return { promptTokens, completionTokens, totalTokens };
}

export async function analyzeCloudVisionWithFailover(options: {
  imageBuffer: Buffer;
  mimeType: string;
  source: 'binary' | 'multipart' | 'base64' | 'url' | 'r2_temp';
  prompt?: string;
  systemPrompt?: string;
  savedVisionInstructions?: string;
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
  planMaxOutputTokens?: number;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<CloudVisionResult> {
  const detected = detectImageMagicFormat(options.imageBuffer);
  if (!detected || !ALLOWED_VISION_MIME_TYPES.has(detected.contentType)) {
    return {
      ok: false,
      status: 415,
      code: 'UNSUPPORTED_IMAGE_TYPE',
      error: 'Solo se admiten imágenes JPG, PNG, WebP o GIF válidas.',
    };
  }

  const targets = buildVisionProviderChain(options.env);
  if (targets.length === 0) {
    return {
      ok: false,
      status: 503,
      code: 'VISION_PROVIDERS_NOT_CONFIGURED',
      error: 'Ningún proveedor de visión configurado (OPENROUTER_API_KEY / GROQ_API_KEY).',
    };
  }

  const finalSystemPrompt = buildMergedVisionSystemPrompt(
    options.savedVisionInstructions || '',
    options.systemPrompt,
    { jsonMode: Boolean(options.jsonMode) },
  );
  const userPrompt =
    sanitizeVisionText(options.prompt, MAX_VISION_PROMPT_CHARS) ||
    'Resume qué es y qué ocurre en esta imagen (~50%) y extrae solo los textos, precios, cifras o detalles clave relevantes (~50%), omitiendo iconos o relleno irrelevante.';
  const maxTokens = clampVisionMaxTokens(
    options.maxTokens,
    options.planMaxOutputTokens ?? DEFAULT_MAX_VISION_OUTPUT_TOKENS,
  );
  const temperature = clampVisionTemperature(options.temperature);
  const dataUri = `data:${detected.contentType};base64,${options.imageBuffer.toString('base64')}`;

  const messages: Array<Record<string, unknown>> = [];
  if (finalSystemPrompt) {
    messages.push({ role: 'system', content: finalSystemPrompt });
  }
  messages.push({
    role: 'user',
    content: [
      { type: 'text', text: userPrompt },
      { type: 'image_url', image_url: { url: dataUri } },
    ],
  });

  const fetchImpl = options.fetchImpl || fetch;
  const startedAt = Date.now();
  let lastStatus = 502;
  let lastError = 'No se pudo analizar la imagen con ningún modelo disponible.';

  for (let i = 0; i < targets.length; i += 1) {
    const target = targets[i];
    const requestPayload: Record<string, unknown> = {
      model: target.model,
      messages,
      max_tokens: maxTokens,
      temperature,
      stream: false,
    };
    if (options.jsonMode) {
      requestPayload.response_format = { type: 'json_object' };
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${target.apiKey}`,
    };
    if (target.provider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://www.botvexapi.com';
      headers['X-Title'] = 'BotVex Cloud API Vision';
    }

    try {
      const response = await fetchImpl(target.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestPayload),
        signal: AbortSignal.timeout(VISION_REQUEST_TIMEOUT_MS),
      });

      let parsed: Record<string, unknown> | null = null;
      try {
        const data = await response.json();
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          parsed = data as Record<string, unknown>;
        }
      } catch {
        parsed = null;
      }

      if (!response.ok || !parsed) {
        lastStatus =
          response.status >= 400 && response.status < 600 ? response.status : 502;
        const rawUpstreamErr =
          parsed && parsed.error && typeof parsed.error === 'object'
            ? String((parsed.error as Record<string, unknown>).message || '')
            : '';
        const sanitizedErr = rawUpstreamErr
          .replace(/(?:sk-or-v1-|sk-|gsk_|sl_cloud_)[A-Za-z0-9_-]+/g, '[redacted]')
          .trim()
          .slice(0, 240);
        lastError =
          sanitizedErr ||
          `Proveedor ${target.provider}/${target.model} respondió HTTP ${response.status}.`;
        continue;
      }

      const replyText = extractReplyText(parsed);
      if (!replyText) {
        lastStatus = 502;
        lastError = `Respuesta vacía desde ${target.provider}/${target.model}.`;
        continue;
      }

      const usage = extractUsageTokens(
        parsed,
        `${finalSystemPrompt}\n${userPrompt}`,
        replyText,
      );
      return {
        ok: true,
        text: replyText,
        provider: target.provider,
        model: target.model,
        latencyMs: Math.max(1, Date.now() - startedAt),
        attempts: i + 1,
        image: {
          mimeType: detected.contentType,
          bytes: options.imageBuffer.length,
          source: options.source,
        },
        usage,
      };
    } catch (err) {
      const isTimeout =
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError');
      lastStatus = isTimeout ? 504 : 502;
      lastError = isTimeout
        ? `Tiempo de espera agotado en ${target.provider}/${target.model}.`
        : `Error de conexión con ${target.provider}/${target.model}.`;
    }
  }

  return {
    ok: false,
    status: lastStatus,
    code: 'VISION_FLEET_UNAVAILABLE',
    error: lastError,
  };
}
