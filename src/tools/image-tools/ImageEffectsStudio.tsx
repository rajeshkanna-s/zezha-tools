import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Sparkles, Download, Loader2 } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, loadImageElement } from '../shared/download';
import { runImageEffect } from '@/workers/workerHelpers';
import type { ImageEffectMode } from '@/workers/imageEffects.worker';

export type EffectPresetId =
  | 'image-effects' | 'grayscale-image' | 'sepia-filter' | 'invert-image'
  | 'duotone-generator' | 'posterize-image' | 'threshold-image' | 'emboss-image'
  | 'edge-detection' | 'photo-to-sketch' | 'halftone-generator' | 'pixel-art-maker'
  | 'colorize-image' | 'vignette-effect' | 'film-grain' | 'blur-image'
  | 'sharpen-image' | 'gamma-correction' | 'hue-shift' | 'solarize-image';

const EFFECT_CONFIG: Record<EffectPresetId, { title: string; subtitle: string; mode: ImageEffectMode }> = {
  'image-effects': { title: 'Image Effects Studio', subtitle: 'Apply 19 GPU/Worker pixel filters & artistic effects locally', mode: 'duotone' },
  'grayscale-image': { title: 'Grayscale Image', subtitle: 'Convert photos to crisp perceptual black & white', mode: 'grayscale' },
  'sepia-filter': { title: 'Sepia Filter', subtitle: 'Add warm vintage sepia toning with adjustable intensity', mode: 'sepia' },
  'invert-image': { title: 'Invert Colors', subtitle: 'Create negative/inverted color images in one click', mode: 'invert' },
  'duotone-generator': { title: 'Duotone Generator', subtitle: 'Map image shadows & highlights to two custom brand colors', mode: 'duotone' },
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
  { mode: 'grayscale', label: 'Grayscale' },
  { mode: 'sepia', label: 'Sepia' },
  { mode: 'invert', label: 'Invert' },
  { mode: 'duotone', label: 'Duotone' },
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

export const ImageEffectsStudio: React.FC<{ preset?: EffectPresetId }> = ({ preset = 'image-effects' }) => {
  const cfg = EFFECT_CONFIG[preset];
  const [mode, setMode] = useState<ImageEffectMode>(cfg.mode);
  const [intensity, setIntensity] = useState(55);
  const [levels, setLevels] = useState(5);
  const [color1, setColor1] = useState('#1e1b4b');
  const [color2, setColor2] = useState('#818cf8');
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);

  const origDataRef = useRef<ImageData | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setMode(EFFECT_CONFIG[preset].mode);
  }, [preset]);

  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    try {
      const img = await loadImageElement(url);
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      origDataRef.current = ctx.getImageData(0, 0, c.width, c.height);
      setFile(f);
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const apply = useCallback(async () => {
    const base = origDataRef.current;
    const canvas = canvasRef.current;
    if (!base || !canvas) return;
    setProcessing(true);
    try {
      const result = await runImageEffect(mode, base, { intensity, levels, color1, color2 });
      canvas.width = result.width;
      canvas.height = result.height;
      canvas.getContext('2d')?.putImageData(result, 0, 0);
    } finally {
      setProcessing(false);
    }
  }, [mode, intensity, levels, color1, color2]);

  useEffect(() => {
    if (file) void apply();
  }, [file, apply]);

  const handleDownload = async () => {
    if (!canvasRef.current || !file) return;
    const blob = await canvasToBlob(canvasRef.current, 'image/png');
    downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-${mode}.png`);
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Sparkles}
      gradient="from-fuchsia-500 to-indigo-600 shadow-fuchsia-200"
      actions={
        file && (
          <button onClick={handleDownload} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
            <Download size={14} /> Download PNG
          </button>
        )
      }
    >
      {!file ? (
        <FileDropArea accept="image/*" onFiles={onFiles} title="Drop an image to apply effects" hint="Runs in a dedicated Web Worker — zero lag" badges={['PNG', 'JPG', 'WEBP']} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-3 mb-3 border-b border-slate-100">
              <span className="font-semibold text-slate-700 truncate">{file.name}</span>
              <div className="flex items-center gap-2">
                {processing && <Loader2 size={14} className="animate-spin text-indigo-600" />}
                <button onClick={() => setFile(null)} className="text-indigo-600 font-semibold hover:underline">Change Image</button>
              </div>
            </div>
            <div className="min-h-[280px] sm:min-h-[380px] rounded-xl bg-slate-50 flex items-center justify-center p-3">
              <canvas ref={canvasRef} className="max-w-full max-h-[55vh] rounded-lg shadow-sm object-contain" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">Effect Mode</label>
              <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                {ALL_MODES.map((m) => (
                  <button
                    key={m.mode}
                    onClick={() => setMode(m.mode)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left border transition-all ${
                      mode === m.mode ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'posterize' && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Color Levels</span>
                  <span>{levels}</span>
                </div>
                <input type="range" min={2} max={16} value={levels} onChange={(e) => setLevels(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}

            {(mode === 'duotone' || mode === 'colorize') && (
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-600">
                  {mode === 'duotone' ? 'Shadow Color' : 'Tint Color'}
                  <input type="color" value={color1} onChange={(e) => setColor1(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-slate-200 cursor-pointer" />
                </label>
                {mode === 'duotone' && (
                  <label className="text-xs font-semibold text-slate-600">
                    Highlight Color
                    <input type="color" value={color2} onChange={(e) => setColor2(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-slate-200 cursor-pointer" />
                  </label>
                )}
              </div>
            )}

            {!['grayscale', 'invert', 'emboss', 'edge', 'sketch'].includes(mode) && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Intensity / Parameter</span>
                  <span>{intensity}%</span>
                </div>
                <input type="range" min={1} max={100} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
