import React, { useState } from 'react';
import { PDFDocument, degrees, PageSizes } from 'pdf-lib';
import { Layers, Download, Loader2 } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { downloadBlob } from '../shared/download';
import { getPdfJs } from '@/utils/pdfWorker';

export type PdfOpsPreset =
  | 'pdf-extract' | 'pdf-reorder' | 'pdf-rotate' | 'pdf-duplicate' | 'pdf-reverse'
  | 'pdf-organizer' | 'pdf-delete-blank' | 'pdf-extract-odd-even' | 'pdf-flatten'
  | 'pdf-layout' | 'pdf-n-up' | 'pdf-booklet' | 'pdf-resize' | 'pdf-margins' | 'pdf-interleave';

const CFG: Record<PdfOpsPreset, { title: string; subtitle: string }> = {
  'pdf-extract': { title: 'Extract PDF Pages', subtitle: 'Extract specific page ranges (e.g. 1-3, 5) into a new PDF' },
  'pdf-reorder': { title: 'Reorder PDF Pages', subtitle: 'Rearrange page numbers in any custom order' },
  'pdf-rotate': { title: 'Rotate PDF Pages', subtitle: 'Rotate all or selected PDF pages by 90°, 180°, or 270°' },
  'pdf-duplicate': { title: 'Duplicate PDF Pages', subtitle: 'Repeat specific PDF pages or clone entire pages in sequence' },
  'pdf-reverse': { title: 'Reverse PDF Pages', subtitle: 'Flip PDF page order from last page to first page instantly' },
  'pdf-organizer': { title: 'PDF Page Organizer', subtitle: 'Extract, reorder, duplicate, or reverse PDF pages cleanly' },
  'pdf-delete-blank': { title: 'Remove Pages by Range', subtitle: 'Delete specific page ranges (e.g. 2-4, 6) or auto-remove blank pages' },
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

export const PdfTransformOpsStudio: React.FC<{ preset?: PdfOpsPreset }> = ({ preset = 'pdf-extract' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [range, setRange] = useState('1-3');
  const [rotAngle, setRotAngle] = useState<90 | 180 | 270>(90);
  const [oddEven, setOddEven] = useState<'odd' | 'even'>('odd');
  const [nUp, setNUp] = useState<2 | 4>(2);
  const [paperSize, setPaperSize] = useState<'A4' | 'Letter' | 'Legal'>('A4');
  const [marginPt, setMarginPt] = useState(36);
  const [deleteMode, setDeleteMode] = useState<'range' | 'blank'>('range');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const onFiles = async (incoming: File[]) => {
    setFiles(incoming);
    setStatus('');
    if (incoming[0]) {
      const buf = await incoming[0].arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setPageCount(doc.getPageCount());
      setRange(doc.getPageCount() > 1 ? `1-${doc.getPageCount()}` : '1');
    }
  };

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
        const idxs = Array.from({ length: total }, (_, i) => total - 1 - i);
        const copied = await out.copyPages(src, idxs);
        copied.forEach((p) => out.addPage(p));
      } else if (preset === 'pdf-extract-odd-even') {
        const idxs = Array.from({ length: total }, (_, i) => i).filter((i) => (oddEven === 'odd' ? (i + 1) % 2 === 1 : (i + 1) % 2 === 0));
        const copied = await out.copyPages(src, idxs);
        copied.forEach((p) => out.addPage(p));
      } else if (preset === 'pdf-rotate') {
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => {
          p.setRotation(degrees((p.getRotation().angle + rotAngle) % 360));
          out.addPage(p);
        });
      } else if (preset === 'pdf-flatten') {
        try { src.getForm().flatten(); } catch { /* ignore if no form */ }
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      } else if (preset === 'pdf-delete-blank') {
        if (deleteMode === 'range') {
          const toDelete = new Set(parsePages(range, total));
          const keep = src.getPageIndices().filter((idx) => !toDelete.has(idx));
          if (keep.length === 0) {
            setStatus('Cannot delete all pages — adjust range.');
            return;
          }
          const copied = await out.copyPages(src, keep);
          copied.forEach((p) => out.addPage(p));
          setStatus(`Removed ${toDelete.size} page(s); kept ${keep.length} page(s)`);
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
        const cols = nUp === 4 ? 2 : 2;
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
        // extract, reorder, duplicate, organizer
        const idxs = parsePages(range, total);
        const finalIdxs = preset === 'pdf-duplicate' ? idxs.flatMap((x) => [x, x]) : idxs;
        const copied = await out.copyPages(src, finalIdxs.length ? finalIdxs : src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }

      const bytes = await out.save();
      downloadBlob(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }), `${files[0].name.replace(/\.pdf$/i, '')}-${preset}.pdf`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={Layers} gradient="from-orange-500 to-amber-600 shadow-orange-200">
      <FileDropArea
        accept=".pdf,application/pdf"
        multiple={preset === 'pdf-interleave'}
        onFiles={onFiles}
        title={preset === 'pdf-interleave' ? 'Drop 2 PDFs to interleave alternating pages' : 'Drop a PDF file'}
        badges={['PDF']}
      />

      {files.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="text-xs font-bold text-slate-600">
            Loaded: <span className="text-slate-900">{files.map((f) => f.name).join(' + ')}</span> ({pageCount} pages)
          </div>

          {(['pdf-extract', 'pdf-reorder', 'pdf-duplicate', 'pdf-organizer'].includes(preset) || (preset === 'pdf-delete-blank' && deleteMode === 'range')) && (
            <label className="text-xs font-semibold text-slate-600 block">
              {preset === 'pdf-delete-blank' ? 'Pages to Remove (e.g. 2, 4-5)' : <>Page Sequence / Ranges (e.g. <code className="bg-slate-100 px-1 rounded">3, 1-2, 5</code>)</>}
              <input type="text" value={range} onChange={(e) => setRange(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono" />
            </label>
          )}

          {preset === 'pdf-delete-blank' && (
            <div className="flex flex-wrap gap-2">
              {([['range', 'Remove by Range'], ['blank', 'Auto-Detect Blank Pages']] as const).map(([m, lbl]) => (
                <button key={m} onClick={() => setDeleteMode(m)} className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold ${deleteMode === m ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {preset === 'pdf-rotate' && (
            <div className="flex gap-2">
              {([90, 180, 270] as const).map((deg) => (
                <button key={deg} onClick={() => setRotAngle(deg)} className={`px-4 py-2 rounded-xl border text-xs font-bold ${rotAngle === deg ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                  Rotate {deg}°
                </button>
              ))}
            </div>
          )}

          {preset === 'pdf-extract-odd-even' && (
            <div className="flex gap-2">
              {(['odd', 'even'] as const).map((m) => (
                <button key={m} onClick={() => setOddEven(m)} className={`px-4 py-2 rounded-xl border text-xs font-bold capitalize ${oddEven === m ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                  {m} Pages Only
                </button>
              ))}
            </div>
          )}

          {(preset === 'pdf-n-up' || preset === 'pdf-layout') && (
            <div className="flex gap-2">
              {([2, 4] as const).map((n) => (
                <button key={n} onClick={() => setNUp(n)} className={`px-4 py-2 rounded-xl border text-xs font-bold ${nUp === n ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                  {n}-Up per Sheet
                </button>
              ))}
            </div>
          )}

          {preset === 'pdf-resize' && (
            <div className="flex gap-2">
              {(['A4', 'Letter', 'Legal'] as const).map((s) => (
                <button key={s} onClick={() => setPaperSize(s)} className={`px-4 py-2 rounded-xl border text-xs font-bold ${paperSize === s ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {preset === 'pdf-margins' && (
            <label className="text-xs font-semibold text-slate-600 block">
              Margin Size ({marginPt} pt)
              <input type="range" min={10} max={120} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </label>
          )}

          {status && <p className="text-xs font-semibold text-emerald-600">{status}</p>}

          <button onClick={run} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Process &amp; Download PDF
          </button>
        </div>
      )}
    </ToolShell>
  );
};
