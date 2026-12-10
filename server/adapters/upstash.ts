/**
 * Upstash Redis: the shared cache and the shared rate limits. Limits are counted in Redis by
 * every function instance together; a store error or timeout refuses the request (fails closed).
 */
import { Ratelimit } from '@upstash/ratelimit';
import type { Redis } from '@upstash/redis';
import { TIMING } from '../../shared/config/timing.js';
import type { Cache, LimitDecision, LimitPolicy, Logger, RateLimiter } from '../ports/index.js';

export const KEY_PREFIX = 'antariksh';

/** Resolves to null if `promise` takes longer than `ms`. */
export function within<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) =>
      setTimeout(() => {
        resolve(null);
      }, ms),
    ),
  ]);
}

/** The two Redis calls the cache needs, so tests can pass a small fake. */
export type KeyValueStore = Pick<Redis, 'get' | 'set'>;

/** Needs a client made with `automaticDeserialization: false`, so values come back as text. */
export function redisCache(redis: KeyValueStore, log: Logger): Cache {
  return {
    async get(key) {
      try {
        const value: unknown = await within(redis.get(`${KEY_PREFIX}:${key}`), TIMING.storeTimeoutMs);
        return typeof value === 'string' ? value : null;
      } catch {
        log.warn('cache-read-error');
        return null;
      }
    },
    async set(key, value, ttlSeconds) {
      try {
        await within(redis.set(`${KEY_PREFIX}:${key}`, value, { ex: ttlSeconds }), TIMING.storeTimeoutMs);
      } catch {
        log.warn('cache-write-error');
      }
    },
  };
}

const REFUSED: LimitDecision = { allowed: false, reason: 'unavailable', retryAfterSeconds: 30 };
const SECONDS_PER_DAY = 86_400;
const MS = 1_000;

/** Ratelimit's window string, e.g. "60 s". */
export type RateWindow = `${number} s`;

function isWindow(value: string): value is RateWindow {
  return /^[1-9]\d* s$/.test(value);
}

/** Builds Ratelimit's window string in one place and refuses anything that is not a positive whole number of seconds. */
export function windowOf(seconds: number): RateWindow {
  const value = `${String(seconds)} s`;
  if (!isWindow(value)) throw new RangeError(`Rate-limit window must be a positive whole number of seconds, got ${String(seconds)}`);
  return value;
}

interface LimiterPair {
  readonly client: Ratelimit;
  readonly daily: Ratelimit;
}

/** Builds the per-client sliding window and the app-wide daily window for one policy. */
function limiterPair(redis: Redis, policy: LimitPolicy): LimiterPair {
  const base = { redis, analytics: false, ephemeralCache: false as const, timeout: TIMING.storeTimeoutMs };
  return {
    client: new Ratelimit({
      ...base,
      prefix: `${KEY_PREFIX}:rl:${policy.name}`,
      limiter: Ratelimit.slidingWindow(policy.perClient, windowOf(policy.windowSeconds)),
    }),
    daily: new Ratelimit({
      ...base,
      prefix: `${KEY_PREFIX}:day:${policy.name}`,
      limiter: Ratelimit.fixedWindow(policy.dailyTotal, windowOf(SECONDS_PER_DAY)),
    }),
  };
}

/** A per-client sliding window and a whole-app daily ceiling for each policy. */
export function redisLimiter(redis: Redis, log: Logger, now: () => number): RateLimiter {
  const made = new Map<string, LimiterPair>();
  const limitersFor = (policy: LimitPolicy): LimiterPair => {
    const pair = made.get(policy.name) ?? limiterPair(redis, policy);
    made.set(policy.name, pair);
    return pair;
  };
  return {
    async check(clientKey, policy) {
      const { client, daily } = limitersFor(policy);
      try {
        for (const [reason, limiter, key] of [
          ['client', client, clientKey],
          ['daily', daily, 'all'],
        ] as const) {
          const result = await limiter.limit(key);
          // Upstash reports its own timeout as a success; here it is a refusal.
          if (result.reason === 'timeout') return REFUSED;
          if (!result.success) return { allowed: false, reason, retryAfterSeconds: Math.max(1, Math.ceil((result.reset - now()) / MS)) };
        }
        return { allowed: true, reason: 'ok', retryAfterSeconds: 0 };
      } catch {
        log.warn('limiter-error', { policy: policy.name });
        return REFUSED;
      }
    },
  };
}
