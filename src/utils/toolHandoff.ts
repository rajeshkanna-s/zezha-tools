/**
 * In-memory, zero-upload file handoff channel between Zezha Tools studios.
 * Allows passing an exported/processed File directly from one studio (e.g. Edit PDF,
 * Background Remover, Audio Trimmer, Video Trimmer) into the next studio without
 * forcing the user to download and re-upload.
 */

export interface ToolHandoffPayload {
  file: File;
  sourceLabel?: string;
  createdAt: number;
}

const HANDOFF_EVENT = 'zezha:tool-handoff';
const MAX_HANDOFF_AGE_MS = 5 * 60 * 1000;

const pendingHandoffs = new Map<string, ToolHandoffPayload>();

export function stageToolHandoff(
  targetToolId: string,
  file: File,
  sourceLabel?: string
): void {
  pendingHandoffs.set(targetToolId, {
    file,
    sourceLabel,
    createdAt: Date.now(),
  });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(HANDOFF_EVENT, {
        detail: { toolId: targetToolId, sourceLabel },
      })
    );
  }
}

export function consumeToolHandoff(targetToolId: string): ToolHandoffPayload | null {
  const entry = pendingHandoffs.get(targetToolId);
  if (!entry) return null;
  pendingHandoffs.delete(targetToolId);
  if (Date.now() - entry.createdAt > MAX_HANDOFF_AGE_MS) {
    return null;
  }
  return entry;
}

export function onToolHandoffRequest(
  handler: (toolId: string, sourceLabel?: string) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (ev: Event) => {
    const detail = (ev as CustomEvent<{ toolId?: string; sourceLabel?: string }>).detail;
    if (detail?.toolId) {
      handler(detail.toolId, detail.sourceLabel);
    }
  };
  window.addEventListener(HANDOFF_EVENT, listener);
  return () => window.removeEventListener(HANDOFF_EVENT, listener);
}
