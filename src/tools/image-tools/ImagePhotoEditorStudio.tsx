import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sliders, Crop, RotateCw, FlipHorizontal, FlipVertical, Download, RefreshCw,
  Maximize2, Image as ImageIcon, Eye, Undo2, Redo2, Lock, Unlock, Check
} from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { ContinueToBar } from '../shared/ContinueToBar';
import { NumericInput } from '@/components/NumericInput';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { consumeToolHandoff, stageToolHandoff } from '@/utils/toolHandoff';

export type PhotoEditorPreset = 'photo-editor' | 'image-crop' | 'image-rotate' | 'image-filters' | 'image-resize';

interface Props {
  preset?: PhotoEditorPreset;
  title?: string;
  subtitle?: string;
}

interface EditorSnapshot {
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  hue: number;
  blur: number;
  vignette: number;
  rotateDeg: number;
  flipH: boolean;
  flipV: boolean;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  targetW: number;
  targetH: number;
}

type HandleDir = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const PRESET_TITLES: Record<PhotoEditorPreset, { title: string; subtitle: string; tab: 'adjust' | 'crop' | 'transform' | 'resize' }> = {
  'photo-editor': { title: 'Photo Editor', subtitle: 'Interactive drag-to-crop, rotate, resize, and fine-tune lighting & filters locally', tab: 'adjust' },
  'image-crop': { title: 'Crop Image', subtitle: 'Drag & resize the visual crop box with aspect presets and pixel precision', tab: 'crop' },
  'image-rotate': { title: 'Rotate & Flip Image', subtitle: 'Rotate by 90°/180°/custom angles and mirror horizontally or vertically', tab: 'transform' },
  'image-filters': { title: 'Image Filters', subtitle: 'Adjust brightness, contrast, saturation, warmth, vignette, blur & presets', tab: 'adjust' },
  'image-resize': { title: 'Resize Image', subtitle: 'Resize images to exact dimensions, social presets, or percentages with live size estimate', tab: 'resize' },
};

const QUICK_FILTERS = [
  { id: 'none', label: 'Original', swatch: 'from-slate-200 to-slate-400', b: 100, c: 100, s: 100, sep: 0, hue: 0, vig: 0 },
  { id: 'vivid', label: 'Vivid', swatch: 'from-pink-500 to-amber-400', b: 106, c: 118, s: 138, sep: 0, hue: 0, vig: 8 },
  { id: 'warm', label: 'Warm', swatch: 'from-amber-400 to-orange-500', b: 104, c: 106, s: 112, sep: 26, hue: -6, vig: 12 },
  { id: 'cool', label: 'Cool', swatch: 'from-sky-400 to-indigo-500', b: 102, c: 108, s: 94, sep: 0, hue: 16, vig: 8 },
  { id: 'bw', label: 'B&W', swatch: 'from-slate-800 to-slate-300', b: 105, c: 122, s: 0, sep: 0, hue: 0, vig: 14 },
  { id: 'noir', label: 'Noir', swatch: 'from-black to-slate-600', b: 96, c: 148, s: 0, sep: 0, hue: 0, vig: 38 },
  { id: 'vintage', label: 'Vintage', swatch: 'from-amber-700 to-yellow-300', b: 98, c: 92, s: 78, sep: 46, hue: -8, vig: 28 },
  { id: 'fade', label: 'Matte', swatch: 'from-violet-300 to-slate-300', b: 108, c: 84, s: 88, sep: 12, hue: 0, vig: 10 },
  { id: 'cinema', label: 'Cinema', swatch: 'from-teal-700 to-amber-500', b: 98, c: 124, s: 114, sep: 14, hue: -10, vig: 32 },
];

