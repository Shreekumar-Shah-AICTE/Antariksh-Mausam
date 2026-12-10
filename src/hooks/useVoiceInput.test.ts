/** Voice questions: the browser's recognizer in the chosen language, hidden when there is none. */
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useVoiceInput } from './useVoiceInput.js';

interface ResultEvent {
  readonly results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

class FakeRecognition {
  static made: FakeRecognition[] = [];
  lang = '';
  interimResults = true;
  maxAlternatives = 0;
  onresult: ((event: ResultEvent) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  start = vi.fn();
  abort = vi.fn();
  constructor() {
    FakeRecognition.made.push(this);
  }
}

const heard = (transcript: string): ResultEvent => ({ results: [[{ transcript }]] });

describe('voice input', () => {
  it('is hidden when the browser has no recognizer', () => {
    const onText = vi.fn();
    const { result } = renderHook(() => useVoiceInput('en-IN', onText));
    expect(result.current.supported).toBe(false);
    act(() => {
      result.current.listen();
    });
    expect(result.current.listening).toBe(false);
  });

  it('listens once in the chosen language and passes on what it heard', () => {
    FakeRecognition.made = [];
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
    const onText = vi.fn();
    const { result, unmount } = renderHook(() => useVoiceInput('gu-IN', onText));
    expect(result.current.supported).toBe(true);
    act(() => {
      result.current.listen();
      result.current.listen();
    });
    expect(FakeRecognition.made).toHaveLength(1);
    const recognition = FakeRecognition.made[0];
    expect(recognition?.lang).toBe('gu-IN');
    expect(recognition?.start).toHaveBeenCalledOnce();
    expect(result.current.listening).toBe(true);
    act(() => {
      recognition?.onresult?.(heard('   '));
      recognition?.onresult?.(heard('આજે અવકાશ કેવું છે?'));
      recognition?.onend?.();
    });
    expect(onText).toHaveBeenCalledExactlyOnceWith('આજે અવકાશ કેવું છે?');
    expect(result.current.listening).toBe(false);
    act(() => {
      result.current.listen();
    });
    unmount();
    expect(FakeRecognition.made[1]?.abort).toHaveBeenCalledOnce();
  });
});
