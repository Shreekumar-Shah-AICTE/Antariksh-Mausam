/**
 * The script check: a Hindi or Gujarati text must be written in its own script, not in Latin
 * letters (transliteration), so it reads right on screen and the voice speaks the right language.
 */
import type { Language } from '../config/languages.js';

const NATIVE_LETTERS: Readonly<Record<Exclude<Language, 'en'>, RegExp>> = {
  hi: /(?=\p{Script=Devanagari})[\p{L}\p{M}]/gu,
  gu: /(?=\p{Script=Gujarati})[\p{L}\p{M}]/gu,
};
const LETTERS = /[\p{L}\p{M}]/gu;
/** Share of letters that must be in the language's own script (Kp, NOAA, L1 and G1 stay Latin). */
const MIN_NATIVE_SHARE = 0.6;

/** True when the letters of `text` are mostly in the script of `lang`; always true for English. O(n). */
export function writtenIn(text: string, lang: Language): boolean {
  if (lang === 'en') return true;
  const letters = text.match(LETTERS)?.length ?? 0;
  if (letters === 0) return false;
  const native = text.match(NATIVE_LETTERS[lang])?.length ?? 0;
  return native / letters >= MIN_NATIVE_SHARE;
}
