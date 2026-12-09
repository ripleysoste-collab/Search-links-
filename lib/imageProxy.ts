import { runWithImageProxySlot } from './resourceLimiter.ts';
import { detectImageFormat } from './uploadHandler.ts';
import { safeFetch } from './urlSafety.ts';

const MAX_PROXY_BYTES = 8 * 1024 * 1024;
const MAX_PROXY_URL_LENGTH = 2048;
const MAX_PROXY_REFERER_LENGTH = 1024;
const CACHE_TTL_MS = 180_000;
const MAX_CACHE_ENTRIES = 150;
const MAX_CACHED_IMAGE_BYTES = 2 * 1024 * 1024;

export interface ProxiedImagePayload {
  contentType: string;
  buffer: Buffer;
}

interface CachedProxyEntry {
  payload: ProxiedImagePayload;
  expiresAt: number;
}

const inFlightProxyFetches = new Map<string, Promise<ProxiedImagePayload>>();
const cachedProxyImages = new Map<string, CachedProxyEntry>();

function getCachedProxyImage(cacheKey: string): ProxiedImagePayload | null {
  const entry = cachedProxyImages.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cachedProxyImages.delete(cacheKey);
    return null;
  }
  // Refresh LRU order
  cachedProxyImages.delete(cacheKey);
  cachedProxyImages.set(cacheKey, entry);
  return entry.payload;
}

function setCachedProxyImage(
  cacheKey: string,
  payload: ProxiedImagePayload,
): void {
  if (payload.buffer.byteLength > MAX_CACHED_IMAGE_BYTES) return;
  const now = Date.now();
  if (cachedProxyImages.size >= MAX_CACHE_ENTRIES) {
    for (const [key, entry] of cachedProxyImages.entries()) {
      if (entry.expiresAt <= now) {
        cachedProxyImages.delete(key);
      }
    }
    while (cachedProxyImages.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cachedProxyImages.keys().next().value;
      if (!oldestKey) break;
      cachedProxyImages.delete(oldestKey);
    }
  }
  cachedProxyImages.set(cacheKey, {
    payload,
    expiresAt: now + CACHE_TTL_MS,
  });
}

function isDisallowedProxyContentType(contentType: string): boolean {
  if (!contentType) return false;
  return (
    contentType.includes('svg') ||
    contentType.startsWith('text/') ||
    contentType.includes('html') ||
    contentType.includes('xml') ||
    contentType.includes('json') ||
    contentType.includes('javascript')
  );
}

function detectSupportedProxiedImageContentType(buffer: Buffer): string | null {
  const standard = detectImageFormat(buffer);
  if (standard) {
    return standard.contentType;
  }

  // BMP: "BM"
  if (buffer.byteLength >= 18 && buffer[0] === 0x42 && buffer[1] === 0x4d) {
    return 'image/bmp';
  }

  // ICO: 00 00 01 00
  if (
    buffer.byteLength >= 22 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    buffer[2] === 0x01 &&
    buffer[3] === 0x00
  ) {
    return 'image/x-icon';
  }

  return null;
}

async function executeSingleProxyFetchAttempt(
  rawImageUrl: string,
  safeReferer?: string,
): Promise<{ payload?: ProxiedImagePayload; retryableStatus?: number }> {
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  };
  if (safeReferer) {
    headers.Referer = safeReferer;
  }

  let { response } = await safeFetch(rawImageUrl, {
    headers,
    timeoutMs: 9000,
  });

  if ((response.status === 403 || response.status === 401) && headers.Referer) {
    await response.body?.cancel().catch(() => {});
    const retryHeaders = { ...headers };
    delete retryHeaders.Referer;
    ({ response } = await safeFetch(rawImageUrl, {
      headers: retryHeaders,
      timeoutMs: 9000,
    }));
  }

  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    if (response.status === 429 || response.status >= 500) {
      return { retryableStatus: response.status };
    }
    throw new Error(`No se pudo cargar la imagen (${response.status}).`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (isDisallowedProxyContentType(contentType)) {
    await response.body?.cancel().catch(() => {});
    throw new Error('El recurso no es una imagen válida.');
  }

  const declaredLength = Number(response.headers.get('content-length') || '');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_PROXY_BYTES) {
    await response.body?.cancel().catch(() => {});
    throw new Error('La imagen supera el tamaño máximo permitido.');
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Respuesta de imagen vacía.');
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    total += value.byteLength;
    if (total > MAX_PROXY_BYTES) {
      await reader.cancel().catch(() => {});
      throw new Error('La imagen supera el tamaño máximo permitido.');
    }
    chunks.push(value);
  }

  const buffer = Buffer.concat(chunks);
  const verifiedContentType = detectSupportedProxiedImageContentType(buffer);
  if (!verifiedContentType) {
    throw new Error('El archivo recibido no corresponde a una imagen válida.');
  }

  return {
    payload: {
      contentType: verifiedContentType,
      buffer,
    },
  };
}

async function executeProxyFetch(
  rawImageUrl: string,
  safeReferer?: string,
): Promise<ProxiedImagePayload> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await executeSingleProxyFetchAttempt(rawImageUrl, safeReferer);
      if (result.payload) {
        return result.payload;
      }
      lastError = new Error(
        `No se pudo cargar la imagen (${result.retryableStatus ?? 503}).`,
      );
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      // Do not retry deterministic validation/size errors
      if (
        msg.includes('El recurso no es una imagen') ||
        msg.includes('supera el tamaño máximo') ||
        msg.includes('no corresponde a una imagen válida') ||
        /\((400|401|403|404|410|415|422)\)/.test(msg)
      ) {
        throw err;
      }
    }

    if (attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('No se pudo cargar la imagen.');
}

export async function fetchProxiedImage(
  rawImageUrl: string,
  rawReferer?: string,
  ownerKey?: string,
): Promise<ProxiedImagePayload> {
  const trimmedUrl = (rawImageUrl || '').trim();
  if (!trimmedUrl || trimmedUrl.length > MAX_PROXY_URL_LENGTH) {
    throw new Error('URL de imagen no válida.');
  }

  let parsedImageUrl: URL;
  try {
    parsedImageUrl = new URL(trimmedUrl);
  } catch {
    throw new Error('URL de imagen no válida.');
  }
  if (parsedImageUrl.protocol !== 'http:' && parsedImageUrl.protocol !== 'https:') {
    throw new Error('Protocolo de imagen no admitido.');
  }

  let safeReferer: string | undefined;
  const trimmedReferer = (rawReferer || '').trim();
  if (trimmedReferer && trimmedReferer.length <= MAX_PROXY_REFERER_LENGTH) {
    try {
      const refParsed = new URL(trimmedReferer);
      if (refParsed.protocol === 'http:' || refParsed.protocol === 'https:') {
        safeReferer = refParsed.href;
      }
    } catch {
      safeReferer = undefined;
    }
  }

  const flightKey = `${parsedImageUrl.href}|${safeReferer || ''}`;
  const cached = getCachedProxyImage(flightKey);
  if (cached) {
    return cached;
  }

  const existingFlight = inFlightProxyFetches.get(flightKey);
  if (existingFlight) {
    return existingFlight;
  }

  const fetchPromise = runWithImageProxySlot(
    () => executeProxyFetch(parsedImageUrl.href, safeReferer),
    ownerKey,
  )
    .then((payload) => {
      setCachedProxyImage(flightKey, payload);
      return payload;
    })
    .finally(() => {
      inFlightProxyFetches.delete(flightKey);
    });

  inFlightProxyFetches.set(flightKey, fetchPromise);
  return fetchPromise;
}
