/** The Gemini adapters with the SDK replaced: request shape, answer reading, WAV wrapping and key/model fallback. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VOICE_PRESETS } from '../../shared/config/voices.js';
import { quietLog } from '../test/fakes.js';

const generateContent = vi.fn();
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
  ThinkingLevel: { LOW: 'LOW' },
}));

const { geminiText, readAnswer, toContents } = await import('./gemini-text.js');
const { geminiSpeech, speechConfig, speechContents } = await import('./gemini-speech.js');

const plan = { keys: ['key-a', 'key-b'], models: ['model-1'], timeoutMs: 5_000, budgetMs: 20_000, maxAttempts: 4 };
const clock = { now: () => 0 };
const request = {
  system: 'Be brief.',
  turns: [{ role: 'user', text: 'Kp?' }] as const,
  tools: [{ name: 'get_current_conditions', description: 'Now', parameters: { type: 'object' } }],
  maxOutputTokens: 100,
};

beforeEach(() => {
  generateContent.mockReset();
});

describe('Gemini text', () => {
  it('sends the system prompt and tools, and returns text with the model used', async () => {
    generateContent.mockResolvedValueOnce({ text: 'Quiet.', candidates: [{ content: { parts: [{ text: 'Quiet.' }] } }] });
    const answer = await geminiText({ plan, clock, log: quietLog }).generate(request);
    expect(answer).toEqual({ ok: true, value: { kind: 'text', text: 'Quiet.', model: 'model-1' } });
    const sent = generateContent.mock.calls[0]?.[0] as { config: Record<string, unknown> };
    expect(sent.config['systemInstruction']).toBe('Be brief.');
    expect(JSON.stringify(sent.config['tools'])).toContain('get_current_conditions');
  });

  it('moves to the fallback key when the first one fails', async () => {
    generateContent.mockRejectedValueOnce(Object.assign(new Error('quota'), { status: 429 })).mockResolvedValueOnce({ text: 'Hi' });
    const answer = await geminiText({ plan, clock, log: quietLog }).generate(request);
    expect(answer.ok).toBe(true);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('reads tool calls with their thought signatures', () => {
    const step = readAnswer({
      candidates: [{ content: { parts: [{ functionCall: { name: 'show_card', args: { card: 'kp' } }, thoughtSignature: 'sig' }] } }],
    } as never);
    expect(step).toEqual({ kind: 'calls', calls: [{ name: 'show_card', args: { card: 'kp' }, signature: 'sig' }] });
  });

  it('replays calls and results in the shape Gemini expects', () => {
    const contents = toContents([
      { role: 'call', calls: [{ name: 'show_card', args: {}, signature: 's' }] },
      { role: 'result', results: [{ name: 'show_card', output: { done: true } }] },
    ]);
    expect(contents[0]).toMatchObject({ role: 'model', parts: [{ functionCall: { name: 'show_card' }, thoughtSignature: 's' }] });
    expect(contents[1]).toMatchObject({ role: 'user', parts: [{ functionResponse: { name: 'show_card' } }] });
  });
});

describe('Gemini speech', () => {
  const two = {
    turns: [
      { speaker: 'host', text: 'Namaste' },
      { speaker: 'scientist', text: 'Kp is low' },
    ],
    lang: 'hi',
    preset: VOICE_PRESETS.radio,
  } as const;

  it('uses one voice per speaker for a dialogue, one voice for a single speaker', () => {
    expect(speechConfig(two)).toHaveProperty('multiSpeakerVoiceConfig');
    const solo = { ...two, turns: [two.turns[0]] };
    expect(speechConfig(solo)).toHaveProperty('voiceConfig');
    expect(JSON.stringify(speechContents(solo))).toContain('hi-IN');
    expect(speechContents(solo)[0]?.parts?.[0]?.text).toBe('Namaste');
  });

  it('wraps the returned PCM as WAV, and fails over when no audio comes back', async () => {
    const pcm = Buffer.from(new Uint8Array(96)).toString('base64');
    generateContent
      .mockResolvedValueOnce({ candidates: [{ content: { parts: [{ text: 'no audio' }] } }] })
      .mockResolvedValueOnce({ candidates: [{ content: { parts: [{ inlineData: { data: pcm, mimeType: 'audio/L16;rate=24000' } }] } }] });
    const spoken = await geminiSpeech({ plan, clock, log: quietLog }).speak(two);
    expect(spoken.ok && new TextDecoder().decode(spoken.value.wav.slice(0, 4))).toBe('RIFF');
    expect(spoken.ok && spoken.value.wav.length).toBe(96 + 44);
  });
});
