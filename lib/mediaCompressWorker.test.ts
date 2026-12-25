import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  buildTargetWebpKey,
  buildTempSourceKey,
  checkCompressWorkerHealth,
  clampMediaOptions,
  deriveMediaOwnerPrefix,
  isOwnedTempSourceKey,
  MAX_DIRECT_IMAGE_BYTES,
  normalizeCompressWorkerUrl,
  normalizeMediaProcessPayload,
  processMediaViaWorker,
  readCompressWorkerConfig,
  signWorkerRequestHeaders,
} from './mediaCompressWorker.ts';

// Minimal valid 1x1 PNG bytes
const SAMPLE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const TEST_SECRET = 'test-shared-worker-secret-1234567890';
const TEST_ENV = {
  COMPRESS_WORKER_URL: 'https://search-links-vercel-compress.vercel.app/',
  BOTVEX_WORKER_SECRET: TEST_SECRET,
};

test('normalizeCompressWorkerUrl allows valid HTTPS and local HTTP, blocks private hosts and credentials', () => {
  assert.equal(
    normalizeCompressWorkerUrl('https://search-links-vercel-compress.vercel.app/'),
    'https://search-links-vercel-compress.vercel.app',
  );
  assert.equal(
    normalizeCompressWorkerUrl('http://127.0.0.1:4100/'),
    'http://127.0.0.1:4100',
  );
  assert.equal(normalizeCompressWorkerUrl('http://example.com'), '');
  assert.equal(normalizeCompressWorkerUrl('https://169.254.169.254'), '');
  assert.equal(normalizeCompressWorkerUrl('https://10.0.0.5'), '');
  assert.equal(normalizeCompressWorkerUrl('https://192.168.1.10'), '');
  assert.equal(normalizeCompressWorkerUrl('https://user:pass@example.com'), '');
  assert.equal(readCompressWorkerConfig({}), null);
  assert.deepEqual(readCompressWorkerConfig(TEST_ENV), {
    workerUrl: 'https://search-links-vercel-compress.vercel.app',
    secret: TEST_SECRET,
  });
});

test('owner-isolated R2 temp and target keys reject cross-user access and traversal', () => {
  const tempKeyA = buildTempSourceKey('user-a', 'jpeg');
  assert.match(tempKeyA, /^temp\/media-api\/[a-f0-9]{16}\/[a-f0-9]{24}\.jpg$/);
  assert.equal(isOwnedTempSourceKey(tempKeyA, 'user-a'), true);
  assert.equal(isOwnedTempSourceKey(tempKeyA, 'user-b'), false);
  assert.equal(isOwnedTempSourceKey('temp/../secret.jpg', 'user-a'), false);
  assert.equal(isOwnedTempSourceKey(`temp/media-api/${deriveMediaOwnerPrefix('user-a')}/a//b.png`, 'user-a'), false);

  const targetKey = buildTargetWebpKey('user-a', new Date('2026-12-25T15:00:00Z'));
  assert.match(targetKey, /^media-api\/[a-f0-9]{16}\/20261225\/[a-f0-9]{24}\.webp$/);
});

test('clampMediaOptions normalizes mode aliases and bounds width/quality', () => {
  assert.deepEqual(clampMediaOptions({ mode: 'url', maxWidth: 9999, quality: 5 }), {
    mode: 'r2',
    responseFormat: 'json',
    maxWidth: 2048,
    quality: 40,
  });
  assert.deepEqual(clampMediaOptions({ mode: 'binary', responseFormat: 'binary' }), {
    mode: 'binary',
    responseFormat: 'binary',
    maxWidth: 1024,
    quality: 82,
  });
  assert.deepEqual(clampMediaOptions({ mode: 'store', responseFormat: 'binary' }), {
    mode: 'r2',
    responseFormat: 'json',
    maxWidth: 1024,
    quality: 82,
  });
});

test('normalizeMediaProcessPayload validates magic bytes, size limit, and owner temp key', () => {
  const badMagic = normalizeMediaProcessPayload({
    ownerId: 'user-a',
    body: { imageBase64: Buffer.from('not-an-image-at-all-12345').toString('base64') },
  });
  assert.equal(badMagic.ok, false);
  assert.equal(badMagic.status, 415);

  const oversized = normalizeMediaProcessPayload({
    ownerId: 'user-a',
    rawImageBuffer: Buffer.alloc(MAX_DIRECT_IMAGE_BYTES + 1, 1),
  });
  assert.equal(oversized.ok, false);
  assert.equal(oversized.status, 413);
  assert.equal(oversized.code, 'USE_R2_TEMP_UPLOAD');

  const foreignTempKey = buildTempSourceKey('user-b', 'png');
  const crossOwner = normalizeMediaProcessPayload({
    ownerId: 'user-a',
    body: { mode: 'r2', sourceKey: foreignTempKey },
  });
  assert.equal(crossOwner.ok, false);
  assert.equal(crossOwner.status, 400);

  const validDirect = normalizeMediaProcessPayload({
    ownerId: 'user-a',
    body: {
      mode: 'binary',
      imageBase64: `data:image/png;base64,${SAMPLE_PNG.toString('base64')}`,
    },
    acceptHeader: 'image/webp',
  });
  assert.equal(validDirect.ok, true);
  if (validDirect.ok) {
    assert.equal(validDirect.value.responseFormat, 'binary');
    assert.equal(validDirect.value.imageBase64, SAMPLE_PNG.toString('base64'));
  }
});