const ASPECT_PRESETS: { id: string; label: string; ratio: number | null }[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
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
  const [vignette, setVignette] = useState(0);
  const [activeFilterId, setActiveFilterId] = useState('none');

  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(0);
  const [cropH, setCropH] = useState(0);
  const [aspectId, setAspectId] = useState<string>('free');

  const [targetW, setTargetW] = useState(0);
  const [targetH, setTargetH] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);

  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [quality, setQuality] = useState(92);
  const [estBytes, setEstBytes] = useState<number | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);

  // Undo / Redo history
  const [history, setHistory] = useState<EditorSnapshot[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const skipHistoryRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgObjRef = useRef<HTMLImageElement | null>(null);
  const cropStageRef = useRef<HTMLDivElement>(null);

  const dragRef = useRef<{
    dir: HandleDir;
    startClientX: number;
    startClientY: number;
    initX: number;
    initY: number;
    initW: number;
    initH: number;
    rectW: number;
    rectH: number;
  } | null>(null);

  useEffect(() => {
    setTab(PRESET_TITLES[preset].tab);
  }, [preset]);

  useEffect(() => {
    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
    };
  }, [imgUrl]);

  const currentSnapshot = useCallback((): EditorSnapshot => ({
    brightness, contrast, saturate, sepia, hue, blur, vignette,
    rotateDeg, flipH, flipV,
    cropX, cropY, cropW, cropH,
    targetW, targetH,
  }), [brightness, contrast, saturate, sepia, hue, blur, vignette, rotateDeg, flipH, flipV, cropX, cropY, cropW, cropH, targetW, targetH]);

  const applySnapshot = useCallback((snap: EditorSnapshot) => {
    skipHistoryRef.current = true;
    setBrightness(snap.brightness);
    setContrast(snap.contrast);
    setSaturate(snap.saturate);
    setSepia(snap.sepia);
    setHue(snap.hue);
    setBlur(snap.blur);
    setVignette(snap.vignette);
    setRotateDeg(snap.rotateDeg);
    setFlipH(snap.flipH);
    setFlipV(snap.flipV);
    setCropX(snap.cropX);
    setCropY(snap.cropY);
    setCropW(snap.cropW);
    setCropH(snap.cropH);
    setTargetW(snap.targetW);
    setTargetH(snap.targetH);
  }, []);

  // Debounced history push when edits settle
  useEffect(() => {
    if (!file || origW <= 0) return;
    if (skipHistoryRef.current) {
      skipHistoryRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const snap = currentSnapshot();
      setHistory((prev) => {
        const sliced = prev.slice(0, histIdx + 1);
        const last = sliced[sliced.length - 1];
        if (last && JSON.stringify(last) === JSON.stringify(snap)) return prev;
        const next = [...sliced, snap].slice(-25);
        setHistIdx(next.length - 1);
        return next;
      });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [file, origW, currentSnapshot, histIdx]);

  const canUndo = histIdx > 0;
  const canRedo = histIdx >= 0 && histIdx < history.length - 1;

  const undo = useCallback(() => {
    if (!canUndo) return;
    const nextIdx = histIdx - 1;
    setHistIdx(nextIdx);
    applySnapshot(history[nextIdx]);
  }, [canUndo, histIdx, history, applySnapshot]);

  const redo = useCallback(() => {
    if (!canRedo) return;
    const nextIdx = histIdx + 1;
    setHistIdx(nextIdx);
    applySnapshot(history[nextIdx]);
  }, [canRedo, histIdx, history, applySnapshot]);

  useEffect(() => {
    if (!file) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [file, undo, redo]);

  const loadFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    const url = URL.createObjectURL(f);
    const img = await loadImageElement(url);
    imgObjRef.current = img;
    setFile(f);
    setImgUrl(url);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    setOrigW(w);
    setOrigH(h);
    setCropX(0);
    setCropY(0);
    setCropW(w);
    setCropH(h);
    setTargetW(w);
    setTargetH(h);
    setAspectId('free');
    setRotateDeg(0);
    setFlipH(false);
    setFlipV(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setSepia(0);
    setHue(0);
    setBlur(0);
    setVignette(0);
    setActiveFilterId('none');
    setShowOriginal(false);
    const initSnap: EditorSnapshot = {
      brightness: 100, contrast: 100, saturate: 100, sepia: 0, hue: 0, blur: 0, vignette: 0,
      rotateDeg: 0, flipH: false, flipV: false,
      cropX: 0, cropY: 0, cropW: w, cropH: h, targetW: w, targetH: h,
    };
    skipHistoryRef.current = true;
    setHistory([initSnap]);
    setHistIdx(0);
  };

  const renderCanvas = useCallback(() => {
    const img = imgObjRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || cropW <= 0 || cropH <= 0) return;

    if (showOriginal) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      return;
    }

    const outW = Math.max(1, targetW || cropW);
    const outH = Math.max(1, targetH || cropH);
    const rad = (rotateDeg * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const finalW = Math.max(1, Math.round(outW * cos + outH * sin));
    const finalH = Math.max(1, Math.round(outW * sin + outH * cos));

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

    if (vignette > 0) {
      const cx = finalW / 2;
      const cy = finalH / 2;
      const maxR = Math.hypot(cx, cy);
      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.35, cx, cy, maxR);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.88, (vignette / 100) * 0.85)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, finalW, finalH);
    }
  }, [brightness, contrast, saturate, sepia, hue, blur, vignette, rotateDeg, flipH, flipV, cropX, cropY, cropW, cropH, targetW, targetH, showOriginal]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas, tab]);

  // Estimate live output byte size (debounced)
  useEffect(() => {
    if (!file || !canvasRef.current || showOriginal) return;
    let cancelled = false;
    const t = window.setTimeout(async () => {
      if (!canvasRef.current || cancelled) return;
      try {
        const blob = await canvasToBlob(canvasRef.current, format, quality / 100);
        if (!cancelled) setEstBytes(blob.size);
      } catch {
        // ignore transient canvas errors
      }
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [file, format, quality, brightness, contrast, saturate, sepia, hue, blur, vignette, rotateDeg, flipH, flipV, cropX, cropY, cropW, cropH, targetW, targetH, showOriginal, tab]);

  const applyAspectCrop = (id: string, ratio: number | null) => {
    setAspectId(id);
    if (!origW || !origH || !ratio) return;
    let w = origW;
    let h = Math.round(w / ratio);
    if (h > origH) {
      h = origH;
      w = Math.round(h * ratio);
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

  // Interactive crop box pointer handlers
  const activeRatio = ASPECT_PRESETS.find((a) => a.id === aspectId)?.ratio ?? null;

  const startCropDrag = (dir: HandleDir, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const stage = cropStageRef.current;
    if (!stage || origW <= 0 || origH <= 0) return;
    const rect = stage.getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      dir,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initX: cropX,
      initY: cropY,
      initW: cropW,
      initH: cropH,
      rectW: rect.width,
      rectH: rect.height,
    };
  };

  const onCropPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || origW <= 0 || origH <= 0) return;
    const dx = Math.round(((e.clientX - d.startClientX) / d.rectW) * origW);
    const dy = Math.round(((e.clientY - d.startClientY) / d.rectH) * origH);
    const minSize = Math.max(16, Math.round(Math.min(origW, origH) * 0.04));

    let nx = d.initX;
    let ny = d.initY;
    let nw = d.initW;
    let nh = d.initH;

    if (d.dir === 'move') {
      nx = Math.max(0, Math.min(origW - d.initW, d.initX + dx));
      ny = Math.max(0, Math.min(origH - d.initH, d.initY + dy));
    } else {
      if (d.dir.includes('e')) {
        nw = Math.max(minSize, Math.min(origW - d.initX, d.initW + dx));
      }
      if (d.dir.includes('s')) {
        nh = Math.max(minSize, Math.min(origH - d.initY, d.initH + dy));
      }
      if (d.dir.includes('w')) {
        const right = d.initX + d.initW;
        nx = Math.max(0, Math.min(right - minSize, d.initX + dx));
        nw = right - nx;
      }
      if (d.dir.includes('n')) {
        const bottom = d.initY + d.initH;
        ny = Math.max(0, Math.min(bottom - minSize, d.initY + dy));
        nh = bottom - ny;
      }

      if (activeRatio) {
        if (d.dir === 'n' || d.dir === 's') {
          nw = Math.round(nh * activeRatio);
          if (nx + nw > origW) {
            nw = origW - nx;
            nh = Math.max(minSize, Math.round(nw / activeRatio));
          }
        } else {
          nh = Math.round(nw / activeRatio);
          if (d.dir.includes('n')) {
            const bottom = d.initY + d.initH;
            ny = Math.max(0, bottom - nh);
            nh = bottom - ny;
            nw = Math.round(nh * activeRatio);
          } else if (ny + nh > origH) {
            nh = origH - ny;
            nw = Math.max(minSize, Math.round(nh * activeRatio));
          }
        }
      }
    }

    nx = Math.max(0, Math.min(origW - 1, Math.round(nx)));
    ny = Math.max(0, Math.min(origH - 1, Math.round(ny)));
    nw = Math.max(1, Math.min(origW - nx, Math.round(nw)));
    nh = Math.max(1, Math.min(origH - ny, Math.round(nh)));

    setCropX(nx);
    setCropY(ny);
    setCropW(nw);
    setCropH(nh);
    setTargetW(nw);
    setTargetH(nh);
  };

  const endCropDrag = () => {
    dragRef.current = null;
  };

  const resetAll = () => {
    setBrightness(100); setContrast(100); setSaturate(100); setSepia(0); setHue(0); setBlur(0); setVignette(0);
    setActiveFilterId('none');
    setRotateDeg(0); setFlipH(false); setFlipV(false);
    setCropX(0); setCropY(0); setCropW(origW); setCropH(origH);
    setTargetW(origW); setTargetH(origH);
    setAspectId('free');
  };

  const handleExport = async () => {
    if (!canvasRef.current || !file) return;
    if (showOriginal) {
      setShowOriginal(false);
      await new Promise((r) => requestAnimationFrame(r));
    }
    renderCanvas();
    const blob = await canvasToBlob(canvasRef.current, format, quality / 100);
    const ext = format.split('/')[1] === 'jpeg' ? 'jpg' : format.split('/')[1];
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${base}-edited.${ext}`);
  };

  const handoffImage = async (targetToolId: string) => {
    if (!canvasRef.current || !file) return;
    if (showOriginal) {
      setShowOriginal(false);
      await new Promise((r) => requestAnimationFrame(r));
    }
    renderCanvas();
    const blob = await canvasToBlob(canvasRef.current, 'image/png');
    const outFile = new File([blob], `${file.name.replace(/\.[^.]+$/, '')}-edited.png`, { type: 'image/png' });
    stageToolHandoff(targetToolId, outFile, title || cfg.title);
  };

  useEffect(() => {
    const handoff = consumeToolHandoff(preset);
    if (handoff?.file) {
      void loadFile([handoff.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  const isCropInteractive = tab === 'crop' && !showOriginal && origW > 0 && origH > 0;
  const pctL = origW ? (cropX / origW) * 100 : 0;
  const pctT = origH ? (cropY / origH) * 100 : 0;
  const pctW = origW ? (cropW / origW) * 100 : 100;
  const pctH = origH ? (cropH / origH) * 100 : 100;

  return (
    <ToolShell
      title={title || cfg.title}
      subtitle={subtitle || cfg.subtitle}
      icon={ImageIcon}
      gradient="from-indigo-500 to-purple-600 shadow-indigo-200"
      actions={
        file && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={undo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <Undo2 size={14} />
            </button>
            <button
              onClick={redo}
              disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <Redo2 size={14} />
            </button>
            <button
              onPointerDown={() => setShowOriginal(true)}
              onPointerUp={() => setShowOriginal(false)}
              onPointerLeave={() => setShowOriginal(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors select-none ${
                showOriginal
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              <Eye size={14} /> Hold Original
            </button>
            <button onClick={resetAll} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50">
              <RefreshCw size={14} /> Reset
            </button>
            <button onClick={handleExport} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md hover:opacity-95">
              <Download size={14} /> Export {format.split('/')[1].toUpperCase()}
            </button>
          </div>
        )
      }
    >
      {!file ? (
        <FileDropArea
          accept="image/*"
          onFiles={loadFile}
          title="Drop an image here or click to browse"
          hint="Supports PNG, JPEG, WebP, AVIF, BMP, GIF — processed 100% locally"
          badges={['PNG', 'JPG', 'WEBP', 'AVIF']}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Canvas / Interactive Crop Stage */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{file.name}</span>
                {showOriginal && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 text-[10px] font-bold uppercase">
                    Original
                  </span>
                )}
                {isCropInteractive && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-200 text-[10px] font-bold">
                    Drag box or handles to crop
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{targetW} × {targetH} px</span>
                <span>·</span>
                <span>In: {formatBytes(file.size)}</span>
                {estBytes !== null && (
                  <>
                    <span>→</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">Out: ~{formatBytes(estBytes)}</span>
                  </>
                )}
                <button onClick={() => setFile(null)} className="text-indigo-600 dark:text-indigo-400 font-sans font-semibold hover:underline ml-1">Change</button>
              </div>
            </div>

            <div className="flex-1 min-h-[300px] sm:min-h-[420px] rounded-xl bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 overflow-hidden relative select-none">
              {/* Keep output canvas rendered off-visual when interactive crop overlay is shown */}
              <canvas
                ref={canvasRef}
                className={isCropInteractive ? 'hidden' : 'max-w-full max-h-[56vh] rounded-lg shadow-md object-contain'}
              />

              {isCropInteractive && imgUrl && (
                <div
                  ref={cropStageRef}
                  onPointerMove={onCropPointerMove}
                  onPointerUp={endCropDrag}
                  onPointerCancel={endCropDrag}
                  onDoubleClick={() => {
                    setCropX(0); setCropY(0); setCropW(origW); setCropH(origH);
                    setTargetW(origW); setTargetH(origH); setAspectId('free');
                  }}
                  className="relative inline-block max-w-full max-h-[56vh] touch-none"
                  style={{ lineHeight: 0 }}
                >
                  <img
                    src={imgUrl}
                    alt="Crop source"
                    draggable={false}
                    className="max-w-full max-h-[56vh] block rounded-lg select-none pointer-events-none"
                    style={{
                      filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepia}%) hue-rotate(${hue}deg)`,
                    }}
                  />
                  {/* Dimmed exterior masks */}
                  <div className="absolute inset-0 pointer-events-none bg-slate-950/55 rounded-lg" style={{
                    clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% ${pctT}%, ${pctL}% ${pctT}%, ${pctL}% ${pctT + pctH}%, ${pctL + pctW}% ${pctT + pctH}%, ${pctL + pctW}% ${pctT}%, 0% ${pctT}%)`,
                  }} />

                  {/* Interactive Crop Rectangle */}
                  <div
                    onPointerDown={(e) => startCropDrag('move', e)}
                    style={{ left: `${pctL}%`, top: `${pctT}%`, width: `${pctW}%`, height: `${pctH}%` }}
                    className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(79,70,229,0.9)] cursor-move"
                  >
                    {/* Rule of thirds grid */}
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/45" />
                      <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/45" />
                      <div className="absolute top-1/3 left-0 right-0 h-px bg-white/45" />
                      <div className="absolute top-2/3 left-0 right-0 h-px bg-white/45" />
                    </div>

                    {/* Floating pixel readout pill */}
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-slate-900/90 text-white text-[10px] font-mono font-bold whitespace-nowrap pointer-events-none shadow">
                      {cropW} × {cropH} px
                    </div>

                    {/* 8 Drag Handles */}
                    {([
                      { dir: 'nw', cls: '-top-2 -left-2 cursor-nwse-resize' },
                      { dir: 'n', cls: '-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                      { dir: 'ne', cls: '-top-2 -right-2 cursor-nesw-resize' },
                      { dir: 'e', cls: 'top-1/2 -translate-y-1/2 -right-2 cursor-ew-resize' },
                      { dir: 'se', cls: '-bottom-2 -right-2 cursor-nwse-resize' },
                      { dir: 's', cls: '-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                      { dir: 'sw', cls: '-bottom-2 -left-2 cursor-nesw-resize' },
                      { dir: 'w', cls: 'top-1/2 -translate-y-1/2 -left-2 cursor-ew-resize' },
                    ] as const).map((h) => (
                      <div
                        key={h.dir}
                        onPointerDown={(e) => startCropDrag(h.dir, e)}
                        className={`absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-indigo-600 shadow-sm hover:scale-125 transition-transform ${h.cls}`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {isCropInteractive && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Tip: Drag corners/edges to resize, drag inside to move, or double-click image to reset crop.</span>
                <button
                  onClick={() => setTab('adjust')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700"
                >
                  <Check size={12} /> Preview Cropped Output
                </button>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
            <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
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
                      tab === t.id
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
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
                <div className="grid grid-cols-3 gap-1.5">
                  {QUICK_FILTERS.map((qf) => (
                    <button
                      key={qf.id}
                      onClick={() => {
                        setActiveFilterId(qf.id);
                        setBrightness(qf.b); setContrast(qf.c); setSaturate(qf.s); setSepia(qf.sep); setHue(qf.hue); setVignette(qf.vig);
                      }}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                        activeFilterId === qf.id
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full bg-gradient-to-br shrink-0 ${qf.swatch}`} />
                      <span className="truncate">{qf.label}</span>
                    </button>
                  ))}
                </div>
                {[
                  { label: 'Brightness', val: brightness, set: setBrightness, min: 20, max: 200, def: 100, unit: '%' },
                  { label: 'Contrast', val: contrast, set: setContrast, min: 20, max: 200, def: 100, unit: '%' },
                  { label: 'Saturation', val: saturate, set: setSaturate, min: 0, max: 220, def: 100, unit: '%' },
                  { label: 'Warmth / Sepia', val: sepia, set: setSepia, min: 0, max: 100, def: 0, unit: '%' },
                  { label: 'Hue Rotate', val: hue, set: setHue, min: -180, max: 180, def: 0, unit: '°' },
                  { label: 'Vignette', val: vignette, set: setVignette, min: 0, max: 100, def: 0, unit: '%' },
                  { label: 'Blur', val: blur, set: setBlur, min: 0, max: 20, def: 0, unit: 'px' },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <button
                        type="button"
                        onClick={() => s.set(s.def)}
                        title="Click to reset slider"
                        className="hover:text-indigo-600 transition-colors"
                      >
                        {s.label}
                      </button>
                      <span className="font-mono text-[11px]">{s.val}{s.unit}</span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      value={s.val}
                      onChange={(e) => { setActiveFilterId('custom'); s.set(Number(e.target.value)); }}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === 'crop' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Aspect Ratio Lock</p>
                  <button
                    onClick={() => {
                      setAspectId('free');
                      setCropX(0); setCropY(0); setCropW(origW); setCropH(origH);
                      setTargetW(origW); setTargetH(origH);
                    }}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Full Frame
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {ASPECT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => applyAspectCrop(p.id, p.ratio)}
                      className={`py-1.5 rounded-lg border text-xs font-bold transition-all ${
                        aspectId === p.id
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {[
                    { label: 'X (px)', val: cropX, set: (v: number) => setCropX(Math.min(v, Math.max(0, origW - cropW))), max: origW - 1 },
                    { label: 'Y (px)', val: cropY, set: (v: number) => setCropY(Math.min(v, Math.max(0, origH - cropH))), max: origH - 1 },
                    { label: 'Width (px)', val: cropW, set: (v: number) => { const nw = Math.max(1, Math.min(origW - cropX, v)); setCropW(nw); setTargetW(nw); }, max: origW },
                    { label: 'Height (px)', val: cropH, set: (v: number) => { const nh = Math.max(1, Math.min(origH - cropY, v)); setCropH(nh); setTargetH(nh); }, max: origH },
                  ].map((f) => (
                    <label key={f.label} className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {f.label}
                      <NumericInput
                        min={f.label.startsWith('X') || f.label.startsWith('Y') ? 0 : 1}
                        max={f.max}
                        fallbackValue={f.label.startsWith('X') || f.label.startsWith('Y') ? 0 : 1}
                        allowDecimal={false}
                        value={f.val}
                        onChange={(v) => f.set(v)}
                        className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-xs font-mono"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {tab === 'transform' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setRotateDeg((d) => (d - 90 + 360) % 360)} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <RotateCw size={14} className="-scale-x-100" /> -90° Left
                  </button>
                  <button onClick={() => setRotateDeg((d) => (d + 90) % 360)} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <RotateCw size={14} /> +90° Right
                  </button>
                  <button onClick={() => setFlipH((v) => !v)} className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold ${flipH ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}>
                    <FlipHorizontal size={14} /> Flip H
                  </button>
                  <button onClick={() => setFlipV((v) => !v)} className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold ${flipV ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}>
                    <FlipVertical size={14} /> Flip V
                  </button>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Straighten / Fine Angle</span>
                    <span className="font-mono">{rotateDeg}°</span>
                  </div>
                  <input type="range" min={0} max={359} value={rotateDeg} onChange={(e) => setRotateDeg(Number(e.target.value))} className="w-full accent-indigo-600" />
                  <div className="flex justify-between mt-1.5 gap-1">
                    {[0, 90, 180, 270].map((a) => (
                      <button key={a} onClick={() => setRotateDeg(a)} className="flex-1 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-indigo-50">
                        {a}°
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'resize' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setLockRatio((v) => !v)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold ${
                    lockRatio
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {lockRatio ? <Lock size={13} /> : <Unlock size={13} />}
                    Aspect Ratio {lockRatio ? 'Locked' : 'Unlocked'}
                  </span>
                  <span className="font-mono text-[10px] opacity-75">{cropW}×{cropH}</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Width (px)
                    <NumericInput
                      min={1}
                      max={12000}
                      fallbackValue={Math.max(1, cropW)}
                      allowDecimal={false}
                      value={targetW}
                      onChange={(w) => {
                        setTargetW(w);
                        if (lockRatio && cropW > 0) setTargetH(Math.max(1, Math.round((w * cropH) / cropW)));
                      }}
                      className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-xs font-mono"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Height (px)
                    <NumericInput
                      min={1}
                      max={12000}
                      fallbackValue={Math.max(1, cropH)}
                      allowDecimal={false}
                      value={targetH}
                      onChange={(h) => {
                        setTargetH(h);
                        if (lockRatio && cropH > 0) setTargetW(Math.max(1, Math.round((h * cropW) / cropH)));
                      }}
                      className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-xs font-mono"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-slate-500 block mb-1.5">Scale Percentage</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0.25, 0.5, 0.75, 1.5].map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setTargetW(Math.max(1, Math.round(cropW * s)));
                          setTargetH(Math.max(1, Math.round(cropH * s)));
                        }}
                        className="py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 text-[11px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        {Math.round(s * 100)}%
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-slate-500 block mb-1.5">Quick Presets</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: 'HD 1280px', w: 1280 },
                      { label: 'Full HD 1920px', w: 1920 },
                      { label: 'Instagram 1080px', w: 1080 },
                      { label: 'Avatar 512px', w: 512 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        onClick={() => {
                          setTargetW(p.w);
                          if (cropW > 0) setTargetH(Math.max(1, Math.round((p.w * cropH) / cropW)));
                        }}
                        className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 text-[11px] font-semibold text-slate-700 dark:text-slate-300 text-left truncate"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Output Settings */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Export Format</span>
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                  {([
                    { v: 'image/png', l: 'PNG' },
                    { v: 'image/jpeg', l: 'JPG' },
                    { v: 'image/webp', l: 'WebP' },
                  ] as const).map((f) => (
                    <button
                      key={f.v}
                      onClick={() => setFormat(f.v)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                        format === f.v
                          ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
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
                  <input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              )}
              {estBytes !== null && (
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 rounded-lg px-2.5 py-1.5">
                  <span>Estimated size</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{formatBytes(estBytes)}</span>
                </div>
              )}
              <ContinueToBar
                compact
                label="Continue to"
                targets={[
                  { id: 'remove-background', label: 'Remove Background', onClick: () => void handoffImage('remove-background') },
                  { id: 'circle-crop', label: 'Circle Crop / Border', onClick: () => void handoffImage('circle-crop') },
                ]}
              />
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
