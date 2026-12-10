/** The one audio player: Gemini's voice first, the browser's voice as the fallback, and never two sounds at once. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SpeakRequest } from '../../shared/contracts/speech.js';
import { fakeApi } from '../test/server.js';
import { play, playerState, stop, subscribe } from './player.js';

const request: SpeakRequest = {
  lang: 'hi',
  style: 'radio',
  turns: [
    { speaker: 'host', text: 'नमस्ते, आज अंतरिक्ष शांत है।' },
    { speaker: 'scientist', text: 'Kp दो है।' },
  ],
};

const wav = () => new Response(new Blob(['RIFF']), { headers: { 'content-type': 'audio/wav' } });

class FakeUtterance {
  static made: FakeUtterance[] = [];
  lang = '';
  pitch = 1;
  voice: unknown = null;
  onend: (() => void) | null = null;
  constructor(readonly text: string) {
    FakeUtterance.made.push(this);
  }
}

function giveBrowserSpeech() {
  const speech = { getVoices: () => [{ lang: 'hi_IN' }], speak: vi.fn(), cancel: vi.fn() };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: speech });
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return speech;
}

const revoke = vi.fn();

beforeEach(() => {
  FakeUtterance.made = [];
  revoke.mockClear();
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: vi.fn(() => 'blob:voice') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: revoke });
});

afterEach(() => {
  stop();
  Reflect.deleteProperty(window, 'speechSynthesis');
});

describe('audio player', () => {
  it('plays the Gemini voice for its owner and tells subscribers', async () => {
    fakeApi({ '/api/speak': wav });
    const heard = vi.fn();
    const unsubscribe = subscribe(heard);
    await play('message-1', request);
    expect(playerState()).toEqual({ owner: 'message-1', phase: 'playing', mode: 'gemini' });
    expect(heard).toHaveBeenCalled();
    unsubscribe();
    stop();
    expect(playerState()).toEqual({ owner: null, phase: 'idle', mode: 'gemini' });
    expect(revoke).toHaveBeenCalledWith('blob:voice');
  });

  it('falls back to two browser voices when the Gemini voice is unavailable', async () => {
    fakeApi({});
    const speech = giveBrowserSpeech();
    await play('radio', request);
    expect(speech.speak).toHaveBeenCalledTimes(2);
    expect(playerState()).toEqual({ owner: 'radio', phase: 'playing', mode: 'browser' });
    const [host, scientist] = FakeUtterance.made;
    expect(host?.lang).toBe('hi-IN');
    expect(host?.pitch).toBeGreaterThan(scientist?.pitch ?? 1);
    scientist?.onend?.();
    expect(playerState().phase).toBe('idle');
  });

  it('falls back when the browser blocks playback, and goes quiet without any speech engine', async () => {
    fakeApi({ '/api/speak': wav });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('blocked'));
    await play('message-2', request);
    await vi.waitFor(() => {
      expect(playerState().phase).toBe('idle');
    });
  });

  it('drops an answer that arrives after it was stopped', async () => {
    fakeApi({ '/api/speak': wav });
    const pending = play('message-3', request);
    expect(playerState().phase).toBe('loading');
    stop();
    await pending;
    expect(playerState()).toEqual({ owner: null, phase: 'idle', mode: 'gemini' });
  });
});
