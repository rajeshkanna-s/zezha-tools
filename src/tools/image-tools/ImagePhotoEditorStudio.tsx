import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sliders, Crop, RotateCw, FlipHorizontal, FlipVertical, Download, RefreshCw, Maximize2, Image as ImageIcon
} from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';

export type PhotoEditorPreset = 'photo-editor' | 'image-crop' | 'image-rotate' | 'image-filters' | 'image-resize';

interface Props {
  preset?: PhotoEditorPreset;
  title?: string;
  subtitle?: string;
}

const PRESET_TITLES: Record<PhotoEditorPreset, { title: string; subtitle: string; tab: 'adjust' | 'crop' | 'transform' | 'resize' }> = {
  'photo-editor': { title: 'Photo Editor', subtitle: 'Crop, rotate, resize, and fine-tune lighting & filters locally', tab: 'adjust' },
  'image-crop': { title: 'Crop Image', subtitle: 'Crop images with exact pixels or social/aspect-ratio presets', tab: 'crop' },
  'image-rotate': { title: 'Rotate & Flip Image', subtitle: 'Rotate by 90°/180°/custom angles and mirror horizontally or vertically', tab: 'transform' },
  'image-filters': { title: 'Image Filters', subtitle: 'Adjust brightness, contrast, saturation, warmth, blur & presets', tab: 'adjust' },
  'image-resize': { title: 'Resize Image', subtitle: 'Resize images to exact dimensions or percentages with aspect lock', tab: 'resize' },
};

const QUICK_FILTERS = [
  { id: 'none', label: 'Original', b: 100, c: 100, s: 100, sep: 0, hue: 0 },
  { id: 'vivid', label: 'Vivid', b: 106, c: 118, s: 135, sep: 0, hue: 0 },
  { id: 'warm', label: 'Warm', b: 104, c: 105, s: 112, sep: 25, hue: -6 },
  { id: 'cool', label: 'Cool', b: 102, c: 108, s: 95, sep: 0, hue: 14 },
  { id: 'bw', label: 'B&W', b: 105, c: 120, s: 0, sep: 0, hue: 0 },
  { id: 'vintage', label: 'Vintage', b: 98, c: 92, s: 80, sep: 45, hue: -8 },
];

