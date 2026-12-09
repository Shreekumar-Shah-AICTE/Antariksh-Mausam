/**
 * Antariksh Radio: asks /api/radio for today's script (Gemini, checked on the server), falls back
 * to the built-in script, then voices it through the shared player.
 */
import { useCallback, useRef, useState } from 'react';
import type { RadioStyle } from '../../shared/config/languages.js';
import { TIMING } from '../../shared/config/timing.js';
import type { Snapshot } from '../../shared/contracts/snapshot.js';
import { RadioScript } from '../../shared/contracts/speech.js';
import { bulletinFacts, ruleBulletin } from '../../shared/domain/bulletin.js';
import { callJson } from '../client/api.js';
import { usePrefs } from '../state/prefs.js';
import { usePlayer, type Voice } from './usePlayer.js';

export interface Radio {
  readonly writing: boolean;
  readonly script: RadioScript | null;
  readonly voice: Voice;
  readonly start: (style: RadioStyle) => void;
}

/** The built-in bulletin for this snapshot. */
export function ruleScript(snapshot: Snapshot, lang: RadioScript['lang'], style: RadioStyle): RadioScript {
  const turns = ruleBulletin(bulletinFacts(snapshot), lang);
  return { turns, lang, style, basedOn: snapshot.generatedAt, sources: ['noaa-swpc', 'noaa-goes', 'noaa-rtsw'], by: 'rules' };
}

export function useRadio(snapshot: Snapshot | null): Radio {
  const { lang, level } = usePrefs();
  const voice = usePlayer('radio');
  const [writing, setWriting] = useState(false);
  const [script, setScript] = useState<RadioScript | null>(null);
  const control = useRef<AbortController | null>(null);
  const { play } = voice;
  const start = useCallback(
    (style: RadioStyle) => {
      if (snapshot === null) return;
      control.current?.abort();
      const mine = new AbortController();
      control.current = mine;
      setWriting(true);
      const body = { lang, style, level };
      void callJson({ path: '/api/radio', body, signal: mine.signal, timeoutMs: TIMING.clientChatTimeoutMs }, RadioScript).then(
        (result) => {
          if (mine.signal.aborted) return;
          const next = result.ok ? result.data : ruleScript(snapshot, lang, style);
          setScript(next);
          setWriting(false);
          play({ turns: next.turns, lang: next.lang, style });
        },
      );
    },
    [lang, level, play, snapshot],
  );
  return { writing, script, voice, start };
}
