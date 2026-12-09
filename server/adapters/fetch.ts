/**
 * The one way the server reads an upstream service: a timeout, a size cap, a JSON parse and a
 * schema check, with every failure returned as a typed error. No other file calls fetch.
 */
import type { z } from 'zod';
import { LIMITS } from '../../shared/config/limits.js';
import { decodeJson } from '../../shared/contracts/json.js';
import { fail, type Result } from '../../shared/contracts/result.js';

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export interface FetchOptions {
  readonly timeoutMs: number;
  readonly fetchFn?: FetchFn;
  readonly maxBytes?: number;
}

/** A JSON reader bound to one fetch implementation, so adapters can be tested with a fake. */
export type JsonReader = <T>(url: string, schema: z.ZodType<T>, timeoutMs: number) => Promise<Result<T>>;

async function readText(response: Response, maxBytes: number): Promise<string | null> {
  const declared = Number(response.headers.get('content-length') ?? '0');
  if (declared > maxBytes) return null;
  const text = await response.text();
  return text.length > maxBytes ? null : text;
}

/** GETs `url` and checks the JSON body against `schema`. O(n) in the body size. */
export async function safeFetch<T>(url: string, schema: z.ZodType<T>, options: FetchOptions): Promise<Result<T>> {
  const fetchFn = options.fetchFn ?? fetch;
  const signal = AbortSignal.timeout(options.timeoutMs);
  let response: Response;
  try {
    response = await fetchFn(url, { signal, headers: { accept: 'application/json' }, redirect: 'follow' });
  } catch {
    return fail(signal.aborted ? 'timeout' : 'upstream', `fetch failed: ${new URL(url).host}`);
  }
  if (!response.ok) return fail('upstream', `status ${String(response.status)}: ${new URL(url).host}`);
  const text = await readText(response, options.maxBytes ?? LIMITS.maxUpstreamBytes).catch(() => null);
  if (text === null) return fail('too-large', `body too large or unreadable: ${new URL(url).host}`);
  return decodeJson(text, schema);
}

/** A JsonReader over the given fetch (the global one by default). */
export function jsonReader(fetchFn?: FetchFn): JsonReader {
  return (url, schema, timeoutMs) => safeFetch(url, schema, fetchFn === undefined ? { timeoutMs } : { timeoutMs, fetchFn });
}
