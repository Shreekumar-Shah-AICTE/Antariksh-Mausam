/** The Redis cache and limiter with the Upstash clients replaced: prefixes, TTLs, refusals and failing closed. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quietLog } from '../test/fakes.js';

const limit = vi.fn();
vi.mock('@upstash/ratelimit', () => ({
  Ratelimit: Object.assign(
    class {
      limit = limit;
    },
    { slidingWindow: () => 'sliding', fixedWindow: () => 'fixed' },
  ),
}));

const { redisCache, redisLimiter, windowOf } = await import('./upstash.js');

const policy = { name: 'chat', perClient: 2, windowSeconds: 60, perClientDaily: 10, dailyTotal: 100 };
const NOW = 1_000_000;

beforeEach(() => {
  limit.mockReset();
});

describe('Redis cache', () => {
  it('prefixes keys, sets a TTL and treats errors as a miss', async () => {
    const set = vi.fn(() => Promise.resolve('OK'));
    const cache = redisCache({ get: () => Promise.resolve('v'), set } as never, quietLog);
    expect(await cache.get('k')).toBe('v');
    await cache.set('k', 'v', 60);
    expect(set).toHaveBeenCalledWith('antariksh:k', 'v', { ex: 60 });
    const broken = redisCache(
      { get: () => Promise.reject(new Error('down')), set: () => Promise.reject(new Error('down')) } as never,
      quietLog,
    );
    expect(await broken.get('k')).toBeNull();
    await expect(broken.set('k', 'v', 1)).resolves.toBeUndefined();
  });
});

describe('Redis limiter', () => {
  const limiter = () => redisLimiter({} as never, quietLog, () => NOW);

  it('allows when the burst, per-client daily and whole-app daily windows all allow', async () => {
    limit.mockResolvedValue({ success: true, reset: NOW });
    expect(await limiter().check('client', policy)).toEqual({ allowed: true, reason: 'ok', retryAfterSeconds: 0 });
    expect(limit.mock.calls).toEqual([['client'], ['client'], ['all']]);
  });

  it('stops a client at its own daily allowance before it touches the whole-app window', async () => {
    limit.mockResolvedValueOnce({ success: true, reset: NOW }).mockResolvedValueOnce({ success: false, reset: NOW + 3_600_000 });
    expect(await limiter().check('client', policy)).toEqual({ allowed: false, reason: 'client-daily', retryAfterSeconds: 3_600 });
    expect(limit).toHaveBeenCalledTimes(2);
  });

  it('refuses everyone once the whole-app daily ceiling is reached', async () => {
    limit
      .mockResolvedValueOnce({ success: true, reset: NOW })
      .mockResolvedValueOnce({ success: true, reset: NOW })
      .mockResolvedValueOnce({ success: false, reset: NOW + 1_000 });
    expect((await limiter().check('client', policy)).reason).toBe('daily');
  });

  it('refuses with the seconds until the window resets', async () => {
    limit.mockResolvedValueOnce({ success: false, reset: NOW + 12_300 });
    expect(await limiter().check('client', policy)).toEqual({ allowed: false, reason: 'client', retryAfterSeconds: 13 });
  });

  it('fails closed on a store timeout or error', async () => {
    limit.mockResolvedValueOnce({ success: true, reason: 'timeout', reset: NOW });
    expect((await limiter().check('client', policy)).reason).toBe('unavailable');
    limit.mockRejectedValueOnce(new Error('down'));
    expect((await limiter().check('client', policy)).allowed).toBe(false);
  });
});

describe('Rate-limit window', () => {
  it('formats whole seconds the way Ratelimit expects', () => {
    expect(windowOf(60)).toBe('60 s');
    expect(windowOf(86_400)).toBe('86400 s');
  });

  it('refuses zero, negative, fractional and non-finite windows', () => {
    for (const bad of [0, -5, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => windowOf(bad)).toThrow(RangeError);
    }
  });
});
