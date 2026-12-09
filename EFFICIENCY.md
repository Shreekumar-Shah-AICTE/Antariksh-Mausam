# Efficiency

The app should feel instant on a mid-range phone on 4G, and cost as little Gemini quota as possible.

## Caching, in three places

| What | Where | Lifetime | Why |
| --- | --- | --- | --- |
| `GET /api/snapshot` | Vercel CDN (`s-maxage`, then `stale-while-revalidate` for 5× as long) | 60 s | NOAA feeds update every 1–5 minutes |
| `GET /api/india` | Vercel CDN | 1 h | INTERMAGNET publishes Indian minute data about a day late |
| The built snapshot (all seven feeds) | Redis, inside the snapshot service | 60 s | a cold function reuses what another one just read and built |
| Chat answers | Redis, key = SHA-256 of the question (language, level and conversation) | 5 min | a starter question costs one Gemini call however many people ask it; the answer shows the time of its data |
| Radio scripts | Redis, key = SHA-256 of language, style and level | 10 min | one script per language, style and level |
| Static assets | browser, `max-age=31536000, immutable` | 1 year | file names carry a content hash |

Only answers written by Gemini are cached; a built-in fallback answer is cheap to redo and shouldn't hide a recovered model. Lifetimes live in `CACHE_SECONDS` (`shared/config/timing.ts`); the decorator is `server/decorators/cached.ts`.

## Time budgets

One budget per request, in `TIMING` (`shared/config/timing.ts`). The browser always waits a little longer than the server's worst case, and the server's worst case fits inside the function's `maxDuration` in `vercel.json`.

| Step                                                             | Budget                   |
| ---------------------------------------------------------------- | ------------------------ |
| One NOAA feed                                                    | 6 s                      |
| INTERMAGNET day file                                             | 9 s                      |
| One Gemini text call / whole chat request (tool rounds included) | 12 s / 24 s              |
| One Gemini speech call / whole speech request                    | 40 s / 50 s              |
| Browser gives up on chat / speech / feeds                        | 28 s / 55 s / 15 s       |
| Redis call                                                       | 1.2 s                    |
| Function `maxDuration`: snapshot / India / chat / radio / speak  | 15 / 20 / 30 / 30 / 60 s |

When a budget runs out, the next fallback takes over (backup model, recorded sample, built-in answer, the browser's own voice) instead of an error.

## Network and CPU

- The seven NOAA feeds are read in parallel; each response is size-capped and validated once on the server.
- Requests are aborted when a newer one starts or the component unmounts (`AbortController` in `src/hooks/useLive.ts`, `src/hooks/useChat.ts`, `src/hooks/useRadio.ts` and `src/client/player.ts`).
- The dashboard refreshes every 5 minutes, and only while the tab is visible.
- Magnetometer minute data is averaged into 10-minute buckets on the server, so the browser draws 144 points, not 1,440.
- No chart library: the Kp chart, India trace and replay are hand-drawn SVG.
- Fonts are self-hosted with `unicode-range` subsets, so the browser downloads only the scripts on screen (Latin, Devanagari or Gujarati).
- Functions run in Mumbai (`bom1`), close to the audience.
- An offline shell (service worker) lets the page open without a network and show the recorded sample.

## Size

Measured with `npm run build` (gzip): see the table in the README. Runtime dependencies are React, zod, the Google GenAI SDK and the Upstash clients (server only).
