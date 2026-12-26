import crypto from 'node:crypto';

export const MAX_SOURCE_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB max when pulled from R2 temp-audio/
export const MAX_DIRECT_AUDIO_BYTES = 4 * 1024 * 1024; // Safe ceiling under Vercel 4.5 MB limit
export const MAX_JSON_BODY_BYTES = 4.4 * 1024 * 1024;
export const SIGNATURE_MAX_SKEW_SECONDS = 300; // 5 minutes
export const PER_PROVIDER_TIMEOUT_MS = 20_000;
export const MAX_PROMPT_CHARS = 400;

export const DEFAULT_OPENROUTER_TRANSCRIBE_URL =
  'https://openrouter.ai/api/v1/audio/transcriptions';
export const DEFAULT_GROQ_TRANSCRIBE_URL =
  'https://api.groq.com/openai/v1/audio/transcriptions';

export const DEFAULT_AUDIO_MODEL_PRIMARY = 'openai/whisper-large-v3-turbo';
export const DEFAULT_AUDIO_MODEL_FALLBACK_1 = 'openai/whisper-large-v3';
export const DEFAULT_AUDIO_MODEL_FALLBACK_2 = 'google/chirp-3';
export const DEFAULT_GROQ_AUDIO_MODEL = 'whisper-large-v3-turbo';

const TEMP_AUDIO_KEY_PATTERN =
  /^temp-audio\/[a-z0-9][a-z0-9/_-]{2,180}\.(ogg|oga|opus|mp3|m4a|wav|webm|flac|aac|amr)$/;

const LANGUAGE_CODE_PATTERN = /^[a-z]{2}(?:-[A-Z]{2})?$/;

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

export function detectAudioMagicFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength < 12) return null;

  // Ogg / Opus (WhatsApp & Telegram native voice notes): "OggS"
  if (buffer.subarray(0, 4).toString('ascii') === 'OggS') {
    return { extension: 'ogg', contentType: 'audio/ogg' };
  }

  // WAV: "RIFF....WAVE"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return { extension: 'wav', contentType: 'audio/wav' };
  }

  // FLAC: "fLaC"
  if (buffer.subarray(0, 4).toString('ascii') === 'fLaC') {
    return { extension: 'flac', contentType: 'audio/flac' };
  }

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { extension: 'webm', contentType: 'audio/webm' };
  }

  // AMR: "#!AMR"
  if (buffer.subarray(0, 5).toString('ascii') === '#!AMR') {
    return { extension: 'amr', contentType: 'audio/amr' };
  }

  // MP3 with ID3v2 tag
  if (buffer.subarray(0, 3).toString('ascii') === 'ID3') {
    return { extension: 'mp3', contentType: 'audio/mpeg' };
  }

  // M4A / MP4 audio container
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (MP4_AUDIO_BRANDS.has(brand)) {
      return { extension: 'm4a', contentType: 'audio/mp4' };
    }
    return null;
  }

  // AAC ADTS frame sync (0xFF 0xF0..0xF9 with layer === 00)
  if (buffer[0] === 0xff && (buffer[1] & 0xf6) === 0xf0) {
    return { extension: 'aac', contentType: 'audio/aac' };
  }

  // Raw MP3 MPEG audio frame sync (0xFF 0xE0..0xFF with valid version & layer != 00)
  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0 && (buffer[1] & 0x06) !== 0) {
    return { extension: 'mp3', contentType: 'audio/mpeg' };
  }

  return null;
}

export function isValidTempAudioR2Key(key) {
  if (typeof key !== 'string') return false;
  const clean = key.trim();
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\0')) {
    return false;
  }
  return TEMP_AUDIO_KEY_PATTERN.test(clean);
}

export function sanitizeLanguageHint(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim();
  if (!clean) return '';
  // Normalize e.g. "es-ES" / "ES" -> "es" for Whisper compatibility
  const match = clean.match(/^([a-zA-Z]{2})(?:[-_]([a-zA-Z]{2}))?$/);
  if (!match) return '';
  const normalized = match[2]
    ? `${match[1].toLowerCase()}-${match[2].toUpperCase()}`
    : match[1].toLowerCase();
  if (!LANGUAGE_CODE_PATTERN.test(normalized)) return '';
  return match[1].toLowerCase();
}

