/** Test doubles for the ports: a scripted text model, a speech model, a counting limiter and a quiet logger. */
import { fail, ok, type Result } from '../../shared/contracts/result.js';
import { RECORDED_AT, RECORDED_FEEDS, RECORDED_READINGS } from '../../shared/data/recorded.js';
import { buildSnapshot } from '../../shared/domain/snapshot.js';
import type { Snapshot } from '../../shared/contracts/snapshot.js';
import { readEnv, type ServerEnv } from '../env.js';
import type { LimitDecision, Logger, RateLimiter, SpeechModel, TextAnswer, TextModel, TextRequest } from '../ports/index.js';

export const quietLog: Logger & { warnings: string[] } = {
  warnings: [],
  info: () => undefined,
  warn(event) {
    this.warnings.push(event);
  },
};

/** A text model that plays back the given steps in order, then fails. Records every request. */
export function scriptedModel(steps: readonly Result<TextAnswer>[]): TextModel & { seen: TextRequest[] } {
  const queue = [...steps];
  const seen: TextRequest[] = [];
  return {
    seen,
    generate(request) {
      seen.push(request);
      return Promise.resolve(queue.shift() ?? fail('upstream', 'no more steps'));
    },
  };
}

export const said = (text: string): Result<TextAnswer> => ok({ kind: 'text', text, model: 'fake' });
export const called = (name: string, args: Record<string, unknown> = {}): Result<TextAnswer> =>
  ok({ kind: 'calls', calls: [{ name, args }], model: 'fake' });

export const fakeSpeech: SpeechModel = {
  speak: () => Promise.resolve(ok({ wav: new TextEncoder().encode('RIFF\0\0\0\0WAVE'), model: 'fake-tts' })),
};

export function countingLimiter(allowAfter = Number.POSITIVE_INFINITY): RateLimiter & { calls: number } {
  return {
    calls: 0,
    check() {
      this.calls += 1;
      const decision: LimitDecision =
        this.calls <= allowAfter
          ? { allowed: true, reason: 'ok', retryAfterSeconds: 0 }
          : { allowed: false, reason: 'client', retryAfterSeconds: 42 };
      return Promise.resolve(decision);
    },
  };
}

export const recordedEnv = (extra: Record<string, string> = {}): ServerEnv =>
  readEnv({ DATA_MODE: 'recorded', RATE_LIMIT_SALT: 'a-test-salt-of-enough-length', ...extra });

export const recordedSnapshot = (): Snapshot => buildSnapshot(RECORDED_READINGS, RECORDED_FEEDS, RECORDED_AT);

const ORIGIN = 'https://antariksh.test';

/** A same-origin JSON POST, as the app sends it. */
export function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    body: text,
    headers: { 'content-type': 'application/json', origin: ORIGIN, 'x-real-ip': '203.0.113.9', ...headers },
  });
}

export const get = (path: string): Request => new Request(`${ORIGIN}${path}`);
