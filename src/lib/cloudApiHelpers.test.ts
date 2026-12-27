import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCloudAudioSeconds,
  formatCloudImageBytes,
  formatCloudStorageLimit,
  formatCloudTextTokens,
  getCloudApiFallbackUsage,
  getNextCloudApiUpgradePlanId,
  isCloudApiImageUuid,
} from './cloudApiHelpers.ts';

test('getNextCloudApiUpgradePlanId returns exact sequential plan route and hides on pro_max', () => {
  assert.equal(getNextCloudApiUpgradePlanId('free'), 'plus');
  assert.equal(getNextCloudApiUpgradePlanId('plus'), 'plusMax');
  assert.equal(getNextCloudApiUpgradePlanId('plus_max'), 'pro');
  assert.equal(getNextCloudApiUpgradePlanId('pro'), 'proMax');
  assert.equal(getNextCloudApiUpgradePlanId('pro_max'), null);
  assert.equal(getNextCloudApiUpgradePlanId(undefined), null);
});

test('formatCloudImageBytes formats bytes, KB, MB, and GB cleanly', () => {
  assert.equal(formatCloudImageBytes(0), '0 B');
  assert.equal(formatCloudImageBytes(512), '512 B');
  assert.equal(formatCloudImageBytes(94 * 1024), '94 KB');
  assert.equal(formatCloudImageBytes(1536), '1.5 KB');
  assert.equal(formatCloudImageBytes(1.25 * 1024 * 1024), '1.25 MB');
  assert.equal(formatCloudImageBytes(1024 * 1024 * 1024), '1 GB');
});

test('formatCloudStorageLimit & getCloudApiFallbackUsage match official plan caps', () => {
  const plus = getCloudApiFallbackUsage('plus');
  assert.equal(plus.planTier, 'plus');
  assert.equal(formatCloudStorageLimit(plus.storageLimitBytes), '50 MB');
  assert.equal(plus.monthlyCompressionsLimit, 400);
  assert.equal(formatCloudStorageLimit(0), '0 MB');

  const proMax = getCloudApiFallbackUsage('pro_max');
  assert.equal(formatCloudStorageLimit(proMax.storageLimitBytes), '1 GB');
  assert.equal(proMax.monthlyCompressionsLimit, 10000);
});

test('isCloudApiImageUuid validates RFC 4122 UUIDs strictly', () => {
  assert.equal(
    isCloudApiImageUuid('550e8400-e29b-41d4-a716-446655440000'),
    true,
  );
  assert.equal(isCloudApiImageUuid('not-a-uuid'), false);
  assert.equal(isCloudApiImageUuid('../etc/passwd'), false);
});

test('formatCloudAudioSeconds and fallback audio quotas match approved tiers', () => {
  assert.equal(formatCloudAudioSeconds(0), '0 s');
  assert.equal(formatCloudAudioSeconds(-5), '0 s');
  assert.equal(formatCloudAudioSeconds(4.24), '4.2 s');
  assert.equal(formatCloudAudioSeconds(3600), '3,600 s');
  assert.equal(formatCloudAudioSeconds(72000), '72,000 s');

  const free = getCloudApiFallbackUsage('free');
  assert.equal(free.cloudApiEnabled, true);
  assert.equal(formatCloudStorageLimit(free.storageLimitBytes), '5 MB');
  assert.equal(free.maxFileBytes, 4_194_304);
  assert.equal(free.monthlyCompressionsLimit, 20);
  assert.equal(free.perMinuteLimit, 5);
  assert.equal(free.audioEnabled, true);
  assert.equal(free.monthlyAudioSecondsLimit, 300);
  assert.equal(free.maxAudioBytes, 4_194_304);
  assert.equal(free.maxAudioSecondsPerFile, 60);
  assert.equal(free.audioPerMinuteLimit, 5);

  assert.equal(getCloudApiFallbackUsage('plus').monthlyAudioSecondsLimit, 10800);
  assert.equal(getCloudApiFallbackUsage('plus_max').monthlyAudioSecondsLimit, 28800);
  assert.equal(getCloudApiFallbackUsage('pro').monthlyAudioSecondsLimit, 72000);
  assert.equal(getCloudApiFallbackUsage('pro_max').monthlyAudioSecondsLimit, 180000);
});

test('formatCloudTextTokens and fallback text quotas match approved monthly token pools', () => {
  assert.equal(formatCloudTextTokens(0), '0');
  assert.equal(formatCloudTextTokens(-10), '0');
  assert.equal(formatCloudTextTokens(850), '850');
  assert.equal(formatCloudTextTokens(12_400), '12.4K');
  assert.equal(formatCloudTextTokens(100_000), '100K');
  assert.equal(formatCloudTextTokens(1_200_000), '1.2M');
  assert.equal(formatCloudTextTokens(5_000_000), '5M');
  assert.equal(formatCloudTextTokens(50_000_000), '50M');

  assert.equal(getCloudApiFallbackUsage('free').monthlyTextTokensLimit, 100_000);
  assert.equal(getCloudApiFallbackUsage('free').maxTextOutputTokens, 600);
  assert.equal(getCloudApiFallbackUsage('free').textPerMinuteLimit, 5);
  assert.equal(getCloudApiFallbackUsage('plus').monthlyTextTokensLimit, 5_000_000);
  assert.equal(getCloudApiFallbackUsage('plus_max').monthlyTextTokensLimit, 12_000_000);
  assert.equal(getCloudApiFallbackUsage('pro').monthlyTextTokensLimit, 25_000_000);
  assert.equal(getCloudApiFallbackUsage('pro_max').monthlyTextTokensLimit, 50_000_000);
});

