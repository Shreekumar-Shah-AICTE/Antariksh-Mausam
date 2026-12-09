/**
 * Browser side of the API. Every answer is checked again with the same schemas the server uses;
 * any failure becomes a reason the UI can act on (usually: use the built-in fallback). Never throws.
 */
import type { z } from 'zod';
import { envelope } from '../../shared/contracts/envelope.js';
import { decodeJson } from '../../shared/contracts/json.js';

export type ApiFailure = 'offline' | 'limited' | 'unavailable' | 'rejected' | 'invalid' | 'timeout' | 'aborted';

export type ApiResult<T> = { readonly ok: true; readonly data: T } | { readonly ok: false; readonly reason: ApiFailure };

const HTTP = { tooMany: 429, unavailable: 503 } as const;

const reasonFor = (status: number): ApiFailure => {
  if (status === HTTP.tooMany) return 'limited';
  return status === HTTP.unavailable ? 'unavailable' : 'rejected';
};

/** Why a request that never produced a response failed. */
const lostReason = (signal: AbortSignal, timeout: AbortSignal): ApiFailure => {
  if (signal.aborted) return 'aborted';
  return timeout.aborted ? 'timeout' : 'offline';
};

interface Call {
  readonly path: string;
  readonly body?: unknown;
  readonly signal: AbortSignal;
  readonly timeoutMs: number;
}

/** One fetch with a time limit; gives the Response or a failure reason. */
async function send(call: Call): Promise<ApiResult<Response>> {
  const timeout = AbortSignal.timeout(call.timeoutMs);
  const init: RequestInit =
    call.body === undefined
      ? { method: 'GET' }
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(call.body) };
  try {
    const response = await fetch(call.path, { ...init, signal: AbortSignal.any([call.signal, timeout]) });
    return response.ok ? { ok: true, data: response } : { ok: false, reason: reasonFor(response.status) };
  } catch {
    return { ok: false, reason: lostReason(call.signal, timeout) };
  }
}

/** Calls a JSON route and checks the `{ ok, data }` envelope with `schema`. O(n) in the body size. */
export async function callJson<T>(call: Call, schema: z.ZodType<T>): Promise<ApiResult<T>> {
  const sent = await send(call);
  if (!sent.ok) return sent;
  let text: string;
  try {
    text = await sent.data.text();
  } catch {
    return { ok: false, reason: 'offline' };
  }
  const decoded = decodeJson(text, envelope(schema));
  if (!decoded.ok) return { ok: false, reason: 'invalid' };
  return decoded.value.ok ? { ok: true, data: decoded.value.data } : { ok: false, reason: 'rejected' };
}

/** Calls the speech route; the answer must be WAV audio. */
export async function callAudio(call: Call): Promise<ApiResult<Blob>> {
  const sent = await send(call);
  if (!sent.ok) return sent;
  if (sent.data.headers.get('content-type') !== 'audio/wav') return { ok: false, reason: 'invalid' };
  try {
    return { ok: true, data: await sent.data.blob() };
  } catch {
    return { ok: false, reason: 'offline' };
  }
}
