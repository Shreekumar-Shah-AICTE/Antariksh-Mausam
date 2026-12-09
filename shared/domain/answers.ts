/** The built-in chat answer, used by the server when the model can't answer and by the browser offline. */
import type { Language } from '../config/languages.js';
import type { ChatReply } from '../contracts/assistant.js';
import type { Snapshot } from '../contracts/snapshot.js';
import { bulletinFacts, ruleBulletin } from './bulletin.js';

/** The built-in answer is the bulletin's opening turns. */
const SUMMARY_TURNS = 3;

/** The live summary in the user's language, with the Kp and storm-wave cards. O(n) in the Kp bars. */
export function ruleReply(snapshot: Snapshot, lang: Language): ChatReply {
  const turns = ruleBulletin(bulletinFacts(snapshot), lang);
  const text = turns
    .slice(0, SUMMARY_TURNS)
    .map((turn) => turn.text)
    .join(' ');
  return {
    text,
    cards: [{ type: 'kp' }, { type: 'wave', wave: 'cloud' }],
    actions: [],
    kind: 'our-explanation',
    sources: ['noaa-swpc', 'antariksh'],
    basedOn: snapshot.generatedAt,
    by: 'rules',
  };
}
