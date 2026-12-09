/** One storm's playback: chart with cursor, play/pause, a keyboard scrubber, live readout and moments. */
import type { StormRecord } from '../../../shared/contracts/magnetometer.js';
import type { Moment } from '../../../shared/domain/replay.js';
import { istDayTime, kpText } from '../../format.js';
import { useReplay } from '../../hooks/useReplay.js';
import { usePrefs } from '../../state/prefs.js';
import { StateBadge } from '../../ui/StateBadge.js';
import { kpState } from '../../ui/colors.js';
import { DeltaChart } from '../../ui/DeltaChart.js';
import { KpBackdrop } from './KpBackdrop.js';
import { Moments, narration } from './Moments.js';

interface Props {
  readonly record: StormRecord;
  readonly autoPlay: boolean;
}

/** Where in the series a moment happens. */
export const indexOf = (record: StormRecord, moment: Moment): number =>
  Math.max(
    0,
    record.dh.findIndex((point) => point.t >= moment.t),
  );

export function ReplayPlayer({ record, autoPlay }: Props) {
  const { t } = usePrefs();
  const replay = useReplay(record, autoPlay);
  const { frame } = replay;
  const latest = replay.moments.filter((moment) => frame.passed.includes(moment.id)).at(-1);
  const readout = t.replay.readout(kpText(frame.kp), frame.g, Math.round(frame.nT));
  return (
    <div className="replay">
      <div className="replay-head">
        <button type="button" className="primary" onClick={replay.toggle}>
          {replay.running ? t.replay.pause : t.replay.play}
        </button>
        <p className="readout">
          <time dateTime={frame.t}>{istDayTime(frame.t)} IST</time> · {readout} <StateBadge state={kpState(frame.kp)} />
        </p>
      </div>
      <DeltaChart
        points={record.dh}
        label={t.replay.chartLabel(record.station.name)}
        axis={t.replay.station(record.station.name)}
        cursor={replay.index}
      >
        <KpBackdrop record={record} />
      </DeltaChart>
      <label className="scrubber">
        <span>{t.replay.scrubber}</span>
        <input
          type="range"
          min={0}
          max={replay.last}
          value={replay.index}
          aria-valuetext={`${istDayTime(frame.t)} IST, ${readout}`}
          onChange={(event) => {
            replay.seek(Number(event.target.value));
          }}
        />
      </label>
      <p className="narration" aria-live="polite">
        {latest === undefined ? '' : narration(t, latest)}
      </p>
      <Moments
        moments={replay.moments}
        passed={frame.passed}
        onSeek={(moment) => {
          replay.seek(indexOf(record, moment));
        }}
      />
    </div>
  );
}
