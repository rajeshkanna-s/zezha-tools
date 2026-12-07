import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Upload, Loader2, X, Type, Image as ImageIcon, PenTool, Stamp, Highlighter,
  EyeOff, Square, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw, Undo2,
  Redo2, Trash2, Download, Shield, MousePointer2, FileEdit, Eraser, Pencil,
  Underline, Strikethrough, Circle, Minus, ArrowUpRight, Check, StickyNote,
  Search, Layers, FileText, Copy, Eye, Plus, ArrowUp, ArrowDown, Bold, Italic,
  AlignLeft, AlignCenter, AlignRight, Printer, Maximize, FilePlus2, FormInput,
  PanelLeftClose, PanelLeftOpen, Sparkles, SlidersHorizontal, RotateCcw, HardDrive, ScanText
} from 'lucide-react';
import { getPdfJs } from '@/utils/pdfWorker';
import { consumeToolHandoff, stageToolHandoff } from '@/utils/toolHandoff';
import { downloadBlob, formatBytes } from './shared/download';
import { ContinueToBar } from './shared/ContinueToBar';
import { NumericInput } from '@/components/NumericInput';
import { SignatureModal } from './pdf-editor/SignatureModal';
import { detectPdfFormFields, exportEditedPdf } from './pdf-editor/pdfExportEngine';
import {
  clearPdfDraft,
  formatRelativeDraftTime,
  loadPdfDraft,
  savePdfDraft,
  type PdfEditorDraft,
} from './pdf-editor/draftStore';
import {
  COLOR_SWATCHES,
  HIGHLIGHT_SWATCHES,
  STAMP_PRESETS,
  makeUid,
  type DetectedFormField,
  type DetectedTextBlock,
  type EditAnnotation,
  type EditorPage,
  type EditorTool,
  type FontFamilyKey,
  type FormFieldKind,
  type FormMarkKind,
  type PointPt,
  type SearchHit,
  type ShapeKind,
} from './pdf-editor/types';

