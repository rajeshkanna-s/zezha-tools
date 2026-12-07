import React, { useState, useEffect, useCallback } from 'react';
import { PDFDocument, degrees, PageSizes } from 'pdf-lib';
import {
  Layers, Download, Loader2, RotateCw, ArrowLeft, ArrowRight, Copy, Trash2, Check, RefreshCw, ArrowLeftRight
} from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { downloadBlob, formatBytes } from '../shared/download';
import { getPdfJs } from '@/utils/pdfWorker';

export type PdfOpsPreset =
  | 'pdf-extract' | 'pdf-reorder' | 'pdf-rotate' | 'pdf-duplicate' | 'pdf-reverse'
  | 'pdf-organizer' | 'pdf-delete-blank' | 'pdf-extract-odd-even' | 'pdf-flatten'
  | 'pdf-layout' | 'pdf-n-up' | 'pdf-booklet' | 'pdf-resize' | 'pdf-margins' | 'pdf-interleave';

interface PageCard {
  uid: string;
  origIndex: number; // 0-indexed in source PDF
  rotation: number;  // extra degrees added (0, 90, 180, 270)
  selected: boolean;
}

const CFG: Record<PdfOpsPreset, { title: string; subtitle: string }> = {
  'pdf-extract': { title: 'Extract PDF Pages', subtitle: 'Click visual page thumbnails or enter page ranges (e.g. 1-3, 5) to extract' },
  'pdf-reorder': { title: 'Reorder PDF Pages', subtitle: 'Visually rearrange, move, rotate, and reorder PDF pages with live thumbnails' },
  'pdf-rotate': { title: 'Rotate PDF Pages', subtitle: 'Rotate all or individual PDF pages by 90°, 180°, or 270° with live preview' },
  'pdf-duplicate': { title: 'Duplicate PDF Pages', subtitle: 'Clone selected pages or duplicate individual thumbnails visually' },
  'pdf-reverse': { title: 'Reverse PDF Pages', subtitle: 'Flip PDF page order from last page to first page instantly' },
  'pdf-organizer': { title: 'PDF Page Organizer', subtitle: 'Click to select, reorder, rotate, duplicate, or delete PDF pages visually' },
  'pdf-delete-blank': { title: 'Remove Pages by Range', subtitle: 'Click thumbnails to remove specific pages or auto-detect blank pages' },
  'pdf-extract-odd-even': { title: 'Extract Odd / Even Pages', subtitle: 'Keep only odd or only even pages from a PDF document' },
  'pdf-flatten': { title: 'Flatten PDF Forms', subtitle: 'Flatten interactive AcroForm fields into static uneditable content' },
  'pdf-layout': { title: 'PDF Page Layout', subtitle: 'Resize paper size, add margins, or arrange N-up sheets' },
  'pdf-n-up': { title: 'PDF N-Up (2-up / 4-up)', subtitle: 'Combine 2 or 4 PDF pages onto each output sheet to save paper' },
  'pdf-booklet': { title: 'PDF Booklet Imposition', subtitle: 'Reorder and place pages 2-up for saddle-stitch booklet printing' },
  'pdf-resize': { title: 'Resize PDF Pages', subtitle: 'Scale PDF pages uniformly to A4, Letter, or Legal dimensions' },
  'pdf-margins': { title: 'Add PDF Margins', subtitle: 'Add uniform padding margins around every page of a PDF' },
  'pdf-interleave': { title: 'Interleave Two PDFs', subtitle: 'Alternate pages from two PDF files (front & back scans)' },
};

function parsePages(expr: string, max: number): number[] {
  if (!expr.trim()) return Array.from({ length: max }, (_, i) => i);
  const out: number[] = [];
  for (const part of expr.split(',')) {
    const p = part.trim();
    if (!p) continue;
    if (p.includes('-')) {
      const [a, b] = p.split('-').map(Number);
      if (a >= 1 && b >= a) {
        for (let i = a; i <= Math.min(max, b); i++) out.push(i - 1);
      }
    } else {
      const n = Number(p);
      if (n >= 1 && n <= max) out.push(n - 1);
    }
  }
  return out;
}

function indicesToRange(oneBased: number[]): string {
  if (oneBased.length === 0) return '';
  const parts: string[] = [];
  let start = oneBased[0];
  let prev = oneBased[0];
  for (let i = 1; i < oneBased.length; i++) {
    if (oneBased[i] === prev + 1) {
      prev = oneBased[i];
    } else {
      parts.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = prev = oneBased[i];
    }
  }
  parts.push(start === prev ? `${start}` : `${start}-${prev}`);
  return parts.join(', ');
}

