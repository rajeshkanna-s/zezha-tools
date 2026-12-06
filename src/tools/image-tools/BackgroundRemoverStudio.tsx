import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Eraser, Download, Loader2 } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, loadImageElement } from '../shared/download';
import { runImageEffect } from '@/workers/workerHelpers';

export type BgPreset = 'remove-background' | 'remove-white-background' | 'signature-extractor' | 'green-screen-remover';

const BG_CFG: Record<BgPreset, { title: string; subtitle: string; mode: 'bg-flood' | 'bg-chroma' | 'bg-signature'; defTol: number; defColor: string }> = {
  'remove-background': { title: 'Remove Solid Background', subtitle: 'Make plain or white backgrounds transparent locally in a Web Worker', mode: 'bg-flood', defTol: 24, defColor: '#ffffff' },
  'remove-white-background': { title: 'Remove White Background', subtitle: 'Strip white studio/product backgrounds cleanly to transparent PNG', mode: 'bg-flood', defTol: 28, defColor: '#ffffff' },
  'signature-extractor': { title: 'Signature Extractor', subtitle: 'Extract dark ink handwritten signatures onto crisp transparent PNGs', mode: 'bg-signature', defTol: 185, defColor: '#ffffff' },
  'green-screen-remover': { title: 'Green Screen Remover', subtitle: 'Chroma-key green or blue screen backdrops to transparent PNGs', mode: 'bg-chroma', defTol: 38, defColor: '#00ff00' },
};

export const BackgroundRemoverStudio: React.FC<{ preset?: BgPreset }> = ({ preset = 'remove-background' }) => {
  const cfg = BG_CFG[preset];
  const [tolerance, setTolerance] = useState(cfg.defTol);
  const [feather, setFeather] = useState(18);
  const [chromaColor, setChromaColor] = useState(cfg.defColor);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const origRef = useRef<ImageData | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setTolerance(BG_CFG[preset].defTol);
    setChromaColor(BG_CFG[preset].defColor);
  }, [preset]);

  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const u = URL.createObjectURL(f);
    try {
      const img = await loadImageElement(u);
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      origRef.current = ctx.getImageData(0, 0, c.width, c.height);
      setFile(f);
    } finally {
      URL.revokeObjectURL(u);
    }
  };

  const process = useCallback(async () => {
    const orig = origRef.current;
    const canvas = canvasRef.current;
    if (!orig || !canvas) return;
    setLoading(true);
    try {
      const result = await runImageEffect(cfg.mode, orig, {
        tolerance,
        threshold: tolerance,
        feather,
        color1: chromaColor,
      });
      canvas.width = result.width;
      canvas.height = result.height;
      canvas.getContext('2d')?.putImageData(result, 0, 0);
    } finally {
      setLoading(false);
    }
  }, [cfg.mode, tolerance, feather, chromaColor]);

  useEffect(() => {
    if (file) void process();
  }, [file, process]);

  const downloadPng = async () => {
    if (!canvasRef.current || !file) return;
    const blob = await canvasToBlob(canvasRef.current, 'image/png');
    downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-transparent.png`);
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Eraser}
      gradient="from-emerald-500 to-teal-600 shadow-emerald-200"
      actions={
        file && (
          <button onClick={downloadPng} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-md">
            <Download size={14} /> Download Transparent PNG
          </button>
        )
      }
    >
      {!file ? (
        <FileDropArea accept="image/*" onFiles={onFiles} title="Drop an image to make background transparent" badges={['PNG', 'JPG', 'WEBP']} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-3 mb-3 border-b border-slate-100">
              <span className="font-semibold text-slate-700 truncate">{file.name}</span>
              <div className="flex items-center gap-2">
                {loading && <Loader2 size={14} className="animate-spin text-emerald-600" />}
                <button onClick={() => setFile(null)} className="text-indigo-600 font-semibold hover:underline">Change</button>
              </div>
            </div>
            <div className="min-h-[280px] rounded-xl bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:14px_14px] bg-slate-50 flex items-center justify-center p-4">
              <canvas ref={canvasRef} className="max-w-full max-h-[55vh] rounded-lg object-contain" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>{cfg.mode === 'bg-signature' ? 'Ink Brightness Cutoff' : 'Color Tolerance'}</span>
                <span>{tolerance}{cfg.mode === 'bg-signature' ? '' : '%'}</span>
              </div>
              <input
                type="range"
                min={cfg.mode === 'bg-signature' ? 60 : 2}
                max={cfg.mode === 'bg-signature' ? 245 : 80}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            {cfg.mode !== 'bg-signature' && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Edge Feathering</span>
                  <span>{feather}%</span>
                </div>
                <input type="range" min={0} max={60} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
            )}

            {cfg.mode === 'bg-chroma' && (
              <label className="text-xs font-semibold text-slate-600 block">
                Key Background Color
                <input type="color" value={chromaColor} onChange={(e) => setChromaColor(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-slate-200 cursor-pointer" />
              </label>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
