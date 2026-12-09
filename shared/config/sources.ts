/** Every data source the app shows, with the name and link the provenance badge cites. */

export const SOURCE_IDS = [
  'noaa-swpc',
  'noaa-goes',
  'noaa-rtsw',
  'gfz-kp',
  'intermagnet-hyb',
  'intermagnet-abg',
  'nasa-sdo',
  'antariksh',
] as const;
export type SourceId = (typeof SOURCE_IDS)[number];

export const SOURCES: Readonly<Record<SourceId, { name: string; url: string }>> = {
  'noaa-swpc': { name: 'NOAA Space Weather Prediction Center', url: 'https://www.swpc.noaa.gov/' },
  'noaa-goes': { name: 'NOAA GOES satellites (via SWPC)', url: 'https://www.swpc.noaa.gov/' },
  'noaa-rtsw': {
    name: 'NOAA real-time solar wind at L1 (via SWPC)',
    url: 'https://www.swpc.noaa.gov/products/real-time-solar-wind',
  },
  'gfz-kp': { name: 'GFZ Potsdam definitive Kp', url: 'https://kp.gfz-potsdam.de/en/' },
  'intermagnet-hyb': {
    name: 'Hyderabad observatory (CSIR-NGRI) via INTERMAGNET',
    url: 'https://intermagnet.org/',
  },
  'intermagnet-abg': {
    name: 'Alibag observatory (Indian Institute of Geomagnetism) via INTERMAGNET',
    url: 'https://intermagnet.org/',
  },
  'nasa-sdo': { name: 'NASA Solar Dynamics Observatory', url: 'https://sdo.gsfc.nasa.gov/' },
  antariksh: { name: 'Antariksh Mausam explanation', url: 'https://github.com/Shreekumar-Shah-AICTE/Antariksh-Mausam' },
};

/** Upstream endpoints. All are public and keyless. */
export const FEED_URLS = {
  scales: 'https://services.swpc.noaa.gov/products/noaa-scales.json',
  kp: 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json',
  wind: 'https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json',
  field: 'https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json',
  flare: 'https://services.swpc.noaa.gov/json/goes/primary/xray-flares-latest.json',
  protons: 'https://services.swpc.noaa.gov/json/goes/primary/integral-protons-6-hour.json',
  alerts: 'https://services.swpc.noaa.gov/products/alerts.json',
  magnetometer: 'https://imag-data.bgs.ac.uk/GIN_V1/GINServices',
} as const;
export type FeedName = keyof typeof FEED_URLS;

/** The NASA SDO image of the Sun shown on the dashboard (AIA 171 Å, updated about every 15 minutes). */
export const SUN_IMAGE_URL = 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_0171.jpg';
