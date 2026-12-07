import { runWithImageProxySlot } from './resourceLimiter.ts';
import { detectImageFormat } from './uploadHandler.ts';
import { safeFetch } from './urlSafety.ts';

const MAX_PROXY_BYTES = 8 * 1024 * 1024;
const MAX_PROXY_URL_LENGTH = 2048;
const MAX_PROXY_REFERER_LENGTH = 1024;

export interface ProxiedImagePayload {
  contentType: string;
  buffer: Buffer;
}

const inFlightProxyFetches = new Map<string, Promise<ProxiedImagePayload>>();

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

async function executeProxyFetch(
  rawImageUrl: string,
  safeReferer?: string,
): Promise<ProxiedImagePayload> {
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
    throw new Error(`No se pudo cargar la imagen (${response.status}).`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (!contentType.startsWith('image/') || contentType.includes('svg')) {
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
    contentType: verifiedContentType,
    buffer,
  };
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
  const existingFlight = inFlightProxyFetches.get(flightKey);
  if (existingFlight) {
    return existingFlight;
  }

  const fetchPromise = runWithImageProxySlot(
    () => executeProxyFetch(parsedImageUrl.href, safeReferer),
    ownerKey,
  ).finally(() => {
    inFlightProxyFetches.delete(flightKey);
  });

  inFlightProxyFetches.set(flightKey, fetchPromise);
  return fetchPromise;
}
