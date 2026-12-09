import { describe, expect, it } from 'vitest';
import { RECORDED_READINGS } from '../data/recorded.js';
import { buildSnapshot } from './snapshot.js';

const NOW = '2026-12-09T14:00:00.000Z';

describe('the R, S and G levels', () => {
  it("show NOAA's own current level, with NOAA's time, when the scales feed has one", () => {
    const now = RECORDED_READINGS.scales['0'];
    if (now === undefined) throw new Error('no current scales');
    const scales = { ...RECORDED_READINGS.scales, '0': { ...now, G: { Scale: '3' }, R: { ...now.R, Scale: '1' } } };
    const snapshot = buildSnapshot({ ...RECORDED_READINGS, scales }, [], NOW);
    expect(snapshot.scales.G).toMatchObject({
      value: 3,
      source: 'noaa-swpc',
      kind: 'observed',
      at: `${now.DateStamp}T${now.TimeStamp}.000Z`,
    });
    expect(snapshot.scales.R.value).toBe(1);
    expect(snapshot.waves.cloud.value).toMatchObject({ level: 3, state: 'severe' });
  });

  it("fall back to NOAA's thresholds applied to the measurements when the scales feed is empty", () => {
    const snapshot = buildSnapshot({ ...RECORDED_READINGS, scales: {} }, [], NOW);
    expect(snapshot.scales.G).toMatchObject({ value: 0, source: 'noaa-swpc', at: snapshot.kp.at });
    expect(snapshot.scales.R).toMatchObject({ value: 0, source: 'noaa-goes', at: snapshot.flare.at });
    expect(snapshot.forecast.value).toEqual([]);
  });
});
