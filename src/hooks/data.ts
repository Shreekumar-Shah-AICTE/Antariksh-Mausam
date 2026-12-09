/** The dashboard's two live feeds, each with its recorded fallback. */
import { IndiaReport, Snapshot } from '../../shared/contracts/snapshot.js';
import { RECORDED_AT, RECORDED_FEEDS, RECORDED_HYB, RECORDED_INDIA_DAY, RECORDED_READINGS } from '../../shared/data/recorded.js';
import { buildIndia } from '../../shared/domain/india.js';
import { buildSnapshot } from '../../shared/domain/snapshot.js';
import { useLive, type Live } from './useLive.js';

/** The recorded sample as a snapshot, stamped with its own time so it never passes for today. */
const recordedSnapshot = (): Snapshot => buildSnapshot(RECORDED_READINGS, RECORDED_FEEDS, RECORDED_AT);

const recordedIndia = (): IndiaReport => buildIndia(RECORDED_HYB, RECORDED_INDIA_DAY, true);

export const useSnapshot = (): Live<Snapshot> => useLive('/api/snapshot', Snapshot, recordedSnapshot);

export const useIndia = (): Live<IndiaReport> => useLive('/api/india', IndiaReport, recordedIndia);
