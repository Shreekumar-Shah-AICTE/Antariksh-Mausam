/** The five routes end to end through compose(), with recorded data and fake models: every refusal path and the happy paths. */
import { describe, expect, it } from 'vitest';
import { ChatReply } from '../shared/contracts/assistant.js';
import { IndiaReport, Snapshot } from '../shared/contracts/snapshot.js';
import { RadioScript } from '../shared/contracts/speech.js';
import { compose } from './compose.js';
import { POLICIES, routes } from './routes.js';
import { countingLimiter, fakeSpeech, get, post, quietLog, recordedEnv, said, scriptedModel } from './test/fakes.js';

const chatBody = { messages: [{ role: 'user', text: 'Is space calm?' }], lang: 'en', level: 'kid' };
const build = (limiter = countingLimiter(), env = recordedEnv()) =>
  routes(compose(env, { limiter, log: quietLog, text: scriptedModel([said('Space is calm today.')]), speech: fakeSpeech }));

describe('GET routes', () => {
  it('serve the snapshot and India report with CDN caching', async () => {
    const api = build();
    const snapshot = await api.snapshot(get('/api/snapshot'));
    expect(snapshot.status).toBe(200);
    expect(snapshot.headers.get('cache-control')).toContain('s-maxage=');
    expect(Snapshot.safeParse(((await snapshot.json()) as { data: unknown }).data).success).toBe(true);
    const india = await api.india(get('/api/india'));
    expect(IndiaReport.safeParse(((await india.json()) as { data: unknown }).data).success).toBe(true);
  });

  it('refuse other methods', async () => {
    const response = await build().snapshot(new Request('https://antariksh.test/api/snapshot', { method: 'POST' }));
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET, HEAD');
  });
});

describe('POST routes', () => {
  it('answer a valid chat, radio and speak request', async () => {
    const api = build();
    const chat = await api.chat(post('/api/chat', chatBody));
    expect(chat.status).toBe(200);
    expect(ChatReply.safeParse(((await chat.json()) as { data: unknown }).data).success).toBe(true);
    const radio = await api.radio(post('/api/radio', { lang: 'gu', style: 'calm', level: 'kid' }));
    expect(RadioScript.safeParse(((await radio.json()) as { data: unknown }).data).success).toBe(true);
    const speak = await api.speak(post('/api/speak', { turns: [{ speaker: 'host', text: 'Namaste' }], lang: 'hi', style: 'radio' }));
    expect(speak.headers.get('content-type')).toBe('audio/wav');
  });

  it.each([
    ['GET', () => new Request('https://antariksh.test/api/chat'), 405],
    ['text/plain', () => post('/api/chat', chatBody, { 'content-type': 'text/plain' }), 415],
    ['an oversized Content-Length', () => post('/api/chat', chatBody, { 'content-length': '999999' }), 413],
    ['an oversized body with no length', () => post('/api/chat', { pad: 'x'.repeat(9000) }), 413],
    ['another origin', () => post('/api/chat', chatBody, { origin: 'https://evil.example' }), 403],
    [
      'no origin',
      () => new Request('https://antariksh.test/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' } }),
      403,
    ],
    ['bad JSON', () => post('/api/chat', '{"messages":'), 400],
    ['a schema miss', () => post('/api/chat', { ...chatBody, lang: 'fr' }), 400],
    ['the last turn from the model', () => post('/api/chat', { ...chatBody, messages: [{ role: 'model', text: 'hi' }] }), 400],
  ])('refuse %s', async (_, request, status) => {
    const limiter = countingLimiter();
    const response = await build(limiter).chat(request());
    expect(response.status).toBe(status);
    expect(limiter.calls).toBe(0); // refused before the store is touched
  });

  it('rate-limit with Retry-After', async () => {
    const api = build(countingLimiter(1));
    expect((await api.chat(post('/api/chat', chatBody))).status).toBe(200);
    const limited = await api.chat(post('/api/chat', chatBody));
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('42');
  });

  it('stay closed (503) without a limiter or salt', async () => {
    const noStore = routes(compose(recordedEnv(), { limiter: null, log: quietLog }));
    expect((await noStore.chat(post('/api/chat', chatBody))).status).toBe(503);
    const noSalt = build(countingLimiter(), recordedEnv({ RATE_LIMIT_SALT: 'short' }));
    expect((await noSalt.chat(post('/api/chat', chatBody))).status).toBe(503);
  });

  it('never echo internals in errors', async () => {
    const response = await build().chat(post('/api/chat', '{"messages":'));
    const body = JSON.stringify(await response.json());
    expect(body).not.toMatch(/stack|zod|SyntaxError|at \w+ \(/u);
  });
});

describe('rate-limit policies', () => {
  it('nest: a burst fits in a client day, and a client day is a small share of the whole app day', () => {
    for (const policy of Object.values(POLICIES)) {
      expect(policy.perClient).toBeLessThan(policy.perClientDaily);
      expect(policy.perClientDaily * 10).toBeLessThanOrEqual(policy.dailyTotal);
    }
  });
});
