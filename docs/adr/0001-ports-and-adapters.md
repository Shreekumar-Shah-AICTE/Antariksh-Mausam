# ADR 0001: Ports and adapters

**Status:** accepted

## Context

The app depends on five outside services (NOAA SWPC, INTERMAGNET, Gemini text, Gemini speech, Upstash Redis), any of which can be slow, down or rate-limited during a live demo. The logic that matters (what the levels mean, what the AI may say) must be testable without any of them.

## Decision

Services depend only on small interfaces in `server/ports/index.ts`: `TextModel`, `SpeechModel`, `SpaceWeatherFeed`, `MagnetometerFeed`, `Cache`, `RateLimiter`, `Clock`, `Logger`. Real implementations live in `server/adapters/`. `server/compose.ts` is the only file that builds them, reading the environment once; tests pass `Overrides` with fakes from `server/test/fakes.ts`. Vercel functions in `api/` are one-line adapters onto `server/routes.ts`.

## Consequences

- Every service is tested offline with fakes, so tests are fast and deterministic.
- Swapping a provider (for example, another rate limiter) touches one adapter and `compose.ts`.
- A recorded-sample feed is just another adapter, which makes the per-feed fallback trivial.
- `tests/conventions.test.ts` keeps the boundaries from eroding.