export function sanitizePromptHint(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  return clean.slice(0, MAX_PROMPT_CHARS);
}

export function parseWavDurationSeconds(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength < 44) return null;
  if (
    buffer.subarray(0, 4).toString('ascii') !== 'RIFF' ||
    buffer.subarray(8, 12).toString('ascii') !== 'WAVE'
  ) {
    return null;
  }

  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;

  while (offset + 8 <= buffer.byteLength) {
    const chunkId = buffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const dataOffset = offset + 8;

    if (chunkId === 'fmt ' && chunkSize >= 16 && dataOffset + 12 <= buffer.byteLength) {
      byteRate = buffer.readUInt32LE(dataOffset + 8);
    } else if (chunkId === 'data') {
      dataSize = chunkSize;
      break;
    }

    offset = dataOffset + chunkSize + (chunkSize % 2);
  }

  if (byteRate > 0 && dataSize > 0) {
    return Math.max(1, Math.round((dataSize / byteRate) * 10) / 10);
  }
  return null;
}

export function estimateAudioSecondsFallback(buffer, extension) {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength === 0) return 1;

  if (extension === 'wav') {
    const exactWav = parseWavDurationSeconds(buffer);
    if (exactWav !== null) return exactWav;
  }

  // Approximate bytes per second by typical messaging voice bitrates
  const bytesPerSecondByExt = {
    ogg: 2_500, // ~20 kbps Opus (WhatsApp / Telegram voice notes)
    opus: 2_500,
    amr: 1_600, // ~12.2 kbps AMR
    m4a: 8_000, // ~64 kbps AAC
    aac: 8_000,
    webm: 4_000, // ~32 kbps Opus/WebM
    mp3: 16_000, // ~128 kbps MP3
    flac: 64_000,
    wav: 32_000, // ~16 kHz mono 16-bit fallback
  };

  const bps = bytesPerSecondByExt[extension] || 8_000;
  return Math.max(1, Math.round((buffer.byteLength / bps) * 10) / 10);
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

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return { endpoint, bucket, accessKeyId, secretAccessKey };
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

  return {
    url: `${parsed.origin}${canonicalUri}`,
    headers,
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

export async function downloadR2Object({
  r2Config,
  key,
  fetchImpl = fetch,
  maxBytes = MAX_SOURCE_AUDIO_BYTES,
}) {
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
    const err = new Error(`No se pudo leer el audio temporal desde R2 (HTTP ${res.status}).`);
    err.status = res.status === 404 ? 404 : 502;
    throw err;
  }

  const contentLength = Number(res.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    const err = new Error('El audio supera el máximo de 15 MB permitido.');
    err.status = 413;
    throw err;
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.byteLength > maxBytes) {
    const err = new Error('El audio supera el máximo de 15 MB permitido.');
    err.status = 413;
    throw err;
  }
  return buffer;
}

export function buildTranscriptionProviderChain(env = process.env) {
  const openRouterKey = (env.OPENROUTER_API_KEY || '').trim();
  const openRouterUrl =
    (env.OPENROUTER_TRANSCRIBE_URL || '').trim() || DEFAULT_OPENROUTER_TRANSCRIBE_URL;
  const groqKey = (env.GROQ_API_KEY || '').trim();
  const preferGroq = String(env.AUDIO_PREFER_GROQ || '').trim().toLowerCase() === 'true';

  const openRouterModels = Array.from(
    new Set(
      [
        (env.AUDIO_MODEL_PRIMARY || '').trim() || DEFAULT_AUDIO_MODEL_PRIMARY,
        (env.AUDIO_MODEL_FALLBACK_1 || '').trim() || DEFAULT_AUDIO_MODEL_FALLBACK_1,
        (env.AUDIO_MODEL_FALLBACK_2 || '').trim() || DEFAULT_AUDIO_MODEL_FALLBACK_2,
      ].filter(Boolean),
    ),
  );

  const openRouterEntries = openRouterKey
    ? openRouterModels.map((model) => ({
        provider: 'openrouter',
        endpointUrl: openRouterUrl,
        apiKey: openRouterKey,
        model,
      }))
    : [];

  const groqEntry = groqKey
    ? {
        provider: 'groq',
        endpointUrl: DEFAULT_GROQ_TRANSCRIBE_URL,
        apiKey: groqKey,
        model: (env.GROQ_AUDIO_MODEL || '').trim() || DEFAULT_GROQ_AUDIO_MODEL,
      }
    : null;

  if (!groqEntry) {
    return openRouterEntries;
  }
  if (preferGroq || openRouterEntries.length === 0) {
    return [groqEntry, ...openRouterEntries];
  }
  return [openRouterEntries[0], groqEntry, ...openRouterEntries.slice(1)];
}

