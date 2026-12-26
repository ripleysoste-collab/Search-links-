import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  MAX_DIRECT_AUDIO_BYTES,
  buildTempAudioSourceKey,
  checkAudioWorkerHealth,
  detectAudioMagicFormat,
  isOwnedTempAudioSourceKey,
  normalizeAudioTranscribePayload,
  normalizeAudioWorkerUrl,
  parseMultipartAudioFormData,
  sanitizeAudioLanguage,
  sanitizeAudioPrompt,
  transcribeAudioViaWorker,
} from './audioTranscribeWorker.ts';

function makeOggSample(): Buffer {
  const buf = Buffer.alloc(32);
  buf.write('OggS', 0, 'ascii');
  buf[4] = 0;
  buf[5] = 2;
  return buf;
}

function makeWavSample(): Buffer {
  const buf = Buffer.alloc(44);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36, 4);
  buf.write('WAVE', 8, 'ascii');
  return buf;
}

function makeMp3Id3Sample(): Buffer {
  const buf = Buffer.alloc(24);
  buf.write('ID3', 0, 'ascii');
  buf[3] = 3;
  return buf;
}

function makeM4aSample(): Buffer {
  const buf = Buffer.alloc(24);
  buf.write('ftyp', 4, 'ascii');
  buf.write('M4A ', 8, 'ascii');
  return buf;
}

test('normalizeAudioWorkerUrl accepts public https and localhost dev only', () => {
  assert.equal(
    normalizeAudioWorkerUrl('https://search-links-vercel-audio.vercel.app/'),
    'https://search-links-vercel-audio.vercel.app',
  );
  assert.equal(
    normalizeAudioWorkerUrl('https://audio.botvexapi.com'),
    'https://audio.botvexapi.com',
  );
  assert.equal(
    normalizeAudioWorkerUrl('http://localhost:3005/'),
    'http://localhost:3005',
  );
  assert.equal(normalizeAudioWorkerUrl('http://evil.example.com'), '');
  assert.equal(normalizeAudioWorkerUrl('https://127.0.0.1:8080'), '');
  assert.equal(normalizeAudioWorkerUrl('https://192.168.1.5'), '');
  assert.equal(normalizeAudioWorkerUrl('https://user:pass@audio.botvexapi.com'), '');
});

test('detectAudioMagicFormat recognizes valid audio headers and rejects non-audio', () => {
  assert.deepEqual(detectAudioMagicFormat(makeOggSample()), {
    extension: 'ogg',
    contentType: 'audio/ogg',
  });
  assert.deepEqual(detectAudioMagicFormat(makeWavSample()), {
    extension: 'wav',
    contentType: 'audio/wav',
  });
  assert.deepEqual(detectAudioMagicFormat(makeMp3Id3Sample()), {
    extension: 'mp3',
    contentType: 'audio/mpeg',
  });
  assert.deepEqual(detectAudioMagicFormat(makeM4aSample()), {
    extension: 'm4a',
    contentType: 'audio/mp4',
  });
  assert.equal(detectAudioMagicFormat(Buffer.from('not-an-audio-file')), null);
  assert.equal(detectAudioMagicFormat(Buffer.from('GIF89a1234567890')), null);
});

test('buildTempAudioSourceKey and isOwnedTempAudioSourceKey enforce owner isolation', () => {
  const keyA = buildTempAudioSourceKey('user-a', 'ogg');
  assert.ok(keyA.startsWith('temp-audio/'));
  assert.ok(keyA.endsWith('.ogg'));
  assert.equal(isOwnedTempAudioSourceKey(keyA, 'user-a'), true);
  assert.equal(isOwnedTempAudioSourceKey(keyA, 'user-b'), false);
  assert.equal(isOwnedTempAudioSourceKey('temp-audio/../secret.ogg', 'user-a'), false);
  assert.equal(isOwnedTempAudioSourceKey('temp/media-api/abc/file.webp', 'user-a'), false);
});

test('sanitizeAudioLanguage and sanitizeAudioPrompt normalize inputs safely', () => {
  assert.equal(sanitizeAudioLanguage('es-CO'), 'es');
  assert.equal(sanitizeAudioLanguage('EN'), 'en');
  assert.equal(sanitizeAudioLanguage('invalid'), '');
  assert.equal(sanitizeAudioPrompt('  Hola\n\tBotVex  '), 'Hola BotVex');
  assert.equal(sanitizeAudioPrompt('x'.repeat(600)).length, 400);
});

