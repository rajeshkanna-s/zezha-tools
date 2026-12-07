import React, { useState, useRef, useEffect } from 'react';
import { Grid, Download, SplitSquareHorizontal, Stamp, EyeOff } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, loadImageElement } from '../shared/download';
import { zipFilesInWorker } from '@/workers/workerHelpers';
import { NumericInput } from '@/components/NumericInput';

export type CombineViewerPreset =
  | 'image-split' | 'image-combine' | 'screenshot-stitch-vertical'
  | 'screenshot-stitch-horizontal' | 'contact-sheet' | 'image-compare'
  | 'image-viewer' | 'image-watermark' | 'image-redact' | 'image-pixelate';

const CFG: Record<CombineViewerPreset, { title: string; subtitle: string }> = {
  'image-split': { title: 'Split Image Grid', subtitle: 'Slice an image into rows × columns tiles and download as a ZIP' },
  'image-combine': { title: 'Combine Images', subtitle: 'Merge multiple images vertically, horizontally, or in a grid' },
  'screenshot-stitch-vertical': { title: 'Stitch Screenshots Vertically', subtitle: 'Combine scrolling screenshots top-to-bottom into one tall image' },
  'screenshot-stitch-horizontal': { title: 'Stitch Screenshots Horizontally', subtitle: 'Align multiple screenshots side-by-side in one wide canvas' },
  'contact-sheet': { title: 'Contact Sheet Maker', subtitle: 'Generate a multi-column thumbnail grid contact sheet with filenames' },
  'image-compare': { title: 'Image Compare Slider', subtitle: 'Compare two images interactively with a draggable split slider' },
  'image-viewer': { title: 'Image Inspector & Zoom Viewer', subtitle: 'Inspect image pixels, zoom, dimensions, and aspect ratio' },
  'image-watermark': { title: 'Watermark Image', subtitle: 'Overlay tiled or corner text watermarks with custom opacity' },
  'image-redact': { title: 'Redact Image', subtitle: 'Draw solid black redaction boxes over sensitive regions locally' },
  'image-pixelate': { title: 'Pixelate / Blur Region', subtitle: 'Click and drag to pixelate faces, plates, or sensitive details' },
};

