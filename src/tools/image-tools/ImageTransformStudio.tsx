import React, { useState, useEffect, useCallback } from 'react';
import { Frame, Download, Loader2, Eye, RefreshCw, FlipHorizontal, FlipVertical } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { zipFilesInWorker } from '@/workers/workerHelpers';
import { consumeToolHandoff } from '@/utils/toolHandoff';

export type TransformPreset =
  | 'image-transform' | 'image-flip' | 'batch-rotate' | 'batch-crop'
  | 'image-border' | 'rounded-corners' | 'circle-crop';

const CFG: Record<TransformPreset, { title: string; subtitle: string; defAngle: number; defFlipH: boolean; defRadius: number; defCircle: boolean; defBorder: number }> = {
  'image-transform': { title: 'Image Transform Studio', subtitle: 'Rotate, flip, crop aspect ratio, add borders & round corners with live preview', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 0 },
  'image-flip': { title: 'Flip Image', subtitle: 'Mirror images horizontally or vertically with instant live preview', defAngle: 0, defFlipH: true, defRadius: 0, defCircle: false, defBorder: 0 },
  'batch-rotate': { title: 'Batch Rotate Images', subtitle: 'Rotate multiple images by 90°, 180°, or 270° and download as ZIP', defAngle: 90, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 0 },
  'batch-crop': { title: 'Batch Aspect Crop', subtitle: 'Center-crop dozens of photos to 1:1, 16:9, 4:3, or 4:5 uniformly', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 0 },
  'image-border': { title: 'Add Image Border', subtitle: 'Frame photos with customizable border thickness, color & live preview', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 24 },
  'rounded-corners': { title: 'Rounded Corners', subtitle: 'Apply smooth transparent rounded corners to any image with instant preview', defAngle: 0, defFlipH: false, defRadius: 36, defCircle: false, defBorder: 0 },
  'circle-crop': { title: 'Circle Crop Image', subtitle: 'Crop avatars and logos into crisp transparent circles with optional ring border', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: true, defBorder: 0 },
};

