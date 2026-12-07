import React from 'react';

export type PrefetchFn = () => void;

export type PrefetchableComponent<T extends React.ComponentType<any> = React.ComponentType<any>> =
  React.LazyExoticComponent<T> & { prefetch?: PrefetchFn };

const toolPrefetchMap = new Map<string, PrefetchFn>();
const sectionPrefetchMap = new Map<string, PrefetchFn>();
let cmdPalettePrefetch: PrefetchFn | null = null;

function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

export function lazyWithPrefetch<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): PrefetchableComponent<T> {
  let cachedPromise: Promise<{ default: T }> | null = null;
  const load = () => {
    if (!cachedPromise) {
      cachedPromise = factory().catch((err) => {
        cachedPromise = null;
        throw err;
      });
    }
    return cachedPromise;
  };
  const Comp = React.lazy(load) as PrefetchableComponent<T>;
  Comp.prefetch = () => {
    if (isSaveDataEnabled()) return;
    void load().catch(() => {});
  };
  return Comp;
}

export function registerToolPrefetch(toolId: string, fn?: PrefetchFn): void {
  if (fn) toolPrefetchMap.set(toolId, fn);
}

export function registerSectionPrefetch(sectionId: string, fn?: PrefetchFn): void {
  if (fn) sectionPrefetchMap.set(sectionId, fn);
}

export function registerCommandPalettePrefetch(fn: PrefetchFn): void {
  cmdPalettePrefetch = fn;
}

export function prefetchTool(toolId?: string | null): void {
  if (!toolId || isSaveDataEnabled()) return;
  const fn = toolPrefetchMap.get(toolId) || sectionPrefetchMap.get(toolId);
  if (fn) fn();
}

export function prefetchSection(sectionId?: string | null): void {
  if (!sectionId || isSaveDataEnabled()) return;
  const fn = sectionPrefetchMap.get(sectionId) || toolPrefetchMap.get(sectionId);
  if (fn) fn();
}

export function prefetchCommandPalette(): void {
  if (isSaveDataEnabled()) return;
  cmdPalettePrefetch?.();
}
