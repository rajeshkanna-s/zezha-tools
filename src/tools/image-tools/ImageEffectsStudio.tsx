import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Sparkles, Download, Loader2, SplitSquareHorizontal, Eye, ArrowLeftRight, RefreshCw } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { runImageEffect } from '@/workers/workerHelpers';
import type { ImageEffectMode } from '@/workers/imageEffects.worker';

export type EffectPresetId =
  | 'image-effects' | 'grayscale-image' | 'sepia-filter' | 'invert-image'
  | 'duotone-generator' | 'posterize-image' | 'threshold-image' | 'emboss-image'
  | 'edge-detection' | 'photo-to-sketch' | 'halftone-generator' | 'pixel-art-maker'
  | 'colorize-image' | 'vignette-effect' | 'film-grain' | 'blur-image'
  | 'sharpen-image' | 'gamma-correction' | 'hue-shift' | 'solarize-image';

const EFFECT_CONFIG: Record<EffectPresetId, { title: string; subtitle: string; mode: ImageEffectMode }> = {
  'image-effects': { title: 'Image Effects Studio', subtitle: 'Apply 19 Web Worker pixel filters & artistic effects with live before/after compare', mode: 'duotone' },
  'grayscale-image': { title: 'Grayscale Image', subtitle: 'Convert photos to crisp perceptual black & white', mode: 'grayscale' },
  'sepia-filter': { title: 'Sepia Filter', subtitle: 'Add warm vintage sepia toning with adjustable intensity', mode: 'sepia' },
  'invert-image': { title: 'Invert Colors', subtitle: 'Create negative/inverted color images in one click', mode: 'invert' },
  'duotone-generator': { title: 'Duotone Generator', subtitle: 'Map image shadows & highlights to designer two-tone brand palettes', mode: 'duotone' },
  'posterize-image': { title: 'Posterize Image', subtitle: 'Reduce color levels for bold graphic-novel poster styling', mode: 'posterize' },
  'threshold-image': { title: 'Threshold (B&W)', subtitle: 'Convert images into high-contrast pure black & white masks', mode: 'threshold' },
  'emboss-image': { title: 'Emboss Effect', subtitle: 'Apply 3D directional relief embossing via convolution', mode: 'emboss' },
  'edge-detection': { title: 'Edge Detection', subtitle: 'Highlight object outlines and contours with Laplacian filtering', mode: 'edge' },
  'photo-to-sketch': { title: 'Photo to Sketch', subtitle: 'Transform photographs into clean pencil-style line sketches', mode: 'sketch' },
  'halftone-generator': { title: 'Halftone Dot Generator', subtitle: 'Turn photos into retro print-style halftone dot matrices', mode: 'halftone' },
  'pixel-art-maker': { title: 'Pixel Art Maker', subtitle: 'Pixelate photos into crisp retro 8-bit / 16-bit sprites', mode: 'pixelate' },
  'colorize-image': { title: 'Colorize / Tint Image', subtitle: 'Apply custom monochrome color washes to any photo', mode: 'colorize' },
  'vignette-effect': { title: 'Vignette Effect', subtitle: 'Add soft radial edge darkening to draw focus to the center', mode: 'vignette' },
  'film-grain': { title: 'Film Grain', subtitle: 'Add realistic analog photographic grain texture', mode: 'grain' },
  'blur-image': { title: 'Blur Image', subtitle: 'Smooth Gaussian-like convolution blur directly in a Web Worker', mode: 'blur' },
  'sharpen-image': { title: 'Sharpen Image', subtitle: 'Enhance edge clarity and micro-contrast locally', mode: 'sharpen' },
  'gamma-correction': { title: 'Gamma Correction', subtitle: 'Adjust midtone luminance curve precisely', mode: 'gamma' },
  'hue-shift': { title: 'Hue Shift', subtitle: 'Rotate image color spectrum across 360 degrees', mode: 'hue' },
  'solarize-image': { title: 'Solarize Image', subtitle: 'Invert tones selectively above a brightness threshold', mode: 'solarize' },
};

const ALL_MODES: { mode: ImageEffectMode; label: string }[] = [
  { mode: 'duotone', label: 'Duotone' },
  { mode: 'grayscale', label: 'Grayscale' },
  { mode: 'sepia', label: 'Sepia' },
  { mode: 'invert', label: 'Invert' },
  { mode: 'colorize', label: 'Colorize' },
  { mode: 'posterize', label: 'Posterize' },
  { mode: 'threshold', label: 'Threshold' },
  { mode: 'emboss', label: 'Emboss' },
  { mode: 'edge', label: 'Edge Detect' },
  { mode: 'sketch', label: 'Sketch' },
  { mode: 'halftone', label: 'Halftone' },
  { mode: 'pixelate', label: 'Pixel Art' },
  { mode: 'vignette', label: 'Vignette' },
  { mode: 'grain', label: 'Film Grain' },
  { mode: 'blur', label: 'Blur' },
  { mode: 'sharpen', label: 'Sharpen' },
  { mode: 'gamma', label: 'Gamma' },
  { mode: 'hue', label: 'Hue Shift' },
  { mode: 'solarize', label: 'Solarize' },
];

