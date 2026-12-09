/**
 * Storm replay. Key moments are found in the recorded data itself (first storm level, peak Kp,
 * sharpest needle jump, deepest dip, calm again), so the story always matches the chart.
 */
import type { DeltaPoint, KpPoint, StormRecord } from '../contracts/magnetometer.js';
import type { ScaleLevel } from '../config/scales.js';
import { HOURS_PER_KP_BLOCK, MS_PER_HOUR } from '../config/physics.js';
import { gLevel } from './scale.js';

export const MOMENTS = ['storm-begins', 'needle-jump', 'peak', 'deepest-dip', 'calm-again'] as const;
export type MomentId = (typeof MOMENTS)[number];

export interface Moment {
  readonly id: MomentId;
  readonly t: string;
  /** Kp for Kp moments, nT for needle moments. */
  readonly value: number;
}

const firstStorm = (kp: readonly KpPoint[]): KpPoint | undefined => kp.find((point) => gLevel(point.kp) >= 1);

const peak = (kp: readonly KpPoint[]): KpPoint | undefined =>
  kp.reduce<KpPoint | undefined>((top, point) => (top === undefined || point.kp > top.kp ? point : top), undefined);

function sharpestJump(dh: readonly DeltaPoint[]): Moment | undefined {
  let best: Moment | undefined;
  dh.forEach((point, index) => {
    const before = dh[index - 1];
    if (before === undefined) return;
    const jump = Math.round(Math.abs(point.nT - before.nT));
    if (best === undefined || jump > best.value) best = { id: 'needle-jump', t: point.t, value: jump };
  });
  return best;
}

const deepest = (dh: readonly DeltaPoint[]): DeltaPoint | undefined =>
  dh.reduce<DeltaPoint | undefined>((low, point) => (low === undefined || point.nT < low.nT ? point : low), undefined);

/** The replay's key moments in time order. O(n) in the samples. */
export function moments(record: StormRecord): Moment[] {
  const top = peak(record.kp);
  const begins = firstStorm(record.kp);
  const calm = top === undefined ? undefined : record.kp.find((p) => p.t > top.t && gLevel(p.kp) === 0);
  const dip = deepest(record.dh);
  const found: (Moment | undefined)[] = [
    begins && { id: 'storm-begins', t: begins.t, value: begins.kp },
    sharpestJump(record.dh),
    top && { id: 'peak', t: top.t, value: top.kp },
    dip && { id: 'deepest-dip', t: dip.t, value: Math.round(dip.nT) },
    calm && { id: 'calm-again', t: calm.t, value: calm.kp },
  ];
  return found.filter((moment): moment is Moment => moment !== undefined).sort((a, b) => a.t.localeCompare(b.t));
}

export interface Frame {
  readonly t: string;
  readonly kp: number;
  readonly g: ScaleLevel;
  readonly nT: number;
  readonly passed: readonly MomentId[];
}

/** The Kp block covering time `t` (blocks are 3 hours from their start time). */
function kpAt(kp: readonly KpPoint[], t: string): number {
  const at = Date.parse(t);
  const block = kp.find((p) => at >= Date.parse(p.t) && at < Date.parse(p.t) + HOURS_PER_KP_BLOCK * MS_PER_HOUR);
  return block?.kp ?? 0;
}

/** What the replay shows at step `index` of the magnetometer series (clamped to the ends). */
export function frameAt(record: StormRecord, index: number, found: readonly Moment[]): Frame {
  const last = record.dh.length - 1;
  const point = record.dh[Math.max(0, Math.min(last, Math.round(index)))] ?? { t: record.start, nT: 0 };
  const kp = kpAt(record.kp, point.t);
  return {
    t: point.t,
    kp,
    g: gLevel(kp),
    nT: point.nT,
    passed: found.filter((moment) => moment.t <= point.t).map((moment) => moment.id),
  };
}

/** The highest Kp and the deepest dip of a storm, for summaries and the assistant. */
export function stormSummary(record: StormRecord): { peakKp: number; peakG: ScaleLevel; dipNt: number } {
  const top = peak(record.kp)?.kp ?? 0;
  return { peakKp: top, peakG: gLevel(top), dipNt: Math.round(deepest(record.dh)?.nT ?? 0) };
}
