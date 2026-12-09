import { describe, expect, it } from 'vitest';
import { minutesAndSeconds, minutesFromL1 } from './arrival.js';
import { busiest, stateOf, waveStates } from './waves.js';
import { headlineOf, latestHeadlines } from './alerts.js';

describe('the three waves', () => {
  it('maps a level and a busy flag to a state', () => {
    expect([stateOf(0, false), stateOf(0, true), stateOf(1, false), stateOf(3, false)]).toEqual(['quiet', 'active', 'storm', 'severe']);
    expect(busiest(['quiet', 'severe', 'active'])).toBe('severe');
    expect(busiest([])).toBe('quiet');
  });

  it('marks particles active in fast wind or a south-pointing field', () => {
    const calm = { r: 0, s: 0, g: 0, kp: 1, windSpeed: 400, bz: 2 } as const;
    expect(waveStates(calm).particles.state).toBe('quiet');
    expect(waveStates({ ...calm, windSpeed: 700 }).particles.state).toBe('active');
    expect(waveStates({ ...calm, bz: -15 }).particles.state).toBe('active');
    expect(waveStates({ ...calm, g: 4, kp: 8 }).cloud.state).toBe('severe');
  });
});

describe('arrival times', () => {
  it('turns wind speed into minutes from L1 and refuses nonsense', () => {
    expect(minutesFromL1(400)).toBe(63); // 1.5 million km at 400 km/s
    expect(minutesFromL1(0)).toBeNull();
    expect(minutesFromL1(Number.NaN)).toBeNull();
    expect(minutesAndSeconds(499)).toEqual({ minutes: 8, seconds: 19 });
  });
});

describe('NOAA alert headlines', () => {
  const message = (code: string, line: string) => `Space Weather Message Code: ${code}\r\nSerial Number: 1\r\n\r\n${line}\r\n`;

  it('reads the code and headline and tells forecasts from observations', () => {
    expect(headlineOf(message('WARK04', 'WARNING: Geomagnetic K-index of 4 expected'), 't')).toMatchObject({
      code: 'WARK04',
      kind: 'official-forecast',
    });
    expect(headlineOf(message('ALTK05', 'ALERT: Geomagnetic K-index of 5'), 't')?.kind).toBe('observed');
    expect(headlineOf('no headline here', 't')).toBeNull();
  });

  it('keeps the newest message per code, up to the limit', () => {
    const rows = [
      { message: message('ALTK05', 'ALERT: old'), issue_datetime: '2026-12-08 10:00' },
      { message: message('ALTK05', 'ALERT: new'), issue_datetime: '2026-12-09 10:00' },
      { message: message('WARK04', 'WARNING: soon'), issue_datetime: '2026-12-09 09:00' },
    ];
    expect(latestHeadlines(rows, 5).map((h) => h.title)).toEqual(['ALERT: new', 'WARNING: soon']);
    expect(latestHeadlines(rows, 1)).toHaveLength(1);
  });
});
