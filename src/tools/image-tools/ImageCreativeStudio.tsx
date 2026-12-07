import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Wand2, Download, Loader2 } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, downloadText, loadImageElement } from '../shared/download';
import { encodeGifInWorker, zipFilesInWorker } from '@/workers/workerHelpers';
import { NumericInput } from '@/components/NumericInput';

export type CreativeImagePreset =
  | 'favicon-generator' | 'text-favicon' | 'image-to-ico' | 'app-icon-generator'
  | 'gif-maker' | 'meme-generator' | 'add-caption' | 'add-text-to-image'
  | 'image-to-ascii' | 'sprite-sheet-generator' | 'placeholder-image';

const CFG: Record<CreativeImagePreset, { title: string; subtitle: string }> = {
  'favicon-generator': { title: 'Favicon Generator', subtitle: 'Generate multi-size PNG & ICO favicons plus HTML link tags' },
  'text-favicon': { title: 'Text / Emoji Favicon Generator', subtitle: 'Create clean letter or emoji favicons in PNG & ICO formats' },
  'image-to-ico': { title: 'Image to ICO Converter', subtitle: 'Convert any image to a multi-resolution Windows .ico file' },
  'app-icon-generator': { title: 'App Icon Generator', subtitle: 'Generate iOS, Android, and PWA icon bundles in one ZIP' },
  'gif-maker': { title: 'GIF Maker', subtitle: 'Combine multiple images into an animated GIF using gifenc in a Web Worker' },
  'meme-generator': { title: 'Meme Generator', subtitle: 'Add classic top and bottom meme captions directly in your browser' },
  'add-caption': { title: 'Add Caption to Image', subtitle: 'Add styled header or footer caption bars to photos' },
  'add-text-to-image': { title: 'Add Text to Image', subtitle: 'Overlay custom text with font size, color, and position controls' },
  'image-to-ascii': { title: 'Image to ASCII Art', subtitle: 'Convert photos into monochrome ASCII character art' },
  'sprite-sheet-generator': { title: 'Sprite Sheet Generator', subtitle: 'Pack multiple sprite frames into one PNG + JSON coordinates' },
  'placeholder-image': { title: 'Placeholder Image Generator', subtitle: 'Create crisp custom-sized PNG/SVG placeholder graphics instantly' },
};

function buildIcoFromPngs(pngBuffers: { size: number; bytes: Uint8Array }[]): Blob {
  const count = pngBuffers.length;
  const headerSize = 6 + count * 16;
  let offset = headerSize;
  const totalLen = headerSize + pngBuffers.reduce((s, p) => s + p.bytes.byteLength, 0);
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // ICO type
  view.setUint16(4, count, true);

  pngBuffers.forEach((p, idx) => {
    const dir = 6 + idx * 16;
    out[dir] = p.size >= 256 ? 0 : p.size;
    out[dir + 1] = p.size >= 256 ? 0 : p.size;
    out[dir + 2] = 0;
    out[dir + 3] = 0;
    view.setUint16(dir + 4, 1, true);
    view.setUint16(dir + 6, 32, true);
    view.setUint32(dir + 8, p.bytes.byteLength, true);
    view.setUint32(dir + 12, offset, true);
    out.set(p.bytes, offset);
    offset += p.bytes.byteLength;
  });

  return new Blob([out.buffer], { type: 'image/x-icon' });
}