test('parseMultipartAudioFormData extracts audio file and fields without dependencies', () => {
  const boundary = '----BotVexTestBoundary';
  const ogg = makeOggSample();
  const payload = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="language"\r\n\r\n` +
        `es\r\n` +
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="prompt"\r\n\r\n` +
        `BotVex catalog\r\n` +
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="file"; filename="nota.ogg"\r\n` +
        `Content-Type: audio/ogg\r\n\r\n`,
    ),
    ogg,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const parsed = parseMultipartAudioFormData(
    payload,
    `multipart/form-data; boundary=${boundary}`,
  );
  assert.ok(parsed.fileBuffer);
  assert.deepEqual(parsed.fileBuffer, ogg);
  assert.equal(parsed.fields.language, 'es');
  assert.equal(parsed.fields.prompt, 'BotVex catalog');
});

test('normalizeAudioTranscribePayload validates direct base64, raw audio, sourceKey, and >4MB guard', () => {
  const ogg = makeOggSample();
  const validJson = normalizeAudioTranscribePayload({
    ownerId: 'owner-1',
    body: {
      audioBase64: `data:audio/ogg;base64,${ogg.toString('base64')}`,
      language: 'es-MX',
      prompt: 'Precios',
    },
  });
  assert.equal(validJson.ok, true);
  if (validJson.ok) {
    assert.equal(validJson.value.language, 'es');
    assert.equal(validJson.value.prompt, 'Precios');
    assert.equal(validJson.value.inputByteLength, ogg.byteLength);
  }

  const ownedKey = buildTempAudioSourceKey('owner-1', 'ogg');
  const validTicket = normalizeAudioTranscribePayload({
    ownerId: 'owner-1',
    body: { sourceKey: ownedKey },
  });
  assert.equal(validTicket.ok, true);

  const foreignTicket = normalizeAudioTranscribePayload({
    ownerId: 'owner-2',
    body: { sourceKey: ownedKey },
  });
  assert.equal(foreignTicket.ok, false);
  if (!foreignTicket.ok) assert.equal(foreignTicket.status, 400);

  const tooBig = Buffer.alloc(MAX_DIRECT_AUDIO_BYTES + 16);
  tooBig.write('OggS', 0, 'ascii');
  const tooBigResult = normalizeAudioTranscribePayload({
    ownerId: 'owner-1',
    rawAudioBuffer: tooBig,
  });
  assert.equal(tooBigResult.ok, false);
  if (!tooBigResult.ok) {
    assert.equal(tooBigResult.status, 413);
    assert.equal(tooBigResult.code, 'USE_R2_TEMP_UPLOAD');
  }

  const badFormat = normalizeAudioTranscribePayload({
    ownerId: 'owner-1',
    rawAudioBuffer: Buffer.from('not-audio-at-all-12345'),
  });
  assert.equal(badFormat.ok, false);
  if (!badFormat.ok) assert.equal(badFormat.status, 415);
});

test('transcribeAudioViaWorker signs HMAC payload and parses success and error responses', async () => {
  const secret = 'test-worker-secret';
  const ogg = makeOggSample();
  let capturedSignature = '';
  let capturedTimestamp = '';
  let capturedBody = '';

  const okRes = await transcribeAudioViaWorker({
    ownerId: 'owner-1',
    input: {
      sourceKey: '',
      audioBase64: ogg.toString('base64'),
      inputByteLength: ogg.byteLength,
      language: 'es',
      prompt: 'BotVex',
    },
    env: {
      AUDIO_WORKER_URL: 'https://search-links-vercel-audio.vercel.app',
      BOTVEX_WORKER_SECRET: secret,
    },
    nowSeconds: 1700000000,
    fetchImpl: async (url, init) => {
      assert.equal(url, 'https://search-links-vercel-audio.vercel.app/api/transcribe');
      const headers = init?.headers as Record<string, string>;
      capturedSignature = headers['X-BotVex-Signature'] || headers['x-botvex-signature'];
      capturedTimestamp = headers['X-BotVex-Timestamp'] || headers['x-botvex-timestamp'];
      capturedBody = Buffer.from(init?.body as Uint8Array).toString('utf8');
      return new Response(
        JSON.stringify({
          ok: true,
          text: 'Hola, quiero ver el catálogo',
          seconds: 2.4,
          language: 'es',
          format: 'ogg',
          mimeType: 'audio/ogg',
          bytes: ogg.byteLength,
          provider: 'openrouter',
          model: 'openai/whisper-large-v3-turbo',
          latencyMs: 620,
          attempts: 1,
          tempDeleted: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    },
  });

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`1700000000.${capturedBody}`)
    .digest('hex');
  assert.equal(capturedTimestamp, '1700000000');
  assert.equal(capturedSignature, expectedSig);
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.text, 'Hola, quiero ver el catálogo');
    assert.equal(okRes.seconds, 2.4);
    assert.equal(okRes.provider, 'openrouter');
  }

  const errRes = await transcribeAudioViaWorker({
    ownerId: 'owner-1',
    input: {
      sourceKey: buildTempAudioSourceKey('owner-1', 'ogg'),
      audioBase64: '',
      inputByteLength: 0,
      language: '',
      prompt: '',
    },
    env: {
      AUDIO_WORKER_URL: 'https://search-links-vercel-audio.vercel.app',
      BOTVEX_WORKER_SECRET: secret,
    },
    fetchImpl: async () =>
      new Response(
        JSON.stringify({ ok: false, code: 'R2_NOT_CONFIGURED', error: 'R2 temp disabled' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      ),
  });
  assert.equal(errRes.ok, false);
  if (!errRes.ok) {
    assert.equal(errRes.status, 503);
    assert.equal(errRes.code, 'R2_NOT_CONFIGURED');
  }
});

test('checkAudioWorkerHealth reports configured flags without leaking secrets', async () => {
  const unconfigured = await checkAudioWorkerHealth({ env: {} });
  assert.equal(unconfigured.workerConfigured, false);
  assert.equal(unconfigured.workerReachable, false);

  const healthy = await checkAudioWorkerHealth({
    env: {
      AUDIO_WORKER_URL: 'https://search-links-vercel-audio.vercel.app',
      BOTVEX_WORKER_SECRET: 'secret-value',
    },
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          ok: true,
          service: 'botvex-audio-vercel',
          runtime: 'v26.15.1',
          configured: {
            workerSecret: true,
            transcriptionProviders: 4,
            openRouter: true,
            groq: true,
            r2Temp: false,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
  });

  assert.equal(healthy.workerConfigured, true);
  assert.equal(healthy.workerReachable, true);
  assert.equal(healthy.service, 'botvex-audio-vercel');
  assert.equal(healthy.configured?.openRouter, true);
  assert.equal(healthy.configured?.r2Temp, false);
});
