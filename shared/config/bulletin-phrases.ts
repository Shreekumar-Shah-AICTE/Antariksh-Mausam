/**
 * Built-in bulletin sentences in English, Hindi and Gujarati. They speak only numbers the code
 * passes in, and they are used whenever the model is unavailable or its script fails a check.
 */
import type { Language } from './languages.js';
import type { WaveState } from './states.js';

export interface BulletinFacts {
  readonly state: WaveState;
  readonly kp: string;
  readonly g: number;
  readonly windSpeed: number;
  readonly arrivalMinutes: number;
  readonly flare: string;
  readonly r: number;
  readonly forecastPeak: string;
}

export interface BulletinPhrases {
  readonly states: Readonly<Record<WaveState, string>>;
  /** The radio greeting, said once at the start of a bulletin. */
  readonly greeting: string;
  /** One sentence on today's overall state; opens both the bulletin and the built-in chat answer. */
  readonly now: (state: string) => string;
  readonly kp: (facts: BulletinFacts) => string;
  readonly wind: (facts: BulletinFacts) => string;
  readonly flare: (facts: BulletinFacts) => string;
  readonly forecast: (facts: BulletinFacts) => string;
  readonly outro: string;
}

const s = String;

export const BULLETIN_PHRASES: Readonly<Record<Language, BulletinPhrases>> = {
  en: {
    states: { quiet: 'quiet', active: 'a little active', storm: 'stormy', severe: 'very stormy' },
    greeting: 'Namaste! This is Antariksh Radio with your space weather update.',
    now: (state) => `Right now, space weather is ${state}.`,
    kp: (f) => `Earth's magnetic activity index, Kp, is ${f.kp}${f.g > 0 ? `, a G${s(f.g)} geomagnetic storm.` : ', below storm level.'}`,
    wind: (f) =>
      `The solar wind is blowing at ${s(f.windSpeed)} kilometres per second. What our monitors at L1 measure now reaches Earth in about ${s(f.arrivalMinutes)} minutes.`,
    flare: (f) =>
      `On the Sun, the X-ray level is class ${f.flare}${f.r > 0 ? `, an R${s(f.r)} radio blackout level.` : ', below radio blackout level.'}`,
    forecast: (f) => `NOAA's official forecast shows Kp up to ${f.forecastPeak} over the next three days.`,
    outro: "That's all from Antariksh Radio. Keep looking up!",
  },
  hi: {
    states: { quiet: 'शांत', active: 'थोड़ा सक्रिय', storm: 'तूफ़ानी', severe: 'बहुत तूफ़ानी' },
    greeting: 'नमस्ते! यह है अंतरिक्ष रेडियो, आपका अंतरिक्ष मौसम समाचार।',
    now: (state) => `इस समय अंतरिक्ष का मौसम ${state} है।`,
    kp: (f) =>
      `पृथ्वी की चुंबकीय हलचल का सूचकांक, Kp, अभी ${f.kp} है${f.g > 0 ? `, यानी G${s(f.g)} स्तर का भू-चुंबकीय तूफ़ान।` : ', जो तूफ़ान के स्तर से नीचे है।'}`,
    wind: (f) =>
      `सौर पवन ${s(f.windSpeed)} किलोमीटर प्रति सेकंड की रफ़्तार से बह रही है। L1 पर अभी मापी गई हवा लगभग ${s(f.arrivalMinutes)} मिनट में पृथ्वी तक पहुँचती है।`,
    flare: (f) =>
      `सूर्य पर एक्स-रे का स्तर ${f.flare} श्रेणी का है${f.r > 0 ? `, यानी R${s(f.r)} रेडियो ब्लैकआउट स्तर।` : ', जो रेडियो ब्लैकआउट स्तर से नीचे है।'}`,
    forecast: (f) => `NOAA के आधिकारिक पूर्वानुमान के अनुसार अगले तीन दिनों में Kp ${f.forecastPeak} तक जा सकता है।`,
    outro: 'अंतरिक्ष रेडियो में आज बस इतना ही। आसमान की ओर देखते रहिए!',
  },
  gu: {
    states: { quiet: 'શાંત', active: 'થોડું સક્રિય', storm: 'તોફાની', severe: 'ખૂબ તોફાની' },
    greeting: 'નમસ્તે! આ છે અંતરિક્ષ રેડિયો, તમારા અવકાશ હવામાનના સમાચાર.',
    now: (state) => `અત્યારે અવકાશનું હવામાન ${state} છે.`,
    kp: (f) =>
      `પૃથ્વીની ચુંબકીય હલચલનો સૂચકાંક, Kp, અત્યારે ${f.kp} છે${f.g > 0 ? `, એટલે કે G${s(f.g)} સ્તરનું ભૂ-ચુંબકીય તોફાન.` : ', જે તોફાનના સ્તરથી નીચે છે.'}`,
    wind: (f) =>
      `સૌર પવન ${s(f.windSpeed)} કિલોમીટર પ્રતિ સેકન્ડની ઝડપે વહે છે. L1 પર અત્યારે માપેલો પવન આશરે ${s(f.arrivalMinutes)} મિનિટમાં પૃથ્વી સુધી પહોંચે છે.`,
    flare: (f) =>
      `સૂર્ય પર એક્સ-રેનું સ્તર ${f.flare} વર્ગનું છે${f.r > 0 ? `, એટલે કે R${s(f.r)} રેડિયો બ્લેકઆઉટ સ્તર.` : ', જે રેડિયો બ્લેકઆઉટ સ્તરથી નીચે છે.'}`,
    forecast: (f) => `NOAA ની સત્તાવાર આગાહી મુજબ આવતા ત્રણ દિવસમાં Kp ${f.forecastPeak} સુધી જઈ શકે છે.`,
    outro: 'અંતરિક્ષ રેડિયોમાં આજે આટલું જ. આકાશ તરફ જોતા રહો!',
  },
};
