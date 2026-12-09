import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { MAX_LEVEL } from '../config/scales.js';
import { flareFlux, gLevel, kpLabel, levelWord, rLevel, sLevel, toLevel } from './scale.js';

describe('NOAA scales', () => {
  it.each([
    [0, 0],
    [4.67, 1], // Kp 5- rounds to 5: G1, as NOAA labels it
    [5, 1],
    [6, 2],
    [7.33, 3],
    [8.67, 4], // Kp 9- is still G4
    [9, 5],
  ])('Kp %s is G%s', (kp, level) => {
    expect(gLevel(kp)).toBe(level);
  });

  it.each([
    ['C9.9', 0],
    ['M1.0', 1],
    ['M5', 2],
    ['X1', 3],
    ['X10', 4],
    ['X20', 5],
  ])('flare %s is R%s', (label, level) => {
    expect(rLevel(flareFlux(label))).toBe(level);
  });

  it.each([
    [9.9, 0],
    [10, 1],
    [100, 2],
    [1_000, 3],
    [10_000, 4],
    [100_000, 5],
  ])('%s pfu is S%s', (pfu, level) => {
    expect(sLevel(pfu)).toBe(level);
  });

  it('reads flare labels in any case and rejects nonsense', () => {
    expect(flareFlux(' x2.5 ')).toBeCloseTo(2.5e-4);
    expect(flareFlux('Q9')).toBe(0);
    expect(flareFlux('')).toBe(0);
  });

  it('labels Kp in thirds the way NOAA writes it', () => {
    expect(kpLabel(1.33)).toBe('1+');
    expect(kpLabel(3.67)).toBe('4-');
    expect(kpLabel(5)).toBe('5');
  });

  it('names every level', () => {
    expect(levelWord(0)).toBe('none');
    expect(levelWord(5)).toBe('extreme');
    expect(levelWord(9)).toBe('none');
  });

  it('never leaves the 0–5 range, and G never falls as Kp rises', () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true, min: -1e6, max: 1e6 }), (value) => {
        const level = toLevel(value);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(MAX_LEVEL);
      }),
    );
    fc.assert(
      fc.property(fc.double({ noNaN: true, min: 0, max: 9 }), fc.double({ noNaN: true, min: 0, max: 9 }), (a, b) => {
        const [low, high] = a <= b ? [a, b] : [b, a];
        expect(gLevel(low)).toBeLessThanOrEqual(gLevel(high));
      }),
    );
  });
});
