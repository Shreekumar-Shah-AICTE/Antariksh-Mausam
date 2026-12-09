/**
 * Server settings, validated once. Missing settings are not errors: without a Gemini key the AI
 * features answer with built-in text; without a Redis store or salt the AI routes are off (503).
 */
import { z } from 'zod';

const optional = z
  .string()
  .trim()
  .transform((value) => (value === '' ? undefined : value))
  .optional();

const EnvSchema = z.object({
  GEMINI_API_KEY: optional,
  GEMINI_API_KEY_FALLBACK: optional,
  GEMINI_TEXT_MODELS: optional,
  GEMINI_SPEECH_MODELS: optional,
  RATE_LIMIT_SALT: optional,
  UPSTASH_REDIS_REST_URL: optional,
  UPSTASH_REDIS_REST_TOKEN: optional,
  KV_REST_API_URL: optional,
  KV_REST_API_TOKEN: optional,
  DATA_MODE: z.enum(['live', 'recorded']).optional(),
});

export interface ServerEnv {
  /** Key 1, then the fallback key: the second is used only when a call on the first fails. */
  readonly geminiKeys: readonly string[];
  readonly textModels: readonly string[];
  readonly speechModels: readonly string[];
  readonly redis: { readonly url: string; readonly token: string } | null;
  readonly salt: string | null;
  readonly dataMode: 'live' | 'recorded';
}

/** Fast model first; the larger one runs only when the first fails. */
export const DEFAULT_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as const;
export const DEFAULT_SPEECH_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] as const;

const MODEL_ID = /^[a-z0-9][a-z0-9.-]{2,60}$/u;
const MIN_SALT_LENGTH = 16;

function modelsFrom(list: string | undefined, fallback: readonly string[]): readonly string[] {
  const models = (list ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => MODEL_ID.test(id));
  return models.length > 0 ? models : fallback;
}

/** Reads the settings; never throws on missing values. O(1). */
export function readEnv(source: Readonly<Record<string, string | undefined>>): ServerEnv {
  const env = EnvSchema.parse(source);
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  const salt = env.RATE_LIMIT_SALT ?? '';
  return {
    geminiKeys: [env.GEMINI_API_KEY, env.GEMINI_API_KEY_FALLBACK].filter((key): key is string => key !== undefined),
    textModels: modelsFrom(env.GEMINI_TEXT_MODELS, DEFAULT_TEXT_MODELS),
    speechModels: modelsFrom(env.GEMINI_SPEECH_MODELS, DEFAULT_SPEECH_MODELS),
    redis: url !== undefined && token !== undefined ? { url, token } : null,
    salt: salt.length >= MIN_SALT_LENGTH ? salt : null,
    dataMode: env.DATA_MODE ?? 'live',
  };
}
