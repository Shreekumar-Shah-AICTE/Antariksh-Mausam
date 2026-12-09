/** A fake /api for component tests: each path answers from a handler, anything else fails like a network error. */
import { vi } from 'vitest';

type Handler = (body: unknown) => unknown;

export function fakeApi(handlers: Readonly<Record<string, Handler>> = {}) {
  const calls: { path: string; body: unknown }[] = [];
  const fetchFn = vi.fn((path: string, init?: RequestInit) => {
    const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : null;
    calls.push({ path, body });
    const handler = handlers[path];
    if (handler === undefined) return Promise.reject(new TypeError('offline'));
    const answer = handler(body);
    if (answer instanceof Response) return Promise.resolve(answer);
    return Promise.resolve(new Response(JSON.stringify({ ok: true, data: answer }), { headers: { 'content-type': 'application/json' } }));
  });
  vi.stubGlobal('fetch', fetchFn);
  return calls;
}
