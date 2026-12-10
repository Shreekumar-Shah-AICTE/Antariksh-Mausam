/** The share card: drawn only from checked snapshot values, then shared through the Web Share API or saved as a PNG. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RECORDED_READINGS } from '../../../shared/data/recorded.js';
import { buildSnapshot } from '../../../shared/domain/snapshot.js';
import { COPY } from '../../i18n/index.js';
import { drawCard, shareToday } from './shareCard.js';

const snapshot = buildSnapshot(RECORDED_READINGS, [], '2026-12-10T06:00:00.000Z');
const t = COPY.en;
const PNG = new Blob(['png'], { type: 'image/png' });

function fakeContext() {
  const texts: string[] = [];
  return {
    texts,
    fillStyle: '',
    font: '',
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillText: (text: string) => {
      texts.push(text);
    },
  };
}

function define(target: object, key: string, value: unknown): void {
  Object.defineProperty(target, key, { configurable: true, writable: true, value });
}

function stubCanvas(context: unknown, blob: Blob | null): void {
  define(HTMLCanvasElement.prototype, 'getContext', () => context);
  define(HTMLCanvasElement.prototype, 'toBlob', (done: (made: Blob | null) => void) => {
    done(blob);
  });
}

const original = {
  getContext: Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext'),
  toBlob: Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'toBlob'),
};

afterEach(() => {
  if (original.getContext) Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', original.getContext);
  if (original.toBlob) Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', original.toBlob);
  Reflect.deleteProperty(navigator, 'canShare');
  Reflect.deleteProperty(navigator, 'share');
  vi.restoreAllMocks();
});

describe('share card', () => {
  it('reports false when the browser has no 2D canvas', async () => {
    stubCanvas(null, PNG);
    expect(drawCard(document.createElement('canvas'), snapshot, t)).toBe(false);
    await expect(shareToday(snapshot, t)).resolves.toBe(false);
  });

  it('draws the brand, the numbers and the NOAA scales at link-preview size', () => {
    const context = fakeContext();
    stubCanvas(context, PNG);
    const canvas = document.createElement('canvas');
    expect(drawCard(canvas, snapshot, t)).toBe(true);
    expect([canvas.width, canvas.height]).toEqual([1200, 630]);
    expect(context.texts).toContain(t.appName);
    expect(context.texts).toContain(t.hero.title[snapshot.headline.value.state]);
    expect(context.texts.some((line) => line.startsWith(`Kp ${snapshot.kp.value.label} · `))).toBe(true);
    expect(context.texts).toContain(
      `R${String(snapshot.scales.R.value)} · S${String(snapshot.scales.S.value)} · G${String(snapshot.scales.G.value)} (NOAA)`,
    );
  });

  it('shares the PNG when the browser can share files', async () => {
    stubCanvas(fakeContext(), PNG);
    const share = vi.fn(() => Promise.resolve());
    define(navigator, 'canShare', () => true);
    define(navigator, 'share', share);
    await expect(shareToday(snapshot, t)).resolves.toBe(true);
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ title: t.share.title }));
  });

  it('still finishes when the person cancels the share sheet', async () => {
    stubCanvas(fakeContext(), PNG);
    define(navigator, 'canShare', () => true);
    define(navigator, 'share', () => Promise.reject(new DOMException('cancelled', 'AbortError')));
    await expect(shareToday(snapshot, t)).resolves.toBe(true);
  });

  it('downloads the PNG when sharing files is not supported', async () => {
    stubCanvas(fakeContext(), PNG);
    define(
      URL,
      'createObjectURL',
      vi.fn(() => 'blob:card'),
    );
    const revoke = vi.fn();
    define(URL, 'revokeObjectURL', revoke);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await expect(shareToday(snapshot, t)).resolves.toBe(true);
    expect(click).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith('blob:card');
  });

  it('gives up when the canvas cannot make a PNG', async () => {
    stubCanvas(fakeContext(), null);
    await expect(shareToday(snapshot, t)).resolves.toBe(false);
  });
});
