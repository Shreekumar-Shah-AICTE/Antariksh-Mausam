/** The live numbers: the three waves, then Kp history with NOAA's official outlook beside it. */
import type { Snapshot } from '../../shared/contracts/snapshot.js';
import { Forecast } from '../features/kp/Forecast.js';
import { KpChart } from '../features/kp/KpChart.js';
import { Waves } from '../features/waves/Waves.js';

export function Dashboard({ snapshot }: { readonly snapshot: Snapshot }) {
  return (
    <>
      <Waves snapshot={snapshot} />
      <div className="kp-block">
        <KpChart bars={snapshot.kpSeries.value} />
        <Forecast forecast={snapshot.forecast} />
      </div>
    </>
  );
}
