/**
 * Magnetometer maths for the India lens: horizontal field from X and Y, averaging minutes into
 * buckets, the change from a quiet baseline (ΔH) and the day's swing. Pure, O(n) in samples.
 */
import type { DeltaPoint, MagnetometerDay } from '../contracts/magnetometer.js';
import type { WaveState } from '../contracts/snapshot.js';
import { MS_PER_MINUTE } from '../config/physics.js';

/** Values above this are INTERMAGNET's "missing" markers (99999) rather than nT. */
const MISSING_ABOVE = 90_000;

const clean = (value: number | null | undefined): number | null =>
  value === null || value === undefined || Math.abs(value) >= MISSING_ABOVE ? null : value;

/** H per minute: the H component when sent, else √(X² + Y²). Missing samples stay null. */
export function horizontal(day: MagnetometerDay): (number | null)[] {
  if (day.H !== undefined) return day.H.map(clean);
  const xs = day.X ?? [];
  const ys = day.Y ?? [];
  return xs.map((x, index) => {
    const a = clean(x);
    const b = clean(ys[index]);
    return a === null || b === null ? null : Math.hypot(a, b);
  });
}

/** The middle value (mean of the two middle values for even counts); null when empty. */
export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[mid - 1] ?? upper) + upper) / 2;
}

export interface SeriesInput {
  readonly times: readonly string[];
  readonly values: readonly (number | null)[];
  readonly bucketMinutes: number;
  /** Quiet level to subtract; the median of all samples when not given. */
  readonly baseline?: number;
}

function bucketStart(time: string, bucketMs: number): number {
  const at = Date.parse(time);
  return Math.floor(at / bucketMs) * bucketMs;
}

/** Bucket means of the change from baseline, in time order, rounded to 0.1 nT. */
export function deltaSeries(input: SeriesInput): DeltaPoint[] {
  const present = input.values.filter((value): value is number => value !== null);
  const base = input.baseline ?? median(present);
  if (base === null) return [];
  const bucketMs = input.bucketMinutes * MS_PER_MINUTE;
  const sums = new Map<number, { sum: number; count: number }>();
  input.values.forEach((value, index) => {
    const time = input.times[index];
    if (value === null || time === undefined) return;
    const key = bucketStart(time, bucketMs);
    const slot = sums.get(key) ?? { sum: 0, count: 0 };
    sums.set(key, { sum: slot.sum + value - base, count: slot.count + 1 });
  });
  return [...sums.entries()]
    .sort(([a], [b]) => a - b)
    .map(([key, slot]) => ({ t: new Date(key).toISOString(), nT: round1(slot.sum / slot.count) }));
}

const TENTHS = 10;

export const round1 = (value: number): number => Math.round(value * TENTHS) / TENTHS;

/** Highest minus lowest ΔH: how far the needle swung. 0 for an empty series. */
export function swing(series: readonly DeltaPoint[]): number {
  if (series.length === 0) return 0;
  const values = series.map(({ nT }) => nT);
  return round1(Math.max(...values) - Math.min(...values));
}

/** Swing (nT) at a low-latitude Indian observatory where each state begins. */
export const SWING_STATES = { active: 80, storm: 150, severe: 300 } as const;

/** Our reading of a day's swing. The quiet daily (solar heating) swing is usually under 80 nT. */
export function swingState(nT: number): WaveState {
  if (nT >= SWING_STATES.severe) return 'severe';
  if (nT >= SWING_STATES.storm) return 'storm';
  return nT >= SWING_STATES.active ? 'active' : 'quiet';
}
