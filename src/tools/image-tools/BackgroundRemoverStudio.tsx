import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Eraser, Download, Loader2, Pipette, SplitSquareHorizontal, Eye, Scissors } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { runImageEffect } from '@/workers/workerHelpers';

export type BgPreset = 'remove-background' | 'remove-white-background' | 'signature-extractor' | 'green-screen-remover';

type BackdropId = 'checker' | 'white' | 'dark' | 'blue' | 'green';

const BG_CFG: Record<BgPreset, { title: string; subtitle: string; mode: 'bg-flood' | 'bg-chroma' | 'bg-signature'; defTol: number; defColor: string }> = {
  'remove-background': { title: 'Remove Solid Background', subtitle: 'Click any background pixel to sample & remove backgrounds cleanly locally', mode: 'bg-flood', defTol: 24, defColor: '#ffffff' },
  'remove-white-background': { title: 'Remove White Background', subtitle: 'Strip white studio/product backgrounds cleanly to transparent PNG', mode: 'bg-flood', defTol: 28, defColor: '#ffffff' },
  'signature-extractor': { title: 'Signature Extractor', subtitle: 'Extract dark ink handwritten signatures onto crisp auto-trimmed transparent PNGs', mode: 'bg-signature', defTol: 185, defColor: '#ffffff' },
  'green-screen-remover': { title: 'Green Screen Remover', subtitle: 'Chroma-key green or blue screen backdrops with click-to-sample eyedropper', mode: 'bg-chroma', defTol: 38, defColor: '#00ff00' },
};

const BACKDROPS: { id: BackdropId; label: string; style: React.CSSProperties }[] = [
  {
    id: 'checker',
    label: 'Transparent',
    style: {
      backgroundImage: 'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
      backgroundSize: '16px 16px',
      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
      backgroundColor: '#ffffff',
    },
  },
  { id: 'white', label: 'White', style: { backgroundColor: '#ffffff' } },
  { id: 'dark', label: 'Dark', style: { backgroundColor: '#0f172a' } },
  { id: 'blue', label: 'Blue', style: { backgroundColor: '#2563eb' } },
  { id: 'green', label: 'Green', style: { backgroundColor: '#16a34a' } },
];

