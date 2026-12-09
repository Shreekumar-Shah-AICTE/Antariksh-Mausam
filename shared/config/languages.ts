/** Supported languages, explain levels and radio styles: one list each, shared by server and browser. */

/** English, Hindi and Gujarati, with their BCP 47 tags for `lang` attributes and speech, and their scripts. */
export const LANGUAGES = ['en', 'hi', 'gu'] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_INFO: Readonly<Record<Language, { native: string; bcp47: string; script: string }>> = {
  en: { native: 'English', bcp47: 'en-IN', script: 'Latin' },
  hi: { native: 'हिन्दी', bcp47: 'hi-IN', script: 'Devanagari' },
  gu: { native: 'ગુજરાતી', bcp47: 'gu-IN', script: 'Gujarati' },
};

/** How deep every explanation goes: a curious child, a student, or a science-minded adult. */
export const LEVELS = ['kid', 'student', 'scientist'] as const;
export type ExplainLevel = (typeof LEVELS)[number];

/** Antariksh Radio presets: each one is a voice style instruction for Gemini speech. */
export const RADIO_STYLES = ['radio', 'teacher', 'story', 'calm'] as const;
export type RadioStyle = (typeof RADIO_STYLES)[number];

/** The two speakers of a bulletin. */
export const SPEAKERS = ['host', 'scientist'] as const;
export type Speaker = (typeof SPEAKERS)[number];
