import crypto from 'node:crypto';
import sharp from 'sharp';

export const MAX_SOURCE_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB max when pulled from R2
export const MAX_DIRECT_IMAGE_BYTES = 4 * 1024 * 1024; // Safe ceiling under Vercel 4.5 MB limit
export const MAX_JSON_BODY_BYTES = 4.4 * 1024 * 1024;
export const SIGNATURE_MAX_SKEW_SECONDS = 300; // 5 minutes
export const DEFAULT_MAX_WIDTH = 1024;
export const DEFAULT_QUALITY = 82;

const TARGET_R2_KEY_PATTERN = /^[a-z0-9][a-z0-9/_-]{2,180}\.webp$/;
const TEMP_SOURCE_KEY_PATTERN = /^temp\/[a-z0-9][a-z0-9/_-]{2,180}\.(webp|jpe?g|png|gif|avif)$/;

export function detectImageMagicFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength < 12) return null;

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

  // GIF: GIF87a / GIF89a
  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return { extension: 'gif', contentType: 'image/gif' };
  }

  // AVIF
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'avif' || brand === 'avis') {
      return { extension: 'avif', contentType: 'image/avif' };
    }
  }

  return null;
}

export function isValidTargetR2Key(key) {
  if (typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\0')) {
    return false;
  }
  return TARGET_R2_KEY_PATTERN.test(clean);
}

export function isValidTempSourceR2Key(key) {
  if (typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\0')) {
    return false;
  }
  return TEMP_SOURCE_KEY_PATTERN.test(clean);
}

export function clampCompressOptions(raw = {}) {
  const rawWidth = Number(raw.maxWidth);
  const rawQuality = Number(raw.quality);
  const maxWidth = Number.isFinite(rawWidth)
    ? Math.max(64, Math.min(2048, Math.round(rawWidth)))
    : DEFAULT_MAX_WIDTH;
  const quality = Number.isFinite(rawQuality)
    ? Math.max(40, Math.min(95, Math.round(rawQuality)))
    : DEFAULT_QUALITY;
  const mode = raw.mode === 'r2' ? 'r2' : 'binary';
  return { maxWidth, quality, mode };
}

export function computeHmacSignature(secret, timestamp, bodyBuffer) {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(`${timestamp}.`);
  hmac.update(bodyBuffer);
  return hmac.digest('hex');
}

