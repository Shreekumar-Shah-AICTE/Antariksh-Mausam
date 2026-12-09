/** Physical constants behind the "three waves" story: distances and light travel time. */

/** Mean Sun–Earth distance in km (1 au). */
export const AU_KM = 149_597_870.7;

/** Speed of light in km/s. */
export const LIGHT_KM_PER_S = 299_792.458;

/** Distance from Earth to the L1 point where SOLAR-1, ACE and IMAP measure the solar wind (km). */
export const L1_KM = 1_500_000;

/** Typical CME travel time to Earth, in hours (fast to slow), for the "cloud" wave text. */
export const CME_TRAVEL_HOURS = { fast: 15, slow: 72 } as const;

/** Solar wind speeds (km/s) that the explanation calls slow and fast. */
export const WIND_SPEED = { slow: 400, fast: 600 } as const;

/** Southward Bz (nT) at or below this lets solar wind energy in more easily. */
export const BZ_SOUTH = -5;

export const SECONDS_PER_MINUTE = 60;
export const MS_PER_SECOND = 1_000;
export const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 3_600_000;
export const HOURS_PER_KP_BLOCK = 3;

/**
 * Background numbers the assistant may quote besides the live data: light time (8.3 min, 499 s),
 * the L1 distance (1.5 million km), the Sun's distance (150 million km), the Carrington year (1859)
 * and the "active" needle swing at Hyderabad (80 nT).
 */
export const QUOTABLE_NUMBERS = [8.3, 499, 1.5, 1_500_000, 150, 150_000_000, 1859, 80] as const;
