import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTextProviderChain,
  estimateTextTokens,
  generateCloudTextWithFailover,
  getCloudTextStatus,
  MAX_BOT_INSTRUCTIONS_CHARS,
  MAX_TOTAL_INPUT_CHARS,
  mergeBotInstructionsIntoMessages,
  normalizeCloudTextRequest,
  sanitizeBotInstructions,
  TEXT_MODEL_BACKUP_GROQ,
  TEXT_MODEL_BACKUP_OPENROUTER_MISTRAL,
  TEXT_MODEL_BACKUP_OPENROUTER_NANO,
  TEXT_MODEL_PRIMARY_OPENROUTER,
} from './cloudTextWorker.ts';

test('buildTextProviderChain enforces exact 4-model order across OpenRouter and Groq', () => {
  const fullChain = buildTextProviderChain({
    OPENROUTER_API_KEY: 'sk-or-test',
    GROQ_API_KEY: 'gsk-test',
  });
  assert.equal(fullChain.length, 4);
  assert.deepEqual(
    fullChain.map((t) => ({
      provider: t.provider,
      model: t.model,
      minimalReasoning: Boolean(t.minimalReasoning),
    })),
    [
      { provider: 'openrouter', model: TEXT_MODEL_PRIMARY_OPENROUTER, minimalReasoning: false },
      { provider: 'groq', model: TEXT_MODEL_BACKUP_GROQ, minimalReasoning: false },
      { provider: 'openrouter', model: TEXT_MODEL_BACKUP_OPENROUTER_NANO, minimalReasoning: true },
      { provider: 'openrouter', model: TEXT_MODEL_BACKUP_OPENROUTER_MISTRAL, minimalReasoning: false },
    ],
  );

  const openRouterOnly = buildTextProviderChain({ OPENROUTER_API_KEY: 'sk-or-test' });
  assert.equal(openRouterOnly.length, 3);
  assert.ok(openRouterOnly.every((t) => t.provider === 'openrouter'));

  const groqOnly = buildTextProviderChain({ GROQ_API_KEY: 'gsk-test' });
  assert.equal(groqOnly.length, 1);
  assert.equal(groqOnly[0].provider, 'groq');
  assert.equal(groqOnly[0].model, TEXT_MODEL_BACKUP_GROQ);

  const status = getCloudTextStatus({ OPENROUTER_API_KEY: 'sk-or-test', GROQ_API_KEY: 'gsk-test' });
  assert.equal(status.configured.openRouter, true);
  assert.equal(status.configured.groq, true);
  assert.equal(status.configured.providersCount, 4);
});

test('normalizeCloudTextRequest accepts simple message and OpenAI messages formats and clamps limits', () => {
  const simple = normalizeCloudTextRequest(
    {
      systemPrompt: 'Eres un bot amable.',
      history: [{ role: 'user', content: 'Hola' }, { role: 'assistant', content: 'Buenas tardes' }],
      message: '¿Cuánto vale la pizza?',
      maxTokens: 9999,
      temperature: 3,
      jsonMode: true,
    },
    { planMaxOutputTokens: 600 },
  );
  assert.equal(simple.ok, true);
  if (simple.ok) {
    assert.equal(simple.value.messages.length, 4);
    assert.equal(simple.value.messages[0].role, 'system');
    assert.equal(simple.value.messages[3].role, 'user');
    assert.equal(simple.value.maxTokens, 600);
    assert.equal(simple.value.temperature, 1.5);
    assert.equal(simple.value.jsonMode, true);
    assert.ok(simple.value.estimatedInputTokens > 0);
  }

  const openaiFmt = normalizeCloudTextRequest({
    messages: [
      { role: 'system', content: 'Sé breve.' },
      { role: 'user', content: 'Dame el horario.' },
    ],
    response_format: { type: 'json_object' },
  });
  assert.equal(openaiFmt.ok, true);
  if (openaiFmt.ok) {
    assert.equal(openaiFmt.value.messages.length, 2);
    assert.equal(openaiFmt.value.jsonMode, true);
  }

  const missingUser = normalizeCloudTextRequest({
    systemPrompt: 'Solo sistema',
  });
  assert.equal(missingUser.ok, false);
  if (!missingUser.ok) {
    assert.equal(missingUser.status, 400);
  }

  const oversized = normalizeCloudTextRequest({
    messages: [
      { role: 'user', content: 'a'.repeat(24_000) },
      { role: 'user', content: 'b'.repeat(24_000) },
      { role: 'user', content: 'c'.repeat(MAX_TOTAL_INPUT_CHARS - 47_000) },
    ],
  });
  assert.equal(oversized.ok, false);
  if (!oversized.ok) {
    assert.equal(oversized.status, 413);
    assert.equal(oversized.code, 'TEXT_INPUT_TOO_LARGE');
  }
});

