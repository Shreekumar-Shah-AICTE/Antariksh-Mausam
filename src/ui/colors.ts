/** State colours for SVG charts (the same values as the CSS tokens in styles/tokens.css). */
import { KP_ACTIVE, SEVERE_LEVEL } from '../../shared/config/scales.js';
import type { WaveState } from '../../shared/config/states.js';
import { gLevel } from '../../shared/domain/scale.js';

export const STATE_COLORS: Readonly<Record<WaveState, string>> = {
  quiet: '#5BE49B',
  active: '#FFD166',
  storm: '#FF9F43',
  severe: '#FF5D73',
};

/** The state a Kp value shows as: below 4 quiet, 4 active, G1–G2 storm, G3+ severe. */
export function kpState(kp: number): WaveState {
  const g = gLevel(kp);
  if (g >= SEVERE_LEVEL) return 'severe';
  if (g >= 1) return 'storm';
  return kp >= KP_ACTIVE ? 'active' : 'quiet';
}
