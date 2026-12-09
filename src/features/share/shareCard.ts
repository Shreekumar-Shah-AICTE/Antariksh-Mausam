/**
 * The share card: today's space weather drawn on a 1200×630 canvas (the usual link-preview size),
 * then shared through the Web Share API or saved as a PNG. Only checked snapshot values are drawn.
 */
import type { Snapshot } from '../../../shared/contracts/snapshot.js';
import { STATE_COLORS } from '../../ui/colors.js';
import { istDayTime } from '../../format.js';
import type { Copy } from '../../i18n/index.js';

const SIZE = { width: 1200, height: 630 } as const;
const FONT = "'Space Grotesk', 'Hind', 'Hind Vadodara', sans-serif";
const SUN = { x: 1010, y: 190, r: 120 } as const;
const MARGIN = 80;
/** Baselines of the card's five lines of text. */
const ROWS = { brand: 110, title: 260, numbers: 350, scales: 410, footer: 540 } as const;
const GLOW_MID = 0.6;

function drawSun(context: CanvasRenderingContext2D): void {
  const glow = context.createRadialGradient(SUN.x, SUN.y, 0, SUN.x, SUN.y, SUN.r);
  glow.addColorStop(0, '#FFE9A8');
  glow.addColorStop(GLOW_MID, '#FFB347');
  glow.addColorStop(1, 'rgba(255,122,0,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(SUN.x, SUN.y, SUN.r, 0, Math.PI * 2);
  context.fill();
}

/** Draws the card; returns false when the browser has no 2D canvas. */
export function drawCard(canvas: HTMLCanvasElement, snapshot: Snapshot, t: Copy): boolean {
  const context = canvas.getContext('2d');
  if (context === null) return false;
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  const state = snapshot.headline.value.state;
  context.fillStyle = '#070B1A';
  context.fillRect(0, 0, SIZE.width, SIZE.height);
  drawSun(context);
  context.fillStyle = '#FFC857';
  context.font = `600 34px ${FONT}`;
  context.fillText(t.appName, MARGIN, ROWS.brand);
  context.fillStyle = STATE_COLORS[state];
  context.font = `700 64px ${FONT}`;
  context.fillText(t.hero.title[state], MARGIN, ROWS.title, SIZE.width - MARGIN * 2);
  context.fillStyle = '#E8ECF8';
  context.font = `400 36px ${FONT}`;
  context.fillText(
    `Kp ${snapshot.kp.value.label} · ${String(Math.round(snapshot.wind.value.speed))} km/s · ${snapshot.flare.value.current}`,
    MARGIN,
    ROWS.numbers,
  );
  context.fillText(
    `R${String(snapshot.scales.R.value)} · S${String(snapshot.scales.S.value)} · G${String(snapshot.scales.G.value)} (NOAA)`,
    MARGIN,
    ROWS.scales,
  );
  context.fillStyle = '#AEB7D3';
  context.font = `400 28px ${FONT}`;
  context.fillText(`${istDayTime(snapshot.generatedAt)} IST · ${t.tagline}`, MARGIN, ROWS.footer, SIZE.width - MARGIN * 2);
  return true;
}

const toBlob = (canvas: HTMLCanvasElement): Promise<Blob | null> =>
  new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });

/** Shares the card, or downloads it when sharing files is not supported. Resolves when done. */
export async function shareToday(snapshot: Snapshot, t: Copy): Promise<boolean> {
  const canvas = document.createElement('canvas');
  if (!drawCard(canvas, snapshot, t)) return false;
  const blob = await toBlob(canvas);
  if (blob === null) return false;
  const file = new File([blob], 'antariksh-mausam-today.png', { type: 'image/png' });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: t.share.title }).catch(() => undefined);
    return true;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(link.href);
  return true;
}
