import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import {
  Stamp, Download, Loader2, ChevronLeft, ChevronRight, Trash2, Undo2, Square, Layers
} from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { downloadBlob, formatBytes } from '../shared/download';
import { getPdfJs } from '@/utils/pdfWorker';

export type PdfStampPreset = 'pdf-watermark' | 'pdf-page-numbers' | 'pdf-header-footer' | 'pdf-add-date' | 'pdf-bates' | 'pdf-redact';

type Position6 = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

interface RedactRect {
  id: string;
  page: number | 'all'; // 1-indexed page or 'all'
  nx: number; // 0..1 from left
  ny: number; // 0..1 from top
  nw: number; // 0..1 width
  nh: number; // 0..1 height
  color: string;
}

const CFG: Record<PdfStampPreset, { title: string; subtitle: string }> = {
  'pdf-watermark': { title: 'Watermark PDF', subtitle: 'Preview & stamp custom text watermarks (single or tiled) across every page' },
  'pdf-page-numbers': { title: 'Add PDF Page Numbers', subtitle: 'Insert formatted page numbers in any corner or center with live page preview' },
  'pdf-header-footer': { title: 'PDF Header & Footer', subtitle: 'Add aligned top headers, bottom footers & optional divider rules across a PDF' },
  'pdf-add-date': { title: 'Add Date Stamp to PDF', subtitle: 'Stamp formatted dates onto any PDF corner with live visual positioning' },
  'pdf-bates': { title: 'Bates Numbering PDF', subtitle: 'Apply sequential legal Bates numbers (e.g. CASE-0001) with live per-page preview' },
  'pdf-redact': { title: 'Redact PDF Visually', subtitle: 'Click & drag directly on any PDF page to draw permanent redaction boxes' },
};

