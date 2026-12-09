import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { asciiDigits, matches, numbersIn, unknownNumbers } from './numbers.js';

describe('number checks on model text', () => {
  it('reads Devanagari and Gujarati digits', () => {
    expect(asciiDigits('केपी ४ और ૫')).toBe('केपी 4 और 5');
    expect(numbersIn('Kp ४.३३, speed 1,250 km/s')).toEqual([4.33, 1250]);
  });

  it('allows small counts, years and values close to a known number', () => {
    expect(matches(7, [])).toBe(true);
    expect(matches(2024, [])).toBe(true);
    expect(matches(421, [419])).toBe(true);
    expect(matches(4.9, [4.33])).toBe(false);
  });

  it('flags only the invented numbers', () => {
    expect(unknownNumbers('Wind 419 km/s, Kp 1.33, storm of 2003, 950 km/s gusts', [419, 1.33])).toEqual([950]);
  });

  it('accepts every allowed number it is given', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 32, max: 1_000_000 }), { minLength: 1, maxLength: 8 }), (allowed) => {
        expect(unknownNumbers(allowed.join(' and '), allowed)).toEqual([]);
      }),
    );
  });
});
