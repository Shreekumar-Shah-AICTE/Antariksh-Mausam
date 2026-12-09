/** Maps raw measurements to NOAA scale levels and labels. Pure functions, no I/O. */
import {
  FLARE_CLASSES,
  G_THRESHOLDS,
  KP_MAX,
  KP_THIRD,
  LEVEL_WORDS,
  MAX_LEVEL,
  SCALE_LEVELS,
  R_THRESHOLDS,
  S_THRESHOLDS,
  type LevelWord,
  type ScaleLevel,
} from '../config/scales.js';

/** How many thresholds `value` meets or passes: the scale level. O(1) (five thresholds). */
function levelFrom(value: number, thresholds: readonly number[]): ScaleLevel {
  const passed = thresholds.filter((threshold) => value >= threshold).length;
  return toLevel(passed);
}

/** Narrows a count to a scale level, clamping out-of-range values. */
export function toLevel(value: number): ScaleLevel {
  const clamped = Math.max(0, Math.min(MAX_LEVEL, Math.round(value)));
  return SCALE_LEVELS[clamped] ?? 0;
}

/**
 * Kp to G level. Kp comes in thirds, and NOAA counts 5- (4.67) as Kp 5 (G1) and 9- (8.67) as
 * Kp 8 (G4), so the value is rounded to the nearest whole Kp except that only a full 9 is G5.
 */
export function gLevel(kp: number): ScaleLevel {
  const whole = kp >= KP_MAX ? KP_MAX : Math.min(Math.round(kp), KP_MAX - 1);
  return levelFrom(whole, G_THRESHOLDS);
}

/** GOES long-band X-ray flux (W/m²) to R level. */
export const rLevel = (flux: number): ScaleLevel => levelFrom(flux, R_THRESHOLDS);

/** GOES ≥10 MeV proton flux (pfu) to S level. */
export const sLevel = (pfu: number): ScaleLevel => levelFrom(pfu, S_THRESHOLDS);

/** "M2.3" style class to flux in W/m²; unknown text gives 0. */
export function flareFlux(label: string): number {
  const match = /^([ABCMX])(\d+(?:\.\d+)?)$/u.exec(label.trim().toUpperCase());
  const found = FLARE_CLASSES.find(({ letter }) => letter === match?.[1]);
  return found === undefined || match?.[2] === undefined ? 0 : found.base * Number(match[2]);
}

/** Kp as forecasters write it: 4.67 → "5-", 5 → "5", 5.33 → "5+". */
const THIRDS_PER_UNIT = 3;

export function kpLabel(kp: number): string {
  const thirds = Math.round(kp / KP_THIRD);
  const whole = Math.round(thirds * KP_THIRD);
  const rest = thirds - whole * THIRDS_PER_UNIT;
  if (rest === 0) return String(whole);
  return rest > 0 ? `${String(whole)}+` : `${String(whole)}-`;
}

/** NOAA's word for a scale level (0 is "none"). */
export const levelWord = (level: number): LevelWord => LEVEL_WORDS[level] ?? 'none';
