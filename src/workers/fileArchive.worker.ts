import { zipSync, unzipSync } from 'fflate';

export type ArchiveWorkerReq =
  | { id: number; action: 'zip'; files: { name: string; buffer: ArrayBuffer }[]; level?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 }
  | { id: number; action: 'unzip'; buffer: ArrayBuffer };

self.onmessage = (ev: MessageEvent<ArchiveWorkerReq>) => {
  const msg = ev.data;
  try {
    if (msg.action === 'zip') {
      const entries: Record<string, Uint8Array> = {};
      for (const f of msg.files) {
        entries[f.name] = new Uint8Array(f.buffer);
      }
      const zipped = zipSync(entries, { level: msg.level ?? 6 });
      const out = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength);
      self.postMessage({ id: msg.id, ok: true, buffer: out }, { transfer: [out] });
    } else {
      const unz = unzipSync(new Uint8Array(msg.buffer));
      const files = Object.entries(unz).map(([name, data]) => {
        const buf = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
        return { name, size: data.byteLength, buffer: buf };
      });
      const transfers = files.map((f) => f.buffer);
      self.postMessage({ id: msg.id, ok: true, files }, { transfer: transfers });
    }
  } catch (err) {
    self.postMessage({ id: msg.id, ok: false, error: err instanceof Error ? err.message : 'Archive operation failed' });
  }
};
