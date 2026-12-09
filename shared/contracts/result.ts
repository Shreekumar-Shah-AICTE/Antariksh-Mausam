/** Errors as values: every fallible step returns a Result instead of throwing. */

/** Why something failed, in words the logs and the browser both understand. */
export const ERROR_CODES = [
  'timeout',
  'upstream',
  'schema',
  'too-large',
  'not-found',
  'rate-limited',
  'unavailable',
  'invalid-input',
  'guard',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface AppError {
  readonly code: ErrorCode;
  /** Short, safe text: never a stack trace, key or user input. */
  readonly detail: string;
}

export type Result<T, E = AppError> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E = AppError>(error: E): Result<never, E> => ({ ok: false, error });

/** Builds an AppError result in one call. */
export const fail = (code: ErrorCode, detail: string): Result<never> => err({ code, detail });
