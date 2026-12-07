import { useEffect, useState } from 'react';
import type { ToolMetadata } from './toolMetadata';

type GetMetaFn = (toolId: string) => ToolMetadata | undefined;

let cachedGetMeta: GetMetaFn | null = null;
let inflight: Promise<GetMetaFn> | null = null;
const listeners = new Set<() => void>();

export function ensureToolMetadataLoaded(): Promise<GetMetaFn> {
  if (cachedGetMeta) return Promise.resolve(cachedGetMeta);
  if (!inflight) {
    inflight = import('./toolMetadata').then((mod) => {
      cachedGetMeta = mod.getToolMetadata;
      listeners.forEach((fn) => fn());
      return cachedGetMeta;
    });
  }
  return inflight;
}

export function getLoadedToolMetadata(toolId: string): ToolMetadata | undefined {
  return cachedGetMeta ? cachedGetMeta(toolId) : undefined;
}

export function useLazyToolMetadata(immediate = false): {
  ready: boolean;
  getMeta: GetMetaFn;
} {
  const [ready, setReady] = useState(() => cachedGetMeta !== null);

  useEffect(() => {
    if (cachedGetMeta) {
      if (!ready) setReady(true);
      return;
    }

    const onLoaded = () => setReady(true);
    listeners.add(onLoaded);

    let timer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;

    if (immediate) {
      void ensureToolMetadataLoaded();
    } else if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleId = (window as unknown as { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        () => {
          void ensureToolMetadataLoaded();
        },
        { timeout: 1200 }
      );
    } else {
      timer = setTimeout(() => {
        void ensureToolMetadataLoaded();
      }, 250);
    }

    return () => {
      listeners.delete(onLoaded);
      if (timer !== null) clearTimeout(timer);
      if (idleId !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      }
    };
  }, [immediate, ready]);

  return { ready, getMeta: getLoadedToolMetadata };
}
