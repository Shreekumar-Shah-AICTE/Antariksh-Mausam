/** Stand-ins used when no Gemini key is configured: they report "unavailable", so built-in text is used. */
import { fail } from '../../shared/contracts/result.js';
import type { SpeechModel, TextModel } from '../ports/index.js';

export const offlineText: TextModel = {
  generate: () => Promise.resolve(fail('unavailable', 'no model key configured')),
};

export const offlineSpeech: SpeechModel = {
  speak: () => Promise.resolve(fail('unavailable', 'no model key configured')),
};
