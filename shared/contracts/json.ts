/** Decodes untrusted JSON text through a schema in one step, so no unchecked value escapes. */
import type { z } from 'zod';
import { fail, ok, type Result } from './result.js';

/** Parses `text` and checks it against `schema`; never throws. O(n) in the text length. */
export function decodeJson<T>(text: string, schema: z.ZodType<T>): Result<T> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail('schema', 'not JSON');
  }
  const parsed = schema.safeParse(raw);
  return parsed.success ? ok(parsed.data) : fail('schema', 'wrong shape');
}
