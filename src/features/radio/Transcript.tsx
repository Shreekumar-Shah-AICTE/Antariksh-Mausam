/** The bulletin's words, speaker by speaker, so it can be read as well as heard. */
import { LANGUAGE_INFO } from '../../../shared/config/languages.js';
import type { RadioScript } from '../../../shared/contracts/speech.js';
import { usePrefs } from '../../state/prefs.js';

export function Transcript({ script }: { readonly script: RadioScript }) {
  const { t } = usePrefs();
  return (
    <details className="transcript" open>
      <summary>{t.radio.transcript}</summary>
      {script.by === 'rules' ? <p className="notice">{t.radio.ruleScript}</p> : null}
      <ol lang={LANGUAGE_INFO[script.lang].bcp47}>
        {script.turns.map((turn, index) => (
          <li key={`${String(index)}-${turn.speaker}`} className={`turn turn-${turn.speaker}`}>
            <strong>{t.radio.speakers[turn.speaker]}:</strong> {turn.text}
          </li>
        ))}
      </ol>
    </details>
  );
}
