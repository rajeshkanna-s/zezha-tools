import { isSafeSameOriginPath } from './security';

const CHUNK_RELOAD_KEY = 'zezha-chunk-reload-ts';

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError/i.test(msg);
}

export async function recoverFromStaleChunk(targetPath?: string): Promise<boolean> {
  if (typeof window === 'undefined' || navigator.onLine === false) return false;
  try {
    const now = Date.now();
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    if (now - last < 15000) return false;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
  } catch {
    /* ignore sessionStorage access errors */
  }

  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update().catch(() => {});
    }
  } catch {
    /* ignore cache cleanup errors */
  }

  if (targetPath && isSafeSameOriginPath(targetPath) && window.location.pathname !== targetPath) {
    window.location.assign(targetPath);
  } else {
    window.location.reload();
  }
  return true;
}
