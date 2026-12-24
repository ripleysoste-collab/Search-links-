import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB hard cap
const MAX_JSON_BODY_BYTES = 15 * 1024 * 1024; // base64 overhead margin
const SIGNATURE_MAX_SKEW_SECONDS = 300; // 5 minutes
const DEFAULT_MAX_WIDTH = 1024;
const DEFAULT_QUALITY = 82;
const R2_KEY_PATTERN = /^[a-z0-9][a-z0-9/_-]{2,180}\.webp$/;

export function detectImageMagicFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength < 12) return null;

  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { extension: 'webp', contentType: 'image/webp' };
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: 'jpg', contentType: 'image/jpeg' };
  }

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

  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return { extension: 'gif', contentType: 'image/gif' };
  }

  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'avif' || brand === 'avis') {
      return { extension: 'avif', contentType: 'image/avif' };
    }
  }

  return null;
}

export function isValidR2Key(key) {
  if (typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//')) return false;
  return R2_KEY_PATTERN.test(clean);
}

export function clampOptions(raw = {}) {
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
  const sigRaw = String(signatureHeader || '').trim().toLowerCase().replace(/^sha256=/, '');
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

export function buildR2SigV4Request({
  endpoint,
  bucket,
  key,
  accessKeyId,
  secretAccessKey,
  bodyBuffer,
  contentType = 'image/webp',
  region = 'auto',
  now = new Date(),
}) {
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

  const canonicalHeaders =
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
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

  return {
    url: `${parsed.origin}${canonicalUri}`,
    headers: {
      'Content-Type': contentType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  };
}

function readR2Config(env = process.env) {
  const accountId = (env.R2_ACCOUNT_ID || '').trim();
  const rawEndpoint = (env.R2_ENDPOINT || '').trim();
  const endpoint = rawEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
  const bucket = (env.R2_BUCKET || '').trim();
  const accessKeyId = (env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (env.R2_SECRET_ACCESS_KEY || '').trim();
  const publicBaseUrl = (env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicBaseUrl) {
    return null;
  }

  return { endpoint, bucket, accessKeyId, secretAccessKey, publicBaseUrl };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readRequestBody(req, limitBytes) {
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

export async function compressToWebp(inputBuffer, options = {}) {
  const { maxWidth, quality } = clampOptions(options);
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

export function createCompressHandler(options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || fetch;

  return async (req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    const pathname = reqUrl.pathname;

    if (req.method === 'GET' && (pathname === '/' || pathname === '/health')) {
      return sendJson(res, 200, {
        ok: true,
        service: 'botvex-compress',
        runtime: process.version,
      });
    }

    if (req.method !== 'POST' || pathname !== '/compress') {
      return sendJson(res, 404, { ok: false, error: 'Ruta no encontrada.' });
    }

    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    const isJson = contentType.includes('application/json');
    const limitBytes = isJson ? MAX_JSON_BODY_BYTES : MAX_INPUT_BYTES;

    let rawBody;
    try {
      rawBody = await readRequestBody(req, limitBytes);
    } catch (err) {
      if (err && err.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(res, 413, { ok: false, error: 'La imagen supera el máximo de 10 MB.' });
      }
      return sendJson(res, 400, { ok: false, error: 'No se pudo leer el contenido enviado.' });
    }

    const authCheck = verifyHmacSignature({
      secret: env.BOTVEX_LAMBDA_SECRET,
      timestampHeader: req.headers['x-botvex-timestamp'],
      signatureHeader: req.headers['x-botvex-signature'],
      bodyBuffer: rawBody,
    });
    if (!authCheck.ok) {
      return sendJson(res, authCheck.status, { ok: false, error: authCheck.error });
    }

    let imageBuffer;
    let maxWidth = DEFAULT_MAX_WIDTH;
    let quality = DEFAULT_QUALITY;
    let mode = 'binary';
    let r2Key = '';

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

      const rawBase64 = typeof parsed.imageBase64 === 'string' ? parsed.imageBase64.trim() : '';
      if (!rawBase64) {
        return sendJson(res, 400, { ok: false, error: 'Falta imageBase64.' });
      }

      const commaIdx = rawBase64.startsWith('data:') ? rawBase64.indexOf(',') : -1;
      const compact = (commaIdx >= 0 ? rawBase64.slice(commaIdx + 1) : rawBase64).replace(/\s+/g, '');
      if (!compact || !/^[A-Za-z0-9+/=]+$/.test(compact)) {
        return sendJson(res, 400, { ok: false, error: 'imageBase64 contiene caracteres inválidos.' });
      }

      imageBuffer = Buffer.from(compact, 'base64');
      const clamped = clampOptions(parsed);
      maxWidth = clamped.maxWidth;
      quality = clamped.quality;
      mode = clamped.mode;
      r2Key = typeof parsed.r2Key === 'string' ? parsed.r2Key.trim() : '';
    } else {
      imageBuffer = rawBody;
      const clamped = clampOptions({
        maxWidth: reqUrl.searchParams.get('maxWidth') ?? req.headers['x-botvex-max-width'],
        quality: reqUrl.searchParams.get('quality') ?? req.headers['x-botvex-quality'],
        mode: reqUrl.searchParams.get('mode') ?? req.headers['x-botvex-mode'],
      });
      maxWidth = clamped.maxWidth;
      quality = clamped.quality;
      mode = clamped.mode;
      r2Key = String(reqUrl.searchParams.get('r2Key') ?? req.headers['x-botvex-r2-key'] ?? '').trim();
    }

    if (!imageBuffer || imageBuffer.byteLength === 0) {
      return sendJson(res, 400, { ok: false, error: 'La imagen está vacía.' });
    }
    if (imageBuffer.byteLength > MAX_INPUT_BYTES) {
      return sendJson(res, 413, { ok: false, error: 'La imagen supera el máximo de 10 MB.' });
    }

    const detected = detectImageMagicFormat(imageBuffer);
    if (!detected) {
      return sendJson(res, 415, {
        ok: false,
        error: 'Formato no compatible. Envía JPEG, PNG, WebP, GIF o AVIF válido.',
      });
    }

    if (mode === 'r2' && !isValidR2Key(r2Key)) {
      return sendJson(res, 400, {
        ok: false,
        error: 'r2Key inválido. Usa ruta en minúsculas terminada en .webp.',
      });
    }

    let compressed;
    try {
      compressed = await compressToWebp(imageBuffer, { maxWidth, quality });
    } catch {
      return sendJson(res, 422, { ok: false, error: 'No se pudo comprimir la imagen.' });
    }

    if (mode === 'r2') {
      const r2Config = readR2Config(env);
      if (!r2Config) {
        return sendJson(res, 503, {
          ok: false,
          error: 'Variables de entorno de Cloudflare R2 no configuradas.',
        });
      }

      try {
        const signed = buildR2SigV4Request({
          endpoint: r2Config.endpoint,
          bucket: r2Config.bucket,
          key: r2Key,
          accessKeyId: r2Config.accessKeyId,
          secretAccessKey: r2Config.secretAccessKey,
          bodyBuffer: compressed.buffer,
        });
        const putRes = await fetchImpl(signed.url, {
          method: 'PUT',
          headers: signed.headers,
          body: compressed.buffer,
        });
        if (!putRes.ok) {
          return sendJson(res, 502, {
            ok: false,
            error: `No se pudo guardar en R2 (HTTP ${putRes.status}).`,
          });
        }

        return sendJson(res, 200, {
          ok: true,
          mode: 'r2',
          key: r2Key,
          url: `${r2Config.publicBaseUrl}/${r2Key}`,
          mimeType: 'image/webp',
          width: compressed.width,
          height: compressed.height,
          bytesBefore: compressed.bytesBefore,
          bytesAfter: compressed.bytesAfter,
          savingsPercent: compressed.savingsPercent,
        });
      } catch {
        return sendJson(res, 502, { ok: false, error: 'Error al subir la imagen a R2.' });
      }
    }

    const accept = String(req.headers.accept || '').toLowerCase();
    if (accept.includes('image/webp') && !accept.includes('application/json')) {
      res.writeHead(200, {
        'Content-Type': 'image/webp',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-BotVex-Width': String(compressed.width),
        'X-BotVex-Height': String(compressed.height),
        'X-BotVex-Bytes-Before': String(compressed.bytesBefore),
        'X-BotVex-Bytes-After': String(compressed.bytesAfter),
        'X-BotVex-Savings-Percent': String(compressed.savingsPercent),
      });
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
      dataBase64: compressed.buffer.toString('base64'),
    });
  };
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  const port = Number(process.env.PORT) || 8080;
  const server = http.createServer(createCompressHandler());
  server.listen(port, '0.0.0.0', () => {
    console.log(`botvex-compress listening on port ${port}`);
  });
}
