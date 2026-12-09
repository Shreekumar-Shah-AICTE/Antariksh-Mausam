/**
 * The Sun-to-Earth diagram: NASA SDO's live Sun on the left, Earth and its magnetic shield on the
 * right, and the three waves travelling between them at three very different speeds.
 */
import { useState } from 'react';
import { SUN_IMAGE_URL } from '../../../shared/config/sources.js';
import { WAVES, type WaveId } from '../../../shared/config/states.js';
import { usePrefs } from '../../state/prefs.js';

const LANES: Readonly<Record<WaveId, number>> = { light: 70, particles: 110, cloud: 150 };
const SUN = { x: 110, y: 110, r: 84, inset: 6, halo: 14 } as const;
const LABEL_RISE = 9;
const EARTH = { x: 540, y: 110, r: 22 } as const;
const PATH = { from: 210, to: 500 } as const;
const DOTS = [0, 1, 2] as const;

export function SunEarth() {
  const { t } = usePrefs();
  const [sunLoaded, setSunLoaded] = useState(true);
  return (
    <figure className="sun-earth">
      <svg viewBox="0 0 600 220" role="img" aria-labelledby="sun-earth-title">
        <title id="sun-earth-title">{t.hero.diagram}</title>
        <defs>
          <radialGradient id="sun-glow">
            <stop offset="0%" stopColor="#FFE9A8" />
            <stop offset="60%" stopColor="#FFB347" />
            <stop offset="100%" stopColor="#FF7A00" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="earth-fill" cx="35%" cy="35%">
            <stop offset="0%" stopColor="#7CC6FF" />
            <stop offset="100%" stopColor="#1B4F9C" />
          </radialGradient>
          <clipPath id="sun-clip">
            <circle cx={SUN.x} cy={SUN.y} r={SUN.r - SUN.inset} />
          </clipPath>
        </defs>
        <circle cx={SUN.x} cy={SUN.y} r={SUN.r + SUN.halo} fill="url(#sun-glow)" className="sun-halo" />
        {sunLoaded ? (
          <image
            href={SUN_IMAGE_URL}
            x={SUN.x - SUN.r}
            y={SUN.y - SUN.r}
            width={SUN.r * 2}
            height={SUN.r * 2}
            clipPath="url(#sun-clip)"
            onError={() => {
              setSunLoaded(false);
            }}
          />
        ) : null}
        {WAVES.map((wave) => (
          <g key={wave} className={`lane lane-${wave}`}>
            <line x1={PATH.from} x2={PATH.to} y1={LANES[wave]} y2={LANES[wave]} />
            {DOTS.map((dot) => (
              <circle key={dot} className={`dot dot-${String(dot)}`} cx={PATH.from} cy={LANES[wave]} r="5" />
            ))}
            <text x={(PATH.from + PATH.to) / 2} y={LANES[wave] - LABEL_RISE} textAnchor="middle">
              {t.waves.names[wave]}
            </text>
          </g>
        ))}
        <path className="shield" d="M512 60 Q470 110 512 160 M500 44 Q448 110 500 176" />
        <circle cx={EARTH.x} cy={EARTH.y} r={EARTH.r} fill="url(#earth-fill)" />
      </svg>
      <figcaption>{t.hero.sunCaption}</figcaption>
    </figure>
  );
}
