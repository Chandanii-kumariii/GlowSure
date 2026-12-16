interface BucketEntry {
  timestamps: number[];
}

declare global {
  var __glowsureRateLimitStore: Map<string, BucketEntry> | undefined;
}

const store: Map<string, BucketEntry> =
  globalThis.__glowsureRateLimitStore ?? new Map<string, BucketEntry>();

if (!globalThis.__glowsureRateLimitStore) {
  globalThis.__glowsureRateLimitStore = store;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window per-IP rate limiter (default: 30 requests per 60 seconds).
 */
export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000,
  nowMs = Date.now()
): RateLimitResult {
  const cutoff = nowMs - windowMs;
  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    store.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      limit,
      retryAfterSeconds,
    };
  }

  entry.timestamps.push(nowMs);
  store.set(key, entry);

  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.timestamps.length),
    limit,
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitForTests(): void {
  store.clear();
}
