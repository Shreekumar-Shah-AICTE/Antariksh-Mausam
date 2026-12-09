/** The question box: type or speak, then send. */
import { useState, type SubmitEvent } from 'react';
import { LANGUAGE_INFO } from '../../../shared/config/languages.js';
import { LIMITS } from '../../../shared/config/limits.js';
import { useVoiceInput } from '../../hooks/useVoiceInput.js';
import { usePrefs } from '../../state/prefs.js';

export function Composer({ busy, onAsk }: { readonly busy: boolean; readonly onAsk: (text: string) => void }) {
  const { t, lang } = usePrefs();
  const [text, setText] = useState('');
  const voice = useVoiceInput(LANGUAGE_INFO[lang].bcp47, onAsk);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (text.trim() === '' || busy) return;
    onAsk(text);
    setText('');
  };
  return (
    <form className="composer" onSubmit={submit}>
      <label htmlFor="question" className="sr-only">
        {t.chat.placeholder}
      </label>
      <input
        id="question"
        type="text"
        value={text}
        maxLength={LIMITS.chat.maxChars}
        placeholder={t.chat.placeholder}
        autoComplete="off"
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      {voice.supported ? (
        <button
          type="button"
          className="icon"
          aria-label={voice.listening ? t.chat.listening : t.chat.mic}
          aria-pressed={voice.listening}
          onClick={voice.listen}
        >
          🎙
        </button>
      ) : null}
      <button type="submit" className="primary" disabled={busy || text.trim() === ''}>
        {t.chat.send}
      </button>
    </form>
  );
}
