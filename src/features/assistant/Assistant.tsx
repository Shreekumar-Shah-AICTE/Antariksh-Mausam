/** The assistant panel: the hub of the app. Beside the page on wide screens, a sheet on phones. */
import { useEffect, useRef } from 'react';
import type { IndiaReport, Snapshot } from '../../../shared/contracts/snapshot.js';
import type { Chat } from '../../hooks/useChat.js';
import { usePrefs } from '../../state/prefs.js';
import { Logo } from '../../app/Logo.js';
import { Composer } from './Composer.js';
import { Message } from './Message.js';

interface Props {
  readonly chat: Chat;
  readonly snapshot: Snapshot | null;
  readonly india: IndiaReport | null;
  readonly open: boolean;
  readonly onClose: () => void;
}

export function Assistant({ chat, snapshot, india, open, onClose }: Props) {
  const { t } = usePrefs();
  const list = useRef<HTMLOListElement>(null);
  // Scroll the message list itself (never the page, never the keyboard's Tab starting point) to the newest entry.
  useEffect(() => {
    const element = list.current;
    if (element !== null && chat.entries.length > 0) element.scrollTop = element.scrollHeight;
  }, [chat.entries.length, chat.busy]);
  return (
    <aside id="assistant" className={`assistant${open ? ' open' : ''}`} aria-labelledby="assistant-title">
      <header>
        <h2 id="assistant-title">
          <Logo /> {t.chat.title}
        </h2>
        <button type="button" className="ghost small close" onClick={onClose}>
          {t.chat.close}
        </button>
      </header>
      <ol className="messages" ref={list} aria-live="polite">
        {chat.entries.length === 0 ? <li className="msg-intro">{t.chat.intro}</li> : null}
        {chat.entries.map((entry) =>
          entry.role === 'user' ? (
            <li key={entry.id} className="msg msg-user">
              {entry.text}
            </li>
          ) : snapshot === null ? null : (
            <Message key={entry.id} id={entry.id} reply={entry.reply} note={entry.note} snapshot={snapshot} india={india} />
          ),
        )}
        {chat.busy ? <li className="msg thinking">{t.chat.thinking}</li> : null}
      </ol>
      {chat.entries.length === 0 ? (
        <div className="starters" role="group" aria-label={t.hero.askTitle}>
          {t.hero.starters.map((question) => (
            <button
              key={question}
              type="button"
              className="chip"
              onClick={() => {
                chat.ask(question);
              }}
            >
              {question}
            </button>
          ))}
        </div>
      ) : null}
      <Composer busy={chat.busy || snapshot === null} onAsk={chat.ask} />
    </aside>
  );
}
