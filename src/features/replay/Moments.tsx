/** The storm's key moments as buttons that jump the replay there, ticked once the replay passes them. */
import type { Moment, MomentId } from '../../../shared/domain/replay.js';
import { kpText } from '../../format.js';
import type { Copy } from '../../i18n/index.js';
import { usePrefs } from '../../state/prefs.js';

const KP_MOMENTS: readonly MomentId[] = ['storm-begins', 'peak', 'calm-again'];

/** The moment told in words, with its value written the way the chart shows it. */
export function narration(t: Copy, moment: Moment): string {
  const value = KP_MOMENTS.includes(moment.id) ? kpText(moment.value) : String(Math.abs(moment.value));
  return t.replay.narrate[moment.id](value);
}

interface Props {
  readonly moments: readonly Moment[];
  readonly passed: readonly MomentId[];
  readonly onSeek: (moment: Moment) => void;
}

export function Moments({ moments, passed, onSeek }: Props) {
  const { t } = usePrefs();
  return (
    <ol className="moments">
      {moments.map((moment) => (
        <li key={moment.id} className={passed.includes(moment.id) ? 'passed' : undefined}>
          <button
            type="button"
            onClick={() => {
              onSeek(moment);
            }}
          >
            <span aria-hidden="true">{passed.includes(moment.id) ? '✓' : '○'}</span> {t.replay.moments[moment.id]}
          </button>
        </li>
      ))}
    </ol>
  );
}
