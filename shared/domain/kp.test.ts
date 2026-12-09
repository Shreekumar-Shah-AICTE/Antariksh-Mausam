import { describe, expect, it } from 'vitest';
import { forecastPeak, kpBars, latestMeasured, utc } from './kp.js';

const rows = [
  { time_tag: '2026-12-09T15:00:00', kp: 2, observed: 'estimated' as const },
  { time_tag: '2026-12-09T09:00:00', kp: 1.33, observed: 'observed' as const },
  { time_tag: '2026-12-09T12:00:00', kp: 1.67, observed: 'estimated' as const },
  { time_tag: '2026-12-10T00:00:00', kp: 4.67, observed: 'predicted' as const },
];

describe('Kp bars', () => {
  it('treats NOAA times without a zone as UTC and sorts them', () => {
    expect(utc('2026-12-09T09:00:00')).toBe('2026-12-09T09:00:00.000Z');
    expect(kpBars(rows).map((bar) => bar.t.slice(11, 13))).toEqual(['09', '12', '15', '00']);
  });

  it('skips blocks that have not started yet, even when NOAA marks them estimated', () => {
    const bars = kpBars(rows);
    expect(latestMeasured(bars, '2026-12-09T14:00:00Z')?.kp).toBe(1.67);
    expect(latestMeasured(bars, '2026-12-09T08:00:00Z')).toBeNull();
  });

  it('finds the forecast peak only among predictions', () => {
    expect(forecastPeak(kpBars(rows))).toBe(4.67);
    expect(forecastPeak([])).toBe(0);
  });
});
