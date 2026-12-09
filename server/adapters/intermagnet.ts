/**
 * Indian observatory minute data from the INTERMAGNET web service (BGS GIN). The service sends no
 * CORS headers, so the browser cannot call it; this server adapter does, and checks the answer.
 */
import { FEED_URLS } from '../../shared/config/sources.js';
import { TIMING } from '../../shared/config/timing.js';
import { MagnetometerDay } from '../../shared/contracts/magnetometer.js';
import type { MagnetometerFeed } from '../ports/index.js';
import type { JsonReader } from './fetch.js';

/** The GIN request for one station and one UTC day of minute data, best available quality. */
export function ginUrl(station: string, date: string): string {
  const query = new URLSearchParams({
    Request: 'GetData',
    format: 'json',
    testObsys: '0',
    observatoryIagaCode: station,
    samplesPerDay: 'minute',
    dataStartDate: date,
    dataDuration: '1',
    publicationState: 'best-avail',
    orientation: 'native',
  });
  return `${FEED_URLS.magnetometer}?${query.toString()}`;
}

export function intermagnetFeed(read: JsonReader): MagnetometerFeed {
  return {
    day: (station, date) => read(ginUrl(station, date), MagnetometerDay, TIMING.magnetometerTimeoutMs),
  };
}
