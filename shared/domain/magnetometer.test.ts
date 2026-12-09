import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { deltaSeries, horizontal, median, swing, swingState } from './magnetometer.js';

describe('magnetometer maths', () => {
  it('uses H when given, else √(X²+Y²), and drops the 99999 fill value', () => {
    expect(horizontal({ H: [40_000, 99_999, null] } as never)).toEqual([40_000, null, null]);
    expect(horizontal({ X: [3, 99_999], Y: [4, 1] } as never)).toEqual([5, null]);
  });

  it('takes the median of odd and even lists', () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it('averages minutes into buckets around the quiet level', () => {
    const times = ['2026-12-09T00:00:00Z', '2026-12-09T00:05:00Z', '2026-12-09T00:10:00Z', '2026-12-09T00:15:00Z'];
    const series = deltaSeries({ times, values: [100, 110, null, 130], bucketMinutes: 10, baseline: 100 });
    expect(series).toEqual([
      { t: '2026-12-09T00:00:00.000Z', nT: 5 },
      { t: '2026-12-09T00:10:00.000Z', nT: 30 },
    ]);
    expect(deltaSeries({ times, values: [null, null, null, null], bucketMinutes: 10 })).toEqual([]);
  });

  it('turns the day’s swing into a state', () => {
    expect(swing([])).toBe(0);
    expect(
      swing([
        { t: 'a', nT: -20 },
        { t: 'b', nT: 30.04 },
      ]),
    ).toBe(50);
    expect([swingState(40), swingState(80), swingState(150), swingState(300)]).toEqual(['quiet', 'active', 'storm', 'severe']);
  });

  it('never reports a negative swing', () => {
    fc.assert(
      fc.property(fc.array(fc.double({ noNaN: true, min: -2000, max: 2000 }), { minLength: 1, maxLength: 50 }), (values) => {
        expect(swing(values.map((nT, i) => ({ t: String(i), nT })))).toBeGreaterThanOrEqual(0);
      }),
    );
  });
});