type ResizeDir = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface HistorySnap {
  pages: EditorPage[];
  annotations: EditAnnotation[];
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function sampleCanvasBgHex(canvas: HTMLCanvasElement | null, xCss: number, yCss: number, wCss: number, hCss: number, dpr: number): string {
  if (!canvas) return '#ffffff';
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '#ffffff';
  const cw = canvas.width;
  const ch = canvas.height;
  // Sample 4 points just outside the text block to avoid ink pixels
  const pts = [
    [Math.max(0, Math.round((xCss - 2) * dpr)), Math.max(0, Math.round((yCss - 2) * dpr))],
    [Math.min(cw - 1, Math.round((xCss + wCss + 2) * dpr)), Math.max(0, Math.round((yCss - 2) * dpr))],
    [Math.max(0, Math.round((xCss - 2) * dpr)), Math.min(ch - 1, Math.round((yCss + hCss + 2) * dpr))],
    [Math.min(cw - 1, Math.round((xCss + wCss + 2) * dpr)), Math.min(ch - 1, Math.round((yCss + hCss + 2) * dpr))],
  ];
  let r = 0, g = 0, b = 0, cnt = 0;
  for (const [px, py] of pts) {
    try {
      const pxData = ctx.getImageData(px, py, 1, 1).data;
      if (pxData[3] > 200) {
        r += pxData[0]; g += pxData[1]; b += pxData[2]; cnt++;
      }
    } catch { /* ignore */ }
  }
  if (cnt === 0) return '#ffffff';
  return rgbToHex(r / cnt, g / cnt, b / cnt);
}

function cssFontFamily(f?: FontFamilyKey): string {
  if (f === 'TimesRoman') return 'Georgia, "Times New Roman", serif';
  if (f === 'Courier') return '"Courier New", Courier, monospace';
  return 'Helvetica, Arial, system-ui, sans-serif';
}

const TOOL_BUTTONS: { id: EditorTool; icon: React.FC<{ size?: number }>; label: string; keyHint: string; group: string }[] = [
  { id: 'select', icon: MousePointer2, label: 'Select', keyHint: 'V', group: 'core' },
  { id: 'edit-text', icon: FileEdit, label: 'Edit PDF Text', keyHint: 'E', group: 'core' },
  { id: 'text', icon: Type, label: 'Add Text', keyHint: 'T', group: 'core' },
  { id: 'whiteout', icon: Eraser, label: 'Whiteout', keyHint: 'W', group: 'core' },
  { id: 'draw', icon: Pencil, label: 'Pen / Ink', keyHint: 'P', group: 'markup' },
  { id: 'highlight', icon: Highlighter, label: 'Highlight', keyHint: 'H', group: 'markup' },
  { id: 'underline', icon: Underline, label: 'Underline', keyHint: 'U', group: 'markup' },
  { id: 'strikeout', icon: Strikethrough, label: 'Strikeout', keyHint: 'S', group: 'markup' },
  { id: 'redact', icon: EyeOff, label: 'Redact', keyHint: 'R', group: 'markup' },
  { id: 'shape', icon: Square, label: 'Shapes', keyHint: 'O', group: 'insert' },
  { id: 'stamp', icon: Stamp, label: 'Stamps', keyHint: 'M', group: 'insert' },
  { id: 'form-mark', icon: Check, label: 'Check / Date', keyHint: 'K', group: 'insert' },
  { id: 'form-field', icon: FormInput, label: 'Form Field', keyHint: 'F', group: 'insert' },
  { id: 'signature', icon: PenTool, label: 'Signature', keyHint: 'G', group: 'insert' },
  { id: 'image', icon: ImageIcon, label: 'Image', keyHint: 'I', group: 'insert' },
  { id: 'note', icon: StickyNote, label: 'Note', keyHint: 'N', group: 'insert' },
];

export const EditPdf: React.FC = () => {
  // Document state
  const [fileName, setFileName] = useState<string>('');
  const [hasDoc, setHasDoc] = useState(false);
  const [sourceBytes, setSourceBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<EditorPage[]>([]);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [scale, setScale] = useState(1.25);

  // Annotations & Undo/Redo history
  const [annotations, setAnnotations] = useState<EditAnnotation[]>([]);
  const [history, setHistory] = useState<HistorySnap[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);

  // Active tool & tool defaults
  const [activeTool, setActiveTool] = useState<EditorTool>('select');
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState<FontFamilyKey>('Helvetica');
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('left');
  const [inkColor, setInkColor] = useState('#0f172a');
  const [fillColor, setFillColor] = useState<string>('transparent');
  const [strokeWidth, setStrokeWidth] = useState(2.5);
  const [opacity, setOpacity] = useState(1);
  const [highlightColor, setHighlightColor] = useState('#fde047');
  const [whiteoutColor, setWhiteoutColor] = useState('#ffffff');
  const [redactLabel, setRedactLabel] = useState('');
  const [shapeKind, setShapeKind] = useState<ShapeKind>('rect');
  const [stampPresetId, setStampPresetId] = useState<string>('APPROVED');
  const [customStampText, setCustomStampText] = useState('APPROVED');
  const [stampIncludeDate, setStampIncludeDate] = useState(true);
  const [formMarkKind, setFormMarkKind] = useState<FormMarkKind>('check');
  const [formFieldKind, setFormFieldKind] = useState<FormFieldKind>('text');

  // Detected PDF text blocks (for Edit Text mode), OCR layer & Form Fields
  const [detectedText, setDetectedText] = useState<DetectedTextBlock[]>([]);
  const [ocrBlocksByPage, setOcrBlocksByPage] = useState<Record<string, DetectedTextBlock[]>>({});
  const [showOcrModal, setShowOcrModal] = useState(false);
  const [ocrScope, setOcrScope] = useState<'current' | 'all'>('current');
  const [ocrLang, setOcrLang] = useState('eng');
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const [formFields, setFormFields] = useState<DetectedFormField[]>([]);
  const [flattenForms, setFlattenForms] = useState(false);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [stripMetadata, setStripMetadata] = useState(false);

  // Search
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searchCursor, setSearchCursor] = useState(0);

  // UI Panels & Modals
  const [leftTab, setLeftTab] = useState<'pages' | 'forms' | 'layers'>('pages');
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'left' | 'inspector'>('none');
  const [showSigModal, setShowSigModal] = useState(false);

  // IndexedDB crash-recovery auto-save state
  const [pendingDraft, setPendingDraft] = useState<PdfEditorDraft | null>(null);
  const [resumingDraft, setResumingDraft] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const [showWatermarkModal, setShowWatermarkModal] = useState(false);
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmColor, setWmColor] = useState('#64748b');
  const [wmOpacity, setWmOpacity] = useState(0.18);
  const [wmAngle, setWmAngle] = useState(35);
  const [wmSize, setWmSize] = useState(48);
  const [wmTiled, setWmTiled] = useState(false);
  const [wmAllPages, setWmAllPages] = useState(true);

  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Draft drag-to-create shapes / pen strokes
  const [draftRect, setDraftRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftPen, setDraftPen] = useState<PointPt[] | null>(null);

  // Refs
  const pdfDocRef = useRef<Awaited<ReturnType<ReturnType<typeof getPdfJs>['getDocument']>['promise']> | null>(null);
  const pageTextIndexRef = useRef<Map<number, string>>(new Map());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const stageScrollRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);

  const dragOpRef = useRef<{
    id: string;
    dir: ResizeDir;
    startClientX: number;
    startClientY: number;
    init: { x: number; y: number; w: number; h: number; points?: PointPt[] };
  } | null>(null);

  const drawStartPtRef = useRef<PointPt | null>(null);

  const activePage = pages[activePageIdx] || null;
  const dispW = activePage
    ? activePage.extraRotation === 90 || activePage.extraRotation === 270
      ? activePage.heightPt
      : activePage.widthPt
    : 595;
  const dispH = activePage
    ? activePage.extraRotation === 90 || activePage.extraRotation === 270
      ? activePage.widthPt
      : activePage.heightPt
    : 842;

  /* ─── History Push / Undo / Redo ─── */
  const pushHistory = useCallback((nextPages: EditorPage[], nextAnns: EditAnnotation[]) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, histIdx + 1);
      const next = [...sliced, { pages: nextPages, annotations: nextAnns }].slice(-40);
      setHistIdx(next.length - 1);
      return next;
    });
  }, [histIdx]);

  const commitAnnotations = useCallback(
    (updater: (prev: EditAnnotation[]) => EditAnnotation[]) => {
      setAnnotations((prev) => {
        const next = updater(prev);
        pushHistory(pages, next);
        return next;
      });
    },
    [pages, pushHistory]
  );

  const commitPages = useCallback(
    (updater: (prev: EditorPage[]) => EditorPage[]) => {
      setPages((prev) => {
        const next = updater(prev);
        pushHistory(next, annotations);
        return next;
      });
    },
    [annotations, pushHistory]
  );

  const canUndo = histIdx > 0;
  const canRedo = histIdx >= 0 && histIdx < history.length - 1;

  const undo = useCallback(() => {
    if (!canUndo) return;
    const idx = histIdx - 1;
    setHistIdx(idx);
    setPages(history[idx].pages);
    setAnnotations(history[idx].annotations);
    setSelectedId(null);
    setInlineEditId(null);
  }, [canUndo, histIdx, history]);

  const redo = useCallback(() => {
    if (!canRedo) return;
    const idx = histIdx + 1;
    setHistIdx(idx);
    setPages(history[idx].pages);
    setAnnotations(history[idx].annotations);
    setSelectedId(null);
    setInlineEditId(null);
  }, [canRedo, histIdx, history]);

  /* ─── Load PDF or Create Blank Document ─── */
  const generateThumbnails = useCallback(async (doc: NonNullable<typeof pdfDocRef.current>, initialPages: EditorPage[]) => {
    const cap = Math.min(initialPages.length, 48);
    for (let i = 0; i < cap; i++) {
      const ep = initialPages[i];
      if (ep.sourceIndex === null) continue;
      try {
        const p = await doc.getPage(ep.sourceIndex + 1);
        const baseVp = p.getViewport({ scale: 1 });
        const thumbScale = Math.min(0.28, 120 / baseVp.width);
        const vp = p.getViewport({ scale: thumbScale });
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.floor(vp.width));
        cv.height = Math.max(1, Math.floor(vp.height));
        const ctx = cv.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        await p.render({ canvasContext: ctx, viewport: vp, canvas: cv }).promise;
        const url = cv.toDataURL('image/jpeg', 0.7);
        setPages((prev) => prev.map((item) => (item.uid === ep.uid ? { ...item, thumbUrl: url } : item)));

        // Index plain text for instant Ctrl+F across all pages
        const tc = await p.getTextContent();
        const joined = tc.items.map((it) => ('str' in it ? it.str : '')).join(' ');
        pageTextIndexRef.current.set(ep.sourceIndex, joined);
      } catch {
        // continue gracefully
      }
    }
  }, []);

  const loadPdfFile = useCallback(async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const raw = new Uint8Array(await f.arrayBuffer());
      const pdfjs = getPdfJs();
      const doc = await pdfjs.getDocument({ data: raw.slice(0) }).promise;
      pdfDocRef.current = doc;
      pageTextIndexRef.current.clear();

      const initialPages: EditorPage[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i);
        const vp = p.getViewport({ scale: 1 });
        initialPages.push({
          uid: makeUid('pg'),
          sourceIndex: i - 1,
          widthPt: vp.width,
          heightPt: vp.height,
          extraRotation: 0,
        });
      }

      const forms = await detectPdfFormFields(raw);
      setFileName(f.name);
      setSourceBytes(raw);
      setPages(initialPages);
      setActivePageIdx(0);
      setAnnotations([]);
      setFormFields(forms);
      setOcrBlocksByPage({});
      setHistory([{ pages: initialPages, annotations: [] }]);
      setHistIdx(0);
      setSelectedId(null);
      setInlineEditId(null);
      setActiveTool('select');
      setHasDoc(true);
      if (forms.length > 0) {
        setStatusMsg(`Detected ${forms.length} fillable PDF form field${forms.length === 1 ? '' : 's'} — open Forms tab`);
      }
      void generateThumbnails(doc, initialPages);
    } catch (e) {
      setErrorMsg(e instanceof Error ? `Failed to open PDF: ${e.message}` : 'Could not open PDF file.');
    }
  }, [generateThumbnails]);

  const createBlankPdf = (size: 'a4' | 'letter') => {
    const w = size === 'a4' ? 595.28 : 612;
    const h = size === 'a4' ? 841.89 : 792;
    const firstPage: EditorPage = {
      uid: makeUid('pg'),
      sourceIndex: null,
      widthPt: w,
      heightPt: h,
      extraRotation: 0,
    };
    pdfDocRef.current = null;
    pageTextIndexRef.current.clear();
    setFileName(`new-document-${size}.pdf`);
    setSourceBytes(null);
    setPages([firstPage]);
    setActivePageIdx(0);
    setAnnotations([]);
    setFormFields([]);
    setDetectedText([]);
    setOcrBlocksByPage({});
    setHistory([{ pages: [firstPage], annotations: [] }]);
    setHistIdx(0);
    setSelectedId(null);
    setInlineEditId(null);
    setActiveTool('text');
    setHasDoc(true);
    setErrorMsg('');
    setStatusMsg('Created blank PDF — click anywhere to add text, shapes, stamps, or signatures');
  };

  /* ─── Auto-consume in-memory PDF handoff on mount ─── */
  useEffect(() => {
    const handoff = consumeToolHandoff('edit-pdf');
    if (handoff?.file) {
      void loadPdfFile([handoff.file]);
    }
  }, [loadPdfFile]);

  const handoffEditedPdf = async (targetToolId: string) => {
    setExporting(true);
    setErrorMsg('');
    try {
      const bytes = await exportEditedPdf({
        sourceBytes,
        pages,
        annotations,
        formFields,
        ocrBlocksByPage,
        flattenForms,
        includeNotes,
        stripMetadata,
      });
      const base = (fileName || 'document.pdf').replace(/\.pdf$/i, '');
      const outFile = new File([new Uint8Array(bytes)], `${base}-edited.pdf`, { type: 'application/pdf' });
      stageToolHandoff(targetToolId, outFile, 'Pro PDF Editor');
    } catch (e) {
      setErrorMsg(e instanceof Error ? `Handoff failed: ${e.message}` : 'Failed to prepare PDF handoff.');
    } finally {
      setExporting(false);
    }
  };

  /* ─── IndexedDB Crash-Recovery Draft Load, Resume & Debounced Auto-Save ─── */
  useEffect(() => {
    if (hasDoc) return;
    let alive = true;
    void loadPdfDraft().then((draft) => {
      if (alive) setPendingDraft(draft);
    });
    return () => { alive = false; };
  }, [hasDoc]);

  const resumePendingDraft = async () => {
    if (!pendingDraft) return;
    setResumingDraft(true);
    setErrorMsg('');
    try {
      let bytes: Uint8Array | null = null;
      if (pendingDraft.sourceBytes) {
        bytes = new Uint8Array(pendingDraft.sourceBytes.slice(0));
        const pdfjs = getPdfJs();
        const doc = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
        pdfDocRef.current = doc;
        pageTextIndexRef.current.clear();
        void generateThumbnails(doc, pendingDraft.pages);
      } else {
        pdfDocRef.current = null;
        pageTextIndexRef.current.clear();
      }
      const restoredPages: EditorPage[] = pendingDraft.pages.map((p) => ({ ...p }));
      setFileName(pendingDraft.fileName);
      setSourceBytes(bytes);
      setPages(restoredPages);
      setAnnotations(pendingDraft.annotations || []);
      setFormFields(pendingDraft.formFields || []);
      setOcrBlocksByPage(pendingDraft.ocrBlocksByPage || {});
      setActivePageIdx(Math.max(0, Math.min(restoredPages.length - 1, pendingDraft.activePageIdx || 0)));
      setHistory([{ pages: restoredPages, annotations: pendingDraft.annotations || [] }]);
      setHistIdx(0);
      setSelectedId(null);
      setInlineEditId(null);
      setActiveTool('select');
      setDraftSavedAt(pendingDraft.savedAt);
      setHasDoc(true);
      setStatusMsg(`Restored local draft "${pendingDraft.fileName}" (${pendingDraft.annotations.length} edit${pendingDraft.annotations.length === 1 ? '' : 's'})`);
    } catch (e) {
      setErrorMsg(e instanceof Error ? `Could not restore draft: ${e.message}` : 'Could not restore draft.');
    } finally {
      setResumingDraft(false);
    }
  };

  const discardPendingDraft = async () => {
    await clearPdfDraft();
    setPendingDraft(null);
  };

  useEffect(() => {
    if (!hasDoc || pages.length === 0) return;
    const timer = window.setTimeout(() => {
      void savePdfDraft({
        fileName,
        sourceBytes,
        pages,
        annotations,
        formFields,
        ocrBlocksByPage,
        activePageIdx,
      }).then((res) => {
        if (res.saved) setDraftSavedAt(Date.now());
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [hasDoc, fileName, sourceBytes, pages, annotations, formFields, ocrBlocksByPage, activePageIdx]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (fs) => void loadPdfFile(fs),
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 100 * 1024 * 1024,
  });

  /* ─── Render Active Page + Extract Editable Text Blocks ─── */
  useEffect(() => {
    if (!hasDoc || !activePage || !canvasRef.current) return;
    let cancelled = false;

    if (renderTaskRef.current) {
      try { renderTaskRef.current.cancel(); } catch { /* ignore */ }
      renderTaskRef.current = null;
    }

    (async () => {
      const canvas = canvasRef.current!;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      if (activePage.sourceIndex === null || !pdfDocRef.current) {
        // Render crisp blank paper canvas
        const cssW = Math.round(dispW * scale);
        const cssH = Math.round(dispH * scale);
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setDetectedText([]);
        return;
      }

      setRendering(true);
      try {
        const doc = pdfDocRef.current;
        const page = await doc.getPage(activePage.sourceIndex + 1);
        const totalRot = (page.rotate + activePage.extraRotation) % 360;
        const cssVp = page.getViewport({ scale, rotation: totalRot });
        const hiVp = page.getViewport({ scale: scale * dpr, rotation: totalRot });

        if (cancelled) return;
        canvas.width = Math.floor(hiVp.width);
        canvas.height = Math.floor(hiVp.height);
        canvas.style.width = `${Math.floor(cssVp.width)}px`;
        canvas.style.height = `${Math.floor(cssVp.height)}px`;

        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const task = page.render({ canvasContext: ctx, viewport: hiVp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled) return;

        // Extract text blocks in unzoomed PDF points (scale: 1) for Edit Existing Text + Search Highlighting
        const ptVp = page.getViewport({ scale: 1, rotation: totalRot });
        const tc = await page.getTextContent();
        const pdfjs = getPdfJs();
        const blocks: DetectedTextBlock[] = [];
        const styles = (tc.styles || {}) as Record<string, { fontFamily?: string }>;

        tc.items.forEach((rawItem, idx) => {
          if (!('str' in rawItem) || !rawItem.str || !rawItem.str.trim()) return;
          const tx = pdfjs.Util.transform(ptVp.transform, rawItem.transform);
          const fontH = Math.max(6, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 12);
          const x = tx[4];
          const y = tx[5] - fontH * 0.85;
          const w = Math.max(12, rawItem.width || rawItem.str.length * fontH * 0.52);
          const h = Math.max(fontH * 1.15, rawItem.height || fontH * 1.15);

          const rawFont = `${rawItem.fontName || ''} ${styles[rawItem.fontName || '']?.fontFamily || ''}`.toLowerCase();
          const fam: FontFamilyKey =
            rawFont.includes('courier') || rawFont.includes('mono')
              ? 'Courier'
              : rawFont.includes('times') || rawFont.includes('serif') || rawFont.includes('georgia')
              ? 'TimesRoman'
              : 'Helvetica';

          blocks.push({
            id: `tb-${activePage.uid}-${idx}`,
            text: rawItem.str,
            x,
            y,
            w,
            h,
            fontSize: Math.round(fontH * 10) / 10,
            fontFamily: fam,
            bold: rawFont.includes('bold') || rawFont.includes('black') || rawFont.includes('heavy'),
            italic: rawFont.includes('italic') || rawFont.includes('oblique'),
          });
        });

        if (!cancelled) setDetectedText(blocks);
      } catch (e) {
        if ((e as { name?: string })?.name !== 'RenderingCancelledException') {
          console.error(e);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => { cancelled = true; };
  }, [hasDoc, activePage, scale, dispW, dispH]);

  /* ─── Effective Text Blocks (Native PDF Text + Lazy OCR Fallback) ─── */
  const effectiveDetectedText = useMemo(() => {
    const ocrBlocks = activePage ? ocrBlocksByPage[activePage.uid] || [] : [];
    if (detectedText.length > 0) return detectedText;
    return ocrBlocks;
  }, [detectedText, ocrBlocksByPage, activePage]);

  /* ─── Lazy 1-Click OCR for Scanned PDFs (tesseract.js loaded on demand) ─── */
  const runOcrScan = async () => {
    if (!pdfDocRef.current || pages.length === 0) {
      setErrorMsg('Open a PDF file first to run OCR scanning.');
      return;
    }
    const targetPages = ocrScope === 'all' ? pages.filter((p) => p.sourceIndex !== null) : activePage && activePage.sourceIndex !== null ? [activePage] : [];
    if (targetPages.length === 0) {
      setErrorMsg('No source PDF pages available to OCR.');
      return;
    }

    setOcrRunning(true);
    setOcrProgress(0);
    setOcrStatusText('Loading OCR engine...');
    setErrorMsg('');

    let worker: Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>> | null = null;
    try {
      const Tesseract = await import('tesseract.js');
      worker = await Tesseract.createWorker(ocrLang, undefined, {
        logger: (m) => {
          if (m.status) {
            setOcrStatusText(m.status);
          }
        },
      });

      const doc = pdfDocRef.current;
      const ocrScale = 2;
      const newMap: Record<string, DetectedTextBlock[]> = {};
      let totalLines = 0;

      for (let i = 0; i < targetPages.length; i++) {
        const ep = targetPages[i];
        if (ep.sourceIndex === null) continue;
        setOcrStatusText(`Scanning page ${i + 1} of ${targetPages.length}...`);
        setOcrProgress(Math.round((i / targetPages.length) * 100));

        const pdfPage = await doc.getPage(ep.sourceIndex + 1);
        const totalRot = (pdfPage.rotate + ep.extraRotation) % 360;
        const vp = pdfPage.getViewport({ scale: ocrScale, rotation: totalRot });
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.floor(vp.width));
        cv.height = Math.max(1, Math.floor(vp.height));
        const ctx = cv.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        await pdfPage.render({ canvasContext: ctx, viewport: vp, canvas: cv }).promise;

        const result = await worker.recognize(cv, undefined, { text: true, blocks: true });
        const extracted: DetectedTextBlock[] = [];
        let lineIdx = 0;

        for (const blk of result.data.blocks || []) {
          for (const para of blk.paragraphs || []) {
            for (const line of para.lines || []) {
              const txt = (line.text || '').replace(/\s+/g, ' ').trim();
              if (!txt) continue;
              const x = line.bbox.x0 / ocrScale;
              const y = line.bbox.y0 / ocrScale;
              const w = Math.max(16, (line.bbox.x1 - line.bbox.x0) / ocrScale);
              const h = Math.max(8, (line.bbox.y1 - line.bbox.y0) / ocrScale);
              const estFs = Math.max(7, Math.min(48, Math.round(h * 0.78 * 10) / 10));
              extracted.push({
                id: `ocr-${ep.uid}-${lineIdx++}`,
                text: txt,
                x,
                y,
                w,
                h,
                fontSize: estFs,
                fontFamily: 'Helvetica',
                bold: false,
                italic: false,
              });
            }
          }
        }

        newMap[ep.uid] = extracted;
        totalLines += extracted.length;
        const plainJoined = extracted.map((b) => b.text).join(' ') || (result.data.text || '').trim();
        if (plainJoined) {
          const prevTxt = pageTextIndexRef.current.get(ep.sourceIndex) || '';
          pageTextIndexRef.current.set(ep.sourceIndex, `${prevTxt} ${plainJoined}`.trim());
        }
        setOcrProgress(Math.round(((i + 1) / targetPages.length) * 100));
      }

      setOcrBlocksByPage((prev) => ({ ...prev, ...newMap }));
      setShowOcrModal(false);
      setStatusMsg(
        `OCR complete: recognized ${totalLines} text line${totalLines === 1 ? '' : 's'} across ${targetPages.length} page${targetPages.length === 1 ? '' : 's'} — searchable with Ctrl+F, editable in Edit PDF Text, and embedded invisibly on Save PDF!`
      );
    } catch (e) {
      setErrorMsg(e instanceof Error ? `OCR failed: ${e.message}` : 'OCR scan failed.');
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // ignore worker cleanup error
        }
      }
      setOcrRunning(false);
      setOcrStatusText('');
    }
  };

  /* ─── In-Document Text Search ─── */
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      setSearchHits([]);
      setSearchCursor(0);
      return;
    }
    const hits: SearchHit[] = [];
    pages.forEach((ep, idx) => {
      const pageTxt = ep.sourceIndex !== null ? pageTextIndexRef.current.get(ep.sourceIndex) || '' : '';
      const ocrTxt = (ocrBlocksByPage[ep.uid] || []).map((b) => b.text).join(' ');
      const annTxt = annotations
        .filter((a) => a.pageUid === ep.uid && a.text)
        .map((a) => a.text)
        .join(' ');
      const full = `${pageTxt} ${ocrTxt} ${annTxt}`;
      const lower = full.toLowerCase();
      let count = 0;
      let pos = lower.indexOf(q);
      const firstPos = pos;
      while (pos !== -1) {
        count++;
        pos = lower.indexOf(q, pos + q.length);
      }
      if (count > 0) {
        const start = Math.max(0, firstPos - 24);
        const snippet = full.slice(start, Math.min(full.length, firstPos + q.length + 36)).trim();
        hits.push({ pageIndex: idx, pageUid: ep.uid, snippet, count });
      }
    });
    setSearchHits(hits);
    setSearchCursor(0);
  }, [searchQuery, pages, annotations, ocrBlocksByPage]);

  const jumpSearch = (dir: 1 | -1) => {
    if (searchHits.length === 0) return;
    const next = (searchCursor + dir + searchHits.length) % searchHits.length;
    setSearchCursor(next);
    setActivePageIdx(searchHits[next].pageIndex);
  };

  /* ─── Zoom Helpers ─── */
  const fitWidth = () => {
    const box = stageScrollRef.current;
    if (!box || !dispW) return;
    const avail = Math.max(320, box.clientWidth - 48);
    setScale(Math.max(0.4, Math.min(2.8, Math.round((avail / dispW) * 100) / 100)));
  };

  const fitPage = () => {
    const box = stageScrollRef.current;
    if (!box || !dispW || !dispH) return;
    const sw = (box.clientWidth - 48) / dispW;
    const sh = (box.clientHeight - 48) / dispH;
    setScale(Math.max(0.4, Math.min(2.8, Math.round(Math.min(sw, sh) * 100) / 100)));
  };

  /* ─── Coordinate Conversion (Screen -> PDF Points) ─── */
  const clientToPdfPt = (clientX: number, clientY: number): PointPt => {
    const el = overlayRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(dispW, (clientX - r.left) / scale)),
      y: Math.max(0, Math.min(dispH, (clientY - r.top) / scale)),
    };
  };

  /* ─── Direct Click to Edit Existing PDF Text ─── */
  const startEditExistingBlock = (block: DetectedTextBlock, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activePage) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const sampledBg = sampleCanvasBgHex(
      canvasRef.current,
      block.x * scale,
      block.y * scale,
      block.w * scale,
      block.h * scale,
      dpr
    );
    const newItem: EditAnnotation = {
      id: makeUid('txr'),
      type: 'text-replace',
      pageUid: activePage.uid,
      x: block.x,
      y: block.y,
      w: Math.max(block.w + 18, 80),
      h: Math.max(block.h + 4, block.fontSize * 1.45),
      text: block.text,
      originalText: block.text,
      coverColor: sampledBg,
      fontSize: block.fontSize,
      fontFamily: block.fontFamily,
      bold: block.bold,
      italic: block.italic,
      align: 'left',
      color: '#0f172a',
      opacity: 1,
    };
    commitAnnotations((prev) => [...prev, newItem]);
    setSelectedId(newItem.id);
    setInlineEditId(newItem.id);
    setActiveTool('select');
  };

  /* ─── Stage Pointer Interactions (Create Annotations) ─── */
  const isDragCreateTool = (t: EditorTool) =>
    ['whiteout', 'highlight', 'underline', 'strikeout', 'redact', 'shape', 'draw', 'form-field'].includes(t);

  const onOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePage) return;
    // Clicking blank canvas clears inline edit & selection
    setInlineEditId(null);

    if (activeTool === 'select' || activeTool === 'edit-text') {
      setSelectedId(null);
      return;
    }
    if (activeTool === 'signature') {
      setShowSigModal(true);
      return;
    }
    if (activeTool === 'image') {
      imgInputRef.current?.click();
      return;
    }

    const pt = clientToPdfPt(e.clientX, e.clientY);

    if (activeTool === 'text') {
      const item: EditAnnotation = {
        id: makeUid('txt'),
        type: 'text',
        pageUid: activePage.uid,
        x: pt.x,
        y: pt.y,
        w: 190,
        h: Math.max(28, fontSize * 1.9),
        text: 'Double-click or type text',
        fontSize,
        fontFamily,
        bold,
        italic,
        align,
        color: inkColor,
        fillColor,
        opacity,
      };
      commitAnnotations((prev) => [...prev, item]);
      setSelectedId(item.id);
      setInlineEditId(item.id);
      setActiveTool('select');
      return;
    }

    if (activeTool === 'stamp') {
      const presetObj = STAMP_PRESETS.find((s) => s.id === stampPresetId);
      const label = customStampText.trim() || presetObj?.label || 'APPROVED';
      const col = presetObj?.color || '#dc2626';
      const bg = presetObj?.bg || '#fef2f2';
      const item: EditAnnotation = {
        id: makeUid('stm'),
        type: 'stamp',
        pageUid: activePage.uid,
        x: Math.max(8, pt.x - 75),
        y: Math.max(8, pt.y - 24),
        w: 155,
        h: stampIncludeDate ? 52 : 40,
        text: label,
        stampSubtext: stampIncludeDate ? new Date().toLocaleDateString() : undefined,
        color: col,
        fillColor: bg,
        fontSize: 16,
        opacity: 0.92,
      };
      commitAnnotations((prev) => [...prev, item]);
      setSelectedId(item.id);
      setActiveTool('select');
      return;
    }

    if (activeTool === 'form-mark') {
      const isDate = formMarkKind === 'date';
      const item: EditAnnotation = {
        id: makeUid('mrk'),
        type: 'form-mark',
        pageUid: activePage.uid,
        x: pt.x - (isDate ? 35 : 9),
        y: pt.y - 9,
        w: isDate ? 78 : 18,
        h: 18,
        formMarkKind,
        text: isDate ? new Date().toISOString().slice(0, 10) : undefined,
        fontSize: 11,
        color: inkColor,
        strokeWidth: 2.2,
      };
      commitAnnotations((prev) => [...prev, item]);
      setSelectedId(item.id);
      return;
    }

    if (activeTool === 'note') {
      const item: EditAnnotation = {
        id: makeUid('not'),
        type: 'note',
        pageUid: activePage.uid,
        x: pt.x,
        y: pt.y,
        w: 170,
        h: 72,
        text: 'Add your review comment here...',
        color: '#a16207',
        fillColor: '#fef9c3',
      };
      commitAnnotations((prev) => [...prev, item]);
      setSelectedId(item.id);
      setInlineEditId(item.id);
      setActiveTool('select');
      return;
    }

    if (isDragCreateTool(activeTool)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      drawStartPtRef.current = pt;
      if (activeTool === 'draw') {
        setDraftPen([pt]);
      } else {
        setDraftRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
      }
    }
  };

  const onOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // 1) Active move/resize on existing annotation
    const op = dragOpRef.current;
    if (op) {
      const dx = (e.clientX - op.startClientX) / scale;
      const dy = (e.clientY - op.startClientY) / scale;
      const { x, y, w, h, points } = op.init;

      setAnnotations((prev) =>
        prev.map((item) => {
          if (item.id !== op.id) return item;
          if (op.dir === 'move') {
            const nx = Math.max(0, Math.min(dispW - w, x + dx));
            const ny = Math.max(0, Math.min(dispH - h, y + dy));
            const actualDx = nx - x;
            const actualDy = ny - y;
            return {
              ...item,
              x: nx,
              y: ny,
              points: points ? points.map((p) => ({ x: p.x + actualDx, y: p.y + actualDy })) : item.points,
            };
          }
          let nx = x, ny = y, nw = w, nh = h;
          const minS = 10;
          if (op.dir.includes('e')) nw = Math.max(minS, Math.min(dispW - x, w + dx));
          if (op.dir.includes('s')) nh = Math.max(minS, Math.min(dispH - y, h + dy));
          if (op.dir.includes('w')) {
            const right = x + w;
            nx = Math.max(0, Math.min(right - minS, x + dx));
            nw = right - nx;
          }
          if (op.dir.includes('n')) {
            const bot = y + h;
            ny = Math.max(0, Math.min(bot - minS, y + dy));
            nh = bot - ny;
          }
          return { ...item, x: nx, y: ny, w: nw, h: nh };
        })
      );
      return;
    }

    // 2) Active drag-to-create
    if (!drawStartPtRef.current) return;
    const pt = clientToPdfPt(e.clientX, e.clientY);
    if (activeTool === 'draw') {
      setDraftPen((prev) => {
        if (!prev) return [pt];
        const last = prev[prev.length - 1];
        if (Math.hypot(pt.x - last.x, pt.y - last.y) < 1.5) return prev;
        return [...prev, pt];
      });
    } else {
      const s = drawStartPtRef.current;
      setDraftRect({
        x: Math.min(s.x, pt.x),
        y: Math.min(s.y, pt.y),
        w: Math.abs(pt.x - s.x),
        h: Math.abs(pt.y - s.y),
      });
    }
  };

  const onOverlayPointerUp = () => {
    if (dragOpRef.current) {
      dragOpRef.current = null;
      pushHistory(pages, annotations);
      return;
    }

    if (!drawStartPtRef.current || !activePage) return;
    drawStartPtRef.current = null;

    if (activeTool === 'draw' && draftPen && draftPen.length >= 2) {
      const xs = draftPen.map((p) => p.x);
      const ys = draftPen.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);
      const item: EditAnnotation = {
        id: makeUid('pen'),
        type: 'draw',
        pageUid: activePage.uid,
        x: minX,
        y: minY,
        w: Math.max(6, maxX - minX),
        h: Math.max(6, maxY - minY),
        points: draftPen,
        color: inkColor,
        strokeWidth,
        opacity,
      };
      commitAnnotations((prev) => [...prev, item]);
      setSelectedId(item.id);
      setDraftPen(null);
      return;
    }
    setDraftPen(null);

    if (draftRect) {
      const w =
        draftRect.w < 6
          ? activeTool === 'form-field'
            ? formFieldKind === 'checkbox'
              ? 18
              : 170
            : activeTool === 'highlight' || activeTool === 'redact' || activeTool === 'whiteout'
            ? 120
            : 90
          : draftRect.w;
      const h =
        draftRect.h < 6
          ? activeTool === 'form-field'
            ? formFieldKind === 'checkbox'
              ? 18
              : 24
            : activeTool === 'underline' || activeTool === 'strikeout'
            ? 14
            : activeTool === 'highlight' || activeTool === 'redact'
            ? 20
            : 56
          : draftRect.h;

      let item: EditAnnotation | null = null;
      if (activeTool === 'whiteout') {
        item = { id: makeUid('wht'), type: 'whiteout', pageUid: activePage.uid, x: draftRect.x, y: draftRect.y, w, h, fillColor: whiteoutColor, opacity: 1 };
      } else if (activeTool === 'highlight') {
        item = { id: makeUid('hlt'), type: 'highlight', pageUid: activePage.uid, x: draftRect.x, y: draftRect.y, w, h, color: highlightColor, opacity: 0.42 };
      } else if (activeTool === 'underline' || activeTool === 'strikeout') {
        item = { id: makeUid('mkp'), type: activeTool, pageUid: activePage.uid, x: draftRect.x, y: draftRect.y, w, h, color: activeTool === 'strikeout' ? '#dc2626' : '#2563eb', strokeWidth: 2, opacity: 1 };
      } else if (activeTool === 'redact') {
        item = { id: makeUid('red'), type: 'redact', pageUid: activePage.uid, x: draftRect.x, y: draftRect.y, w, h, fillColor: '#000000', text: redactLabel || undefined, opacity: 1 };
      } else if (activeTool === 'shape') {
        item = { id: makeUid('shp'), type: 'shape', pageUid: activePage.uid, x: draftRect.x, y: draftRect.y, w, h, shapeKind, color: inkColor, fillColor, strokeWidth, opacity };
      } else if (activeTool === 'form-field') {
        const count = annotations.filter((a) => a.type === 'form-field').length + 1;
        item = {
          id: makeUid('fld'),
          type: 'form-field',
          pageUid: activePage.uid,
          x: draftRect.x,
          y: draftRect.y,
          w,
          h,
          fieldKind: formFieldKind,
          fieldName: `${formFieldKind}_${count}`,
          fieldDefault: '',
          fieldOptions: formFieldKind === 'dropdown' ? ['Option 1', 'Option 2', 'Option 3'] : undefined,
          fieldChecked: false,
          fieldMultiline: false,
          borderColor: '#475569',
          fillColor: '#f8fafc',
          color: '#0f172a',
          opacity: 1,
        };
      }
      if (item) {
        commitAnnotations((prev) => [...prev, item!]);
        setSelectedId(item.id);
      }
      setDraftRect(null);
    }
  };

  /* ─── Start Drag / Resize on Existing Item ─── */
  const startItemDrag = (e: React.PointerEvent, item: EditAnnotation, dir: ResizeDir) => {
    e.stopPropagation();
    setSelectedId(item.id);
    if (inlineEditId && inlineEditId !== item.id) setInlineEditId(null);
    overlayRef.current?.setPointerCapture(e.pointerId);
    dragOpRef.current = {
      id: item.id,
      dir,
      startClientX: e.clientX,
      startClientY: e.clientY,
      init: {
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
        points: item.points ? item.points.map((p) => ({ ...p })) : undefined,
      },
    };
  };

  /* ─── Selected Item Updates ─── */
  const selectedItem = useMemo(() => annotations.find((a) => a.id === selectedId) || null, [annotations, selectedId]);

  const updateSelected = useCallback(
    (patch: Partial<EditAnnotation>, recordHistory = true) => {
      if (!selectedId) return;
      if (recordHistory) {
        commitAnnotations((prev) => prev.map((a) => (a.id === selectedId ? { ...a, ...patch } : a)));
      } else {
        setAnnotations((prev) => prev.map((a) => (a.id === selectedId ? { ...a, ...patch } : a)));
      }
    },
    [selectedId, commitAnnotations]
  );

  const duplicateSelected = useCallback(() => {
    if (!selectedItem) return;
    const copy: EditAnnotation = {
      ...selectedItem,
      id: makeUid('dup'),
      x: Math.min(dispW - selectedItem.w, selectedItem.x + 14),
      y: Math.min(dispH - selectedItem.h, selectedItem.y + 14),
      points: selectedItem.points?.map((p) => ({ x: p.x + 14, y: p.y + 14 })),
    };
    commitAnnotations((prev) => [...prev, copy]);
    setSelectedId(copy.id);
  }, [selectedItem, dispW, dispH, commitAnnotations]);

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    commitAnnotations((prev) => prev.filter((a) => a.id !== selectedId));
    setSelectedId(null);
    setInlineEditId(null);
  }, [selectedId, commitAnnotations]);

  const reorderLayer = (id: string, dir: 'front' | 'back') => {
    commitAnnotations((prev) => {
      const idx = prev.findIndex((a) => a.id === id);
      if (idx === -1) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      if (dir === 'front') copy.push(item);
      else copy.unshift(item);
      return copy;
    });
  };

  /* ─── Image & Signature Insertion ─── */
  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !activePage) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const w = Math.min(240, Math.max(80, img.naturalWidth * 0.5));
        const h = Math.max(40, (img.naturalHeight / Math.max(1, img.naturalWidth)) * w);
        const item: EditAnnotation = {
          id: makeUid('img'),
          type: 'image',
          pageUid: activePage.uid,
          x: Math.max(20, (dispW - w) / 2),
          y: Math.max(20, (dispH - h) / 2),
          w,
          h,
          imgData: dataUrl,
          opacity: 1,
        };
        commitAnnotations((prev) => [...prev, item]);
        setSelectedId(item.id);
        setActiveTool('select');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handleApplySignature = (pngDataUrl: string) => {
    if (!activePage) return;
    const img = new Image();
    img.onload = () => {
      const w = 165;
      const h = Math.max(36, Math.min(110, (img.naturalHeight / Math.max(1, img.naturalWidth)) * w));
      const item: EditAnnotation = {
        id: makeUid('sig'),
        type: 'signature',
        pageUid: activePage.uid,
        x: Math.max(24, (dispW - w) / 2),
        y: Math.max(24, dispH - h - 90),
        w,
        h,
        imgData: pngDataUrl,
        opacity: 1,
      };
      commitAnnotations((prev) => [...prev, item]);
      setSelectedId(item.id);
      setActiveTool('select');
    };
    img.src = pngDataUrl;
    setShowSigModal(false);
  };

  const applyWatermark = () => {
    if (!wmText.trim() || pages.length === 0) return;
    const targets = wmAllPages ? pages : activePage ? [activePage] : [];
    const created: EditAnnotation[] = targets.map((pg) => ({
      id: makeUid('wm'),
      type: 'watermark',
      pageUid: pg.uid,
      x: 0,
      y: 0,
      w: pg.widthPt,
      h: pg.heightPt,
      text: wmText.trim(),
      fontSize: wmSize,
      color: wmColor,
      opacity: wmOpacity,
      rotation: wmAngle,
      tiled: wmTiled,
    }));
    commitAnnotations((prev) => [...prev.filter((a) => !(a.type === 'watermark' && targets.some((t) => t.uid === a.pageUid))), ...created]);
    setShowWatermarkModal(false);
    setStatusMsg(`Applied watermark to ${targets.length} page${targets.length === 1 ? '' : 's'}`);
  };

  /* ─── Page Management (Add Blank, Rotate, Duplicate, Reorder, Delete) ─── */
  const addBlankPage = () => {
    const refPg = activePage || { widthPt: 595.28, heightPt: 841.89 };
    const newPg: EditorPage = {
      uid: makeUid('pg'),
      sourceIndex: null,
      widthPt: refPg.widthPt,
      heightPt: refPg.heightPt,
      extraRotation: 0,
    };
    const insertAt = activePageIdx + 1;
    commitPages((prev) => {
      const next = [...prev];
      next.splice(insertAt, 0, newPg);
      return next;
    });
    setActivePageIdx(insertAt);
  };

  const rotatePage = (idx: number) => {
    commitPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, extraRotation: ((p.extraRotation + 90) % 360) as 0 | 90 | 180 | 270 } : p))
    );
  };

  const duplicatePage = (idx: number) => {
    const src = pages[idx];
    if (!src) return;
    const clone: EditorPage = { ...src, uid: makeUid('pg') };
    commitPages((prev) => {
      const next = [...prev];
      next.splice(idx + 1, 0, clone);
      return next;
    });
    setActivePageIdx(idx + 1);
  };

  const movePage = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= pages.length) return;
    commitPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setActivePageIdx(target);
  };

  const deletePage = (idx: number) => {
    if (pages.length <= 1) return;
    const uidToRemove = pages[idx].uid;
    const nextPages = pages.filter((_, i) => i !== idx);
    const nextAnns = annotations.filter((a) => a.pageUid !== uidToRemove);
    setPages(nextPages);
    setAnnotations(nextAnns);
    pushHistory(nextPages, nextAnns);
    setActivePageIdx(Math.max(0, Math.min(idx, nextPages.length - 1)));
  };

  /* ─── Keyboard Shortcuts ─── */
  useEffect(() => {
    if (!hasDoc) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowSearch((v) => !v);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (!typing) {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (!typing) { e.preventDefault(); redo(); }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedId && !typing) {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (e.key === 'Escape') {
        setInlineEditId(null);
        setSelectedId(null);
        setActiveTool('select');
        return;
      }
      if (typing) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteSelected();
        return;
      }
      if (selectedItem && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateSelected({
          x: Math.max(0, Math.min(dispW - selectedItem.w, selectedItem.x + dx)),
          y: Math.max(0, Math.min(dispH - selectedItem.h, selectedItem.y + dy)),
          points: selectedItem.points?.map((p) => ({ x: p.x + dx, y: p.y + dy })),
        });
        return;
      }

      const keyMap: Record<string, EditorTool> = {
        v: 'select', e: 'edit-text', t: 'text', w: 'whiteout', p: 'draw',
        h: 'highlight', u: 'underline', s: 'strikeout', r: 'redact', o: 'shape',
        m: 'stamp', k: 'form-mark', f: 'form-field', g: 'signature', i: 'image', n: 'note',
      };
      const mapped = keyMap[e.key.toLowerCase()];
      if (mapped) {
        setActiveTool(mapped);
        if (mapped === 'signature') setShowSigModal(true);
        if (mapped === 'image') imgInputRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasDoc, undo, redo, selectedId, selectedItem, duplicateSelected, deleteSelected, updateSelected, dispW, dispH]);

  /* ─── Export & Print PDF ─── */
  const handleExport = async (mode: 'download' | 'print') => {
    setExporting(true);
    setErrorMsg('');
    try {
      const bytes = await exportEditedPdf({
        sourceBytes,
        pages,
        annotations,
        formFields,
        ocrBlocksByPage,
        flattenForms,
        includeNotes,
        stripMetadata,
      });
      const blob = new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' });
      if (mode === 'print') {
        const url = URL.createObjectURL(blob);
        const w = window.open(url, '_blank', 'noopener,noreferrer');
        if (!w) downloadBlob(blob, `edited-${fileName || 'document.pdf'}`);
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        const base = (fileName || 'document.pdf').replace(/\.pdf$/i, '');
        downloadBlob(blob, `${base}-edited.pdf`);
        setStatusMsg(`Exported ${formatBytes(blob.size)} (${pages.length} page${pages.length === 1 ? '' : 's'})`);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? `Export failed: ${e.message}` : 'Failed to export PDF.');
    } finally {
      setExporting(false);
    }
  };

  const pageAnnotations = useMemo(
    () => (activePage ? annotations.filter((a) => a.pageUid === activePage.uid) : []),
    [annotations, activePage]
  );

  /* ─── Welcome / Drop Screen ─── */
  if (!hasDoc) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 pb-14 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-violet-200 dark:shadow-none">
              <FileEdit size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Pro PDF Editor</h1>
                <span className="px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-[10px] font-extrabold uppercase">Studio</span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Edit existing PDF text, sign with transparent ink, annotate, redact, fill forms &amp; organize pages — 100% locally
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => createBlankPdf('a4')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-violet-50 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs"
            >
              <FilePlus2 size={14} className="text-violet-600" /> Blank A4 PDF
            </button>
            <button
              onClick={() => createBlankPdf('letter')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-violet-50 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs"
            >
              <FilePlus2 size={14} className="text-indigo-600" /> Blank Letter
            </button>
          </div>
        </div>

        {errorMsg && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">{errorMsg}</div>}

        {pendingDraft && (
          <div className="rounded-2xl border border-violet-200 dark:border-violet-800 bg-gradient-to-r from-violet-50 via-white to-indigo-50 dark:from-violet-950/50 dark:via-slate-900 dark:to-indigo-950/40 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
                <RotateCcw size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-violet-800 dark:text-violet-200 uppercase tracking-wide">Resume Unsaved Session</span>
                  <span className="text-[11px] font-semibold text-slate-400">Saved {formatRelativeDraftTime(pendingDraft.savedAt)}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {pendingDraft.fileName} · {pendingDraft.pages.length} page{pendingDraft.pages.length === 1 ? '' : 's'} · {pendingDraft.annotations.length} edit{pendingDraft.annotations.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => void resumePendingDraft()}
                disabled={resumingDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold shadow-sm disabled:opacity-50"
              >
                {resumingDraft ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                Resume Editing
              </button>
              <button
                onClick={() => void discardPendingDraft()}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-600 text-xs font-bold text-slate-600 dark:text-slate-300"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        <div
          {...getRootProps()}
          className={`relative group border-2 border-dashed rounded-3xl p-12 sm:p-16 text-center cursor-pointer transition-all duration-200 ${
            isDragActive
              ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/30 scale-[1.01]'
              : 'border-slate-300 dark:border-slate-700 hover:border-violet-400 bg-white dark:bg-slate-900 shadow-sm'
          }`}
        >
          <input {...getInputProps()} />
          <div className="mx-auto w-16 h-16 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
            <Upload size={30} />
          </div>
          <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 mb-1">Drop any PDF file here to open in Pro Editor</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">or click to browse · Supports up to 100 MB · Encrypted/form PDFs supported</p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {['Edit Existing Text', 'OCR Scanned PDF', 'Form Field Builder', 'Transparent Signatures', 'Vector Pen & Arrows', 'Whiteout & Redact', 'Fill AcroForms', 'Page Organizer'].map((tag) => (
              <span key={tag} className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <Shield size={13} className="text-emerald-500" />
          <span>100% Client-Side Processing · Your PDFs never leave your device</span>
        </div>
      </div>
    );
  }

  /* ─── Full 3-Pane Adobe-Style Studio Workspace ─── */
  return (
    <div className="flex flex-col h-[calc(100vh-56px)] md:h-[calc(100vh-104px)] bg-slate-100 dark:bg-slate-950 overflow-hidden select-none">
      {/* Top Command Ribbon */}
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 z-20">
        <button
          onClick={() => { setHasDoc(false); setSourceBytes(null); setPages([]); setAnnotations([]); pdfDocRef.current = null; }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold text-slate-600 dark:text-slate-300"
          title="Close PDF"
        >
          <X size={14} /> Close
        </button>

        <button
          onClick={() => {
            if (window.innerWidth < 768) {
              setMobileDrawer((d) => (d === 'left' ? 'none' : 'left'));
            } else {
              setShowLeftPanel((v) => !v);
            }
          }}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Toggle Pages / Forms / Layers sidebar"
        >
          {showLeftPanel ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>

        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate max-w-[140px] hidden sm:inline">
          {fileName}
        </span>

        {draftSavedAt && (
          <span
            className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"
            title="Auto-saved locally in browser IndexedDB for crash recovery"
          >
            <HardDrive size={10} /> Saved locally
          </span>
        )}

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* Undo / Redo */}
        <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-30">
          <Undo2 size={15} />
        </button>
        <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-30">
          <Redo2 size={15} />
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* Search & Watermark */}
        <button
          onClick={() => setShowSearch((v) => !v)}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
            showSearch ? 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
          title="Search text in PDF (Ctrl+F)"
        >
          <Search size={14} /> <span className="hidden md:inline">Find</span>
        </button>

        <button
          onClick={() => setShowWatermarkModal(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300"
          title="Add Document Watermark"
        >
          <Sparkles size={14} className="text-amber-500" /> <span className="hidden md:inline">Watermark</span>
        </button>

        <button
          onClick={() => setShowOcrModal(true)}
          disabled={ocrRunning || !pdfDocRef.current}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-40 ${
            ocrRunning
              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
          title="OCR Scanned PDF — recognize text & embed invisible searchable layer"
        >
          {ocrRunning ? <Loader2 size={14} className="animate-spin text-emerald-600" /> : <ScanText size={14} className="text-emerald-600" />}
          <span className="hidden md:inline">{ocrRunning ? `OCR ${ocrProgress}%` : 'OCR Scan'}</span>
        </button>

        <div className="flex-1" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg px-1.5 py-0.5">
          <button onClick={() => setScale((s) => Math.max(0.4, Math.round((s - 0.15) * 100) / 100))} className="p-1 text-slate-600 dark:text-slate-300 hover:text-violet-600" title="Zoom Out"><ZoomOut size={14} /></button>
          <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 min-w-[40px] text-center">{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale((s) => Math.min(3, Math.round((s + 0.15) * 100) / 100))} className="p-1 text-slate-600 dark:text-slate-300 hover:text-violet-600" title="Zoom In"><ZoomIn size={14} /></button>
          <button onClick={fitWidth} className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700" title="Fit Width">Fit W</button>
          <button onClick={fitPage} className="p-1 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 rounded" title="Fit Full Page"><Maximize size={12} /></button>
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block" />

        {/* Print & Export */}
        <button
          onClick={() => void handleExport('print')}
          disabled={exporting}
          className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
          title="Print / Open PDF in new tab"
        >
          <Printer size={14} />
        </button>

        <button
          onClick={() => void handleExport('download')}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 text-white text-xs font-extrabold shadow-md disabled:opacity-50"
        >
          {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          {exporting ? 'Exporting...' : 'Save PDF'}
        </button>
      </div>

      {/* Horizontal Tool Ribbon */}
      <div className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 overflow-x-auto custom-scrollbar">
        {TOOL_BUTTONS.map((t, i) => {
          const Icon = t.icon;
          const prevGroup = i > 0 ? TOOL_BUTTONS[i - 1].group : t.group;
          const active = activeTool === t.id;
          return (
            <React.Fragment key={t.id}>
              {i > 0 && prevGroup !== t.group && <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />}
              <button
                onClick={() => {
                  setActiveTool(t.id);
                  if (t.id === 'signature') setShowSigModal(true);
                  if (t.id === 'image') imgInputRef.current?.click();
                }}
                title={`${t.label} (${t.keyHint})`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all shrink-0 ${
                  active
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            </React.Fragment>
          );
        })}
      </div>

      {/* Search Bar & Status Banners */}
      {showSearch && (
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 text-xs">
          <Search size={14} className="text-amber-600" />
          <input
            autoFocus
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') jumpSearch(e.shiftKey ? -1 : 1); }}
            placeholder="Find text across all pages..."
            className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs w-64"
          />
          {searchQuery && (
            <span className="font-bold text-amber-800 dark:text-amber-200">
              {searchHits.length > 0
                ? `Page ${searchHits[searchCursor]?.pageIndex + 1} (${searchCursor + 1}/${searchHits.length} pages matched)`
                : 'No matches found'}
            </span>
          )}
          <button onClick={() => jumpSearch(-1)} disabled={searchHits.length === 0} className="px-2 py-1 rounded-md bg-white dark:bg-slate-800 border border-amber-200 font-bold disabled:opacity-40">Prev</button>
          <button onClick={() => jumpSearch(1)} disabled={searchHits.length === 0} className="px-2 py-1 rounded-md bg-white dark:bg-slate-800 border border-amber-200 font-bold disabled:opacity-40">Next</button>
          <button onClick={() => { setShowSearch(false); setSearchQuery(''); }} className="ml-auto text-slate-500 hover:text-slate-800"><X size={14} /></button>
        </div>
      )}

      {(errorMsg || statusMsg) && (
        <div className={`flex items-center justify-between px-4 py-1.5 text-xs font-semibold border-b ${errorMsg ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
          <span>{errorMsg || statusMsg}</span>
          <button onClick={() => { setErrorMsg(''); setStatusMsg(''); }}><X size={13} /></button>
        </div>
      )}

      {/* Main 3-Pane Body */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Mobile/Tablet Bottom-Sheet Backdrop */}
        {mobileDrawer !== 'none' && (
          <div
            onClick={() => setMobileDrawer('none')}
            className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
          />
        )}

        {/* LEFT SIDEBAR: Pages / Forms / Layers (Desktop sidebar + Mobile slide-up drawer) */}
        {(showLeftPanel || mobileDrawer === 'left') && (
          <div
            className={
              mobileDrawer === 'left'
                ? 'fixed inset-x-0 bottom-0 z-50 h-[74vh] rounded-t-3xl shadow-2xl border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col overflow-hidden md:static md:z-auto md:h-auto md:w-56 md:shrink-0 md:rounded-none md:shadow-none md:border-t-0 md:border-r'
                : 'w-56 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col overflow-hidden hidden md:flex'
            }
          >
            <div className="md:hidden flex items-center justify-between px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-200">Pages · Forms · Edits</span>
              </div>
              <button onClick={() => setMobileDrawer('none')} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
                <X size={15} />
              </button>
            </div>
            <div className="grid grid-cols-3 p-1.5 gap-1 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold">
              <button onClick={() => setLeftTab('pages')} className={`py-1.5 rounded-lg flex items-center justify-center gap-1 ${leftTab === 'pages' ? 'bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300' : 'text-slate-500'}`}>
                <FileText size={12} /> Pages
              </button>
              <button onClick={() => setLeftTab('forms')} className={`py-1.5 rounded-lg flex items-center justify-center gap-1 ${leftTab === 'forms' ? 'bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300' : 'text-slate-500'}`}>
                <FormInput size={12} /> Forms{formFields.length > 0 ? ` (${formFields.length})` : ''}
              </button>
              <button onClick={() => setLeftTab('layers')} className={`py-1.5 rounded-lg flex items-center justify-center gap-1 ${leftTab === 'layers' ? 'bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300' : 'text-slate-500'}`}>
                <Layers size={12} /> Edits{annotations.length > 0 ? ` (${annotations.length})` : ''}
              </button>
            </div>

            {leftTab === 'pages' && (
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 custom-scrollbar">
                <button
                  onClick={addBlankPage}
                  className="w-full py-1.5 px-2.5 rounded-xl border border-dashed border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Plus size={13} /> Insert Blank Page
                </button>
                {pages.map((pg, idx) => {
                  const isAct = idx === activePageIdx;
                  const pgEditsCount = annotations.filter((a) => a.pageUid === pg.uid).length;
                  return (
                    <div
                      key={pg.uid}
                      className={`rounded-xl border-2 p-2 transition-all ${
                        isAct
                          ? 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <button
                        onClick={() => setActivePageIdx(idx)}
                        className="relative w-full aspect-[3/4] rounded-lg bg-white border border-slate-200 overflow-hidden flex items-center justify-center mb-1.5"
                      >
                        {pg.thumbUrl ? (
                          <img
                            src={pg.thumbUrl}
                            alt={`Page ${idx + 1}`}
                            style={{ transform: `rotate(${pg.extraRotation}deg)` }}
                            className="max-w-full max-h-full object-contain transition-transform"
                          />
                        ) : (
                          <span className="text-[11px] font-bold text-slate-400">{pg.sourceIndex === null ? 'Blank Page' : `Page ${idx + 1}`}</span>
                        )}
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-mono font-bold">
                          {idx + 1}
                        </span>
                        {pgEditsCount > 0 && (
                          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-violet-600 text-white text-[9px] font-bold">
                            {pgEditsCount}
                          </span>
                        )}
                      </button>
                      <div className="flex items-center justify-between text-slate-500">
                        <button onClick={() => movePage(idx, -1)} disabled={idx === 0} title="Move Up" className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"><ArrowUp size={11} /></button>
                        <button onClick={() => rotatePage(idx)} title="Rotate +90°" className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"><RotateCw size={11} /></button>
                        <button onClick={() => duplicatePage(idx)} title="Duplicate Page" className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"><Copy size={11} /></button>
                        <button onClick={() => deletePage(idx)} disabled={pages.length <= 1} title="Delete Page" className="p-1 rounded hover:bg-rose-100 hover:text-rose-600 disabled:opacity-30"><Trash2 size={11} /></button>
                        <button onClick={() => movePage(idx, 1)} disabled={idx === pages.length - 1} title="Move Down" className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"><ArrowDown size={11} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {leftTab === 'forms' && (
              <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
                {formFields.length === 0 ? (
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    No interactive AcroForm fields detected in this PDF. Use the <strong>Add Text</strong> and <strong>Check / Date</strong> tools to fill flat/scanned forms directly on the page!
                  </p>
                ) : (
                  <>
                    <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer pb-2 border-b border-slate-100 dark:border-slate-800">
                      <input type="checkbox" checked={flattenForms} onChange={(e) => setFlattenForms(e.target.checked)} className="accent-violet-600" />
                      Flatten form fields on export
                    </label>
                    {formFields.map((ff, i) => (
                      <div key={ff.name} className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block truncate" title={ff.name}>
                          {ff.name}
                        </span>
                        {ff.kind === 'checkbox' ? (
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(ff.value)}
                              onChange={(e) => setFormFields((prev) => prev.map((x, idx) => (idx === i ? { ...x, value: e.target.checked } : x)))}
                              className="accent-violet-600"
                            />
                            <span className="text-[11px] text-slate-500">Checked</span>
                          </label>
                        ) : (ff.kind === 'dropdown' || ff.kind === 'radio') && ff.options ? (
                          <select
                            value={String(ff.value || '')}
                            onChange={(e) => setFormFields((prev) => prev.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x)))}
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                          >
                            <option value="">-- Select --</option>
                            {ff.options.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={String(ff.value || '')}
                            onChange={(e) => setFormFields((prev) => prev.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x)))}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                          />
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}

            {leftTab === 'layers' && (
              <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 custom-scrollbar">
                {pageAnnotations.length === 0 ? (
                  <p className="text-[11px] text-slate-400 p-2">No edits on Page {activePageIdx + 1} yet.</p>
                ) : (
                  [...pageAnnotations].reverse().map((ann) => (
                    <div
                      key={ann.id}
                      onClick={() => setSelectedId(ann.id)}
                      className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] cursor-pointer ${
                        selectedId === ann.id
                          ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-bold truncate capitalize">
                        {ann.type === 'text-replace'
                          ? 'Edited Text'
                          : ann.type === 'form-field'
                          ? `Form ${ann.fieldKind || 'text'}`
                          : ann.type}
                        {ann.type === 'form-field' && ann.fieldName
                          ? `: ${ann.fieldName.slice(0, 14)}`
                          : ann.text
                          ? `: ${ann.text.slice(0, 14)}`
                          : ''}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            commitAnnotations((prev) => prev.map((x) => (x.id === ann.id ? { ...x, hidden: !x.hidden } : x)));
                          }}
                          className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${ann.hidden ? 'opacity-40' : ''}`}
                          title={ann.hidden ? 'Show' : 'Hide'}
                        >
                          <Eye size={11} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            commitAnnotations((prev) => prev.filter((x) => x.id !== ann.id));
                            if (selectedId === ann.id) setSelectedId(null);
                          }}
                          className="p-1 rounded hover:bg-rose-100 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* CENTER STAGE: High-DPI PDF Canvas + Interactive Vector/WYSIWYG Overlay */}
        <div ref={stageScrollRef} className="flex-1 overflow-auto p-6 flex flex-col items-center relative">
          {activeTool === 'edit-text' && (
            <div className="mb-3 px-3.5 py-1.5 rounded-full bg-violet-600 text-white text-xs font-bold shadow-md flex flex-wrap items-center gap-2 sticky top-0 z-30">
              <FileEdit size={13} />
              {effectiveDetectedText.length > 0 ? (
                <span>
                  Click any highlighted text block directly on the PDF to rewrite it seamlessly ({effectiveDetectedText.length} blocks detected)
                </span>
              ) : (
                <>
                  <span>Scanned image page detected (0 text blocks).</span>
                  <button
                    onClick={() => setShowOcrModal(true)}
                    className="px-2.5 py-0.5 rounded-full bg-white text-violet-700 hover:bg-violet-50 font-extrabold text-[11px]"
                  >
                    Run 1-Click OCR
                  </button>
                </>
              )}
            </div>
          )}

          <div
            className="relative bg-white shadow-2xl rounded-xs shrink-0"
            style={{ width: Math.floor(dispW * scale), height: Math.floor(dispH * scale) }}
          >
            <canvas ref={canvasRef} className="block" />

            {/* Interactive Annotation & Edit Overlay */}
            <div
              ref={overlayRef}
              onPointerDown={onOverlayPointerDown}
              onPointerMove={onOverlayPointerMove}
              onPointerUp={onOverlayPointerUp}
              onPointerCancel={onOverlayPointerUp}
              className="absolute inset-0 touch-none"
              style={{ cursor: activeTool === 'select' ? 'default' : activeTool === 'edit-text' ? 'text' : 'crosshair' }}
            >
              {/* Search Match Highlights on Canvas */}
              {searchQuery.trim() &&
                effectiveDetectedText
                  .filter((b) => b.text.toLowerCase().includes(searchQuery.trim().toLowerCase()))
                  .map((b) => (
                    <div
                      key={`sh-${b.id}`}
                      style={{
                        left: b.x * scale,
                        top: b.y * scale,
                        width: b.w * scale,
                        height: b.h * scale,
                      }}
                      className="absolute bg-amber-300/45 border border-amber-500 rounded-xs pointer-events-none"
                    />
                  ))}

              {/* Click-to-Edit Existing PDF Text Targets */}
              {activeTool === 'edit-text' &&
                effectiveDetectedText.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={(e) => startEditExistingBlock(b, e)}
                    title={`Click to edit: "${b.text}"`}
                    style={{
                      left: b.x * scale - 2,
                      top: b.y * scale - 1,
                      width: b.w * scale + 4,
                      height: b.h * scale + 2,
                    }}
                    className="absolute border border-dashed border-violet-400/75 hover:border-violet-600 hover:bg-violet-500/15 rounded-xs transition-colors cursor-text"
                  />
                ))}

              {/* Placed Annotations */}
              {pageAnnotations.map((ann) => {
                if (ann.hidden) return null;
                const isSel = selectedId === ann.id;
                const isInline = inlineEditId === ann.id;

                if (ann.type === 'watermark') {
                  return (
                    <div
                      key={ann.id}
                      onClick={(e) => { e.stopPropagation(); setSelectedId(ann.id); }}
                      className={`absolute inset-0 pointer-events-none overflow-hidden ${isSel ? 'ring-2 ring-violet-500' : ''}`}
                    >
                      {ann.tiled ? (
                        <div className="grid grid-cols-3 grid-rows-3 w-full h-full">
                          {Array.from({ length: 9 }).map((_, idx) => (
                            <div key={idx} className="flex items-center justify-center">
                              <span
                                className="font-black whitespace-nowrap"
                                style={{
                                  color: ann.color || '#64748b',
                                  opacity: ann.opacity ?? 0.18,
                                  fontSize: (ann.fontSize || 48) * 0.62 * scale,
                                  transform: `rotate(${-(ann.rotation ?? 35)}deg)`,
                                }}
                              >
                                {ann.text}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span
                            className="font-black whitespace-nowrap"
                            style={{
                              color: ann.color || '#64748b',
                              opacity: ann.opacity ?? 0.18,
                              fontSize: (ann.fontSize || 48) * scale,
                              transform: `rotate(${-(ann.rotation ?? 35)}deg)`,
                            }}
                          >
                            {ann.text}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }

                const left = ann.x * scale;
                const top = ann.y * scale;
                const width = ann.w * scale;
                const height = ann.h * scale;

                return (
                  <div
                    key={ann.id}
                    onPointerDown={(e) => {
                      if (isInline) { e.stopPropagation(); return; }
                      startItemDrag(e, ann, 'move');
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (['text', 'text-replace', 'stamp', 'note', 'redact'].includes(ann.type)) {
                        setSelectedId(ann.id);
                        setInlineEditId(ann.id);
                      }
                    }}
                    style={{
                      left,
                      top,
                      width,
                      height,
                      opacity: ann.type === 'highlight' ? 1 : ann.opacity ?? 1,
                      transform: ann.rotation ? `rotate(${ann.rotation}deg)` : undefined,
                      mixBlendMode: ann.type === 'highlight' ? 'multiply' : undefined,
                    }}
                    className={`absolute group ${isInline ? 'cursor-text' : 'cursor-move'} ${
                      isSel ? 'ring-2 ring-violet-600 z-20' : 'hover:ring-1 hover:ring-violet-400/70 z-10'
                    }`}
                  >
                    {/* Floating Quick Action Pill when selected */}
                    {isSel && !isInline && (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute -top-8 left-0 flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-slate-900 text-white shadow-lg text-[10px] whitespace-nowrap z-30"
                      >
                        {['text', 'text-replace', 'stamp', 'note'].includes(ann.type) && (
                          <button onClick={() => setInlineEditId(ann.id)} className="px-1.5 py-0.5 hover:bg-slate-700 rounded font-bold">Edit</button>
                        )}
                        <button onClick={duplicateSelected} title="Duplicate (Ctrl+D)" className="p-1 hover:bg-slate-700 rounded"><Copy size={11} /></button>
                        <button onClick={() => reorderLayer(ann.id, 'front')} title="Bring to Front" className="p-1 hover:bg-slate-700 rounded"><ArrowUp size={11} /></button>
                        <button onClick={() => reorderLayer(ann.id, 'back')} title="Send to Back" className="p-1 hover:bg-slate-700 rounded"><ArrowDown size={11} /></button>
                        <button onClick={deleteSelected} title="Delete (Del)" className="p-1 hover:bg-rose-600 rounded text-rose-300"><Trash2 size={11} /></button>
                      </div>
                    )}

                    {/* Render by annotation type */}
                    {ann.type === 'whiteout' && (
                      <div className="w-full h-full" style={{ backgroundColor: ann.fillColor || '#ffffff' }} />
                    )}

                    {ann.type === 'redact' && (
                      <div
                        className="w-full h-full flex items-center justify-center px-1"
                        style={{ backgroundColor: ann.fillColor || '#000000' }}
                      >
                        {isInline ? (
                          <input
                            autoFocus
                            value={ann.text || ''}
                            onChange={(e) => updateSelected({ text: e.target.value }, false)}
                            onBlur={() => { setInlineEditId(null); pushHistory(pages, annotations); }}
                            placeholder="Label (optional)"
                            className="w-full bg-transparent text-white text-center font-bold outline-none"
                            style={{ fontSize: Math.max(9, Math.min(12, ann.h * 0.5)) * scale }}
                          />
                        ) : (
                          ann.text && (
                            <span className="text-white font-extrabold tracking-wider truncate" style={{ fontSize: Math.max(7, Math.min(12, ann.h * 0.55)) * scale }}>
                              {ann.text}
                            </span>
                          )
                        )}
                      </div>
                    )}

                    {ann.type === 'highlight' && (
                      <div className="w-full h-full" style={{ backgroundColor: ann.color || '#fde047', opacity: ann.opacity ?? 0.42 }} />
                    )}

                    {(ann.type === 'underline' || ann.type === 'strikeout') && (
                      <div
                        className="absolute left-0 right-0"
                        style={{
                          top: ann.type === 'underline' ? '100%' : '50%',
                          height: Math.max(1.5, (ann.strokeWidth || 2) * scale),
                          backgroundColor: ann.color || '#2563eb',
                        }}
                      />
                    )}

                    {(ann.type === 'text' || ann.type === 'text-replace') && (
                      <div
                        className="w-full h-full overflow-hidden"
                        style={{
                          backgroundColor: ann.type === 'text-replace' ? ann.coverColor || '#ffffff' : ann.fillColor && ann.fillColor !== 'transparent' ? ann.fillColor : undefined,
                          border: ann.borderColor ? `1px solid ${ann.borderColor}` : undefined,
                          padding: ann.type === 'text-replace' ? `1px 0` : `${4 * scale}px`,
                        }}
                      >
                        {isInline ? (
                          <textarea
                            autoFocus
                            value={ann.text || ''}
                            onChange={(e) => updateSelected({ text: e.target.value }, false)}
                            onBlur={() => { setInlineEditId(null); pushHistory(pages, annotations); }}
                            className="w-full h-full bg-transparent outline-none resize-none leading-[1.25]"
                            style={{
                              fontFamily: cssFontFamily(ann.fontFamily),
                              fontSize: (ann.fontSize || 14) * scale,
                              fontWeight: ann.bold ? 700 : 400,
                              fontStyle: ann.italic ? 'italic' : 'normal',
                              textAlign: ann.align || 'left',
                              color: ann.color || '#0f172a',
                            }}
                          />
                        ) : (
                          <div
                            className="w-full h-full whitespace-pre-wrap break-words leading-[1.25] pointer-events-none"
                            style={{
                              fontFamily: cssFontFamily(ann.fontFamily),
                              fontSize: (ann.fontSize || 14) * scale,
                              fontWeight: ann.bold ? 700 : 400,
                              fontStyle: ann.italic ? 'italic' : 'normal',
                              textAlign: ann.align || 'left',
                              color: ann.color || '#0f172a',
                            }}
                          >
                            {ann.text}
                          </div>
                        )}
                      </div>
                    )}

                    {ann.type === 'draw' && ann.points && ann.points.length >= 2 && (
                      <svg className="w-full h-full overflow-visible pointer-events-none">
                        <polyline
                          fill="none"
                          stroke={ann.color || '#2563eb'}
                          strokeWidth={(ann.strokeWidth || 2.5) * scale}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={ann.points.map((p) => `${(p.x - ann.x) * scale},${(p.y - ann.y) * scale}`).join(' ')}
                        />
                      </svg>
                    )}

                    {ann.type === 'shape' && (
                      <svg className="w-full h-full overflow-visible pointer-events-none">
                        {ann.shapeKind === 'ellipse' ? (
                          <ellipse
                            cx={width / 2}
                            cy={height / 2}
                            rx={Math.max(1, width / 2)}
                            ry={Math.max(1, height / 2)}
                            fill={ann.fillColor && ann.fillColor !== 'transparent' ? ann.fillColor : 'none'}
                            stroke={ann.color || '#dc2626'}
                            strokeWidth={(ann.strokeWidth || 2) * scale}
                          />
                        ) : ann.shapeKind === 'line' || ann.shapeKind === 'arrow' ? (
                          <>
                            <line
                              x1={0}
                              y1={height}
                              x2={width}
                              y2={0}
                              stroke={ann.color || '#dc2626'}
                              strokeWidth={(ann.strokeWidth || 2) * scale}
                              strokeLinecap="round"
                            />
                            {ann.shapeKind === 'arrow' && (() => {
                              const ang = Math.atan2(-height, width);
                              const hl = Math.max(10, (ann.strokeWidth || 2) * 4.5) * scale;
                              const x1 = width - hl * Math.cos(ang - Math.PI / 6);
                              const y1 = 0 - hl * Math.sin(ang - Math.PI / 6);
                              const x2 = width - hl * Math.cos(ang + Math.PI / 6);
                              const y2 = 0 - hl * Math.sin(ang + Math.PI / 6);
                              return (
                                <polyline
                                  fill="none"
                                  stroke={ann.color || '#dc2626'}
                                  strokeWidth={(ann.strokeWidth || 2) * scale}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  points={`${x1},${y1} ${width},0 ${x2},${y2}`}
                                />
                              );
                            })()}
                          </>
                        ) : (
                          <rect
                            x={0}
                            y={0}
                            width={width}
                            height={height}
                            fill={ann.fillColor && ann.fillColor !== 'transparent' ? ann.fillColor : 'none'}
                            stroke={ann.color || '#dc2626'}
                            strokeWidth={(ann.strokeWidth || 2) * scale}
                          />
                        )}
                      </svg>
                    )}

                    {ann.type === 'stamp' && (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center rounded-sm px-1 text-center"
                        style={{
                          border: `${2.2 * scale}px solid ${ann.color || '#dc2626'}`,
                          backgroundColor: ann.fillColor || 'transparent',
                          color: ann.color || '#dc2626',
                        }}
                      >
                        {isInline ? (
                          <input
                            autoFocus
                            value={ann.text || ''}
                            onChange={(e) => updateSelected({ text: e.target.value }, false)}
                            onBlur={() => { setInlineEditId(null); pushHistory(pages, annotations); }}
                            className="w-full bg-transparent text-center font-black uppercase outline-none"
                            style={{ fontSize: Math.max(10, Math.min(ann.fontSize || 16, ann.h * 0.48)) * scale }}
                          />
                        ) : (
                          <>
                            <span className="font-black uppercase tracking-wide leading-none" style={{ fontSize: Math.max(10, Math.min(ann.fontSize || 16, ann.h * 0.48)) * scale }}>
                              {ann.text || 'APPROVED'}
                            </span>
                            {ann.stampSubtext && (
                              <span className="font-semibold opacity-90 mt-0.5 leading-none" style={{ fontSize: Math.max(7, (ann.fontSize || 16) * 0.45) * scale }}>
                                {ann.stampSubtext}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    )}

                    {ann.type === 'form-mark' && (
                      <svg className="w-full h-full pointer-events-none" viewBox="0 0 24 24">
                        {ann.formMarkKind === 'check' && (
                          <polyline points="4,13 10,19 21,5" fill="none" stroke={ann.color || '#0f172a'} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
                        )}
                        {ann.formMarkKind === 'cross' && (
                          <>
                            <line x1="5" y1="5" x2="19" y2="19" stroke={ann.color || '#0f172a'} strokeWidth={2.8} strokeLinecap="round" />
                            <line x1="19" y1="5" x2="5" y2="19" stroke={ann.color || '#0f172a'} strokeWidth={2.8} strokeLinecap="round" />
                          </>
                        )}
                        {ann.formMarkKind === 'dot' && (
                          <circle cx="12" cy="12" r="7" fill={ann.color || '#0f172a'} />
                        )}
                        {ann.formMarkKind === 'date' && (
                          <text x="0" y="17" fill={ann.color || '#0f172a'} fontSize="14" fontFamily="Helvetica, Arial, sans-serif">
                            {ann.text}
                          </text>
                        )}
                      </svg>
                    )}

                    {ann.type === 'form-field' && (
                      <div
                        className="w-full h-full flex items-center justify-between px-1.5 rounded-xs select-none pointer-events-none"
                        style={{
                          backgroundColor: ann.fillColor && ann.fillColor !== 'transparent' ? ann.fillColor : 'rgba(224,242,254,0.75)',
                          border: `1.5px solid ${ann.borderColor || '#0284c7'}`,
                          color: ann.color || '#0f172a',
                          fontSize: Math.max(8, Math.min(13, ann.h * 0.55)) * scale,
                        }}
                      >
                        {ann.fieldKind === 'checkbox' ? (
                          <div className="w-full h-full flex items-center justify-center font-black text-sky-700">
                            {ann.fieldChecked ? '✓' : ''}
                          </div>
                        ) : ann.fieldKind === 'dropdown' ? (
                          <>
                            <span className="truncate opacity-80 font-medium">
                              {ann.fieldDefault || ann.fieldOptions?.[0] || ann.fieldName || 'Select...'}
                            </span>
                            <span className="text-sky-700 font-bold ml-1">▾</span>
                          </>
                        ) : (
                          <span className="truncate opacity-75 font-mono">
                            {ann.fieldDefault || `[${ann.fieldName || 'text_field'}]`}
                          </span>
                        )}
                      </div>
                    )}

                    {(ann.type === 'image' || ann.type === 'signature') && ann.imgData && (
                      <img src={ann.imgData} alt="" draggable={false} className="w-full h-full object-contain pointer-events-none" />
                    )}

                    {ann.type === 'note' && (
                      <div className="w-full h-full rounded-md border border-amber-400 bg-amber-100/95 shadow-md p-1.5 flex flex-col">
                        <span className="text-[9px] font-extrabold text-amber-800 uppercase tracking-wide">Note</span>
                        {isInline ? (
                          <textarea
                            autoFocus
                            value={ann.text || ''}
                            onChange={(e) => updateSelected({ text: e.target.value }, false)}
                            onBlur={() => { setInlineEditId(null); pushHistory(pages, annotations); }}
                            className="w-full flex-1 bg-transparent text-amber-950 outline-none resize-none"
                            style={{ fontSize: 10 * scale }}
                          />
                        ) : (
                          <p className="text-amber-950 whitespace-pre-wrap overflow-hidden flex-1" style={{ fontSize: 10 * scale }}>
                            {ann.text}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 8 Resize Handles */}
                    {isSel && !isInline && ann.type !== 'draw' && (
                      <>
                        {([
                          { dir: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                          { dir: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { dir: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                          { dir: 'e', cls: 'top-1/2 -translate-y-1/2 -right-1.5 cursor-ew-resize' },
                          { dir: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                          { dir: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { dir: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                          { dir: 'w', cls: 'top-1/2 -translate-y-1/2 -left-1.5 cursor-ew-resize' },
                        ] as const).map((h) => (
                          <div
                            key={h.dir}
                            onPointerDown={(e) => startItemDrag(e, ann, h.dir)}
                            className={`absolute w-3 h-3 rounded-full bg-white border-2 border-violet-600 shadow-xs ${h.cls}`}
                          />
                        ))}
                      </>
                    )}
                  </div>
                );
              })}

              {/* Live Drag-to-Create Preview */}
              {draftRect && (
                <div
                  style={{
                    left: draftRect.x * scale,
                    top: draftRect.y * scale,
                    width: draftRect.w * scale,
                    height: draftRect.h * scale,
                    backgroundColor:
                      activeTool === 'redact' ? 'rgba(0,0,0,0.85)'
                        : activeTool === 'whiteout' ? whiteoutColor
                          : activeTool === 'highlight' ? `${highlightColor}66`
                            : 'rgba(124,58,237,0.1)',
                  }}
                  className="absolute border-2 border-dashed border-violet-600 pointer-events-none"
                />
              )}

              {draftPen && draftPen.length >= 2 && (
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <polyline
                    fill="none"
                    stroke={inkColor}
                    strokeWidth={strokeWidth * scale}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={draftPen.map((p) => `${p.x * scale},${p.y * scale}`).join(' ')}
                  />
                </svg>
              )}
            </div>

            {rendering && (
              <div className="absolute inset-0 bg-white/60 flex items-center justify-center pointer-events-none">
                <Loader2 size={28} className="animate-spin text-violet-600" />
              </div>
            )}
          </div>

          {/* Bottom Floating Page Bar + Mobile Drawer Triggers */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md text-xs font-bold">
              <button onClick={() => setActivePageIdx((i) => Math.max(0, i - 1))} disabled={activePageIdx === 0} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                <ChevronLeft size={16} />
              </button>
              <span className="font-mono text-slate-700 dark:text-slate-200 px-1">
                Page {activePageIdx + 1} / {pages.length}
              </span>
              <button onClick={() => setActivePageIdx((i) => Math.min(pages.length - 1, i + 1))} disabled={activePageIdx >= pages.length - 1} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                <ChevronRight size={16} />
              </button>
              <span className="text-[10px] font-mono text-slate-400 border-l border-slate-200 dark:border-slate-700 pl-2 hidden sm:inline">
                {Math.round(dispW)}×{Math.round(dispH)}pt
              </span>
            </div>

            <button
              onClick={() => setMobileDrawer((d) => (d === 'left' ? 'none' : 'left'))}
              className={`md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-full border shadow-md text-xs font-bold ${
                mobileDrawer === 'left'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Layers size={14} /> Pages &amp; Edits
            </button>

            <button
              onClick={() => setMobileDrawer((d) => (d === 'inspector' ? 'none' : 'inspector'))}
              className={`lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-full border shadow-md text-xs font-bold ${
                mobileDrawer === 'inspector'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <SlidersHorizontal size={14} /> Style &amp; Options
              {selectedItem && <span className="w-2 h-2 rounded-full bg-violet-500" />}
            </button>
          </div>
        </div>

        {/* RIGHT INSPECTOR: Contextual Tool & Selection Properties (Desktop sidebar + Mobile/Tablet bottom sheet) */}
        <div
          className={
            mobileDrawer === 'inspector'
              ? 'fixed inset-x-0 bottom-0 z-50 max-h-[76vh] rounded-t-3xl shadow-2xl border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-y-auto p-4 space-y-4 custom-scrollbar lg:static lg:z-auto lg:max-h-none lg:w-64 lg:shrink-0 lg:rounded-none lg:shadow-none lg:border-t-0 lg:border-l'
              : 'w-64 shrink-0 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 overflow-y-auto p-4 space-y-4 custom-scrollbar hidden lg:block'
          }
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wide">
              {selectedItem ? `Edit ${selectedItem.type === 'text-replace' ? 'PDF Text' : selectedItem.type}` : `${TOOL_BUTTONS.find((t) => t.id === activeTool)?.label || 'Inspector'}`}
            </span>
            <div className="flex items-center gap-1.5">
              {selectedItem && (
                <button onClick={deleteSelected} className="text-rose-500 hover:text-rose-700 p-1" title="Delete selected">
                  <Trash2 size={14} />
                </button>
              )}
              <button
                onClick={() => setMobileDrawer('none')}
                className="lg:hidden p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500"
                title="Close Inspector"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Text / Replaced-Text Properties */}
          {(activeTool === 'text' || selectedItem?.type === 'text' || selectedItem?.type === 'text-replace') && (
            <div className="space-y-3">
              <div>
                <span className="text-[11px] font-bold text-slate-500 block mb-1">Font Family</span>
                <select
                  value={selectedItem?.fontFamily || fontFamily}
                  onChange={(e) => {
                    const v = e.target.value as FontFamilyKey;
                    setFontFamily(v);
                    if (selectedItem) updateSelected({ fontFamily: v });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value="Helvetica">Helvetica (Sans)</option>
                  <option value="TimesRoman">Times Roman (Serif)</option>
                  <option value="Courier">Courier (Monospace)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 items-end">
                <label className="text-[11px] font-bold text-slate-500">
                  Size (pt)
                  <NumericInput
                    min={6}
                    max={96}
                    fallbackValue={12}
                    allowDecimal={false}
                    value={Math.round(selectedItem?.fontSize || fontSize)}
                    onChange={(v) => {
                      setFontSize(v);
                      if (selectedItem) updateSelected({ fontSize: v });
                    }}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                  />
                </label>

                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      const next = !(selectedItem ? selectedItem.bold : bold);
                      setBold(next);
                      if (selectedItem) updateSelected({ bold: next });
                    }}
                    className={`flex-1 py-1.5 rounded-lg border flex items-center justify-center ${(selectedItem ? selectedItem.bold : bold) ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600'}`}
                    title="Bold"
                  >
                    <Bold size={13} />
                  </button>
                  <button
                    onClick={() => {
                      const next = !(selectedItem ? selectedItem.italic : italic);
                      setItalic(next);
                      if (selectedItem) updateSelected({ italic: next });
                    }}
                    className={`flex-1 py-1.5 rounded-lg border flex items-center justify-center ${(selectedItem ? selectedItem.italic : italic) ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600'}`}
                    title="Italic"
                  >
                    <Italic size={13} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {([
                  { id: 'left', icon: AlignLeft },
                  { id: 'center', icon: AlignCenter },
                  { id: 'right', icon: AlignRight },
                ] as const).map((a) => {
                  const I = a.icon;
                  const cur = selectedItem?.align || align;
                  return (
                    <button
                      key={a.id}
                      onClick={() => {
                        setAlign(a.id);
                        if (selectedItem) updateSelected({ align: a.id });
                      }}
                      className={`py-1.5 rounded-lg border flex items-center justify-center ${cur === a.id ? 'bg-violet-50 border-violet-400 text-violet-700' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}
                    >
                      <I size={13} />
                    </button>
                  );
                })}
              </div>

              {selectedItem?.type === 'text-replace' && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 block">Cover Patch Background</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedItem.coverColor || '#ffffff'}
                      onChange={(e) => updateSelected({ coverColor: e.target.value })}
                      className="w-9 h-7 rounded border border-slate-200 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-slate-500 uppercase">{selectedItem.coverColor || '#ffffff'}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Shapes Properties */}
          {(activeTool === 'shape' || selectedItem?.type === 'shape') && (
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-slate-500 block">Shape Type</span>
              <div className="grid grid-cols-4 gap-1">
                {([
                  { id: 'rect', icon: Square, l: 'Box' },
                  { id: 'ellipse', icon: Circle, l: 'Oval' },
                  { id: 'line', icon: Minus, l: 'Line' },
                  { id: 'arrow', icon: ArrowUpRight, l: 'Arrow' },
                ] as const).map((sh) => {
                  const I = sh.icon;
                  const cur = selectedItem?.shapeKind || shapeKind;
                  return (
                    <button
                      key={sh.id}
                      onClick={() => {
                        setShapeKind(sh.id);
                        if (selectedItem) updateSelected({ shapeKind: sh.id });
                      }}
                      className={`py-2 rounded-lg border flex flex-col items-center gap-0.5 text-[10px] font-bold ${cur === sh.id ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600'}`}
                    >
                      <I size={13} />
                      {sh.l}
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={(selectedItem ? selectedItem.fillColor : fillColor) !== 'transparent' && Boolean(selectedItem ? selectedItem.fillColor : fillColor)}
                  onChange={(e) => {
                    const nextFill = e.target.checked ? '#eef2ff' : 'transparent';
                    setFillColor(nextFill);
                    if (selectedItem) updateSelected({ fillColor: nextFill });
                  }}
                  className="accent-violet-600"
                />
                Fill Shape Interior
              </label>
            </div>
          )}

          {/* Stamp Presets */}
          {activeTool === 'stamp' && (
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold text-slate-500 block">Stamp Presets</span>
              <div className="grid grid-cols-2 gap-1.5">
                {STAMP_PRESETS.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => { setStampPresetId(st.id); setCustomStampText(st.label); }}
                    style={{ borderColor: st.color, color: st.color, backgroundColor: stampPresetId === st.id ? st.bg : undefined }}
                    className={`py-1.5 px-2 rounded-lg border-2 text-[10px] font-black tracking-wide truncate ${stampPresetId === st.id ? 'ring-2 ring-violet-400' : 'opacity-80 hover:opacity-100'}`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={customStampText}
                onChange={(e) => setCustomStampText(e.target.value)}
                placeholder="Custom stamp label"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-bold uppercase"
              />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={stampIncludeDate} onChange={(e) => setStampIncludeDate(e.target.checked)} className="accent-violet-600" />
                Include today&apos;s date below stamp
              </label>
            </div>
          )}

          {/* Form Marks Picker */}
          {activeTool === 'form-mark' && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-500 block">Quick Form Symbol</span>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: 'check', l: '✓ Checkmark' },
                  { id: 'cross', l: '✗ Cross (X)' },
                  { id: 'dot', l: '● Radio Dot' },
                  { id: 'date', l: 'Today Date' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setFormMarkKind(m.id)}
                    className={`py-2 px-2 rounded-lg border text-xs font-bold ${formMarkKind === m.id ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600'}`}
                  >
                    {m.l}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Fillable AcroForm Field Builder */}
          {(activeTool === 'form-field' || selectedItem?.type === 'form-field') && (
            <div className="space-y-3">
              <div>
                <span className="text-[11px] font-bold text-slate-500 block mb-1">Interactive PDF Field Type</span>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { id: 'text', l: 'Text Box' },
                    { id: 'checkbox', l: 'Checkbox' },
                    { id: 'dropdown', l: 'Dropdown' },
                  ] as const).map((fk) => {
                    const cur = selectedItem?.type === 'form-field' ? selectedItem.fieldKind || 'text' : formFieldKind;
                    return (
                      <button
                        key={fk.id}
                        onClick={() => {
                          setFormFieldKind(fk.id);
                          if (selectedItem?.type === 'form-field') {
                            updateSelected({
                              fieldKind: fk.id,
                              fieldOptions: fk.id === 'dropdown' ? selectedItem.fieldOptions || ['Option 1', 'Option 2', 'Option 3'] : selectedItem.fieldOptions,
                            });
                          }
                        }}
                        className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-bold ${
                          cur === fk.id
                            ? 'bg-sky-600 border-sky-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {fk.l}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedItem?.type === 'form-field' ? (
                <>
                  <label className="text-[11px] font-bold text-slate-500 block">
                    Field Name (AcroForm ID)
                    <input
                      type="text"
                      value={selectedItem.fieldName || ''}
                      onChange={(e) => updateSelected({ fieldName: e.target.value })}
                      placeholder="e.g. full_name"
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                    />
                  </label>

                  {selectedItem.fieldKind === 'checkbox' ? (
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedItem.fieldChecked)}
                        onChange={(e) => updateSelected({ fieldChecked: e.target.checked })}
                        className="accent-sky-600"
                      />
                      Checked by default
                    </label>
                  ) : selectedItem.fieldKind === 'dropdown' ? (
                    <>
                      <label className="text-[11px] font-bold text-slate-500 block">
                        Dropdown Options (comma-separated)
                        <textarea
                          rows={2}
                          value={(selectedItem.fieldOptions || []).join(', ')}
                          onChange={(e) =>
                            updateSelected({
                              fieldOptions: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder="Option 1, Option 2, Option 3"
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                        />
                      </label>
                      <label className="text-[11px] font-bold text-slate-500 block">
                        Default Selected Value
                        <input
                          type="text"
                          value={selectedItem.fieldDefault || ''}
                          onChange={(e) => updateSelected({ fieldDefault: e.target.value })}
                          placeholder="Optional default choice"
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                        />
                      </label>
                    </>
                  ) : (
                    <>
                      <label className="text-[11px] font-bold text-slate-500 block">
                        Default Text Value
                        <input
                          type="text"
                          value={selectedItem.fieldDefault || ''}
                          onChange={(e) => updateSelected({ fieldDefault: e.target.value })}
                          placeholder="Leave blank for empty input"
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedItem.fieldMultiline)}
                          onChange={(e) => updateSelected({ fieldMultiline: e.target.checked })}
                          className="accent-sky-600"
                        />
                        Allow multiline text input
                      </label>
                    </>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Click or drag on the PDF page to place a real fillable <strong>{formFieldKind}</strong> AcroForm field that recipients can fill in Adobe Acrobat or Chrome.
                </p>
              )}
            </div>
          )}

          {/* Highlight Colors */}
          {(activeTool === 'highlight' || selectedItem?.type === 'highlight') && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-500 block">Highlight Color</span>
              <div className="flex gap-2">
                {HIGHLIGHT_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    onClick={() => {
                      setHighlightColor(sw.hex);
                      if (selectedItem) updateSelected({ color: sw.hex });
                    }}
                    title={sw.name}
                    className={`w-7 h-7 rounded-full border-2 ${(selectedItem?.color || highlightColor) === sw.hex ? 'border-slate-900 scale-110' : 'border-slate-300'}`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Whiteout / Redact Options */}
          {activeTool === 'whiteout' && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-500 block">Whiteout Cover Color</span>
              <div className="flex items-center gap-2">
                <input type="color" value={whiteoutColor} onChange={(e) => setWhiteoutColor(e.target.value)} className="w-10 h-8 rounded border border-slate-200 cursor-pointer" />
                <button onClick={() => setWhiteoutColor('#ffffff')} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold">Pure White</button>
              </div>
            </div>
          )}

          {activeTool === 'redact' && (
            <label className="text-[11px] font-bold text-slate-500 block">
              Optional Redaction Label
              <input
                type="text"
                value={redactLabel}
                onChange={(e) => setRedactLabel(e.target.value)}
                placeholder="e.g. REDACTED"
                className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              />
            </label>
          )}

          {/* Universal Color Swatches + Stroke + Opacity */}
          {!['highlight', 'whiteout', 'redact', 'stamp'].includes(activeTool) && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-500 block">Color</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setInkColor(c);
                      if (selectedItem) updateSelected({ color: c });
                    }}
                    className={`w-6 h-6 rounded-full border-2 ${(selectedItem?.color || inkColor) === c ? 'border-violet-500 scale-110' : 'border-slate-300'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="color"
                  value={selectedItem?.color || inkColor}
                  onChange={(e) => {
                    setInkColor(e.target.value);
                    if (selectedItem) updateSelected({ color: e.target.value });
                  }}
                  className="w-6 h-6 rounded cursor-pointer border border-slate-300"
                />
              </div>
            </div>
          )}

          {(activeTool === 'draw' || activeTool === 'shape' || selectedItem?.type === 'draw' || selectedItem?.type === 'shape') && (
            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-500 mb-1">
                <span>Stroke Width</span>
                <span className="font-mono">{selectedItem?.strokeWidth || strokeWidth}pt</span>
              </div>
              <input
                type="range"
                min={1}
                max={14}
                step={0.5}
                value={selectedItem?.strokeWidth || strokeWidth}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setStrokeWidth(v);
                  if (selectedItem) updateSelected({ strokeWidth: v });
                }}
                className="w-full accent-violet-600"
              />
            </div>
          )}

          <div>
            <div className="flex justify-between text-[11px] font-bold text-slate-500 mb-1">
              <span>Opacity</span>
              <span className="font-mono">{Math.round((selectedItem?.opacity ?? opacity) * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={selectedItem?.opacity ?? opacity}
              onChange={(e) => {
                const v = Number(e.target.value);
                setOpacity(v);
                if (selectedItem) updateSelected({ opacity: v });
              }}
              className="w-full accent-violet-600"
            />
          </div>

          {selectedItem && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex justify-between text-[11px] font-bold text-slate-500">
                <span>Rotation</span>
                <span className="font-mono">{selectedItem.rotation || 0}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={selectedItem.rotation || 0}
                onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono text-slate-500">
                <div>X: {Math.round(selectedItem.x)}pt</div>
                <div>Y: {Math.round(selectedItem.y)}pt</div>
                <div>W: {Math.round(selectedItem.w)}pt</div>
                <div>H: {Math.round(selectedItem.h)}pt</div>
              </div>
            </div>
          )}

          {/* Export Privacy & Output Settings */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 uppercase block">Export Settings</span>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} className="accent-violet-600" />
              Print sticky notes onto PDF
            </label>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={flattenForms} onChange={(e) => setFlattenForms(e.target.checked)} className="accent-violet-600" />
              Flatten AcroForm fields
            </label>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.target.checked)} className="accent-violet-600" />
              Strip PDF author metadata
            </label>
          </div>

          {/* Direct In-Memory Handoff to Next PDF Studio */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 uppercase block">Continue To...</span>
            <ContinueToBar
              compact
              label="Next"
              targets={[
                { id: 'compress-pdf', label: 'Compress PDF', busy: exporting, onClick: () => void handoffEditedPdf('compress-pdf') },
                { id: 'pdf-protect', label: 'Lock / Protect', busy: exporting, onClick: () => void handoffEditedPdf('pdf-protect') },
                { id: 'pdf-to-image', label: 'PDF to Images', busy: exporting, onClick: () => void handoffEditedPdf('pdf-to-image') },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Hidden Image File Picker */}
      <input ref={imgInputRef} type="file" accept="image/*" hidden onChange={handleImageFile} />

      {/* Pro Signature Studio Modal */}
      {showSigModal && (
        <SignatureModal onApply={handleApplySignature} onClose={() => setShowSigModal(false)} />
      )}

      {/* Document Watermark Modal */}
      {showWatermarkModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">Document Watermark</h3>
              <button onClick={() => setShowWatermarkModal(false)} className="text-slate-400 hover:text-slate-700"><X size={16} /></button>
            </div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
              Watermark Text
              <input type="text" value={wmText} onChange={(e) => setWmText(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-bold" />
            </label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
              <button onClick={() => setWmTiled(false)} className={`py-1.5 rounded-lg ${!wmTiled ? 'bg-white dark:bg-slate-900 text-violet-700 shadow-xs' : 'text-slate-500'}`}>Center Single</button>
              <button onClick={() => setWmTiled(true)} className={`py-1.5 rounded-lg ${wmTiled ? 'bg-white dark:bg-slate-900 text-violet-700 shadow-xs' : 'text-slate-500'}`}>3×3 Tiled Grid</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1"><span>Opacity</span><span>{Math.round(wmOpacity * 100)}%</span></div>
                <input type="range" min={0.05} max={0.8} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full accent-violet-600" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1"><span>Angle</span><span>{wmAngle}°</span></div>
                <input type="range" min={-90} max={90} value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="w-full accent-violet-600" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="flex-1 text-xs font-semibold text-slate-600">
                Font Size ({wmSize}pt)
                <input type="range" min={18} max={88} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="mt-1 w-full accent-violet-600" />
              </label>
              <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer" />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={wmAllPages} onChange={(e) => setWmAllPages(e.target.checked)} className="accent-violet-600" />
              Apply to all {pages.length} page{pages.length === 1 ? '' : 's'}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowWatermarkModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600">Cancel</button>
              <button onClick={applyWatermark} className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold shadow-md">Apply Watermark</button>
            </div>
          </div>
        </div>
      )}

      {/* Lazy 1-Click OCR Scanned PDF Modal */}
      {showOcrModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanText size={18} className="text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">OCR Scanned PDF (100% Local)</h3>
              </div>
              {!ocrRunning && (
                <button onClick={() => setShowOcrModal(false)} className="text-slate-400 hover:text-slate-700"><X size={16} /></button>
              )}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Recognize text inside scanned image PDFs locally using Tesseract WASM. Recognized lines become searchable with <strong>Ctrl+F</strong>, clickable in <strong>Edit PDF Text</strong>, and embedded as an invisible searchable text layer when you click <strong>Save PDF</strong>.
            </p>

            <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
              <button
                disabled={ocrRunning}
                onClick={() => setOcrScope('current')}
                className={`py-1.5 rounded-lg ${ocrScope === 'current' ? 'bg-white dark:bg-slate-900 text-emerald-700 shadow-xs' : 'text-slate-500'}`}
              >
                Current Page ({activePageIdx + 1})
              </button>
              <button
                disabled={ocrRunning}
                onClick={() => setOcrScope('all')}
                className={`py-1.5 rounded-lg ${ocrScope === 'all' ? 'bg-white dark:bg-slate-900 text-emerald-700 shadow-xs' : 'text-slate-500'}`}
              >
                All Pages ({pages.filter((p) => p.sourceIndex !== null).length})
              </button>
            </div>

            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
              Document Language
              <select
                disabled={ocrRunning}
                value={ocrLang}
                onChange={(e) => setOcrLang(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="eng">English (eng)</option>
                <option value="spa">Spanish (spa)</option>
                <option value="fra">French (fra)</option>
                <option value="deu">German (deu)</option>
                <option value="hin">Hindi (hin)</option>
                <option value="tam">Tamil (tam)</option>
              </select>
            </label>

            {ocrRunning && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <span className="truncate">{ocrStatusText || 'Running OCR...'}</span>
                  <span className="font-mono">{ocrProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.max(6, ocrProgress)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                disabled={ocrRunning}
                onClick={() => setShowOcrModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                disabled={ocrRunning}
                onClick={() => void runOcrScan()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md disabled:opacity-50"
              >
                {ocrRunning ? <Loader2 size={14} className="animate-spin" /> : <ScanText size={14} />}
                {ocrRunning ? 'Scanning...' : 'Run OCR Scan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
