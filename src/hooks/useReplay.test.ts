/** Storm replay playback: plays forward on a timer, pauses, seeks within the record and restarts from the end. */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORMS } from '../../shared/data/recorded.js';
import { useReplay } from './useReplay.js';

const record = STORMS['may-2024'];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('storm replay playback', () => {
  it('auto-plays forward one step every 45 ms and pauses on toggle', () => {
    const { result } = renderHook(() => useReplay(record, true));
    expect(result.current.running).toBe(true);
    act(() => {
      vi.advanceTimersByTime(45 * 3);
    });
    expect(result.current.index).toBe(3);
    act(() => {
      result.current.toggle();
    });
    act(() => {
      vi.advanceTimersByTime(45 * 3);
    });
    expect(result.current.index).toBe(3);
    expect(result.current.running).toBe(false);
  });

  it('keeps seeking inside the record and restarts when played from the end', () => {
    const { result } = renderHook(() => useReplay(record, false));
    expect(result.current.running).toBe(false);
    act(() => {
      result.current.seek(-10);
    });
    expect(result.current.index).toBe(0);
    act(() => {
      result.current.seek(1_000_000);
    });
    expect(result.current.index).toBe(result.current.last);
    expect(result.current.frame).toBeDefined();
    act(() => {
      result.current.toggle();
    });
    expect(result.current.index).toBe(0);
    expect(result.current.running).toBe(true);
  });
});
