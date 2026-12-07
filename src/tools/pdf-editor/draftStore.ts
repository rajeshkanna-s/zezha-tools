import type {
  DetectedFormField,
  DetectedTextBlock,
  EditAnnotation,
  EditorPage,
} from './types';

const DB_NAME = 'zezha_pdf_editor_drafts';
const DB_VERSION = 1;
const STORE_NAME = 'drafts';
const DRAFT_KEY = 'latest';
/** Cap stored PDF draft binary at 45 MB to protect mobile/browser storage quota. */
const MAX_DRAFT_BYTES = 45 * 1024 * 1024;

export interface PdfEditorDraft {
  fileName: string;
  sourceBytes: ArrayBuffer | null;
  pages: Omit<EditorPage, 'thumbUrl'>[];
  annotations: EditAnnotation[];
  formFields: DetectedFormField[];
  ocrBlocksByPage?: Record<string, DetectedTextBlock[]>;
  activePageIdx: number;
  savedAt: number;
}

function openDraftDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function savePdfDraft(input: {
  fileName: string;
  sourceBytes: Uint8Array | null;
  pages: EditorPage[];
  annotations: EditAnnotation[];
  formFields: DetectedFormField[];
  ocrBlocksByPage?: Record<string, DetectedTextBlock[]>;
  activePageIdx: number;
}): Promise<{ saved: boolean; reason?: 'too-large' | 'unavailable' }> {
  if (input.sourceBytes && input.sourceBytes.byteLength > MAX_DRAFT_BYTES) {
    return { saved: false, reason: 'too-large' };
  }
  const db = await openDraftDb();
  if (!db) return { saved: false, reason: 'unavailable' };

  const cleanPages: Omit<EditorPage, 'thumbUrl'>[] = input.pages.map(
    ({ uid, sourceIndex, widthPt, heightPt, extraRotation }) => ({
      uid,
      sourceIndex,
      widthPt,
      heightPt,
      extraRotation,
    })
  );

  const payload: PdfEditorDraft = {
    fileName: input.fileName || 'document.pdf',
    sourceBytes: input.sourceBytes ? input.sourceBytes.slice(0).buffer : null,
    pages: cleanPages,
    annotations: input.annotations,
    formFields: input.formFields,
    ocrBlocksByPage: input.ocrBlocksByPage,
    activePageIdx: input.activePageIdx,
    savedAt: Date.now(),
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload, DRAFT_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve({ saved: true });
      };
      tx.onerror = () => {
        db.close();
        resolve({ saved: false, reason: 'unavailable' });
      };
    } catch {
      db.close();
      resolve({ saved: false, reason: 'unavailable' });
    }
  });
}

export async function loadPdfDraft(): Promise<PdfEditorDraft | null> {
  const db = await openDraftDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(DRAFT_KEY);
      req.onsuccess = () => {
        db.close();
        const val = req.result as PdfEditorDraft | undefined;
        if (!val || !Array.isArray(val.pages) || val.pages.length === 0) {
          resolve(null);
          return;
        }
        resolve(val);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function clearPdfDraft(): Promise<void> {
  const db = await openDraftDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(DRAFT_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function formatRelativeDraftTime(ts: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}
