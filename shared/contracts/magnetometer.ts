/** Schemas for INTERMAGNET minute data (BGS GIN web service) and the recorded storm replays. */
import { z } from 'zod';
import { KP_MAX } from '../config/scales.js';
import { IsoTime } from './provenance.js';

const Component = z.array(z.number().nullable());

/** One observatory day: timestamps plus H (Hyderabad) or X and Y (Alibag) in nT. */
export const MagnetometerDay = z.object({
  datetime: z.array(z.string()),
  '@info': z.object({
    iaga_code: z.string(),
    station_name: z.string(),
    latitude: z.number(),
    longitude: z.number(),
  }),
  H: Component.optional(),
  X: Component.optional(),
  Y: Component.optional(),
});
export type MagnetometerDay = z.infer<typeof MagnetometerDay>;

/** A point of a ΔH series: minutes are averaged into buckets; nT is the change from quiet. */
export const DeltaPoint = z.object({ t: IsoTime, nT: z.number() });
export type DeltaPoint = z.infer<typeof DeltaPoint>;

export const KpPoint = z.object({ t: IsoTime, kp: z.number().min(0).max(KP_MAX) });
export type KpPoint = z.infer<typeof KpPoint>;

/** A recorded storm, served from fixtures/replays: definitive Kp and an Indian magnetometer. */
export const StormRecord = z.object({
  id: z.enum(['may-2024', 'jan-2026']),
  station: z.object({ code: z.enum(['ABG', 'HYB']), name: z.string() }),
  start: IsoTime,
  end: IsoTime,
  kp: z.array(KpPoint).min(1),
  dh: z.array(DeltaPoint).min(1),
});
export type StormRecord = z.infer<typeof StormRecord>;
export type StormId = StormRecord['id'];
