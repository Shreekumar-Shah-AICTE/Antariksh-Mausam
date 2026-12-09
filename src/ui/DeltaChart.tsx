/**
 * A magnetometer chart: the change in the horizontal field (nT) over time, with the quiet level as
 * a zero line. The replay passes a cursor; everything after it is drawn faint until it is reached.
 */
import type { ReactNode } from 'react';
import type { DeltaPoint } from '../../shared/contracts/magnetometer.js';
import { istDayTime } from '../format.js';

export const CHART = { width: 720, height: 220, top: 14, bottom: 26, left: 44 } as const;
const PLOT_HEIGHT = CHART.height - CHART.top - CHART.bottom;
const LABELS = 4;
const PAD = 1.1;
const LABEL = { dx: 6, dy: 4, baseline: 6 } as const;

export interface Scale {
  readonly x: (index: number) => number;
  readonly y: (nT: number) => number;
}

/** Fits the series into the chart, keeping zero in view. O(n). */
export function scaleFor(points: readonly DeltaPoint[]): Scale {
  const values = points.map((point) => point.nT);
  const top = Math.max(0, ...values) * PAD;
  const bottom = Math.min(0, ...values) * PAD;
  const span = top - bottom || 1;
  const step = (CHART.width - CHART.left) / Math.max(points.length - 1, 1);
  return { x: (index) => CHART.left + index * step, y: (nT) => CHART.top + ((top - nT) / span) * PLOT_HEIGHT };
}

const pathOf = (points: readonly DeltaPoint[], scale: Scale, offset = 0): string =>
  points.map((point, index) => `${index === 0 ? 'M' : 'L'}${scale.x(index + offset).toFixed(1)} ${scale.y(point.nT).toFixed(1)}`).join(' ');

interface Props {
  readonly points: readonly DeltaPoint[];
  readonly label: string;
  readonly axis: string;
  readonly cursor?: number;
  /** Drawn behind the trace (the replay's Kp blocks). */
  readonly children?: ReactNode;
}

export function DeltaChart({ points, label, axis, cursor, children }: Props) {
  const scale = scaleFor(points);
  const upTo = cursor ?? points.length - 1;
  const every = Math.max(1, Math.floor(points.length / LABELS));
  return (
    <svg className="delta-chart" viewBox={`0 0 ${String(CHART.width)} ${String(CHART.height)}`} role="img" aria-label={label}>
      <g className="axes" aria-hidden="true">
        <line className="zero" x1={CHART.left} x2={CHART.width} y1={scale.y(0)} y2={scale.y(0)} />
        <text x={CHART.left - LABEL.dx} y={scale.y(0) + LABEL.dy} textAnchor="end">
          0
        </text>
        <text x={CHART.left} y={CHART.top - 2}>
          {axis}
        </text>
        {points.map((point, index) =>
          index % every === 0 ? (
            <text key={point.t} x={scale.x(index)} y={CHART.height - LABEL.baseline}>
              {istDayTime(point.t)}
            </text>
          ) : null,
        )}
      </g>
      {children}
      <path className="trace-future" d={pathOf(points.slice(upTo), scale, upTo)} />
      <path className="trace" d={pathOf(points.slice(0, upTo + 1), scale)} />
      {cursor === undefined ? null : (
        <line className="cursor" x1={scale.x(upTo)} x2={scale.x(upTo)} y1={CHART.top} y2={CHART.height - CHART.bottom} />
      )}
    </svg>
  );
}
