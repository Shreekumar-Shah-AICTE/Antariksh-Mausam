/**
 * Live NOAA SWPC feeds. The seven feeds are read in parallel; any feed that fails or breaks its
 * schema is replaced by its recorded sample and named in `recorded`, so the dashboard always loads.
 */
import type { z } from 'zod';
import { FEED_URLS } from '../../shared/config/sources.js';
import { TIMING } from '../../shared/config/timing.js';
import { AlertRows, FieldSummary, FlareLatest, KpForecastRows, NoaaScales, ProtonRows, WindSummary } from '../../shared/contracts/feeds.js';
import { ok } from '../../shared/contracts/result.js';
import type { Readings } from '../../shared/domain/snapshot.js';
import type { Logger, SpaceWeatherFeed } from '../ports/index.js';
import type { JsonReader } from './fetch.js';

type FeedKey = keyof Readings;

const PLAN: { readonly [K in FeedKey]: { url: string; schema: z.ZodType<Readings[K]> } } = {
  scales: { url: FEED_URLS.scales, schema: NoaaScales },
  kp: { url: FEED_URLS.kp, schema: KpForecastRows },
  wind: { url: FEED_URLS.wind, schema: WindSummary },
  field: { url: FEED_URLS.field, schema: FieldSummary },
  flare: { url: FEED_URLS.flare, schema: FlareLatest },
  protons: { url: FEED_URLS.protons, schema: ProtonRows },
  alerts: { url: FEED_URLS.alerts, schema: AlertRows },
};

/** Reads one feed, or its recorded value when the live one fails. */
async function readOne<K extends FeedKey>(
  key: K,
  read: JsonReader,
  context: { recorded: Readings; log: Logger },
): Promise<{ key: K; value: Readings[K]; live: boolean }> {
  const { url, schema } = PLAN[key];
  const result = await read(url, schema, TIMING.feedTimeoutMs);
  if (result.ok) return { key, value: result.value, live: true };
  context.log.warn('feed-fallback', { feed: key, code: result.error.code });
  return { key, value: context.recorded[key], live: false };
}

/** The live feed with per-feed fallback to `recorded`. */
export function noaaFeed(read: JsonReader, recorded: Readings, log: Logger): SpaceWeatherFeed {
  return {
    async read() {
      const context = { recorded, log };
      const [scales, kp, wind, field, flare, protons, alerts] = await Promise.all([
        readOne('scales', read, context),
        readOne('kp', read, context),
        readOne('wind', read, context),
        readOne('field', read, context),
        readOne('flare', read, context),
        readOne('protons', read, context),
        readOne('alerts', read, context),
      ]);
      const all = [scales, kp, wind, field, flare, protons, alerts];
      const readings: Readings = {
        scales: scales.value,
        kp: kp.value,
        wind: wind.value,
        field: field.value,
        flare: flare.value,
        protons: protons.value,
        alerts: alerts.value,
      };
      return ok({ readings, recorded: all.filter((one) => !one.live).map((one) => one.key) });
    },
  };
}
