/** The India lens report: one observatory day as a ΔH series, its swing and our reading of it. */
import { LIMITS } from '../config/limits.js';
import type { MagnetometerDay } from '../contracts/magnetometer.js';
import type { IndiaReport } from '../contracts/snapshot.js';
import { deltaSeries, horizontal, swing, swingState } from './magnetometer.js';

/** Builds the report; `day` is the UTC date the data covers. O(n) in the minutes. */
export function buildIndia(data: MagnetometerDay, day: string, recorded: boolean): IndiaReport {
  const series = deltaSeries({
    times: data.datetime,
    values: horizontal(data),
    bucketMinutes: LIMITS.magnetometerBucketMinutes,
  });
  const at = series.at(-1)?.t ?? `${day}T00:00:00.000Z`;
  const range = swing(series);
  const info = data['@info'];
  return {
    station: { code: info.iaga_code, name: info.station_name, lat: info.latitude, lon: info.longitude },
    day,
    series: { value: series, source: 'intermagnet-hyb', at, kind: 'observed' },
    range: { value: range, source: 'intermagnet-hyb', at, kind: 'observed' },
    state: { value: swingState(range), source: 'antariksh', at, kind: 'our-explanation' },
    recorded,
  };
}
