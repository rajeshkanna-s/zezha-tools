import type { ImageEffectMode } from './imageEffects.worker';

let imgWorker: Worker | null = null;
let gifWorker: Worker | null = null;
let archiveWorker: Worker | null = null;
let nextId = 1;

function getImageWorker(): Worker {
  if (!imgWorker) {
    imgWorker = new Worker(new URL('./imageEffects.worker.ts', import.meta.url), { type: 'module' });
  }
  return imgWorker;
}

function getGifWorker(): Worker {
  if (!gifWorker) {
    gifWorker = new Worker(new URL('./gif.worker.ts', import.meta.url), { type: 'module' });
  }
  return gifWorker;
}

function getArchiveWorker(): Worker {
  if (!archiveWorker) {
    archiveWorker = new Worker(new URL('./fileArchive.worker.ts', import.meta.url), { type: 'module' });
  }
  return archiveWorker;
}

export function runImageEffect(
  mode: ImageEffectMode,
  imageData: ImageData,
  params?: Record<string, number | string>
): Promise<ImageData> {
  const worker = getImageWorker();
  const id = nextId++;
  const copy = new Uint8ClampedArray(imageData.data);
  const buffer = copy.buffer;

  return new Promise((resolve, reject) => {
    const onMsg = (ev: MessageEvent<{ id: number; width: number; height: number; buffer: ArrayBuffer }>) => {
      if (ev.data.id !== id) return;
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      resolve(new ImageData(new Uint8ClampedArray(ev.data.buffer), ev.data.width, ev.data.height));
    };
    const onErr = (err: ErrorEvent) => {
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      reject(new Error(err.message || 'Image worker error'));
    };
    worker.addEventListener('message', onMsg);
    worker.addEventListener('error', onErr);
    worker.postMessage({ id, mode, width: imageData.width, height: imageData.height, buffer, params }, [buffer]);
  });
}

export function encodeGifInWorker(
  width: number,
  height: number,
  frames: { delayMs: number; imageData: ImageData }[],
  repeat = 0,
  maxColors = 256
): Promise<Blob> {
  const worker = getGifWorker();
  const id = nextId++;
  const payload = frames.map((f) => {
    const buf = new Uint8ClampedArray(f.imageData.data).buffer;
    return { width, height, delayMs: f.delayMs, rgbaBuffer: buf };
  });
  const transfers = payload.map((p) => p.rgbaBuffer);

  return new Promise((resolve, reject) => {
    const onMsg = (ev: MessageEvent<{ id: number; ok: boolean; buffer?: ArrayBuffer; error?: string }>) => {
      if (ev.data.id !== id) return;
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      if (ev.data.ok && ev.data.buffer) {
        resolve(new Blob([ev.data.buffer], { type: 'image/gif' }));
      } else {
        reject(new Error(ev.data.error || 'GIF encoding failed'));
      }
    };
    const onErr = (err: ErrorEvent) => {
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      reject(new Error(err.message || 'GIF worker error'));
    };
    worker.addEventListener('message', onMsg);
    worker.addEventListener('error', onErr);
    worker.postMessage({ id, width, height, repeat, maxColors, frames: payload }, transfers);
  });
}

export async function zipFilesInWorker(
  files: { name: string; blob: Blob }[],
  level: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 = 6
): Promise<Blob> {
  const worker = getArchiveWorker();
  const id = nextId++;
  const loaded = await Promise.all(
    files.map(async (f) => ({ name: f.name, buffer: await f.blob.arrayBuffer() }))
  );
  const transfers = loaded.map((l) => l.buffer);

  return new Promise((resolve, reject) => {
    const onMsg = (ev: MessageEvent<{ id: number; ok: boolean; buffer?: ArrayBuffer; error?: string }>) => {
      if (ev.data.id !== id) return;
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      if (ev.data.ok && ev.data.buffer) {
        resolve(new Blob([ev.data.buffer], { type: 'application/zip' }));
      } else {
        reject(new Error(ev.data.error || 'ZIP failed'));
      }
    };
    const onErr = (err: ErrorEvent) => {
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      reject(new Error(err.message || 'Archive worker error'));
    };
    worker.addEventListener('message', onMsg);
    worker.addEventListener('error', onErr);
    worker.postMessage({ id, action: 'zip', files: loaded, level }, transfers);
  });
}

export async function unzipBlobInWorker(blob: Blob): Promise<{ name: string; size: number; data: Uint8Array }[]> {
  const worker = getArchiveWorker();
  const id = nextId++;
  const buffer = await blob.arrayBuffer();

  return new Promise((resolve, reject) => {
    const onMsg = (
      ev: MessageEvent<{
        id: number;
        ok: boolean;
        files?: { name: string; size: number; buffer: ArrayBuffer }[];
        error?: string;
      }>
    ) => {
      if (ev.data.id !== id) return;
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      if (ev.data.ok && ev.data.files) {
        resolve(ev.data.files.map((f) => ({ name: f.name, size: f.size, data: new Uint8Array(f.buffer) })));
      } else {
        reject(new Error(ev.data.error || 'Unzip failed'));
      }
    };
    const onErr = (err: ErrorEvent) => {
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      reject(new Error(err.message || 'Archive worker error'));
    };
    worker.addEventListener('message', onMsg);
    worker.addEventListener('error', onErr);
    worker.postMessage({ id, action: 'unzip', buffer }, [buffer]);
  });
}
