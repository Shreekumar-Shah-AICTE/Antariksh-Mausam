/** Turns a chat answer into read-aloud turns: plain text, cut at a sentence end, within the speech limits. */
import { LIMITS } from '../../../shared/config/limits.js';
import type { Turn } from '../../../shared/contracts/speech.js';

const SENTENCE_END = /(?<=[.!?।])\s+/u;

/** Markdown marks the model may use, which should not be read out. */
const plain = (text: string): string =>
  text
    .replace(/[*_#`>]/gu, '')
    .replace(/^\s*[-•]\s*/gmu, '')
    .trim();

/** Whole sentences up to the read-aloud cap, grouped into turns no longer than a radio turn. */
export function speakable(text: string): Turn[] {
  const turns: Turn[] = [];
  let total = 0;
  let current = '';
  for (const sentence of plain(text).split(SENTENCE_END)) {
    const piece = sentence.slice(0, LIMITS.radio.maxTurnChars);
    if (total + piece.length > LIMITS.speak.maxChars) break;
    total += piece.length;
    if (current.length + piece.length + 1 > LIMITS.radio.maxTurnChars) {
      turns.push({ speaker: 'host', text: current });
      current = '';
    }
    current = current === '' ? piece : `${current} ${piece}`;
  }
  if (current !== '') turns.push({ speaker: 'host', text: current });
  return turns;
}
