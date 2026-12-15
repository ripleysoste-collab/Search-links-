import test from 'node:test';
import assert from 'node:assert/strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import chatHandler from '../api/chat';
import extractHandler from '../api/extract';
import imageProxyHandler from '../api/image-proxy';
import catalogHandler from '../api/v1/catalog';
import serviceSlugHandler from '../api/v1/services/[slug]';
import agencySyncHandler from '../api/agency/sync';
import agencyTestHandler from '../api/agency/test';

interface MockResponseState {
  statusCode: number;
  headers: Record<string, string | string[]>;
  bodyText: string;
}

function createMockReq(options: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  rawBody?: string;
  query?: Record<string, string>;
}): IncomingMessage & { body?: unknown; query?: Record<string, string> } {
  const stream = Readable.from(
    options.rawBody !== undefined ? [Buffer.from(options.rawBody, 'utf8')] : [],
  );
  const req = Object.assign(stream, {
    method: options.method,
    url: options.url,
    headers: options.headers ?? {},
    socket: { remoteAddress: '203.0.113.10' },
    ...(options.body !== undefined ? { body: options.body } : {}),
    ...(options.query !== undefined ? { query: options.query } : {}),
  });
  return req as unknown as IncomingMessage & {
    body?: unknown;
    query?: Record<string, string>;
  };
}

function createMockRes(): {
  res: ServerResponse;
  state: MockResponseState;
} {
  const state: MockResponseState = {
    statusCode: 200,
    headers: {},
    bodyText: '',
  };
  const chunks: Buffer[] = [];
  const res = {
    get statusCode() {
      return state.statusCode;
    },
    set statusCode(code: number) {
      state.statusCode = code;
    },
    headersSent: false,
    setHeader(name: string, value: string | string[]) {
      state.headers[name.toLowerCase()] = value;
    },
    getHeader(name: string) {
      return state.headers[name.toLowerCase()];
    },
    write(chunk: Buffer | string) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
      return true;
    },
    end(chunk?: Buffer | string) {
      if (chunk !== undefined) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
      }
      state.bodyText = Buffer.concat(chunks).toString('utf8');
      this.headersSent = true;
    },
    on() {
      return this;
    },
  };
  return { res: res as unknown as ServerResponse, state };
}

test('/api/chat enforces Google session authentication and returns 401 when unauthenticated', async () => {
  const req = createMockReq({
    method: 'POST',
    url: '/api/chat',
    headers: { 'content-type': 'application/json' },
    body: { message: 'hola' },
  });
  const { res, state } = createMockRes();

  await chatHandler(req, res);

  assert.equal(state.statusCode, 401);
  const parsed = JSON.parse(state.bodyText);
  assert.equal(parsed.ok, false);
});

test('/api/extract validates malformed URLs before consuming guest quota', async () => {
  const req = createMockReq({
    method: 'POST',
    url: '/api/extract',
    headers: { 'content-type': 'application/json' },
    body: { url: 'javascript:alert(1)' },
  });
  const { res, state } = createMockRes();

  await extractHandler(req, res);

  assert.equal(state.statusCode, 400);
  assert.equal(state.headers['set-cookie'], undefined);
  assert.equal(state.headers['cache-control'], 'no-store');
});

test('/api/extract blocks restricted policy domains before consuming guest quota', async () => {
  const req = createMockReq({
    method: 'POST',
    url: '/api/extract',
    headers: { 'content-type': 'application/json' },
    body: { url: 'https://pornhub.com/gallery' },
  });
  const { res, state } = createMockRes();

  await extractHandler(req, res);

  assert.equal(state.statusCode, 403);
  const parsed = JSON.parse(state.bodyText);
  assert.equal(parsed.policyBlocked, true);
  assert.equal(state.headers['set-cookie'], undefined);
});

test('/api/image-proxy enforces allowed origins and cross-site referer protection', async () => {
  const badOriginReq = createMockReq({
    method: 'GET',
    url: '/api/image-proxy?url=https://example.com/a.jpg',
    headers: { origin: 'https://evil-attacker.example' },
  });
  const { res: res1, state: state1 } = createMockRes();
  await imageProxyHandler(badOriginReq, res1);
  assert.equal(state1.statusCode, 403);

  const badCrossSiteReq = createMockReq({
    method: 'GET',
    url: '/api/image-proxy?url=https://example.com/a.jpg',
    headers: {
      'sec-fetch-site': 'cross-site',
      referer: 'https://evil-attacker.example/page',
    },
  });
  const { res: res2, state: state2 } = createMockRes();
  await imageProxyHandler(badCrossSiteReq, res2);
  assert.equal(state2.statusCode, 403);
});

test('/api/v1/catalog and /api/v1/services/[slug] advertise POST Quick Security headers and reject invalid POST JSON', async () => {
  const optReq = createMockReq({ method: 'OPTIONS', url: '/api/v1/catalog' });
  const { res: optRes, state: optState } = createMockRes();
  await catalogHandler(optReq, optRes);

  assert.equal(optState.statusCode, 204);
  const allowHeaders = String(optState.headers['access-control-allow-headers'] || '');
  assert.equal(allowHeaders.includes('X-SearchLink-Signature'), true);
  assert.equal(
    String(optState.headers['access-control-allow-methods'] || '').includes('POST'),
    true,
  );

  const badPostReq = createMockReq({
    method: 'POST',
    url: '/api/v1/services/mi-tienda',
    headers: { 'content-type': 'application/json' },
    rawBody: '{invalid-json',
    query: { slug: 'mi-tienda' },
  });
  const { res: badPostRes, state: badPostState } = createMockRes();
  await serviceSlugHandler(badPostReq, badPostRes);

  assert.equal(badPostState.statusCode, 400);
  const parsed = JSON.parse(badPostState.bodyText);
  assert.equal(parsed.ok, false);
});

test('serverless POST handlers reject oversized payloads with HTTP 413', async () => {
  const oversizedExtractReq = createMockReq({
    method: 'POST',
    url: '/api/extract',
    headers: { 'content-type': 'application/json' },
    rawBody: JSON.stringify({ url: 'https://example.com', pad: 'x'.repeat(130 * 1024) }),
  });
  const { res: extRes, state: extState } = createMockRes();
  await extractHandler(oversizedExtractReq, extRes);
  assert.equal(extState.statusCode, 413);
  assert.equal(extState.headers['x-content-type-options'], 'nosniff');

  const oversizedAgencyTestReq = createMockReq({
    method: 'POST',
    url: '/api/agency/test',
    headers: { 'content-type': 'application/json' },
    rawBody: JSON.stringify({ serverUrl: 'https://example.com', pad: 'y'.repeat(66 * 1024) }),
  });
  const { res: testRes, state: testState } = createMockRes();
  await agencyTestHandler(oversizedAgencyTestReq, testRes);
  assert.equal(testState.statusCode, 413);
  assert.equal(testState.headers['x-content-type-options'], 'nosniff');

  const oversizedAgencySyncReq = createMockReq({
    method: 'POST',
    url: '/api/agency/sync',
    headers: { 'content-type': 'application/json' },
    rawBody: JSON.stringify({ serverUrl: 'https://example.com', pad: 'z'.repeat(1026 * 1024) }),
  });
  const { res: syncRes, state: syncState } = createMockRes();
  await agencySyncHandler(oversizedAgencySyncReq, syncRes);
  assert.equal(syncState.statusCode, 413);
  assert.equal(syncState.headers['x-content-type-options'], 'nosniff');
});
