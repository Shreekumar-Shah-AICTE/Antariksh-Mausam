import { describe, expect, it } from 'vitest';
import { RadioScript } from '../../shared/contracts/speech.js';
import { LIMITS } from '../../shared/config/limits.js';
import { quietLog, recordedSnapshot, said, scriptedModel } from '../test/fakes.js';
import { checkScript, writeScript } from './radio.js';

const script = (...texts: string[]) =>
  JSON.stringify({ turns: texts.map((text, i) => ({ speaker: i % 2 === 0 ? 'host' : 'scientist', text })) });
const request = { lang: 'hi', style: 'radio', level: 'student' } as const;

describe('Antariksh Radio', () => {
  it('keeps a clean Gemini script', async () => {
    const model = scriptedModel([said(script('नमस्ते! आज अंतरिक्ष शांत है।', 'Kp कम है, इसलिए आकाश शांत है।'))]);
    const result = await writeScript(request, recordedSnapshot(), { model, log: quietLog });
    expect(result.ok && result.value.by).toBe('gemini');
    expect(result.ok && RadioScript.safeParse(result.value).success).toBe(true);
    expect(model.seen[0]?.schema).toBeDefined();
  });

  it('rejects scripts that are not JSON, too long, transliterated, invent numbers or predict harm', () => {
    const snapshot = recordedSnapshot();
    expect(checkScript('not json', snapshot, 'en')).toBeNull();
    expect(checkScript(script('x'.repeat(300), 'y'.repeat(300), 'z'.repeat(300), 'w'.repeat(301)), snapshot, 'en')).toBeNull();
    expect(checkScript(script('Namaste! antariksh radio ma tamarum swagat chhe.'), snapshot, 'gu')).toBeNull();
    expect(checkScript(script('The wind is 987 km/s.'), snapshot, 'en')).toBeNull();
    expect(checkScript(script('GPS will suffer GPS errors tonight.'), snapshot, 'en')).toBeNull();
    expect(checkScript(script('Space is calm today.', 'Kp is low.'), snapshot, 'en')).not.toBeNull();
    expect('x'.repeat(1201).length).toBeGreaterThan(LIMITS.radio.maxTotalChars);
  });

  it.each(['en', 'hi', 'gu'] as const)('falls back to the built-in %s bulletin', async (lang) => {
    const result = await writeScript({ ...request, lang }, recordedSnapshot(), { model: scriptedModel([]), log: quietLog });
    expect(result.ok && result.value.by).toBe('rules');
    expect(result.ok && RadioScript.safeParse(result.value).success).toBe(true);
  });
});
