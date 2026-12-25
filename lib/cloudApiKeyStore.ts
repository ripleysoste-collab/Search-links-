import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';

export const CLOUD_API_KEY_PREFIX = 'sl_cloud_';

interface CloudApiKeyEntry {
  userId: string;
  email: string;
  apiKey: string;
  keyHash: string;
  keyPrefix: string;
  rotatedAt: string;
}

export interface CloudApiKeySummary {
  apiKey: string;
  keyPrefix: string;
  rotatedAt: string;
}

// Step 1 pre-SQL store: keeps admin Cloud API keys purely in memory until
// final plan limits and the persistent SQL migration are approved in Step 2.
const keysByUserId = new Map<string, CloudApiKeyEntry>();

export function generateCloudApiKey(): string {
  return `${CLOUD_API_KEY_PREFIX}${crypto.randomBytes(24).toString('hex')}`;
}

export function hashCloudApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey.trim(), 'utf8').digest('hex');
}

export function buildCloudApiKeyPrefix(rawKey: string): string {
  const clean = rawKey.trim();
  if (clean.length <= 18) return clean;
  return `${clean.slice(0, 15)}…${clean.slice(-4)}`;
}

export function getOrCreateCloudApiKey(
  userId: string,
  email: string,
  now: Date = new Date(),
): CloudApiKeySummary {
  const existing = keysByUserId.get(userId);
  if (existing) {
    if (email && existing.email !== email) {
      existing.email = email;
    }
    return {
      apiKey: existing.apiKey,
      keyPrefix: existing.keyPrefix,
      rotatedAt: existing.rotatedAt,
    };
  }
  return rotateCloudApiKey(userId, email, now);
}

export function rotateCloudApiKey(
  userId: string,
  email: string,
  now: Date = new Date(),
): CloudApiKeySummary {
  const apiKey = generateCloudApiKey();
  const entry: CloudApiKeyEntry = {
    userId,
    email,
    apiKey,
    keyHash: hashCloudApiKey(apiKey),
    keyPrefix: buildCloudApiKeyPrefix(apiKey),
    rotatedAt: now.toISOString(),
  };
  keysByUserId.set(userId, entry);
  return {
    apiKey: entry.apiKey,
    keyPrefix: entry.keyPrefix,
    rotatedAt: entry.rotatedAt,
  };
}

export function extractCloudApiKeyFromHeaders(
  headers: IncomingHttpHeaders,
): string {
  const rawHeader = headers['x-cloud-api-key'];
  const cloudHeader = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '')
    .toString()
    .trim();
  if (cloudHeader.startsWith(CLOUD_API_KEY_PREFIX)) {
    return cloudHeader;
  }

  const rawAuth = headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith(CLOUD_API_KEY_PREFIX)) {
      return token;
    }
  }
  return '';
}

export function verifyCloudApiKey(
  rawKey: string,
): { userId: string; email: string } | null {
  const clean = String(rawKey || '').trim();
  if (!clean.startsWith(CLOUD_API_KEY_PREFIX)) return null;
  const providedHashBuf = Buffer.from(hashCloudApiKey(clean), 'hex');

  for (const entry of keysByUserId.values()) {
    const storedHashBuf = Buffer.from(entry.keyHash, 'hex');
    if (
      storedHashBuf.byteLength === providedHashBuf.byteLength &&
      crypto.timingSafeEqual(storedHashBuf, providedHashBuf)
    ) {
      return { userId: entry.userId, email: entry.email };
    }
  }
  return null;
}

export function clearCloudApiKeyStoreForTests(): void {
  keysByUserId.clear();
}
