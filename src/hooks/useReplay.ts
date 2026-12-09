/** Storm replay playback: a position in the magnetometer series that advances while playing. */
import { useEffect, useMemo, useState } from 'react';
import type { StormRecord } from '../../shared/contracts/magnetometer.js';
import { frameAt, moments, type Frame, type Moment } from '../../shared/domain/replay.js';

/** One step (ten minutes of storm) every 45 ms: three days in about 20 seconds. */
const STEP_MS = 45;

export interface Replay {
  readonly index: number;
  readonly last: number;
  readonly running: boolean;
  readonly frame: Frame;
  readonly moments: readonly Moment[];
  readonly toggle: () => void;
  readonly seek: (index: number) => void;
}

export function useReplay(record: StormRecord, autoPlay: boolean): Replay {
  const last = record.dh.length - 1;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const found = useMemo(() => moments(record), [record]);
  const running = playing && index < last;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setIndex((now) => Math.min(now + 1, last));
    }, STEP_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [running, last]);
  const toggle = () => {
    if (running) {
      setPlaying(false);
      return;
    }
    if (index >= last) setIndex(0);
    setPlaying(true);
  };
  const seek = (next: number) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(last, next)));
  };
  return { index, last, running, frame: frameAt(record, index, found), moments: found, toggle, seek };
}
