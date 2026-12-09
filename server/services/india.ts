/**
 * The India lens: Hyderabad's most recent complete day. INTERMAGNET publishes Indian minute data
 * about a day late, so yesterday is tried first, then the day before, then the recorded day.
 */
import { CACHE_SECONDS } from '../../shared/config/timing.js';
import { MS_PER_HOUR } from '../../shared/config/physics.js';
import { ok, type Result } from '../../shared/contracts/result.js';
import { IndiaReport } from '../../shared/contracts/snapshot.js';
import { buildIndia } from '../../shared/domain/india.js';
import { horizontal } from '../../shared/domain/magnetometer.js';
import { RECORDED_INDIA_DAY } from '../../shared/data/recorded.js';
import { cached } from '../decorators/cached.js';
import type { Cache, Clock, Logger, MagnetometerFeed } from '../ports/index.js';

export interface IndiaDeps {
  readonly live: MagnetometerFeed;
  readonly recorded: MagnetometerFeed;
  readonly cache: Cache;
  readonly clock: Clock;
  readonly log: Logger;
}

/** A day counts when at least this share of its minutes has data. */
const MIN_COVERAGE = 0.8;
const MINUTES_PER_DAY = 1_440;
const HOURS_PER_DAY = 24;

/** "YYYY-MM-DD" is the first ten characters of an ISO timestamp. */
const ISO_DATE_LENGTH = 10;

/** UTC dates `back` days before `now`, as YYYY-MM-DD. */
export const daysBefore = (now: number, back: number): string =>
  new Date(now - back * HOURS_PER_DAY * MS_PER_HOUR).toISOString().slice(0, ISO_DATE_LENGTH);

export function indiaService(deps: IndiaDeps): () => Promise<Result<IndiaReport>> {
  const load = async (): Promise<Result<IndiaReport>> => {
    for (const back of [1, 2]) {
      const date = daysBefore(deps.clock.now(), back);
      const day = await deps.live.day('HYB', date);
      const filled = day.ok ? horizontal(day.value).filter((value) => value !== null).length : 0;
      if (day.ok && filled >= MINUTES_PER_DAY * MIN_COVERAGE) return ok(buildIndia(day.value, date, false));
      deps.log.warn('india-day-missing', { back, code: day.ok ? 'sparse' : day.error.code });
    }
    const recorded = await deps.recorded.day('HYB', RECORDED_INDIA_DAY);
    return recorded.ok ? ok(buildIndia(recorded.value, RECORDED_INDIA_DAY, true)) : recorded;
  };
  return cached(load, deps.cache, { key: 'india:v1', ttlSeconds: CACHE_SECONDS.india, schema: IndiaReport });
}
