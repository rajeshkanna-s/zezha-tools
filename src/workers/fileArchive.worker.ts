import { zipSync, unzipSync } from 'fflate';
import { sanitizeArchiveFilename } from '@/utils/security';

const MAX_ARCHIVE_FILES = 2000;
const MAX_EXTRACTED_BYTES = 150 * 1024 * 1024; // 150 MB Zip-Bomb guard

export type ArchiveWorkerReq =
  | { id: number; action: 'zip'; files: { name: string; buffer: ArrayBuffer }[]; level?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 }
  | { id: number; action: 'unzip'; buffer: ArrayBuffer };

self.onmessage = (ev: MessageEvent<ArchiveWorkerReq>) => {
  const msg = ev.data;
  try {
    if (msg.action === 'zip') {
      if (msg.files.length > MAX_ARCHIVE_FILES) {
        throw new Error(`Archive exceeds maximum file limit (${MAX_ARCHIVE_FILES}).`);
      }
      const entries: Record<string, Uint8Array> = Object.create(null);
      for (const f of msg.files) {
        const safeName = sanitizeArchiveFilename(f.name);
        entries[safeName] = new Uint8Array(f.buffer);
      }
      const zipped = zipSync(entries, { level: msg.level ?? 6 });
      const out = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength);
      self.postMessage({ id: msg.id, ok: true, buffer: out }, { transfer: [out] });
    } else {
      let fileCount = 0;
      let totalBytes = 0;
      const unz = unzipSync(new Uint8Array(msg.buffer), {
        filter(file) {
          fileCount++;
          if (fileCount > MAX_ARCHIVE_FILES) {
            throw new Error(`Archive contains too many entries (limit: ${MAX_ARCHIVE_FILES}).`);
          }
          totalBytes += file.originalSize || 0;
          if (totalBytes > MAX_EXTRACTED_BYTES) {
            throw new Error('Archive exceeds maximum safe uncompressed size (150 MB limit).');
          }
          return true;
        },
      });
      const files = Object.entries(unz).map(([rawName, data]) => {
        const name = sanitizeArchiveFilename(rawName);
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
