/**
 * One time budget per request. The browser waits longer than the server's worst case, and the
 * server's worst case fits inside the function's maxDuration in vercel.json.
 */
export const TIMING = {
  /** Upstream data feeds. */
  feedTimeoutMs: 6_000,
  /** The magnetometer service is slower than NOAA. */
  magnetometerTimeoutMs: 9_000,
  /** One Gemini text call, and the whole chat request (tool rounds included). */
  modelTimeoutMs: 12_000,
  chatBudgetMs: 24_000,
  /** One Gemini speech call (a 40-second bulletin takes about 10 seconds). */
  speechTimeoutMs: 40_000,
  speechBudgetMs: 50_000,
  /** The browser gives up a little after the server would have. */
  clientChatTimeoutMs: 28_000,
  clientSpeechTimeoutMs: 55_000,
  clientFeedTimeoutMs: 15_000,
  /** The dashboard refreshes this often while the tab is visible. */
  refreshMs: 5 * 60_000,
  /** Store (Redis) calls give up after this long. */
  storeTimeoutMs: 1_200,
} as const;

/** How long each kind of data is reused, matched to how often the source updates. */
export const CACHE_SECONDS = {
  /** NOAA feeds update every 1–5 minutes. */
  snapshot: 60,
  /** INTERMAGNET publishes Indian minute data about a day later. */
  india: 60 * 60,
  /** One radio script per language, style and level for ten minutes. */
  radioScript: 10 * 60,
  /** Identical chat questions about the same snapshot. */
  chatAnswer: 5 * 60,
} as const;
