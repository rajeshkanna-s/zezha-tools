import React, { useState, useRef, useEffect } from 'react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { FileText, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize, Download, Camera, PenTool } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { downloadBlob, downloadDataUrl } from '../shared/download';
import { getPdfJs } from '@/utils/pdfWorker';

export type PdfViewerPreset = 'pdf-studio' | 'pdf-viewer' | 'pdf-screenshot' | 'pdf-presentation' | 'pdf-annotate' | 'pdf-sign';

const CFG: Record<PdfViewerPreset, { title: string; subtitle: string }> = {
  'pdf-studio': { title: 'PDF Studio', subtitle: 'View, annotate, sign, screenshot, and present PDFs directly in your browser' },
  'pdf-viewer': { title: 'PDF Viewer', subtitle: 'Fast private PDF reader with zoom, page navigation, and zero uploads' },
  'pdf-screenshot': { title: 'PDF Screenshot', subtitle: 'Render any PDF page at crisp high resolution and save as PNG' },
  'pdf-presentation': { title: 'PDF Presentation Mode', subtitle: 'Present PDF slides cleanly in fullscreen with keyboard navigation' },
  'pdf-annotate': { title: 'Annotate PDF', subtitle: 'Click anywhere on a PDF page to add text annotations and export' },
  'pdf-sign': { title: 'Sign PDF', subtitle: 'Draw your handwritten signature and stamp it onto any PDF page' },
};

