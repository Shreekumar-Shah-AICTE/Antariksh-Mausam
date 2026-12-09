/**
 * Answer cards. The model only names a card; the numbers come from the checked snapshot, the India
 * report or the recorded storms, so a card can never show a number the data does not hold.
 */
import type { Card } from '../../../shared/contracts/assistant.js';
import type { IndiaReport, Snapshot } from '../../../shared/contracts/snapshot.js';
import { STORMS } from '../../../shared/data/recorded.js';
import { stormSummary } from '../../../shared/domain/replay.js';
import { kpText } from '../../format.js';
import { levelWord } from '../../../shared/domain/scale.js';
import { usePrefs } from '../../state/prefs.js';
import { useStage } from '../../state/stage.js';
import { kpState } from '../../ui/colors.js';
import { Provenance } from '../../ui/Provenance.js';
import { StateBadge } from '../../ui/StateBadge.js';

const WAVE_OF = { R: 'light', S: 'particles', G: 'cloud' } as const;

interface Props {
  readonly card: Card;
  readonly snapshot: Snapshot;
  readonly india: IndiaReport | null;
}

function StormCard({ storm }: { readonly storm: keyof typeof STORMS }) {
  const { t } = usePrefs();
  const { run } = useStage();
  const record = STORMS[storm];
  const summary = stormSummary(record);
  return (
    <div className="answer-card">
      <p className="card-title">{t.replay.storms[storm]}</p>
      <p>
        {t.replay.readout(kpText(summary.peakKp), summary.peakG, summary.dipNt)} · {record.station.name}
      </p>
      <button
        type="button"
        className="ghost"
        onClick={() => {
          run({ type: 'open-replay', storm });
        }}
      >
        ▶ {t.replay.title}
      </button>
    </div>
  );
}

export function AnswerCard({ card, snapshot, india }: Props) {
  const { t, level } = usePrefs();
  switch (card.type) {
    case 'scale': {
      const value = snapshot.scales[card.scale];
      return (
        <div className="answer-card">
          <p className="card-title">{t.waves.scales[WAVE_OF[card.scale]]}</p>
          <p className="card-value">{t.waves.level(card.scale, value.value, t.levelWords[levelWord(value.value)])}</p>
          <Provenance fact={value} />
        </div>
      );
    }
    case 'kp':
      return (
        <div className="answer-card">
          <p className="card-title">{t.chat.cards.kp}</p>
          <p className="card-value">
            {snapshot.kp.value.label} <StateBadge state={kpState(snapshot.kp.value.now)} />
          </p>
          <Provenance fact={snapshot.kp} />
        </div>
      );
    case 'wave':
      return (
        <div className="answer-card">
          <p className="card-title">{t.waves.names[card.wave]}</p>
          <StateBadge state={snapshot.waves[card.wave].value.state} />
          <p>{t.waves.about[card.wave][level]}</p>
        </div>
      );
    case 'storm':
      return <StormCard storm={card.storm} />;
    case 'india':
      return india === null ? null : (
        <div className="answer-card">
          <p className="card-title">{t.chat.cards.india}</p>
          <p className="card-value">{t.india.swing(Math.round(india.range.value))}</p>
          <Provenance fact={india.range} />
        </div>
      );
  }
}
