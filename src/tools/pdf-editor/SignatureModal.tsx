import React, { useState, useRef, useEffect } from 'react';
import { PenTool, Type, Upload, Trash2, Check, X, Eraser } from 'lucide-react';

interface SignatureModalProps {
  onApply: (pngDataUrl: string) => void;
  onClose: () => void;
}

const SAVED_SIGS_KEY = 'zezha_pdf_saved_signatures_v1';

const INK_COLORS = [
  { label: 'Black Ink', hex: '#0f172a' },
  { label: 'Navy Blue', hex: '#1d4ed8' },
  { label: 'Crimson', hex: '#b91c1c' },
  { label: 'Forest', hex: '#15803d' },
];

const SCRIPT_FONTS = [
  { id: 'cursive-1', label: 'Classic Script', css: 'italic 44px "Brush Script MT", "Segoe Script", "Apple Chancery", cursive' },
  { id: 'cursive-2', label: 'Formal Serif', css: 'italic 38px Georgia, "Times New Roman", serif' },
  { id: 'cursive-3', label: 'Modern Clean', css: '600 34px system-ui, -apple-system, sans-serif' },
  { id: 'cursive-4', label: 'Executive Mono', css: 'italic 32px "Courier New", monospace' },
];

function loadSavedSigs(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_SIGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.startsWith('data:image/png')).slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveSigToStorage(dataUrl: string, existing: string[]): string[] {
  const next = [dataUrl, ...existing.filter((x) => x !== dataUrl)].slice(0, 6);
  try {
    localStorage.setItem(SAVED_SIGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  return next;
}

/** Auto-trim excess transparent border around ink for crisp placement on forms. */
function trimTransparentCanvas(src: HTMLCanvasElement): string {
  const ctx = src.getContext('2d');
  if (!ctx) return src.toDataURL('image/png');
  const { width, height } = src;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  let found = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  if (!found) return src.toDataURL('image/png');
  const pad = 12;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const out = document.createElement('canvas');
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext('2d')!.drawImage(src, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL('image/png');
}

export const SignatureModal: React.FC<SignatureModalProps> = ({ onApply, onClose }) => {
  const [tab, setTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [inkColor, setInkColor] = useState('#0f172a');
  const [penWidth, setPenWidth] = useState(3);
  const [typedName, setTypedName] = useState('John Doe');
  const [fontId, setFontId] = useState(SCRIPT_FONTS[0].id);
  const [uploadPreview, setUploadPreview] = useState('');
  const [removePaperBg, setRemovePaperBg] = useState(true);
  const [savedSigs, setSavedSigs] = useState<string[]>(() => loadSavedSigs());
  const [hasStroke, setHasStroke] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const rawUploadRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (tab !== 'draw') return;
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = 480 * dpr;
    c.height = 180 * dpr;
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, 480, 180);
    setHasStroke(false);
  }, [tab]);

  const getLocalPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 480,
      y: ((e.clientY - r.top) / r.height) * 180,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getLocalPt(e);
    lastPtRef.current = pt;
    const ctx = e.currentTarget.getContext('2d')!;
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, penWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasStroke(true);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const pt = getLocalPt(e);
    const ctx = e.currentTarget.getContext('2d')!;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const onUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const clearPad = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    setHasStroke(false);
  };

  const processUploadedImg = (img: HTMLImageElement, stripBg: boolean) => {
    const cv = document.createElement('canvas');
    const maxW = 600;
    const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
    cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
    cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = cv.getContext('2d')!;
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    if (stripBg) {
      const id = ctx.getImageData(0, 0, cv.width, cv.height);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (l > 195) {
          d[i + 3] = 0;
        } else {
          d[i + 3] = Math.min(255, Math.round((1 - l / 215) * 320));
        }
      }
      ctx.putImageData(id, 0, 0);
    }
    setUploadPreview(trimTransparentCanvas(cv));
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      rawUploadRef.current = img;
      processUploadedImg(img, removePaperBg);
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  useEffect(() => {
    if (rawUploadRef.current) {
      processUploadedImg(rawUploadRef.current, removePaperBg);
    }
  }, [removePaperBg]);

  const applyCurrent = () => {
    let png = '';
    if (tab === 'draw') {
      if (!canvasRef.current || !hasStroke) return;
      png = trimTransparentCanvas(canvasRef.current);
    } else if (tab === 'type') {
      if (!typedName.trim()) return;
      const cv = document.createElement('canvas');
      cv.width = 640;
      cv.height = 180;
      const ctx = cv.getContext('2d')!;
      const fontSpec = SCRIPT_FONTS.find((f) => f.id === fontId)?.css || SCRIPT_FONTS[0].css;
      ctx.font = fontSpec;
      ctx.fillStyle = inkColor;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(typedName.trim(), 320, 90);
      png = trimTransparentCanvas(cv);
    } else {
      if (!uploadPreview) return;
      png = uploadPreview;
    }
    setSavedSigs((prev) => saveSigToStorage(png, prev));
    onApply(png);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 flex items-center justify-center">
              <PenTool size={16} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">Signature Studio</h3>
              <p className="text-[11px] text-slate-500">Transparent-background ink — never covers form lines</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={16} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            {([
              { id: 'draw', label: 'Draw Ink', icon: PenTool },
              { id: 'type', label: 'Type Script', icon: Type },
              { id: 'upload', label: 'Upload Scan', icon: Upload },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-all ${
                    tab === t.id
                      ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Icon size={13} /> {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {tab !== 'upload' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Ink:</span>
                {INK_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => setInkColor(c.hex)}
                    title={c.label}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${inkColor === c.hex ? 'border-violet-500 scale-115' : 'border-slate-300'}`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
              {tab === 'draw' && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Pen ({penWidth}px)
                  <input type="range" min={1.5} max={7} step={0.5} value={penWidth} onChange={(e) => setPenWidth(Number(e.target.value))} className="w-24 accent-violet-600" />
                </label>
              )}
            </div>
          )}

          {tab === 'draw' && (
            <div className="space-y-2">
              <div
                className="relative rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 overflow-hidden"
                style={{
                  backgroundImage: 'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
                  backgroundSize: '14px 14px',
                  backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                  backgroundColor: '#ffffff',
                }}
              >
                <canvas
                  ref={canvasRef}
                  onPointerDown={onDown}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  className="w-full h-[180px] block cursor-crosshair touch-none"
                />
                <div className="absolute bottom-5 left-8 right-8 border-b border-slate-300 pointer-events-none" />
                <span className="absolute bottom-1.5 left-8 text-[10px] font-semibold text-slate-400 pointer-events-none">Sign above the line</span>
              </div>
              <div className="flex justify-end">
                <button onClick={clearPad} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600">
                  <Eraser size={12} /> Clear pad
                </button>
              </div>
            </div>
          )}

          {tab === 'type' && (
            <div className="space-y-3">
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Type your full name..."
                className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-sm font-semibold"
              />
              <div className="grid grid-cols-2 gap-2">
                {SCRIPT_FONTS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFontId(f.id)}
                    className={`p-3 rounded-xl border text-center transition-all bg-white dark:bg-slate-950 ${
                      fontId === f.id ? 'border-violet-500 ring-2 ring-violet-500/20' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="block truncate" style={{ font: f.css, fontSize: 26, color: inkColor }}>
                      {typedName || 'Your Name'}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 mt-1 block">{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'upload' && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:border-violet-400 bg-slate-50 dark:bg-slate-950">
                <Upload size={22} className="text-slate-400 mb-1.5" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Click to upload signature photo or PNG</span>
                <span className="text-[11px] text-slate-400 mt-0.5">White paper backgrounds are automatically extracted to transparent ink</span>
                <input type="file" accept="image/*" onChange={handleUploadFile} className="hidden" />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input type="checkbox" checked={removePaperBg} onChange={(e) => setRemovePaperBg(e.target.checked)} className="accent-violet-600" />
                Auto-remove white paper background (transparent ink)
              </label>
              {uploadPreview && (
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center max-h-32">
                  <img src={uploadPreview} alt="Signature preview" className="max-h-24 object-contain" />
                </div>
              )}
            </div>
          )}

          {/* Saved Signatures Tray */}
          {savedSigs.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Saved Signatures (click to place instantly)</span>
                <button
                  onClick={() => { setSavedSigs([]); localStorage.removeItem(SAVED_SIGS_KEY); }}
                  className="text-rose-500 hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 size={11} /> Clear
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {savedSigs.map((sig, i) => (
                  <button
                    key={i}
                    onClick={() => onApply(sig)}
                    className="h-14 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white hover:border-violet-500 flex items-center justify-center transition-all"
                  >
                    <img src={sig} alt={`Saved signature ${i + 1}`} className="max-h-full max-w-full object-contain" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300">
            Cancel
          </button>
          <button
            onClick={applyCurrent}
            disabled={(tab === 'draw' && !hasStroke) || (tab === 'type' && !typedName.trim()) || (tab === 'upload' && !uploadPreview)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-bold shadow-md disabled:opacity-40"
          >
            <Check size={14} /> Place Signature
          </button>
        </div>
      </div>
    </div>
  );
};
