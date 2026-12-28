import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeCloudVisionWithFailover,
  buildMergedVisionSystemPrompt,
  buildOwnerVisionPrefix,
  buildVisionProviderChain,
  clampVisionMaxTokens,
  decodeBase64VisionImage,
  DEFAULT_MAX_VISION_OUTPUT_TOKENS,
  DEFAULT_VISION_BALANCED_SYSTEM_PROMPT,
  DEFAULT_VISION_JSON_SYSTEM_PROMPT,
  doesTempVisionKeyBelongToOwner,
  getCloudVisionStatus,
  parseMultipartVisionFormData,
  VISION_MODEL_BACKUP_GROQ,
  VISION_MODEL_BACKUP_OPENROUTER_GEMMA,
  VISION_MODEL_BACKUP_OPENROUTER_QWEN,
  VISION_MODEL_PRIMARY_OPENROUTER,
} from './cloudVisionWorker.ts';

// Valid 1x1 transparent PNG
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const TINY_PNG_BUFFER = Buffer.from(TINY_PNG_BASE64, 'base64');

test('buildVisionProviderChain orders OpenRouter Gemini, Groq Llama 4 Scout, OpenRouter Qwen, OpenRouter Gemma', () => {
  const fullChain = buildVisionProviderChain({
    OPENROUTER_API_KEY: 'sk-or-test',
    GROQ_API_KEY: 'gsk-test',
  });
  assert.deepEqual(
    fullChain.map((t) => ({ provider: t.provider, model: t.model })),
    [
      { provider: 'openrouter', model: VISION_MODEL_PRIMARY_OPENROUTER },
      { provider: 'groq', model: VISION_MODEL_BACKUP_GROQ },
      { provider: 'openrouter', model: VISION_MODEL_BACKUP_OPENROUTER_QWEN },
      { provider: 'openrouter', model: VISION_MODEL_BACKUP_OPENROUTER_GEMMA },
    ],
  );

  const groqOnly = buildVisionProviderChain({ GROQ_API_KEY: 'gsk-test' });
  assert.equal(groqOnly.length, 1);
  assert.equal(groqOnly[0].provider, 'groq');

  const status = getCloudVisionStatus({ OPENROUTER_API_KEY: 'sk-or-test' });
  assert.equal(status.configured.openRouter, true);
  assert.equal(status.configured.groq, false);
  assert.equal(status.configured.providersCount, 3);
});

test('decodeBase64VisionImage accepts real PNG data URIs and rejects non-image payloads', () => {
  const ok = decodeBase64VisionImage(`data:image/png;base64,${TINY_PNG_BASE64}`);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.mimeType, 'image/png');
    assert.equal(ok.buffer.length, TINY_PNG_BUFFER.length);
  }

  const fakeImage = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
  const rejected = decodeBase64VisionImage(fakeImage);
  assert.equal(rejected.ok, false);
  if (!rejected.ok) {
    assert.equal(rejected.status, 415);
  }

  const badBase64 = decodeBase64VisionImage('not!valid@base64###');
  assert.equal(badBase64.ok, false);
});

test('doesTempVisionKeyBelongToOwner isolates keys strictly per owner prefix and blocks traversal', () => {
  const prefixA = buildOwnerVisionPrefix('user-a');
  const keyA = `${prefixA}abcdef123456.jpg`;
  assert.equal(doesTempVisionKeyBelongToOwner(keyA, 'user-a'), true);
  assert.equal(doesTempVisionKeyBelongToOwner(keyA, 'user-b'), false);
  assert.equal(doesTempVisionKeyBelongToOwner(`${prefixA}../other.jpg`, 'user-a'), false);
  assert.equal(doesTempVisionKeyBelongToOwner('uploads/user-a.jpg', 'user-a'), false);
});

test('buildMergedVisionSystemPrompt and clampVisionMaxTokens enforce concise defaults, plan ceilings, and deduplication', () => {
  const defaultOnly = buildMergedVisionSystemPrompt('', undefined);
  assert.equal(defaultOnly, DEFAULT_VISION_BALANCED_SYSTEM_PROMPT);

  const jsonOnly = buildMergedVisionSystemPrompt('', undefined, { jsonMode: true });
  assert.equal(jsonOnly, DEFAULT_VISION_JSON_SYSTEM_PROMPT);

  const merged = buildMergedVisionSystemPrompt(
    'Identifica el producto y su precio.',
    'Responde en una oración.',
  );
  assert.ok(merged.startsWith(DEFAULT_VISION_BALANCED_SYSTEM_PROMPT));
  assert.ok(merged.includes('Identifica el producto y su precio.'));
  assert.ok(merged.includes('Responde en una oración.'));

  const deduped = buildMergedVisionSystemPrompt(
    'Identifica el producto.',
    'Identifica el producto. Sé breve.',
  );
  assert.equal(
    deduped,
    `${DEFAULT_VISION_BALANCED_SYSTEM_PROMPT}\n\nIdentifica el producto. Sé breve.`,
  );

  assert.equal(DEFAULT_MAX_VISION_OUTPUT_TOKENS, 400);
  assert.equal(clampVisionMaxTokens(2000, 500), 500);
  assert.equal(clampVisionMaxTokens(900, 1200), 900);
  assert.equal(clampVisionMaxTokens(250, 800), 250);
  assert.equal(clampVisionMaxTokens(10, 800), 32);
  assert.equal(clampVisionMaxTokens(undefined, 1200), 400);
  assert.equal(clampVisionMaxTokens(undefined, 300), 300);
});

