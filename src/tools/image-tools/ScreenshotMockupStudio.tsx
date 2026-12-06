import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Monitor, Download } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, loadImageElement } from '../shared/download';

export type MockupPreset =
  | 'screenshot-studio' | 'browser-mockup' | 'macos-window-frame'
  | 'windows-window-frame' | 'phone-mockup' | 'laptop-mockup';

const FRAMES: Record<MockupPreset, { title: string; subtitle: string; frame: 'macos' | 'windows' | 'browser' | 'phone' | 'laptop' }> = {
  'screenshot-studio': { title: 'Screenshot Studio', subtitle: 'Wrap screenshots in sleek OS windows, gradients & device frames', frame: 'macos' },
  'browser-mockup': { title: 'Browser Mockup', subtitle: 'Frame web app screenshots in a clean browser window with URL bar', frame: 'browser' },
  'macos-window-frame': { title: 'macOS Window Frame', subtitle: 'Add macOS traffic-light chrome and soft drop shadows to screenshots', frame: 'macos' },
  'windows-window-frame': { title: 'Windows Window Frame', subtitle: 'Wrap screenshots in a crisp Windows 11 desktop window frame', frame: 'windows' },
  'phone-mockup': { title: 'Phone Device Mockup', subtitle: 'Present mobile UI screenshots inside a sleek smartphone bezel', frame: 'phone' },
  'laptop-mockup': { title: 'Laptop Device Mockup', subtitle: 'Showcase websites inside a minimalist laptop screen mockup', frame: 'laptop' },
};

const BG_GRADIENTS = [
  ['#6366f1', '#a855f7'],
  ['#0ea5e9', '#6366f1'],
  ['#f43f5e', '#fb923c'],
  ['#10b981', '#06b6d4'],
  ['#0f172a', '#334155'],
  ['#f8fafc', '#e2e8f0'],
];

