/**
 * Gemini speech (TTS). One speaker reads aloud; two speakers get Gemini's multi-speaker voices.
 * The style instruction says how to sound; the script says what to say, and nothing else is read.
 */
import { GoogleGenAI, type Content, type GenerateContentResponse } from '@google/genai';
import { LANGUAGE_INFO } from '../../shared/config/languages.js';
import { SPEAKER_NAMES } from '../../shared/config/voices.js';
import type { Clock, Logger, SpeechModel, SpeechRequest } from '../ports/index.js';
import { firstSuccess, type AttemptPlan, type ProviderCall } from './attempts.js';
import { asWav } from './wav.js';

const speakersOf = (request: SpeechRequest) => [...new Set(request.turns.map((turn) => turn.speaker))];

/**
 * What the speech model receives: only the words to say. How to sound travels as Gemini speech
 * metadata (one style for one voice, one per speaker for two), so the model never reads it aloud.
 */
export function speechContents(request: SpeechRequest): Content[] {
  const language = LANGUAGE_INFO[request.lang].bcp47;
  if (speakersOf(request).length === 1) {
    const text = request.turns.map((turn) => turn.text).join('\n');
    return [{ role: 'user', parts: [{ text, speechMetadata: { style: `${request.preset.instruction} Speak in ${language}.` } }] }];
  }
  const parts = request.turns.map((turn) => ({
    text: turn.text,
    speechMetadata: { speaker: SPEAKER_NAMES[turn.speaker], style: request.preset.styles[turn.speaker] },
  }));
  return [{ role: 'user', parts }];
}

/** Voice settings: one prebuilt voice, or one per speaker. */
export function speechConfig(request: SpeechRequest) {
  const speakers = speakersOf(request);
  const [only] = speakers;
  if (speakers.length === 1 && only !== undefined) {
    return { voiceConfig: { prebuiltVoiceConfig: { voiceName: request.preset.voices[only] } } };
  }
  return {
    multiSpeakerVoiceConfig: {
      speakerVoiceConfigs: speakers.map((speaker) => ({
        speaker: SPEAKER_NAMES[speaker],
        voiceConfig: { prebuiltVoiceConfig: { voiceName: request.preset.voices[speaker] } },
      })),
    },
  };
}

/** The parts of the first candidate (none when the answer is empty). */
const partsOf = (response: GenerateContentResponse) => response.candidates?.[0]?.content?.parts ?? [];

/** The first audio part of a speech answer, if any. */
function audioPart(response: GenerateContentResponse): { data: string; mimeType: string } | null {
  const inline = partsOf(response).find((part) => part.inlineData?.data !== undefined)?.inlineData;
  return inline?.data === undefined ? null : { data: inline.data, mimeType: inline.mimeType ?? '' };
}

/** The real provider call: returns WAV bytes or throws. */
export function geminiSpeechCall(request: SpeechRequest): ProviderCall<Uint8Array> {
  return async (key, model, signal) => {
    const ai = new GoogleGenAI({ apiKey: key });
    const response = await ai.models.generateContent({
      model,
      contents: speechContents(request),
      config: { responseModalities: ['AUDIO'], speechConfig: speechConfig(request), abortSignal: signal },
    });
    const audio = audioPart(response);
    if (audio === null) throw new Error('No audio in the answer.');
    return asWav(Uint8Array.from(Buffer.from(audio.data, 'base64')), audio.mimeType);
  };
}

export interface GeminiSpeechOptions {
  readonly plan: AttemptPlan;
  readonly clock: Clock;
  readonly log: Logger;
  readonly call?: (request: SpeechRequest) => ProviderCall<Uint8Array>;
}

export function geminiSpeech(options: GeminiSpeechOptions): SpeechModel {
  const makeCall = options.call ?? geminiSpeechCall;
  return {
    async speak(request) {
      const result = await firstSuccess(options.plan, makeCall(request), {
        now: () => options.clock.now(),
        log: options.log,
        task: 'speech',
      });
      return result.ok ? { ok: true, value: { wav: result.value.value, model: result.value.model } } : result;
    },
  };
}