export const PdfViewerStudio: React.FC<{ preset?: PdfViewerPreset }> = ({ preset = 'pdf-viewer' }) => {
  const cfg = CFG[preset];
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [page, setPage] = useState(1);
  const [scale, setScale] = useState(1.3);
  const [noteText, setNoteText] = useState('Approved');
  const [annotations, setAnnotations] = useState<{ page: number; xPct: number; yPct: number; text?: string; sigData?: string }[]>([]);
  const [sigDataUrl, setSigDataUrl] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const loadPdf = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const buf = await f.arrayBuffer();
    const pdfjs = getPdfJs();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
    setFile(f);
    setPdfBytes(buf);
    setPageCount(doc.numPages);
    setPage(1);
    setAnnotations([]);
  };

  useEffect(() => {
    if (!pdfBytes || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      const pdfjs = getPdfJs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(pdfBytes.slice(0)) }).promise;
      const p = await doc.getPage(page);
      const vp = p.getViewport({ scale });
      const cv = canvasRef.current!;
      cv.width = vp.width;
      cv.height = vp.height;
      const ctx = cv.getContext('2d')!;
      await p.render({ canvasContext: ctx, viewport: vp, canvas: cv }).promise;
      if (cancelled) return;
    })();
    return () => { cancelled = true; };
  }, [pdfBytes, page, scale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!pdfBytes) return;
      if (e.key === 'ArrowRight') setPage((p) => Math.min(pageCount, p + 1));
      if (e.key === 'ArrowLeft') setPage((p) => Math.max(1, p - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdfBytes, pageCount]);

  const captureScreenshot = () => {
    if (!canvasRef.current || !file) return;
    downloadDataUrl(canvasRef.current.toDataURL('image/png'), `${file.name.replace(/\.pdf$/i, '')}-page-${page}.png`);
  };

  const saveAnnotatedPdf = async () => {
    if (!pdfBytes || !file) return;
    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();

    for (const ann of annotations) {
      const target = pages[ann.page - 1];
      if (!target) continue;
      const { width, height } = target.getSize();
      const x = ann.xPct * width;
      const y = height - ann.yPct * height;
      if (ann.sigData) {
        const bytes = await (await fetch(ann.sigData)).arrayBuffer();
        const img = await doc.embedPng(bytes);
        target.drawImage(img, { x: Math.max(10, x - 60), y: Math.max(10, y - 22), width: 120, height: 44 });
      } else if (ann.text) {
        target.drawText(ann.text, { x, y, size: 14, font, color: rgb(0.15, 0.25, 0.8) });
      }
    }
    const out = await doc.save();
    downloadBlob(new Blob([new Uint8Array(out).buffer], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-signed.pdf`);
  };

  const saveSig = () => {
    if (!sigCanvasRef.current) return;
    setSigDataUrl(sigCanvasRef.current.toDataURL('image/png'));
  };

  const clearSig = () => {
    const cv = sigCanvasRef.current;
    if (!cv) return;
    cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
    setSigDataUrl('');
  };

  const placeOnPage = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (preset !== 'pdf-annotate' && preset !== 'pdf-sign' && preset !== 'pdf-studio') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    if (preset === 'pdf-sign' && sigDataUrl) {
      setAnnotations((prev) => [...prev, { page, xPct, yPct, sigData: sigDataUrl }]);
    } else if (noteText.trim()) {
      setAnnotations((prev) => [...prev, { page, xPct, yPct, text: noteText.trim() }]);
    }
  };

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={preset === 'pdf-sign' ? PenTool : FileText} gradient="from-orange-500 to-rose-600 shadow-orange-200">
      {!file ? (
        <FileDropArea accept=".pdf,application/pdf" onFiles={loadPdf} title="Drop a PDF document" badges={['PDF']} />
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-sm flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="p-2 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft size={15} /></button>
              <span className="text-xs font-bold text-slate-700 px-2">Page {page} / {pageCount}</span>
              <button onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={page >= pageCount} className="p-2 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight size={15} /></button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setScale((s) => Math.max(0.5, +(s - 0.2).toFixed(1)))} className="p-2 rounded-lg border border-slate-200"><ZoomOut size={15} /></button>
              <span className="text-xs font-semibold text-slate-600">{Math.round(scale * 100)}%</span>
              <button onClick={() => setScale((s) => Math.min(3, +(s + 0.2).toFixed(1)))} className="p-2 rounded-lg border border-slate-200"><ZoomIn size={15} /></button>
              <button onClick={() => stageRef.current?.requestFullscreen?.()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"><Maximize size={13} /> Present</button>
              <button onClick={captureScreenshot} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"><Camera size={13} /> Screenshot</button>
              {annotations.length > 0 && (
                <button onClick={saveAnnotatedPdf} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"><Download size={13} /> Export PDF</button>
              )}
            </div>
          </div>

          {(preset === 'pdf-annotate' || preset === 'pdf-studio') && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-sm flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-slate-600">Click page to stamp text:</span>
              <input type="text" value={noteText} onChange={(e) => setNoteText(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs flex-1 min-w-[160px]" />
              <span className="text-[11px] text-slate-400">{annotations.length} item(s) added</span>
            </div>
          )}

          {(preset === 'pdf-sign' || preset === 'pdf-studio') && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row items-center gap-4">
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1.5">Draw Signature (then click on PDF page)</p>
                <canvas
                  ref={sigCanvasRef}
                  width={260}
                  height={90}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setIsDrawing(true);
                    const r = e.currentTarget.getBoundingClientRect();
                    const ctx = e.currentTarget.getContext('2d')!;
                    ctx.beginPath();
                    ctx.lineWidth = 2.5;
                    ctx.strokeStyle = '#1e1b4b';
                    ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawing) return;
                    const r = e.currentTarget.getBoundingClientRect();
                    const ctx = e.currentTarget.getContext('2d')!;
                    ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
                    ctx.stroke();
                  }}
                  onPointerUp={() => { setIsDrawing(false); saveSig(); }}
                  onPointerCancel={() => { if (isDrawing) { setIsDrawing(false); saveSig(); } }}
                  className="border border-slate-300 rounded-xl bg-slate-50 cursor-crosshair touch-none"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={saveSig} className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold">Use Signature</button>
                <button onClick={clearSig} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Clear</button>
              </div>
            </div>
          )}

          <div ref={stageRef} className="bg-slate-200/60 rounded-2xl p-3 sm:p-5 overflow-auto flex justify-center min-h-[360px]">
            <div className="relative inline-block shadow-xl bg-white">
              <canvas ref={canvasRef} onClick={placeOnPage} className="block max-w-full cursor-crosshair" />
              {annotations.filter((a) => a.page === page).map((a, i) => (
                <div key={i} style={{ left: `${a.xPct * 100}%`, top: `${a.yPct * 100}%` }} className="absolute -translate-y-1/2 pointer-events-none">
                  {a.sigData ? <img src={a.sigData} alt="Sig" className="h-9" /> : <span className="text-xs font-bold text-indigo-700 bg-white/80 px-1 rounded">{a.text}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
