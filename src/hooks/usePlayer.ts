/** One component's view of the shared player: its own phase, and play/stop under its name. */
import { useCallback, useSyncExternalStore } from 'react';
import type { SpeakRequest } from '../../shared/contracts/speech.js';
import { play, playerState, stop, subscribe } from '../client/player.js';

export interface Voice {
  readonly phase: 'idle' | 'loading' | 'playing';
  readonly mode: 'gemini' | 'browser';
  readonly play: (request: SpeakRequest) => void;
  readonly stop: () => void;
}

export function usePlayer(owner: string): Voice {
  const state = useSyncExternalStore(subscribe, playerState, playerState);
  const mine = state.owner === owner;
  const start = useCallback(
    (request: SpeakRequest) => {
      void play(owner, request);
    },
    [owner],
  );
  return { phase: mine ? state.phase : 'idle', mode: state.mode, play: start, stop };
}
