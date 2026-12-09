/**
 * The "three waves" model: light (flares, R), particles (radiation and solar wind, S) and the
 * cloud (geomagnetic storm, G). Each wave gets a state word from its level; the headline is the
 * busiest wave.
 */
import { KP_ACTIVE, SEVERE_LEVEL, type ScaleLevel } from '../config/scales.js';
import { BZ_SOUTH, WIND_SPEED } from '../config/physics.js';
import type { WaveId, WaveState } from '../contracts/snapshot.js';

/** Scale level to state: 0 quiet, 1–2 storm or active, 3+ severe. */
export function stateOf(level: ScaleLevel, busy: boolean): WaveState {
  if (level >= SEVERE_LEVEL) return 'severe';
  if (level >= 1) return 'storm';
  return busy ? 'active' : 'quiet';
}

const RANK: Readonly<Record<WaveState, number>> = { quiet: 0, active: 1, storm: 2, severe: 3 };

/** The busiest of several states. O(n). */
export function busiest(states: readonly WaveState[]): WaveState {
  return states.reduce<WaveState>((top, state) => (RANK[state] > RANK[top] ? state : top), 'quiet');
}

export interface WaveInputs {
  readonly r: ScaleLevel;
  readonly s: ScaleLevel;
  readonly g: ScaleLevel;
  readonly kp: number;
  readonly windSpeed: number;
  readonly bz: number;
}

/** State and level of each wave. "Active" marks fast wind, southward field or Kp 4 without a storm. */
export function waveStates(input: WaveInputs): Readonly<Record<WaveId, { state: WaveState; level: ScaleLevel }>> {
  const windy = input.windSpeed >= WIND_SPEED.fast || input.bz <= BZ_SOUTH;
  return {
    light: { state: stateOf(input.r, false), level: input.r },
    particles: { state: stateOf(input.s, windy), level: input.s },
    cloud: { state: stateOf(input.g, input.kp >= KP_ACTIVE), level: input.g },
  };
}
