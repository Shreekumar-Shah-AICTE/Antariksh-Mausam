/** NOAA space weather scale tables (R, S, G): thresholds and names, the one source for every scale lookup. */

/** The three official NOAA scales: radio blackouts, solar radiation storms, geomagnetic storms. */
export const SCALE_KINDS = ['R', 'S', 'G'] as const;
export type ScaleKind = (typeof SCALE_KINDS)[number];

/** Scale levels 0 (none) to 5 (extreme). */
export const SCALE_LEVELS = [0, 1, 2, 3, 4, 5] as const;
export type ScaleLevel = (typeof SCALE_LEVELS)[number];
export const MAX_LEVEL = 5;

/** Level 3 (strong) and above is shown as "severe" on the dashboard. */
export const SEVERE_LEVEL = 3;

/** NOAA's word for each level, used as a translation key. */
export const LEVEL_WORDS = ['none', 'minor', 'moderate', 'strong', 'severe', 'extreme'] as const;
export type LevelWord = (typeof LEVEL_WORDS)[number];

/** GOES 0.1–0.8 nm X-ray flux (W/m²) where R1…R5 begin: M1, M5, X1, X10, X20. */
export const R_THRESHOLDS = [1e-5, 5e-5, 1e-4, 1e-3, 2e-3] as const;

/** GOES ≥10 MeV integral proton flux (pfu) where S1…S5 begin. */
export const S_THRESHOLDS = [10, 100, 1_000, 10_000, 100_000] as const;

/** Planetary Kp where G1…G5 begin: Kp 5, 6, 7, 8 (including 9-) and 9. */
export const G_THRESHOLDS = [5, 6, 7, 8, 9] as const;

/** Kp runs from 0 to 9 in thirds (5- = 4.67, 5o = 5, 5+ = 5.33). */
export const KP_MAX = 9;
export const KP_THIRD = 1 / 3;

/** X-ray flare classes and the flux (W/m²) each one starts at. */
export const FLARE_CLASSES = [
  { letter: 'A', base: 1e-8 },
  { letter: 'B', base: 1e-7 },
  { letter: 'C', base: 1e-6 },
  { letter: 'M', base: 1e-5 },
  { letter: 'X', base: 1e-4 },
] as const;

/** Kp at or above this is "active" (unsettled) even when no G level applies. */
export const KP_ACTIVE = 4;
