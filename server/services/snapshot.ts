/** The dashboard snapshot: NOAA readings (live, else recorded) built into facts, cached for a minute. */
import { CACHE_SECONDS } from '../../shared/config/timing.js';
import { ok, type Result } from '../../shared/contracts/result.js';
import { Snapshot } from '../../shared/contracts/snapshot.js';
import { buildSnapshot } from '../../shared/domain/snapshot.js';
import { cached } from '../decorators/cached.js';
import type { Cache, Clock, SpaceWeatherFeed } from '../ports/index.js';

export interface SnapshotDeps {
  readonly feed: SpaceWeatherFeed;
  readonly cache: Cache;
  readonly clock: Clock;
}

/** A loader for the current snapshot. */
export function snapshotService(deps: SnapshotDeps): () => Promise<Result<Snapshot>> {
  const load = async (): Promise<Result<Snapshot>> => {
    const read = await deps.feed.read();
    if (!read.ok) return read;
    const now = new Date(deps.clock.now()).toISOString();
    return ok(buildSnapshot(read.value.readings, read.value.recorded, now));
  };
  return cached(load, deps.cache, { key: 'snapshot:v1', ttlSeconds: CACHE_SECONDS.snapshot, schema: Snapshot });
}
