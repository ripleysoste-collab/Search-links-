import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEFAULT_FILE_BRANCH_DIR,
  formatFileSizeBytes,
  listFileBranchItems,
  resolveSafeFileBranchEntry,
} from './fileBranch.ts';

test('resolveSafeFileBranchEntry enforces static allowlist and blocks traversal', () => {
  const valid = resolveSafeFileBranchEntry('botvex-compress-lambda');
  assert.ok(valid);
  assert.equal(valid.entry.filename, 'botvex-compress-lambda.zip');
  assert.ok(valid.resolvedPath.startsWith(path.resolve(DEFAULT_FILE_BRANCH_DIR) + path.sep));

  assert.equal(resolveSafeFileBranchEntry('../server.ts'), null);
  assert.equal(resolveSafeFileBranchEntry('botvex-compress-lambda/../../etc/passwd'), null);
  assert.equal(resolveSafeFileBranchEntry('botvex-compress-lambda\0.zip'), null);
  assert.equal(resolveSafeFileBranchEntry('unknown-file-id'), null);
  assert.equal(resolveSafeFileBranchEntry(null), null);
});

test('formatFileSizeBytes formats bytes, KB, and MB clearly', () => {
  assert.equal(formatFileSizeBytes(0), '0 B');
  assert.equal(formatFileSizeBytes(512), '512 B');
  assert.equal(formatFileSizeBytes(2048), '2.0 KB');
  assert.equal(formatFileSizeBytes(8 * 1024 * 1024), '8.00 MB');
});

test('listFileBranchItems returns botvex-compress-lambda.zip with size under 10 MB', () => {
  const items = listFileBranchItems();
  assert.equal(items.length, 1);
  assert.equal(items[0].id, 'botvex-compress-lambda');
  assert.equal(items[0].filename, 'botvex-compress-lambda.zip');
  assert.ok(items[0].sizeBytes > 100_000);
  assert.ok(items[0].sizeBytes < 10 * 1024 * 1024);
  assert.match(items[0].sha256, /^[a-f0-9]{64}$/);
});
