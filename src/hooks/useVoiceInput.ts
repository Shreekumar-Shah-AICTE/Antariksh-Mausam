/**
 * Speak a question instead of typing it: the Web Speech API's recognizer in the chosen language.
 * Hidden when the browser has none (Firefox, some in-app browsers).
 */
import { useCallback, useEffect, useRef, useState } from 'react';

interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  abort: () => void;
}

type RecognitionClass = new () => Recognition;

/** The browser's recognizer class, if it has one. */
function recognizer(): RecognitionClass | null {
  const scope = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export interface VoiceInput {
  readonly supported: boolean;
  readonly listening: boolean;
  readonly listen: () => void;
}

export function useVoiceInput(bcp47: string, onText: (text: string) => void): VoiceInput {
  const [listening, setListening] = useState(false);
  const active = useRef<Recognition | null>(null);
  const Kind = recognizer();
  useEffect(() => () => active.current?.abort(), []);
  const listen = useCallback(() => {
    if (Kind === null || active.current !== null) return;
    const recognition = new Kind();
    recognition.lang = bcp47;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript ?? '';
      if (text.trim() !== '') onText(text);
    };
    recognition.onend = () => {
      active.current = null;
      setListening(false);
    };
    recognition.onerror = recognition.onend;
    active.current = recognition;
    setListening(true);
    recognition.start();
  }, [Kind, bcp47, onText]);
  return { supported: Kind !== null, listening, listen };
}
