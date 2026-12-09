/** Antariksh Radio voice presets: a Gemini voice per speaker and a plain-words style instruction. */
import type { RadioStyle, Speaker } from './languages.js';

export interface VoicePreset {
  readonly voices: Readonly<Record<Speaker, string>>;
  /** The style of a one-voice script (Gemini speech metadata): how to sound, never read aloud. */
  readonly instruction: string;
  /** Per-speaker style notes for the two-voice bulletin (Gemini speech metadata). */
  readonly styles: Readonly<Record<Speaker, string>>;
}

export const VOICE_PRESETS: Readonly<Record<RadioStyle, VoicePreset>> = {
  radio: {
    voices: { host: 'Puck', scientist: 'Charon' },
    instruction: 'Perform this as an upbeat, warm Indian FM radio space-weather bulletin: energetic, smiling and clear.',
    styles: { host: 'upbeat, warm FM radio host, smiling', scientist: 'clear, friendly expert, lightly excited' },
  },
  teacher: {
    voices: { host: 'Kore', scientist: 'Orus' },
    instruction: 'Perform this like a patient, friendly school teacher explaining to a class: clear, warm, measured pace.',
    styles: { host: 'friendly teacher, warm and encouraging', scientist: 'patient explainer, measured pace' },
  },
  story: {
    voices: { host: 'Leda', scientist: 'Zephyr' },
    instruction: 'Perform this like a storyteller for children: gentle wonder, expressive, a little slower than normal.',
    styles: { host: 'storyteller for children, full of wonder', scientist: 'gentle, playful, slow and clear' },
  },
  calm: {
    voices: { host: 'Aoede', scientist: 'Charon' },
    instruction: 'Perform this calmly and clearly, like a news reader: steady pace, neutral and reassuring.',
    styles: { host: 'calm news reader, steady and reassuring', scientist: 'calm, precise, neutral' },
  },
};

/** Speaker names as the speech model hears them in a two-voice script. */
export const SPEAKER_NAMES: Readonly<Record<Speaker, string>> = { host: 'Host', scientist: 'Scientist' };
