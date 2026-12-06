export interface RecentFileMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  lastOpenedAt: number;
  thumbnail?: string;
  hasCopy?: boolean;
  toolId?: string;
  toolLabel?: string;
  sectionId?: string;
}

export interface RecentFileContext {
  toolId?: string;
  toolLabel?: string;
  sectionId?: string;
}

const META_KEY = 'zezha-recent-files-meta';
const PREFS_KEY = 'riq-app-preferences';
const DB_NAME = 'zezha-tools-local';
const DB_VERSION = 1;
const STORE_NAME = 'fileCopies';
const MAX_RECENT = 24;
const MAX_COPY_BYTES = 25 * 1024 * 1024; // 25 MB limit per copy

export const RECENT_FILES_EVENT = 'zezha-recent-files-changed';

function notifyRecentChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RECENT_FILES_EVENT));
  }
}

function getPrefsFlags(): { recentFilesEnabled: boolean; keepRecentFileCopies: boolean } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { recentFilesEnabled: true, keepRecentFileCopies: false };
    const p = JSON.parse(raw);
    return {
      recentFilesEnabled: p.recentFilesEnabled !== false,
      keepRecentFileCopies: Boolean(p.keepRecentFileCopies),
    };
  } catch {
    return { recentFilesEnabled: true, keepRecentFileCopies: false };
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

async function putFileCopy(id: string, blob: Blob): Promise<boolean> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id, blob, size: blob.size });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function getRecentFileCopy(id: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    const record = await new Promise<{ blob?: Blob } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as { blob?: Blob } | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record?.blob || null;
  } catch {
    return null;
  }
}

async function createImageThumbnail(file: File): Promise<string | undefined> {
  if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024) return undefined;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = url;
    });
    const maxDim = 96;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 64) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 64) * scale));
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    cv.getContext('2d')?.drawImage(img, 0, 0, w, h);
    return cv.toDataURL('image/webp', 0.72);
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function getRecentFiles(): RecentFileMeta[] {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? (JSON.parse(raw) as RecentFileMeta[]) : [];
  } catch {
    return [];
  }
}

export async function recordRecentFile(file: File, context?: RecentFileContext): Promise<void> {
  const { recentFilesEnabled, keepRecentFileCopies } = getPrefsFlags();
  if (!recentFilesEnabled) return;

  const id = `${file.name}-${file.size}-${file.lastModified}`;
  const thumb = await createImageThumbnail(file);
  let hasCopy = false;
  if (keepRecentFileCopies && file.size <= MAX_COPY_BYTES) {
    hasCopy = await putFileCopy(id, file);
  }

  const prev = getRecentFiles().find((item) => item.id === id);
  const list = getRecentFiles().filter((item) => item.id !== id);
  list.unshift({
    id,
    name: file.name,
    size: file.size,
    type: file.type || 'application/octet-stream',
    lastOpenedAt: Date.now(),
    thumbnail: thumb || prev?.thumbnail,
    hasCopy: hasCopy || prev?.hasCopy,
    toolId: context?.toolId || prev?.toolId,
    toolLabel: context?.toolLabel || prev?.toolLabel,
    sectionId: context?.sectionId || prev?.sectionId,
  });

  const trimmed = list.slice(0, MAX_RECENT);
  try {
    localStorage.setItem(META_KEY, JSON.stringify(trimmed));
  } catch {
    // Strip thumbnails if localStorage quota is tight
    const compact = trimmed.map(({ thumbnail: _t, ...rest }) => rest);
    try {
      localStorage.setItem(META_KEY, JSON.stringify(compact));
    } catch {
      /* ignore */
    }
  }
  notifyRecentChanged();
}

export async function removeRecentFile(id: string): Promise<void> {
  const filtered = getRecentFiles().filter((item) => item.id !== id);
  try {
    localStorage.setItem(META_KEY, JSON.stringify(filtered));
  } catch {
    /* ignore */
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    /* ignore */
  }
  notifyRecentChanged();
}

export async function clearRecentFiles(): Promise<void> {
  localStorage.removeItem(META_KEY);
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    /* ignore */
  }
  notifyRecentChanged();
}

export async function getIndexedDbStats(): Promise<{ bytes: number; copiesCount: number }> {
  try {
    const db = await openDb();
    const rows = await new Promise<{ size?: number }[]>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as { size?: number }[]) || []);
      req.onerror = () => resolve([]);
    });
    db.close();
    const bytes = rows.reduce((sum, r) => sum + (r.size || 0), 0);
    return { bytes, copiesCount: rows.length };
  } catch {
    return { bytes: 0, copiesCount: 0 };
  }
}

export function getLocalStorageBytes(): number {
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k) {
      const v = localStorage.getItem(k) || '';
      bytes += (k.length + v.length) * 2;
    }
  }
  return bytes;
}

export async function eraseAllLocalData(): Promise<void> {
  localStorage.clear();
  try {
    await new Promise<void>((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve();
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('riq-prefs-changed'));
  window.dispatchEvent(new Event('riq-activity-changed'));
  window.dispatchEvent(new Event('storage'));
  notifyRecentChanged();
}