function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export const BackgroundRemoverStudio: React.FC<{ preset?: BgPreset }> = ({ preset = 'remove-background' }) => {
  const cfg = BG_CFG[preset];
  const [tolerance, setTolerance] = useState(cfg.defTol);
  const [feather, setFeather] = useState(18);
  const [chromaColor, setChromaColor] = useState(cfg.defColor);
  const [useGlobalKey, setUseGlobalKey] = useState(cfg.mode === 'bg-chroma');
  const [seedPt, setSeedPt] = useState<[number, number] | null>(null);
  const [usePickedColor, setUsePickedColor] = useState(cfg.mode === 'bg-chroma');
  const [eyedropper, setEyedropper] = useState(false);

  const [backdrop, setBackdrop] = useState<BackdropId>('checker');
  const [replaceBg, setReplaceBg] = useState(false);
  const [replaceColor, setReplaceColor] = useState('#ffffff');
  const [autoTrim, setAutoTrim] = useState(preset === 'signature-extractor');

  const [splitMode, setSplitMode] = useState(true);
  const [splitPos, setSplitPos] = useState(50);
  const [holdOriginal, setHoldOriginal] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [origUrl, setOrigUrl] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [loading, setLoading] = useState(false);

  const origRef = useRef<ImageData | null>(null);
  const processedRef = useRef<ImageData | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingSplitRef = useRef(false);

  useEffect(() => {
    setTolerance(BG_CFG[preset].defTol);
    setChromaColor(BG_CFG[preset].defColor);
    setUseGlobalKey(BG_CFG[preset].mode === 'bg-chroma');
    setUsePickedColor(BG_CFG[preset].mode === 'bg-chroma');
    setAutoTrim(preset === 'signature-extractor');
    setSeedPt(null);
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
    const u = URL.createObjectURL(f);
    const img = await loadImageElement(u);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const idata = ctx.getImageData(0, 0, c.width, c.height);
    origRef.current = idata;
    setDims({ w: c.width, h: c.height });
    setOrigUrl(u);
    setSeedPt(null);
    if (cfg.mode === 'bg-flood') {
      // Sample top-left pixel as initial visual indicator
      setChromaColor(rgbToHex(idata.data[0], idata.data[1], idata.data[2]));
    }
    setFile(f);
  };

  const process = useCallback(async () => {
    const orig = origRef.current;
    if (!orig) return;
    setLoading(true);
    try {
      const effectiveMode = cfg.mode === 'bg-signature' ? 'bg-signature' : useGlobalKey ? 'bg-chroma' : 'bg-flood';
      const params: Record<string, number | string> = {
        tolerance,
        threshold: tolerance,
        feather,
        color1: chromaColor,
        useColor: usePickedColor ? 1 : 0,
      };
      if (seedPt && !useGlobalKey) {
        params.seedX = seedPt[0];
        params.seedY = seedPt[1];
      }
      const result = await runImageEffect(effectiveMode, orig, params);
      processedRef.current = result;

      const c = document.createElement('canvas');
      c.width = result.width;
      c.height = result.height;
      const ctx = c.getContext('2d')!;
      if (replaceBg) {
        ctx.fillStyle = replaceColor;
        ctx.fillRect(0, 0, c.width, c.height);
        const tmp = document.createElement('canvas');
        tmp.width = result.width;
        tmp.height = result.height;
        tmp.getContext('2d')!.putImageData(result, 0, 0);
        ctx.drawImage(tmp, 0, 0);
      } else {
        ctx.putImageData(result, 0, 0);
      }
      const blob = await canvasToBlob(c, 'image/png');
      const nextUrl = URL.createObjectURL(blob);
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } finally {
      setLoading(false);
    }
  }, [cfg.mode, useGlobalKey, tolerance, feather, chromaColor, usePickedColor, seedPt, replaceBg, replaceColor]);

  useEffect(() => {
    if (file) void process();
  }, [file, process]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!eyedropper || !origRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const orig = origRef.current;
    const px = Math.min(orig.width - 1, Math.floor(rx * orig.width));
    const py = Math.min(orig.height - 1, Math.floor(ry * orig.height));
    const idx = (py * orig.width + px) * 4;
    const hex = rgbToHex(orig.data[idx], orig.data[idx + 1], orig.data[idx + 2]);
    setChromaColor(hex);
    setUsePickedColor(true);
    setSeedPt([px, py]);
    setEyedropper(false);
  };

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setSplitPos(pct);
  };

  const buildExportCanvas = (): HTMLCanvasElement | null => {
    const res = processedRef.current;
    if (!res) return null;
    let minX = 0, minY = 0, maxX = res.width - 1, maxY = res.height - 1;
    if (autoTrim) {
      let found = false;
      minX = res.width; minY = res.height; maxX = 0; maxY = 0;
      const d = res.data;
      for (let y = 0; y < res.height; y++) {
        for (let x = 0; x < res.width; x++) {
          if (d[(y * res.width + x) * 4 + 3] > 12) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            found = true;
          }
        }
      }
      if (!found) {
        minX = 0; minY = 0; maxX = res.width - 1; maxY = res.height - 1;
      } else {
        const pad = 8;
        minX = Math.max(0, minX - pad);
        minY = Math.max(0, minY - pad);
        maxX = Math.min(res.width - 1, maxX + pad);
        maxY = Math.min(res.height - 1, maxY + pad);
      }
    }
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const tmp = document.createElement('canvas');
    tmp.width = res.width;
    tmp.height = res.height;
    tmp.getContext('2d')!.putImageData(res, 0, 0);

    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d')!;
    if (replaceBg) {
      ctx.fillStyle = replaceColor;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(tmp, minX, minY, w, h, 0, 0, w, h);
    return out;
  };

  const downloadPng = async () => {
    if (!file) return;
    const out = buildExportCanvas();
    if (!out) return;
    const blob = await canvasToBlob(out, 'image/png');
    downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-${replaceBg ? 'replaced' : 'transparent'}.png`);
  };

  const activeBackdrop = BACKDROPS.find((b) => b.id === backdrop) || BACKDROPS[0];

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Eraser}
      gradient="from-emerald-500 to-teal-600 shadow-emerald-200"
      actions={
        file && (
          <div className="flex flex-wrap items-center gap-1.5">
            {cfg.mode !== 'bg-signature' && (
              <button
                onClick={() => setEyedropper((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                  eyedropper
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50'
                }`}
              >
                <Pipette size={14} /> {eyedropper ? 'Click Image to Sample' : 'Pick Color'}
              </button>
            )}
            <button
              onClick={() => setSplitMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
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
            <button onClick={downloadPng} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-md">
              <Download size={14} /> Download {replaceBg ? 'PNG' : 'Transparent PNG'}
            </button>
          </div>
        )
      }
    >
      {!file ? (
        <FileDropArea
          accept="image/*"
          onFiles={onFiles}
          title="Drop an image to remove background"
          hint="Supports click-to-pick eyedropper, before/after slider, edge feathering & backdrop preview"
          badges={['PNG', 'JPG', 'WEBP']}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Interactive Before / After Preview */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{file.name}</span>
                <span className="font-mono text-[11px]">{dims.w}×{dims.h} · {formatBytes(file.size)}</span>
              </div>
              <div className="flex items-center gap-2">
                {loading && <Loader2 size={14} className="animate-spin text-emerald-600" />}
                <button onClick={() => setFile(null)} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">Change</button>
              </div>
            </div>

            {eyedropper && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                <span>Eyedropper active — click anywhere on the photo to sample the background color to remove.</span>
                <button onClick={() => setEyedropper(false)} className="underline ml-2">Cancel</button>
              </div>
            )}

            <div className="flex-1 min-h-[300px] sm:min-h-[400px] rounded-xl bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-4 overflow-hidden select-none">
              <div
                ref={stageRef}
                onClick={handleStageClick}
                onPointerMove={(e) => { if (draggingSplitRef.current) updateSplitFromClientX(e.clientX); }}
                onPointerUp={() => { draggingSplitRef.current = false; }}
                onPointerLeave={() => { draggingSplitRef.current = false; }}
                style={replaceBg ? { backgroundColor: replaceColor } : activeBackdrop.style}
                className={`relative inline-block max-w-full max-h-[55vh] rounded-lg overflow-hidden shadow-md touch-none ${eyedropper ? 'cursor-crosshair ring-2 ring-emerald-500' : ''}`}
              >
                {/* Result layer (base) */}
                {resultUrl && (
                  <img
                    src={holdOriginal ? origUrl : resultUrl}
                    alt="Background removed result"
                    draggable={false}
                    className="max-w-full max-h-[55vh] block object-contain pointer-events-none"
                  />
                )}

                {/* Original split overlay */}
                {splitMode && !holdOriginal && !eyedropper && origUrl && resultUrl && (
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
                      <div className="absolute w-7 h-7 rounded-full bg-white border-2 border-emerald-600 shadow-md flex items-center justify-center text-emerald-700 text-[10px] font-black">
                        ↔
                      </div>
                    </div>
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-bold pointer-events-none">Original</span>
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-bold pointer-events-none">Removed</span>
                  </>
                )}
              </div>
            </div>

            {/* Preview Backdrop Switcher */}
            {!replaceBg && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Preview Backdrop (inspection only):</span>
                <div className="flex items-center gap-1.5">
                  {BACKDROPS.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => setBackdrop(b.id)}
                      title={b.label}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                        backdrop === b.id
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-sm border border-slate-300" style={b.style} />
                      <span className="hidden sm:inline">{b.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Controls Sidebar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
            {cfg.mode !== 'bg-signature' && (
              <div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">Removal Algorithm</span>
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  <button
                    onClick={() => setUseGlobalKey(false)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${!useGlobalKey ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-xs' : 'text-slate-500'}`}
                  >
                    Edge Flood
                  </button>
                  <button
                    onClick={() => { setUseGlobalKey(true); setUsePickedColor(true); }}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${useGlobalKey ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-xs' : 'text-slate-500'}`}
                  >
                    Global Color Key
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  {useGlobalKey ? 'Removes matching color everywhere (great for green screens & logo holes).' : 'Flood-fills from borders or clicked seed point, protecting subject interior.'}
                </p>
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <span>{cfg.mode === 'bg-signature' ? 'Ink Brightness Cutoff' : 'Color Tolerance'}</span>
                <span className="font-mono">{tolerance}{cfg.mode === 'bg-signature' ? '' : '%'}</span>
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
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Edge Feathering</span>
                    <span className="font-mono">{feather}%</span>
                  </div>
                  <input type="range" min={0} max={60} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-emerald-600" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span>Key Color</span>
                    <span className="font-mono text-[11px] uppercase">{chromaColor}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={chromaColor}
                      onChange={(e) => { setChromaColor(e.target.value); setUsePickedColor(true); }}
                      className="w-12 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                    <button
                      onClick={() => setEyedropper((v) => !v)}
                      className={`flex-1 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                        eyedropper
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      <Pipette size={13} /> Sample from Image
                    </button>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    {[
                      { c: '#ffffff', l: 'White' },
                      { c: '#00ff00', l: 'Green' },
                      { c: '#0000ff', l: 'Blue' },
                      { c: '#000000', l: 'Black' },
                    ].map((sw) => (
                      <button
                        key={sw.c}
                        onClick={() => { setChromaColor(sw.c); setUsePickedColor(true); }}
                        className="flex-1 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold flex items-center justify-center gap-1 text-slate-600 dark:text-slate-300"
                      >
                        <span className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{ backgroundColor: sw.c }} />
                        {sw.l}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input type="checkbox" checked={autoTrim} onChange={(e) => setAutoTrim(e.target.checked)} className="accent-emerald-600" />
                <Scissors size={13} className="text-emerald-600" />
                Auto-trim transparent margins on export
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input type="checkbox" checked={replaceBg} onChange={(e) => setReplaceBg(e.target.checked)} className="accent-emerald-600" />
                Replace background with solid color
              </label>

              {replaceBg && (
                <div className="flex items-center gap-2 pl-5">
                  <input type="color" value={replaceColor} onChange={(e) => setReplaceColor(e.target.value)} className="w-10 h-8 rounded-lg border border-slate-200 cursor-pointer" />
                  <div className="flex gap-1">
                    {['#ffffff', '#0f172a', '#dbeafe', '#fef3c7', '#fce7f3'].map((c) => (
                      <button
                        key={c}
                        onClick={() => setReplaceColor(c)}
                        className="w-6 h-6 rounded-md border border-slate-300"
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
