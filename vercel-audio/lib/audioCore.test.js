import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import {
  buildTranscriptionProviderChain,
  computeHmacSignature,
  createVercelAudioHandler,
  detectAudioMagicFormat,
  estimateAudioSecondsFallback,
  isValidTempAudioR2Key,
  parseWavDurationSeconds,
  sanitizeLanguageHint,
  verifyHmacSignature,
} from './audioCore.js';

const TEST_SECRET = 'vercel-audio-test-secret-0123456789abcdef';

function makeOggBuffer(extraBytes = 1024) {
  const header = Buffer.from('OggS\x00\x02\x00\x00\x00\x00\x00\x00\x00\x00', 'binary');
  return Buffer.concat([header, Buffer.alloc(extraBytes, 0x11)]);
}

function makeWavBuffer({ sampleRate = 16000, channels = 1, bitsPerSample = 16, seconds = 2 }) {
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const dataSize = byteRate * seconds;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(channels * (bitsPerSample / 8), 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

function invokeHandler(handler, { method = 'POST', url = '/api/transcribe', headers = {}, body = Buffer.alloc(0) }) {
  return new Promise((resolve) => {
    const req = Readable.from(body.length ? [body] : []);
    req.method = method;
    req.url = url;
    req.headers = headers;

    const responseHeaders = {};
    let statusCode = 200;
    const chunks = [];
    const res = {
      set statusCode(val) {
        statusCode = val;
      },
      get statusCode() {
        return statusCode;
      },
      setHeader(name, value) {
        responseHeaders[name.toLowerCase()] = value;
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve({
          statusCode,
          headers: responseHeaders,
          body: raw,
          json: () => JSON.parse(raw),
        });
      },
    };
    void handler(req, res);
  });
}

test('detectAudioMagicFormat recognizes valid audio formats and rejects non-audio payloads', () => {
  assert.deepEqual(detectAudioMagicFormat(makeOggBuffer(32)), {
    extension: 'ogg',
    contentType: 'audio/ogg',
  });
  assert.deepEqual(detectAudioMagicFormat(makeWavBuffer({ seconds: 1 })), {
    extension: 'wav',
    contentType: 'audio/wav',
  });
  assert.deepEqual(detectAudioMagicFormat(Buffer.concat([Buffer.from('ID3'), Buffer.alloc(16)])), {
    extension: 'mp3',
    contentType: 'audio/mpeg',
  });
  assert.deepEqual(detectAudioMagicFormat(Buffer.concat([Buffer.from('fLaC'), Buffer.alloc(16)])), {
    extension: 'flac',
    contentType: 'audio/flac',
  });
  assert.deepEqual(
    detectAudioMagicFormat(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0, 0, 0, 0, 0, 0, 0])),
    { extension: 'webm', contentType: 'audio/webm' },
  );
  assert.deepEqual(
    detectAudioMagicFormat(Buffer.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20])),
    { extension: 'm4a', contentType: 'audio/mp4' },
  );
  // Raw PNG signature must be rejected
  assert.equal(
    detectAudioMagicFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    null,
  );
  assert.equal(detectAudioMagicFormat(Buffer.from('hello world, not audio')), null);
});

test('parseWavDurationSeconds and estimateAudioSecondsFallback compute reasonable seconds', () => {
  const wav = makeWavBuffer({ seconds: 3 });
  assert.equal(parseWavDurationSeconds(wav), 3);
  assert.equal(estimateAudioSecondsFallback(wav, 'wav'), 3);

  const ogg = makeOggBuffer(50_000);
  assert.ok(estimateAudioSecondsFallback(ogg, 'ogg') >= 15);
});

test('isValidTempAudioR2Key enforces temp-audio/ prefix and rejects traversal', () => {
  assert.equal(isValidTempAudioR2Key('temp-audio/abc123/voice_note.ogg'), true);
  assert.equal(isValidTempAudioR2Key('temp-audio/abc123/clip.mp3'), true);
  assert.equal(isValidTempAudioR2Key('temp/abc123/photo.webp'), false);
  assert.equal(isValidTempAudioR2Key('temp-audio/../secret.ogg'), false);
  assert.equal(isValidTempAudioR2Key('temp-audio/abc//double.ogg'), false);
  assert.equal(isValidTempAudioR2Key('temp-audio/abc/script.js'), false);
});

test('verifyHmacSignature validates valid signatures and rejects expired/tampered payloads', () => {
  const now = 1_700_000_000;
  const body = Buffer.from('test-payload');
  const sig = computeHmacSignature(TEST_SECRET, String(now), body);

  assert.equal(
    verifyHmacSignature({
      secret: TEST_SECRET,
      timestampHeader: String(now),
      signatureHeader: sig,
      bodyBuffer: body,
      nowSeconds: now + 10,
    }).ok,
    true,
  );
  assert.equal(
    verifyHmacSignature({
      secret: TEST_SECRET,
      timestampHeader: String(now - 600),
      signatureHeader: sig,
      bodyBuffer: body,
      nowSeconds: now,
    }).ok,
    false,
  );
  assert.equal(
    verifyHmacSignature({
      secret: TEST_SECRET,
      timestampHeader: String(now),
      signatureHeader: sig,
      bodyBuffer: Buffer.from('tampered'),
      nowSeconds: now,
    }).ok,
    false,
  );
});

