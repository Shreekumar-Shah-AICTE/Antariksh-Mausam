/** The built-in chat answer, used by the server when the model can't answer and by the browser offline. */
import type { Language } from '../config/languages.js';
import type { ChatReply } from '../contracts/assistant.js';
import type { Snapshot } from '../contracts/snapshot.js';
import { BULLETIN_PHRASES } from '../config/bulletin-phrases.js';
import { bulletinFacts } from './bulletin.js';

/** The live summary in the user's language (no radio greeting), with the Kp and storm-wave cards. O(n) in the Kp bars. */
export function ruleReply(snapshot: Snapshot, lang: Language): ChatReply {
  const say = BULLETIN_PHRASES[lang];
  const facts = bulletinFacts(snapshot);
  const text = [say.now(say.states[facts.state]), say.kp(facts), say.wind(facts)].join(' ');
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
