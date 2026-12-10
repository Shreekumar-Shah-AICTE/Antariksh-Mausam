# Testing

```bash
npm test              # Vitest: unit, service, route and UI tests
npm run test:coverage # the same, with the coverage floor enforced
npm run e2e           # Playwright: desktop and phone, against a local build
BASE_URL=https://antariksh-mausam.vercel.app npm run e2e   # the same tests against the live site
npm run verify        # format, lint, typecheck, coverage, build: what CI runs
```

## What is tested where

| Layer | Files | What they prove |
| --- | --- | --- |
| Domain | `shared/domain/*.test.ts` | NOAA scale thresholds, Kp bars and the latest measured bar, the three waves, magnetometer swing, storm replay moments, number extraction, forbidden-claim detection |
| Adapters | `server/adapters/*.test.ts` | NOAA and INTERMAGNET parsing, Gemini text and speech (model fallback, WAV wrapping), Upstash rate limiting, the cache decorator |
| Services | `server/services/*.test.ts` | Snapshot assembly with per-feed recorded fallback; the assistant's tool loop, number and claim checks, and fallback answers; the radio writer |
| Routes | `server/routes.test.ts` | 405, 415, 413, 403, 400, 429 and 503 paths; typed JSON errors; cache headers; outputs that match the contracts |
| UI | `src/app/*.test.tsx`, `src/features/features.test.tsx` | Story order, language switching, the assistant, radio, replay slider, quiz, tour dialog, NOAA messages panel; axe in all three languages |
| Styles | `src/styles/contrast.test.ts` | WCAG 2.2 AA contrast for every text/background pair, computed from `tokens.css` |
| Project rules | `tests/conventions.test.ts`, `tests/copy.test.ts`, `tests/readme.test.ts` | Architecture boundaries, translations, README numbers and links |
| Browser | `e2e/app.spec.ts` | No console errors or CSP violations; axe with contrast in three languages; first Tab reaches the skip link; assistant and replay work; security headers |

## Principles

- **Fakes, not mocks of internals.** Services are tested through their ports with small fakes (`server/test/`), so tests survive refactoring.
- **Recorded data.** Tests run on recorded NOAA, INTERMAGNET and storm data (`shared/fixtures/`), so they are deterministic and offline ([ADR 0004](docs/adr/0004-recorded-sample-dataset.md)).
- **The safety rules are tested hardest.** Claims, numbers and provenance are the brief's safety requirement, so each has its own tests and the assistant tests cover every fallback path.
- **Coverage floor:** 93% statements, 77% branches, 91% functions, 95% lines, enforced in CI (`vite.config.ts`).