const DUOTONE_PRESETS = [
  { name: 'Indigo Glow', c1: '#1e1b4b', c2: '#818cf8' },
  { name: 'Cyber Neon', c1: '#111827', c2: '#06b6d4' },
  { name: 'Sunset Coral', c1: '#4c1d95', c2: '#fb7185' },
  { name: 'Spotify Mint', c1: '#064e3b', c2: '#34d399' },
  { name: 'Noir Gold', c1: '#18181b', c2: '#fbbf24' },
  { name: 'Berry Pop', c1: '#4a044e', c2: '#f472b6' },
  { name: 'Oceanic', c1: '#0c4a6e', c2: '#38bdf8' },
  { name: 'Warm Retro', c1: '#451a03', c2: '#fdba74' },
];

export const ImageEffectsStudio: React.FC<{ preset?: EffectPresetId }> = ({ preset = 'image-effects' }) => {
  const cfg = EFFECT_CONFIG[preset];
  const [mode, setMode] = useState<ImageEffectMode>(cfg.mode);
  const [intensity, setIntensity] = useState(55);
  const [levels, setLevels] = useState(5);
  const [color1, setColor1] = useState('#1e1b4b');
  const [color2, setColor2] = useState('#818cf8');
  const [format, setFormat] = useState<'image/png' | 'image/webp' | 'image/jpeg'>('image/png');
  const [quality, setQuality] = useState(92);

  const [file, setFile] = useState<File | null>(null);
  const [origUrl, setOrigUrl] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [estBytes, setEstBytes] = useState<number | null>(null);
  const [processing, setProcessing] = useState(false);

  const [splitMode, setSplitMode] = useState(true);
  const [splitPos, setSplitPos] = useState(50);
  const [holdOriginal, setHoldOriginal] = useState(false);

  const origDataRef = useRef<ImageData | null>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingSplitRef = useRef(false);

  useEffect(() => {
    setMode(EFFECT_CONFIG[preset].mode);
  }, [preset]);

  useEffect(() => {
    return () => {
      if (origUrl) URL.revokeObjectURL(origUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [origUrl, resultUrl]);

  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (origUrl) URL.revokeObjectURL(origUrl);
    const url = URL.createObjectURL(f);
    const img = await loadImageElement(url);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    origDataRef.current = ctx.getImageData(0, 0, c.width, c.height);
    setDims({ w: c.width, h: c.height });
    setOrigUrl(url);
    setFile(f);
  };

  const apply = useCallback(async () => {
    const base = origDataRef.current;
    if (!base) return;
    setProcessing(true);
    try {
      const result = await runImageEffect(mode, base, { intensity, levels, color1, color2 });
      const c = document.createElement('canvas');
      c.width = result.width;
      c.height = result.height;
      c.getContext('2d')?.putImageData(result, 0, 0);
      resultCanvasRef.current = c;

      const blob = await canvasToBlob(c, format, quality / 100);
      setEstBytes(blob.size);
      const nextUrl = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } finally {
      setProcessing(false);
    }
  }, [mode, intensity, levels, color1, color2, format, quality]);

  useEffect(() => {
    if (file) void apply();
  }, [file, apply]);

  const handleDownload = async () => {
    const c = resultCanvasRef.current;
    if (!c || !file) return;
    const blob = await canvasToBlob(c, format, quality / 100);
    const ext = format === 'image/jpeg' ? 'jpg' : format.split('/')[1];
    downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-${mode}.${ext}`);
  };

  const updateSplit = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setSplitPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Sparkles}
      gradient="from-fuchsia-500 to-indigo-600 shadow-fuchsia-200"
      actions={
        file && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSplitMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${
                splitMode
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <SplitSquareHorizontal size={14} /> Split Compare
            </button>
            <button
              onPointerDown={() => setHoldOriginal(true)}
              onPointerUp={() => setHoldOriginal(false)}
              onPointerLeave={() => setHoldOriginal(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 select-none"
            >
              <Eye size={14} /> Hold Original
            </button>
            <button
              onClick={() => { setIntensity(55); setLevels(5); setColor1('#1e1b4b'); setColor2('#818cf8'); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              <RefreshCw size={13} /> Reset
            </button>
            <button onClick={handleDownload} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
              <Download size={14} /> Download {format.split('/')[1].toUpperCase()}
            </button>
          </div>
        )
      }
    >
      {!file ? (
        <FileDropArea accept="image/*" onFiles={onFiles} title="Drop an image to apply artistic effects" hint="Runs in a dedicated Web Worker with interactive Before/After slider" badges={['PNG', 'JPG', 'WEBP']} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Interactive Before / After Preview */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{file.name}</span>
                <span className="font-mono text-[11px]">{dims.w}×{dims.h}</span>
                {estBytes !== null && (
                  <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">~{formatBytes(estBytes)}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {processing && <Loader2 size={14} className="animate-spin text-indigo-600" />}
                <button onClick={() => setFile(null)} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">Change Image</button>
              </div>
            </div>

            <div className="flex-1 min-h-[300px] sm:min-h-[400px] rounded-xl bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-4 overflow-hidden select-none">
              <div
                ref={stageRef}
                onPointerMove={(e) => { if (draggingSplitRef.current) updateSplit(e.clientX); }}
                onPointerUp={() => { draggingSplitRef.current = false; }}
                onPointerLeave={() => { draggingSplitRef.current = false; }}
                className="relative inline-block max-w-full max-h-[55vh] rounded-lg overflow-hidden shadow-md touch-none"
              >
                {resultUrl && (
                  <img
                    src={holdOriginal ? origUrl : resultUrl}
                    alt="Processed effect"
                    draggable={false}
                    className="max-w-full max-h-[55vh] block object-contain pointer-events-none"
                  />
                )}

                {splitMode && !holdOriginal && origUrl && resultUrl && (
                  <>
                    <div
                      className="absolute inset-0 pointer-events-none overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                    >
                      <img src={origUrl} alt="Original" draggable={false} className="w-full h-full object-contain block" />
                    </div>
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        draggingSplitRef.current = true;
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      }}
                      style={{ left: `${splitPos}%` }}
                      className="absolute top-0 bottom-0 -translate-x-1/2 w-6 cursor-ew-resize flex items-center justify-center z-10"
                    >
                      <div className="w-0.5 h-full bg-white shadow-[0_0_4px_rgba(0,0,0,0.6)]" />
                      <div className="absolute w-7 h-7 rounded-full bg-white border-2 border-indigo-600 shadow-md flex items-center justify-center text-indigo-700 text-[10px] font-black">
                        ↔
                      </div>
                    </div>
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-bold pointer-events-none">Original</span>
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-indigo-600/90 text-white text-[10px] font-bold capitalize pointer-events-none">{mode}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-2">Effect Mode ({ALL_MODES.length})</label>
              <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                {ALL_MODES.map((m) => (
                  <button
                    key={m.mode}
                    onClick={() => setMode(m.mode)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left border transition-all ${
                      mode === m.mode
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'posterize' && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  <span>Color Levels</span>
                  <span className="font-mono">{levels}</span>
                </div>
                <input type="range" min={2} max={16} value={levels} onChange={(e) => setLevels(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}

            {(mode === 'duotone' || mode === 'colorize') && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {mode === 'duotone' ? 'Shadow Color' : 'Tint Color'}
                    <input type="color" value={color1} onChange={(e) => setColor1(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer" />
                  </label>
                  {mode === 'duotone' && (
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Highlight Color
                      <input type="color" value={color2} onChange={(e) => setColor2(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer" />
                    </label>
                  )}
                </div>

                {mode === 'duotone' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-500">Designer Palettes</span>
                      <button
                        onClick={() => { setColor1(color2); setColor2(color1); }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        <ArrowLeftRight size={11} /> Swap
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DUOTONE_PRESETS.map((p) => (
                        <button
                          key={p.name}
                          onClick={() => { setColor1(p.c1); setColor2(p.c2); }}
                          className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-indigo-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-white/50"
                            style={{ background: `linear-gradient(135deg, ${p.c1} 50%, ${p.c2} 50%)` }}
                          />
                          <span className="truncate">{p.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!['grayscale', 'invert', 'emboss', 'edge', 'sketch'].includes(mode) && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  <span>Intensity / Parameter</span>
                  <span className="font-mono">{intensity}%</span>
                </div>
                <input type="range" min={1} max={100} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}

            {/* Export Options */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Format</span>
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
              {format !== 'image/png' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Quality</span>
                    <span className="font-mono">{quality}%</span>
                  </div>
                  <input type="range" min={20} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
