/** Antariksh Radio and read-aloud: a script of speaker turns in, a script or WAV audio out. */
import { z } from 'zod';
import { RADIO_STYLES, SPEAKERS } from '../config/languages.js';
import { LIMITS } from '../config/limits.js';
import { ExplainLevel, Language } from './assistant.js';
import { IsoTime, SourceId } from './provenance.js';

export const RadioStyle = z.enum(RADIO_STYLES);
export const Speaker = z.enum(SPEAKERS);

export const Turn = z.object({
  speaker: Speaker,
  text: z.string().trim().min(1).max(LIMITS.radio.maxTurnChars),
});
export type Turn = z.infer<typeof Turn>;

/** POST /api/radio: which bulletin to write. */
export const RadioRequest = z.object({ lang: Language, style: RadioStyle, level: ExplainLevel });
export type RadioRequest = z.infer<typeof RadioRequest>;

export const RadioScript = z.object({
  turns: z.array(Turn).min(1).max(LIMITS.radio.maxTurns),
  lang: Language,
  style: RadioStyle,
  basedOn: IsoTime,
  sources: z.array(SourceId),
  by: z.enum(['gemini', 'rules']),
});
export type RadioScript = z.infer<typeof RadioScript>;

/** POST /api/speak: turns to voice. One speaker reads aloud; two make the radio duet. */
export const SpeakRequest = z
  .object({
    turns: z.array(Turn).min(1).max(LIMITS.radio.maxTurns),
    lang: Language,
    style: RadioStyle,
  })
  .refine(
    ({ turns }) => turns.reduce((sum, turn) => sum + turn.text.length, 0) <= LIMITS.radio.maxTotalChars,
    'Too much text to speak at once.',
  );
export type SpeakRequest = z.infer<typeof SpeakRequest>;
