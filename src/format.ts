/** Display formatting: every time is shown in India Standard Time, every number in Latin digits. */
import { kpLabel } from '../shared/domain/scale.js';

const TIME = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
const DAY_TIME = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const DAY = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' });

/** "19:44" in IST. */
export const istTime = (iso: string): string => TIME.format(new Date(iso));

/** "9 Dec, 19:44" in IST. */
export const istDayTime = (iso: string): string => DAY_TIME.format(new Date(iso));

/** "Wed, 9 Dec" for a NOAA date stamp (a UTC calendar day). */
export const dayLabel = (date: string): string => DAY.format(new Date(`${date}T12:00:00Z`));

/** Kp as NOAA writes it: 4.67 → "5-". */
export const kpText = (kp: number): string => kpLabel(kp);

/** A probability, or a dash when NOAA gives none. */
export const percent = (value: number | null): string => (value === null ? '–' : `${String(value)}%`);
