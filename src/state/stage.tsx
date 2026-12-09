/**
 * What the assistant can drive: which storm the replay shows and whether it auto-plays (a counter,
 * so asking twice works twice), plus cue events that start the radio or the quiz.
 */
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Action } from '../../shared/contracts/assistant.js';
import type { StormId } from '../../shared/contracts/magnetometer.js';
import { usePrefs } from './prefs.js';
import { showSection } from './scroll.js';

export interface Cues {
  readonly replay: number;
}

/** Cue events for features that start themselves when the assistant asks. */
export const CUE_EVENTS = { radio: 'antariksh:play-radio', quiz: 'antariksh:start-quiz' } as const;

const fire = (name: keyof typeof CUE_EVENTS): void => {
  window.dispatchEvent(new Event(CUE_EVENTS[name]));
};

/** Calls `handler` whenever the cue fires. */
export function useCue(name: keyof typeof CUE_EVENTS, handler: () => void): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    const listener = () => {
      latest.current();
    };
    window.addEventListener(CUE_EVENTS[name], listener);
    return () => {
      window.removeEventListener(CUE_EVENTS[name], listener);
    };
  }, [name]);
}

export interface Stage {
  readonly storm: StormId;
  readonly cues: Cues;
  /** Picks a storm by hand (no auto-play). */
  readonly setStorm: (storm: StormId) => void;
  readonly run: (action: Action) => void;
}

const StageContext = createContext<Stage | null>(null);

const NO_CUES: Cues = { replay: 0 };

export function StageProvider({ children }: { readonly children: ReactNode }) {
  const { setLang, setLevel } = usePrefs();
  const [storm, setStorm] = useState<StormId>('may-2024');
  const [cues, setCues] = useState<Cues>(NO_CUES);
  const cue = useCallback(() => {
    setCues((now) => ({ replay: now.replay + 1 }));
  }, []);
  const run = useCallback(
    (action: Action) => {
      switch (action.type) {
        case 'open-replay':
          setStorm(action.storm);
          cue();
          showSection('replay');
          return;
        case 'show-section':
          showSection(action.section);
          return;
        case 'set-language':
          setLang(action.lang);
          return;
        case 'set-level':
          setLevel(action.level);
          return;
        case 'play-radio':
          fire('radio');
          showSection('radio');
          return;
        case 'start-quiz':
          fire('quiz');
          showSection('learn');
      }
    },
    [cue, setLang, setLevel],
  );
  const pick = useCallback((next: StormId) => {
    setStorm(next);
    setCues(NO_CUES);
  }, []);
  const value = useMemo(() => ({ storm, cues, setStorm: pick, run }), [storm, cues, pick, run]);
  return <StageContext value={value}>{children}</StageContext>;
}

export function useStage(): Stage {
  const stage = use(StageContext);
  if (stage === null) throw new Error('useStage needs a StageProvider');
  return stage;
}