export function verifyHmacSignature({
  secret,
  timestampHeader,
  signatureHeader,
  bodyBuffer,
  nowSeconds = Math.floor(Date.now() / 1000),
}) {
  const cleanSecret = typeof secret === 'string' ? secret.trim() : '';
  if (!cleanSecret) {
    return { ok: false, status: 503, error: 'Servicio no configurado.' };
  }

  const tsStr = String(timestampHeader || '').trim();
  const sigRaw = String(signatureHeader || '')
    .trim()
    .toLowerCase()
    .replace(/^sha256=/, '');
  if (!/^\d{10,13}$/.test(tsStr) || !/^[a-f0-9]{64}$/.test(sigRaw)) {
    return { ok: false, status: 401, error: 'Firma de autorización inválida.' };
  }

  const tsNum = tsStr.length > 10 ? Math.floor(Number(tsStr) / 1000) : Number(tsStr);
  if (!Number.isFinite(tsNum) || Math.abs(nowSeconds - tsNum) > SIGNATURE_MAX_SKEW_SECONDS) {
    return { ok: false, status: 401, error: 'Firma expirada.' };
  }

  const expectedHex = computeHmacSignature(cleanSecret, tsStr, bodyBuffer);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(sigRaw, 'hex');
  if (
    expectedBuf.byteLength !== providedBuf.byteLength ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return { ok: false, status: 401, error: 'Firma de autorización no válida.' };
  }

  return { ok: true };
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function encodeRfc3986(segment) {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export function readR2Config(env = process.env) {
  const accountId = (env.R2_ACCOUNT_ID || '').trim();
  const rawEndpoint = (env.R2_ENDPOINT || '').trim();
  const endpoint =
    rawEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
  const bucket = (env.R2_BUCKET || '').trim();
  const accessKeyId = (env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (env.R2_SECRET_ACCESS_KEY || '').trim();
  const publicBaseUrl = (env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return { endpoint, bucket, accessKeyId, secretAccessKey, publicBaseUrl };
}

export function buildR2SigV4Request({
  method,
  endpoint,
  bucket,
  key,
  accessKeyId,
  secretAccessKey,
  bodyBuffer = Buffer.alloc(0),
  contentType = '',
  cacheControl = '',
  region = 'auto',
  now = new Date(),
}) {
  const upperMethod = String(method || 'GET').toUpperCase();
  const parsed = new URL(endpoint);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Endpoint R2 inválido.');
  }

  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(bodyBuffer);
  const encodedKey = key.split('/').map(encodeRfc3986).join('/');
  const canonicalUri = `/${encodeRfc3986(bucket)}/${encodedKey}`;
  const host = parsed.host;

  const headerPairs = [['host', host]];
  if (contentType) {
    headerPairs.push(['content-type', contentType]);
  }
  headerPairs.push(['x-amz-content-sha256', payloadHash]);
  headerPairs.push(['x-amz-date', amzDate]);
  headerPairs.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalHeaders = headerPairs.map(([k, v]) => `${k}:${v}\n`).join('');
  const signedHeaders = headerPairs.map(([k]) => k).join(';');

  const canonicalRequest = [
    upperMethod,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto
    .createHmac('sha256', kSigning)
    .update(stringToSign)
    .digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: authorization,
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  if (cacheControl) {
    headers['Cache-Control'] = cacheControl;
  }

  return {
    url: `${parsed.origin}${canonicalUri}`,
    headers,
  };
}

export async function compressToWebp(inputBuffer, options = {}) {
  const { maxWidth, quality } = clampCompressOptions(options);
  const { data, info } = await sharp(inputBuffer, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({
      width: maxWidth,
      height: maxWidth,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  const bytesBefore = inputBuffer.byteLength;
  const bytesAfter = data.byteLength;
  const savingsPercent =
    bytesBefore > 0
      ? Math.max(0, Math.round(((bytesBefore - bytesAfter) / bytesBefore) * 1000) / 10)
      : 0;

  return {
    buffer: data,
    width: info.width,
    height: info.height,
    bytesBefore,
    bytesAfter,
    savingsPercent,
  };
}

export async function deleteR2Object({ r2Config, key, fetchImpl = fetch }) {
  const signed = buildR2SigV4Request({
    method: 'DELETE',
    endpoint: r2Config.endpoint,
    bucket: r2Config.bucket,
    key,
    accessKeyId: r2Config.accessKeyId,
    secretAccessKey: r2Config.secretAccessKey,
  });
  const res = await fetchImpl(signed.url, {
    method: 'DELETE',
    headers: signed.headers,
  });
  return res.ok || res.status === 204 || res.status === 404;
}

export async function downloadR2Object({ r2Config, key, fetchImpl = fetch, maxBytes = MAX_SOURCE_IMAGE_BYTES }) {
  const signed = buildR2SigV4Request({
    method: 'GET',
    endpoint: r2Config.endpoint,
    bucket: r2Config.bucket,
    key,
    accessKeyId: r2Config.accessKeyId,
    secretAccessKey: r2Config.secretAccessKey,
  });
  const res = await fetchImpl(signed.url, {
    method: 'GET',
    headers: signed.headers,
  });
  if (!res.ok) {
    const err = new Error(`No se pudo leer la imagen temporal desde R2 (HTTP ${res.status}).`);
    err.status = res.status === 404 ? 404 : 502;
    throw err;
  }

  const contentLength = Number(res.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    const err = new Error('La imagen supera el máximo de 20 MB permitido.');
    err.status = 413;
    throw err;
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.byteLength > maxBytes) {
    const err = new Error('La imagen supera el máximo de 20 MB permitido.');
    err.status = 413;
    throw err;
  }
  return buffer;
}

export async function uploadWebpToR2({ r2Config, key, buffer, fetchImpl = fetch }) {
  const signed = buildR2SigV4Request({
    method: 'PUT',
    endpoint: r2Config.endpoint,
    bucket: r2Config.bucket,
    key,
    accessKeyId: r2Config.accessKeyId,
    secretAccessKey: r2Config.secretAccessKey,
    bodyBuffer: buffer,
    contentType: 'image/webp',
    cacheControl: 'public, max-age=31536000, immutable',
  });
  const res = await fetchImpl(signed.url, {
    method: 'PUT',
    headers: signed.headers,
    body: buffer,
  });
  if (!res.ok) {
    const err = new Error(`No se pudo guardar en R2 (HTTP ${res.status}).`);
    err.status = 502;
    throw err;
  }
  return {
    key,
    url: r2Config.publicBaseUrl ? `${r2Config.publicBaseUrl}/${key}` : '',
  };
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function readRawBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let aborted = false;

    req.on('data', (chunk) => {
      if (aborted) return;
      total += chunk.byteLength;
      if (total > limitBytes) {
        aborted = true;
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!aborted) resolve(Buffer.concat(chunks));
    });
    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

export function createVercelCompressHandler(options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || fetch;

  return async (req, res) => {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return sendJson(res, 405, { ok: false, error: 'Método no permitido. Usa POST.' });
    }

    const reqUrl = new URL(req.url || '/', 'http://localhost');
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    const isJson = contentType.includes('application/json');

    let rawBody;
    try {
      rawBody = await readRawBody(req, isJson ? MAX_JSON_BODY_BYTES : MAX_DIRECT_IMAGE_BYTES);
    } catch (err) {
      if (err && err.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(res, 413, {
          ok: false,
          code: 'USE_R2_TEMP_UPLOAD',
          error: 'La imagen supera el envío directo. Súbela primero a R2 en temp/.',
        });
      }
      return sendJson(res, 400, { ok: false, error: 'No se pudo leer la solicitud.' });
    }

    const authCheck = verifyHmacSignature({
      secret: env.BOTVEX_WORKER_SECRET,
      timestampHeader: req.headers['x-botvex-timestamp'],
      signatureHeader: req.headers['x-botvex-signature'],
      bodyBuffer: rawBody,
    });
    if (!authCheck.ok) {
      return sendJson(res, authCheck.status, { ok: false, error: authCheck.error });
    }

    let sourceKey = '';
    let targetKey = '';
    let imageBuffer = null;
    let maxWidth = DEFAULT_MAX_WIDTH;
    let quality = DEFAULT_QUALITY;
    let mode = 'binary';

    if (isJson) {
      let parsed;
      try {
        parsed = JSON.parse(rawBody.toString('utf8'));
      } catch {
        return sendJson(res, 400, { ok: false, error: 'JSON inválido.' });
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return sendJson(res, 400, { ok: false, error: 'Cuerpo JSON inválido.' });
      }

      const clamped = clampCompressOptions(parsed);
      maxWidth = clamped.maxWidth;
      quality = clamped.quality;
      mode = clamped.mode;
      sourceKey = typeof parsed.sourceKey === 'string' ? parsed.sourceKey.trim() : '';
      targetKey = typeof parsed.targetKey === 'string'
        ? parsed.targetKey.trim()
        : typeof parsed.r2Key === 'string'
          ? parsed.r2Key.trim()
          : '';

      if (!sourceKey) {
        const rawBase64 = typeof parsed.imageBase64 === 'string' ? parsed.imageBase64.trim() : '';
        if (!rawBase64) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Envía sourceKey (en temp/) o imageBase64.',
          });
        }
        const commaIdx = rawBase64.startsWith('data:') ? rawBase64.indexOf(',') : -1;
        const compact = (commaIdx >= 0 ? rawBase64.slice(commaIdx + 1) : rawBase64).replace(/\s+/g, '');
        if (!compact || !/^[A-Za-z0-9+/=]+$/.test(compact)) {
          return sendJson(res, 400, { ok: false, error: 'imageBase64 contiene caracteres inválidos.' });
        }
        imageBuffer = Buffer.from(compact, 'base64');
      }
    } else {
      imageBuffer = rawBody;
      const clamped = clampCompressOptions({
        maxWidth: reqUrl.searchParams.get('maxWidth') ?? req.headers['x-botvex-max-width'],
        quality: reqUrl.searchParams.get('quality') ?? req.headers['x-botvex-quality'],
        mode: reqUrl.searchParams.get('mode') ?? req.headers['x-botvex-mode'],
      });
      maxWidth = clamped.maxWidth;
      quality = clamped.quality;
      mode = clamped.mode;
      targetKey = String(
        reqUrl.searchParams.get('targetKey') ??
          reqUrl.searchParams.get('r2Key') ??
          req.headers['x-botvex-r2-key'] ??
          '',
      ).trim();
    }

    if (sourceKey && !isValidTempSourceR2Key(sourceKey)) {
      return sendJson(res, 400, {
        ok: false,
        error: 'sourceKey inválido. Debe iniciar con temp/ y ser una imagen válida.',
      });
    }
    if (mode === 'r2' && !isValidTargetR2Key(targetKey)) {
      return sendJson(res, 400, {
        ok: false,
        error: 'targetKey inválido. Usa ruta en minúsculas terminada en .webp.',
      });
    }

    const needsR2 = Boolean(sourceKey) || mode === 'r2';
    const r2Config = needsR2 ? readR2Config(env) : null;
    if (needsR2 && !r2Config) {
      return sendJson(res, 503, {
        ok: false,
        error: 'Variables de entorno de Cloudflare R2 no configuradas.',
      });
    }
    if (mode === 'r2' && !r2Config.publicBaseUrl) {
      return sendJson(res, 503, {
        ok: false,
        error: 'Falta R2_PUBLIC_BASE_URL para devolver la URL pública.',
      });
    }

    let tempDeleted = false;
    try {
      if (sourceKey) {
        imageBuffer = await downloadR2Object({
          r2Config,
          key: sourceKey,
          fetchImpl,
        });
      }

      if (!imageBuffer || imageBuffer.byteLength === 0) {
        return sendJson(res, 400, { ok: false, error: 'La imagen está vacía.' });
      }
      if (!sourceKey && imageBuffer.byteLength > MAX_DIRECT_IMAGE_BYTES) {
        return sendJson(res, 413, {
          ok: false,
          code: 'USE_R2_TEMP_UPLOAD',
          error: 'La imagen supera el envío directo. Súbela primero a R2 en temp/.',
        });
      }

      const detected = detectImageMagicFormat(imageBuffer);
      if (!detected) {
        return sendJson(res, 415, {
          ok: false,
          error: 'Formato no compatible. Envía JPEG, PNG, WebP, GIF o AVIF válido.',
        });
      }

      // ALWAYS compress to optimized WebP regardless of whether caller requested binary or R2 URL.
      let compressed;
      try {
        compressed = await compressToWebp(imageBuffer, { maxWidth, quality });
      } catch {
        return sendJson(res, 422, { ok: false, error: 'No se pudo comprimir la imagen.' });
      }

      if (mode === 'r2') {
        const uploaded = await uploadWebpToR2({
          r2Config,
          key: targetKey,
          buffer: compressed.buffer,
          fetchImpl,
        });
        let actualTempDeleted = false;
        if (sourceKey && r2Config) {
          tempDeleted = true;
          try {
            actualTempDeleted = await deleteR2Object({ r2Config, key: sourceKey, fetchImpl });
          } catch {
            actualTempDeleted = false;
          }
        }
        return sendJson(res, 200, {
          ok: true,
          mode: 'r2',
          key: uploaded.key,
          url: uploaded.url,
          mimeType: 'image/webp',
          width: compressed.width,
          height: compressed.height,
          bytesBefore: compressed.bytesBefore,
          bytesAfter: compressed.bytesAfter,
          savingsPercent: compressed.savingsPercent,
          tempDeleted: actualTempDeleted,
        });
      }

      let actualTempDeleted = false;
      if (sourceKey && r2Config) {
        tempDeleted = true;
        try {
          actualTempDeleted = await deleteR2Object({ r2Config, key: sourceKey, fetchImpl });
        } catch {
          actualTempDeleted = false;
        }
      }

      const accept = String(req.headers.accept || '').toLowerCase();
      if (accept.includes('image/webp') && !accept.includes('application/json')) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-BotVex-Width', String(compressed.width));
        res.setHeader('X-BotVex-Height', String(compressed.height));
        res.setHeader('X-BotVex-Bytes-Before', String(compressed.bytesBefore));
        res.setHeader('X-BotVex-Bytes-After', String(compressed.bytesAfter));
        res.setHeader('X-BotVex-Savings-Percent', String(compressed.savingsPercent));
        res.end(compressed.buffer);
        return;
      }

      return sendJson(res, 200, {
        ok: true,
        mode: 'binary',
        mimeType: 'image/webp',
        width: compressed.width,
        height: compressed.height,
        bytesBefore: compressed.bytesBefore,
        bytesAfter: compressed.bytesAfter,
        savingsPercent: compressed.savingsPercent,
        tempDeleted: actualTempDeleted,
        dataBase64: compressed.buffer.toString('base64'),
      });
    } catch (err) {
      const status = Number.isFinite(err?.status) ? err.status : 502;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Error al procesar la imagen.';
      return sendJson(res, status, { ok: false, error: message });
    } finally {
      // Free R2 storage immediately whenever the input arrived via temp/.
      if (sourceKey && r2Config && !tempDeleted) {
        tempDeleted = true;
        try {
          await deleteR2Object({ r2Config, key: sourceKey, fetchImpl });
        } catch {
          // Best-effort cleanup; R2 temp/ lifecycle rule handles leftovers.
        }
      }
    }
  };
}
