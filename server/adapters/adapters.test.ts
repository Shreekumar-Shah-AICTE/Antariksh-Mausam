import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { fail, ok } from '../../shared/contracts/result.js';
import { readEnv } from '../env.js';
import { cached, cachedByInput, noCache } from '../decorators/cached.js';
import type { Cache } from '../ports/index.js';
import { quietLog } from '../test/fakes.js';
import { firstSuccess, pairs } from './attempts.js';
import { jsonReader } from './fetch.js';
import { ginUrl } from './intermagnet.js';
import { asWav, isWav, pcmToWav, rateOf } from './wav.js';

describe('WAV', () => {
  it('wraps raw PCM in a 44-byte header with the right rate', () => {
    const wav = pcmToWav(new Uint8Array(480), 24_000);
    expect(wav.length).toBe(524);
    expect(isWav(wav)).toBe(true);
    expect(new DataView(wav.buffer).getUint32(24, true)).toBe(24_000);
    expect(rateOf('audio/L16;codec=pcm;rate=16000')).toBe(16_000);
    expect(rateOf('audio/L16')).toBe(24_000);
    expect(asWav(wav, 'audio/wav')).toBe(wav);
  });
});

describe('attempts', () => {
  const plan = { keys: ['k1', 'k2'], models: ['m1', 'm2'], timeoutMs: 2_000, budgetMs: 10_000, maxAttempts: 4 };

  it('tries the first model on each key, then the next model, up to the attempt cap', () => {
    expect(pairs(plan).map((p) => `${p.key}/${p.model}`)).toEqual(['k1/m1', 'k2/m1', 'k1/m2', 'k2/m2']);
    expect(pairs({ ...plan, maxAttempts: 2 })).toHaveLength(2);
  });

  it('returns the first success and stops', async () => {
    const tried: string[] = [];
    const result = await firstSuccess(
      plan,
      (key, model) => {
        tried.push(`${key}/${model}`);
        return model === 'm2' ? Promise.resolve('done') : Promise.reject(new Error('busy'));
      },
      { now: () => 0, log: quietLog, task: 'test' },
    );
    expect(result).toEqual(ok({ value: 'done', model: 'm2' }));
    expect(tried).toEqual(['k1/m1', 'k2/m1', 'k1/m2']);
  });
});

describe('safe fetch', () => {
  const schema = z.object({ kp: z.number() });
  const reply =
    (body: string, status = 200, type = 'application/json') =>
    () =>
      Promise.resolve(new Response(body, { status, headers: { 'content-type': type } }));

  it('parses and validates JSON', async () => {
    expect(await jsonReader(reply('{"kp":3}'))('https://x.test', schema, 1_000)).toEqual(ok({ kp: 3 }));
  });

  it.each([
    ['a bad status', reply('{}', 500)],
    ['bad JSON', reply('{')],
    ['the wrong shape', reply('{"kp":"high"}')],
    ['a network error', () => Promise.reject(new Error('offline'))],
  ])('fails cleanly on %s', async (_, fetchFn) => {
    const result = await jsonReader(fetchFn)('https://x.test', schema, 1_000);
    expect(result.ok).toBe(false);
  });
});

describe('cache decorator', () => {
  it('serves from cache, and stores only successes', async () => {
    const store = new Map<string, string>();
    const cache: Cache = {
      get: (key) => Promise.resolve(store.get(key) ?? null),
      set: (key, value) => {
        store.set(key, value);
        return Promise.resolve();
      },
    };
    let loads = 0;
    const plan = { key: 'k', ttlSeconds: 60, schema: z.number() };
    const load = cached(() => Promise.resolve(ok(++loads)), cache, plan);
    expect(await load()).toEqual(ok(1));
    expect(await load()).toEqual(ok(1));
    const failing = cached(() => Promise.resolve(fail('upstream', 'x')), cache, { ...plan, key: 'f' });
    await failing();
    expect(store.has('f')).toBe(false);
    expect(await noCache.get('k')).toBeNull();
  });
});

describe('per-input answer cache', () => {
  it('shares one call per distinct input, and skips values not worth keeping', async () => {
    const store = new Map<string, string>();
    const cache: Cache = {
      get: (key) => Promise.resolve(store.get(key) ?? null),
      set: (key, value) => {
        store.set(key, value);
        return Promise.resolve();
      },
    };
    const calls: string[] = [];
    const run = (question: string) => {
      calls.push(question);
      return Promise.resolve(ok({ text: question, by: question === 'fallback' ? 'rules' : 'gemini' }));
    };
    const schema = z.object({ text: z.string(), by: z.string() });
    const ask = cachedByInput(run, cache, { prefix: 'chat', ttlSeconds: 60, schema, keyOf: (q) => q, keep: (v) => v.by === 'gemini' });
    await ask('kp?');
    await ask('kp?');
    await ask('aurora?');
    await ask('fallback');
    await ask('fallback');
    expect(calls).toEqual(['kp?', 'aurora?', 'fallback', 'fallback']);
    expect([...store.keys()].every((key) => /^chat:[\w-]{43}$/u.test(key))).toBe(true);
  });
});

describe('env', () => {
  it('reads keys, falls back to default models and drops unsafe model ids', () => {
    const env = readEnv({
      GEMINI_API_KEY: 'a',
      GEMINI_TEXT_MODELS: 'good-model, bad model;rm -rf',
      KV_REST_API_URL: 'https://r',
      KV_REST_API_TOKEN: 't',
    });
    expect(env.geminiKeys).toEqual(['a']);
    expect(env.textModels).toEqual(['good-model']);
    expect(env.redis).toEqual({ url: 'https://r', token: 't' });
    expect(env.salt).toBeNull();
    expect(readEnv({}).dataMode).toBe('live');
  });

  it('builds INTERMAGNET URLs for a station and day', () => {
    expect(ginUrl('HYB', '2026-12-08')).toContain('HYB');
  });
});
