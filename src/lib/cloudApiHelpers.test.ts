import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCloudImageBytes,
  formatCloudStorageLimit,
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
