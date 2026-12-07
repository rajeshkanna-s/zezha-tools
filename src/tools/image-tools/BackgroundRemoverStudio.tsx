import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Eraser, Download, Loader2, Pipette, SplitSquareHorizontal, Eye, Scissors, Sparkles } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { ContinueToBar } from '../shared/ContinueToBar';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { runImageEffect } from '@/workers/workerHelpers';
import { consumeToolHandoff, stageToolHandoff } from '@/utils/toolHandoff';

export type BgPreset = 'remove-background' | 'remove-white-background' | 'signature-extractor' | 'green-screen-remover';

type BackdropId = 'checker' | 'white' | 'dark' | 'blue' | 'green';
type AlgoMode = 'ai' | 'flood' | 'chroma';
type AiModelId = 'portrait' | 'objects';

const AI_MODELS: Record<AiModelId, { label: string; desc: string; url: string }> = {
  portrait: {
    label: 'AI Portrait / People',
    desc: 'Fast ~240 KB model tuned for people, hair & studio/outdoor portraits',
    url: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
  },
  objects: {
    label: 'AI Objects / Pets',
    desc: 'Multi-class DeepLabV3 (~1.2 MB) for pets, products, vehicles & people',
    url: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/latest/deeplab_v3.tflite',
  },
};

// Module-level cache so the MediaPipe segmenter loads once per model across images
const aiSegmenterCache = new Map<AiModelId, Promise<import('@mediapipe/tasks-vision').ImageSegmenter>>();

async function getAiSegmenter(modelId: AiModelId): Promise<import('@mediapipe/tasks-vision').ImageSegmenter> {
  const existing = aiSegmenterCache.get(modelId);
  if (existing) return existing;

  const initPromise = (async () => {
    const mp = await import('@mediapipe/tasks-vision');
    const vision = await mp.FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
    );
    const modelAssetPath = AI_MODELS[modelId].url;
    try {
      return await mp.ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate: 'GPU' },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    } catch {
      return await mp.ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate: 'CPU' },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    }
  })();

  aiSegmenterCache.set(modelId, initPromise);
  initPromise.catch(() => aiSegmenterCache.delete(modelId));
  return initPromise;
}

