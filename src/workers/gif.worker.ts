import { GIFEncoder, quantize, applyPalette } from 'gifenc';

export interface GifFrameInput {
  width: number;
  height: number;
  delayMs: number;
  rgbaBuffer: ArrayBuffer;
}

export interface GifWorkerRequest {
  id: number;
  width: number;
  height: number;
  repeat: number;
  maxColors?: number;
  frames: GifFrameInput[];
}

self.onmessage = (ev: MessageEvent<GifWorkerRequest>) => {
  const { id, width, height, repeat, maxColors = 256, frames } = ev.data;
  try {
    const gif = GIFEncoder();
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const rgba = new Uint8ClampedArray(f.rgbaBuffer);
      const palette = quantize(rgba, maxColors);
      const index = applyPalette(rgba, palette);
      gif.writeFrame(index, width, height, {
        palette,
        delay: Math.max(20, f.delayMs),
        repeat: i === 0 ? repeat : undefined,
      });
    }
    gif.finish();
    const bytes = gif.bytes();
    const outBuf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    self.postMessage({ id, ok: true, buffer: outBuf }, { transfer: [outBuf] });
  } catch (err) {
    self.postMessage({ id, ok: false, error: err instanceof Error ? err.message : 'GIF encoding failed' });
  }
};