function extractDurationSeconds(payload, fallbackBuffer, extension) {
  const direct = Number(payload?.duration);
  if (Number.isFinite(direct) && direct > 0) {
    return Math.max(0.5, Math.round(direct * 10) / 10);
  }
  const usageSeconds = Number(payload?.usage?.seconds);
  if (Number.isFinite(usageSeconds) && usageSeconds > 0) {
    return Math.max(0.5, Math.round(usageSeconds * 10) / 10);
  }
  return estimateAudioSecondsFallback(fallbackBuffer, extension);
}

export async function transcribeWithFailover({
  buffer,
  detected,
  language = '',
  prompt = '',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = PER_PROVIDER_TIMEOUT_MS,
}) {
  const chain = buildTranscriptionProviderChain(env);
  if (chain.length === 0) {
    const err = new Error('No hay proveedores de transcripción configurados en el servidor.');
    err.status = 503;
    throw err;
  }

  const startedAll = Date.now();
  const attempts = [];

  for (const target of chain) {
    const attemptStart = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const form = new FormData();
      const blob = new Blob([buffer], { type: detected.contentType });
      form.append('file', blob, `audio.${detected.extension}`);
      form.append('model', target.model);
      form.append('response_format', 'verbose_json');
      if (language) {
        form.append('language', language);
      }
      if (prompt) {
        form.append('prompt', prompt);
      }

      const res = await fetchImpl(target.endpointUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${target.apiKey}`,
        },
        body: form,
        signal: controller.signal,
      });

      const attemptMs = Date.now() - attemptStart;
      if (!res.ok) {
        attempts.push({
          provider: target.provider,
          model: target.model,
          status: res.status,
          latencyMs: attemptMs,
        });
        // Retry with the next provider in the fleet for transient, auth, rate-limit, or unsupported model errors.
        continue;
      }

      const payload = await res.json().catch(() => null);
      const rawText = typeof payload?.text === 'string' ? payload.text.trim() : '';
      if (!payload || typeof payload.text !== 'string') {
        attempts.push({
          provider: target.provider,
          model: target.model,
          status: 502,
          latencyMs: attemptMs,
          reason: 'invalid_response',
        });
        continue;
      }

      const seconds = extractDurationSeconds(payload, buffer, detected.extension);
      const detectedLanguage =
        typeof payload.language === 'string' && payload.language.trim()
          ? payload.language.trim().toLowerCase()
          : language || null;

      return {
        ok: true,
        text: rawText,
        seconds,
        language: detectedLanguage,
        format: detected.extension,
        mimeType: detected.contentType,
        bytes: buffer.byteLength,
        provider: target.provider,
        model: target.model,
        latencyMs: Date.now() - startedAll,
        attempts: attempts.length + 1,
      };
    } catch (err) {
      const attemptMs = Date.now() - attemptStart;
      attempts.push({
        provider: target.provider,
        model: target.model,
        status: err?.name === 'AbortError' ? 504 : 502,
        latencyMs: attemptMs,
        reason: err?.name === 'AbortError' ? 'timeout' : 'network_error',
      });
    } finally {
      clearTimeout(timer);
    }
  }

  const err = new Error('Ningún motor de transcripción respondió a tiempo. Inténtalo de nuevo.');
  err.status = 502;
  err.attempts = attempts;
  throw err;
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

export function createVercelAudioHandler(options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = options.timeoutMs || PER_PROVIDER_TIMEOUT_MS;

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
      rawBody = await readRawBody(req, isJson ? MAX_JSON_BODY_BYTES : MAX_DIRECT_AUDIO_BYTES);
    } catch (err) {
      if (err && err.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(res, 413, {
          ok: false,
          code: 'USE_R2_TEMP_UPLOAD',
          error: 'El audio supera el envío directo de 4 MB. Súbelo primero a R2 en temp-audio/.',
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
    let audioBuffer = null;
    let language = '';
    let prompt = '';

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

      language = sanitizeLanguageHint(parsed.language);
      prompt = sanitizePromptHint(parsed.prompt);
      sourceKey = typeof parsed.sourceKey === 'string' ? parsed.sourceKey.trim() : '';

      if (!sourceKey) {
        const rawBase64 = typeof parsed.audioBase64 === 'string' ? parsed.audioBase64.trim() : '';
        if (!rawBase64) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Envía sourceKey (en temp-audio/) o audioBase64.',
          });
        }
        const commaIdx = rawBase64.startsWith('data:') ? rawBase64.indexOf(',') : -1;
        const compact = (commaIdx >= 0 ? rawBase64.slice(commaIdx + 1) : rawBase64).replace(
          /\s+/g,
          '',
        );
        if (!compact || !/^[A-Za-z0-9+/=]+$/.test(compact)) {
          return sendJson(res, 400, {
            ok: false,
            error: 'audioBase64 contiene caracteres inválidos.',
          });
        }
        audioBuffer = Buffer.from(compact, 'base64');
      }
    } else {
      audioBuffer = rawBody;
      language = sanitizeLanguageHint(
        reqUrl.searchParams.get('language') ?? req.headers['x-botvex-language'],
      );
      prompt = sanitizePromptHint(
        reqUrl.searchParams.get('prompt') ?? req.headers['x-botvex-prompt'],
      );
    }

    if (sourceKey && !isValidTempAudioR2Key(sourceKey)) {
      return sendJson(res, 400, {
        ok: false,
        error: 'sourceKey inválido. Debe iniciar con temp-audio/ y ser un formato de audio válido.',
      });
    }

    const r2Config = sourceKey ? readR2Config(env) : null;
    if (sourceKey && !r2Config) {
      return sendJson(res, 503, {
        ok: false,
        error: 'Variables de entorno de Cloudflare R2 no configuradas para audios > 4 MB.',
      });
    }

    let tempDeleted = false;
    try {
      if (sourceKey) {
        audioBuffer = await downloadR2Object({
          r2Config,
          key: sourceKey,
          fetchImpl,
        });
      }

      if (!audioBuffer || audioBuffer.byteLength === 0) {
        return sendJson(res, 400, { ok: false, error: 'El audio está vacío.' });
      }
      if (!sourceKey && audioBuffer.byteLength > MAX_DIRECT_AUDIO_BYTES) {
        return sendJson(res, 413, {
          ok: false,
          code: 'USE_R2_TEMP_UPLOAD',
          error: 'El audio supera el envío directo de 4 MB. Súbelo primero a R2 en temp-audio/.',
        });
      }

      const detected = detectAudioMagicFormat(audioBuffer);
      if (!detected) {
        return sendJson(res, 415, {
          ok: false,
          error:
            'Formato de audio no compatible. Envía OGG/Opus, MP3, M4A, WAV, WebM, FLAC, AAC o AMR válido.',
        });
      }

      const result = await transcribeWithFailover({
        buffer: audioBuffer,
        detected,
        language,
        prompt,
        env,
        fetchImpl,
        timeoutMs,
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
        ...result,
        tempDeleted: actualTempDeleted,
      });
    } catch (err) {
      const status = Number.isFinite(err?.status) ? err.status : 502;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Error al transcribir el audio.';
      return sendJson(res, status, { ok: false, error: message });
    } finally {
      if (sourceKey && r2Config && !tempDeleted) {
        tempDeleted = true;
        try {
          await deleteR2Object({ r2Config, key: sourceKey, fetchImpl });
        } catch {
          // Best-effort cleanup; R2 lifecycle handles leftovers.
        }
      }
    }
  };
}
