# Prompts

How Antariksh Mausam was built with an AI coding assistant, stage by stage. Each brief sets the goal, the constraints and how the result is checked. After each brief comes what it produced and where to find it in this repository. Keys, links to private dashboards and short follow-ups ("rerun the tests", "rename that") are left out.

| Stage                                                              | Briefs |
| ------------------------------------------------------------------ | ------ |
| [1. Understand the problem](#1-understand-the-problem)             | 1–3    |
| [2. Architecture and guard rails](#2-architecture-and-guard-rails) | 4–6    |
| [3. Data and domain logic](#3-data-and-domain-logic)               | 7–10   |
| [4. Interface](#4-interface)                                       | 11–13  |
| [5. AI features](#5-ai-features)                                   | 14–17  |
| [6. Languages and accessibility](#6-languages-and-accessibility)   | 18–19  |
| [7. Security and efficiency](#7-security-and-efficiency)           | 20–21  |
| [8. Testing and live checks](#8-testing-and-live-checks)           | 22–23  |
| [9. Docs, review and release](#9-docs-review-and-release)          | 24–26  |

---

## 1. Understand the problem

### Brief 1: What space weather means on the ground

> We are building a space-weather dashboard for people in India who have never heard of the Kp index: students, teachers, amateur astronomers, curious people. Before any code, summarise what space weather really changes on the ground (HF radio, GNSS accuracy, satellites, power grids, auroras). Say which of these an Indian layperson would care about, and which claims would be irresponsible to make, such as predicting outages or health effects. End with the three questions the app must answer in under ten seconds.

**Result:** the three questions became the page order: _Is anything happening now? What is on its way? Does it touch India?_ The "no outage, GPS or health claims" rule became code that every AI answer passes through: `shared/domain/claims.ts`.

### Brief 2: Data we can trust, and a plan for when it fails

> List the public, keyless data sources a serverless function can call: the NOAA SWPC JSON products (NOAA scales, planetary Kp, solar-wind plasma and magnetic field, GOES X-rays and protons, alerts, the three-day forecast) and INTERMAGNET minute data from Indian observatories. For each, give the endpoint, how often it updates, its typical lag, its licence and how it fails (empty arrays, numbers sent as strings, nulls, stale timestamps). Recommend a recorded fallback so a live demo never depends on a live feed.

**Result:** `shared/config/sources.ts`, `server/adapters/noaa.ts`, `server/adapters/intermagnet.ts`, the recorded dataset in `shared/data/recorded.ts`, and [ADR 0004](docs/adr/0004-recorded-sample-dataset.md).

### Brief 3: One idea a judge can repeat

> Turn the research into one idea that someone can repeat after hearing it once. Use the physics: light from a flare arrives in about eight minutes, energetic particles in minutes to hours, a coronal mass ejection in one to four days. Map each wave to NOAA's R, S and G scales, and design the main view around "what has arrived and what is still on its way". Then propose an India-specific angle that uses real Indian measurements, not a map overlay.

**Result:** "The three waves the Sun sends" (`shared/domain/waves.ts`, `src/features/waves`) and the India lens built on the Hyderabad magnetometer (`shared/domain/magnetometer.ts`, `src/features/india`).

## 2. Architecture and guard rails

### Brief 4: Architecture you can test

> Propose an architecture: Vite, React and strict TypeScript in the browser, Vercel serverless functions behind it. Put every outside service (NOAA, INTERMAGNET, Gemini text, Gemini speech, Redis) behind a small interface, so tests can swap in a fake. Wire everything in one composition root. Share zod contracts between client and server, and never let an exception cross a boundary: return a typed Result instead. Write it up as an ADR, including the options you rejected and why.

**Result:** `server/ports/index.ts`, `server/compose.ts`, `shared/contracts/` and [ADR 0001](docs/adr/0001-ports-and-adapters.md).

### Brief 5: Guard rails before features

> Before any feature work, set up the guard rails: ESLint with type-aware strict rules and zero warnings allowed, Prettier, separate tsconfig projects for app, server and tools, and Vitest with coverage thresholds that fail the build. Add one `npm run verify` that runs, in order, the format check, lint, type check, tests with coverage and the production build. CI runs `verify` and `npm audit` on every push, and CodeQL scans the code. Add small-function, low-complexity and file-size limits to the lint config.

**Result:** the `verify` script in `package.json`, `eslint.config.js`, the thresholds in `vite.config.ts`, `.github/workflows/ci.yml` and `codeql.yml`.

### Brief 6: Every number says where it came from

> Each number on screen must carry its source, its time and its kind: Observed (a measurement), Official forecast (NOAA's own words) or Our explanation. Encode this in the types, so a number can't be rendered without its label and nothing the model writes can ever be typed as Observed.

**Result:** the provenance types in `shared/contracts/snapshot.ts`, the label shown under every value, and [ADR 0002](docs/adr/0002-provenance-as-a-type.md).

## 3. Data and domain logic

### Brief 7: The NOAA adapter and the snapshot

> Implement the NOAA adapter. Parse each product with zod and skip bad rows instead of failing the whole feed. Fetch the products in parallel, each with its own timeout. If one fails, keep the rest and mark the gap. Build one Snapshot with the latest value of each quantity and its age. Cache the built snapshot in Redis for 60 seconds, and let the CDN serve it with `stale-while-revalidate`. Test the parsers against saved real responses, including the ugly ones.

**Result:** `server/adapters/noaa.ts`, `server/services/snapshot.ts`, `shared/domain/snapshot.ts`, `server/adapters/adapters.test.ts`.

### Brief 8: Scales and the "already on its way" countdown

> Write the pure domain functions: Kp to the G scale, X-ray flux to a flare class and the R scale, and proton flux to the S scale. Use NOAA's published thresholds and add a boundary test at every step. Prefer NOAA's own R, S and G values when the feed has them. Then write the countdown: from the solar-wind speed at L1, estimate the minutes until that wind reaches Earth. Refuse to estimate when the speed is missing or implausible.

**Result:** `shared/domain/scale.ts`, `shared/domain/kp.ts`, `shared/domain/arrival.ts` and their tests.

### Brief 9: The India lens

> Build the India lens from the Hyderabad minute data. Compute the day's swing in the horizontal field in nT, classify it as quiet, active, storm or severe with thresholds we can justify, and chart the day. Explain the result in one sentence a school student understands. Add a short timeline of India's place in space-weather history: the 1859 Colaba record, the May 2024 storm at Alibag and Aditya-L1 at L1.

**Result:** `shared/domain/magnetometer.ts` (the `SWING_STATES` thresholds), `shared/domain/india.ts`, `server/services/india.ts`, `src/features/india`.

### Brief 10: Storm replay

> Add a replay of two real storms from recorded data: May 2024 (G5) and January 2026 (G4). One slider scrubs hour by hour through the planetary Kp bars and the Alibag magnetic needle together. It must work by keyboard (arrows, Home, End) and announce the time and state through `aria-valuetext`. Find the key moments in the data itself (storm begins, needle jumps, peak, deepest dip, calm again) and offer each as a jump button.

**Result:** `shared/domain/replay.ts` (the key moments are computed, not hand-placed), `src/hooks/useReplay.ts`, `src/features/replay`.

## 4. Interface

### Brief 11: A design system with its own identity

> Create a design system for a calm, premium night-sky look that doesn't read as a generic admin dashboard. It needs colour tokens that pass WCAG AA contrast on every surface they're used on (with a test that checks this), a type scale, spacing tokens and one signature illustration: the Sun, the L1 monitor and Earth in plain SVG, with no 3D library. Respect `prefers-reduced-motion` everywhere, and use the live NASA SDO image of the Sun when it loads.

**Result:** `src/styles/tokens.css`, `src/styles/motion.css`, `src/styles/contrast.test.ts`, the Sun-to-Earth picture in `src/features/now`.

### Brief 12: Three ways to explain the same number

> Add three explanation levels: Kid, Student and Scientist. A level changes the words on every card, never the numbers. Remember the choice, make it one click from the header, and keep all three versions of each text next to each other in the language files, so translators see them together.

**Result:** `shared/config/languages.ts`, `src/state/prefs.tsx`, and the copy in `src/i18n/`.

### Brief 13: Built for a live demo

> Add what makes a live demo go smoothly: a presenter mode with larger type and arrow-key steps, a four-step first-visit tour in a native modal dialog that closes with Escape, a "Share today" card drawn in the browser, and an installable PWA shell that still shows recorded data when offline.

**Result:** `src/features/presenter`, `src/features/tour`, `src/features/share`, `public/manifest.webmanifest`, `public/sw.js`.

## 5. AI features

### Brief 14: An assistant that is grounded and can drive the page

> Build "Ask Antariksh", a chat assistant on Gemini with function calling. Give it read tools (current conditions, the India magnetometer, the storm replay, scale explanations) and action tools that drive the page: show a card, open the replay, switch the language or explanation level, play the radio, start the quiz. The model may only state numbers that a tool returned in this turn. Check every number in its answer against those results, and block any claim about outages, GPS failure or health. Fence the user's text so it can't rewrite the instructions.

**Result:** `server/services/assistant.ts`, `server/services/tool-specs.ts` (11 tools), `server/services/tools.ts`, `shared/domain/numbers.ts`, `shared/domain/claims.ts`, `server/services/prompts.ts`, and [ADR 0003](docs/adr/0003-ai-explains-code-decides.md).

### Brief 15: Never a blank answer on stage

> Make the Gemini layer hold up in a live demo. Try the primary model, then the backup model, then a second key, each with a timeout. If all of them fail, answer from the data alone with a deterministic summary, and label it as such. Log which path answered, but never the user's text. Cache answers in Redis under a hash of the whole request, so a starter question asked by a hundred people costs one model call.

**Result:** `server/adapters/gemini-text.ts`, `server/adapters/attempts.ts`, `server/services/offline.ts`, `server/decorators/cached.ts`.

### Brief 16: Antariksh Radio

> Create Antariksh Radio: a 40-second bulletin about today, which Gemini writes as a conversation between a host and a scientist, then voices with Gemini TTS in two distinct voices. Offer four styles (radio show, teacher, storyteller, calm) and three languages. Return proper WAV, cache the script, show the transcript, never autoplay, and make sure every number in the script matches the snapshot.

**Result:** `server/services/radio.ts`, `shared/domain/script.ts`, `shared/domain/bulletin.ts`, `server/adapters/gemini-speech.ts`, `server/adapters/wav.ts`, `src/features/radio`.

### Brief 17: Speak to it, hear it back

> Add voice input to the assistant using the browser's speech recognition where it exists, and hide the button where it doesn't. Ask for the microphone only when the button is pressed, and allow it for this origin only in `Permissions-Policy`. Add a "Read aloud" button to each answer that uses the speech route, in the answer's language.

**Result:** `src/hooks/useVoiceInput.ts`, `src/hooks/usePlayer.ts`, the `speak` route, the `Permissions-Policy` in `vercel.json`.

## 6. Languages and accessibility

### Brief 18: Hindi and Gujarati, properly

> Translate the whole interface into Hindi and Gujarati in their own scripts, and keep units and NOAA names readable. AI answers and the radio must follow the chosen language and write numbers as plain digits. Add a test that fails if any text is missing or left in English in either language.

**Result:** `src/i18n/hi.ts`, `src/i18n/gu.ts`, the language rules in `server/services/prompts.ts`, `tests/copy.test.ts`.

### Brief 19: WCAG 2.2 AA, proven by tests

> Audit for WCAG 2.2 AA. Check for landmarks, a single h1, a skip link as the first Tab stop, visible focus, a live region that announces new answers, and a text table behind every chart ("Show the numbers"). Touch targets must be at least 44 px, and no meaning may rest on colour alone. Add axe checks to the Playwright suite in all three languages, on desktop and on a phone.

**Result:** [ACCESSIBILITY.md](ACCESSIBILITY.md) and `e2e/app.spec.ts`.

## 7. Security and efficiency

### Brief 20: One gate for every request

> Harden the API. Every POST passes one gate in a fixed order: method, JSON content type, body cap (also enforced while streaming), same origin, zod schema, then the rate limit, all before any model call. Rate limits live in Redis, shared by every instance: a burst window and a daily allowance per client, plus a daily ceiling for the whole app. They fail closed. Key them on a salted hash of an address the client can't spoof. Ship a CSP with no `unsafe-*`, HSTS and the usual headers from `vercel.json`, and write a threat model.

**Result:** `server/http/guard.ts`, `server/http/route.ts`, `server/adapters/upstash.ts`, `POLICIES` in `server/routes.ts`, `vercel.json`, [SECURITY.md](SECURITY.md).

### Brief 21: Spend as little as possible

> Cut cost and load time. Cache the GET routes at the CDN with `s-maxage` and `stale-while-revalidate`, cache the snapshot and AI answers in Redis, and split React and zod into their own chunks. Never poll faster than the data changes, and stop refreshing while the tab is hidden. Report the gzip sizes of what ships.

**Result:** [EFFICIENCY.md](EFFICIENCY.md), the cache headers in `server/http/route.ts`, `src/hooks/useLive.ts`, the chunking in `vite.config.ts`.

## 8. Testing and live checks

### Brief 22: Tests at every level

> Write tests at three levels. Pure domain functions get boundary cases. Adapters run against recorded real responses with a fake fetch. Routes run end to end through `compose()` with fake models and cover every refusal path. Add one test that reads README.md and fails if a rate limit, model name, count or link in it no longer matches the code. Raise the coverage gate as coverage grows, and never lower it.

**Result:** the test files next to the code, `server/routes.test.ts`, `tests/readme.test.ts`, [TESTING.md](TESTING.md).

### Brief 23: Check the live site against the source

> Deploy to Vercel and compare the live dashboard with NOAA's and INTERMAGNET's own pages. Every value should match its source within one update cycle. Report each mismatch with the source value, our value and the time. Then run the Playwright suite against the production URL on desktop and phone.

**Result:** every value matched. The check led to using NOAA's own R, S and G values where the feed provides them, and the e2e suite now runs against any URL (`BASE_URL`).

## 9. Docs, review and release

### Brief 24: A README for a reviewer with ten minutes

> Write the README for a reviewer who has ten minutes. Cover the chosen vertical, the approach, how it works (with a diagram), what is new, the assumptions and the known limits. Add a table that maps each requirement in the brief to the feature, the file that implements it and the test that proves it. Put the details for each criterion in CODE_QUALITY, SECURITY, EFFICIENCY, TESTING, ACCESSIBILITY and PROBLEM_ALIGNMENT.

**Result:** [README.md](README.md), the six criterion documents, and the ADRs in [`docs/adr`](docs/adr).

### Brief 25: A strict review, then fix what it finds

> Review the repository the way a strict senior reviewer would. List concrete weaknesses with file and function names, ranked by impact: a security gap outranks a style nit. Then fix the top items, one commit each, with `verify` green after every commit.

**Result:** keyboard focus that only shows for keyboard users, a type guard in place of a lint suppression in the Redis adapter, storage writes that report failure, a per-client daily cap and a spoof-proof client key for the rate limiter.

### Brief 26: Final pass before release

> Final pass before release. Raise coverage on the least-covered modules, and make sure nothing in the README claims more than the code does. Confirm that the live site loads with no console errors or CSP violations, and that no secret appears anywhere in the git history.

**Result:** 95% line coverage behind a raised gate, browser tests green against production, and a clean history scan.