export const ScreenshotMockupStudio: React.FC<{ preset?: MockupPreset }> = ({ preset = 'screenshot-studio' }) => {
  const cfg = FRAMES[preset];
  const [frameType, setFrameType] = useState<'macos' | 'windows' | 'browser' | 'phone' | 'laptop'>(cfg.frame);
  const [bgIdx, setBgIdx] = useState(0);
  const [padding, setPadding] = useState(64);
  const [radius, setRadius] = useState(18);
  const [urlText, setUrlText] = useState('https://zezhatools.com');
  const [darkChrome, setDarkChrome] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setFrameType(FRAMES[preset].frame);
  }, [preset]);

  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const u = URL.createObjectURL(f);
    try {
      imgRef.current = await loadImageElement(u);
      setFile(f);
    } finally {
      URL.revokeObjectURL(u);
    }
  };

  const render = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const scale = Math.min(1, 1400 / Math.max(img.naturalWidth, 1));
    const iw = Math.round(img.naturalWidth * scale);
    const ih = Math.round(img.naturalHeight * scale);
    const barH = frameType === 'phone' ? 28 : frameType === 'laptop' ? 22 : 44;
    const bezel = frameType === 'phone' ? 16 : frameType === 'laptop' ? 14 : 0;
    const extraBottom = frameType === 'laptop' ? 32 : frameType === 'phone' ? 24 : 0;

    const totalW = iw + padding * 2 + bezel * 2;
    const totalH = ih + padding * 2 + barH + bezel + extraBottom;
    canvas.width = totalW;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d')!;

    // Background gradient
    const [c1, c2] = BG_GRADIENTS[bgIdx];
    const grad = ctx.createLinearGradient(0, 0, totalW, totalH);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, totalW, totalH);

    const winX = padding;
    const winY = padding;
    const winW = iw + bezel * 2;
    const winH = ih + barH + bezel + (frameType === 'phone' ? 20 : 0);

    // Drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = frameType === 'phone' || frameType === 'laptop' ? '#0f172a' : (darkChrome ? '#1e293b' : '#ffffff');
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, frameType === 'phone' ? 38 : radius);
    ctx.fill();
    ctx.restore();

    // Clip to frame
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, frameType === 'phone' ? 38 : radius);
    ctx.clip();

    if (frameType === 'macos' || frameType === 'browser') {
      ctx.fillStyle = darkChrome ? '#1e293b' : '#f1f5f9';
      ctx.fillRect(winX, winY, winW, barH);
      const dots = ['#ef4444', '#f59e0b', '#10b981'];
      dots.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(winX + 20 + i * 18, winY + barH / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      if (frameType === 'browser') {
        ctx.fillStyle = darkChrome ? '#0f172a' : '#ffffff';
        ctx.beginPath();
        ctx.roundRect(winX + 86, winY + 10, Math.max(120, winW - 110), barH - 20, 8);
        ctx.fill();
        ctx.fillStyle = darkChrome ? '#94a3b8' : '#64748b';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.fillText(urlText, winX + 98, winY + barH / 2 + 4);
      }
    } else if (frameType === 'windows') {
      ctx.fillStyle = darkChrome ? '#1e293b' : '#f8fafc';
      ctx.fillRect(winX, winY, winW, barH);
      ctx.fillStyle = darkChrome ? '#cbd5e1' : '#334155';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText(urlText, winX + 16, winY + barH / 2 + 4);
      ctx.fillText('—   □   ✕', winX + winW - 76, winY + barH / 2 + 4);
    } else if (frameType === 'phone') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(winX, winY, winW, winH);
      // Dynamic island pill
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(winX + winW / 2 - 44, winY + 10, 88, 12, 6);
      ctx.fill();
    } else if (frameType === 'laptop') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(winX, winY, winW, winH);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(winX + winW / 2, winY + 11, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(img, winX + bezel, winY + barH, iw, ih);
    ctx.restore();

    if (frameType === 'laptop') {
      // Laptop aluminum base
      const baseW = winW + 64;
      const baseX = winX - 32;
      const baseY = winY + winH;
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(baseX, baseY, baseW, 18, [0, 0, 12, 12]);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(baseX + baseW / 2 - 45, baseY, 90, 5, [0, 0, 4, 4]);
      ctx.fill();
    }
  }, [frameType, bgIdx, padding, radius, urlText, darkChrome]);

  useEffect(() => {
    if (file) render();
  }, [file, render]);

  const exportPng = async () => {
    if (!canvasRef.current || !file) return;
    const blob = await canvasToBlob(canvasRef.current, 'image/png');
    downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-mockup.png`);
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Monitor}
      gradient="from-violet-500 to-indigo-600 shadow-violet-200"
      actions={
        file && (
          <button onClick={exportPng} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
            <Download size={14} /> Export Mockup PNG
          </button>
        )
      }
    >
      {!file ? (
        <FileDropArea accept="image/*" onFiles={onFiles} title="Drop a screenshot to frame" badges={['PNG', 'JPG', 'WEBP']} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <div className="flex justify-between text-xs text-slate-500 pb-3 mb-3 border-b border-slate-100">
              <span className="font-semibold text-slate-700 truncate">{file.name}</span>
              <button onClick={() => setFile(null)} className="text-indigo-600 font-semibold hover:underline">Change</button>
            </div>
            <div className="rounded-xl bg-slate-100 p-3 flex items-center justify-center min-h-[280px]">
              <canvas ref={canvasRef} className="max-w-full max-h-[55vh] rounded-lg shadow-sm object-contain" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1.5">Frame Style</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['macos', 'browser', 'windows', 'phone', 'laptop'] as const).map((ft) => (
                  <button key={ft} onClick={() => setFrameType(ft)} className={`py-2 rounded-xl border text-xs font-bold capitalize ${frameType === ft ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                    {ft}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1.5">Wallpaper Gradient</span>
              <div className="grid grid-cols-6 gap-2">
                {BG_GRADIENTS.map(([a, b], i) => (
                  <button
                    key={i}
                    onClick={() => setBgIdx(i)}
                    className={`h-8 rounded-lg border-2 ${bgIdx === i ? 'border-slate-900 scale-105' : 'border-transparent'}`}
                    style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Padding</span><span>{padding}px</span>
              </div>
              <input type="range" min={16} max={140} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Window Radius</span><span>{radius}px</span>
              </div>
              <input type="range" min={0} max={36} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            {(frameType === 'browser' || frameType === 'windows') && (
              <label className="text-xs font-semibold text-slate-600 block">
                Title / URL
                <input type="text" value={urlText} onChange={(e) => setUrlText(e.target.value)} className="mt-1 w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </label>
            )}

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
              <input type="checkbox" checked={darkChrome} onChange={(e) => setDarkChrome(e.target.checked)} className="accent-indigo-600" />
              Dark Window Chrome
            </label>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
