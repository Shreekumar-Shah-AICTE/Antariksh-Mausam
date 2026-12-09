/** Every language is complete and really translated, and the built-in answers exist in each. */
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../shared/config/languages.js';
import { RECORDED_AT, RECORDED_FEEDS, RECORDED_READINGS } from '../shared/data/recorded.js';
import { ruleReply } from '../shared/domain/answers.js';
import { bulletinFacts, ruleBulletin } from '../shared/domain/bulletin.js';
import { buildSnapshot } from '../shared/domain/snapshot.js';
import { COPY } from '../src/i18n/index.js';

type Leaf = [string, string];

function leaves(value: unknown, path = ''): Leaf[] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return [[path, (value as (...a: number[]) => string)(1, 2)]];
  if (Array.isArray(value)) return value.flatMap((item, i) => leaves(item, `${path}[${String(i)}]`));
  if (typeof value === 'object' && value !== null)
    return Object.entries(value).flatMap(([k, v]) => leaves(v, path === '' ? k : `${path}.${k}`));
  return [];
}

const english = new Map(leaves(COPY.en));

describe.each(['hi', 'gu'] as const)('%s copy', (lang) => {
  const own = leaves(COPY[lang]);

  it('has every English key and no empty strings', () => {
    expect(own.map(([path]) => path).sort()).toEqual([...english.keys()].sort());
    expect(own.filter(([, text]) => text.trim() === '').map(([path]) => path)).toEqual([]);
  });

  it('is translated, not copied', () => {
    const same = own.filter(([path, text]) => text === english.get(path) && /[a-z]{4,}/iu.test(text));
    expect(same.length / own.length).toBeLessThan(0.1);
  });
});

describe.each(LANGUAGES)('built-in answers in %s', (lang) => {
  const snapshot = buildSnapshot(RECORDED_READINGS, RECORDED_FEEDS, RECORDED_AT);

  it('gives a chat reply and a bulletin', () => {
    expect(ruleReply(snapshot, lang).text.length).toBeGreaterThan(20);
    expect(ruleBulletin(bulletinFacts(snapshot), lang).length).toBeGreaterThan(1);
  });
});
