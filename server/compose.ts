/**
 * The composition root: the only place adapters are chosen and wired to services. Routes get a
 * finished App; tests build one with fakes through the same function.
 */
import { Redis } from '@upstash/redis';
import { CACHE_SECONDS, TIMING } from '../shared/config/timing.js';
import { VOICE_PRESETS } from '../shared/config/voices.js';
import { ChatReply, type ChatRequest } from '../shared/contracts/assistant.js';
import { fail, ok, type Result } from '../shared/contracts/result.js';
import type { IndiaReport, Snapshot } from '../shared/contracts/snapshot.js';
import { RadioScript, type RadioRequest, type SpeakRequest } from '../shared/contracts/speech.js';
import { jsonReader, type FetchFn } from './adapters/fetch.js';
import { geminiSpeech } from './adapters/gemini-speech.js';
import { geminiText } from './adapters/gemini-text.js';
import { intermagnetFeed } from './adapters/intermagnet.js';
import { noaaFeed } from './adapters/noaa.js';
import { RECORDED_READINGS, STORMS } from '../shared/data/recorded.js';
import { recordedFeed, recordedMagnetometer } from './adapters/recorded.js';
import { stdoutLogger, systemClock } from './adapters/system.js';
import { redisCache, redisLimiter } from './adapters/upstash.js';
import { cachedByInput, noCache } from './decorators/cached.js';
import type { ServerEnv } from './env.js';
import type { Cache, Clock, Logger, RateLimiter, SpeechModel, TextModel } from './ports/index.js';
import { answer } from './services/assistant.js';
import { indiaService } from './services/india.js';
import { writeScript } from './services/radio.js';
import { snapshotService } from './services/snapshot.js';
import { offlineSpeech, offlineText } from './services/offline.js';

export interface App {
  readonly snapshot: () => Promise<Result<Snapshot>>;
  readonly india: () => Promise<Result<IndiaReport>>;
  readonly chat: (request: ChatRequest) => Promise<Result<ChatReply>>;
  readonly radio: (request: RadioRequest) => Promise<Result<RadioScript>>;
  readonly speak: (request: SpeakRequest) => Promise<Result<Uint8Array>>;
  readonly limiter: RateLimiter | null;
  readonly salt: string | null;
  readonly log: Logger;
}

export interface Overrides {
  readonly fetchFn?: FetchFn;
  readonly clock?: Clock;
  readonly log?: Logger;
  readonly text?: TextModel;
  readonly speech?: SpeechModel;
  readonly limiter?: RateLimiter | null;
}

const MAX_ATTEMPTS = 3;

function models(env: ServerEnv, clock: Clock, log: Logger) {
  if (env.geminiKeys.length === 0) return { text: offlineText, speech: offlineSpeech };
  const plan = { keys: env.geminiKeys, maxAttempts: MAX_ATTEMPTS };
  return {
    text: geminiText({
      plan: { ...plan, models: env.textModels, timeoutMs: TIMING.modelTimeoutMs, budgetMs: TIMING.chatBudgetMs },
      clock,
      log,
    }),
    speech: geminiSpeech({
      plan: { ...plan, models: env.speechModels, timeoutMs: TIMING.speechTimeoutMs, budgetMs: TIMING.speechBudgetMs },
      clock,
      log,
    }),
  };
}

/** The store-backed parts: cache and rate limiter (none without Redis; the limiter then fails closed). */
function storage(env: ServerEnv, overrides: Overrides, deps: { clock: Clock; log: Logger }) {
  const redis = env.redis === null ? null : new Redis({ url: env.redis.url, token: env.redis.token, automaticDeserialization: false });
  const cache = redis === null ? noCache : redisCache(redis, deps.log);
  if (overrides.limiter !== undefined) return { cache, limiter: overrides.limiter };
  return { cache, limiter: redis === null ? null : redisLimiter(redis, deps.log, () => deps.clock.now()) };
}

/** What the assistant may look at: the current snapshot, the India reading on demand, and the storm archive. */
function assistantContext(current: Snapshot, india: () => Promise<Result<IndiaReport>>) {
  return {
    snapshot: current,
    india: async () => {
      const r = await india();
      return r.ok ? r.value : null;
    },
    storms: STORMS,
  };
}

interface Asked<R> {
  readonly request: R;
  readonly current: Snapshot;
}

/**
 * The same question within the cache lifetime costs one model call, shared by every visitor. The data only moves a little in
 * a few minutes, and each answer carries its own "data as of" time. Only Gemini answers are kept; a fallback is cheap to redo.
 */
const askedKey = <R>({ request }: Asked<R>): string => JSON.stringify(request);

/** The assistant and the radio writer, each behind a per-input answer cache. */
function aiAnswers(deps: { text: TextModel; cache: Cache; log: Logger; india: () => Promise<Result<IndiaReport>> }) {
  const { text: model, cache, log, india } = deps;
  return {
    chat: cachedByInput(
      ({ request, current }: Asked<ChatRequest>) => answer(request, assistantContext(current, india), { model, log }),
      cache,
      {
        prefix: 'chat:v2',
        ttlSeconds: CACHE_SECONDS.chatAnswer,
        schema: ChatReply,
        keep: (reply) => reply.by === 'gemini',
        keyOf: askedKey,
      },
    ),
    radio: cachedByInput(({ request, current }: Asked<RadioRequest>) => writeScript(request, current, { model, log }), cache, {
      prefix: 'radio:v2',
      ttlSeconds: CACHE_SECONDS.radioScript,
      schema: RadioScript,
      keep: (script) => script.by === 'gemini',
      keyOf: askedKey,
    }),
  };
}

/** Wires the app for one function instance. */
export function compose(env: ServerEnv, overrides: Overrides = {}): App {
  const clock = overrides.clock ?? systemClock;
  const log = overrides.log ?? stdoutLogger;
  const { cache, limiter } = storage(env, overrides, { clock, log });
  const read = jsonReader(overrides.fetchFn);
  const live = env.dataMode === 'live';
  const snapshot = snapshotService({ feed: live ? noaaFeed(read, RECORDED_READINGS, log) : recordedFeed, cache, clock });
  const india = indiaService({
    live: live ? intermagnetFeed(read) : recordedMagnetometer,
    recorded: recordedMagnetometer,
    cache,
    clock,
    log,
  });
  const built = models(env, clock, log);
  const text = overrides.text ?? built.text;
  const speech = overrides.speech ?? built.speech;
  const ai = aiAnswers({ text, cache, log, india });
  const withSnapshot = async <T>(run: (current: Snapshot) => Promise<Result<T>>): Promise<Result<T>> => {
    const current = await snapshot();
    return current.ok ? run(current.value) : current;
  };
  return {
    snapshot,
    india,
    chat: (request) => withSnapshot((current) => ai.chat({ request, current })),
    radio: (request) => withSnapshot((current) => ai.radio({ request, current })),
    speak: async (request) => {
      const spoken = await speech.speak({ turns: request.turns, lang: request.lang, preset: VOICE_PRESETS[request.style] });
      return spoken.ok ? ok(spoken.value.wav) : fail(spoken.error.code, spoken.error.detail);
    },
    limiter,
    salt: env.salt,
    log,
  };
}