test('generateCloudTextWithFailover falls back cleanly through Groq and gpt-5-nano with minimal reasoning', async () => {
  const normalized = normalizeCloudTextRequest({ message: 'Hola bot' });
  assert.equal(normalized.ok, true);
  if (!normalized.ok) return;

  const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
    calls.push({ url, body });

    // 1. Primary OpenRouter fails with HTTP 503
    if (calls.length === 1) {
      return new Response(JSON.stringify({ error: { message: 'Overloaded' } }), { status: 503 });
    }
    // 2. Groq returns empty content (must retry next backup)
    if (calls.length === 2) {
      return new Response(JSON.stringify({ choices: [{ message: { content: '   ' } }] }), {
        status: 200,
      });
    }
    // 3. OpenRouter gpt-5-nano succeeds without usage field (tests fallback token estimation)
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: '¡Hola! ¿En qué te puedo ayudar hoy?' } }],
      }),
      { status: 200 },
    );
  };

  const result = await generateCloudTextWithFailover({
    input: normalized.value,
    env: {
      OPENROUTER_API_KEY: 'sk-or-test',
      GROQ_API_KEY: 'gsk-test',
    },
    fetchImpl: fakeFetch,
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.attempts, 3);
  assert.equal(result.provider, 'openrouter');
  assert.equal(result.model, TEXT_MODEL_BACKUP_OPENROUTER_NANO);
  assert.equal(result.text, '¡Hola! ¿En qué te puedo ayudar hoy?');
  assert.equal(result.usage.promptTokens, normalized.value.estimatedInputTokens);
  assert.equal(result.usage.completionTokens, estimateTextTokens(result.text));
  assert.equal(result.usage.totalTokens, result.usage.promptTokens + result.usage.completionTokens);

  // Confirm gpt-5-nano received reasoning: { effort: 'minimal' }
  assert.deepEqual(calls[2].body.reasoning, { effort: 'minimal' });
  // Confirm Groq did NOT receive OpenRouter-only reasoning flag
  assert.equal(calls[1].body.reasoning, undefined);
});

test('generateCloudTextWithFailover returns 503 when no provider keys are configured', async () => {
  const normalized = normalizeCloudTextRequest({ message: 'Ping' });
  assert.equal(normalized.ok, true);
  if (!normalized.ok) return;

  const result = await generateCloudTextWithFailover({
    input: normalized.value,
    env: {},
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.status, 503);
    assert.equal(result.code, 'TEXT_PROVIDERS_NOT_CONFIGURED');
  }
});

test('sanitizeBotInstructions enforces 1000-char cap and mergeBotInstructionsIntoMessages injects cleanly', () => {
  const dirty = '  Eres el bot oficial.\u0000\r\nPizza margarita: $12.  ';
  assert.equal(sanitizeBotInstructions(dirty), 'Eres el bot oficial.\nPizza margarita: $12.');
  assert.equal(sanitizeBotInstructions('x'.repeat(1500)).length, MAX_BOT_INSTRUCTIONS_CHARS);

  const withoutSystem = [{ role: 'user' as const, content: 'Precio?' }];
  const injected = mergeBotInstructionsIntoMessages(withoutSystem, 'Pizza: $12.');
  assert.equal(injected.length, 2);
  assert.equal(injected[0].role, 'system');
  assert.equal(injected[0].content, 'Pizza: $12.');

  const withSystem = [
    { role: 'system' as const, content: 'Responde corto.' },
    { role: 'user' as const, content: 'Precio?' },
  ];
  const merged = mergeBotInstructionsIntoMessages(withSystem, 'Pizza: $12.');
  assert.equal(merged.length, 2);
  assert.equal(merged[0].content, 'Pizza: $12.\n\nResponde corto.');

  const untouched = mergeBotInstructionsIntoMessages(withoutSystem, '');
  assert.equal(untouched, withoutSystem);
});

