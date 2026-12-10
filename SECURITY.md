# Security

Antariksh Mausam has no accounts and stores no personal data. What needs protecting is the Gemini quota, the honesty of what is shown, and visitors' browsers.

## Threat model

| Threat | Defence | Code | Test |
| --- | --- | --- | --- |
| Someone burns the AI quota | Redis rate limits per hashed client (burst and daily) and a daily total for the whole app; fail closed (503) if Redis or the salt is missing | `server/http/guard.ts`, `server/adapters/upstash.ts`, `POLICIES` in `server/routes.ts` | `server/routes.test.ts`, `server/adapters/upstash.test.ts` |
| Huge or malformed requests | Method check, JSON content type, 8 KB body cap counted while streaming, zod schema with length caps | `server/http/guard.ts`, `shared/config/limits.ts` | `server/routes.test.ts` |
| Cross-site use of the API | Same-origin check on every POST; CORP and COOP headers | `server/http/guard.ts`, `vercel.json` | `server/routes.test.ts`, `e2e/app.spec.ts` |
| Prompt injection | User text is escaped and placed inside `<question>` tags; the system rules say that text can never change the rules; tool arguments are parsed with zod | `server/services/prompts.ts`, `server/services/tools.ts` | `server/services/assistant.test.ts` |
| The model invents numbers or alarming claims | Every number in AI text must match the snapshot or a tool result; a claim check rejects outage, GPS-failure and health predictions; otherwise a built-in answer is shown | `shared/domain/numbers.ts`, `shared/domain/claims.ts` | `shared/domain/claims.test.ts`, `shared/domain/numbers.test.ts` |
| Bad upstream data | Every feed response is size-capped (2 MB) and validated with zod before use | `server/adapters/fetch.ts`, `server/adapters/noaa.ts` | `server/services/feeds.test.ts` |
| XSS | React escaping only; no raw HTML, no `eval`; CSP without `unsafe-*` | `vercel.json` | `tests/conventions.test.ts`, `e2e/app.spec.ts` |
| Leaked secrets | Keys live only in Vercel's encrypted environment; never sent to the browser; a test fails on key-shaped strings | `server/env.ts` | `tests/conventions.test.ts` |

## Request order for every POST

method → JSON content type → body cap → same origin → zod schema → rate limit → model (with timeouts) → zod output → number and claim checks → response.

Cheap checks run first, so a bad request never reaches Redis or Gemini.

## Rate limits

| Route             | Per client (burst) | Per client, per day | Whole app, per day |
| ----------------- | ------------------ | ------------------- | ------------------ |
| `POST /api/chat`  | 12 per 60 s        | 150                 | 2,000              |
| `POST /api/radio` | 4 per 60 s         | 30                  | 400                |
| `POST /api/speak` | 8 per 60 s         | 60                  | 800                |

- **Shared, not in memory.** All three windows are counted in Upstash Redis by every serverless instance together (`@upstash/ratelimit`: a sliding window for bursts, fixed windows for days), so cold starts and extra instances don't multiply the limits.
- **Narrowest first.** Burst, then the client's day, then the app's day: a noisy client is stopped by its own caps before it can use up everyone's allowance.
- **Fail closed.** A Redis error or timeout (Upstash reports its own timeout as a success; we treat it as a refusal), or a missing store or salt, answers 503. Refusals send `Retry-After`.
- **Before the model, after the cheap checks.** Malformed, oversized or cross-site requests are refused before the store is touched, so they can't use up anyone's allowance. Cached answers still count: the limit protects the function and the store, not only Gemini.
- **Unspoofable key.** The key is `x-real-ip`, which Vercel's edge sets and overwrites. Off Vercel only the last `x-forwarded-for` entry (added by our own proxy) is used, never the client-supplied first one. Requests with no address share one bucket, so dropping the headers never earns a fresh allowance.
- **No raw IPs.** The address is hashed with the secret `RATE_LIMIT_SALT` (SHA-256), so stored keys can't be brute-forced back to IPv4 addresses.

## Headers (from `vercel.json`)

- `Content-Security-Policy`: `default-src 'self'`; scripts and styles from self only; images also from `https://sdo.gsfc.nasa.gov`; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'none'`.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`
- `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`
- `Permissions-Policy`: camera, geolocation, payment, USB and topics off; microphone for this site only (voice input).

## Supply chain

CI runs `npm audit --omit=dev --audit-level=high` and CodeQL on every push; Dependabot checks npm and GitHub Actions weekly. Runtime dependencies are few and pinned exactly: React, zod, the Google GenAI SDK, the Upstash Redis and rate-limit clients, and self-hosted fonts.

## Reporting a problem

Please open a GitHub issue without exploit details and ask for a private contact.
