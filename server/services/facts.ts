/**
 * Compact, model-friendly views of checked data. Tools and the radio writer pass these to Gemini,
 * so the model sees the same numbers the dashboard shows, each with its source and kind.
 */
import { G_THRESHOLDS, R_THRESHOLDS, S_THRESHOLDS, type ScaleKind } from '../../shared/config/scales.js';
import type { StormRecord } from '../../shared/contracts/magnetometer.js';
import type { IndiaReport, Snapshot } from '../../shared/contracts/snapshot.js';
import { forecastPeak } from '../../shared/domain/kp.js';
import { moments, stormSummary } from '../../shared/domain/replay.js';

/** The current conditions, labelled observed / official forecast / explanation. */
export function conditionsView(snapshot: Snapshot) {
  return {
    observed: {
      kp: snapshot.kp.value.now,
      kpLabel: snapshot.kp.value.label,
      kpTime: snapshot.kp.at,
      scales: { R: snapshot.scales.R.value, S: snapshot.scales.S.value, G: snapshot.scales.G.value },
      solarWindKmPerS: Math.round(snapshot.wind.value.speed),
      bzNanoTesla: snapshot.wind.value.bz,
      windTime: snapshot.wind.at,
      xrayClass: snapshot.flare.value.current,
      protonsPfu: Number(snapshot.protons.value.pfu.toFixed(2)),
      alerts: snapshot.alerts.map((alert) => `${alert.value.title} (${alert.kind}, ${alert.at})`),
    },
    officialForecast: {
      kpPeakNext3Days: forecastPeak(snapshot.kpSeries.value),
      days: snapshot.forecast.value,
    },
    ourExplanation: {
      overall: snapshot.headline.value.state,
      waves: { light: snapshot.waves.light.value, particles: snapshot.waves.particles.value, cloud: snapshot.waves.cloud.value },
      minutesForL1WindToReachEarth: snapshot.arrivalMinutes.value,
      lightTravelTime: '8 min 19 s',
    },
    sources: 'NOAA SWPC (scales, Kp, alerts), NOAA GOES (X-rays, protons), NOAA real-time solar wind at L1',
    recordedSampleFeeds: snapshot.recorded,
  };
}

export function indiaView(report: IndiaReport) {
  return {
    station: `${report.station.name} (${report.station.code})`,
    day: report.day,
    needleSwingNanoTesla: report.range.value,
    ourReading: report.state.value,
    note: 'A quiet day at Hyderabad usually swings under 80 nT from solar heating alone.',
    source: 'INTERMAGNET (CSIR-NGRI Hyderabad)',
    recordedSample: report.recorded,
  };
}

export function stormView(record: StormRecord) {
  const summary = stormSummary(record);
  return {
    storm: record.id,
    from: record.start,
    to: record.end,
    peakKp: summary.peakKp,
    peakG: summary.peakG,
    deepestDipNanoTesla: summary.dipNt,
    station: `${record.station.name} (${record.station.code}), India`,
    keyMoments: moments(record),
    sources: 'GFZ Potsdam definitive Kp; Indian Institute of Geomagnetism via INTERMAGNET',
  };
}

const THRESHOLDS: Readonly<Record<ScaleKind, { measures: string; starts: readonly number[]; unit: string }>> = {
  R: {
    measures: 'Radio blackouts from solar flare X-rays (GOES 0.1-0.8 nm flux)',
    starts: R_THRESHOLDS,
    unit: 'W/m2 (M1, M5, X1, X10, X20)',
  },
  S: { measures: 'Solar radiation storms (GOES >=10 MeV protons)', starts: S_THRESHOLDS, unit: 'pfu' },
  G: { measures: 'Geomagnetic storms (planetary Kp)', starts: G_THRESHOLDS, unit: 'Kp' },
};

export function scaleView(scale: ScaleKind) {
  const table = THRESHOLDS[scale];
  return {
    scale,
    measures: table.measures,
    levels: table.starts.map((start, index) => ({ level: `${scale}${String(index + 1)}`, startsAt: start, unit: table.unit })),
    source: 'NOAA Space Weather Scales',
  };
}
