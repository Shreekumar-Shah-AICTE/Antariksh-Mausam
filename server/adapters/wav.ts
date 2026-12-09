/** WAV helpers: Gemini speech may send a WAV file or raw 16-bit PCM; the browser always gets WAV. */

const HEADER_BYTES = 44;
const PCM_BITS = 16;
const DEFAULT_RATE = 24_000;
const BYTE = 8;

/** Byte offsets of the canonical 44-byte PCM WAV header. */
const AT = {
  riff: 0,
  size: 4,
  wave: 8,
  fmt: 12,
  fmtSize: 16,
  format: 20,
  channels: 22,
  rate: 24,
  byteRate: 28,
  align: 32,
  bits: 34,
  data: 36,
  dataSize: 40,
} as const;
const FMT_CHUNK_BYTES = 16;
const PCM_FORMAT = 1;
const MONO = 1;
const ID_BYTES = 4;

/** True when the bytes already start with a RIFF/WAVE header. */
export function isWav(bytes: Uint8Array): boolean {
  const text =
    String.fromCharCode(...bytes.subarray(AT.riff, AT.riff + ID_BYTES)) +
    String.fromCharCode(...bytes.subarray(AT.wave, AT.wave + ID_BYTES));
  return text === 'RIFFWAVE';
}

/** The sample rate in a mime type such as "audio/L16;codec=pcm;rate=24000". */
export function rateOf(mimeType: string): number {
  const match = /rate=(\d+)/u.exec(mimeType);
  return match?.[1] === undefined ? DEFAULT_RATE : Number(match[1]);
}

/** Wraps mono 16-bit PCM in a 44-byte WAV header. O(n). */
export function pcmToWav(pcm: Uint8Array, rate: number): Uint8Array {
  const out = new Uint8Array(HEADER_BYTES + pcm.length);
  const view = new DataView(out.buffer);
  const write = (offset: number, text: string): void => {
    for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index));
  };
  const blockAlign = PCM_BITS / BYTE;
  write(AT.riff, 'RIFF');
  view.setUint32(AT.size, HEADER_BYTES - AT.wave + pcm.length, true);
  write(AT.wave, 'WAVE');
  write(AT.fmt, 'fmt ');
  view.setUint32(AT.fmtSize, FMT_CHUNK_BYTES, true);
  view.setUint16(AT.format, PCM_FORMAT, true);
  view.setUint16(AT.channels, MONO, true);
  view.setUint32(AT.rate, rate, true);
  view.setUint32(AT.byteRate, rate * blockAlign, true);
  view.setUint16(AT.align, blockAlign, true);
  view.setUint16(AT.bits, PCM_BITS, true);
  write(AT.data, 'data');
  view.setUint32(AT.dataSize, pcm.length, true);
  out.set(pcm, HEADER_BYTES);
  return out;
}

/** Audio bytes as WAV, whatever Gemini sent. */
export const asWav = (bytes: Uint8Array, mimeType: string): Uint8Array => (isWav(bytes) ? bytes : pcmToWav(bytes, rateOf(mimeType)));