test('signWorkerRequestHeaders matches Vercel worker HMAC-SHA256 format exactly', () => {
  const body = Buffer.from(JSON.stringify({ mode: 'binary', maxWidth: 1024 }));
  const headers = signWorkerRequestHeaders(TEST_SECRET, body, 1798212941);
  const expected = crypto
    .createHmac('sha256', TEST_SECRET)
    .update('1798212941.')
    .update(body)
    .digest('hex');

  assert.equal(headers['X-BotVex-Timestamp'], '1798212941');
  assert.equal(headers['X-BotVex-Signature'], expected);
});

test('processMediaViaWorker signs and handles both binary and r2 modes cleanly', async () => {
  const calls: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
  const mockFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const rawBody = init?.body as Buffer;
    const body = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
    calls.push({
      url: String(input),
      headers: init?.headers as Record<string, string>,
      body,
    });
    if (body.mode === 'r2') {
      return new Response(
        JSON.stringify({
          ok: true,
          mode: 'r2',
          key: body.targetKey,
          url: `https://cdn.botvex.test/${String(body.targetKey)}`,
          mimeType: 'image/webp',
          width: 600,
          height: 600,
          bytesBefore: 1200000,
          bytesAfter: 90000,
          savingsPercent: 92.5,
          tempDeleted: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(
      JSON.stringify({
        ok: true,
        mode: 'binary',
        mimeType: 'image/webp',
        width: 1,
        height: 1,
        bytesBefore: SAMPLE_PNG.byteLength,
        bytesAfter: 32,
        savingsPercent: 52.2,
        tempDeleted: false,
        dataBase64: Buffer.from('fake-webp').toString('base64'),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  const tempKey = buildTempSourceKey('user-a', 'png');
  const r2Result = await processMediaViaWorker({
    ownerId: 'user-a',
    input: {
      mode: 'r2',
      responseFormat: 'json',
      maxWidth: 1200,
      quality: 80,
      sourceKey: tempKey,
      imageBase64: '',
      inputByteLength: 0,
      replaceImageId: '',
      replaceR2Key: '',
    },
    env: TEST_ENV,
    fetchImpl: mockFetch,
    nowSeconds: 1798212941,
  });

  assert.equal(r2Result.ok, true);
  if (r2Result.ok) {
    assert.equal(r2Result.mode, 'r2');
    assert.equal(r2Result.tempDeleted, true);
    assert.match(r2Result.key || '', /^media-api\/[a-f0-9]{16}\/\d{8}\/[a-f0-9]{24}\.webp$/);
    assert.equal(r2Result.url, `https://cdn.botvex.test/${r2Result.key}`);
  }
  assert.equal(calls[0].url, 'https://search-links-vercel-compress.vercel.app/api/compress');
  assert.equal(calls[0].headers['X-BotVex-Timestamp'], '1798212941');
  assert.match(calls[0].headers['X-BotVex-Signature'], /^[a-f0-9]{64}$/);
  assert.equal(calls[0].body.sourceKey, tempKey);

  const binaryResult = await processMediaViaWorker({
    ownerId: 'user-a',
    input: {
      mode: 'binary',
      responseFormat: 'json',
      maxWidth: 800,
      quality: 78,
      sourceKey: '',
      imageBase64: SAMPLE_PNG.toString('base64'),
      inputByteLength: SAMPLE_PNG.byteLength,
      replaceImageId: '',
      replaceR2Key: '',
    },
    env: TEST_ENV,
    fetchImpl: mockFetch,
  });
  assert.equal(binaryResult.ok, true);
  if (binaryResult.ok) {
    assert.equal(binaryResult.mode, 'binary');
    assert.equal(binaryResult.dataBase64, Buffer.from('fake-webp').toString('base64'));
  }

  const unconfigured = await processMediaViaWorker({
    ownerId: 'user-a',
    input: {
      mode: 'binary',
      responseFormat: 'json',
      maxWidth: 800,
      quality: 80,
      sourceKey: '',
      imageBase64: SAMPLE_PNG.toString('base64'),
      inputByteLength: SAMPLE_PNG.byteLength,
      replaceImageId: '',
      replaceR2Key: '',
    },
    env: {},
    fetchImpl: mockFetch,
  });
  assert.equal(unconfigured.ok, false);
  if (!unconfigured.ok) {
    assert.equal(unconfigured.status, 503);
  }

  const health = await checkCompressWorkerHealth({
    env: TEST_ENV,
    fetchImpl: (async () =>
      new Response(
        JSON.stringify({ ok: true, service: 'botvex-compress-vercel', runtime: 'v26.15.1' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch,
  });
  assert.equal(health.workerConfigured, true);
  assert.equal(health.workerReachable, true);
  assert.equal(health.service, 'botvex-compress-vercel');
});
