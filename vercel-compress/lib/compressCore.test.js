import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import {
  buildR2SigV4Request,
  clampCompressOptions,
  computeHmacSignature,
  createVercelCompressHandler,
  detectImageMagicFormat,
  isValidTargetR2Key,
  isValidTempSourceR2Key,
  verifyHmacSignature,
} from './compressCore.js';

const TEST_SECRET = 'vercel-compress-test-secret-abcdef123456';

const TEST_ENV = {
  BOTVEX_WORKER_SECRET: TEST_SECRET,
  R2_ENDPOINT: 'https://demo.r2.cloudflarestorage.com',
  R2_BUCKET: 'botvex-test',
  R2_ACCESS_KEY_ID: 'key-id',
  R2_SECRET_ACCESS_KEY: 'secret-key',
  R2_PUBLIC_BASE_URL: 'https://cdn.example.com',
};

async function startServer(fetchImpl) {
  const server = http.createServer(
    createVercelCompressHandler({ env: TEST_ENV, fetchImpl }),
  );
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('key validators enforce temp/ prefix for sources and .webp for targets', () => {
  assert.equal(isValidTempSourceR2Key('temp/job-1/raw-photo.png'), true);
  assert.equal(isValidTempSourceR2Key('catalog/prod.png'), false);
  assert.equal(isValidTempSourceR2Key('temp/../secret.png'), false);
  assert.equal(isValidTempSourceR2Key('temp/script.js'), false);

  assert.equal(isValidTargetR2Key('compressed/prod-1.webp'), true);
  assert.equal(isValidTargetR2Key('compressed/prod-1.png'), false);
  assert.equal(isValidTargetR2Key('../prod-1.webp'), false);
  assert.equal(isValidTargetR2Key('Compressed/Prod.webp'), false);
});

test('detectImageMagicFormat and clampCompressOptions validate safely', () => {
  assert.equal(detectImageMagicFormat(Buffer.from('plain text here')), null);
  assert.deepEqual(
    detectImageMagicFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    { extension: 'png', contentType: 'image/png' },
  );
  assert.deepEqual(clampCompressOptions({ maxWidth: 4000, quality: 10, mode: 'r2' }), {
    maxWidth: 2048,
    quality: 40,
    mode: 'r2',
  });
});

test('verifyHmacSignature blocks missing secret, bad signature, and expired timestamp', () => {
  const body = Buffer.from('{"test":true}');
  const now = 1_760_000_000;
  const sig = computeHmacSignature(TEST_SECRET, String(now), body);

  assert.equal(
    verifyHmacSignature({
      secret: '',
      timestampHeader: String(now),
      signatureHeader: sig,
      bodyBuffer: body,
      nowSeconds: now,
    }).status,
    503,
  );
  assert.equal(
    verifyHmacSignature({
      secret: TEST_SECRET,
      timestampHeader: String(now - 900),
      signatureHeader: sig,
      bodyBuffer: body,
      nowSeconds: now,
    }).status,
    401,
  );
  assert.equal(
    verifyHmacSignature({
      secret: TEST_SECRET,
      timestampHeader: String(now),
      signatureHeader: sig,
      bodyBuffer: body,
      nowSeconds: now,
    }).ok,
    true,
  );
});

test('buildR2SigV4Request signs GET, PUT, and DELETE cleanly', () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const signed = buildR2SigV4Request({
      method,
      endpoint: TEST_ENV.R2_ENDPOINT,
      bucket: TEST_ENV.R2_BUCKET,
      key: 'temp/sample.png',
      accessKeyId: TEST_ENV.R2_ACCESS_KEY_ID,
      secretAccessKey: TEST_ENV.R2_SECRET_ACCESS_KEY,
      bodyBuffer: method === 'PUT' ? Buffer.from('abc') : Buffer.alloc(0),
      contentType: method === 'PUT' ? 'image/webp' : '',
      now: new Date('2026-12-25T12:00:00.000Z'),
    });
    assert.equal(
      signed.url,
      'https://demo.r2.cloudflarestorage.com/botvex-test/temp/sample.png',
    );
    assert.match(signed.headers.Authorization, /^AWS4-HMAC-SHA256 Credential=/);
  }
});

test('R2 temp source always compresses to WebP, uploads only WebP, and deletes temp afterward', async () => {
  const pngBuffer = await sharp({
    create: {
      width: 1400,
      height: 1000,
      channels: 3,
      background: { r: 22, g: 110, b: 220 },
    },
  })
    .png()
    .toBuffer();

  const calls = [];
  const srv = await startServer(async (url, init) => {
    calls.push({ method: init.method, url, size: init.body ? init.body.byteLength : 0 });
    if (init.method === 'GET') {
      return new Response(pngBuffer, {
        status: 200,
        headers: { 'content-length': String(pngBuffer.byteLength) },
      });
    }
    if (init.method === 'PUT') {
      return new Response('', { status: 200 });
    }
    if (init.method === 'DELETE') {
      return new Response(null, { status: 204 });
    }
    return new Response('', { status: 500 });
  });

  try {
    const ts = String(Math.floor(Date.now() / 1000));
    const payload = JSON.stringify({
      sourceKey: 'temp/job-42/raw-upload.png',
      targetKey: 'catalog/prod-42.webp',
      mode: 'r2',
      maxWidth: 1024,
      quality: 80,
    });
    const sig = computeHmacSignature(TEST_SECRET, ts, Buffer.from(payload));

    const res = await fetch(`${srv.baseUrl}/api/compress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-BotVex-Timestamp': ts,
        'X-BotVex-Signature': sig,
      },
      body: payload,
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.mode, 'r2');
    assert.equal(json.mimeType, 'image/webp');
    assert.equal(json.url, 'https://cdn.example.com/catalog/prod-42.webp');
    assert.equal(json.width, 1024);
    assert.equal(json.tempDeleted, true);
    assert.ok(json.bytesAfter < json.bytesBefore);

    // Order must be: GET temp -> PUT compressed WebP -> DELETE temp
    assert.deepEqual(
      calls.map((c) => c.method),
      ['GET', 'PUT', 'DELETE'],
    );
    assert.ok(calls[1].url.endsWith('/catalog/prod-42.webp'));
    assert.ok(calls[2].url.endsWith('/temp/job-42/raw-upload.png'));
  } finally {
    await srv.close();
  }
});

test('direct binary mode compresses PNG to raw image/webp without touching R2', async () => {
  const pngBuffer = await sharp({
    create: {
      width: 1200,
      height: 800,
      channels: 3,
      background: { r: 230, g: 120, b: 30 },
    },
  })
    .png()
    .toBuffer();

  const calls = [];
  const srv = await startServer(async (url, init) => {
    calls.push({ url, method: init.method });
    return new Response('', { status: 500 });
  });

  try {
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = computeHmacSignature(TEST_SECRET, ts, pngBuffer);
    const res = await fetch(`${srv.baseUrl}/api/compress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'image/png',
        Accept: 'image/webp',
        'X-BotVex-Timestamp': ts,
        'X-BotVex-Signature': sig,
      },
      body: pngBuffer,
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/webp');
    const out = Buffer.from(await res.arrayBuffer());
    assert.ok(out.byteLength < pngBuffer.byteLength);
    assert.equal(out.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(out.subarray(8, 12).toString('ascii'), 'WEBP');
    assert.equal(calls.length, 0);
  } finally {
    await srv.close();
  }
});
