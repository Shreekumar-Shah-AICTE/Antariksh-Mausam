/**
 * The one audio player: read-aloud and the radio share it, so two voices never talk at once.
 * Plays Gemini's WAV from /api/speak; if that fails, the browser's own speech reads the turns.
 * A tiny external store, read by React through useSyncExternalStore.
 */
import { LANGUAGE_INFO } from '../../shared/config/languages.js';
import { TIMING } from '../../shared/config/timing.js';
import type { SpeakRequest, Turn } from '../../shared/contracts/speech.js';
import { callAudio } from './api.js';

export interface PlayerState {
  /** Who started the current sound: a message id, "radio", or null when silent. */
  readonly owner: string | null;
  readonly phase: 'idle' | 'loading' | 'playing';
  readonly mode: 'gemini' | 'browser';
}

const IDLE: PlayerState = { owner: null, phase: 'idle', mode: 'gemini' };
let state = IDLE;
const listeners = new Set<() => void>();
let audio: HTMLAudioElement | null = null;
let objectUrl: string | null = null;
let control: AbortController | null = null;

function set(next: PlayerState): void {
  state = next;
  listeners.forEach((listener) => {
    listener();
  });
}

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const playerState = (): PlayerState => state;

const hasSpeechSynthesis = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Stops whatever is playing or loading. */
export function stop(): void {
  control?.abort();
  control = null;
  audio?.pause();
  audio = null;
  if (objectUrl !== null) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
  if (hasSpeechSynthesis()) window.speechSynthesis.cancel();
  set(IDLE);
}

/** Pitch per speaker, so the browser fallback still sounds like two people. */
const PITCH = { host: 1.1, scientist: 0.85 } as const;

/** Reads the turns with the browser's speech engine in the chosen language. */
function browserSpeak(owner: string, turns: readonly Turn[], bcp47: string): void {
  if (!hasSpeechSynthesis() || turns.length === 0) {
    set(IDLE);
    return;
  }
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(bcp47.slice(0, 2)));
  turns.forEach((turn, index) => {
    const utterance = new SpeechSynthesisUtterance(turn.text);
    utterance.lang = bcp47;
    utterance.pitch = PITCH[turn.speaker];
    if (voice !== undefined) utterance.voice = voice;
    if (index === turns.length - 1) utterance.onend = stop;
    window.speechSynthesis.speak(utterance);
  });
  set({ owner, phase: 'playing', mode: 'browser' });
}

function playBlob(owner: string, blob: Blob, fallback: () => void): void {
  objectUrl = URL.createObjectURL(blob);
  audio = new Audio(objectUrl);
  audio.onended = stop;
  set({ owner, phase: 'playing', mode: 'gemini' });
  audio.play().catch(fallback);
}

/** Speaks `request` for `owner`: Gemini voice first, browser voice if that fails. */
export async function play(owner: string, request: SpeakRequest): Promise<void> {
  stop();
  const mine = new AbortController();
  control = mine;
  set({ owner, phase: 'loading', mode: 'gemini' });
  const fallback = () => {
    browserSpeak(owner, request.turns, LANGUAGE_INFO[request.lang].bcp47);
  };
  const result = await callAudio({ path: '/api/speak', body: request, signal: mine.signal, timeoutMs: TIMING.clientSpeechTimeoutMs });
  if (mine.signal.aborted) return;
  if (result.ok) playBlob(owner, result.data, fallback);
  else fallback();
}
