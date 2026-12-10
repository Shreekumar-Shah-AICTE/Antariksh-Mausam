/** The numbers and links in README.md are checked against the code, so the README can't drift from it. */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LIMITS } from '../shared/config/limits.js';
import { STORMS } from '../shared/data/recorded.js';
import { SWING_STATES } from '../shared/domain/magnetometer.js';
import { DEFAULT_SPEECH_MODELS, DEFAULT_TEXT_MODELS } from '../server/env.js';
import { POLICIES } from '../server/routes.js';
import { TOOL_SPECS } from '../server/services/tool-specs.js';
import { en } from '../src/i18n/en.js';

const ROOT = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
/** Prettier pads table cells, so runs of spaces are compared as one. */
const README = read('README.md').replace(/ {2,}/gu, ' ');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const grouped = (n: number) => n.toLocaleString('en-US');

describe('README.md', () => {
  it('states the rate limits that the routes enforce', () => {
    for (const policy of Object.values(POLICIES)) {
      expect(README).toContain(
        `| \`POST /api/${policy.name}\` | ${String(policy.perClient)} per ${String(policy.windowSeconds)} s | ${String(policy.perClientDaily)} | ${grouped(policy.dailyTotal)} |`,
      );
    }
  });

  it('states the request body cap', () => {
    const caps = new Set([LIMITS.chat.maxBodyBytes, LIMITS.radio.maxBodyBytes, LIMITS.speak.maxBodyBytes]);
    expect([...caps]).toEqual([8 * 1024]);
    expect(README).toContain('body cap (8 KB');
  });

  it('names the default models', () => {
    const [text, textBackup] = DEFAULT_TEXT_MODELS;
    const [speech, speechBackup] = DEFAULT_SPEECH_MODELS;
    expect(README).toContain(`Gemini (\`${text}\`, backup \`${textBackup}\`)`);
    expect(README).toContain(`Gemini TTS (\`${speech}\`, backup \`${speechBackup}\`)`);
  });

  it('counts the assistant tools, glossary words and quiz questions correctly', () => {
    const reads = TOOL_SPECS.filter((tool) => /^(get|explain)_/u.test(tool.name)).length;
    expect(README).toContain(
      `${String(TOOL_SPECS.length)} tools (${String(reads)} read data, ${String(TOOL_SPECS.length - reads)} act in the page)`,
    );
    expect(README).toContain(
      `A ${WORDS[en.learn.glossary.length] ?? '?'}-word glossary and a ${WORDS[en.learn.quiz.length] ?? '?'}-question quiz`,
    );
    expect(README).toContain(`${String(en.learn.glossary.length)} terms in 3 languages`);
  });

  it('quotes the storm replay and India thresholds from the data', () => {
    const may = STORMS['may-2024'];
    const peak = Math.max(...may.kp.map((bar) => bar.kp));
    const dip = Math.round(-Math.min(...may.dh.map((point) => point.nT)));
    expect(README).toContain(`Kp climbs to ${String(peak)} while the Alibag needle dives ${String(dip)} nT`);
    const { active, storm, severe } = SWING_STATES;
    expect(README).toContain(`(${String(active)}, ${String(storm)}, ${String(severe)} nT for active, storm, severe)`);
  });

  it('states the coverage floor and lint limits that the config enforces', () => {
    const vite = read('vite.config.ts');
    const floor = /thresholds: \{ statements: (\d+), branches: (\d+), functions: (\d+), lines: (\d+) \}/u.exec(vite);
    expect(floor).not.toBeNull();
    const [, s, b, f, l] = floor ?? [];
    expect(README).toContain(`${String(s)}% statements, ${String(b)}% branches, ${String(f)}% functions, ${String(l)}% lines`);
    const lint = read('eslint.config.js');
    expect(lint).toContain("complexity: ['error', 8]");
    expect(lint).toContain("'max-lines': ['error', { max: 200");
    expect(lint).toContain("'max-lines-per-function': ['error', { max: 40");
    expect(README).toContain('functions ≤ 40 lines (60 for components), complexity ≤ 8, files ≤ 200 lines');
  });

  it('links only to files that exist', () => {
    for (const doc of ['README.md', ...[...README.matchAll(/\]\(([A-Z_]+\.md)\)/gu)].map((m) => m[1] ?? '')]) {
      const text = read(doc);
      const links = [...text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/gu)].map((m) => (m[1] ?? '').split('#')[0] ?? '');
      for (const link of links) expect(existsSync(join(ROOT, dirname(doc), link)), `${doc} → ${link}`).toBe(true);
    }
  });
});
