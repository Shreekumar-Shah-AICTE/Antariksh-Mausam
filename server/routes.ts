/** The five API routes, built from the App with their schemas, size caps and rate-limit policies. */
import { LIMITS } from '../shared/config/limits.js';
import { CACHE_SECONDS } from '../shared/config/timing.js';
import { ChatReply, ChatRequest } from '../shared/contracts/assistant.js';
import { IndiaReport, Snapshot } from '../shared/contracts/snapshot.js';
import { RadioRequest, RadioScript, SpeakRequest } from '../shared/contracts/speech.js';
import type { App } from './compose.js';
import { compose } from './compose.js';
import { readEnv } from './env.js';
import { audioRoute, getRoute, jsonRoute } from './http/route.js';
import type { LimitPolicy } from './ports/index.js';

/** Per-client (burst and daily) and whole-app limits for each AI route, counted in Redis. */
export const POLICIES = {
  chat: { name: 'chat', perClient: 12, windowSeconds: 60, perClientDaily: 150, dailyTotal: 2_000 },
  radio: { name: 'radio', perClient: 4, windowSeconds: 60, perClientDaily: 30, dailyTotal: 400 },
  speak: { name: 'speak', perClient: 8, windowSeconds: 60, perClientDaily: 60, dailyTotal: 800 },
} as const satisfies Readonly<Record<string, LimitPolicy>>;

export type Handler = (request: Request) => Promise<Response>;

export function routes(app: App): Readonly<Record<'snapshot' | 'india' | 'chat' | 'radio' | 'speak', Handler>> {
  const limits = (policy: LimitPolicy) => ({ limiter: app.limiter, salt: app.salt, policy });
  return {
    snapshot: getRoute({ output: Snapshot, cacheSeconds: CACHE_SECONDS.snapshot, run: app.snapshot }),
    india: getRoute({ output: IndiaReport, cacheSeconds: CACHE_SECONDS.india, run: app.india }),
    chat: jsonRoute({
      name: 'chat',
      input: ChatRequest,
      output: ChatReply,
      maxBytes: LIMITS.chat.maxBodyBytes,
      limits: limits(POLICIES.chat),
      log: app.log,
      run: app.chat,
    }),
    radio: jsonRoute({
      name: 'radio',
      input: RadioRequest,
      output: RadioScript,
      maxBytes: LIMITS.radio.maxBodyBytes,
      limits: limits(POLICIES.radio),
      log: app.log,
      run: app.radio,
    }),
    speak: audioRoute({
      name: 'speak',
      input: SpeakRequest,
      maxBytes: LIMITS.speak.maxBodyBytes,
      limits: limits(POLICIES.speak),
      log: app.log,
      run: app.speak,
    }),
  };
}

let live: ReturnType<typeof routes> | null = null;

/** The routes wired from this instance's environment, built once per instance. */
export function liveRoutes(): ReturnType<typeof routes> {
  live ??= routes(compose(readEnv(process.env)));
  return live;
}
