# Antariksh Mausam · अंतरिक्ष मौसम · અંતરિક્ષ મૌસમ

**Space weather, made simple for India.** A live dashboard that reads NOAA's space-weather feeds and India's own magnetometer, explains what they may mean for radio, GPS, satellites and power grids in plain English, Hindi or Gujarati, and never claims more than the data shows.

**Live:** https://antariksh-mausam.vercel.app · **Code:** this repository (MIT)

![Antariksh Mausam on a laptop: today's status, the Sun-to-Earth picture and the assistant answering "Can we see auroras from India?" from live NOAA data](docs/screenshots/dashboard.png)

---

## Chosen Vertical

**Space: Space Weather Dashboard.** _"Turn complex space-weather data into understandable alerts about possible effects on everyday technology."_

Built for the brief's target users: **students, educators, amateur astronomy communities, and people curious about how solar activity affects technology**. Indian classrooms and clubs come first: the app speaks three Indian languages, uses Indian Standard Time, and shows Earth's magnetic field as measured in India.

## Quality at a glance

| What | Number | Where to check |
| --- | --- | --- |
| Unit, service, route and UI tests (Vitest) | 226, all passing | `npm test` · [TESTING.md](TESTING.md) |
| Browser tests (Playwright, desktop + phone) | 5 specs × 2 devices, with axe and a CSP check | [`e2e/app.spec.ts`](e2e/app.spec.ts) |
| Coverage floor enforced in CI | 93% statements, 77% branches, 91% functions, 95% lines (now 93.9, 78.1, 91.4, 95.1) | [`vite.config.ts`](vite.config.ts) |
| Lint | 0 warnings allowed; functions ≤ 40 lines (60 for components), complexity ≤ 8, files ≤ 200 lines | [`eslint.config.js`](eslint.config.js) |
| JavaScript shipped (gzip) | app 44 KB + React 68 KB + zod 26 KB; CSS 5 KB | `npm run build` |
| Languages | 3 (English, हिन्दी, ગુજરાતી), every string translated | [`tests/copy.test.ts`](tests/copy.test.ts) |
| Live data sources | 7 NOAA SWPC feeds, INTERMAGNET Hyderabad, NASA SDO | [`shared/config/sources.ts`](shared/config/sources.ts) |

## Approach and Logic

**One idea carries the whole app: space weather arrives in three waves.**

1. **Light** (a solar flare) reaches Earth in about 8 minutes. NOAA rates its radio effects on the **R** scale.
2. **Particles** (a radiation storm) arrive within minutes to hours. NOAA's **S** scale.
3. **A magnetised cloud** (a CME) arrives in 1 to 4 days and shakes Earth's magnetic field. NOAA's **G** scale, driven by **Kp**.

Every number on screen is one of three kinds, and the type system enforces it: **Observed** (a measurement), **Official forecast** (NOAA's own words), or **Our explanation** (what this app works out, such as "the solar wind measured at L1 now reaches Earth in about 60 minutes"). Each badge names its source and time. This is the brief's safety rule, built into the data model ([ADR 0002](docs/adr/0002-provenance-as-a-type.md)).

**The AI explains, it never decides.** Gemini writes the answers, the radio script and the voices, but only from data our code has already fetched and checked. Before any AI text reaches the screen, code checks that every number in it matches the live data and that it makes no prediction of outages, GPS failure or health effects. If a check fails, the app shows a built-in answer written from the same data ([ADR 0003](docs/adr/0003-ai-explains-code-decides.md)).

**India first.** Kp is a global index. So next to it, the app shows the magnetic field measured at the **Hyderabad observatory (CSIR-NGRI)**, and it replays two real storms with **Alibag (Indian Institute of Geomagnetism)** data: the G5 storm of 10–11 May 2024, when Ladakh's sky turned red, and the storm of 19–20 January 2026.

## How the Solution Works

A 30-second walkthrough of the live site:

1. **Now.** The headline says, in one line, whether space is calm or stormy today. Below it: today's Kp, how long ago today's sunlight left the Sun (8 min 19 s), and when the solar wind measured at L1 will reach Earth. A live NASA SDO image of the Sun sits on the left of a Sun-to-Earth diagram.
2. **Three waves.** Three cards, one per wave, each with NOAA's official R, S or G level, what it may affect (cautious "may" wording), and a Kp chart of the past week plus NOAA's three-day forecast, with a data table.
3. **India lens.** Yesterday's horizontal magnetic field at Hyderabad, minute data averaged to 10 minutes, with the day's swing in nanotesla and what that swing means.
4. **Storm replay.** Press play, or drag the slider: Kp climbs to 9 while the Alibag needle dives 471 nT. Five moments are marked (storm begins, needle jump, peak, deepest dip, calm again).
5. **Antariksh Radio.** One press writes a two-voice bulletin (host and scientist) from today's data and reads it aloud with Gemini's multi-speaker voices, in the chosen language and style (radio show, teacher, storyteller or calm). The transcript is shown as it plays.
6. **Learn.** A seven-word glossary and a five-question quiz.
7. **Ask Antariksh.** The assistant sits beside every section (a sheet on phones). It can fetch live conditions, India's reading or a storm, attach cards, open the replay, switch language or level, start the radio or the quiz. Answers can be read aloud in all three languages; voice input works where the browser supports speech recognition.

Also: three explain levels (Kid, Student, Scientist), a presenter mode for live demos (← → keys), a short tour, a "Share today" image card, and an installable offline shell (PWA). If a feed is down, that feed falls back to a recorded sample, and the screen says so.

## What's new here

Ideas we have not seen in other space-weather dashboards, each one backed by files you can open:

| Idea | Why it matters | Where |
| --- | --- | --- |
| **India lens** with real Indian observatory data | Most dashboards stop at the global Kp. This shows what Earth's field did over India yesterday (Hyderabad, INTERMAGNET minute data, fetched and checked on the server). | [`server/adapters/intermagnet.ts`](server/adapters/intermagnet.ts), [`shared/domain/india.ts`](shared/domain/india.ts) |
| **Storm replay** from recorded Indian magnetometer data | Watch a real storm unfold at Alibag. The five key moments are found in the data itself, so the story always matches the chart. | [`shared/domain/replay.ts`](shared/domain/replay.ts), [`src/features/replay/`](src/features/replay/) |
| **Three waves** | One simple model for every outburst: light (R), particles (S) and the cloud (G), each with NOAA's own level. | [`shared/domain/waves.ts`](shared/domain/waves.ts) |
| **Provenance as a type** | Every number carries its source, time and kind (observed, official forecast, our explanation), so the brief's "clearly distinguish" rule holds by construction. | [`shared/contracts/provenance.ts`](shared/contracts/provenance.ts), [ADR 0002](docs/adr/0002-provenance-as-a-type.md) |
| **Antariksh Radio** | A two-voice bulletin (host and scientist) in English, Hindi or Gujarati, written from the checked numbers and read with Gemini's multi-speaker voice. The script must pass the number, safety and native-script checks, or the built-in script is used. | [`server/services/radio.ts`](server/services/radio.ts), [`shared/domain/script.ts`](shared/domain/script.ts) |
| **An assistant that drives the page** | Ask about May 2024 and it opens the replay; ask in Gujarati and the page switches language. It can only name actions from a fixed, schema-checked list. | [`shared/contracts/assistant.ts`](shared/contracts/assistant.ts), [`src/state/stage.tsx`](src/state/stage.tsx) |
| **Three explain levels** | Kid, Student and Scientist versions of every explanation, in all three languages. | [`shared/config/languages.ts`](shared/config/languages.ts) |

## Screenshots

All taken from the live site on 10 Dec 2026 (a quiet day, so the replay shows the May 2024 storm).

| The three waves, each on NOAA's own scale | India lens: the Hyderabad magnetic needle |
| --- | --- |
| ![Three cards: light flash (R scale), particle shower (S scale) and magnetic cloud (G scale), each with its travel time and an Observed label](docs/screenshots/three-waves.png) | ![The day's horizontal-field swing at Hyderabad in nT, its state, and a timeline from the 1859 Colaba record to Aditya-L1](docs/screenshots/india-lens.png) |
| **Storm replay: May 2024 at its peak (Kp 9, G5)** | **On a phone, in Hindi** |
| ![The replay slider at the storm's peak: hourly Kp bars and the Alibag needle diving, with jump chips for each key moment](docs/screenshots/storm-replay.png) | <img src="docs/screenshots/phone-hindi.png" alt="The dashboard on a phone with the whole interface in Hindi, in Devanagari script" width="260"> |

## Problem statement → feature → file → test

| Brief item | Feature | Main files | Tests |
| --- | --- | --- | --- |
| 1. Space-weather feed | 7 NOAA SWPC feeds read in parallel, each validated; per-feed recorded fallback; INTERMAGNET Hyderabad | `server/adapters/noaa.ts`, `server/adapters/intermagnet.ts`, `shared/fixtures/` | `server/services/feeds.test.ts` |
| 2. Simple status display | Headline, Kp, R/S/G levels and NOAA's latest messages, all with source and IST time | `src/features/now/Hero.tsx`, `src/features/alerts/LatestAlerts.tsx`, `src/ui/Provenance.tsx` | `src/app/App.test.tsx`, `src/features/features.test.tsx` |
| 3. Impact explanation | "May affect" lists for HF radio, GPS, satellites, power grids per wave | `src/features/waves/Waves.tsx`, `src/i18n/*.ts` | `tests/copy.test.ts` |
| 4. Severity context | NOAA R/S/G levels with thresholds and plain meanings | `shared/domain/scale.ts`, `shared/config/scales.ts` | `shared/domain/scale.test.ts` |
| 5. Learning section | Three-waves diagram, glossary, quiz | `src/features/now/SunEarth.tsx`, `src/features/learn/` | `src/features/features.test.tsx` |
| MVP: recent event with source, time, type | "Latest messages from NOAA": each message word for word, its kind (observed or forecast), source and time, with an "Explain this" button | `shared/domain/alerts.ts`, `src/features/alerts/LatestAlerts.tsx` | `shared/domain/waves.test.ts`, `src/features/features.test.tsx` |
| MVP: timeline or chart | Kp chart (observed, estimated, forecast) with data table | `src/features/kp/KpChart.tsx`, `shared/domain/kp.ts` | `shared/domain/kp.test.ts` |
| Optional: glossary | 7 terms in 3 languages | `src/features/learn/Learn.tsx` | `tests/copy.test.ts` |
| Optional: classroom mode / quiz / Sun-Earth diagram | Quiz, explain levels, presenter mode | `src/features/learn/Quiz.tsx`, `src/features/presenter/` | `src/features/features.test.tsx`, `src/app/App.test.tsx` |
| Optional: compare events over time | Two recorded storms (May 2024, January 2026) to switch between and set against today's Kp | `src/features/replay/`, `shared/domain/replay.ts` | `shared/domain/replay.test.ts` |
| Safety: actual levels and timestamps | R, S and G levels and their times are NOAA's own, from its scales feed (if that feed is down, NOAA's thresholds are applied to the measurements); never written by the AI | `shared/domain/snapshot.ts` | `shared/domain/snapshot.test.ts`, `server/routes.test.ts` |
| Safety: no outage, GPS or health claims | Every AI text checked by `makesForbiddenClaim` and `unknownNumbers` | `shared/domain/claims.ts`, `shared/domain/numbers.ts` | `shared/domain/claims.test.ts`, `server/services/assistant.test.ts` |
| Safety: observed vs forecast vs explanation | Provenance on every fact | `shared/contracts/provenance.ts` | `src/app/App.test.tsx` |

Notification preferences (an optional item) are not built; see [Known limitations](#known-limitations). Full table: [PROBLEM_ALIGNMENT.md](PROBLEM_ALIGNMENT.md).

## How AI is used, and how its answers are checked

All Google AI runs on the server through the official `@google/genai` SDK. Keys never reach the browser.

| Google service | Used for | How the output is checked |
| --- | --- | --- |
| Gemini (`gemini-3.5-flash-lite`, backup `gemini-3.5-flash`) | The assistant, with 11 tools (4 read data, 7 act in the page) | Tool arguments parsed with zod; the reply's numbers must match the snapshot or a tool result; forbidden-claim check; reply schema; else the built-in answer |
| Gemini, JSON-schema output | Antariksh Radio scripts | Schema-checked JSON, total length cap, number and claim checks; else the built-in bulletin |
| Gemini TTS (`gemini-3.8-flash-tts`, backup `gemini-3.8-flash-lite-tts`) | Two-voice radio and read-aloud in en-IN, hi-IN, gu-IN, with style instructions | Must return audio; PCM wrapped as WAV on the server; else the browser's own speech voice |

Two API keys are tried in turn, each with the light model first; every request has one time budget. User text is sent inside a `<question>` block with angle brackets neutralised, so it reads as data, not instructions.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React app<br/>src/] -->|fetch JSON / WAV| API
  end
  subgraph Vercel Functions
    API[api/*.ts<br/>one line each] --> R[server/routes.ts<br/>guard → zod → limiter]
    R --> S[server/services<br/>snapshot · india · assistant · radio]
    S --> P{{server/ports<br/>interfaces}}
    P --> A1[adapters/noaa.ts]
    P --> A2[adapters/intermagnet.ts]
    P --> A3[adapters/gemini-text.ts<br/>gemini-speech.ts]
    P --> A4[adapters/upstash.ts<br/>cache + rate limits]
  end
  S --> D[shared/domain<br/>pure maths and checks]
  UI --> D
  A1 --> NOAA[(NOAA SWPC)]
  A2 --> IM[(INTERMAGNET)]
  A3 --> G[(Gemini API)]
  A4 --> U[(Upstash Redis)]
```

- **Layers:** `shared/` (config, contracts, pure domain) ← `server/` (ports, adapters, services, http) ← `api/`; and `shared/` ← `src/` (the app). A test fails if an import points the wrong way ([`tests/conventions.test.ts`](tests/conventions.test.ts)).
- **Ports and adapters:** services see interfaces (`TextModel`, `SpeechModel`, `SpaceWeatherFeed`, `MagnetometerFeed`, `Cache`, `RateLimiter`, `Clock`, `Logger`); `server/compose.ts` is the one place that wires real adapters ([ADR 0001](docs/adr/0001-ports-and-adapters.md)).
- **One source of truth:** limits, timings, scales, voices and sources live in `shared/config/`; request and response shapes in `shared/contracts/` (zod), used by both the server and the app.

Details: [CODE_QUALITY.md](CODE_QUALITY.md).

## Security

Every POST passes the same gate, in this order: **method → JSON content type → body cap (8 KB, also enforced while streaming) → same origin → zod schema → Redis rate limit (per client per minute, per client per day, and per day for the whole app) → model with timeouts → zod output → number and claim checks.** Errors are typed JSON with no stack traces. Without the Redis store or the salt, AI routes answer 503 (fail closed); rate limits are never kept in memory.

| Route             | Per client (burst) | Per client, per day | Whole app, per day |
| ----------------- | ------------------ | ------------------- | ------------------ |
| `POST /api/chat`  | 12 per 60 s        | 150                 | 2,000              |
| `POST /api/radio` | 4 per 60 s         | 30                  | 400                |
| `POST /api/speak` | 8 per 60 s         | 60                  | 800                |

The limits live in Upstash Redis, shared by every function instance (a sliding window for bursts, fixed daily windows), and are checked narrowest first, so one noisy client hits its own cap before it can drain the app's. A store error or timeout refuses the request (fail closed). The key is a salted hash of `x-real-ip`, which Vercel's edge sets and overwrites, so a client can't spoof a fresh allowance with a made-up `x-forwarded-for`. Headers from `vercel.json`: a CSP with no `unsafe-*` (`default-src 'self'`; images also from NASA SDO), HSTS with preload, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, COOP, CORP and a strict `Permissions-Policy` (microphone for voice input only). CI runs CodeQL and `npm audit`; Dependabot is on. Threat model: [SECURITY.md](SECURITY.md).

## Efficiency

- **Caching in three places:** the Vercel CDN (`s-maxage` 60 s for the snapshot, 1 h for India), Redis for the built snapshot (60 s), and Redis for AI answers keyed by a hash of the question (5 min for chat, 10 min for radio scripts), so a starter question costs one Gemini call however many people ask it. Each answer shows the time of the data it used. Only Gemini answers are cached; a fallback is cheap to redo.
- **Time budgets that nest:** browser timeout > server budget > function `maxDuration` (chat 28 s > 24 s > 30 s; speech 55 s > 50 s > 60 s).
- **Small and fast:** no chart library (hand-drawn SVG), fonts self-hosted per script, 138 KB of gzipped JavaScript in total. Feeds are read in parallel; requests are aborted when a newer one starts.

Details: [EFFICIENCY.md](EFFICIENCY.md).

## Accessibility

Targets WCAG 2.2 AA. One `h1`, landmarks, a skip link, `lang` set per language (`en-IN`, `hi-IN`, `gu-IN`) with fonts chosen per script, labels on every control, polite live regions for answers and quiz results, 44 px targets, visible focus, `prefers-reduced-motion` respected. Charts have a data table or a text summary; the replay slider works from the keyboard and announces the time and reading. State is never shown by colour alone. axe runs in unit tests (all three languages) and in the browser on desktop and phone, including contrast; a unit test computes every text/background contrast from `tokens.css`. Details: [ACCESSIBILITY.md](ACCESSIBILITY.md).

## Testing

Domain maths has property tests (fast-check): scale levels stay in 0–5 and never fall as Kp rises; magnetometer swing is never negative; every known number passes the number check. Routes are tested end to end for 405, 415, 413 (header and streamed body), 403 (other or missing origin), 400, 429 with `Retry-After`, and 503 without a store, and the store is never touched before a request is admitted. The assistant and radio are tested with scripted fake models: tool calls, prompt injection, invented numbers, harm predictions, empty answers and tool loops all fall back safely. Details: [TESTING.md](TESTING.md).

## Claims you can check

| Claim | File | Test |
| --- | --- | --- |
| AI text with a number not in the data is never shown | `shared/domain/numbers.ts`, `server/services/assistant.ts` | `server/services/assistant.test.ts` ("falls back … on an invented number") |
| AI text that predicts outages or health effects is never shown | `shared/domain/claims.ts` | `shared/domain/claims.test.ts` |
| A failing NOAA feed is replaced only for that feed, and named | `server/adapters/noaa.ts` | `server/services/feeds.test.ts` |
| Bad requests are refused before the rate-limit store is touched | `server/http/route.ts` | `server/routes.test.ts` ("refuse …") |
| AI routes fail closed without a store | `server/http/route.ts` | `server/routes.test.ts` ("stay closed (503)") |
| Browser code never imports server code; domain code does no I/O | `tests/conventions.test.ts` | same |
| Hindi and Gujarati are complete and really translated | `src/i18n/` | `tests/copy.test.ts` |
| Every colour pair meets AA contrast | `src/styles/tokens.css` | `src/styles/contrast.test.ts` |
| No axe violations in any language, on desktop or phone | `src/` | `src/app/a11y.test.tsx`, `e2e/app.spec.ts` |
| The numbers in this README match the code | `README.md` | `tests/readme.test.ts` |

## Assumptions Made

- **NOAA's levels are the truth we show.** We copy R, S and G levels, Kp and alert text as NOAA publishes them; our own work (arrival time, India swing state, plain-words text) is labelled "Our explanation".
- **Kp blocks that have not started yet are forecasts,** even when NOAA's file marks the current UTC day "estimated". The latest measured Kp is the latest block that has begun.
- **Arrival from L1** uses a distance of 1.5 million km and the current solar-wind speed. It is a rough estimate and is labelled as one.
- **India's swing thresholds** (80, 150, 300 nT for active, storm, severe) are teaching bands we chose for a low-latitude station, not an official scale; they are documented here and in `SWING_STATES` (`shared/domain/magnetometer.ts`).
- **Hyderabad data is published about a day late,** so the India lens shows the latest complete day (yesterday, or the day before), and falls back to a recorded day if neither is complete.
- **A recorded sample is allowed by the brief** ("a prepared sample dataset"). It is used only when a live feed fails, and it is always labelled with its own time.
- **Visitors are on phones as often as laptops,** often on slow networks, so the page is light and works offline.

## Known limitations

- **No alert notifications yet.** The brief lists notification preferences as optional; a push service would need accounts or stored subscriptions, which we left out to keep the app account-free.
- **Hyderabad is a day behind,** because that is when INTERMAGNET publishes it. The India lens says which day it shows.
- **Gemini voices depend on quota.** If speech is unavailable, read-aloud uses the browser's own voice for that language and says so.

## Run locally

```bash
nvm use            # Node 24
npm ci
npm run dev        # the app on http://localhost:5173 (uses the recorded sample without the API)
npm run verify     # format, lint, typecheck, tests with coverage floor, build
npm run e2e        # browser tests against the built app
```

For the API locally, copy `.env.example` to `.env.local` and run `npx vercel dev`. Every variable is optional: without Gemini keys the app uses its built-in answers; without the Redis store the AI routes stay closed.

Docs: [CODE_QUALITY](CODE_QUALITY.md) · [SECURITY](SECURITY.md) · [EFFICIENCY](EFFICIENCY.md) · [TESTING](TESTING.md) · [ACCESSIBILITY](ACCESSIBILITY.md) · [PROBLEM_ALIGNMENT](PROBLEM_ALIGNMENT.md) · [PROMPTS](PROMPTS.md) · [decisions](docs/adr/)

## Licence

MIT. Data: NOAA SWPC and NASA SDO (public domain), INTERMAGNET, credited to the Hyderabad observatory (CSIR-NGRI) and the Alibag observatory (Indian Institute of Geomagnetism).
