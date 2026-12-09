/**
 * The assistant conversation. Sends the last few turns to /api/chat; if Gemini or the network
 * fails, answers with the built-in summary of the same snapshot. Actions in a reply run at once.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { LIMITS } from '../../shared/config/limits.js';
import { TIMING } from '../../shared/config/timing.js';
import { ChatReply, type ChatMessage } from '../../shared/contracts/assistant.js';
import type { Snapshot } from '../../shared/contracts/snapshot.js';
import { ruleReply } from '../../shared/domain/answers.js';
import { callJson } from '../client/api.js';
import { usePrefs } from '../state/prefs.js';
import { useStage } from '../state/stage.js';

export type Entry =
  | { readonly id: number; readonly role: 'user'; readonly text: string }
  | { readonly id: number; readonly role: 'model'; readonly reply: ChatReply; readonly note: 'limited' | 'failed' | null };

/** The turns the server sees: the newest ones that fit the limits. */
export function toMessages(entries: readonly Entry[]): ChatMessage[] {
  return entries
    .map((entry): ChatMessage => ({
      role: entry.role,
      text: (entry.role === 'user' ? entry.text : entry.reply.text).slice(0, LIMITS.chat.maxChars),
    }))
    .slice(-LIMITS.chat.maxTurns);
}

export interface Chat {
  readonly entries: readonly Entry[];
  readonly busy: boolean;
  readonly ask: (text: string) => void;
}

export function useChat(snapshot: Snapshot | null): Chat {
  const { lang, level } = usePrefs();
  const { run } = useStage();
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const control = useRef<AbortController | null>(null);
  const nextId = useRef(0);
  useEffect(() => () => control.current?.abort(), []);
  const ask = useCallback(
    (question: string) => {
      const text = question.trim().slice(0, LIMITS.chat.maxChars);
      if (text === '' || busy || snapshot === null) return;
      const asked: Entry = { id: (nextId.current += 1), role: 'user', text };
      const history = [...entries, asked];
      setEntries(history);
      setBusy(true);
      control.current = new AbortController();
      const body = { messages: toMessages(history), lang, level };
      void callJson({ path: '/api/chat', body, signal: control.current.signal, timeoutMs: TIMING.clientChatTimeoutMs }, ChatReply).then(
        (result) => {
          if (!result.ok && result.reason === 'aborted') return;
          const reply = result.ok ? result.data : ruleReply(snapshot, lang);
          const note = result.ok ? null : result.reason === 'limited' ? 'limited' : 'failed';
          setEntries((now) => [...now, { id: (nextId.current += 1), role: 'model', reply, note }]);
          setBusy(false);
          reply.actions.forEach(run);
        },
      );
    },
    [busy, entries, lang, level, run, snapshot],
  );
  return { entries, busy, ask };
}
