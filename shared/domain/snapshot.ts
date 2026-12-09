/**
 * Builds the dashboard snapshot from checked feed readings. Pure: the time comes in as an
 * argument, so the same readings always give the same snapshot.
 */
import type { z } from 'zod';
import { LIMITS } from '../config/limits.js';
import type { AlertRows, FieldSummary, FlareLatest, KpForecastRows, NoaaScales, ProtonRows, WindSummary } from '../contracts/feeds.js';
import type { ForecastDay, Snapshot } from '../contracts/snapshot.js';
import { latestHeadlines } from './alerts.js';
import { minutesFromL1 } from './arrival.js';
import { kpBars, latestMeasured, utc } from './kp.js';
import type { ScaleLevel } from '../config/scales.js';
import { flareFlux, gLevel, kpLabel, rLevel, sLevel, toLevel } from './scale.js';
import { busiest, waveStates } from './waves.js';

/** Every feed the snapshot needs, already checked against its schema. */
export interface Readings {
  readonly scales: NoaaScales;
  readonly kp: KpForecastRows;
  readonly wind: z.infer<typeof WindSummary>;
  readonly field: z.infer<typeof FieldSummary>;
  readonly flare: z.infer<typeof FlareLatest>;
  readonly protons: z.infer<typeof ProtonRows>;
  readonly alerts: AlertRows;
}

const percent = (text: string | null): number | null => (text === null ? null : Number(text));

/** NOAA's days "1" to "3": the official three-day outlook. */
function forecastDays(scales: NoaaScales): ForecastDay[] {
  return ['1', '2', '3'].flatMap((key) => {
    const day = scales[key];
    if (day === undefined) return [];
    return [
      {
        date: day.DateStamp,
        g: toLevel(Number(day.G.Scale ?? 0)),
        rMinor: percent(day.R.MinorProb),
        rMajor: percent(day.R.MajorProb),
        s: percent(day.S.Prob),
      },
    ];
  });
}

const stampOf = (scales: NoaaScales, fallback: string): string => {
  const now = scales['0'];
  return now === undefined ? fallback : utc(`${now.DateStamp}T${now.TimeStamp}`);
};

/** The newest ≥10 MeV proton reading, or a zero reading at `fallback`. */
function latestProtons(rows: Readings['protons'], fallback: string): { flux: number; at: string } {
  const row = rows.filter((r) => r.energy === '>=10 MeV').at(-1);
  return row === undefined ? { flux: 0, at: fallback } : { flux: row.flux, at: utc(row.time_tag) };
}

type Observed = 'noaa-swpc' | 'noaa-goes' | 'noaa-rtsw';
const observed = (source: Observed, at: string) => ({ source, at, kind: 'observed' as const });
const explained = (at: string) => ({ source: 'antariksh' as const, at, kind: 'our-explanation' as const });

/** Solar wind speed and magnetic field at L1 (zeros when a summary is empty). */
function solarWind(input: Readings) {
  const [wind] = input.wind;
  const [field] = input.field;
  return { speed: wind?.proton_speed ?? 0, bz: field?.bz_gsm ?? 0, bt: field?.bt ?? 0 };
}

/** The time of each reading, falling back to `now` when a feed sent none. */
function timesOf(input: Readings, now: string) {
  const [flare] = input.flare;
  const [wind] = input.wind;
  return { flare: utc(flare?.time_tag ?? now), wind: utc(wind?.time_tag ?? now), scales: stampOf(input.scales, now) };
}

/** NOAA's own current level ("0" in noaa-scales.json), or null when it sent none. */
function officialNow(scales: NoaaScales, key: 'R' | 'S' | 'G'): ScaleLevel | null {
  const text = scales['0']?.[key].Scale ?? null;
  return text === null || text.trim() === '' || Number.isNaN(Number(text)) ? null : toLevel(Number(text));
}

interface Measured {
  readonly level: ScaleLevel;
  readonly source: Observed;
  readonly at: string;
}

/**
 * Each R, S and G level as NOAA published it (with NOAA's time), or, when NOAA's scales feed is
 * missing, worked out from the measurement with NOAA's thresholds (with the measurement's time).
 */
function scaleFacts(input: Readings, m: ReturnType<typeof measure>): Snapshot['scales'] {
  const pick = (key: 'R' | 'S' | 'G', measured: Measured) => {
    const official = officialNow(input.scales, key);
    return official === null
      ? { value: measured.level, ...observed(measured.source, measured.at) }
      : { value: official, ...observed('noaa-swpc', m.times.scales) };
  };
  return {
    R: pick('R', { level: m.levels.r, source: 'noaa-goes', at: m.times.flare }),
    S: pick('S', { level: m.levels.s, source: 'noaa-goes', at: m.protons.at }),
    G: pick('G', { level: m.levels.g, source: 'noaa-swpc', at: m.kp.t }),
  };
}

/** The measured values the snapshot is built from, each with its own time. */
function measure(input: Readings, now: string) {
  const bars = kpBars(input.kp);
  const kp = latestMeasured(bars, now) ?? { t: now, kp: 0, status: 'estimated' as const };
  const flareClass = input.flare[0]?.current_class ?? 'A0';
  const protons = latestProtons(input.protons, now);
  const levels = { r: rLevel(flareFlux(flareClass)), s: sLevel(protons.flux), g: gLevel(kp.kp) };
  return { bars, kp, flareClass, protons, levels, solar: solarWind(input), times: timesOf(input, now) };
}

function alertsOf(input: Readings): Snapshot['alerts'] {
  return latestHeadlines(input.alerts, LIMITS.maxAlerts).map((alert) => ({
    value: { code: alert.code, title: alert.title },
    source: 'noaa-swpc',
    at: utc(alert.issued.replace(' ', 'T')),
    kind: alert.kind,
  }));
}

/** Assembles the snapshot. O(n) in the Kp rows and alerts. */
export function buildSnapshot(input: Readings, recorded: readonly string[], now: string): Snapshot {
  const m = measure(input, now);
  const scales = scaleFacts(input, m);
  const waves = waveStates({
    r: toLevel(scales.R.value),
    s: toLevel(scales.S.value),
    g: toLevel(scales.G.value),
    kp: m.kp.kp,
    windSpeed: m.solar.speed,
    bz: m.solar.bz,
  });
  return {
    generatedAt: now,
    recorded: [...recorded],
    headline: { value: { state: busiest([waves.light.state, waves.particles.state, waves.cloud.state]) }, ...explained(now) },
    scales,
    forecast: { value: forecastDays(input.scales), source: 'noaa-swpc', at: m.times.scales, kind: 'official-forecast' },
    kp: { value: { now: m.kp.kp, label: kpLabel(m.kp.kp) }, ...observed('noaa-swpc', m.kp.t) },
    kpSeries: { value: m.bars, ...observed('noaa-swpc', m.kp.t) },
    wind: { value: m.solar, ...observed('noaa-rtsw', m.times.wind) },
    arrivalMinutes: { value: minutesFromL1(m.solar.speed) ?? 0, ...explained(m.times.wind) },
    flare: { value: { current: m.flareClass, level: m.levels.r }, ...observed('noaa-goes', m.times.flare) },
    protons: { value: { pfu: m.protons.flux, level: m.levels.s }, ...observed('noaa-goes', m.protons.at) },
    alerts: alertsOf(input),
    waves: {
      light: { value: waves.light, ...explained(now) },
      particles: { value: waves.particles, ...explained(now) },
      cloud: { value: waves.cloud, ...explained(now) },
    },
  };
}
