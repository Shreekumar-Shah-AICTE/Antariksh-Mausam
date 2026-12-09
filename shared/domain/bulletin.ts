/** The built-in Antariksh Radio script: two speakers, only numbers from the snapshot. */
import { BULLETIN_PHRASES, type BulletinFacts } from '../config/bulletin-phrases.js';
import type { Language } from '../config/languages.js';
import type { Snapshot } from '../contracts/snapshot.js';
import type { Turn } from '../contracts/speech.js';
import { forecastPeak } from './kp.js';
import { kpLabel } from './scale.js';

/** The facts a bulletin may speak, taken from a checked snapshot. O(n) in the Kp bars. */
export function bulletinFacts(snapshot: Snapshot): BulletinFacts {
  return {
    state: snapshot.headline.value.state,
    kp: snapshot.kp.value.label,
    g: snapshot.scales.G.value,
    windSpeed: Math.round(snapshot.wind.value.speed),
    arrivalMinutes: snapshot.arrivalMinutes.value,
    flare: snapshot.flare.value.current,
    r: snapshot.scales.R.value,
    forecastPeak: kpLabel(forecastPeak(snapshot.kpSeries.value)),
  };
}

/** Six turns, host and scientist taking turns, in the chosen language. */
export function ruleBulletin(facts: BulletinFacts, lang: Language): Turn[] {
  const say = BULLETIN_PHRASES[lang];
  return [
    { speaker: 'host', text: `${say.greeting} ${say.now(say.states[facts.state])}` },
    { speaker: 'scientist', text: say.kp(facts) },
    { speaker: 'scientist', text: say.wind(facts) },
    { speaker: 'host', text: say.flare(facts) },
    { speaker: 'scientist', text: say.forecast(facts) },
    { speaker: 'host', text: say.outro },
  ];
}

/** Numbers a bulletin or chat answer may use: every number in the snapshot's key facts. */
export function allowedNumbers(snapshot: Snapshot): number[] {
  const { wind, kp, arrivalMinutes, protons } = snapshot;
  const bars = snapshot.kpSeries.value.map((bar) => bar.kp);
  return [
    wind.value.speed,
    wind.value.bz,
    wind.value.bt,
    kp.value.now,
    arrivalMinutes.value,
    protons.value.pfu,
    ...bars,
    ...snapshot.forecast.value.flatMap((day) => [day.rMinor ?? 0, day.rMajor ?? 0, day.s ?? 0]),
  ];
}
