/**
 * Kp in 3-hour blocks: observed, estimated and NOAA's forecast, with the G1 storm line. Status is
 * shown by fill pattern as well as colour, and the same numbers are one click away as a table.
 */
import { useState } from 'react';
import { G_THRESHOLDS, KP_MAX } from '../../../shared/config/scales.js';
import type { KpBar } from '../../../shared/contracts/snapshot.js';
import { istDayTime, kpText } from '../../format.js';
import { usePrefs } from '../../state/prefs.js';
import { STATE_COLORS, kpState } from '../../ui/colors.js';

const BOX = { width: 720, height: 200, top: 10, bottom: 24, left: 26 } as const;
const PLOT_HEIGHT = BOX.height - BOX.top - BOX.bottom;
const BARS_PER_DAY = 8;
/** Kp gridline labels: calm, unsettled, the G1 line and the top of the scale. */
const Y_TICKS = Object.values({ calm: 0, unsettled: 3, storm: G_THRESHOLDS[0], top: KP_MAX });
const LABEL = { dx: 8, dy: 4, baseline: 6 } as const;

const yOf = (kp: number): number => BOX.top + PLOT_HEIGHT * (1 - kp / KP_MAX);

function Bars({ bars }: { readonly bars: readonly KpBar[] }) {
  const step = (BOX.width - BOX.left) / Math.max(bars.length, 1);
  return bars.map((bar, index) => (
    <rect
      key={bar.t}
      className={`kp-bar kp-${bar.status}`}
      x={BOX.left + index * step + 1}
      y={yOf(bar.kp)}
      width={Math.max(step - 2, 1)}
      height={Math.max(BOX.top + PLOT_HEIGHT - yOf(bar.kp), 1)}
      fill={STATE_COLORS[kpState(bar.kp)]}
      stroke={STATE_COLORS[kpState(bar.kp)]}
    />
  ));
}

function Axes({ bars }: { readonly bars: readonly KpBar[] }) {
  const step = (BOX.width - BOX.left) / Math.max(bars.length, 1);
  const storm = yOf(G_THRESHOLDS[0]);
  return (
    <g className="axes" aria-hidden="true">
      {Y_TICKS.map((tick) => (
        <text key={tick} x={BOX.left - LABEL.dx} y={yOf(tick) + LABEL.dy} textAnchor="end">
          {tick}
        </text>
      ))}
      <line className="storm-line" x1={BOX.left} x2={BOX.width} y1={storm} y2={storm} />
      {bars.map((bar, index) =>
        index % BARS_PER_DAY === 0 ? (
          <text key={bar.t} x={BOX.left + index * step} y={BOX.height - LABEL.baseline}>
            {istDayTime(bar.t).split(',')[0]}
          </text>
        ) : null,
      )}
    </g>
  );
}

function KpTable({ bars }: { readonly bars: readonly KpBar[] }) {
  const { t } = usePrefs();
  return (
    <table className="data-table">
      <caption className="sr-only">{t.kp.title}</caption>
      <thead>
        <tr>
          <th scope="col">{t.kp.time}</th>
          <th scope="col">{t.kp.value}</th>
          <th scope="col">{t.kp.status}</th>
        </tr>
      </thead>
      <tbody>
        {bars.map((bar) => (
          <tr key={bar.t}>
            <td>{istDayTime(bar.t)}</td>
            <td>{kpText(bar.kp)}</td>
            <td>{t.kp.legend[bar.status]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function KpChart({ bars }: { readonly bars: readonly KpBar[] }) {
  const { t } = usePrefs();
  const [table, setTable] = useState(false);
  const peak = bars.filter((bar) => bar.status === 'predicted').reduce((top, bar) => Math.max(top, bar.kp), 0);
  return (
    <figure className="kp-chart">
      <figcaption>
        <h3>{t.kp.title}</h3>
      </figcaption>
      <svg viewBox={`0 0 ${String(BOX.width)} ${String(BOX.height)}`} role="img" aria-label={t.kp.chartLabel(kpText(peak))}>
        <Axes bars={bars} />
        <Bars bars={bars} />
      </svg>
      <ul className="legend">
        <li className="legend-observed">{t.kp.legend.observed}</li>
        <li className="legend-estimated">{t.kp.legend.estimated}</li>
        <li className="legend-predicted">{t.kp.legend.predicted}</li>
        <li className="legend-storm">{t.kp.stormLine}</li>
      </ul>
      <button
        type="button"
        className="ghost"
        aria-expanded={table}
        onClick={() => {
          setTable(!table);
        }}
      >
        {table ? t.kp.hideTable : t.kp.showTable}
      </button>
      {table ? <KpTable bars={bars} /> : null}
    </figure>
  );
}
