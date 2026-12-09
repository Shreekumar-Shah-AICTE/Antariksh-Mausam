# Problem alignment

The brief (Space: Space Weather Dashboard) asks for a dashboard that turns complex space-weather data into understandable alerts about possible effects on everyday technology, for students, educators, amateur astronomy communities and curious people. Each requirement below maps to a feature, the code, and the test that proves it.

## Core requirements

| # | Brief | Feature | Code | Test |
| --- | --- | --- | --- | --- |
| 1 | Space-weather feed: use a public or recorded feed | 7 NOAA SWPC feeds read in parallel and validated; INTERMAGNET Hyderabad minute data; a recorded sample per feed when one is down | `server/adapters/noaa.ts`, `server/adapters/intermagnet.ts`, `server/adapters/recorded.ts` | `server/services/feeds.test.ts`, `server/adapters/adapters.test.ts` |
| 2 | Simple status display: current activity with timestamp and source | Headline state, Kp, R/S/G levels, and the latest NOAA messages, each with an Observed / Official forecast / Our explanation badge, source and IST time | `src/features/now/Hero.tsx`, `src/features/alerts/LatestAlerts.tsx`, `src/ui/Provenance.tsx` | `src/app/App.test.tsx`, `src/features/features.test.tsx` |
| 3 | Impact explanation: possible effects on radio, GPS, satellites, power grids | Each wave card lists what it may affect, in cautious "may" wording, at three reading levels and in three languages; the assistant explains any message on request | `src/features/waves/`, `src/i18n/*.ts`, `server/services/assistant.ts` | `tests/copy.test.ts`, `server/services/assistant.test.ts` |
| 4 | Severity context: what the levels mean | NOAA's official R1–R5, S1–S5 and G1–G5 thresholds with plain meanings; `explain_scale` tool for the assistant | `shared/config/scales.ts`, `shared/domain/scale.ts` | `shared/domain/scale.test.ts` |
| 5 | Learning section | The three-waves Sun-to-Earth diagram, a 7-term glossary, a 5-question quiz, the storm replay | `src/features/now/SunEarth.tsx`, `src/features/learn/`, `src/features/replay/` | `src/features/features.test.tsx`, `shared/domain/replay.test.ts` |

## MVP

| Brief | Feature | Code | Test |
| --- | --- | --- | --- |
| Show one recent event with source, timestamp and type | "Latest messages from NOAA": each message word for word, its kind (observed or forecast), source and time | `shared/domain/alerts.ts`, `src/features/alerts/LatestAlerts.tsx` | `shared/domain/waves.test.ts`, `src/features/features.test.tsx` |
| Explain the possible impact in simple language | Wave cards and the assistant | `src/features/waves/`, `server/services/assistant.ts` | `server/services/assistant.test.ts` |
| A simple timeline or chart | Kp chart (observed, estimated, forecast) with a data table; India trace | `src/features/kp/KpChart.tsx`, `src/ui/DeltaChart.tsx` | `shared/domain/kp.test.ts` |

## Optional ideas

| Brief | Status | Where |
| --- | --- | --- |
| Glossary of terms | Built: 7 terms in 3 languages | `src/features/learn/Learn.tsx` |
| Classroom mode, quiz or Sun-Earth diagram | Built: quiz, three explain levels, presenter mode for a projector, the Sun-Earth diagram | `src/features/learn/Quiz.tsx`, `src/features/presenter/`, `src/features/now/SunEarth.tsx` |
| Compare events over time | Built: two recorded storms (May 2024 G5, January 2026 G4) with Kp and the Alibag needle, set against today | `src/features/replay/`, `shared/domain/replay.ts` |
| Notification preferences | Not built. A public, account-free site can't send alerts without collecting contact details; the dashboard refreshes itself every 5 minutes instead. | — |

## Safety requirement

| Brief | How | Code | Test |
| --- | --- | --- | --- |
| Show actual levels and timestamps | R, S and G levels and times come from NOAA's own scales feed (if it is down, NOAA's thresholds are applied to the measurements, with the measurement's time); readings keep their own NOAA timestamps; the AI never writes them; every fact is typed with its source, time and kind ([ADR 0002](docs/adr/0002-provenance-as-a-type.md)) | `shared/contracts/provenance.ts`, `shared/domain/snapshot.ts` | `shared/domain/snapshot.test.ts`, `server/routes.test.ts` |
| Separate observed, forecast and our explanation | Three badges everywhere: Observed, Official forecast, Our explanation | `src/ui/Provenance.tsx` | `src/app/App.test.tsx` |
| No unsupported claims about outages, GPS failure or health | Every AI text is checked for invented numbers and forbidden claims before it is shown; otherwise a built-in answer from the same data ([ADR 0003](docs/adr/0003-ai-explains-code-decides.md)) | `shared/domain/claims.ts`, `shared/domain/numbers.ts` | `shared/domain/claims.test.ts`, `server/services/assistant.test.ts` |