test('buildTranscriptionProviderChain supports OpenRouter failover and optional Groq ordering', () => {
  const chainDefault = buildTranscriptionProviderChain({
    OPENROUTER_API_KEY: 'or-key',
    GROQ_API_KEY: 'gq-key',
  });
  assert.equal(chainDefault.length, 4);
  assert.equal(chainDefault[0].provider, 'openrouter');
  assert.equal(chainDefault[0].model, 'openai/whisper-large-v3-turbo');
  assert.equal(chainDefault[1].provider, 'groq');

  const chainPreferGroq = buildTranscriptionProviderChain({
    OPENROUTER_API_KEY: 'or-key',
    GROQ_API_KEY: 'gq-key',
    AUDIO_PREFER_GROQ: 'true',
  });
  assert.equal(chainPreferGroq[0].provider, 'groq');
  assert.equal(sanitizeLanguageHint('es-CO'), 'es');
  assert.equal(sanitizeLanguageHint('invalid!'), '');
});

test('handler transcribes direct binary WhatsApp OGG audio and fails over on upstream error', async () => {
  const calls = [];
  const handler = createVercelAudioHandler({
    env: {
      BOTVEX_WORKER_SECRET: TEST_SECRET,
      OPENROUTER_API_KEY: 'or-test-key',
    },
    fetchImpl: async (url, init) => {
      const form = init.body;
      const model = form.get('model');
      calls.push({ url, model });
      if (calls.length === 1) {
        return new Response(JSON.stringify({ error: 'busy' }), { status: 429 });
      }
      return new Response(
        JSON.stringify({
          text: 'Hola, ¿tienen pizzas familiares disponibles?',
          duration: 4.2,
          language: 'es',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    },
  });

  const ogg = makeOggBuffer(1200);
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = computeHmacSignature(TEST_SECRET, ts, ogg);

  const res = await invokeHandler(handler, {
    url: '/api/transcribe?language=es',
    headers: {
      'content-type': 'audio/ogg',
      'x-botvex-timestamp': ts,
      'x-botvex-signature': sig,
    },
    body: ogg,
  });

  assert.equal(res.statusCode, 200);
  const data = res.json();
  assert.equal(data.ok, true);
  assert.equal(data.text, 'Hola, ¿tienen pizzas familiares disponibles?');
  assert.equal(data.seconds, 4.2);
  assert.equal(data.language, 'es');
  assert.equal(data.format, 'ogg');
  assert.equal(data.attempts, 2);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].model, 'openai/whisper-large-v3-turbo');
  assert.equal(calls[1].model, 'openai/whisper-large-v3');
});

test('handler downloads R2 temp-audio/ and always deletes temp file even after transcription failure', async () => {
  const deletedKeys = [];
  const ogg = makeOggBuffer(512);
  const handler = createVercelAudioHandler({
    env: {
      BOTVEX_WORKER_SECRET: TEST_SECRET,
      OPENROUTER_API_KEY: 'or-test-key',
      R2_ACCOUNT_ID: 'acct123',
      R2_BUCKET: 'botvex-media',
      R2_ACCESS_KEY_ID: 'ak123',
      R2_SECRET_ACCESS_KEY: 'sk123',
    },
    fetchImpl: async (url, init) => {
      if (init.method === 'GET' && url.includes('temp-audio/')) {
        return new Response(ogg, { status: 200 });
      }
      if (init.method === 'DELETE' && url.includes('temp-audio/')) {
        deletedKeys.push(url);
        return new Response(null, { status: 204 });
      }
      // Simulate all transcription providers failing
      return new Response('upstream error', { status: 503 });
    },
  });

  const payload = Buffer.from(
    JSON.stringify({ sourceKey: 'temp-audio/user1/big_audio.ogg', language: 'es' }),
  );
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = computeHmacSignature(TEST_SECRET, ts, payload);

  const res = await invokeHandler(handler, {
    headers: {
      'content-type': 'application/json',
      'x-botvex-timestamp': ts,
      'x-botvex-signature': sig,
    },
    body: payload,
  });

  assert.equal(res.statusCode, 502);
  assert.equal(deletedKeys.length, 1, 'temp-audio object must always be cleaned up');
});

test('handler rejects non-audio binary with HTTP 415', async () => {
  const handler = createVercelAudioHandler({
    env: {
      BOTVEX_WORKER_SECRET: TEST_SECRET,
      OPENROUTER_API_KEY: 'or-test-key',
    },
  });

  const fake = Buffer.from('not an audio file at all!');
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = computeHmacSignature(TEST_SECRET, ts, fake);

  const res = await invokeHandler(handler, {
    headers: {
      'content-type': 'audio/ogg',
      'x-botvex-timestamp': ts,
      'x-botvex-signature': sig,
    },
    body: fake,
  });

  assert.equal(res.statusCode, 415);
});
