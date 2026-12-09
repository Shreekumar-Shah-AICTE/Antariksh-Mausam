/** The live numbers: the three waves, Kp history with NOAA's official outlook beside it, then NOAA's latest messages. */
import type { Snapshot } from '../../shared/contracts/snapshot.js';
import { LatestAlerts } from '../features/alerts/LatestAlerts.js';
import { Forecast } from '../features/kp/Forecast.js';
import { KpChart } from '../features/kp/KpChart.js';
import { Waves } from '../features/waves/Waves.js';

export function Dashboard({ snapshot, onAsk }: { readonly snapshot: Snapshot; readonly onAsk: (question: string) => void }) {
  return (
    <>
      <Waves snapshot={snapshot} />
      <div className="kp-block">
        <KpChart bars={snapshot.kpSeries.value} />
        <Forecast forecast={snapshot.forecast} />
      </div>
      <LatestAlerts alerts={snapshot.alerts} onAsk={onAsk} />
    </>
  );
}