export const ImageCreativeStudio: React.FC<{ preset?: CreativeImagePreset }> = ({ preset = 'favicon-generator' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  // Text favicon
  const [favChar, setFavChar] = useState('Z');
  const [favBg, setFavBg] = useState('#4f46e5');
  const [favFg, setFavFg] = useState('#ffffff');

  // GIF
  const [fps, setFps] = useState(4);
  const [gifUrl, setGifUrl] = useState('');

  // Meme / Text
  const [topText, setTopText] = useState('CLIENT-SIDE ONLY');
  const [bottomText, setBottomText] = useState('ZERO UPLOADS');
  const [textColor, setTextColor] = useState('#ffffff');
  const [fontSize, setFontSize] = useState(42);

  // ASCII
  const [asciiCols, setAsciiCols] = useState(80);
  const [asciiArt, setAsciiArt] = useState('');

  // Placeholder
  const [phW, setPhW] = useState(800);
  const [phH, setPhH] = useState(450);
  const [phBg, setPhBg] = useState('#e2e8f0');
  const [phFg, setPhFg] = useState('#475569');
  const [phText, setPhText] = useState('800 × 450');

  // Sprite
  const [spriteJson, setSpriteJson] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isFaviconMode = ['favicon-generator', 'text-favicon', 'image-to-ico', 'app-icon-generator'].includes(preset);
  const isCaptionMode = ['meme-generator', 'add-caption', 'add-text-to-image'].includes(preset);

  const renderPreview = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    if (preset === 'text-favicon') {
      canvas.width = 256;
      canvas.height = 256;
      ctx.fillStyle = favBg;
      ctx.beginPath();
      ctx.roundRect(0, 0, 256, 256, 56);
      ctx.fill();
      ctx.fillStyle = favFg;
      ctx.font = '800 144px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(favChar.slice(0, 2) || 'Z', 128, 134);
    } else if (preset === 'placeholder-image') {
      canvas.width = Math.max(16, phW);
      canvas.height = Math.max(16, phH);
      ctx.fillStyle = phBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = phFg;
      ctx.font = `700 ${Math.max(16, Math.round(Math.min(canvas.width, canvas.height) / 10))}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(phText || `${phW} × ${phH}`, canvas.width / 2, canvas.height / 2);
    } else if (isCaptionMode && files[0]) {
      const u = URL.createObjectURL(files[0]);
      try {
        const img = await loadImageElement(u);
        const padTop = preset === 'add-caption' && topText ? 72 : 0;
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight + padTop;
        if (padTop > 0) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, canvas.width, padTop);
        }
        ctx.drawImage(img, 0, padTop);
        ctx.font = `900 ${fontSize}px Impact, Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = textColor;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(3, Math.round(fontSize / 10));
        if (topText) {
          const y = padTop > 0 ? padTop / 2 + fontSize / 3 : fontSize + 18;
          if (padTop === 0) ctx.strokeText(topText, canvas.width / 2, y);
          ctx.fillText(topText, canvas.width / 2, y);
        }
        if (bottomText) {
          const y = canvas.height - 24;
          ctx.strokeText(bottomText, canvas.width / 2, y);
          ctx.fillText(bottomText, canvas.width / 2, y);
        }
      } finally {
        URL.revokeObjectURL(u);
      }
    } else if (preset === 'image-to-ascii' && files[0]) {
      const u = URL.createObjectURL(files[0]);
      try {
        const img = await loadImageElement(u);
        const cols = Math.max(20, Math.min(180, asciiCols));
        const rows = Math.max(10, Math.round((img.naturalHeight / img.naturalWidth) * cols * 0.5));
        const c = document.createElement('canvas');
        c.width = cols;
        c.height = rows;
        const cctx = c.getContext('2d')!;
        cctx.drawImage(img, 0, 0, cols, rows);
        const d = cctx.getImageData(0, 0, cols, rows).data;
        const ramp = '@%#*+=-:. ';
        let out = '';
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const i = (y * cols + x) * 4;
            const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
            out += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
          }
          out += '\n';
        }
        setAsciiArt(out);
      } finally {
        URL.revokeObjectURL(u);
      }
    } else if (preset === 'sprite-sheet-generator' && files.length > 0) {
      const urls = files.map((f) => URL.createObjectURL(f));
      try {
        const imgs = await Promise.all(urls.map(loadImageElement));
        const cols = Math.ceil(Math.sqrt(imgs.length));
        const rows = Math.ceil(imgs.length / cols);
        const cw = Math.max(...imgs.map((i) => i.naturalWidth));
        const ch = Math.max(...imgs.map((i) => i.naturalHeight));
        canvas.width = cols * cw;
        canvas.height = rows * ch;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const meta: Record<string, { x: number; y: number; w: number; h: number }> = {};
        imgs.forEach((im, idx) => {
          const x = (idx % cols) * cw;
          const y = Math.floor(idx / cols) * ch;
          ctx.drawImage(im, x, y);
          meta[files[idx].name] = { x, y, w: im.naturalWidth, h: im.naturalHeight };
        });
        setSpriteJson(JSON.stringify(meta, null, 2));
      } finally {
        urls.forEach((u) => URL.revokeObjectURL(u));
      }
    }
  }, [preset, favChar, favBg, favFg, phW, phH, phBg, phFg, phText, isCaptionMode, files, topText, bottomText, textColor, fontSize, asciiCols]);

  useEffect(() => {
    void renderPreview();
  }, [renderPreview]);

  const exportIcoOrBundle = async (bundleZip: boolean) => {
    setLoading(true);
    try {
      let srcCanvas = canvasRef.current!;
      if (preset !== 'text-favicon' && files[0]) {
        const u = URL.createObjectURL(files[0]);
        const img = await loadImageElement(u);
        URL.revokeObjectURL(u);
        srcCanvas = document.createElement('canvas');
        srcCanvas.width = img.naturalWidth;
        srcCanvas.height = img.naturalHeight;
        srcCanvas.getContext('2d')!.drawImage(img, 0, 0);
      }
      const sizes = bundleZip ? [16, 32, 48, 64, 180, 192, 512] : [16, 32, 48];
      const pngEntries: { size: number; bytes: Uint8Array; blob: Blob }[] = [];
      for (const s of sizes) {
        const c = document.createElement('canvas');
        c.width = s;
        c.height = s;
        c.getContext('2d')!.drawImage(srcCanvas, 0, 0, s, s);
        const blob = await canvasToBlob(c, 'image/png');
        pngEntries.push({ size: s, bytes: new Uint8Array(await blob.arrayBuffer()), blob });
      }
      const ico = buildIcoFromPngs(pngEntries.filter((p) => p.size <= 48));
      if (!bundleZip) {
        downloadBlob(ico, 'favicon.ico');
      } else {
        const zip = await zipFilesInWorker([
          { name: 'favicon.ico', blob: ico },
          ...pngEntries.map((p) => ({ name: `icon-${p.size}x${p.size}.png`, blob: p.blob })),
        ]);
        downloadBlob(zip, `${preset}-icons.zip`);
      }
    } finally {
      setLoading(false);
    }
  };

  const makeGif = async () => {
    if (files.length === 0) return;
    setLoading(true);
    try {
      const urls = files.map((f) => URL.createObjectURL(f));
      const imgs = await Promise.all(urls.map(loadImageElement));
      urls.forEach((u) => URL.revokeObjectURL(u));

      const w = Math.min(640, imgs[0].naturalWidth);
      const h = Math.round((imgs[0].naturalHeight / imgs[0].naturalWidth) * w);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      const delayMs = Math.round(1000 / Math.max(1, fps));
      const frames = imgs.map((im) => {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(im, 0, 0, w, h);
        return { delayMs, imageData: ctx.getImageData(0, 0, w, h) };
      });
      const blob = await encodeGifInWorker(w, h, frames, 0, 256);
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      setGifUrl(URL.createObjectURL(blob));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={Wand2} gradient="from-violet-500 to-pink-600 shadow-violet-200">
      {preset !== 'text-favicon' && preset !== 'placeholder-image' && (
        <FileDropArea
          accept="image/*"
          multiple={preset === 'gif-maker' || preset === 'sprite-sheet-generator'}
          onFiles={setFiles}
          title={preset === 'gif-maker' || preset === 'sprite-sheet-generator' ? 'Drop multiple image frames' : 'Drop an image'}
          badges={['PNG', 'JPG', 'WEBP']}
        />
      )}

      {isFaviconMode && (preset === 'text-favicon' || files.length > 0) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'text-favicon' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <label className="text-xs font-semibold text-slate-600">Symbol / Text
                <input type="text" maxLength={2} value={favChar} onChange={(e) => setFavChar(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold" />
              </label>
              <label className="text-xs font-semibold text-slate-600">Background
                <input type="color" value={favBg} onChange={(e) => setFavBg(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-slate-200" />
              </label>
              <label className="text-xs font-semibold text-slate-600">Foreground
                <input type="color" value={favFg} onChange={(e) => setFavFg(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-slate-200" />
              </label>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {preset === 'text-favicon' && <canvas ref={canvasRef} className="w-20 h-20 rounded-xl border border-slate-200 shadow-sm" />}
            <div className="flex flex-wrap gap-2 ml-auto">
              <button onClick={() => exportIcoOrBundle(false)} disabled={loading} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50">
                Download .ICO
              </button>
              <button onClick={() => exportIcoOrBundle(true)} disabled={loading} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md">
                {loading && <Loader2 size={14} className="animate-spin" />} Download Full Icon Pack (ZIP)
              </button>
            </div>
          </div>
        </div>
      )}

      {preset === 'gif-maker' && files.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-2">
              Speed ({fps} FPS)
              <input type="range" min={1} max={24} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="accent-indigo-600" />
            </label>
            <button onClick={makeGif} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
              {loading && <Loader2 size={14} className="animate-spin" />} Generate GIF ({files.length} frames)
            </button>
          </div>
          {gifUrl && (
            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-slate-50">
              <img src={gifUrl} alt="Animated GIF" className="max-h-72 rounded-lg shadow-sm" />
              <a href={gifUrl} download="animated.gif" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold no-underline">
                <Download size={14} /> Download GIF
              </a>
            </div>
          )}
        </div>
      )}

      {(isCaptionMode && files.length > 0) || preset === 'placeholder-image' || (preset === 'sprite-sheet-generator' && files.length > 0) ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {isCaptionMode && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input type="text" value={topText} onChange={(e) => setTopText(e.target.value)} placeholder="Top text" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <input type="text" value={bottomText} onChange={(e) => setBottomText(e.target.value)} placeholder="Bottom text" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">Size {fontSize}px
                <input type="range" min={16} max={96} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="flex-1 accent-indigo-600" />
              </label>
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-9 rounded-xl border border-slate-200" />
            </div>
          )}

          {preset === 'placeholder-image' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <label className="text-xs font-semibold text-slate-600">Width<NumericInput min={16} max={4000} allowDecimal={false} fallbackValue={800} value={phW} onChange={setPhW} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
              <label className="text-xs font-semibold text-slate-600">Height<NumericInput min={16} max={4000} allowDecimal={false} fallbackValue={450} value={phH} onChange={setPhH} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
              <label className="text-xs font-semibold text-slate-600">Label<input type="text" value={phText} onChange={(e) => setPhText(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
              <label className="text-xs font-semibold text-slate-600">BG<input type="color" value={phBg} onChange={(e) => setPhBg(e.target.value)} className="mt-1 w-full h-8 rounded-lg border border-slate-200" /></label>
              <label className="text-xs font-semibold text-slate-600">Text<input type="color" value={phFg} onChange={(e) => setPhFg(e.target.value)} className="mt-1 w-full h-8 rounded-lg border border-slate-200" /></label>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 p-4 flex justify-center">
            <canvas ref={canvasRef} className="max-w-full max-h-[50vh] rounded-lg shadow-sm" />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {preset === 'sprite-sheet-generator' && spriteJson && (
              <button onClick={() => downloadText(spriteJson, 'sprites.json', 'application/json')} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                Download Sprite JSON
              </button>
            )}
            <button
              onClick={async () => {
                if (!canvasRef.current) return;
                downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), `${preset}.png`);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md"
            >
              <Download size={14} /> Download PNG
            </button>
          </div>
        </div>
      ) : null}

      {preset === 'image-to-ascii' && asciiArt && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-2">
              Width ({asciiCols} chars)
              <input type="range" min={30} max={160} value={asciiCols} onChange={(e) => setAsciiCols(Number(e.target.value))} className="accent-indigo-600" />
            </label>
            <div className="flex gap-2">
              <CopyBtn text={asciiArt} label="Copy ASCII" />
              <button onClick={() => downloadText(asciiArt, 'ascii-art.txt')} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                Download .TXT
              </button>
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-slate-900 text-emerald-400 text-[9px] leading-[1.05] font-mono overflow-x-auto">{asciiArt}</pre>
        </div>
      )}
    </ToolShell>
  );
};
