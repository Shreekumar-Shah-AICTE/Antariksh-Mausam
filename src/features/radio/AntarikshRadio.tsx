/** Antariksh Radio: today's two-voice bulletin, written from live data and voiced in the visitor's language. */
import { useState } from 'react';
import { RADIO_STYLES, type RadioStyle } from '../../../shared/config/languages.js';
import type { Snapshot } from '../../../shared/contracts/snapshot.js';
import { useRadio, type Radio } from '../../hooks/useRadio.js';
import { usePrefs } from '../../state/prefs.js';
import { useCue } from '../../state/stage.js';
import { Choice } from '../../ui/Choice.js';
import { Section } from '../../ui/Section.js';
import { Transcript } from './Transcript.js';

const EQ_BARS = 7;
const BARS = Array.from({ length: EQ_BARS }, (_, index) => index);

function status(radio: Radio, t: ReturnType<typeof usePrefs>['t']): string {
  if (radio.writing) return t.radio.writing;
  if (radio.voice.phase === 'loading') return t.radio.voicing;
  if (radio.voice.phase !== 'playing') return '';
  return radio.voice.mode === 'browser' ? t.radio.browserVoice : t.radio.playing;
}

export function AntarikshRadio({ snapshot }: { readonly snapshot: Snapshot | null }) {
  const { t } = usePrefs();
  const [style, setStyle] = useState<RadioStyle>('radio');
  const radio = useRadio(snapshot);
  const busy = radio.writing || radio.voice.phase !== 'idle';
  useCue('radio', () => {
    radio.start(style);
  });
  return (
    <Section id="radio" title={t.radio.title} intro={t.radio.intro}>
      <div className={`radio-deck${radio.voice.phase === 'playing' ? ' on-air' : ''}`}>
        <Choice label={t.radio.style} options={RADIO_STYLES} value={style} names={t.radio.styles} onChange={setStyle} />
        <div className="radio-controls">
          {busy ? (
            <button type="button" className="primary" onClick={radio.voice.stop}>
              {t.radio.stop}
            </button>
          ) : (
            <button
              type="button"
              className="primary"
              onClick={() => {
                radio.start(style);
              }}
              disabled={snapshot === null}
            >
              ▶ {t.radio.make}
            </button>
          )}
          <div className="equalizer" aria-hidden="true">
            {BARS.map((bar) => (
              <span key={bar} />
            ))}
          </div>
        </div>
        <p className="radio-status" role="status">
          {status(radio, t)}
        </p>
        {radio.script === null ? null : <Transcript script={radio.script} />}
      </div>
    </Section>
  );
}