export const ImageTransformStudio: React.FC<{ preset?: TransformPreset }> = ({ preset = 'image-transform' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  const [angle, setAngle] = useState(cfg.defAngle);
  const [flipH, setFlipH] = useState(cfg.defFlipH);
  const [flipV, setFlipV] = useState(false);
  const [aspect, setAspect] = useState<'none' | '1:1' | '16:9' | '4:3' | '4:5' | '9:16'>(preset === 'batch-crop' || cfg.defCircle ? '1:1' : 'none');
  const [radius, setRadius] = useState(cfg.defRadius);
  const [circle, setCircle] = useState(cfg.defCircle);
  const [border, setBorder] = useState(cfg.defBorder);
  const [borderColor, setBorderColor] = useState('#ffffff');
  const [format, setFormat] = useState<'image/png' | 'image/webp' | 'image/jpeg'>('image/png');

  const [holdOriginal, setHoldOriginal] = useState(false);
  const [origPreviewUrl, setOrigPreviewUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewMeta, setPreviewMeta] = useState<{ w: number; h: number; size: number } | null>(null);
  const [renderingPreview, setRenderingPreview] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setAngle(CFG[preset].defAngle);
    setFlipH(CFG[preset].defFlipH);
    setFlipV(false);
    setRadius(CFG[preset].defRadius);
    setCircle(CFG[preset].defCircle);
    setBorder(CFG[preset].defBorder);
    setAspect(preset === 'batch-crop' || CFG[preset].defCircle ? '1:1' : 'none');
    const handoff = consumeToolHandoff(preset);
    if (handoff?.file) {
      setFiles([handoff.file]);
      setActiveIdx(0);
    }
  }, [preset]);

  useEffect(() => {
    return () => {
      if (origPreviewUrl) URL.revokeObjectURL(origPreviewUrl);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [origPreviewUrl, previewUrl]);

  const renderOne = useCallback(async (f: File): Promise<{ name: string; blob: Blob; w: number; h: number }> => {
    const srcUrl = URL.createObjectURL(f);
    try {
      const img = await loadImageElement(srcUrl);
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (aspect !== 'none') {
        const [rw, rh] = aspect.split(':').map(Number);
        let cw = sw, ch = Math.round((cw * rh) / rw);
        if (ch > sh) { ch = sh; cw = Math.round((ch * rw) / rh); }
        sx = Math.round((sw - cw) / 2);
        sy = Math.round((sh - ch) / 2);
        sw = cw; sh = ch;
      }

      const rotated = angle % 180 !== 0;
      const bw = (rotated ? sh : sw) + border * 2;
      const bh = (rotated ? sw : sh) + border * 2;
      const canvas = document.createElement('canvas');
      canvas.width = bw;
      canvas.height = bh;
      const ctx = canvas.getContext('2d')!;

      if (circle) {
        const size = Math.min(bw, bh);
        canvas.width = size;
        canvas.height = size;
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.clip();
      } else if (radius > 0) {
        ctx.beginPath();
        ctx.roundRect(0, 0, bw, bh, Math.min(radius, Math.min(bw, bh) / 2));
        ctx.clip();
      }

      if (border > 0) {
        ctx.fillStyle = borderColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();

      const outFormat = (circle || radius > 0) && format === 'image/jpeg' ? 'image/png' : format;
      const blob = await canvasToBlob(canvas, outFormat, 0.92);
      const ext = outFormat === 'image/jpeg' ? 'jpg' : outFormat.split('/')[1];
      const name = `${f.name.replace(/\.[^.]+$/, '')}-transformed.${ext}`;
      return { name, blob, w: canvas.width, h: canvas.height };
    } finally {
      URL.revokeObjectURL(srcUrl);
    }
  }, [angle, flipH, flipV, aspect, radius, circle, border, borderColor, format]);

  // Keep original preview URL synced for active file
  useEffect(() => {
    const active = files[activeIdx];
    if (!active) return;
    const u = URL.createObjectURL(active);
    setOrigPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return u;
    });
  }, [files, activeIdx]);

  // Live auto-rendering preview whenever any option or active file changes
  useEffect(() => {
    const active = files[activeIdx];
    if (!active) return;
    let cancelled = false;
    setRenderingPreview(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await renderOne(active);
        if (cancelled) return;
        const nextUrl = URL.createObjectURL(res.blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
        setPreviewMeta({ w: res.w, h: res.h, size: res.blob.size });
      } finally {
        if (!cancelled) setRenderingPreview(false);
      }
    }, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [files, activeIdx, renderOne]);

  const handleDownload = async () => {
    if (files.length === 0) return;
    setExporting(true);
    setProgress(0);
    try {
      if (files.length === 1) {
        const res = await renderOne(files[0]);
        downloadBlob(res.blob, res.name);
        return;
      }
      const outputs: { name: string; blob: Blob }[] = [];
      for (let i = 0; i < files.length; i++) {
        const res = await renderOne(files[i]);
        outputs.push({ name: res.name, blob: res.blob });
        setProgress(Math.round(((i + 1) / files.length) * 100));
      }
      const zip = await zipFilesInWorker(outputs);
      downloadBlob(zip, 'transformed-images.zip');
    } finally {
      setExporting(false);
    }
  };

  const resetControls = () => {
    setAngle(cfg.defAngle);
    setFlipH(cfg.defFlipH);
    setFlipV(false);
    setAspect(preset === 'batch-crop' || cfg.defCircle ? '1:1' : 'none');
    setRadius(cfg.defRadius);
    setCircle(cfg.defCircle);
    setBorder(cfg.defBorder);
    setBorderColor('#ffffff');
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Frame}
      gradient="from-sky-500 to-indigo-600 shadow-sky-200"
      actions={
        files.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onPointerDown={() => setHoldOriginal(true)}
              onPointerUp={() => setHoldOriginal(false)}
              onPointerLeave={() => setHoldOriginal(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 select-none"
            >
              <Eye size={14} /> Hold Original
            </button>
            <button onClick={resetControls} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <RefreshCw size={13} /> Reset
            </button>
            <button
              onClick={handleDownload}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md disabled:opacity-60"
            >
              {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {files.length > 1
                ? exporting ? `Exporting ${progress}%` : `Download ${files.length} Images (ZIP)`
                : `Download ${format.split('/')[1].toUpperCase()}`}
            </button>
          </div>
        )
      }
    >
      {files.length === 0 ? (
        <FileDropArea
          accept="image/*"
          multiple
          onFiles={(incoming) => {
            setFiles(incoming);
            setActiveIdx(0);
          }}
          title="Drop one or multiple images for instant live transform"
          hint="Live preview updates automatically as you rotate, flip, crop, round corners, or add borders"
          badges={['PNG', 'JPG', 'WEBP', 'BATCH ZIP']}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Live Preview Stage */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
                  {files[activeIdx]?.name}
                </span>
                {holdOriginal && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">Original</span>
                )}
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                {renderingPreview && <Loader2 size={13} className="animate-spin text-indigo-600" />}
                {previewMeta && (
                  <>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{previewMeta.w} × {previewMeta.h} px</span>
                    <span>·</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">~{formatBytes(previewMeta.size)}</span>
                  </>
                )}
                <button onClick={() => setFiles([])} className="text-indigo-600 dark:text-indigo-400 font-sans font-semibold hover:underline ml-1">Change</button>
              </div>
            </div>

            <div className="flex-1 min-h-[300px] sm:min-h-[390px] rounded-xl bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
              {(holdOriginal ? origPreviewUrl : previewUrl) ? (
                <img
                  src={holdOriginal ? origPreviewUrl : previewUrl}
                  alt="Live transformed preview"
                  className="max-w-full max-h-[52vh] object-contain drop-shadow-md transition-opacity"
                />
              ) : (
                <Loader2 size={24} className="animate-spin text-indigo-500" />
              )}
            </div>

            {files.length > 1 && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-bold text-slate-500 mb-1.5">Batch Queue ({files.length} images — click to inspect preview):</p>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {files.map((f, idx) => (
                    <button
                      key={`${f.name}-${idx}`}
                      onClick={() => setActiveIdx(idx)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold truncate max-w-[160px] ${
                        idx === activeIdx
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {idx + 1}. {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">Rotation</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 90, 180, 270].map((a) => (
                  <button
                    key={a}
                    onClick={() => setAngle(a)}
                    className={`py-1.5 rounded-lg border text-xs font-bold ${
                      angle === a
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-indigo-50'
                    }`}
                  >
                    {a}°
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setFlipH((v) => !v)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${
                  flipH ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <FlipHorizontal size={14} /> Flip H
              </button>
              <button
                onClick={() => setFlipV((v) => !v)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${
                  flipV ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <FlipVertical size={14} /> Flip V
              </button>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">Center Aspect Crop</span>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'none', label: 'Original' },
                  { id: '1:1', label: '1:1' },
                  { id: '16:9', label: '16:9' },
                  { id: '4:3', label: '4:3' },
                  { id: '4:5', label: '4:5' },
                  { id: '9:16', label: '9:16' },
                ] as const).map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setAspect(a.id)}
                    className={`py-1.5 rounded-lg border text-xs font-bold ${
                      aspect === a.id
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input type="checkbox" checked={circle} onChange={(e) => setCircle(e.target.checked)} className="accent-indigo-600" />
              Circle Avatar Mask Crop
            </label>

            {!circle && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  <span>Corner Radius</span>
                  <span className="font-mono">{radius}px</span>
                </div>
                <input type="range" min={0} max={240} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>Border Thickness</span>
                <span className="font-mono">{border}px</span>
              </div>
              <input type="range" min={0} max={160} value={border} onChange={(e) => setBorder(Number(e.target.value))} className="w-full accent-indigo-600" />
              {border > 0 && (
                <div className="flex items-center gap-2">
                  <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="w-10 h-8 rounded-lg border border-slate-200 cursor-pointer" />
                  <div className="flex gap-1">
                    {['#ffffff', '#0f172a', '#4f46e5', '#f59e0b', '#e11d48'].map((c) => (
                      <button key={c} onClick={() => setBorderColor(c)} className="w-6 h-6 rounded-md border border-slate-300" style={{ backgroundColor: c }} title={c} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Export Format</span>
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                {([
                  { v: 'image/png', l: 'PNG' },
                  { v: 'image/webp', l: 'WebP' },
                  { v: 'image/jpeg', l: 'JPG' },
                ] as const).map((f) => (
                  <button
                    key={f.v}
                    onClick={() => setFormat(f.v)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                      format === f.v ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    {f.l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
