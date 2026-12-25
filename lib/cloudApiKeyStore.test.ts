import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearCloudApiKeyStoreForTests,
  CLOUD_API_KEY_PREFIX,
  extractCloudApiKeyFromHeaders,
  getOrCreateCloudApiKey,
  rotateCloudApiKey,
  verifyCloudApiKey,
} from './cloudApiKeyStore.ts';

test('getOrCreateCloudApiKey creates sl_cloud_ key once and returns same key on repeat reads', () => {
  clearCloudApiKeyStoreForTests();
  const first = getOrCreateCloudApiKey('admin-1', 'admin@example.com');
  const second = getOrCreateCloudApiKey('admin-1', 'admin@example.com');

  assert.equal(first.apiKey.startsWith(CLOUD_API_KEY_PREFIX), true);
  assert.equal(first.apiKey, second.apiKey);
  assert.match(first.apiKey, /^sl_cloud_[a-f0-9]{48}$/);
  assert.deepEqual(verifyCloudApiKey(first.apiKey), {
    userId: 'admin-1',
    email: 'admin@example.com',
  });
});

test('rotateCloudApiKey immediately invalidates previous key and accepts new key', () => {
  clearCloudApiKeyStoreForTests();
  const initial = getOrCreateCloudApiKey('admin-1', 'admin@example.com');
  const rotated = rotateCloudApiKey('admin-1', 'admin@example.com');

  assert.notEqual(rotated.apiKey, initial.apiKey);
  assert.equal(verifyCloudApiKey(initial.apiKey), null);
  assert.deepEqual(verifyCloudApiKey(rotated.apiKey), {
    userId: 'admin-1',
    email: 'admin@example.com',
  });
});

test('extractCloudApiKeyFromHeaders supports X-Cloud-API-Key and Bearer sl_cloud_ prefix only', () => {
  const key = `${CLOUD_API_KEY_PREFIX}${'a'.repeat(48)}`;
  assert.equal(
    extractCloudApiKeyFromHeaders({ 'x-cloud-api-key': key }),
    key,
  );
  assert.equal(
    extractCloudApiKeyFromHeaders({ authorization: `Bearer ${key}` }),
    key,
  );
  assert.equal(
    extractCloudApiKeyFromHeaders({ authorization: 'Bearer not-a-cloud-key' }),
    '',
  );
});
