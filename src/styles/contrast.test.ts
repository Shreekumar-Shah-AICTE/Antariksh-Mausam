/** WCAG 2.2 contrast for every text/background pair the stylesheet uses, computed from tokens.css itself. */
import { describe, expect, it } from 'vitest';
import css from './tokens.css?raw';

const token = (name: string): string => {
  const found = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'iu').exec(css)?.[1];
  if (found === undefined) throw new Error(`missing --${name}`);
  return found;
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

const TEXT = ['text', 'muted', 'gold', 'teal', 'violet', 'quiet', 'active', 'storm', 'severe'];
const BACKGROUNDS = ['bg', 'surface', 'surface-2'];

describe('colour contrast (WCAG AA, 4.5:1 for body text)', () => {
  it.each(TEXT.flatMap((fg) => BACKGROUNDS.map((bg) => [fg, bg] as const)))('--%s on --%s', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['gold', 'teal', 'quiet', 'active', 'storm', 'severe'])('dark text on --%s buttons and badges', (fill) => {
    expect(contrast(token('on-accent'), token(fill))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(BACKGROUNDS)('the focus ring stands out on --%s (3:1 for non-text UI)', (bg) => {
    expect(contrast(token('gold'), token(bg))).toBeGreaterThanOrEqual(3);
  });
});
