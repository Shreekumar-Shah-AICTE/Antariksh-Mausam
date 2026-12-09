/**
 * The cache decorator: wraps any loader that returns a Result. A hit is decoded through the same
 * schema as fresh data; a miss, a broken entry or a store error just runs the loader.
 */
import type { z } from 'zod';
import { decodeJson } from '../../shared/contracts/json.js';
import type { Result } from '../../shared/contracts/result.js';
import type { Cache } from '../ports/index.js';

export interface CachePlan<T> {
  readonly key: string;
  readonly ttlSeconds: number;
  readonly schema: z.ZodType<T>;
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
    if (fresh.ok) await cache.set(plan.key, JSON.stringify(fresh.value), plan.ttlSeconds);
    return fresh;
  };
}

/** A cache that stores nothing: used when no Redis store is configured. */
export const noCache: Cache = {
  get: () => Promise.resolve(null),
  set: () => Promise.resolve(),
};
