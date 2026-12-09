/** Checks that run before any input is parsed or any store is touched, and the capped body read. */
import { createHash } from 'node:crypto';
import { STATUS, refusal } from './respond.js';

const CLIENT_KEY_LENGTH = 32;

function sameHost(origin: string, url: string): boolean {
  try {
    return new URL(origin).host === new URL(url).host;
  } catch {
    return false;
  }
}

/** POST, JSON, under the size cap and from our own origin; else the refusal response. O(1). */
export function checkPost(request: Request, maxBytes: number): Response | null {
  if (request.method !== 'POST') return refusal(STATUS.methodNotAllowed, 'Use POST.', { Allow: 'POST' });
  const type = request.headers.get('content-type') ?? '';
  if (!type.toLowerCase().startsWith('application/json')) return refusal(STATUS.unsupportedType, 'Send JSON.');
  if (Number(request.headers.get('content-length') ?? '0') > maxBytes) return refusal(STATUS.tooLarge, 'Request too large.');
  const origin = request.headers.get('origin');
  if (origin === null || !sameHost(origin, request.url)) return refusal(STATUS.forbidden, 'Cross-site requests are not allowed.');
  return null;
}

/** GET (or HEAD) only. O(1). */
export function checkGet(request: Request): Response | null {
  return request.method === 'GET' || request.method === 'HEAD'
    ? null
    : refusal(STATUS.methodNotAllowed, 'Use GET.', { Allow: 'GET, HEAD' });
}

/**
 * The body as text, read as a stream that stops once it passes `maxBytes`, so a missing or false
 * Content-Length can't make the function buffer a huge body. Null when too large. O(n).
 */
export async function readCapped(request: Request, maxBytes: number): Promise<string | null> {
  if (request.body === null) return '';
  const reader: ReadableStreamDefaultReader<Uint8Array> = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(part.value, { stream: true });
  }
  return text + decoder.decode();
}

/** A salted hash of the client IP, so the limiter never stores raw addresses. Vercel's edge sets the headers. */
export function clientKey(request: Request, salt: string): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = request.headers.get('x-real-ip') ?? forwarded ?? 'unknown';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, CLIENT_KEY_LENGTH);
}
