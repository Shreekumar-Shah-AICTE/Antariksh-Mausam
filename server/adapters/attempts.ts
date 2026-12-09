/**
 * Tries (key, model) pairs in order inside one deadline. Each call gets its own timeout; a failed
 * call moves on to the next pair while time is left. Key 2 is only a fallback for key 1.
 */
import { fail, ok, type Result } from '../../shared/contracts/result.js';
import type { Logger } from '../ports/index.js';

export interface AttemptPlan {
  readonly keys: readonly string[];
  readonly models: readonly string[];
  readonly timeoutMs: number;
  readonly budgetMs: number;
  readonly maxAttempts: number;
}

/** One provider call: (key, model, signal) to a value, throwing on any failure. */
export type ProviderCall<T> = (key: string, model: string, signal: AbortSignal) => Promise<T>;

/** A call shorter than this is not started. */
const MIN_ATTEMPT_MS = 1_500;

/** Same model on each key first, then the next model. */
export function pairs(plan: AttemptPlan): { key: string; model: string; keyIndex: number }[] {
  return plan.models.flatMap((model) => plan.keys.map((key, keyIndex) => ({ key, model, keyIndex }))).slice(0, plan.maxAttempts);
}

const statusOf = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? String(error.status) : 'error';

/** The first successful call's value with its model name, or a timeout/unavailable error. */
export async function firstSuccess<T>(
  plan: AttemptPlan,
  call: ProviderCall<T>,
  context: { readonly now: () => number; readonly log: Logger; readonly task: string },
): Promise<Result<{ value: T; model: string }>> {
  const deadline = context.now() + plan.budgetMs;
  for (const { key, model, keyIndex } of pairs(plan)) {
    const left = Math.min(plan.timeoutMs, deadline - context.now());
    if (left < MIN_ATTEMPT_MS) return fail('timeout', `${context.task}: out of time`);
    const signal = AbortSignal.timeout(left);
    try {
      const value = await call(key, model, signal);
      return ok({ value, model });
    } catch (error) {
      context.log.warn('model-attempt-failed', {
        task: context.task,
        model,
        key: keyIndex + 1,
        status: signal.aborted ? 'timeout' : statusOf(error),
      });
    }
  }
  return fail('unavailable', `${context.task}: every model attempt failed`);
}