test('parseMultipartVisionFormData extracts uploaded image buffer and text prompt field', () => {
  const boundary = '----BotVexBoundaryTest';
  const parts = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="prompt"\r\n\r\n¿Cuánto cuesta?\r\n`,
    ),
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="foto.png"\r\nContent-Type: image/png\r\n\r\n`,
    ),
    TINY_PNG_BUFFER,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const parsed = parseMultipartVisionFormData(
    parts,
    `multipart/form-data; boundary=${boundary}`,
  );
  assert.equal(parsed.fields.prompt, '¿Cuánto cuesta?');
  assert.ok(parsed.fileBuffer);
  assert.equal(Buffer.compare(parsed.fileBuffer!, TINY_PNG_BUFFER), 0);
});

test('analyzeCloudVisionWithFailover fails over from OpenRouter to Groq and injects saved instructions', async () => {
  const seenRequests: Array<{ url: string; body: Record<string, unknown> }> = [];
  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
    seenRequests.push({ url, body });

    if (seenRequests.length === 1) {
      return new Response(JSON.stringify({ error: { message: 'rate limited' } }), {
        status: 429,
      });
    }

    return new Response(
      JSON.stringify({
        choices: [{ message: { content: 'Es un café americano ($3.50).' } }],
        usage: { prompt_tokens: 310, completion_tokens: 12, total_tokens: 322 },
      }),
      { status: 200 },
    );
  };

  const result = await analyzeCloudVisionWithFailover({
    imageBuffer: TINY_PNG_BUFFER,
    mimeType: 'image/png',
    source: 'base64',
    prompt: '¿Qué es y cuánto cuesta?',
    savedVisionInstructions: 'Responde siempre con moneda USD.',
    planMaxOutputTokens: 500,
    env: {
      OPENROUTER_API_KEY: 'sk-or-test',
      GROQ_API_KEY: 'gsk-test',
    },
    fetchImpl: fakeFetch,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.provider, 'groq');
    assert.equal(result.model, VISION_MODEL_BACKUP_GROQ);
    assert.equal(result.attempts, 2);
    assert.equal(result.text, 'Es un café americano ($3.50).');
    assert.equal(result.usage.totalTokens, 322);
  }
  const secondMessages = seenRequests[1].body.messages as Array<{
    role: string;
    content: unknown;
  }>;
  assert.equal(secondMessages[0].role, 'system');
  assert.equal(
    secondMessages[0].content,
    `${DEFAULT_VISION_BALANCED_SYSTEM_PROMPT}\n\nResponde siempre con moneda USD.`,
  );
  assert.equal(seenRequests[1].body.max_tokens, 400);
});

test('decodeBase64VisionImage rejects oversized base64 strings before decoding into memory', () => {
  const hugeBase64 = 'A'.repeat(14_000_000);
  const res = decodeBase64VisionImage(hugeBase64);
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.status, 413);
    assert.equal(res.code, 'VISION_FILE_TOO_LARGE');
  }
});

test('parseMultipartVisionFormData accepts image content-type part without filename and caps field size', () => {
  const boundary = '----BotVexAuditBoundary';
  const hugePrompt = 'x'.repeat(12_000);
  const parts = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="prompt"\r\n\r\n${hugePrompt}\r\n`,
    ),
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="image"\r\nContent-Type: image/png\r\n\r\n`,
    ),
    TINY_PNG_BUFFER,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const parsed = parseMultipartVisionFormData(
    parts,
    `multipart/form-data; boundary=${boundary}`,
  );
  assert.ok(parsed.fileBuffer);
  assert.equal(Buffer.compare(parsed.fileBuffer!, TINY_PNG_BUFFER), 0);
  assert.equal(parsed.fields.prompt.length, 8_000);
});

test('analyzeCloudVisionWithFailover redacts secret-like key patterns from upstream error messages', async () => {
  const fakeFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        error: { message: 'Invalid API key sk-or-v1-supersecretkey123456 provided' },
      }),
      { status: 401 },
    );

  const result = await analyzeCloudVisionWithFailover({
    imageBuffer: TINY_PNG_BUFFER,
    mimeType: 'image/png',
    source: 'binary',
    env: { OPENROUTER_API_KEY: 'sk-or-test' },
    fetchImpl: fakeFetch,
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(!result.error.includes('supersecretkey123456'));
    assert.ok(result.error.includes('[redacted]'));
  }
});

