/**
 * English copy: the source of truth for the Copy type. Hindi and Gujarati must provide every key.
 * Functions take only numbers and words the app has already checked; they never see model text.
 */
import type { ExplainLevel, RadioStyle } from '../../shared/config/languages.js';
import type { LevelWord } from '../../shared/config/scales.js';
import type { WaveId, WaveState } from '../../shared/config/states.js';
import type { SectionId } from '../../shared/contracts/assistant.js';
import type { MomentId } from '../../shared/domain/replay.js';
import type { StormId } from '../../shared/contracts/magnetometer.js';

type ByLevel = Readonly<Record<ExplainLevel, string>>;

export const en = {
  appName: 'Antariksh Mausam',
  tagline: 'Space weather, made simple for India',
  skip: 'Skip to content',
  nav: { now: 'Now', waves: 'Three waves', india: 'India lens', replay: 'Storm replay', radio: 'Radio', learn: 'Learn' } satisfies Record<
    SectionId,
    string
  >,
  controls: { language: 'Language', level: 'Explain like', presenter: 'Presenter mode', tour: 'Take the tour', share: 'Share today' },
  levels: { kid: 'Kid', student: 'Student', scientist: 'Scientist' } satisfies ByLevel,
  states: { quiet: 'Quiet', active: 'Active', storm: 'Storm', severe: 'Severe storm' } satisfies Record<WaveState, string>,
  levelWords: {
    none: 'none',
    minor: 'minor',
    moderate: 'moderate',
    strong: 'strong',
    severe: 'severe',
    extreme: 'extreme',
  } satisfies Record<LevelWord, string>,
  kinds: { observed: 'Observed', 'official-forecast': 'Official forecast', 'our-explanation': 'Our explanation' },
  source: 'Source',
  hero: {
    title: {
      quiet: 'Space is calm today',
      active: 'The Sun is a little busy today',
      storm: 'A geomagnetic storm is under way',
      severe: 'A strong geomagnetic storm is under way',
    } satisfies Record<WaveState, string>,
    kpLine: (kp: string, label: string) => `Planetary Kp is ${kp} (${label}). Kp runs from 0, calm, to 9, extreme.`,
    light: (min: number, sec: number) => `The sunlight on your face left the Sun ${String(min)} min ${String(sec)} s ago.`,
    wind: (speed: number, minutes: number) =>
      `Solar wind: ${String(speed)} km/s. What the L1 monitor sees now reaches Earth in about ${String(minutes)} minutes.`,
    sunAlt: "The Sun right now in extreme ultraviolet light, from NASA's Solar Dynamics Observatory",
    sunCaption: 'Live Sun · NASA SDO',
    diagram:
      'The Sun sends three waves to Earth: a light flash in about 8 minutes, a particle shower in under an hour, and a magnetic cloud in 1 to 3 days.',
    updated: (time: string) => `Updated ${time} IST`,
    recorded: 'Some live feeds did not answer, so part of this page uses the recorded sample of 9 Dec 2026.',
    offline: "You are offline. Showing the recorded sample of 9 Dec 2026; it is not today's data.",
    starters: ['Is there a space storm today?', 'Can we see auroras from India?', 'What happened in May 2024?', 'Explain Kp like I am ten'],
    askTitle: 'Ask Antariksh',
  },
  waves: {
    title: 'The three waves the Sun sends',
    intro: 'Every outburst on the Sun reaches us in up to three waves. NOAA rates each on its own scale from 1 (minor) to 5 (extreme).',
    names: { light: 'Light flash', particles: 'Particle shower', cloud: 'Magnetic cloud' } satisfies Record<WaveId, string>,
    scales: { light: 'R · radio blackouts', particles: 'S · radiation storms', cloud: 'G · geomagnetic storms' } satisfies Record<
      WaveId,
      string
    >,
    travel: {
      light: 'Arrives in 8 min 19 s',
      particles: 'Arrives in 20 min to a few hours',
      cloud: 'Arrives in 15 hours to 3 days',
    } satisfies Record<WaveId, string>,
    reading: { light: 'X-ray class now', particles: 'Protons ≥10 MeV', cloud: 'Kp now' } satisfies Record<WaveId, string>,
    level: (letter: string, level: number, word: string) => `${letter}${String(level)} · ${word}`,
    about: {
      light: {
        kid: 'The Sun flashes like a camera. The flash is X-ray light and gets here in 8 minutes.',
        student: 'A solar flare is a burst of X-rays. It reaches Earth at light speed and can fade HF radio on the day side.',
        scientist: 'GOES 0.1–0.8 nm X-ray flux sets the R level: M1 starts R1, X10 starts R4. Effects are on the sunlit hemisphere.',
      },
      particles: {
        kid: 'Tiny super-fast bits from the Sun rain down. Thick air keeps us safe; satellites feel them.',
        student: 'Protons sped up by flares and shocks arrive within hours. They matter for satellites, astronauts and polar flights.',
        scientist: 'S level follows GOES ≥10 MeV integral proton flux: 10 pfu is S1, each level is ten times more.',
      },
      cloud: {
        kid: "A huge magnetic bubble hits Earth's magnetic shield and shakes it. Then compasses wobble and auroras glow.",
        student: 'A coronal mass ejection takes 1–3 days. If its field points south, energy pours in and the Kp index rises.',
        scientist: 'G level is set by planetary Kp: Kp 5 is G1, Kp 9 is G5. Southward Bz couples the solar wind to the magnetosphere.',
      },
    } satisfies Record<WaveId, ByLevel>,
  },
  kp: {
    title: 'Kp index: the last days and the NOAA forecast',
    legend: { observed: 'Observed', estimated: 'Estimated', predicted: 'NOAA forecast' },
    chartLabel: (peak: string) => `Bar chart of Kp in 3-hour blocks. Highest forecast value ${peak}. The table below has every value.`,
    showTable: 'Show the numbers',
    hideTable: 'Hide the numbers',
    time: 'Time (IST)',
    value: 'Kp',
    status: 'Status',
    forecastTitle: 'NOAA official 3-day outlook',
    day: 'Day',
    g: 'Storm level (G)',
    rMinor: 'Flare chance R1–R2',
    rMajor: 'Flare chance R3+',
    s: 'Radiation storm S1+',
    stormLine: 'G1 storm line (Kp 5)',
  },
  alerts: {
    title: 'Latest messages from NOAA',
    intro:
      'The newest official messages, word for word. Warnings and watches are forecasts; alerts and summaries report what was measured.',
    none: 'NOAA has issued no alerts in the last few days.',
    explain: 'Explain this',
    question: (title: string) => `Explain this NOAA message in simple words: "${title}"`,
  },
  india: {
    title: "India lens: Hyderabad's magnetic needle",
    intro:
      "How far the Earth's magnetic field swung yesterday at the Hyderabad observatory (CSIR-NGRI), measured every minute and shared through INTERMAGNET.",
    swing: (nT: number) => `Swing yesterday: ${String(nT)} nT`,
    meaning: {
      quiet: 'A normal day. The daily rhythm of the ionosphere moves the needle by a few tens of nT.',
      active: 'A little disturbed: more than the usual daily rhythm.',
      storm: 'Storm-level disturbance for India, where storms show up smaller than near the poles.',
      severe: 'A very large swing for India, seen only in big storms.',
    } satisfies Record<WaveState, string>,
    chartLabel: (day: string, nT: number) =>
      `Line chart of the change in the horizontal field at Hyderabad on ${day} UTC; total swing ${String(nT)} nT.`,
    axis: 'nT from the quiet level',
    recorded: 'Recorded sample: the live observatory data did not answer.',
    storiesTitle: 'India in the history of space weather',
    stories: [
      {
        year: '1859',
        text: "During the Carrington storm, Mumbai's Colaba Observatory recorded the field dropping by about 1,600 nT, one of the largest dips ever measured.",
      },
      {
        year: '2024',
        text: 'In May 2024 the strongest storm in 20 years (G5) shook the needle at Alibag, and auroras were photographed from Hanle in Ladakh.',
      },
      { year: 'Today', text: "Aditya-L1, India's solar observatory, watches the Sun from the L1 point, 1.5 million km away." },
    ],
  },
  replay: {
    title: 'Storm replay',
    intro: 'Watch a real storm unfold hour by hour: planetary Kp and the magnetic needle at an Indian observatory.',
    storms: { 'may-2024': 'May 2024 · G5', 'jan-2026': 'January 2026 · G4' } satisfies Record<StormId, string>,
    station: (name: string) => `Needle: ${name}`,
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    scrubber: 'Replay time',
    readout: (kp: string, g: number, nT: number) => `Kp ${kp} · G${String(g)} · needle ${String(nT)} nT`,
    moments: {
      'storm-begins': 'Storm begins',
      'needle-jump': 'Needle jumps',
      peak: 'Peak',
      'deepest-dip': 'Deepest dip',
      'calm-again': 'Calm again',
    } satisfies Record<MomentId, string>,
    narrate: {
      'storm-begins': (value: string) => `Kp reaches ${value}: the magnetic cloud has arrived and the storm begins.`,
      'needle-jump': (value: string) => `The needle jumps ${value} nT in ten minutes as the shock hits.`,
      peak: (value: string) => `Peak: Kp ${value}, the top of the storm.`,
      'deepest-dip': (value: string) => `The field is ${value} nT below normal: the deepest point.`,
      'calm-again': (value: string) => `Kp falls to ${value}. The storm is over and the field recovers.`,
    } satisfies Record<MomentId, (value: string) => string>,
    chartLabel: (name: string) => `Chart of Kp and the magnetic needle at ${name} through the storm.`,
  },
  radio: {
    title: 'Antariksh Radio',
    intro:
      'A 40-second spoken bulletin for today, by a host and a scientist. Gemini writes it from the live numbers and voices it in your language.',
    styles: { radio: 'Radio show', teacher: 'Teacher', story: 'Storyteller', calm: 'Calm' } satisfies Record<RadioStyle, string>,
    style: 'Voice style',
    make: "Play today's bulletin",
    stop: 'Stop',
    writing: 'Writing the bulletin from live data…',
    voicing: 'Recording the voices…',
    playing: 'On air',
    browserVoice: 'Gemini voice is busy, so your browser is reading the bulletin.',
    ruleScript: 'Built-in script (Gemini is busy).',
    transcript: 'Transcript',
    speakers: { host: 'Host', scientist: 'Scientist' },
  },
  learn: {
    title: 'Learn',
    scalesTitle: 'How to read the NOAA scales',
    scalesIntro: 'R, S and G each run from 1 to 5. Every level is roughly ten times stronger than the one before.',
    gRow: (level: number, kp: number) => `G${String(level)} begins at Kp ${String(kp)}`,
    glossaryTitle: 'Words to know',
    glossary: [
      ['Solar wind', 'A steady stream of charged particles blowing from the Sun at 300–800 km/s.'],
      ['Coronal mass ejection (CME)', 'A billion-tonne magnetic cloud thrown out by the Sun.'],
      ['Kp index', 'A 0–9 score of how disturbed Earth’s magnetic field is, every three hours.'],
      ['Bz', 'The north–south direction of the solar wind’s magnetic field. South (negative) opens the door to storms.'],
      ['nT (nanotesla)', 'The unit of magnetic field change. Earth’s field is about 40,000 nT at Hyderabad.'],
      ['L1 point', 'A spot 1.5 million km sunward where Aditya-L1 and other craft watch the solar wind.'],
      ['Aurora', 'Glowing sky light made when storm particles hit the upper air.'],
    ] satisfies (readonly [term: string, meaning: string])[],
    quizTitle: 'Quick quiz',
    quizStart: 'Start the quiz',
    question: (n: number, total: number) => `Question ${String(n)} of ${String(total)}`,
    right: 'Right!',
    wrong: (answer: string) => `Not quite. The answer is: ${answer}`,
    next: 'Next question',
    score: (n: number, total: number) => `You got ${String(n)} of ${String(total)}.`,
    again: 'Try again',
    quiz: [
      { q: 'Which wave from the Sun arrives first?', options: ['Magnetic cloud', 'Light flash', 'Particle shower'], answer: 1 },
      { q: 'Kp 5 means…', options: ['A G1 storm', 'A calm day', 'A G5 storm'], answer: 0 },
      { q: 'Where does Aditya-L1 watch the Sun from?', options: ['The Moon', 'The L1 point', 'Hyderabad'], answer: 1 },
      { q: 'Which way must Bz point to drive a storm?', options: ['North', 'South', 'It does not matter'], answer: 1 },
      {
        q: 'What did Colaba Observatory record in 1859?',
        options: ['A huge magnetic dip', 'A solar eclipse', 'A monsoon storm'],
        answer: 0,
      },
    ],
  },
  chat: {
    title: 'Ask Antariksh',
    intro: 'Ask anything about space weather. Answers use the live data on this page.',
    placeholder: 'Ask about the Sun, storms or auroras…',
    send: 'Send',
    mic: 'Speak your question',
    listening: 'Listening…',
    thinking: 'Checking the live data…',
    listen: 'Read aloud',
    stopListen: 'Stop reading',
    byGemini: 'Gemini, checked against live data',
    byRules: 'Built-in answer from live data',
    basedOn: (time: string) => `Data as of ${time} IST`,
    limited: 'Too many questions just now. Please wait a minute.',
    failed: 'Gemini did not answer, so here is the built-in summary.',
    close: 'Close',
    open: 'Ask Antariksh',
    did: {
      'open-replay': 'Opened the storm replay',
      'show-section': 'Moved to the section',
      'set-language': 'Changed the language',
      'set-level': 'Changed the explain level',
      'play-radio': 'Started Antariksh Radio',
      'start-quiz': 'Started the quiz',
    },
    cards: { kp: 'Kp now', india: 'Hyderabad needle yesterday', storm: 'Storm record' },
  },
  presenter: {
    step: (n: number, total: number) => `Step ${String(n)} of ${String(total)}`,
    prev: 'Back',
    next: 'Next',
    exit: 'Exit presenter mode',
    keys: 'Use ← and → to move, Esc to exit.',
    titles: [
      'Is space calm today?',
      'Three waves from the Sun',
      'What India measured',
      'Replay a real storm',
      'Antariksh Radio',
      'Ask anything',
    ],
  },
  tour: {
    label: 'Welcome tour',
    steps: [
      { title: 'Space weather, live', text: 'This page reads NOAA and Indian observatory data every few minutes and explains it simply.' },
      { title: 'Three waves', text: 'Light, particles and a magnetic cloud: each has its own NOAA scale.' },
      { title: 'Your language, your level', text: 'Switch to हिन्दी or ગુજરાતી, and choose Kid, Student or Scientist explanations.' },
      { title: 'Ask and listen', text: 'Ask Antariksh questions, replay real storms, and play a spoken radio bulletin.' },
    ],
    next: 'Next',
    done: 'Start exploring',
    skip: 'Skip tour',
  },
  share: {
    title: 'Space weather today',
    done: 'Image saved. Share it anywhere.',
    alt: "Today's space weather card",
  },
  footer: {
    sources: 'Data: NOAA SWPC, GOES and real-time solar wind; INTERMAGNET (CSIR-NGRI Hyderabad, IIG Alibag); GFZ Kp; NASA SDO.',
    disclaimer: 'An explainer, not an official warning service. For official forecasts see NOAA SWPC.',
    code: 'Source code',
  },
};

export type Copy = typeof en;
