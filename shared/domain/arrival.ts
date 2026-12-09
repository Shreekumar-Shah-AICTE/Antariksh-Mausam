/** Travel times for the three waves: light from the Sun, and solar wind from the L1 monitors. */
import { AU_KM, L1_KM, LIGHT_KM_PER_S, SECONDS_PER_MINUTE } from '../config/physics.js';

/** Seconds sunlight takes to reach Earth (about 499, i.e. 8 min 19 s). */
export const lightSeconds = (): number => AU_KM / LIGHT_KM_PER_S;

/**
 * Minutes until solar wind measured at L1 reaches Earth at its measured speed. An estimate:
 * real structures can arrive somewhat earlier or later. Speeds at or below zero give null.
 */
export function minutesFromL1(speedKmPerS: number): number | null {
  if (!Number.isFinite(speedKmPerS) || speedKmPerS <= 0) return null;
  return Math.round(L1_KM / speedKmPerS / SECONDS_PER_MINUTE);
}

/** Whole minutes and leftover seconds, for "8 min 19 s" style text. */
export function minutesAndSeconds(totalSeconds: number): { minutes: number; seconds: number } {
  const rounded = Math.round(totalSeconds);
  return { minutes: Math.floor(rounded / SECONDS_PER_MINUTE), seconds: rounded % SECONDS_PER_MINUTE };
}
