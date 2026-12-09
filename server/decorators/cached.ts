/**
 * The cache decorator: wraps any loader that returns a Result. A hit is decoded through the same
 * schema as fresh data; a miss, a broken entry or a store error just runs the loader.
 */
import { createHash } from 'node:crypto';
import type { z } from 'zod';
import { decodeJson } from '../../shared/contracts/json.js';
import type { Result } from '../../shared/contracts/result.js';
import type { Cache } from '../ports/index.js';

export interface CachePlan<T> {
  readonly key: string;
  readonly ttlSeconds: number;
  readonly schema: z.ZodType<T>;
  /** Which successful values are worth keeping (default: all). */
  readonly keep?: (value: T) => boolean;
}

/** `load` with a read-through cache in front. Only successful results are stored. */
export function cached<T>(load: () => Promise<Result<T>>, cache: Cache, plan: CachePlan<T>): () => Promise<Result<T>> {
  return async () => {
    const hit = await cache.get(plan.key);
    if (hit !== null) {
      const decoded = decodeJson(hit, plan.schema);
      if (decoded.ok) return decoded;
    }
    const fresh = await load();
    if (fresh.ok && (plan.keep?.(fresh.value) ?? true)) await cache.set(plan.key, JSON.stringify(fresh.value), plan.ttlSeconds);
    return fresh;
  };
}

/**
 * A per-input cache for AI answers: the key is a hash of the request and the data it was answered
 * from, so everyone asking the same starter question about the same snapshot shares one model call.
 */
export function cachedByInput<I, T>(
  run: (input: I) => Promise<Result<T>>,
  cache: Cache,
  plan: Omit<CachePlan<T>, 'key'> & { readonly prefix: string; readonly keyOf: (input: I) => string },
): (input: I) => Promise<Result<T>> {
  return (input) => {
    const key = `${plan.prefix}:${createHash('sha256').update(plan.keyOf(input)).digest('base64url')}`;
    return cached(() => run(input), cache, { ...plan, key })();
  };
}

/** A cache that stores nothing: used when no Redis store is configured. */
export const noCache: Cache = {
  get: () => Promise.resolve(null),
  set: () => Promise.resolve(),
};
