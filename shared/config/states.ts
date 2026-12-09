/** The state words and wave names every layer shares. */

/** One word for how busy space weather is, used for colour, icon and headline. */
export const WAVE_STATES = ['quiet', 'active', 'storm', 'severe'] as const;
export type WaveState = (typeof WAVE_STATES)[number];

/** The three waves the Sun sends: light, particles and the magnetic cloud. */
export const WAVES = ['light', 'particles', 'cloud'] as const;
export type WaveId = (typeof WAVES)[number];
