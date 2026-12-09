/**
 * Antariksh Radio scripts. Gemini writes a two-voice script from the checked facts (JSON schema
 * output); the script must pass the number and safety checks, else the built-in script is used.
 */
import { z } from 'zod';
import type { Language } from '../../shared/config/languages.js';
import { LIMITS } from '../../shared/config/limits.js';
import { decodeJson } from '../../shared/contracts/json.js';
import { ok, type Result } from '../../shared/contracts/result.js';
import type { Snapshot } from '../../shared/contracts/snapshot.js';
import { RadioScript, Turn, type RadioRequest } from '../../shared/contracts/speech.js';
import { allowedNumbers, bulletinFacts, ruleBulletin } from '../../shared/domain/bulletin.js';
import { makesForbiddenClaim } from '../../shared/domain/claims.js';
import { asciiDigits, unknownNumbers } from '../../shared/domain/numbers.js';
import { writtenIn } from '../../shared/domain/script.js';
import type { Logger, TextModel } from '../ports/index.js';
import { conditionsView } from './facts.js';
import { radioSystem } from './prompts.js';

const ScriptShape = z.object({ turns: z.array(Turn).min(2).max(LIMITS.radio.maxTurns) });

/** The JSON Schema Gemini fills in (kept in step with ScriptShape). */
export const SCRIPT_SCHEMA = {
  type: 'object',
  properties: {
    turns: {
      type: 'array',
      minItems: 2,
      maxItems: LIMITS.radio.maxTurns,
      items: {
        type: 'object',
        properties: {
          speaker: { type: 'string', enum: ['host', 'scientist'] },
          text: { type: 'string', maxLength: LIMITS.radio.maxTurnChars },
        },
        required: ['speaker', 'text'],
      },
    },
  },
  required: ['turns'],
} as const;

const MAX_OUTPUT_TOKENS = 2_048;

/** A script passes when it parses, fits one speech request, is in the language's own script, uses only known numbers and makes no forbidden claim. */
export function checkScript(text: string, snapshot: Snapshot, lang: Language): z.infer<typeof ScriptShape> | null {
  const decoded = decodeJson(text, ScriptShape);
  if (!decoded.ok) return null;
  const words = decoded.value.turns.map((turn) => turn.text).join(' ');
  if (words.length > LIMITS.radio.maxTotalChars) return null;
  const clean = writtenIn(words, lang) && unknownNumbers(words, allowedNumbers(snapshot)).length === 0 && !makesForbiddenClaim(words);
  return clean ? decoded.value : null;
}

export interface RadioDeps {
  readonly model: TextModel;
  readonly log: Logger;
}

/** Writes the bulletin for `request` from `snapshot`. Always returns a script. */
export async function writeScript(request: RadioRequest, snapshot: Snapshot, deps: RadioDeps): Promise<Result<RadioScript>> {
  const base = {
    lang: request.lang,
    style: request.style,
    basedOn: snapshot.generatedAt,
    sources: ['noaa-swpc', 'noaa-goes', 'noaa-rtsw'] as const,
  };
  const step = await deps.model.generate({
    system: radioSystem(request.lang, request.style, request.level),
    turns: [{ role: 'user', text: JSON.stringify(conditionsView(snapshot)) }],
    tools: [],
    schema: SCRIPT_SCHEMA,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
  });
  const script = step.ok && step.value.kind === 'text' ? checkScript(step.value.text, snapshot, request.lang) : null;
  if (script !== null)
    return ok(
      RadioScript.parse({
        ...base,
        sources: [...base.sources],
        turns: script.turns.map((turn) => ({ ...turn, text: asciiDigits(turn.text) })),
        by: 'gemini',
      }),
    );
  deps.log.warn('radio-fallback', { reason: step.ok ? 'check' : step.error.code });
  return ok({ ...base, sources: [...base.sources], turns: ruleBulletin(bulletinFacts(snapshot), request.lang), by: 'rules' });
}
