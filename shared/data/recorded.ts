/**
 * The recorded sample dataset (shared/fixtures): real NOAA and INTERMAGNET responses saved on
 * 9 Dec 2026, plus two recorded storms. It backs any live feed that fails, the browser's offline
 * mode, the storm replays and the tests, and it is checked by the same schemas as live data.
 */
import { z } from 'zod';
import alerts from '../fixtures/noaa/alerts.json' with { type: 'json' };
import field from '../fixtures/noaa/field.json' with { type: 'json' };
import flare from '../fixtures/noaa/flare.json' with { type: 'json' };
import kp from '../fixtures/noaa/kp.json' with { type: 'json' };
import protons from '../fixtures/noaa/protons.json' with { type: 'json' };
import scales from '../fixtures/noaa/scales.json' with { type: 'json' };
import wind from '../fixtures/noaa/wind.json' with { type: 'json' };
import hyb from '../fixtures/india/hyb-recorded.json' with { type: 'json' };
import jan2026 from '../fixtures/replays/jan-2026.json' with { type: 'json' };
import may2024 from '../fixtures/replays/may-2024.json' with { type: 'json' };
import { AlertRows, FieldSummary, FlareLatest, KpForecastRows, NoaaScales, ProtonRows, WindSummary } from '../contracts/feeds.js';
import { MagnetometerDay, StormRecord, type StormId } from '../contracts/magnetometer.js';
import type { Readings } from '../domain/snapshot.js';

const READING_SCHEMAS = z.object({
  scales: NoaaScales,
  kp: KpForecastRows,
  wind: WindSummary,
  field: FieldSummary,
  flare: FlareLatest,
  protons: ProtonRows,
  alerts: AlertRows,
});

/** The recorded NOAA readings, parsed once. Throws at start-up if a fixture is broken. */
export const RECORDED_READINGS: Readings = READING_SCHEMAS.parse({ scales, kp, wind, field, flare, protons, alerts });

/** The names of the recorded feeds, as a snapshot lists them when every feed is recorded. */
export const RECORDED_FEEDS: readonly string[] = Object.keys(RECORDED_READINGS);

/** The UTC day the recorded Hyderabad sample covers. */
export const RECORDED_INDIA_DAY = '2026-12-08';

/** The recorded Hyderabad day (10-minute means). */
export const RECORDED_HYB: MagnetometerDay = MagnetometerDay.parse(hyb);

/** The two recorded storms for the replay and for the assistant's storm tool. */
export const STORMS: Readonly<Record<StormId, StormRecord>> = {
  'may-2024': StormRecord.parse(may2024),
  'jan-2026': StormRecord.parse(jan2026),
};

/** Storm ids in the order the replay tabs show them (newest first). */
export const STORM_IDS: readonly StormId[] = ['may-2024', 'jan-2026'];

/** When the recorded NOAA sample was saved; an offline snapshot carries this time, never "now". */
export const RECORDED_AT = '2026-12-09T13:55:00Z';
