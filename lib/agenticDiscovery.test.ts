import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

test('public/llms.txt follows llms.txt specification and Lighthouse recommendations', () => {
  const llmsPath = path.join(rootDir, 'public', 'llms.txt');
  const raw = fs.readFileSync(llmsPath, 'utf-8');

  assert.equal(raw.startsWith('\uFEFF'), false, 'llms.txt must not start with UTF-8 BOM');
  assert.ok(raw.trim().length >= 50, 'llms.txt must exceed 50 characters');
  assert.match(raw, /^# BotVex API\b/m, 'llms.txt must include an H1 header');
  assert.match(raw, /^> .+/m, 'llms.txt must include a blockquote summary');
  assert.match(raw, /\[[^\]]+\]\(https:\/\/www\.botvexapi\.com\/[^)]+\)/, 'llms.txt must contain canonical Markdown links');
  assert.doesNotMatch(raw, /<!doctype html>|<html/i, 'llms.txt must never contain HTML fallback markup');
});

test('public/.well-known/ard.json conforms to ARD manifest schema rules', () => {
  const ardPath = path.join(rootDir, 'public', '.well-known', 'ard.json');
  const parsed = JSON.parse(fs.readFileSync(ardPath, 'utf-8')) as {
    specVersion?: string;
    host?: { displayName?: string; url?: string };
    entries?: Array<{
      identifier?: string;
      displayName?: string;
      description?: string;
      type?: string;
      url?: string;
      data?: unknown;
      representativeQueries?: string[];
      trustManifest?: { identity?: string; identityType?: string };
    }>;
  };

  assert.equal(parsed.specVersion, '1.0');
  assert.equal(parsed.host?.url, 'https://www.botvexapi.com');
  assert.ok(Array.isArray(parsed.entries) && parsed.entries.length >= 1, 'entries must be a non-empty array');

  for (const entry of parsed.entries) {
    assert.match(entry.identifier || '', /^urn:air:www\.botvexapi\.com:[a-z0-9-]+:[a-z0-9-]+$/);
    assert.ok(typeof entry.displayName === 'string' && entry.displayName.length > 0);
    assert.ok(typeof entry.type === 'string' && /^[a-z0-9.-]+\/[a-z0-9.+_-]+/i.test(entry.type));
    const hasUrl = typeof entry.url === 'string' && entry.url.startsWith('https://');
    const hasData = entry.data !== undefined && entry.data !== null;
    assert.equal(hasUrl !== hasData, true, 'each ARD entry must specify either url or inline data, never both');
    assert.ok(
      Array.isArray(entry.representativeQueries) && entry.representativeQueries.length >= 2,
      'each ARD entry should include representativeQueries',
    );
  }
});
