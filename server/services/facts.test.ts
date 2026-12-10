/** The scale facts the assistant's tool returns: NOAA's own thresholds, one level per step, with the source named. */
import { describe, expect, it } from 'vitest';
import { scaleView } from './facts.js';

describe('scale facts', () => {
  it.each([
    ['R', 'X-ray'],
    ['S', 'pfu'],
    ['G', 'Kp'],
  ] as const)('lists the five NOAA %s levels in order with their unit', (scale, hint) => {
    const view = scaleView(scale);
    expect(view.source).toBe('NOAA Space Weather Scales');
    expect(view.levels.map((level) => level.level)).toEqual([1, 2, 3, 4, 5].map((n) => `${scale}${String(n)}`));
    expect(`${view.measures} ${view.levels[0]?.unit ?? ''}`).toContain(hint);
    const starts = view.levels.map((level) => level.startsAt);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });
});