export const PdfTransformOpsStudio: React.FC<{ preset?: PdfOpsPreset }> = ({ preset = 'pdf-extract' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [cards, setCards] = useState<PageCard[]>([]);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [thumbLimit, setThumbLimit] = useState(36);
  const [loadingThumbs, setLoadingThumbs] = useState(false);

  const [range, setRange] = useState('');
  const [rotAngle, setRotAngle] = useState<90 | 180 | 270>(90);
  const [oddEven, setOddEven] = useState<'odd' | 'even'>('odd');
  const [nUp, setNUp] = useState<2 | 4>(2);
  const [paperSize, setPaperSize] = useState<'A4' | 'Letter' | 'Legal'>('A4');
  const [marginPt, setMarginPt] = useState(36);
  const [deleteMode, setDeleteMode] = useState<'range' | 'blank'>('range');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const isVisualSelectMode = ['pdf-extract', 'pdf-reorder', 'pdf-rotate', 'pdf-duplicate', 'pdf-organizer', 'pdf-delete-blank', 'pdf-reverse'].includes(preset);

  const renderThumbnails = useCallback(async (buf: ArrayBuffer, limit: number) => {
    setLoadingThumbs(true);
    try {
      const pdfjs = getPdfJs();
      const jsDoc = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      const count = Math.min(jsDoc.numPages, limit);
      const next: Record<number, string> = {};
      for (let i = 1; i <= count; i++) {
        const p = await jsDoc.getPage(i);
        const base = p.getViewport({ scale: 1 });
        const scale = Math.min(0.42, 160 / base.width);
        const vp = p.getViewport({ scale });
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.floor(vp.width));
        cv.height = Math.max(1, Math.floor(vp.height));
        const ctx = cv.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        await p.render({ canvasContext: ctx, viewport: vp, canvas: cv }).promise;
        next[i - 1] = cv.toDataURL('image/jpeg', 0.72);
      }
      setThumbs(next);
    } catch {
      // Fallback gracefully if PDF fails thumbnail render
    } finally {
      setLoadingThumbs(false);
    }
  }, []);

  const syncRangeFromCards = (nextCards: PageCard[]) => {
    const sel = nextCards.filter((c) => c.selected).map((c) => c.origIndex + 1);
    setRange(indicesToRange(sel));
  };

  const onFiles = async (incoming: File[]) => {
    setFiles(incoming);
    setStatus('');
    setThumbs({});
    setThumbLimit(36);
    if (incoming[0]) {
      const buf = await incoming[0].arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const total = doc.getPageCount();
      setPageCount(total);
      const initial: PageCard[] = Array.from({ length: total }, (_, i) => ({
        uid: `p-${i}-${Date.now()}`,
        origIndex: i,
        rotation: 0,
        selected: preset !== 'pdf-delete-blank',
      }));
      setCards(initial);
      setRange(preset === 'pdf-delete-blank' ? '' : total > 1 ? `1-${total}` : '1');
      void renderThumbnails(buf, 36);
    }
  };

  // Keep range input synced when user types custom range
  const handleRangeChange = (val: string) => {
    setRange(val);
    const idxs = new Set(parsePages(val, pageCount));
    setCards((prev) => prev.map((c) => ({ ...c, selected: idxs.has(c.origIndex) })));
  };

  const selectQuick = (kind: 'all' | 'none' | 'odd' | 'even' | 'invert') => {
    setCards((prev) => {
      const next = prev.map((c, idx) => {
        const pos = idx + 1;
        if (kind === 'all') return { ...c, selected: true };
        if (kind === 'none') return { ...c, selected: false };
        if (kind === 'odd') return { ...c, selected: pos % 2 === 1 };
        if (kind === 'even') return { ...c, selected: pos % 2 === 0 };
        return { ...c, selected: !c.selected };
      });
      syncRangeFromCards(next);
      return next;
    });
  };

  const toggleCard = (uid: string) => {
    setCards((prev) => {
      const next = prev.map((c) => (c.uid === uid ? { ...c, selected: !c.selected } : c));
      syncRangeFromCards(next);
      return next;
    });
  };

  const moveCard = (idx: number, delta: -1 | 1) => {
    setCards((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      syncRangeFromCards(copy);
      return copy;
    });
  };

  const rotateCard = (uid: string, deg = 90) => {
    setCards((prev) => prev.map((c) => (c.uid === uid ? { ...c, rotation: (c.rotation + deg) % 360 } : c)));
  };

  const rotateAllSelected = (deg: number) => {
    setCards((prev) => prev.map((c) => (c.selected ? { ...c, rotation: (c.rotation + deg) % 360 } : c)));
  };

  const duplicateCard = (idx: number) => {
    setCards((prev) => {
      const c = prev[idx];
      const copy = [...prev];
      copy.splice(idx + 1, 0, { ...c, uid: `dup-${c.origIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` });
      syncRangeFromCards(copy);
      return copy;
    });
  };

  const removeCard = (uid: string) => {
    setCards((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((c) => c.uid !== uid);
      syncRangeFromCards(next);
      return next;
    });
  };

  const reverseCards = () => {
    setCards((prev) => {
      const next = [...prev].reverse();
      syncRangeFromCards(next);
      return next;
    });
  };

  const resetCards = () => {
    const initial: PageCard[] = Array.from({ length: pageCount }, (_, i) => ({
      uid: `p-${i}-${Date.now()}`,
      origIndex: i,
      rotation: 0,
      selected: preset !== 'pdf-delete-blank',
    }));
    setCards(initial);
    setRange(preset === 'pdf-delete-blank' ? '' : pageCount > 1 ? `1-${pageCount}` : '1');
  };

  useEffect(() => {
    if (preset === 'pdf-delete-blank' && cards.length > 0 && cards.every((c) => c.selected)) {
      setCards((prev) => prev.map((c) => ({ ...c, selected: false })));
      setRange('');
    }
  }, [preset]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setStatus('');
    try {
      const buf = await files[0].arrayBuffer();
      const src = await PDFDocument.load(buf, { ignoreEncryption: true });
      const total = src.getPageCount();
      const out = await PDFDocument.create();

      if (preset === 'pdf-interleave' && files.length >= 2) {
        const src2 = await PDFDocument.load(await files[1].arrayBuffer(), { ignoreEncryption: true });
        const maxLen = Math.max(src.getPageCount(), src2.getPageCount());
        for (let i = 0; i < maxLen; i++) {
          if (i < src.getPageCount()) {
            const [p] = await out.copyPages(src, [i]);
            out.addPage(p);
          }
          if (i < src2.getPageCount()) {
            const [p] = await out.copyPages(src2, [i]);
            out.addPage(p);
          }
        }
      } else if (preset === 'pdf-reverse') {
        const list = [...cards].reverse();
        for (const item of list) {
          const [p] = await out.copyPages(src, [item.origIndex]);
          if (item.rotation) p.setRotation(degrees((p.getRotation().angle + item.rotation) % 360));
          out.addPage(p);
        }
      } else if (preset === 'pdf-extract-odd-even') {
        const idxs = Array.from({ length: total }, (_, i) => i).filter((i) => (oddEven === 'odd' ? (i + 1) % 2 === 1 : (i + 1) % 2 === 0));
        const copied = await out.copyPages(src, idxs);
        copied.forEach((p) => out.addPage(p));
      } else if (preset === 'pdf-rotate') {
        const anyIndividualRot = cards.some((c) => c.rotation !== 0);
        for (const item of cards) {
          const [p] = await out.copyPages(src, [item.origIndex]);
          const delta = anyIndividualRot ? item.rotation : item.selected ? rotAngle : 0;
          if (delta) p.setRotation(degrees((p.getRotation().angle + delta) % 360));
          out.addPage(p);
        }
      } else if (preset === 'pdf-flatten') {
        try { src.getForm().flatten(); } catch { /* ignore if no form */ }
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      } else if (preset === 'pdf-delete-blank') {
        if (deleteMode === 'range') {
          const keep = cards.filter((c) => !c.selected);
          if (keep.length === 0) {
            setStatus('Cannot delete all pages — keep at least 1 page unselected.');
            return;
          }
          for (const item of keep) {
            const [p] = await out.copyPages(src, [item.origIndex]);
            if (item.rotation) p.setRotation(degrees((p.getRotation().angle + item.rotation) % 360));
            out.addPage(p);
          }
          setStatus(`Removed ${cards.length - keep.length} page(s); kept ${keep.length} page(s)`);
        } else {
          const pdfjs = getPdfJs();
          const jsDoc = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
          const keep: number[] = [];
          for (let i = 1; i <= jsDoc.numPages; i++) {
            const p = await jsDoc.getPage(i);
            const vp = p.getViewport({ scale: 0.25 });
            const cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.floor(vp.width));
            cv.height = Math.max(1, Math.floor(vp.height));
            const ctx = cv.getContext('2d')!;
            await p.render({ canvasContext: ctx, viewport: vp, canvas: cv }).promise;
            const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
            let nonWhite = 0;
            for (let k = 0; k < d.length; k += 16) {
              if (d[k] < 245 || d[k + 1] < 245 || d[k + 2] < 245) nonWhite++;
            }
            if (nonWhite > 8) keep.push(i - 1);
          }
          const indices = keep.length > 0 ? keep : [0];
          const copied = await out.copyPages(src, indices);
          copied.forEach((p) => out.addPage(p));
          setStatus(`Kept ${indices.length} non-blank page(s) out of ${total}`);
        }
      } else if (preset === 'pdf-booklet') {
        const embedded = await out.embedPages(src.getPages());
        const padded = Math.ceil(embedded.length / 4) * 4;
        const order: (number | null)[] = [];
        let lo = 0, hi = padded - 1;
        while (lo < hi) {
          order.push(hi < embedded.length ? hi : null, lo < embedded.length ? lo : null);
          lo++; hi--;
          order.push(lo < embedded.length ? lo : null, hi < embedded.length ? hi : null);
          lo++; hi--;
        }
        const [sheetW, sheetH] = [PageSizes.A4[1], PageSizes.A4[0]];
        for (let i = 0; i < order.length; i += 2) {
          const sheet = out.addPage([sheetW, sheetH]);
          const cellW = sheetW / 2;
          for (let j = 0; j < 2; j++) {
            const pgIdx = order[i + j];
            if (pgIdx === null || pgIdx === undefined) continue;
            const ep = embedded[pgIdx];
            const scale = Math.min((cellW - 20) / ep.width, (sheetH - 20) / ep.height);
            const dw = ep.width * scale, dh = ep.height * scale;
            sheet.drawPage(ep, { x: j * cellW + (cellW - dw) / 2, y: (sheetH - dh) / 2, width: dw, height: dh });
          }
        }
      } else if (preset === 'pdf-n-up' || preset === 'pdf-layout') {
        const embedded = await out.embedPages(src.getPages());
        const cols = 2;
        const rows = nUp === 4 ? 2 : 1;
        const perSheet = cols * rows;
        const [sheetW, sheetH] = nUp === 2 ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
        for (let i = 0; i < embedded.length; i += perSheet) {
          const sheet = out.addPage([sheetW, sheetH]);
          const cellW = sheetW / cols;
          const cellH = sheetH / rows;
          for (let j = 0; j < perSheet && i + j < embedded.length; j++) {
            const ep = embedded[i + j];
            const scale = Math.min((cellW - 20) / ep.width, (cellH - 20) / ep.height);
            const c = j % cols;
            const r = Math.floor(j / cols);
            const dw = ep.width * scale;
            const dh = ep.height * scale;
            const x = c * cellW + (cellW - dw) / 2;
            const y = sheetH - (r + 1) * cellH + (cellH - dh) / 2;
            sheet.drawPage(ep, { x, y, width: dw, height: dh });
          }
        }
      } else if (preset === 'pdf-resize' || preset === 'pdf-margins') {
        const embedded = await out.embedPages(src.getPages());
        const target = PageSizes[paperSize];
        for (const ep of embedded) {
          const w = preset === 'pdf-margins' ? ep.width + marginPt * 2 : target[0];
          const h = preset === 'pdf-margins' ? ep.height + marginPt * 2 : target[1];
          const page = out.addPage([w, h]);
          if (preset === 'pdf-margins') {
            page.drawPage(ep, { x: marginPt, y: marginPt, width: ep.width, height: ep.height });
          } else {
            const scale = Math.min(w / ep.width, h / ep.height);
            const dw = ep.width * scale, dh = ep.height * scale;
            page.drawPage(ep, { x: (w - dw) / 2, y: (h - dh) / 2, width: dw, height: dh });
          }
        }
      } else {
        // extract, reorder, duplicate, organizer — respect visual card order, selection & per-page rotation!
        const selectedCards = preset === 'pdf-reorder' || preset === 'pdf-organizer'
          ? cards
          : cards.filter((c) => c.selected);
        const list = selectedCards.length > 0 ? selectedCards : cards;
        const expanded = preset === 'pdf-duplicate' ? list.flatMap((c) => [c, c]) : list;
        for (const item of expanded) {
          const [p] = await out.copyPages(src, [item.origIndex]);
          if (item.rotation) p.setRotation(degrees((p.getRotation().angle + item.rotation) % 360));
          out.addPage(p);
        }
      }

      const bytes = await out.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }),
        `${files[0].name.replace(/\.pdf$/i, '')}-${preset}.pdf`
      );
      setStatus(`Exported ${out.getPageCount()} page(s) (${formatBytes(bytes.byteLength)})`);
    } finally {
      setLoading(false);
    }
  };

  const selectedCount = cards.filter((c) => c.selected).length;

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Layers}
      gradient="from-orange-500 to-amber-600 shadow-orange-200"
      actions={
        files.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {isVisualSelectMode && (
              <button onClick={resetCards} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <RefreshCw size={13} /> Reset Pages
              </button>
            )}
            <button
              onClick={run}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 text-white text-xs font-bold shadow-md disabled:opacity-60"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              Process &amp; Download PDF
            </button>
          </div>
        )
      }
    >
      {files.length === 0 ? (
        <FileDropArea
          accept=".pdf,application/pdf"
          multiple={preset === 'pdf-interleave'}
          onFiles={onFiles}
          title={preset === 'pdf-interleave' ? 'Drop 2 PDFs to interleave alternating pages' : 'Drop a PDF file for visual page organizer'}
          hint="Live page thumbnails render locally — click, reorder, rotate, duplicate, or delete pages effortlessly"
          badges={['PDF', 'VISUAL THUMBNAILS']}
        />
      ) : (
        <div className="space-y-4">
          {/* Top Control Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-slate-800 dark:text-slate-100">{files.map((f) => f.name).join(' + ')}</span>
                <span className="px-2 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 font-bold text-[11px]">
                  {cards.length} pages in canvas · {selectedCount} selected
                </span>
                {loadingThumbs && (
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Loader2 size={12} className="animate-spin" /> Rendering previews…
                  </span>
                )}
              </div>
              <button onClick={() => setFiles([])} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                Change PDF
              </button>
            </div>

            {(['pdf-extract', 'pdf-reorder', 'pdf-duplicate', 'pdf-organizer'].includes(preset) || (preset === 'pdf-delete-blank' && deleteMode === 'range')) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                  {preset === 'pdf-delete-blank' ? 'Pages Marked for Removal (click thumbnails or type e.g. 2, 4-5)' : <>Page Range Sync (click thumbnails or type e.g. <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">1-3, 5</code>)</>}
                  <input
                    type="text"
                    value={range}
                    onChange={(e) => handleRangeChange(e.target.value)}
                    placeholder="e.g. 1-3, 5, 8"
                    className="mt-1 w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono"
                  />
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'none', 'odd', 'even', 'invert'] as const).map((k) => (
                    <button
                      key={k}
                      onClick={() => selectQuick(k)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-orange-50 text-[11px] font-bold capitalize text-slate-700 dark:text-slate-300"
                    >
                      {k}
                    </button>
                  ))}
                  <button
                    onClick={reverseCards}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-orange-50 text-[11px] font-bold text-slate-700 dark:text-slate-300"
                  >
                    <ArrowLeftRight size={11} /> Reverse
                  </button>
                </div>
              </div>
            )}

            {preset === 'pdf-delete-blank' && (
              <div className="flex flex-wrap gap-2">
                {([['range', 'Select Pages to Remove'], ['blank', 'Auto-Detect Blank Pages']] as const).map(([m, lbl]) => (
                  <button
                    key={m}
                    onClick={() => setDeleteMode(m)}
                    className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold ${
                      deleteMode === m ? 'bg-orange-600 border-orange-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {preset === 'pdf-rotate' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Rotate Selected:</span>
                {([90, 180, 270] as const).map((deg) => (
                  <button
                    key={deg}
                    onClick={() => { setRotAngle(deg); rotateAllSelected(deg); }}
                    className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold ${
                      rotAngle === deg ? 'bg-orange-600 border-orange-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    +{deg}°
                  </button>
                ))}
                <button onClick={() => selectQuick('all')} className="ml-auto text-xs font-semibold text-indigo-600 hover:underline">Select All</button>
              </div>
            )}

            {preset === 'pdf-extract-odd-even' && (
              <div className="flex gap-2">
                {(['odd', 'even'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setOddEven(m)}
                    className={`px-4 py-2 rounded-xl border text-xs font-bold capitalize ${
                      oddEven === m ? 'bg-orange-600 border-orange-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m} Pages Only
                  </button>
                ))}
              </div>
            )}

            {(preset === 'pdf-n-up' || preset === 'pdf-layout') && (
              <div className="flex gap-2">
                {([2, 4] as const).map((n) => (
                  <button
                    key={n}
                    onClick={() => setNUp(n)}
                    className={`px-4 py-2 rounded-xl border text-xs font-bold ${
                      nUp === n ? 'bg-orange-600 border-orange-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {n}-Up per Sheet
                  </button>
                ))}
              </div>
            )}

            {preset === 'pdf-resize' && (
              <div className="flex gap-2">
                {(['A4', 'Letter', 'Legal'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setPaperSize(s)}
                    className={`px-4 py-2 rounded-xl border text-xs font-bold ${
                      paperSize === s ? 'bg-orange-600 border-orange-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {preset === 'pdf-margins' && (
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block max-w-md">
                Margin Size ({marginPt} pt)
                <input type="range" min={10} max={120} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value))} className="mt-1 w-full accent-orange-600" />
              </label>
            )}

            {status && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{status}</p>}
          </div>

          {/* Visual Thumbnail Grid */}
          {cards.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Visual Page Grid{' '}
                  <span className="font-normal text-slate-400">
                    ({preset === 'pdf-delete-blank' ? 'click pages to mark for removal' : 'click to select, use icons to reorder / rotate / duplicate / delete'})
                  </span>
                </p>
                {pageCount > thumbLimit && (
                  <button
                    onClick={async () => {
                      const nextLim = pageCount;
                      setThumbLimit(nextLim);
                      if (files[0]) void renderThumbnails(await files[0].arrayBuffer(), nextLim);
                    }}
                    className="text-xs font-bold text-orange-600 hover:underline"
                  >
                    Render all {pageCount} thumbnails
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {cards.map((card, idx) => {
                  const thumb = thumbs[card.origIndex];
                  const isDeleteTarget = preset === 'pdf-delete-blank' && card.selected;
                  return (
                    <div
                      key={card.uid}
                      className={`group rounded-xl border-2 p-2 flex flex-col transition-all ${
                        isDeleteTarget
                          ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                          : card.selected
                            ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/20 shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleCard(card.uid)}
                        className="relative aspect-[3/4] w-full rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center mb-2"
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={`Page ${card.origIndex + 1}`}
                            style={{ transform: `rotate(${card.rotation}deg)` }}
                            className="max-w-full max-h-full object-contain transition-transform duration-200"
                          />
                        ) : (
                          <span className="text-xs font-mono font-bold text-slate-400">P.{card.origIndex + 1}</span>
                        )}

                        <span
                          className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                            isDeleteTarget
                              ? 'bg-rose-600 text-white'
                              : card.selected
                                ? 'bg-orange-600 text-white'
                                : 'bg-slate-800/75 text-white'
                          }`}
                        >
                          {card.origIndex + 1}
                        </span>

                        {card.selected && (
                          <span className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-white ${isDeleteTarget ? 'bg-rose-600' : 'bg-orange-600'}`}>
                            {isDeleteTarget ? '×' : <Check size={10} />}
                          </span>
                        )}
                        {card.rotation > 0 && (
                          <span className="absolute bottom-1 right-1 px-1 rounded bg-slate-900/75 text-white text-[9px] font-mono">
                            {card.rotation}°
                          </span>
                        )}
                      </button>

                      {/* Per-page micro toolbar */}
                      <div className="flex items-center justify-between gap-0.5 text-slate-500 dark:text-slate-400">
                        <button
                          type="button"
                          onClick={() => moveCard(idx, -1)}
                          disabled={idx === 0}
                          title="Move left"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                        >
                          <ArrowLeft size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => rotateCard(card.uid, 90)}
                          title="Rotate +90°"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <RotateCw size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateCard(idx)}
                          title="Duplicate page"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCard(card.uid)}
                          disabled={cards.length <= 1}
                          title="Delete page"
                          className="p-1 rounded hover:bg-rose-100 hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCard(idx, 1)}
                          disabled={idx === cards.length - 1}
                          title="Move right"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                        >
                          <ArrowRight size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
};
