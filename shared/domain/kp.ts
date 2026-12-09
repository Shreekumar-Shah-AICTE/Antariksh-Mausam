/** The Kp timeline: NOAA's observed, estimated and predicted 3-hour values as chart bars. */
import type { KpForecastRows } from '../contracts/feeds.js';
import type { KpBar } from '../contracts/snapshot.js';

/** NOAA times have no zone; they are UTC. */
export const utc = (time: string): string => new Date(/[zZ]|[+-]\d\d:\d\d$/u.test(time) ? time : `${time}Z`).toISOString();

/** Rows to bars, in time order. O(n log n). */
export function kpBars(rows: KpForecastRows): KpBar[] {
  return rows.map((row) => ({ t: utc(row.time_tag), kp: row.kp, status: row.observed })).sort((a, b) => a.t.localeCompare(b.t));
}

/**
 * The latest observed or estimated bar that has started by `now`. NOAA labels the rest of the
 * current UTC day "estimated" too, so later bars are skipped. Null when there is none.
 */
export function latestMeasured(bars: readonly KpBar[], now: string): KpBar | null {
  const at = Date.parse(now);
  return bars.filter((bar) => bar.status !== 'predicted' && Date.parse(bar.t) <= at).at(-1) ?? null;
}

/** The highest predicted Kp: the official forecast peak. 0 when nothing is predicted. */
export function forecastPeak(bars: readonly KpBar[]): number {
  return bars.filter((bar) => bar.status === 'predicted').reduce((top, bar) => Math.max(top, bar.kp), 0);
}