function hexToRgb01(hex: string) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(n)) return rgb(0.15, 0.15, 0.2);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function formatDatePreset(kind: string): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  if (kind === 'iso') return `${yyyy}-${mm}-${dd}`;
  if (kind === 'dmy') return `${dd}/${mm}/${yyyy}`;
  if (kind === 'mdy') return `${mm}/${dd}/${yyyy}`;
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export const PdfStampRedactStudio: React.FC<{ preset?: PdfStampPreset }> = ({ preset = 'pdf-watermark' }) => {
  const cfg = CFG[preset];
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSizePt, setPageSizePt] = useState<{ w: number; h: number }>({ w: 612, h: 792 });
  const [renderingPage, setRenderingPage] = useState(false);

  // Stamp options
  const [text, setText] = useState(
    preset === 'pdf-bates' ? 'CASE-' : preset === 'pdf-add-date' ? formatDatePreset('iso') : 'CONFIDENTIAL'
  );
  const [batesSuffix, setBatesSuffix] = useState('');
  const [batesPad, setBatesPad] = useState(4);
  const [batesStart, setBatesStart] = useState(1);
  const [footerText, setFooterText] = useState('Zezha Tools — Client-Side Confidential');
  const [headerAlign, setHeaderAlign] = useState<'left' | 'center' | 'right'>('left');
  const [showRule, setShowRule] = useState(true);

  const [opacity, setOpacity] = useState(0.24);
  const [angle, setAngle] = useState(35);
  const [fontSize, setFontSize] = useState(preset === 'pdf-watermark' ? 48 : 11);
  const [stampColor, setStampColor] = useState(preset === 'pdf-watermark' ? '#4f46e5' : '#1e293b');
  const [tiled, setTiled] = useState(false);

  const [position, setPosition] = useState<Position6>(
    preset === 'pdf-add-date' ? 'top-right' : preset === 'pdf-bates' ? 'bottom-right' : 'bottom-center'
  );
  const [numFormat, setNumFormat] = useState<'page-of' | 'slash' | 'plain' | 'dash'>('page-of');
  const [startNum, setStartNum] = useState(1);

  // Visual redaction state
  const [redactions, setRedactions] = useState<RedactRect[]>([]);
  const [redactScope, setRedactScope] = useState<'current' | 'all'>('current');
  const [redactColor, setRedactColor] = useState('#000000');
  const [draftBox, setDraftBox] = useState<{ nx: number; ny: number; nw: number; nh: number } | null>(null);

  const [loading, setLoading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<Awaited<ReturnType<ReturnType<typeof getPdfJs>['getDocument']>['promise']> | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setText(preset === 'pdf-bates' ? 'CASE-' : preset === 'pdf-add-date' ? formatDatePreset('iso') : 'CONFIDENTIAL');
    setFontSize(preset === 'pdf-watermark' ? 48 : 11);
    setStampColor(preset === 'pdf-watermark' ? '#4f46e5' : '#1e293b');
    setPosition(preset === 'pdf-add-date' ? 'top-right' : preset === 'pdf-bates' ? 'bottom-right' : 'bottom-center');
  }, [preset]);

  const loadPdf = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const raw = new Uint8Array(await f.arrayBuffer());
    setFile(f);
    setPdfBytes(raw);
    setRedactions([]);
    setCurrentPage(1);
    try {
      const pdfjs = getPdfJs();
      const doc = await pdfjs.getDocument({ data: raw.slice(0) }).promise;
      pdfDocRef.current = doc;
      setNumPages(doc.numPages);
    } catch {
      pdfDocRef.current = null;
      const libDoc = await PDFDocument.load(raw, { ignoreEncryption: true });
      setNumPages(libDoc.getPageCount());
    }
  };

  const renderPage = useCallback(async (pageNum: number) => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || pageNum < 1 || pageNum > doc.numPages) return;
    setRenderingPage(true);
    try {
      const page = await doc.getPage(pageNum);
      const baseVp = page.getViewport({ scale: 1 });
      setPageSizePt({ w: Math.round(baseVp.width), h: Math.round(baseVp.height) });
      const targetScale = Math.min(1.8, Math.max(0.9, 680 / baseVp.width));
      const vp = page.getViewport({ scale: targetScale });
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    } finally {
      setRenderingPage(false);
    }
  }, []);

  useEffect(() => {
    if (file && numPages > 0) {
      void renderPage(currentPage);
    }
  }, [file, numPages, currentPage, renderPage]);

  // Interactive redaction drawing
  const getNormPt = (e: React.PointerEvent) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    };
  };

  const onStagePointerDown = (e: React.PointerEvent) => {
    if (preset !== 'pdf-redact') return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pt = getNormPt(e);
    dragStartRef.current = pt;
    setDraftBox({ nx: pt.x, ny: pt.y, nw: 0, nh: 0 });
  };

  const onStagePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    const pt = getNormPt(e);
    const sx = dragStartRef.current.x;
    const sy = dragStartRef.current.y;
    setDraftBox({
      nx: Math.min(sx, pt.x),
      ny: Math.min(sy, pt.y),
      nw: Math.abs(pt.x - sx),
      nh: Math.abs(pt.y - sy),
    });
  };

  const onStagePointerUp = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    if (draftBox && draftBox.nw > 0.008 && draftBox.nh > 0.008) {
      setRedactions((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          page: redactScope === 'all' ? 'all' : currentPage,
          nx: draftBox.nx,
          ny: draftBox.ny,
          nw: draftBox.nw,
          nh: draftBox.nh,
          color: redactColor,
        },
      ]);
    }
    setDraftBox(null);
  };

  const formatPageNumberLabel = (idx: number, total: number) => {
    const n = startNum + idx;
    const t = startNum + total - 1;
    if (numFormat === 'slash') return `${n} / ${t}`;
    if (numFormat === 'plain') return `${n}`;
    if (numFormat === 'dash') return `- ${n} -`;
    return `Page ${n} of ${t}`;
  };

  const formatBatesLabel = (idx: number) =>
    `${text}${String(batesStart + idx).padStart(batesPad, '0')}${batesSuffix}`;

  const computePosCoords = (pos: Position6, width: number, height: number, textWidth: number, sz: number) => {
    const padX = 32;
    const padY = 24;
    const x =
      pos.endsWith('left') ? padX
        : pos.endsWith('right') ? Math.max(padX, width - textWidth - padX)
          : Math.max(padX, (width - textWidth) / 2);
    const y = pos.startsWith('top') ? height - padY - sz : padY;
    return { x, y };
  };

  const run = async () => {
    if (!file || !pdfBytes) return;
    setLoading(true);
    try {
      const doc = await PDFDocument.load(pdfBytes.slice(0), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;
      const col = hexToRgb01(stampColor);

      pages.forEach((p, idx) => {
        const { width, height } = p.getSize();
        const pageNum = idx + 1;

        if (preset === 'pdf-watermark') {
          const label = text || 'CONFIDENTIAL';
          if (tiled) {
            const cols = 3;
            const rows = 3;
            const sz = Math.max(14, Math.round(fontSize * 0.65));
            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                p.drawText(label, {
                  x: (c + 0.15) * (width / cols),
                  y: (r + 0.35) * (height / rows),
                  size: sz,
                  font,
                  color: col,
                  opacity,
                  rotate: degrees(angle),
                });
              }
            }
          } else {
            const tw = font.widthOfTextAtSize(label, fontSize);
            const rad = (angle * Math.PI) / 180;
            const cx = width / 2 - (tw / 2) * Math.cos(rad);
            const cy = height / 2 - (tw / 2) * Math.sin(rad);
            p.drawText(label, {
              x: cx,
              y: cy,
              size: fontSize,
              font,
              color: col,
              opacity,
              rotate: degrees(angle),
            });
          }
        } else if (preset === 'pdf-page-numbers') {
          const label = formatPageNumberLabel(idx, total);
          const tw = font.widthOfTextAtSize(label, fontSize);
          const { x, y } = computePosCoords(position, width, height, tw, fontSize);
          p.drawText(label, { x, y, size: fontSize, font, color: col });
        } else if (preset === 'pdf-header-footer') {
          const padX = 36;
          if (text) {
            const tw = font.widthOfTextAtSize(text, fontSize);
            const hx = headerAlign === 'left' ? padX : headerAlign === 'right' ? width - tw - padX : (width - tw) / 2;
            p.drawText(text, { x: hx, y: height - 28, size: fontSize, font, color: col });
            if (showRule) {
              p.drawLine({ start: { x: padX, y: height - 34 }, end: { x: width - padX, y: height - 34 }, thickness: 0.6, color: col, opacity: 0.35 });
            }
          }
          if (footerText) {
            const tw = font.widthOfTextAtSize(footerText, fontSize);
            const fx = headerAlign === 'left' ? padX : headerAlign === 'right' ? width - tw - padX : (width - tw) / 2;
            p.drawText(footerText, { x: fx, y: 20, size: fontSize, font, color: col });
            if (showRule) {
              p.drawLine({ start: { x: padX, y: 34 }, end: { x: width - padX, y: 34 }, thickness: 0.6, color: col, opacity: 0.35 });
            }
          }
        } else if (preset === 'pdf-add-date') {
          const label = text || formatDatePreset('iso');
          const tw = font.widthOfTextAtSize(label, fontSize);
          const { x, y } = computePosCoords(position, width, height, tw, fontSize);
          p.drawText(label, { x, y, size: fontSize, font, color: col });
        } else if (preset === 'pdf-bates') {
          const bates = formatBatesLabel(idx);
          const tw = font.widthOfTextAtSize(bates, fontSize);
          const { x, y } = computePosCoords(position, width, height, tw, fontSize);
          p.drawText(bates, { x, y, size: fontSize, font, color: col });
        } else if (preset === 'pdf-redact') {
          const pageBoxes = redactions.filter((r) => r.page === 'all' || r.page === pageNum);
          for (const box of pageBoxes) {
            p.drawRectangle({
              x: box.nx * width,
              y: height - (box.ny + box.nh) * height,
              width: box.nw * width,
              height: box.nh * height,
              color: hexToRgb01(box.color),
            });
          }
        }
      });

      const bytes = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }),
        `${file.name.replace(/\.pdf$/i, '')}-${preset}.pdf`
      );
    } finally {
      setLoading(false);
    }
  };

  const visibleRedactions = redactions.filter((r) => r.page === 'all' || r.page === currentPage);

  const posAlignStyle = (pos: Position6): React.CSSProperties => ({
    position: 'absolute',
    top: pos.startsWith('top') ? '3.5%' : undefined,
    bottom: pos.startsWith('bottom') ? '3%' : undefined,
    left: pos.endsWith('left') ? '5%' : pos.endsWith('center') ? '50%' : undefined,
    right: pos.endsWith('right') ? '5%' : undefined,
    transform: pos.endsWith('center') ? 'translateX(-50%)' : undefined,
  });

  const activePreviewLabel =
    preset === 'pdf-page-numbers'
      ? formatPageNumberLabel(currentPage - 1, Math.max(1, numPages))
      : preset === 'pdf-bates'
        ? formatBatesLabel(currentPage - 1)
        : text;

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Stamp}
      gradient="from-rose-500 to-orange-600 shadow-rose-200"
      actions={
        file && (
          <button
            onClick={run}
            disabled={loading || (preset === 'pdf-redact' && redactions.length === 0)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 text-white text-xs font-bold shadow-md disabled:opacity-50"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {preset === 'pdf-redact'
              ? `Apply ${redactions.length} Redaction${redactions.length === 1 ? '' : 's'} & Save PDF`
              : 'Apply & Download PDF'}
          </button>
        )
      }
    >
      {!file ? (
        <FileDropArea
          accept=".pdf,application/pdf"
          onFiles={loadPdf}
          title="Drop a PDF file for live visual preview"
          hint="Pages render locally in your browser — click & drag to redact or preview watermarks/numbers live"
          badges={['PDF', 'LIVE PREVIEW']}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Interactive Live PDF Canvas Stage */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-slate-700 dark:text-slate-200 truncate max-w-[190px]">{file.name}</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {pageSizePt.w}×{pageSizePt.h}pt · {formatBytes(file.size)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {renderingPage && <Loader2 size={14} className="animate-spin text-rose-500" />}
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50"
                  title="Previous page"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-2 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Page {currentPage} / {Math.max(1, numPages)}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                  disabled={currentPage >= numPages}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50"
                  title="Next page"
                >
                  <ChevronRight size={14} />
                </button>
                <button onClick={() => setFile(null)} className="ml-2 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                  Change
                </button>
              </div>
            </div>

            {preset === 'pdf-redact' && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200">
                <span className="font-semibold flex items-center gap-1.5">
                  <Square size={13} className="fill-rose-600 text-rose-600" />
                  Click &amp; drag directly on the PDF page below to draw redaction boxes.
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setRedactions((prev) => prev.slice(0, -1))}
                    disabled={redactions.length === 0}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-700 text-[11px] font-bold disabled:opacity-40"
                  >
                    <Undo2 size={11} /> Undo
                  </button>
                  <button
                    onClick={() => setRedactions((prev) => prev.filter((r) => r.page !== currentPage))}
                    disabled={visibleRedactions.length === 0}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-700 text-[11px] font-bold disabled:opacity-40"
                  >
                    <Trash2 size={11} /> Clear Page
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 min-h-[360px] rounded-xl bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-4 overflow-auto">
              <div
                ref={stageRef}
                onPointerDown={onStagePointerDown}
                onPointerMove={onStagePointerMove}
                onPointerUp={onStagePointerUp}
                onPointerCancel={onStagePointerUp}
                className={`relative inline-block shadow-lg rounded-md overflow-hidden bg-white select-none touch-none ${
                  preset === 'pdf-redact' ? 'cursor-crosshair' : ''
                }`}
              >
                <canvas ref={canvasRef} className="block max-w-full max-h-[62vh] w-auto h-auto" />

                {/* Live Stamp Overlays */}
                {preset === 'pdf-watermark' && (
                  <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    {tiled ? (
                      <div className="grid grid-cols-3 grid-rows-3 w-full h-full">
                        {Array.from({ length: 9 }).map((_, i) => (
                          <div key={i} className="flex items-center justify-center">
                            <span
                              className="font-bold whitespace-nowrap"
                              style={{
                                color: stampColor,
                                opacity,
                                fontSize: `${Math.max(10, fontSize * 0.45)}px`,
                                transform: `rotate(${-angle}deg)`,
                              }}
                            >
                              {text || 'CONFIDENTIAL'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span
                          className="font-bold whitespace-nowrap"
                          style={{
                            color: stampColor,
                            opacity,
                            fontSize: `${Math.max(14, fontSize * 0.72)}px`,
                            transform: `rotate(${-angle}deg)`,
                          }}
                        >
                          {text || 'CONFIDENTIAL'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {(preset === 'pdf-page-numbers' || preset === 'pdf-add-date' || preset === 'pdf-bates') && (
                  <div
                    className="pointer-events-none font-bold whitespace-nowrap"
                    style={{
                      ...posAlignStyle(position),
                      color: stampColor,
                      fontSize: `${Math.max(9, fontSize * 0.9)}px`,
                    }}
                  >
                    {activePreviewLabel}
                  </div>
                )}

                {preset === 'pdf-header-footer' && (
                  <div className="absolute inset-0 pointer-events-none">
                    {text && (
                      <div
                        className="absolute top-[3.2%] left-[5.5%] right-[5.5%] font-bold pb-1"
                        style={{
                          textAlign: headerAlign,
                          color: stampColor,
                          fontSize: `${Math.max(9, fontSize * 0.9)}px`,
                          borderBottom: showRule ? `1px solid ${stampColor}55` : undefined,
                        }}
                      >
                        {text}
                      </div>
                    )}
                    {footerText && (
                      <div
                        className="absolute bottom-[2.8%] left-[5.5%] right-[5.5%] font-bold pt-1"
                        style={{
                          textAlign: headerAlign,
                          color: stampColor,
                          fontSize: `${Math.max(9, fontSize * 0.9)}px`,
                          borderTop: showRule ? `1px solid ${stampColor}55` : undefined,
                        }}
                      >
                        {footerText}
                      </div>
                    )}
                  </div>
                )}

                {/* Drawn Redaction Rectangles */}
                {preset === 'pdf-redact' &&
                  visibleRedactions.map((box) => (
                    <div
                      key={box.id}
                      style={{
                        left: `${box.nx * 100}%`,
                        top: `${box.ny * 100}%`,
                        width: `${box.nw * 100}%`,
                        height: `${box.nh * 100}%`,
                        backgroundColor: box.color,
                      }}
                      className="absolute group border border-rose-500/80 shadow-sm"
                    >
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setRedactions((prev) => prev.filter((r) => r.id !== box.id));
                        }}
                        title="Remove redaction box"
                        className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                      >
                        ×
                      </button>
                      {box.page === 'all' && (
                        <span className="absolute bottom-0.5 left-1 text-[8px] font-bold uppercase text-white/80 pointer-events-none">
                          ALL
                        </span>
                      )}
                    </div>
                  ))}

                {/* Active Drag Draft Box */}
                {draftBox && (
                  <div
                    style={{
                      left: `${draftBox.nx * 100}%`,
                      top: `${draftBox.ny * 100}%`,
                      width: `${draftBox.nw * 100}%`,
                      height: `${draftBox.nh * 100}%`,
                      backgroundColor: `${redactColor}cc`,
                    }}
                    className="absolute border-2 border-dashed border-rose-400 pointer-events-none"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Controls Panel */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
            {preset !== 'pdf-page-numbers' && preset !== 'pdf-redact' && (
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                {preset === 'pdf-bates' ? 'Bates Prefix' : preset === 'pdf-header-footer' ? 'Header Text' : preset === 'pdf-add-date' ? 'Date Stamp Text' : 'Watermark Text'}
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs"
                />
              </label>
            )}

            {preset === 'pdf-add-date' && (
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { k: 'iso', l: formatDatePreset('iso') },
                  { k: 'dmy', l: formatDatePreset('dmy') },
                  { k: 'mdy', l: formatDatePreset('mdy') },
                  { k: 'long', l: formatDatePreset('long') },
                ].map((d) => (
                  <button
                    key={d.k}
                    onClick={() => setText(d.l)}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {d.l}
                  </button>
                ))}
              </div>
            )}

            {preset === 'pdf-header-footer' && (
              <>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                  Footer Text
                  <input
                    type="text"
                    value={footerText}
                    onChange={(e) => setFooterText(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs"
                  />
                </label>
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">Alignment</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['left', 'center', 'right'] as const).map((al) => (
                      <button
                        key={al}
                        onClick={() => setHeaderAlign(al)}
                        className={`py-1.5 rounded-lg border text-xs font-bold capitalize ${
                          headerAlign === al ? 'bg-rose-600 border-rose-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {al}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input type="checkbox" checked={showRule} onChange={(e) => setShowRule(e.target.checked)} className="accent-rose-600" />
                  Draw subtle header/footer divider line
                </label>
              </>
            )}

            {preset === 'pdf-watermark' && (
              <>
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  <button onClick={() => setTiled(false)} className={`py-1.5 rounded-lg text-xs font-bold ${!tiled ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-xs' : 'text-slate-500'}`}>
                    Center Single
                  </button>
                  <button onClick={() => setTiled(true)} className={`py-1.5 rounded-lg text-xs font-bold ${tiled ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-xs' : 'text-slate-500'}`}>
                    3×3 Tiled Grid
                  </button>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Opacity</span><span className="font-mono">{Math.round(opacity * 100)}%</span>
                  </div>
                  <input type="range" min={0.05} max={0.9} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-rose-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Rotation Angle</span><span className="font-mono">{angle}°</span>
                  </div>
                  <input type="range" min={-90} max={90} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-rose-600" />
                </div>
              </>
            )}

            {preset === 'pdf-page-numbers' && (
              <>
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">Number Format</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { id: 'page-of', l: 'Page 1 of N' },
                      { id: 'slash', l: '1 / N' },
                      { id: 'plain', l: '1' },
                      { id: 'dash', l: '- 1 -' },
                    ] as const).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setNumFormat(f.id)}
                        className={`py-1.5 rounded-lg border text-xs font-bold ${
                          numFormat === f.id ? 'bg-rose-600 border-rose-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {f.l}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                  Starting Number
                  <input type="number" min={1} value={startNum} onChange={(e) => setStartNum(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono" />
                </label>
              </>
            )}

            {preset === 'pdf-bates' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Start Number
                    <input type="number" min={1} value={batesStart} onChange={(e) => setBatesStart(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-xs font-mono" />
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Zero Digits
                    <input type="number" min={2} max={8} value={batesPad} onChange={(e) => setBatesPad(Math.max(2, Math.min(8, Number(e.target.value) || 4)))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-xs font-mono" />
                  </label>
                </div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                  Optional Suffix
                  <input type="text" value={batesSuffix} onChange={(e) => setBatesSuffix(e.target.value)} placeholder="e.g. -CONF" className="mt-1 w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-xs" />
                </label>
                <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs flex justify-between">
                  <span className="text-slate-500">Page {currentPage} preview:</span>
                  <span className="font-mono font-bold text-rose-600">{formatBatesLabel(currentPage - 1)}</span>
                </div>
              </div>
            )}

            {(preset === 'pdf-page-numbers' || preset === 'pdf-add-date' || preset === 'pdf-bates') && (
              <div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">Position on Page</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    { id: 'top-left', l: '↖ Top L' },
                    { id: 'top-center', l: '↑ Top C' },
                    { id: 'top-right', l: '↗ Top R' },
                    { id: 'bottom-left', l: '↙ Bot L' },
                    { id: 'bottom-center', l: '↓ Bot C' },
                    { id: 'bottom-right', l: '↘ Bot R' },
                  ] as const).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPosition(p.id)}
                      className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                        position === p.id ? 'bg-rose-600 border-rose-600 text-white' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {p.l}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {preset !== 'pdf-redact' && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Font Size</span><span className="font-mono">{fontSize} pt</span>
                  </div>
                  <input
                    type="range"
                    min={preset === 'pdf-watermark' ? 18 : 8}
                    max={preset === 'pdf-watermark' ? 88 : 24}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Ink Color</span>
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={stampColor} onChange={(e) => setStampColor(e.target.value)} className="w-8 h-7 rounded border border-slate-200 cursor-pointer" />
                    {['#1e293b', '#4f46e5', '#dc2626', '#64748b'].map((c) => (
                      <button key={c} onClick={() => setStampColor(c)} className="w-5 h-5 rounded-full border border-slate-300" style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {preset === 'pdf-redact' && (
              <div className="space-y-4">
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">New Box Scope</span>
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    <button
                      onClick={() => setRedactScope('current')}
                      className={`py-1.5 rounded-lg text-xs font-bold ${redactScope === 'current' ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-xs' : 'text-slate-500'}`}
                    >
                      Page {currentPage} Only
                    </button>
                    <button
                      onClick={() => setRedactScope('all')}
                      className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${redactScope === 'all' ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-xs' : 'text-slate-500'}`}
                    >
                      <Layers size={12} /> All {numPages} Pages
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Redaction Fill</span>
                  <div className="flex items-center gap-1.5">
                    {[
                      { c: '#000000', l: 'Black' },
                      { c: '#1e293b', l: 'Dark' },
                      { c: '#ffffff', l: 'White' },
                    ].map((sw) => (
                      <button
                        key={sw.c}
                        onClick={() => setRedactColor(sw.c)}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                          redactColor === sw.c ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200 dark:border-slate-700 text-slate-600'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-sm border border-slate-300" style={{ backgroundColor: sw.c }} />
                        {sw.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Redaction Boxes ({redactions.length})
                    </span>
                    {redactions.length > 0 && (
                      <button onClick={() => setRedactions([])} className="text-[11px] font-semibold text-rose-600 hover:underline">
                        Clear All
                      </button>
                    )}
                  </div>
                  {redactions.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3">
                      No boxes drawn yet. Click and drag over sensitive text on the PDF preview to cover it.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {redactions.map((r, i) => (
                        <div key={r.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3 h-3 rounded-xs border border-slate-400 shrink-0" style={{ backgroundColor: r.color }} />
                            <span className="font-bold text-slate-700 dark:text-slate-200">#{i + 1}</span>
                            <span className="text-slate-500 font-mono truncate">
                              {r.page === 'all' ? 'All pages' : `Page ${r.page}`} · {Math.round(r.nw * pageSizePt.w)}×{Math.round(r.nh * pageSizePt.h)}pt
                            </span>
                          </div>
                          <button
                            onClick={() => setRedactions((prev) => prev.filter((x) => x.id !== r.id))}
                            className="text-slate-400 hover:text-rose-600"
                            title="Delete box"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