const BG_CFG: Record<BgPreset, { title: string; subtitle: string; mode: 'bg-flood' | 'bg-chroma' | 'bg-signature'; defAlgo: AlgoMode; defTol: number; defColor: string }> = {
  'remove-background': {
    title: 'AI & Solid Background Remover',
    subtitle: 'On-device AI cutout for people, pets & objects — plus click-to-sample flood & color key',
    mode: 'bg-flood',
    defAlgo: 'ai',
    defTol: 24,
    defColor: '#ffffff',
  },
  'remove-white-background': {
    title: 'Remove White Background',
    subtitle: 'Strip white studio/product backgrounds cleanly to transparent PNG (or switch to AI mode)',
    mode: 'bg-flood',
    defAlgo: 'flood',
    defTol: 28,
    defColor: '#ffffff',
  },
  'signature-extractor': {
    title: 'Signature Extractor',
    subtitle: 'Extract dark ink handwritten signatures onto crisp auto-trimmed transparent PNGs',
    mode: 'bg-signature',
    defAlgo: 'flood',
    defTol: 185,
    defColor: '#ffffff',
  },
  'green-screen-remover': {
    title: 'Green Screen Remover',
    subtitle: 'Chroma-key green or blue screen backdrops with click-to-sample eyedropper',
    mode: 'bg-chroma',
    defAlgo: 'chroma',
    defTol: 38,
    defColor: '#00ff00',
  },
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
  const [algo, setAlgo] = useState<AlgoMode>(cfg.defAlgo);
  const [aiModel, setAiModel] = useState<AiModelId>('portrait');
  const [aiThreshold, setAiThreshold] = useState(50);
  const [aiInvert, setAiInvert] = useState(false);
  const [aiStatus, setAiStatus] = useState('');

  const [tolerance, setTolerance] = useState(cfg.defTol);
  const [feather, setFeather] = useState(18);
  const [chromaColor, setChromaColor] = useState(cfg.defColor);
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
  const [errMsg, setErrMsg] = useState('');

  const origRef = useRef<ImageData | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const aiMaskCacheRef = useRef<{ model: AiModelId; width: number; height: number; fgConfidence: Float32Array } | null>(null);
  const processedRef = useRef<ImageData | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingSplitRef = useRef(false);

  useEffect(() => {
    setAlgo(BG_CFG[preset].defAlgo);
    setTolerance(BG_CFG[preset].defTol);
    setChromaColor(BG_CFG[preset].defColor);
    setUsePickedColor(BG_CFG[preset].mode === 'bg-chroma');
    setAutoTrim(preset === 'signature-extractor');
    setSeedPt(null);
    setErrMsg('');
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
    origCanvasRef.current = c;
    aiMaskCacheRef.current = null;
    setDims({ w: c.width, h: c.height });
    setOrigUrl(u);
    setSeedPt(null);
    setErrMsg('');
    if (cfg.mode === 'bg-flood') {
      setChromaColor(rgbToHex(idata.data[0], idata.data[1], idata.data[2]));
    }
    setFile(f);
  };

  const applyAiMaskToImageData = useCallback(
    (orig: ImageData, fgConfidence: Float32Array, maskW: number, maskH: number): ImageData => {
      const out = new ImageData(new Uint8ClampedArray(orig.data), orig.width, orig.height);
      const d = out.data;
      const thr = aiThreshold / 100;
      const soft = Math.max(0.01, (feather / 100) * 0.45);
      const lo = Math.max(0, thr - soft);
      const hi = Math.min(1, thr + soft);
      const span = Math.max(0.001, hi - lo);

      for (let y = 0; y < orig.height; y++) {
        const my = Math.min(maskH - 1, Math.floor((y / orig.height) * maskH));
        for (let x = 0; x < orig.width; x++) {
          const mx = Math.min(maskW - 1, Math.floor((x / orig.width) * maskW));
          let conf = fgConfidence[my * maskW + mx];
          if (aiInvert) conf = 1 - conf;
          const alphaFactor = conf <= lo ? 0 : conf >= hi ? 1 : (conf - lo) / span;
          const idx = (y * orig.width + x) * 4;
          d[idx + 3] = Math.round(d[idx + 3] * alphaFactor);
        }
      }
      return out;
    },
    [aiThreshold, feather, aiInvert]
  );

  const process = useCallback(async () => {
    const orig = origRef.current;
    if (!orig) return;
    setLoading(true);
    setErrMsg('');
    try {
      let result: ImageData;

      if (cfg.mode !== 'bg-signature' && algo === 'ai') {
        const cached = aiMaskCacheRef.current;
        let maskW: number;
        let maskH: number;
        let fgConf: Float32Array;

        if (cached && cached.model === aiModel) {
          maskW = cached.width;
          maskH = cached.height;
          fgConf = cached.fgConfidence;
        } else {
          setAiStatus(`Loading ${AI_MODELS[aiModel].label} model locally...`);
          const segmenter = await getAiSegmenter(aiModel);
          setAiStatus('Running on-device AI segmentation...');
          const srcCanvas = origCanvasRef.current!;
          const segRes = segmenter.segment(srcCanvas);
          try {
            const masks = segRes.confidenceMasks;
            if (!masks || masks.length === 0) {
              throw new Error('AI model did not return a confidence mask.');
            }
            const first = masks[0];
            maskW = first.width;
            maskH = first.height;
            const raw0 = first.getAsFloat32Array();
            fgConf = new Float32Array(raw0.length);
            if (masks.length === 1) {
              // Single-channel selfie segmenter outputs foreground person confidence [0..1]
              fgConf.set(raw0);
            } else {
              // Multi-class segmenters (DeepLabV3 / selfie multiclass): channel 0 is background confidence
              for (let i = 0; i < raw0.length; i++) {
                fgConf[i] = Math.max(0, Math.min(1, 1 - raw0[i]));
              }
            }
            aiMaskCacheRef.current = { model: aiModel, width: maskW, height: maskH, fgConfidence: fgConf };
          } finally {
            segRes.close();
          }
          setAiStatus('');
        }
        result = applyAiMaskToImageData(orig, fgConf, maskW, maskH);
      } else {
        setAiStatus('');
        const effectiveMode = cfg.mode === 'bg-signature' ? 'bg-signature' : algo === 'chroma' ? 'bg-chroma' : 'bg-flood';
        const params: Record<string, number | string> = {
          tolerance,
          threshold: tolerance,
          feather,
          color1: chromaColor,
          useColor: usePickedColor ? 1 : 0,
        };
        if (seedPt && algo === 'flood') {
          params.seedX = seedPt[0];
          params.seedY = seedPt[1];
        }
        result = await runImageEffect(effectiveMode, orig, params);
      }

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
    } catch (e) {
      setAiStatus('');
      setErrMsg(
        e instanceof Error
          ? `AI cutout could not initialize (${e.message}). You can switch to instant offline Edge Flood or Global Color Key.`
          : 'Background removal failed. Switch to Edge Flood or Global Color Key.'
      );
    } finally {
      setLoading(false);
    }
  }, [cfg.mode, algo, aiModel, applyAiMaskToImageData, tolerance, feather, chromaColor, usePickedColor, seedPt, replaceBg, replaceColor]);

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
    if (algo === 'ai') setAlgo('flood');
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

  const handoffCutout = async (targetToolId: string) => {
    if (!file) return;
    const out = buildExportCanvas();
    const blob = out ? await canvasToBlob(out, 'image/png') : file;
    const nextFile =
      blob instanceof File
        ? blob
        : new File([blob], `${file.name.replace(/\.[^.]+$/, '')}-cutout.png`, { type: 'image/png' });
    stageToolHandoff(targetToolId, nextFile, cfg.title);
  };

  useEffect(() => {
    const handoff = consumeToolHandoff(preset);
    if (handoff?.file) {
      void onFiles([handoff.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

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
            {cfg.mode !== 'bg-signature' && algo !== 'ai' && (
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
          title="Drop a photo, portrait, product, or signature to remove background"
          hint="On-device AI cutout for outdoor/portrait photos + click-to-pick eyedropper & before/after slider"
          badges={['AI CUTOUT', 'PNG', 'JPG', 'WEBP']}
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
                {loading && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 font-semibold">
                    <Loader2 size={14} className="animate-spin" />
                    {aiStatus || 'Processing...'}
                  </span>
                )}
                <button onClick={() => setFile(null)} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">Change</button>
              </div>
            </div>

            {errMsg && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
                <span>{errMsg}</span>
                <button onClick={() => setAlgo('flood')} className="px-2 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold shrink-0">
                  Use Edge Flood
                </button>
              </div>
            )}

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
                {(resultUrl || origUrl) && (
                  <img
                    src={holdOriginal || !resultUrl ? origUrl : resultUrl}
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
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-bold pointer-events-none">
                      {algo === 'ai' && cfg.mode !== 'bg-signature' ? 'AI Cutout' : 'Removed'}
                    </span>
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
                <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  <button
                    onClick={() => { setAlgo('ai'); setEyedropper(false); }}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-all inline-flex items-center justify-center gap-1 ${algo === 'ai' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-xs' : 'text-slate-500'}`}
                  >
                    <Sparkles size={11} /> AI Subject
                  </button>
                  <button
                    onClick={() => setAlgo('flood')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${algo === 'flood' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-xs' : 'text-slate-500'}`}
                  >
                    Edge Flood
                  </button>
                  <button
                    onClick={() => { setAlgo('chroma'); setUsePickedColor(true); }}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${algo === 'chroma' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-xs' : 'text-slate-500'}`}
                  >
                    Global Color Key
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  {algo === 'ai'
                    ? 'On-device MediaPipe neural segmentation for messy/outdoor backgrounds — zero image uploads.'
                    : algo === 'chroma'
                    ? 'Removes matching color everywhere (great for green screens & logo holes).'
                    : 'Flood-fills from borders or clicked seed point, protecting subject interior.'}
                </p>
              </div>
            )}

            {cfg.mode !== 'bg-signature' && algo === 'ai' ? (
              <div className="space-y-3.5">
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">AI Segmentation Model</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['portrait', 'objects'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setAiModel(m)}
                        className={`p-2 rounded-xl border text-left transition-all ${
                          aiModel === m
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-[11px] font-bold block">{AI_MODELS[m].label}</span>
                        <span className="text-[10px] opacity-75 block mt-0.5 leading-tight">{m === 'portrait' ? 'People & hair' : 'Pets & objects'}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Subject Threshold</span>
                    <span className="font-mono">{aiThreshold}%</span>
                  </div>
                  <input type="range" min={10} max={90} value={aiThreshold} onChange={(e) => setAiThreshold(Number(e.target.value))} className="w-full accent-emerald-600" />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Edge Softness / Feathering</span>
                    <span className="font-mono">{feather}%</span>
                  </div>
                  <input type="range" min={0} max={60} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-emerald-600" />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input type="checkbox" checked={aiInvert} onChange={(e) => setAiInvert(e.target.checked)} className="accent-emerald-600" />
                  Invert cutout mask (keep background)
                </label>
              </div>
            ) : (
              <>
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

            <ContinueToBar
              compact
              label="Continue with cutout"
              targets={[
                { id: 'photo-editor', label: 'Photo Editor', onClick: () => void handoffCutout('photo-editor') },
                { id: 'image-resize', label: 'Resize Image', onClick: () => void handoffCutout('image-resize') },
                { id: 'circle-crop', label: 'Circle Crop', onClick: () => void handoffCutout('circle-crop') },
              ]}
            />
          </div>
        </div>
      )}
    </ToolShell>
  );
};
