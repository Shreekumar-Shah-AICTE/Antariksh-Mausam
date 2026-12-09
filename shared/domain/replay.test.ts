import { describe, expect, it } from 'vitest';
import { STORM_IDS, STORMS } from '../data/recorded.js';
import { StormRecord } from '../contracts/magnetometer.js';
import { frameAt, moments, stormSummary } from './replay.js';

describe.each(STORM_IDS)('storm replay: %s', (id) => {
  const record = STORMS[id];

  it('ships a record that passes its own contract', () => {
    expect(StormRecord.safeParse(record).success).toBe(true);
  });

  it('finds the moments in time order, with the peak at the highest Kp', () => {
    const found = moments(record);
    expect(found.map((m) => m.t)).toEqual([...found.map((m) => m.t)].sort());
    const peak = found.find((m) => m.id === 'peak');
    expect(peak?.value).toBe(Math.max(...record.kp.map((p) => p.kp)));
  });

  it('clamps frames to the record and marks passed moments', () => {
    const found = moments(record);
    const first = frameAt(record, -10, found);
    const last = frameAt(record, 1e9, found);
    expect(first.t).toBe(record.dh[0]?.t);
    expect(last.t).toBe(record.dh.at(-1)?.t);
    expect(last.passed.length).toBe(found.length);
  });

  it('summarises peak Kp, G level and the deepest dip', () => {
    const summary = stormSummary(record);
    expect(summary.peakG).toBeGreaterThanOrEqual(3);
    expect(summary.dipNt).toBeLessThan(0);
  });
});
