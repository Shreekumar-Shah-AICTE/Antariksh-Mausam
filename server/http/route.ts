/**
 * The request boundary. Every API route is built here: method, media type, size cap and origin
 * checks, one capped body read, schema-checked input, shared rate limits, then the route's work,
 * whose answer is checked against its output schema before it is sent.
 */
import type { z } from 'zod';
import { decodeJson } from '../../shared/contracts/json.js';
import type { Result } from '../../shared/contracts/result.js';
import type { LimitPolicy, Logger, RateLimiter } from '../ports/index.js';
import { checkGet, checkPost, clientKey, readCapped } from './guard.js';
import { audio, failure, success, type HeaderMap } from './respond.js';

/** A cached answer may be served this many times its max age while a fresh one is fetched. */
const STALE_FACTOR = 5;

/** Shared limits for a route; null means the store is not configured and the route is off. */
export interface Limits {
  readonly limiter: RateLimiter | null;
  readonly salt: string | null;
  readonly policy: LimitPolicy;
}

export interface PostSpec<I> {
  readonly name: string;
  readonly input: z.ZodType<I>;
  readonly maxBytes: number;
  readonly limits: Limits;
  readonly log: Logger;
}

/** Runs the checks in order; the first failure is the response. */
async function admit<I>(request: Request, spec: PostSpec<I>): Promise<{ ok: true; input: I } | { ok: false; response: Response }> {
  const refused = checkPost(request, spec.maxBytes);
  if (refused !== null) return { ok: false, response: refused };
  const body = await readCapped(request, spec.maxBytes);
  if (body === null) return { ok: false, response: failure('too-large', 'Request too large.') };
  const input = decodeJson(body, spec.input);
  if (!input.ok) return { ok: false, response: failure('invalid-input', 'Invalid input.') };
  const { limiter, salt, policy } = spec.limits;
  if (limiter === null || salt === null) return { ok: false, response: failure('unavailable', 'This feature is not configured.') };
  const decision = await limiter.check(clientKey(request, salt), policy);
  if (!decision.allowed) {
    spec.log.warn('rate-limited', { route: spec.name, reason: decision.reason });
    const code = decision.reason === 'unavailable' ? 'unavailable' : 'rate-limited';
    return {
      ok: false,
      response: failure(code, 'Too many requests. Try again soon.', { 'Retry-After': String(decision.retryAfterSeconds) }),
    };
  }
  return { ok: true, input: input.value };
}

/** A POST route answering JSON. */
export function jsonRoute<I, O>(spec: PostSpec<I> & { output: z.ZodType<O>; run: (input: I) => Promise<Result<O>> }) {
  return async (request: Request): Promise<Response> => {
    const admitted = await admit(request, spec);
    if (!admitted.ok) return admitted.response;
    const result = await spec.run(admitted.input);
    if (!result.ok) return failure(result.error.code, 'The request could not be completed.');
    const checked = spec.output.safeParse(result.value);
    return checked.success ? success(checked.data) : failure('schema', 'The answer failed its checks.');
  };
}

/** A POST route answering WAV audio. */
export function audioRoute<I>(spec: PostSpec<I> & { run: (input: I) => Promise<Result<Uint8Array>> }) {
  return async (request: Request): Promise<Response> => {
    const admitted = await admit(request, spec);
    if (!admitted.ok) return admitted.response;
    const result = await spec.run(admitted.input);
    return result.ok ? audio(result.value) : failure(result.error.code, 'Speech is not available right now.');
  };
}

/** A GET route answering JSON that shared caches (the Vercel CDN) may keep for `cacheSeconds`. */
export function getRoute<O>(spec: { output: z.ZodType<O>; cacheSeconds: number; run: () => Promise<Result<O>> }) {
  return async (request: Request): Promise<Response> => {
    const refused = checkGet(request);
    if (refused !== null) return refused;
    const result = await spec.run();
    if (!result.ok) return failure(result.error.code, 'Data is not available right now.');
    const checked = spec.output.safeParse(result.value);
    const cache: HeaderMap = {
      'Cache-Control': `public, max-age=0, s-maxage=${String(spec.cacheSeconds)}, stale-while-revalidate=${String(spec.cacheSeconds * STALE_FACTOR)}`,
    };
    return checked.success ? success(checked.data, cache) : failure('schema', 'The data failed its checks.');
  };
}
