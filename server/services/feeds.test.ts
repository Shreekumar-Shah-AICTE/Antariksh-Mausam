/** Live-feed fallbacks: NOAA per feed, INTERMAGNET per day, and the snapshot that results. */
import { describe, expect, it } from 'vitest';
import { FEED_URLS } from '../../shared/config/sources.js';
import { fail, ok, type Result } from '../../shared/contracts/result.js';
import { Snapshot } from '../../shared/contracts/snapshot.js';
import { RECORDED_READINGS } from '../../shared/data/recorded.js';
import type { JsonReader } from '../adapters/fetch.js';
import { noaaFeed } from '../adapters/noaa.js';
import { recordedFeed, recordedMagnetometer } from '../adapters/recorded.js';
import { noCache } from '../decorators/cached.js';
import type { MagnetometerDay } from '../../shared/contracts/magnetometer.js';
import type { MagnetometerFeed } from '../ports/index.js';
import { quietLog } from '../test/fakes.js';
import { daysBefore, indiaService } from './india.js';
import { snapshotService } from './snapshot.js';

const NOW = Date.parse('2026-12-09T14:00:00Z');
const MINUTES = 1_440;

/** A complete one-minute day at Hyderabad with a gentle daily wave. */
function fullDay(date: string): MagnetometerDay {
  const start = Date.parse(`${date}T00:00:00Z`);
  return {
    datetime: Array.from({ length: MINUTES }, (_, i) => new Date(start + i * 60_000).toISOString()),
    '@info': { iaga_code: 'HYB', station_name: 'Hyderabad', latitude: 17.4, longitude: 78.6 },
    H: Array.from({ length: MINUTES }, (_, i) => 39_900 + 20 * Math.sin((i / MINUTES) * 2 * Math.PI)),
  };
}
const clock = { now: () => NOW };

describe('NOAA feed', () => {
  it('replaces only the feeds that fail, and names them', async () => {
    const byUrl = new Map<string, unknown>(
      Object.entries(FEED_URLS).map(([key, url]) => [url, RECORDED_READINGS[key as keyof typeof RECORDED_READINGS]]),
    );
    const read: JsonReader = <T>(url: string): Promise<Result<T>> =>
      Promise.resolve(url === FEED_URLS.wind ? fail('upstream', '500') : ok(byUrl.get(url) as T));
    const result = await noaaFeed(read, RECORDED_READINGS, quietLog).read();
    expect(result.ok && result.value.recorded).toEqual(['wind']);
  });
});

describe('snapshot service', () => {
  it('builds a valid snapshot from the recorded feed', async () => {
    const result = await snapshotService({ feed: recordedFeed, cache: noCache, clock })();
    expect(result.ok && Snapshot.safeParse(result.value).success).toBe(true);
    expect(result.ok && result.value.recorded.length).toBeGreaterThan(0);
  });
});

describe('India service', () => {
  it('uses yesterday when it is complete', async () => {
    const asked: string[] = [];
    const live: MagnetometerFeed = {
      day: (_, date) => {
        asked.push(date);
        return Promise.resolve(ok(fullDay(date)));
      },
    };
    const result = await indiaService({ live, recorded: recordedMagnetometer, cache: noCache, clock, log: quietLog })();
    expect(asked).toEqual(['2026-12-08']);
    expect(result.ok && result.value.recorded).toBe(false);
  });

  it('falls back to the recorded day when both recent days are missing', async () => {
    const live: MagnetometerFeed = { day: () => Promise.resolve(fail('upstream', 'down')) };
    const result = await indiaService({ live, recorded: recordedMagnetometer, cache: noCache, clock, log: quietLog })();
    expect(result.ok && result.value.recorded).toBe(true);
  });

  it('counts days back in UTC', () => {
    expect(daysBefore(NOW, 1)).toBe('2026-12-08');
    expect(daysBefore(Date.parse('2026-01-01T03:00:00Z'), 1)).toBe('2025-12-31');
  });
});
