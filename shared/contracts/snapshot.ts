/** The dashboard's data: what GET /api/snapshot and GET /api/india return, every value a fact. */
import { z } from 'zod';
import { KP_MAX, MAX_LEVEL } from '../config/scales.js';
import { WAVES, WAVE_STATES } from '../config/states.js';
import { DeltaPoint } from './magnetometer.js';
import { IsoTime, fact } from './provenance.js';

export const Level = z.number().int().min(0).max(MAX_LEVEL);

export const WaveState = z.enum(WAVE_STATES);
export type WaveState = z.infer<typeof WaveState>;

export const WaveId = z.enum(WAVES);
export type WaveId = z.infer<typeof WaveId>;

const WaveInfo = fact(z.object({ state: WaveState, level: Level }));

export const KpBar = z.object({
  t: IsoTime,
  kp: z.number().min(0).max(KP_MAX),
  status: z.enum(['observed', 'estimated', 'predicted']),
});
export type KpBar = z.infer<typeof KpBar>;

export const ForecastDay = z.object({
  date: z.string(),
  g: Level,
  /** NOAA's probability (%) of R1–R2 and R3+ flares, and of an S1+ radiation storm. */
  rMinor: z.number().nullable(),
  rMajor: z.number().nullable(),
  s: z.number().nullable(),
});
export type ForecastDay = z.infer<typeof ForecastDay>;

export const AlertItem = fact(z.object({ code: z.string(), title: z.string() }));
export type AlertItem = z.infer<typeof AlertItem>;

export const Snapshot = z.object({
  generatedAt: IsoTime,
  /** Feeds that were unreachable and came from the recorded sample instead. */
  recorded: z.array(z.string()),
  headline: fact(z.object({ state: WaveState })),
  scales: z.object({ R: fact(Level), S: fact(Level), G: fact(Level) }),
  forecast: fact(z.array(ForecastDay)),
  kp: fact(z.object({ now: z.number(), label: z.string() })),
  kpSeries: fact(z.array(KpBar)),
  wind: fact(z.object({ speed: z.number(), bz: z.number(), bt: z.number() })),
  arrivalMinutes: fact(z.number()),
  flare: fact(z.object({ current: z.string(), level: Level })),
  protons: fact(z.object({ pfu: z.number(), level: Level })),
  alerts: z.array(AlertItem),
  waves: z.object({ light: WaveInfo, particles: WaveInfo, cloud: WaveInfo }),
});
export type Snapshot = z.infer<typeof Snapshot>;

/** The India lens: yesterday's needle swing at the Hyderabad magnetic observatory. */
export const IndiaReport = z.object({
  station: z.object({ code: z.string(), name: z.string(), lat: z.number(), lon: z.number() }),
  day: z.string(),
  series: fact(z.array(DeltaPoint)),
  range: fact(z.number()),
  state: fact(WaveState),
  recorded: z.boolean(),
});
export type IndiaReport = z.infer<typeof IndiaReport>;