export const ImageCombineViewerStudio: React.FC<{ preset?: CombineViewerPreset }> = ({ preset = 'image-combine' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  // Split
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  // Combine / Contact
  const [layout, setLayout] = useState<'vertical' | 'horizontal' | 'grid'>(
    preset === 'screenshot-stitch-horizontal' ? 'horizontal' : preset === 'contact-sheet' ? 'grid' : 'vertical'
  );
  const [gap, setGap] = useState(12);
  // Compare
  const [slider, setSlider] = useState(50);
  // Viewer
  const [zoom, setZoom] = useState(100);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  // Watermark
  const [wmText, setWmText] = useState('ZEZHA TOOLS');
  const [wmOpacity, setWmOpacity] = useState(30);
  const [wmTiled, setWmTiled] = useState(true);
  // Redact / Pixelate
  const [rects, setRects] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [blockSize, setBlockSize] = useState(16);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setLayout(preset === 'screenshot-stitch-horizontal' ? 'horizontal' : preset === 'contact-sheet' ? 'grid' : 'vertical');
    setRects([]);
  }, [preset]);

  const handleFiles = async (incoming: File[]) => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    const newUrls = incoming.map((f) => URL.createObjectURL(f));
    setFiles(incoming);
    setUrls(newUrls);
    setRects([]);
    if (newUrls[0]) {
      const img = await loadImageElement(newUrls[0]);
      imgRef.current = img;
      setDims({ w: img.naturalWidth, h: img.naturalHeight });
    }
  };

  // Render combine / contact-sheet / watermark / redact / pixelate canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || urls.length === 0) return;

    if (preset === 'image-combine' || preset === 'screenshot-stitch-vertical' || preset === 'screenshot-stitch-horizontal' || preset === 'contact-sheet') {
      (async () => {
        const imgs = await Promise.all(urls.map(loadImageElement));
        const ctx = canvas.getContext('2d')!;
        if (layout === 'vertical') {
          const maxW = Math.max(...imgs.map((i) => i.naturalWidth));
          const totalH = imgs.reduce((s, i) => s + i.naturalHeight, 0) + gap * (imgs.length - 1);
          canvas.width = maxW;
          canvas.height = totalH;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, maxW, totalH);
          let y = 0;
          for (const i of imgs) {
            ctx.drawImage(i, (maxW - i.naturalWidth) / 2, y);
            y += i.naturalHeight + gap;
          }
        } else if (layout === 'horizontal') {
          const maxH = Math.max(...imgs.map((i) => i.naturalHeight));
          const totalW = imgs.reduce((s, i) => s + i.naturalWidth, 0) + gap * (imgs.length - 1);
          canvas.width = totalW;
          canvas.height = maxH;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, totalW, maxH);
          let x = 0;
          for (const i of imgs) {
            ctx.drawImage(i, x, (maxH - i.naturalHeight) / 2);
            x += i.naturalWidth + gap;
          }
        } else {
          const gCols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(imgs.length))));
          const gRows = Math.ceil(imgs.length / gCols);
          const cellW = 360, cellH = 260;
          canvas.width = gCols * cellW + (gCols + 1) * gap;
          canvas.height = gRows * (cellH + 24) + (gRows + 1) * gap;
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          imgs.forEach((img, idx) => {
            const c = idx % gCols;
            const r = Math.floor(idx / gCols);
            const x = gap + c * (cellW + gap);
            const y = gap + r * (cellH + 24 + gap);
            const ratio = Math.min(cellW / img.naturalWidth, cellH / img.naturalHeight);
            const dw = img.naturalWidth * ratio, dh = img.naturalHeight * ratio;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x, y, cellW, cellH);
            ctx.drawImage(img, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
            ctx.fillStyle = '#334155';
            ctx.font = '600 12px Inter, sans-serif';
            ctx.fillText(files[idx]?.name.slice(0, 32) || '', x + 4, y + cellH + 16);
          });
        }
      })();
    } else if (preset === 'image-watermark' && imgRef.current) {
      const img = imgRef.current;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      ctx.save();
      ctx.globalAlpha = wmOpacity / 100;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(15,23,42,0.5)';
      ctx.lineWidth = 2;
      const fontSize = Math.max(18, Math.round(img.naturalWidth / 22));
      ctx.font = `800 ${fontSize}px Inter, sans-serif`;
      if (wmTiled) {
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(-Math.PI / 6);
        const stepX = fontSize * (wmText.length * 0.75 + 4);
        const stepY = fontSize * 3.5;
        for (let y = -canvas.height; y < canvas.height; y += stepY) {
          for (let x = -canvas.width; x < canvas.width; x += stepX) {
            ctx.strokeText(wmText, x, y);
            ctx.fillText(wmText, x, y);
          }
        }
      } else {
        ctx.textAlign = 'right';
        ctx.strokeText(wmText, canvas.width - 28, canvas.height - 28);
        ctx.fillText(wmText, canvas.width - 28, canvas.height - 28);
      }
      ctx.restore();
    } else if ((preset === 'image-redact' || preset === 'image-pixelate') && imgRef.current) {
      const img = imgRef.current;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      for (const r of rects) {
        if (preset === 'image-redact') {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(r.x, r.y, r.w, r.h);
        } else {
          const rx = Math.max(0, Math.round(r.x));
          const ry = Math.max(0, Math.round(r.y));
          const rw = Math.min(canvas.width - rx, Math.round(r.w));
          const rh = Math.min(canvas.height - ry, Math.round(r.h));
          if (rw > 2 && rh > 2) {
            const data = ctx.getImageData(rx, ry, rw, rh);
            const d = data.data;
            for (let y = 0; y < rh; y += blockSize) {
              for (let x = 0; x < rw; x += blockSize) {
                const i = (y * rw + x) * 4;
                for (let dy = 0; dy < blockSize && y + dy < rh; dy++) {
                  for (let dx = 0; dx < blockSize && x + dx < rw; dx++) {
                    const o = ((y + dy) * rw + (x + dx)) * 4;
                    d[o] = d[i]; d[o + 1] = d[i + 1]; d[o + 2] = d[i + 2];
                  }
                }
              }
            }
            ctx.putImageData(data, rx, ry);
          }
        }
      }
    }
  }, [preset, urls, files, layout, gap, wmText, wmOpacity, wmTiled, rects, blockSize]);

  const splitAndDownload = async () => {
    const img = imgRef.current;
    if (!img) return;
    const tw = Math.floor(img.naturalWidth / cols);
    const th = Math.floor(img.naturalHeight / rows);
    const blobs: { name: string; blob: Blob }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cv = document.createElement('canvas');
        cv.width = tw;
        cv.height = th;
        cv.getContext('2d')!.drawImage(img, c * tw, r * th, tw, th, 0, 0, tw, th);
        blobs.push({ name: `tile-r${r + 1}-c${c + 1}.png`, blob: await canvasToBlob(cv, 'image/png') });
      }
    }
    const zip = await zipFilesInWorker(blobs);
    downloadBlob(zip, 'split-tiles.zip');
  };

  const downloadCanvas = async () => {
    if (!canvasRef.current) return;
    const blob = await canvasToBlob(canvasRef.current, 'image/png');
    downloadBlob(blob, `${preset}.png`);
  };

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current!;
    const rect = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * cv.width,
      y: ((e.clientY - rect.top) / rect.height) * cv.height,
    };
  };

  const iconComp = preset === 'image-compare' ? SplitSquareHorizontal : preset === 'image-watermark' ? Stamp : preset === 'image-redact' || preset === 'image-pixelate' ? EyeOff : Grid;

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={iconComp} gradient="from-blue-500 to-indigo-600 shadow-blue-200">
      <FileDropArea
        accept="image/*"
        multiple={['image-combine', 'screenshot-stitch-vertical', 'screenshot-stitch-horizontal', 'contact-sheet', 'image-compare'].includes(preset)}
        onFiles={handleFiles}
        title={preset === 'image-compare' ? 'Drop 2 images to compare side-by-side' : 'Drop image(s) here'}
        badges={['PNG', 'JPG', 'WEBP']}
      />

      {urls.length > 0 && preset === 'image-split' && dims && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-end">
            <label className="text-xs font-semibold text-slate-600">Rows
              <NumericInput min={1} max={12} allowDecimal={false} fallbackValue={2} value={rows} onChange={setRows} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </label>
            <label className="text-xs font-semibold text-slate-600">Columns
              <NumericInput min={1} max={12} allowDecimal={false} fallbackValue={2} value={cols} onChange={setCols} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </label>
            <button onClick={splitAndDownload} className="col-span-2 sm:col-span-1 py-2.5 px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center justify-center gap-1.5">
              <Download size={14} /> Download {rows * cols} Tiles (ZIP)
            </button>
          </div>
          <div className="relative inline-block max-w-full overflow-hidden rounded-xl border border-slate-200">
            <img src={urls[0]} alt="Split preview" className="max-h-[45vh] object-contain" />
            <div className="absolute inset-0 grid pointer-events-none" style={{ gridTemplateRows: `repeat(${rows}, 1fr)`, gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
              {Array.from({ length: rows * cols }).map((_, idx) => (
                <div key={idx} className="border border-indigo-400/70 bg-indigo-500/5" />
              ))}
            </div>
          </div>
        </div>
      )}

      {urls.length >= 2 && preset === 'image-compare' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Left: {files[0]?.name}</span>
            <span>Split: {slider}%</span>
            <span>Right: {files[1]?.name}</span>
          </div>
          <div className="relative w-full max-h-[55vh] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 select-none">
            <img src={urls[1]} alt="After" className="w-full max-h-[55vh] object-contain block" />
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}>
              <img src={urls[0]} alt="Before" className="w-full max-h-[55vh] object-contain block" />
            </div>
            <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg" style={{ left: `${slider}%` }} />
          </div>
          <input type="range" min={0} max={100} value={slider} onChange={(e) => setSlider(Number(e.target.value))} className="w-full accent-indigo-600" />
        </div>
      )}

      {urls.length > 0 && preset === 'image-viewer' && dims && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span><strong>{dims.w} × {dims.h} px</strong> · Zoom {zoom}%</span>
            <input type="range" min={25} max={300} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-48 accent-indigo-600" />
          </div>
          <div className="max-h-[60vh] overflow-auto rounded-xl bg-slate-50 border border-slate-200 p-4 text-center">
            <img src={urls[0]} alt="Viewer" style={{ width: `${zoom}%`, maxWidth: 'none' }} className="inline-block rounded shadow-sm" />
          </div>
        </div>
      )}

      {urls.length > 0 && ['image-combine', 'screenshot-stitch-vertical', 'screenshot-stitch-horizontal', 'contact-sheet', 'image-watermark', 'image-redact', 'image-pixelate'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {['image-combine', 'screenshot-stitch-vertical', 'screenshot-stitch-horizontal', 'contact-sheet'].includes(preset) && (
              <div className="flex flex-wrap items-center gap-2">
                {(['vertical', 'horizontal', 'grid'] as const).map((l) => (
                  <button key={l} onClick={() => setLayout(l)} className={`px-3 py-1.5 rounded-xl border text-xs font-bold capitalize ${layout === l ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                    {l}
                  </button>
                ))}
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 ml-2">
                  Gap
                  <NumericInput min={0} max={100} allowDecimal={false} value={gap} onChange={setGap} className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-xs" />
                </label>
              </div>
            )}

            {preset === 'image-watermark' && (
              <div className="flex flex-wrap items-center gap-3">
                <input type="text" value={wmText} onChange={(e) => setWmText(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold" placeholder="Watermark text" />
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  Opacity {wmOpacity}%
                  <input type="range" min={5} max={90} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="accent-indigo-600" />
                </label>
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <input type="checkbox" checked={wmTiled} onChange={(e) => setWmTiled(e.target.checked)} className="accent-indigo-600" /> Tiled
                </label>
              </div>
            )}

            {(preset === 'image-redact' || preset === 'image-pixelate') && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span>Drag rectangles on the image ({rects.length} applied)</span>
                {preset === 'image-pixelate' && (
                  <label className="flex items-center gap-1.5 font-semibold">
                    Block {blockSize}px
                    <input type="range" min={6} max={48} value={blockSize} onChange={(e) => setBlockSize(Number(e.target.value))} className="accent-indigo-600" />
                  </label>
                )}
                <button onClick={() => setRects((r) => r.slice(0, -1))} className="px-2.5 py-1 rounded-lg border border-slate-200 font-semibold">Undo</button>
              </div>
            )}

            <button onClick={downloadCanvas} className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
              <Download size={14} /> Download PNG
            </button>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-center overflow-auto">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                if (preset === 'image-redact' || preset === 'image-pixelate') {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragStart(toCanvasCoords(e));
                }
              }}
              onPointerUp={(e) => {
                if (!dragStart) return;
                const end = toCanvasCoords(e);
                setRects((prev) => [...prev, {
                  x: Math.min(dragStart.x, end.x),
                  y: Math.min(dragStart.y, end.y),
                  w: Math.abs(end.x - dragStart.x),
                  h: Math.abs(end.y - dragStart.y),
                }]);
                setDragStart(null);
              }}
              className={`max-w-full max-h-[58vh] rounded-lg shadow-sm ${preset === 'image-redact' || preset === 'image-pixelate' ? 'cursor-crosshair touch-none' : ''}`}
            />
          </div>
        </div>
      )}
    </ToolShell>
  );
};
