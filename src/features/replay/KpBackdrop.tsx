/** Faint Kp blocks behind the replay's needle trace, coloured by storm level. */
import { KP_MAX } from '../../../shared/config/scales.js';
import type { StormRecord } from '../../../shared/contracts/magnetometer.js';
import { CHART } from '../../ui/DeltaChart.js';
import { STATE_COLORS, kpState } from '../../ui/colors.js';

const PLOT_BOTTOM = CHART.height - CHART.bottom;
const BAND = 0.45;

export function KpBackdrop({ record }: { readonly record: StormRecord }) {
  const span = Date.parse(record.end) - Date.parse(record.start);
  const width = CHART.width - CHART.left;
  const blockWidth = width / record.kp.length;
  const x = (t: string) => CHART.left + ((Date.parse(t) - Date.parse(record.start)) / span) * width;
  return (
    <g className="kp-backdrop" aria-hidden="true">
      {record.kp.map((point) => {
        const height = (point.kp / KP_MAX) * (PLOT_BOTTOM - CHART.top) * BAND;
        return (
          <rect
            key={point.t}
            x={x(point.t)}
            y={PLOT_BOTTOM - height}
            width={blockWidth - 1}
            height={height}
            fill={STATE_COLORS[kpState(point.kp)]}
          />
        );
      })}
    </g>
  );
}
