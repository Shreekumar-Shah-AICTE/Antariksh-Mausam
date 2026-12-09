/**
 * Schemas for the upstream NOAA SWPC feeds. Every response is checked against these before use;
 * fields we do not use are ignored, and nulls that NOAA sends are allowed where they occur.
 */
import { z } from 'zod';

const num = z.coerce.number();
const nullableText = z.string().nullable();

const ScaleDay = z.object({
  DateStamp: z.string(),
  TimeStamp: z.string(),
  R: z.object({ Scale: nullableText, MinorProb: nullableText, MajorProb: nullableText }),
  S: z.object({ Scale: nullableText, Prob: nullableText }),
  G: z.object({ Scale: nullableText }),
});
/** noaa-scales.json: "-1" yesterday, "0" now, "1"…"3" the official three-day forecast. */
export const NoaaScales = z.record(z.string(), ScaleDay);
export type NoaaScales = z.infer<typeof NoaaScales>;

/** noaa-planetary-k-index-forecast.json rows, each marked observed, estimated or predicted. */
export const KpForecastRows = z.array(
  z.object({
    time_tag: z.string(),
    kp: num,
    observed: z.enum(['observed', 'estimated', 'predicted']),
  }),
);
export type KpForecastRows = z.infer<typeof KpForecastRows>;

/** products/summary/solar-wind-speed.json */
export const WindSummary = z.array(z.object({ proton_speed: num, time_tag: z.string() })).min(1);

/** products/summary/solar-wind-mag-field.json */
export const FieldSummary = z.array(z.object({ bt: num, bz_gsm: num, time_tag: z.string() })).min(1);

/** json/goes/primary/xray-flares-latest.json */
export const FlareLatest = z
  .array(
    z.object({
      time_tag: z.string(),
      current_class: z.string(),
      max_class: nullableText.optional(),
      max_time: nullableText.optional(),
    }),
  )
  .min(1);

/** json/goes/primary/integral-protons-6-hour.json (all energies; we use ≥10 MeV). */
export const ProtonRows = z.array(z.object({ time_tag: z.string(), flux: num, energy: z.string() }));

/** products/alerts.json */
export const AlertRows = z.array(z.object({ product_id: z.string(), issue_datetime: z.string(), message: z.string() }));
export type AlertRows = z.infer<typeof AlertRows>;
