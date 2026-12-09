import { describe, expect, it } from 'vitest';
import { writtenIn } from './script.js';

describe('script check', () => {
  it('accepts Hindi and Gujarati in their own script, with Kp and NOAA in Latin, and rejects transliteration', () => {
    expect(writtenIn('नमस्ते! आज Kp 2 है, अंतरिक्ष शांत है।', 'hi')).toBe(true);
    expect(writtenIn('નમસ્તે! આજે Kp 2 છે અને NOAA કહે છે કે અવકાશ શાંત છે.', 'gu')).toBe(true);
    expect(writtenIn('Namaste! antariksh radio ma tamarum swagat chhe.', 'gu')).toBe(false);
    expect(writtenIn('Namaste! aaj antariksh shant hai.', 'hi')).toBe(false);
    expect(writtenIn('Any English text.', 'en')).toBe(true);
    expect(writtenIn('2 · 3', 'hi')).toBe(false);
  });
});
