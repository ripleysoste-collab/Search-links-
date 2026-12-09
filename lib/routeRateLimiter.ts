import type { PlanTier } from './planLimits.ts';

interface WindowBucket {
  timestamps: number[];
  lastSeenAt: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, WindowBucket>();
  private readonly maxEntries: number;
  private readonly maxRetentionMs: number;

  constructor(maxEntries = 10_000, maxRetentionMs = 60 * 60 * 1000) {
    this.maxEntries = maxEntries;
    this.maxRetentionMs = maxRetentionMs;
  }

  consume(
    key: string,
    maxRequests: number,
    windowMs: number,
    now = Date.now(),
  ): RateLimitDecision {
    const cleanKey = key.trim();
    if (!cleanKey) {
      return { allowed: true, remaining: maxRequests, retryAfterSeconds: 0 };
    }

    const cutoff = now - windowMs;
    let bucket = this.buckets.get(cleanKey);
    if (!bucket) {
      if (this.buckets.size >= this.maxEntries) {
        this.prune(now);
        if (this.buckets.size >= this.maxEntries) {
          const oldestKey = this.buckets.keys().next().value;
          if (oldestKey) this.buckets.delete(oldestKey);
        }
      }
      bucket = { timestamps: [], lastSeenAt: now };
      this.buckets.set(cleanKey, bucket);
    }

    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);
    bucket.lastSeenAt = now;

    if (bucket.timestamps.length >= maxRequests) {
      const oldestInWindow = bucket.timestamps[0] ?? now;
      const retryMs = Math.max(1000, oldestInWindow + windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryMs / 1000),
      };
    }

    bucket.timestamps.push(now);
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - bucket.timestamps.length),
      retryAfterSeconds: 0,
    };
  }

  prune(now = Date.now()): void {
    const staleCutoff = now - this.maxRetentionMs;
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.lastSeenAt < staleCutoff || bucket.timestamps.length === 0) {
        this.buckets.delete(key);
      }
    }
  }
}

const generalApiLimiter = new SlidingWindowRateLimiter(15_000, 10 * 60 * 1000);
const imageProxyLimiter = new SlidingWindowRateLimiter(12_000, 10 * 60 * 1000);
const chatBurstLimiter = new SlidingWindowRateLimiter(8_000, 10 * 60 * 1000);
const extractBurstLimiter = new SlidingWindowRateLimiter(8_000, 10 * 60 * 1000);
const extractHourlyLimiter = new SlidingWindowRateLimiter(8_000, 2 * 60 * 60 * 1000);

const ONE_MINUTE_MS = 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

export function consumeGeneralApiRateLimit(clientIp: string): RateLimitDecision {
  return generalApiLimiter.consume(`ip:${clientIp}`, 240, ONE_MINUTE_MS);
}

export function consumeImageProxyRateLimit(clientIp: string): RateLimitDecision {
  return imageProxyLimiter.consume(`ip:${clientIp}`, 600, ONE_MINUTE_MS);
}

export function consumeChatBurstRateLimit(actorKey: string): RateLimitDecision {
  return chatBurstLimiter.consume(actorKey, 12, ONE_MINUTE_MS);
}

export function consumeExtractIpBurstLimit(clientIp: string): RateLimitDecision {
  return extractBurstLimiter.consume(`ip:${clientIp}`, 10, ONE_MINUTE_MS);
}

export function consumeExtractUserRateLimit(
  userId: string,
  planTier: PlanTier,
): RateLimitDecision {
  const burst = extractBurstLimiter.consume(`user:${userId}`, 8, ONE_MINUTE_MS);
  if (!burst.allowed) return burst;

  const hourlyLimit =
    planTier === 'pro_max'
      ? 200
      : planTier === 'pro'
        ? 120
        : planTier === 'plus_max'
          ? 90
          : planTier === 'plus'
            ? 60
            : 25;

  return extractHourlyLimiter.consume(`user:${userId}`, hourlyLimit, ONE_HOUR_MS);
}

export function pruneRouteRateLimiters(): void {
  const now = Date.now();
  generalApiLimiter.prune(now);
  imageProxyLimiter.prune(now);
  chatBurstLimiter.prune(now);
  extractBurstLimiter.prune(now);
  extractHourlyLimiter.prune(now);
}
