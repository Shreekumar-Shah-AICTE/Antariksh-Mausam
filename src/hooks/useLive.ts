/**
 * Live data with a built-in fallback: fetches `path`, checks it with `schema`, refreshes every few
 * minutes while the tab is visible, and falls back to the recorded sample when the network fails.
 */
import { useEffect, useState } from 'react';
import type { z } from 'zod';
import { TIMING } from '../../shared/config/timing.js';
import { callJson } from '../client/api.js';

export interface Live<T> {
  readonly data: T | null;
  /** True when `data` is the recorded sample because the live route did not answer. */
  readonly offline: boolean;
}

export function useLive<T>(path: string, schema: z.ZodType<T>, fallback: () => T): Live<T> {
  const [live, setLive] = useState<Live<T>>({ data: null, offline: false });
  useEffect(() => {
    const control = new AbortController();
    const load = async () => {
      const result = await callJson({ path, signal: control.signal, timeoutMs: TIMING.clientFeedTimeoutMs }, schema);
      if (result.ok) setLive({ data: result.data, offline: false });
      else if (result.reason !== 'aborted')
        setLive((now) => (now.data !== null && !now.offline ? now : { data: fallback(), offline: true }));
    };
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, TIMING.refreshMs);
    return () => {
      control.abort();
      window.clearInterval(timer);
    };
  }, [path, schema, fallback]);
  return live;
}
