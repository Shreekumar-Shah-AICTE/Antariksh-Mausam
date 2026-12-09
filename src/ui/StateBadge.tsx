/** A state pill: colour plus a distinct shape and the word, so the state never relies on colour alone. */
import type { WaveState } from '../../shared/config/states.js';
import { usePrefs } from '../state/prefs.js';

const SHAPES: Readonly<Record<WaveState, string>> = { quiet: '●', active: '▲', storm: '◆', severe: '✸' };

export function StateBadge({ state, label }: { readonly state: WaveState; readonly label?: string }) {
  const { t } = usePrefs();
  return (
    <span className={`badge state-${state}`}>
      <span aria-hidden="true">{SHAPES[state]}</span> {label ?? t.states[state]}
    </span>
  );
}
