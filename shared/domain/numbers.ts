/**
 * The number check: every number in an AI answer must match a number the code gave it (within a
 * small tolerance), so a model can explain the data but never invent a reading. Works on Latin,
 * Devanagari and Gujarati digits.
 */

const DEVANAGARI_ZERO = 0x0966;
const GUJARATI_ZERO = 0x0ae6;
const DIGITS = 10;

/** Devanagari (०–९) and Gujarati (૦–૯) digits to ASCII digits. O(n). */
export function asciiDigits(text: string): string {
  return text.replace(/[\u0966-\u096F\u0AE6-\u0AEF]/gu, (digit) => {
    const code = digit.charCodeAt(0);
    const zero = code >= GUJARATI_ZERO ? GUJARATI_ZERO : DEVANAGARI_ZERO;
    return String((code - zero) % DIGITS);
  });
}

/** Every number written in the text ("1,500" is 1500; "4.67" stays decimal). O(n). */
export function numbersIn(text: string): number[] {
  const plain = asciiDigits(text).replace(/(\d),(?=\d{3}\b)/gu, '$1');
  return [...plain.matchAll(/\d+(?:\.\d+)?/gu)].map((match) => Number(match[0]));
}

/** Numbers any answer may use: levels, Kp steps, counts, days and hours (0–31), and years. */
const ALWAYS_ALLOWED_MAX = 31;
const YEARS = { from: 1800, to: 2100 } as const;
/** A quoted number matches a known one within 5%, or within rounding (0.51) for small values. */
const TOLERANCE = { relative: 0.05, absolute: 0.51 } as const;

/** True when `value` is within 5% (and at least 0.51) of one of the allowed numbers. */
export function matches(value: number, allowed: readonly number[]): boolean {
  if (Number.isInteger(value) && value <= ALWAYS_ALLOWED_MAX) return true;
  if (Number.isInteger(value) && value >= YEARS.from && value <= YEARS.to) return true;
  return allowed.some((known) => Math.abs(value - known) <= Math.max(Math.abs(known) * TOLERANCE.relative, TOLERANCE.absolute));
}

/** The numbers in `text` that match nothing allowed: empty means the answer passes. O(n·m). */
export function unknownNumbers(text: string, allowed: readonly number[]): number[] {
  return numbersIn(text).filter((value) => !matches(value, allowed));
}
