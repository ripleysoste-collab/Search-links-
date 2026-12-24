import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import {
  buildR2SigV4Request,
  clampOptions,
  computeHmacSignature,
  createCompressHandler,
  detectImageMagicFormat,
  isValidR2Key,
  verifyHmacSignature,
} from './index.js';

const TEST_SECRET = 'unit-test-lambda-secret-value-123456';

async function startTestServer(options = {}) {
  const server = http.createServer(createCompressHandler(options));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('detectImageMagicFormat validates real formats and rejects fake bytes', () => {
  assert.equal(detectImageMagicFormat(Buffer.from('not an image at all')), null);
  assert.deepEqual(
    detectImageMagicFormat(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])),
    { extension: 'jpg', contentType: 'image/jpeg' },
  );
  assert.deepEqual(
    detectImageMagicFormat(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]),
    ),
    { extension: 'png', contentType: 'image/png' },
  );
});

test('isValidR2Key rejects traversal, uppercase, and non-webp paths', () => {
  assert.equal(isValidR2Key('uploads/abc123/item-1.webp'), true);
  assert.equal(isValidR2Key('../secret.webp'), false);
  assert.equal(isValidR2Key('uploads/item.png'), false);
  assert.equal(isValidR2Key('Uploads/Item.webp'), false);
  assert.equal(isValidR2Key('uploads//double.webp'), false);
});

test('clampOptions enforces safe bounds', () => {
  assert.deepEqual(clampOptions({ maxWidth: 99999, quality: 5, mode: 'r2' }), {
    maxWidth: 2048,
    quality: 40,
    mode: 'r2',
  });
  assert.deepEqual(clampOptions({ maxWidth: 10, quality: 150, mode: 'other' }), {
    maxWidth: 64,
    quality: 95,
    mode: 'binary',
  });
});

test('verifyHmacSignature enforces secret, signature match, and clock skew', () => {
  const body = Buffer.from('{"hello":"world"}');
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
      timestampHeader: String(now),
      signatureHeader: sig,
      bodyBuffer: body,
      nowSeconds: now,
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
    }).status,
    401,
  );
  assert.equal(
    verifyHmacSignature({
      secret: TEST_SECRET,
      timestampHeader: String(now),
      signatureHeader: '0'.repeat(64),
      bodyBuffer: body,
      nowSeconds: now,
    }).status,
    401,
  );
});

test('buildR2SigV4Request produces signed PUT request targeting bucket and key', () => {
  const req = buildR2SigV4Request({
    endpoint: 'https://demoaccount.r2.cloudflarestorage.com',
    bucket: 'botvex-images',
    key: 'catalog/prod-01.webp',
    accessKeyId: 'AKIAEXAMPLE',
    secretAccessKey: 'SECRETEXAMPLE',
    bodyBuffer: Buffer.from('webp-bytes'),
    now: new Date('2026-12-24T12:00:00.000Z'),
  });
  assert.equal(
    req.url,
    'https://demoaccount.r2.cloudflarestorage.com/botvex-images/catalog/prod-01.webp',
  );
  assert.match(
    req.headers.Authorization,
    /^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE\/20261224\/auto\/s3\/aws4_request/,
  );
});

test('HTTP /health and signed /compress convert PNG to WebP and upload to R2', async () => {
  const pngBuffer = await sharp({
    create: {
      width: 1400,
      height: 1000,
      channels: 3,
      background: { r: 24, g: 112, b: 220 },
    },
  })
    .png()
    .toBuffer();

  const uploaded = [];
  const srv = await startTestServer({
    env: {
      BOTVEX_LAMBDA_SECRET: TEST_SECRET,
      R2_ENDPOINT: 'https://demo.r2.cloudflarestorage.com',
      R2_BUCKET: 'botvex-test',
      R2_ACCESS_KEY_ID: 'key-id',
      R2_SECRET_ACCESS_KEY: 'secret-key',
      R2_PUBLIC_BASE_URL: 'https://cdn.example.com',
    },
    fetchImpl: async (url, init) => {
      uploaded.push({ url, method: init.method, size: init.body.byteLength });
      return new Response('', { status: 200 });
    },
  });

  try {
    const healthRes = await fetch(`${srv.baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.service, 'botvex-compress');

    // Unsigned request must fail 401
    const unauthRes = await fetch(`${srv.baseUrl}/compress`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      body: pngBuffer,
    });
    assert.equal(unauthRes.status, 401);

    // Signed binary compression -> WebP
    const ts = String(Math.floor(Date.now() / 1000));
    const binaryPayload = JSON.stringify({
      imageBase64: pngBuffer.toString('base64'),
      maxWidth: 1024,
      quality: 80,
      mode: 'binary',
    });
    const binarySig = computeHmacSignature(TEST_SECRET, ts, Buffer.from(binaryPayload));
    const binRes = await fetch(`${srv.baseUrl}/compress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-BotVex-Timestamp': ts,
        'X-BotVex-Signature': binarySig,
      },
      body: binaryPayload,
    });
    assert.equal(binRes.status, 200);
    const binJson = await binRes.json();
    assert.equal(binJson.ok, true);
    assert.equal(binJson.mimeType, 'image/webp');
    assert.equal(binJson.width, 1024);
    assert.ok(binJson.bytesAfter < binJson.bytesBefore);

    // Signed R2 upload mode
    const r2Payload = JSON.stringify({
      imageBase64: pngBuffer.toString('base64'),
      mode: 'r2',
      r2Key: 'compressed/test-item.webp',
    });
    const r2Sig = computeHmacSignature(TEST_SECRET, ts, Buffer.from(r2Payload));
    const r2Res = await fetch(`${srv.baseUrl}/compress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-BotVex-Timestamp': ts,
        'X-BotVex-Signature': r2Sig,
      },
      body: r2Payload,
    });
    assert.equal(r2Res.status, 200);
    const r2Json = await r2Res.json();
    assert.equal(r2Json.url, 'https://cdn.example.com/compressed/test-item.webp');
    assert.equal(uploaded.length, 1);
    assert.equal(uploaded[0].method, 'PUT');
  } finally {
    await srv.close();
  }
});
