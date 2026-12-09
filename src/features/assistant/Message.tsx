/** One assistant answer: text, cards, what it did, where it came from, and read-aloud. */
import { LANGUAGE_INFO } from '../../../shared/config/languages.js';
import type { ChatReply } from '../../../shared/contracts/assistant.js';
import type { IndiaReport, Snapshot } from '../../../shared/contracts/snapshot.js';
import { istTime } from '../../format.js';
import { usePlayer } from '../../hooks/usePlayer.js';
import { usePrefs } from '../../state/prefs.js';
import { AnswerCard } from './AnswerCard.js';
import { toBlocks } from './blocks.js';
import { speakable } from './speakable.js';

interface Props {
  readonly id: number;
  readonly reply: ChatReply;
  readonly note: 'limited' | 'failed' | null;
  readonly snapshot: Snapshot;
  readonly india: IndiaReport | null;
}

export function Message({ id, reply, note, snapshot, india }: Props) {
  const { t, lang } = usePrefs();
  const voice = usePlayer(`answer-${String(id)}`);
  const turns = speakable(reply.text);
  return (
    <li className="msg msg-model">
      {note === null ? null : <p className="notice">{note === 'limited' ? t.chat.limited : t.chat.failed}</p>}
      <div className="msg-text" lang={LANGUAGE_INFO[lang].bcp47}>
        {toBlocks(reply.text).map((block, index) =>
          block.kind === 'p' ? (
            <p key={String(index)}>{block.text}</p>
          ) : (
            <ul key={String(index)}>
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ),
        )}
      </div>
      {reply.cards.map((card, index) => (
        <AnswerCard key={`${card.type}-${String(index)}`} card={card} snapshot={snapshot} india={india} />
      ))}
      {reply.actions.length === 0 ? null : <p className="did">✓ {reply.actions.map((action) => t.chat.did[action.type]).join(' · ')}</p>}
      <p className="msg-meta">
        {reply.by === 'gemini' ? t.chat.byGemini : t.chat.byRules} · {t.chat.basedOn(istTime(reply.basedOn))}
      </p>
      {turns.length === 0 ? null : (
        <button
          type="button"
          className="ghost small"
          aria-pressed={voice.phase !== 'idle'}
          onClick={() => {
            if (voice.phase === 'idle') voice.play({ turns, lang, style: 'calm' });
            else voice.stop();
          }}
        >
          {voice.phase === 'idle' ? `🔊 ${t.chat.listen}` : `■ ${t.chat.stopListen}`}
        </button>
      )}
    </li>
  );
}
