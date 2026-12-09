/** Feeds that always answer with the recorded sample (shared/data/recorded.ts). */
import { ok } from '../../shared/contracts/result.js';
import { RECORDED_FEEDS, RECORDED_HYB, RECORDED_READINGS } from '../../shared/data/recorded.js';
import type { MagnetometerFeed, SpaceWeatherFeed } from '../ports/index.js';

/** A feed that always answers with the recorded NOAA readings. */
export const recordedFeed: SpaceWeatherFeed = {
  read: () => Promise.resolve(ok({ readings: RECORDED_READINGS, recorded: [...RECORDED_FEEDS] })),
};

/** A magnetometer that always answers with the recorded Hyderabad day. */
export const recordedMagnetometer: MagnetometerFeed = {
  day: () => Promise.resolve(ok(RECORDED_HYB)),
};
