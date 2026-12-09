# Code quality

How the code is organised, and the rules that keep it that way. Every rule below is enforced by a tool or a test, not by good intentions.

## Layers

| Layer | Folder | May depend on | Checked by |
| --- | --- | --- | --- |
| Contracts (zod schemas, shared types, `Result`) | `shared/contracts/` | nothing | `tests/conventions.test.ts` |
| Domain (pure functions: scales, Kp, waves, replay, claims, numbers) | `shared/domain/` | contracts, config | `tests/conventions.test.ts` ("no I/O, no clock, no randomness") |
| Config (one source of truth for every number) | `shared/config/` | nothing | `tests/readme.test.ts` |
| Ports (interfaces) | `server/ports/index.ts` | contracts | TypeScript |
| Services (use cases: snapshot, India, assistant, radio) | `server/services/` | ports, domain | `server/services/*.test.ts` with fakes |
| Adapters (NOAA, INTERMAGNET, Gemini, Upstash, clock, logger) | `server/adapters/` | ports | `server/adapters/*.test.ts` |
| HTTP (guard, route, respond) | `server/http/` | contracts | `server/routes.test.ts` |
| Composition root | `server/compose.ts` | everything above | the only file that knows real adapters |
| Vercel functions | `api/*.ts` | `server/routes.ts` | one-line adapters, ≤ 6 lines each (`tests/conventions.test.ts`) |
| Browser app | `src/` | `shared/` only | "the browser app never imports server code" |

## SOLID, mapped to files

- **Single responsibility.** One feature per folder in `src/features/` (alerts, assistant, india, kp, learn, now, presenter, radio, replay, share, tour); one use case per file in `server/services/`. Files are capped at 200 lines.
- **Open/closed.** New assistant tools are added to `server/services/tool-specs.ts` and `server/services/tools.ts` without touching the assistant loop. Caching is a decorator (`server/decorators/cached.ts`) wrapped around any feed or answer, not code inside them.
- **Liskov.** Every adapter can stand in for its port: the recorded-sample feed (`server/adapters/recorded.ts`) and the live NOAA feed are interchangeable, and tests swap in fakes through the same interfaces.
- **Interface segregation.** Small ports: `TextModel`, `SpeechModel`, `SpaceWeatherFeed`, `MagnetometerFeed`, `Cache`, `RateLimiter`, `Clock`, `Logger`.
- **Dependency inversion.** Services receive ports; `server/compose.ts` builds the real ones and accepts `Overrides` for tests ([ADR 0001](docs/adr/0001-ports-and-adapters.md)).

## Lint and type limits

| Rule | Limit | Where |
| --- | --- | --- |
| TypeScript | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | `tsconfig.base.json` |
| ESLint | `typescript-eslint` strict + stylistic type-checked, React hooks, jsx-a11y; 0 warnings allowed | `eslint.config.js` |
| Function length | 40 lines (60 for React components) | `eslint.config.js` |
| Cyclomatic complexity | 8 | `eslint.config.js` |
| File length | 200 lines | `eslint.config.js`, `tests/conventions.test.ts` |
| Formatting | Prettier, checked in CI (`npm run verify`) | `.prettierrc.json` |

## Conventions that tests enforce

`tests/conventions.test.ts` reads the source tree and fails the build if:

- `shared/` imports anything from `server/` or `src/`;
- the browser app imports server code;
- domain code does I/O, reads the clock or uses randomness;
- an API file is more than a one-line adapter;
- the environment is read anywhere except the server's composition code and tool configs;
- any file injects raw HTML or evaluates strings;
- a key-shaped string appears in the source;
- a source file grows past 200 lines.

`tests/copy.test.ts` checks that Hindi and Gujarati have every English key, no empty strings, and are really translated. `tests/readme.test.ts` checks the README's numbers and links against the code.

## One source of truth

- Rate limits: `POLICIES` in `server/routes.ts`.
- Size limits shared by browser and server: `LIMITS` in `shared/config/limits.ts`.
- Time budgets and cache lifetimes: `TIMING` and `CACHE_SECONDS` in `shared/config/timing.ts`.
- NOAA scale thresholds: `shared/config/scales.ts`. Data sources and their credits: `shared/config/sources.ts`.
- Every API payload: zod schemas in `shared/contracts/`, used by the server to validate output and by the browser to validate input.

## Errors

Expected failures are values, not exceptions: adapters return `Result` (`shared/contracts/result.ts`), so a slow or broken feed becomes "use the recorded sample for this feed" instead of a crash. HTTP errors are typed JSON (`server/http/respond.ts`) with no stack traces.
