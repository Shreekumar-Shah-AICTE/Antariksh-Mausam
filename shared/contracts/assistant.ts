/**
 * The chat contract. The model writes the words; cards and actions only name things (a scale,
 * a storm, a section), and the browser fills in the numbers from the checked snapshot.
 */
import { z } from 'zod';
import { LANGUAGES, LEVELS } from '../config/languages.js';
import { LIMITS } from '../config/limits.js';
import { StormRecord } from './magnetometer.js';
import { IsoTime, SourceId } from './provenance.js';
import { WaveId } from './snapshot.js';

export const Language = z.enum(LANGUAGES);
export const ExplainLevel = z.enum(LEVELS);

export const ChatMessage = z.object({
  role: z.enum(['user', 'model']),
  text: z.string().trim().min(1).max(LIMITS.chat.maxChars),
});
export type ChatMessage = z.infer<typeof ChatMessage>;

export const ChatRequest = z.object({
  messages: z
    .array(ChatMessage)
    .min(1)
    .max(LIMITS.chat.maxTurns)
    .refine((list) => list.at(-1)?.role === 'user', 'The last message must be the question.'),
  lang: Language,
  level: ExplainLevel,
});
export type ChatRequest = z.infer<typeof ChatRequest>;

export const StormId = StormRecord.shape.id;
export const SECTIONS = ['now', 'waves', 'india', 'replay', 'radio', 'learn'] as const;
export const SectionId = z.enum(SECTIONS);
export type SectionId = z.infer<typeof SectionId>;

export const Card = z.discriminatedUnion('type', [
  z.object({ type: z.literal('scale'), scale: z.enum(['R', 'S', 'G']) }),
  z.object({ type: z.literal('kp') }),
  z.object({ type: z.literal('wave'), wave: WaveId }),
  z.object({ type: z.literal('storm'), storm: StormId }),
  z.object({ type: z.literal('india') }),
]);
export type Card = z.infer<typeof Card>;

export const Action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('open-replay'), storm: StormId }),
  z.object({ type: z.literal('show-section'), section: SectionId }),
  z.object({ type: z.literal('set-language'), lang: Language }),
  z.object({ type: z.literal('set-level'), level: ExplainLevel }),
  z.object({ type: z.literal('play-radio') }),
  z.object({ type: z.literal('start-quiz') }),
]);
export type Action = z.infer<typeof Action>;

export const ChatReply = z.object({
  text: z.string().min(1).max(LIMITS.maxReplyChars),
  cards: z.array(Card).max(LIMITS.maxCards),
  actions: z.array(Action).max(LIMITS.maxActions),
  /** Every reply is our explanation, built on the snapshot taken at `basedOn`. */
  kind: z.literal('our-explanation'),
  sources: z.array(SourceId),
  basedOn: IsoTime,
  /** "gemini" when the model answered and passed the checks; "rules" for the built-in answer. */
  by: z.enum(['gemini', 'rules']),
});
export type ChatReply = z.infer<typeof ChatReply>;
