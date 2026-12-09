/** Size and count limits shared by the API boundary and the browser, so both enforce the same numbers. */

export const LIMITS = {
  /** Chat: turns kept as context, characters per message, and the request body cap. */
  chat: { maxTurns: 8, maxChars: 500, maxBodyBytes: 8 * 1024 },
  /** Read-aloud text cap (about 30 seconds of speech) and body cap. */
  speak: { maxChars: 600, maxBodyBytes: 8 * 1024 },
  /** A radio bulletin: turns, characters per turn and in total (about 60 s of speech), and the body cap. */
  radio: { maxTurns: 8, maxTurnChars: 320, maxTotalChars: 1_200, maxBodyBytes: 8 * 1024 },
  /** Longest assistant answer the browser accepts (characters). */
  maxReplyChars: 2_000,
  /** Answer cards the assistant may attach to one reply. */
  maxCards: 3,
  /** Browser actions the assistant may ask for in one reply. */
  maxActions: 2,
  /** Alerts shown on the dashboard. */
  maxAlerts: 4,
  /** Magnetometer samples are averaged into buckets of this many minutes. */
  magnetometerBucketMinutes: 10,
  /** Largest upstream response the server reads (bytes); the INTERMAGNET day file is about 90 KB. */
  maxUpstreamBytes: 2 * 1024 * 1024,
} as const;
