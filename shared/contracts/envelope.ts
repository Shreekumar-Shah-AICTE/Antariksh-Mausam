/** The one response envelope every JSON API route uses, so the browser decodes all of them the same way. */
import { z } from 'zod';
import { ERROR_CODES } from './result.js';

export const ApiFailure = z.object({
  ok: z.literal(false),
  error: z.object({ code: z.enum(ERROR_CODES), message: z.string() }),
});
export type ApiFailure = z.infer<typeof ApiFailure>;

/** `{ ok: true, data }` for a given data schema, or the shared failure shape. */
export function envelope<T extends z.ZodType>(data: T) {
  return z.discriminatedUnion('ok', [z.object({ ok: z.literal(true), data }), ApiFailure]);
}
