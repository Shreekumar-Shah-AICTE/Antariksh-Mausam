/** JSON and audio responses with safe headers, and the one error envelope every route uses. */
import type { ErrorCode } from '../../shared/contracts/result.js';

export const STATUS = {
  ok: 200,
  badRequest: 400,
  forbidden: 403,
  notFound: 404,
  methodNotAllowed: 405,
  tooLarge: 413,
  unsupportedType: 415,
  tooMany: 429,
  badGateway: 502,
  unavailable: 503,
  timeout: 504,
} as const;

export type HeaderMap = Readonly<Record<string, string>>;

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
} as const;

/** The HTTP status for each error code. */
export const STATUS_FOR: Readonly<Record<ErrorCode, number>> = {
  timeout: STATUS.timeout,
  upstream: STATUS.badGateway,
  schema: STATUS.badGateway,
  'too-large': STATUS.tooLarge,
  'not-found': STATUS.notFound,
  'rate-limited': STATUS.tooMany,
  unavailable: STATUS.unavailable,
  'invalid-input': STATUS.badRequest,
  guard: STATUS.badGateway,
};

export function json(body: unknown, status: number, headers: HeaderMap = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

/** `{ ok: true, data }` with status 200. */
export const success = (data: unknown, headers: HeaderMap = {}): Response => json({ ok: true, data }, STATUS.ok, headers);

/** `{ ok: false, error: { code, message } }`; the message is short and never echoes input. */
export function failure(code: ErrorCode, message: string, headers: HeaderMap = {}): Response {
  return json({ ok: false, error: { code, message } }, STATUS_FOR[code], headers);
}

/** A refusal with a specific HTTP status (405, 415, 403) and the matching error code. */
export function refusal(status: number, message: string, headers: HeaderMap = {}): Response {
  return json({ ok: false, error: { code: 'invalid-input', message } }, status, headers);
}

/** WAV audio that is never cached by shared caches or sniffed. */
export function audio(wav: Uint8Array, headers: HeaderMap = {}): Response {
  return new Response(new Blob([wav], { type: 'audio/wav' }), {
    status: STATUS.ok,
    headers: { ...BASE_HEADERS, 'Content-Type': 'audio/wav', ...headers },
  });
}