export const ImagePhotoEditorStudio: React.FC<Props> = ({ preset = 'photo-editor', title, subtitle }) => {
  const cfg = PRESET_TITLES[preset];
  const [tab, setTab] = useState<'adjust' | 'crop' | 'transform' | 'resize'>(cfg.tab);
  const [file, setFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState<string>('');
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);

  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [sepia, setSepia] = useState(0);
  const [hue, setHue] = useState(0);
  const [blur, setBlur] = useState(0);

  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(0);
  const [cropH, setCropH] = useState(0);

  const [targetW, setTargetW] = useState(0);
  const [targetH, setTargetH] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);

  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [quality, setQuality] = useState(92);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgObjRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setTab(PRESET_TITLES[preset].tab);
  }, [preset]);

  const loadFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    const url = URL.createObjectURL(f);
    const img = await loadImageElement(url);
    imgObjRef.current = img;
    setFile(f);
    setImgUrl(url);
    setOrigW(img.naturalWidth);
    setOrigH(img.naturalHeight);
    setCropX(0);
    setCropY(0);
    setCropW(img.naturalWidth);
    setCropH(img.naturalHeight);
    setTargetW(img.naturalWidth);
    setTargetH(img.naturalHeight);
    setRotateDeg(0);
    setFlipH(false);
    setFlipV(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setSepia(0);
    setHue(0);
    setBlur(0);
  };

  const renderCanvas = useCallback(() => {
    const img = imgObjRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || cropW <= 0 || cropH <= 0) return;

    const outW = Math.max(1, targetW || cropW);
    const outH = Math.max(1, targetH || cropH);
    const rad = (rotateDeg * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const finalW = Math.round(outW * cos + outH * sin);
    const finalH = Math.round(outW * sin + outH * cos);

    canvas.width = finalW;
    canvas.height = finalH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, finalW, finalH);
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepia}%) hue-rotate(${hue}deg) blur(${blur}px)`;
    ctx.translate(finalW / 2, finalH / 2);
    ctx.rotate(rad);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img, cropX, cropY, cropW, cropH, -outW / 2, -outH / 2, outW, outH);
    ctx.restore();
  }, [brightness, contrast, saturate, sepia, hue, blur, rotateDeg, flipH, flipV, cropX, cropY, cropW, cropH, targetW, targetH]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const applyAspectCrop = (rw: number, rh: number) => {
    if (!origW || !origH) return;
    let w = origW;
    let h = Math.round((w * rh) / rw);
    if (h > origH) {
      h = origH;
      w = Math.round((h * rw) / rh);
    }
    const x = Math.round((origW - w) / 2);
    const y = Math.round((origH - h) / 2);
    setCropX(x);
    setCropY(y);
    setCropW(w);
    setCropH(h);
    setTargetW(w);
    setTargetH(h);
  };

  const resetAll = () => {
    setBrightness(100); setContrast(100); setSaturate(100); setSepia(0); setHue(0); setBlur(0);
    setRotateDeg(0); setFlipH(false); setFlipV(false);
    setCropX(0); setCropY(0); setCropW(origW); setCropH(origH);
    setTargetW(origW); setTargetH(origH);
  };

  const handleExport = async () => {
    if (!canvasRef.current || !file) return;
    const blob = await canvasToBlob(canvasRef.current, format, quality / 100);
    const ext = format.split('/')[1];
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${base}-edited.${ext}`);
  };

  return (
    <ToolShell
      title={title || cfg.title}
      subtitle={subtitle || cfg.subtitle}
      icon={ImageIcon}
      gradient="from-indigo-500 to-purple-600 shadow-indigo-200"
      actions={
        file && (
          <>
            <button onClick={resetAll} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50">
              <RefreshCw size={14} /> Reset
            </button>
            <button onClick={handleExport} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md hover:opacity-95">
              <Download size={14} /> Export Image
            </button>
          </>
        )
      }
    >
      {!file ? (
        <FileDropArea
          accept="image/*"
          onFiles={loadFile}
          title="Drop an image here or click to browse"
          hint="Supports PNG, JPEG, WebP, AVIF, BMP, GIF — processed locally"
          badges={['PNG', 'JPG', 'WEBP', 'AVIF']}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Canvas preview */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 text-xs text-slate-500">
              <span className="font-semibold text-slate-700 truncate max-w-[240px]">{file.name}</span>
              <div className="flex items-center gap-2">
                <span>{targetW} × {targetH} px</span>
                <span>·</span>
                <span>{formatBytes(file.size)}</span>
                <button onClick={() => setFile(null)} className="text-indigo-600 font-semibold hover:underline ml-1">Change</button>
              </div>
            </div>
            <div className="flex-1 min-h-[280px] sm:min-h-[380px] rounded-xl bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] bg-slate-50 flex items-center justify-center p-3 overflow-hidden">
              <canvas ref={canvasRef} className="max-w-full max-h-[55vh] rounded-lg shadow-sm object-contain" />
            </div>
          </div>

          {/* Controls */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
            <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl">
              {([
                { id: 'adjust', label: 'Filters', icon: Sliders },
                { id: 'crop', label: 'Crop', icon: Crop },
                { id: 'transform', label: 'Rotate', icon: RotateCw },
                { id: 'resize', label: 'Resize', icon: Maximize2 },
              ] as const).map((t) => {
                const I = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`flex flex-col items-center gap-0.5 py-2 rounded-lg text-[11px] font-bold transition-all ${
                      tab === t.id ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <I size={14} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {tab === 'adjust' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_FILTERS.map((qf) => (
                    <button
                      key={qf.id}
                      onClick={() => {
                        setBrightness(qf.b); setContrast(qf.c); setSaturate(qf.s); setSepia(qf.sep); setHue(qf.hue);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 text-[11px] font-semibold text-slate-700"
                    >
                      {qf.label}
                    </button>
                  ))}
                </div>
                {[
                  { label: 'Brightness', val: brightness, set: setBrightness, min: 20, max: 200, unit: '%' },
                  { label: 'Contrast', val: contrast, set: setContrast, min: 20, max: 200, unit: '%' },
                  { label: 'Saturation', val: saturate, set: setSaturate, min: 0, max: 220, unit: '%' },
                  { label: 'Sepia', val: sepia, set: setSepia, min: 0, max: 100, unit: '%' },
                  { label: 'Hue Rotate', val: hue, set: setHue, min: -180, max: 180, unit: '°' },
                  { label: 'Blur', val: blur, set: setBlur, min: 0, max: 20, unit: 'px' },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                      <span>{s.label}</span>
                      <span>{s.val}{s.unit}</span>
                    </div>
                    <input type="range" min={s.min} max={s.max} value={s.val} onChange={(e) => s.set(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                ))}
              </div>
            )}

            {tab === 'crop' && (
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-600">Aspect Presets</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Full', fn: () => { setCropX(0); setCropY(0); setCropW(origW); setCropH(origH); setTargetW(origW); setTargetH(origH); } },
                    { label: '1:1', fn: () => applyAspectCrop(1, 1) },
                    { label: '16:9', fn: () => applyAspectCrop(16, 9) },
                    { label: '4:3', fn: () => applyAspectCrop(4, 3) },
                    { label: '9:16', fn: () => applyAspectCrop(9, 16) },
                    { label: '4:5', fn: () => applyAspectCrop(4, 5) },
                  ].map((p) => (
                    <button key={p.label} onClick={p.fn} className="py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 text-xs font-bold text-slate-700">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {[
                    { label: 'X', val: cropX, set: setCropX, max: origW - 1 },
                    { label: 'Y', val: cropY, set: setCropY, max: origH - 1 },
                    { label: 'Width', val: cropW, set: (v: number) => { setCropW(v); setTargetW(v); }, max: origW },
                    { label: 'Height', val: cropH, set: (v: number) => { setCropH(v); setTargetH(v); }, max: origH },
                  ].map((f) => (
                    <label key={f.label} className="text-xs font-semibold text-slate-600">
                      {f.label}
                      <input
                        type="number"
                        min={f.label === 'X' || f.label === 'Y' ? 0 : 1}
                        max={f.max}
                        value={f.val}
                        onChange={(e) => f.set(Math.max(0, Math.min(f.max, Number(e.target.value) || 0)))}
                        className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {tab === 'transform' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setRotateDeg((d) => (d - 90 + 360) % 360)} className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700">
                    <RotateCw size={14} className="-scale-x-100" /> -90°
                  </button>
                  <button onClick={() => setRotateDeg((d) => (d + 90) % 360)} className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700">
                    <RotateCw size={14} /> +90°
                  </button>
                  <button onClick={() => setFlipH((v) => !v)} className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${flipH ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-700'}`}>
                    <FlipHorizontal size={14} /> Flip H
                  </button>
                  <button onClick={() => setFlipV((v) => !v)} className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${flipV ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-700'}`}>
                    <FlipVertical size={14} /> Flip V
                  </button>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                    <span>Fine Angle</span>
                    <span>{rotateDeg}°</span>
                  </div>
                  <input type="range" min={0} max={359} value={rotateDeg} onChange={(e) => setRotateDeg(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              </div>
            )}

            {tab === 'resize' && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} className="accent-indigo-600" />
                  Lock Aspect Ratio
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Width (px)
                    <input
                      type="number"
                      min={1}
                      value={targetW}
                      onChange={(e) => {
                        const w = Math.max(1, Number(e.target.value) || 1);
                        setTargetW(w);
                        if (lockRatio && cropW > 0) setTargetH(Math.max(1, Math.round((w * cropH) / cropW)));
                      }}
                      className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    Height (px)
                    <input
                      type="number"
                      min={1}
                      value={targetH}
                      onChange={(e) => {
                        const h = Math.max(1, Number(e.target.value) || 1);
                        setTargetH(h);
                        if (lockRatio && cropH > 0) setTargetW(Math.max(1, Math.round((h * cropW) / cropH)));
                      }}
                      className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0.25, 0.5, 0.75, 2].map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setTargetW(Math.max(1, Math.round(cropW * s)));
                        setTargetH(Math.max(1, Math.round(cropH * s)));
                      }}
                      className="py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 text-[11px] font-bold text-slate-700"
                    >
                      {s * 100}%
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Output Settings */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Format</span>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold bg-white"
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>
              {format !== 'image/png' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                    <span>Quality</span>
                    <span>{quality}%</span>
                  </div>
                  <input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
