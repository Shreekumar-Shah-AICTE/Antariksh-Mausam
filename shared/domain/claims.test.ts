import { describe, expect, it } from 'vitest';
import { makesForbiddenClaim } from './claims.js';

describe('forbidden claims', () => {
  it.each([
    'This storm will cause power outages in Mumbai.',
    'GPS is likely to suffer GPS errors tonight.',
    'Space weather affects your health.',
    'The flare is going to make people sick.',
  ])('rejects “%s”', (text) => {
    expect(makesForbiddenClaim(text)).toBe(true);
  });

  it.each([
    'NOAA says G3 storms can cause voltage problems on power grids.',
    'Kp is 1+ today, which is quiet.',
    'Auroras were seen in Ladakh in May 2024.',
  ])('allows “%s”', (text) => {
    expect(makesForbiddenClaim(text)).toBe(false);
  });
});
