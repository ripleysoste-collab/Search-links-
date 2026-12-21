import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildOrderedVisionAgentList,
  type PrimaryVisionAgentId,
  type StandbyVisionAgentId,
  type VisionAgentId,
} from './globalAiQueue.ts';
import {
  DEFAULT_OPENROUTER_MODELS,
  extractOpenRouterUsage,
  isOpenRouterAgentId,
  isUsableOpenRouterSecret,
  resolveOpenRouterVisionModel,
  stripJsonFence,
} from './openRouterVisionMapper.ts';

const ALL_PRIMARIES: readonly PrimaryVisionAgentId[] = [
  'openrouter_1',
  'openrouter_2',
  'openrouter_3',
];
const ALL_STANDBYS: readonly StandbyVisionAgentId[] = ['gemini', 'cloudflare'];

test('buildOrderedVisionAgentList puts primaries before standbys when healthy', () => {
  const ordered = buildOrderedVisionAgentList({
    primaryConfigured: ALL_PRIMARIES,
    standbyConfigured: ALL_STANDBYS,
    isCoolingDown: () => false,
  });
  assert.deepEqual(ordered, [
    'openrouter_1',
    'openrouter_2',
    'openrouter_3',
    'gemini',
    'cloudflare',
  ]);
});

test('buildOrderedVisionAgentList keeps ready primaries ahead of standbys when one primary cools down', () => {
  const cooling = new Set<VisionAgentId>(['openrouter_1']);
  const ordered = buildOrderedVisionAgentList({
    primaryConfigured: ALL_PRIMARIES,
    standbyConfigured: ALL_STANDBYS,
    isCoolingDown: (id) => cooling.has(id),
  });
  assert.deepEqual(ordered, [
    'openrouter_2',
    'openrouter_3',
    'openrouter_1',
    'gemini',
    'cloudflare',
  ]);
});

test('buildOrderedVisionAgentList promotes ready standby insurgents when every primary is cooling down', () => {
  const cooling = new Set<VisionAgentId>([
    'openrouter_1',
    'openrouter_2',
    'openrouter_3',
  ]);
  const ordered = buildOrderedVisionAgentList({
    primaryConfigured: ALL_PRIMARIES,
    standbyConfigured: ALL_STANDBYS,
    isCoolingDown: (id) => cooling.has(id),
  });
  assert.deepEqual(ordered, [
    'gemini',
    'cloudflare',
    'openrouter_1',
    'openrouter_2',
    'openrouter_3',
  ]);
});

test('buildOrderedVisionAgentList ignores preferred standby while any primary is ready', () => {
  const ordered = buildOrderedVisionAgentList({
    primaryConfigured: ALL_PRIMARIES,
    standbyConfigured: ALL_STANDBYS,
    isCoolingDown: () => false,
    preferredAgent: 'gemini',
  });
  assert.equal(ordered[0], 'openrouter_1');
});

test('buildOrderedVisionAgentList honors preferred primary ahead of others', () => {
  const ordered = buildOrderedVisionAgentList({
    primaryConfigured: ALL_PRIMARIES,
    standbyConfigured: ALL_STANDBYS,
    isCoolingDown: () => false,
    preferredAgent: 'openrouter_3',
  });
  assert.equal(ordered[0], 'openrouter_3');
});

test('buildOrderedVisionAgentList honors preferred standby when all primaries are cooling down', () => {
  const cooling = new Set<VisionAgentId>(ALL_PRIMARIES);
  const ordered = buildOrderedVisionAgentList({
    primaryConfigured: ALL_PRIMARIES,
    standbyConfigured: ALL_STANDBYS,
    isCoolingDown: (id) => cooling.has(id),
    preferredAgent: 'cloudflare',
  });
  assert.equal(ordered[0], 'cloudflare');
  assert.equal(ordered[1], 'gemini');
});

test('resolveOpenRouterVisionModel falls back to defaults and respects overrides', () => {
  assert.equal(
    resolveOpenRouterVisionModel('openrouter_1', {}),
    DEFAULT_OPENROUTER_MODELS.openrouter_1,
  );
  assert.equal(
    resolveOpenRouterVisionModel('openrouter_2', {
      OPENROUTER_MODEL_2: ' "custom/model-v2" ',
    }),
    'custom/model-v2',
  );
  assert.equal(
    resolveOpenRouterVisionModel('openrouter_3', {}),
    DEFAULT_OPENROUTER_MODELS.openrouter_3,
  );
});

test('isOpenRouterAgentId accepts only the 3 OpenRouter agents', () => {
  assert.equal(isOpenRouterAgentId('openrouter_1'), true);
  assert.equal(isOpenRouterAgentId('openrouter_2'), true);
  assert.equal(isOpenRouterAgentId('openrouter_3'), true);
  assert.equal(isOpenRouterAgentId('gemini'), false);
  assert.equal(isOpenRouterAgentId('cloudflare'), false);
  assert.equal(isOpenRouterAgentId('groq'), false);
});

test('stripJsonFence removes markdown json fences cleanly', () => {
  assert.equal(stripJsonFence('```json\n{"ok":true}\n```'), '{"ok":true}');
  assert.equal(stripJsonFence('  {"ok":true}  '), '{"ok":true}');
});

test('isUsableOpenRouterSecret rejects empty and placeholder secrets', () => {
  assert.equal(isUsableOpenRouterSecret(''), false);
  assert.equal(isUsableOpenRouterSecret('YOUR_KEY'), false);
  assert.equal(isUsableOpenRouterSecret('TU_API_KEY'), false);
  assert.equal(isUsableOpenRouterSecret('sk-or-real-value-example'), true);
});

test('extractOpenRouterUsage parses token counts and cost safely', () => {
  assert.deepEqual(
    extractOpenRouterUsage({
      prompt_tokens: 1500,
      completion_tokens: 420,
      total_tokens: 1920,
      cost: 0.00025,
    }),
    {
      promptTokens: 1500,
      completionTokens: 420,
      totalTokens: 1920,
      costUsd: 0.00025,
    },
  );
  assert.equal(extractOpenRouterUsage(null), undefined);
  assert.equal(extractOpenRouterUsage({}), undefined);
});
