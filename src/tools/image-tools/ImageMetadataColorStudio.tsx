import React, { useState, useRef, useEffect } from 'react';
import exifr from 'exifr';
import { Palette, Download, ShieldCheck, Info, Eye } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { runImageEffect } from '@/workers/workerHelpers';

export type MetaColorPreset =
  | 'image-metadata' | 'remove-metadata' | 'image-dimensions'
  | 'color-extractor' | 'image-palette' | 'image-color-blindness'
  | 'exif-viewer' | 'exif-remover';

const CFG: Record<MetaColorPreset, { title: string; subtitle: string; mode: 'meta' | 'strip' | 'palette' | 'cb' }> = {
  'image-metadata': { title: 'Image Metadata & EXIF Viewer', subtitle: 'Inspect camera, lens, ISO, exposure, GPS & dimension metadata', mode: 'meta' },
  'exif-viewer': { title: 'EXIF Metadata Viewer', subtitle: 'View hidden EXIF, IPTC, XMP, and GPS location tags privately', mode: 'meta' },
  'remove-metadata': { title: 'Remove Image Metadata', subtitle: 'Strip all EXIF, GPS location & camera tags before sharing photos', mode: 'strip' },
  'exif-remover': { title: 'EXIF Privacy Remover', subtitle: 'Erase GPS coordinates and device metadata cleanly in-browser', mode: 'strip' },
  'image-dimensions': { title: 'Image Dimensions Inspector', subtitle: 'Inspect exact width, height, megapixels, aspect ratio & file size', mode: 'meta' },
  'color-extractor': { title: 'Color Extractor', subtitle: 'Extract dominant HEX, RGB, and HSL colors from any image', mode: 'palette' },
  'image-palette': { title: 'Image Palette Generator', subtitle: 'Generate harmonious color palettes directly from uploaded photos', mode: 'palette' },
  'image-color-blindness': { title: 'Image Color Blindness Simulator', subtitle: 'Preview images under Protanopia, Deuteranopia, Tritanopia & Achromatopsia', mode: 'cb' },
};

function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export const ImageMetadataColorStudio: React.FC<{ preset?: MetaColorPreset }> = ({ preset = 'image-metadata' }) => {
  const cfg = CFG[preset];
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [exifData, setExifData] = useState<Record<string, unknown> | null>(null);
  const [palette, setPalette] = useState<{ hex: string; rgb: string }[]>([]);
  const [cbType, setCbType] = useState<'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia'>('deuteranopia');

  const origRef = useRef<ImageData | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const u = URL.createObjectURL(f);
    setPreviewUrl(u);
    setFile(f);

    const img = await loadImageElement(u);
    setDims({ w: img.naturalWidth, h: img.naturalHeight });

    const cv = document.createElement('canvas');
    cv.width = Math.min(200, img.naturalWidth);
    cv.height = Math.min(200, img.naturalHeight);
    const ctx = cv.getContext('2d')!;
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;

    // Color quantization histogram (5-bit buckets)
    const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const qr = (data[i] >> 4) << 4;
      const qg = (data[i + 1] >> 4) << 4;
      const qb = (data[i + 2] >> 4) << 4;
      const k = `${qr},${qg},${qb}`;
      const cur = buckets.get(k);
      if (cur) cur.count++;
      else buckets.set(k, { r: qr, g: qg, b: qb, count: 1 });
    }
    const sorted = [...buckets.values()].sort((a, b) => b.count - a.count);
    const picked: typeof sorted = [];
    for (const c of sorted) {
      if (picked.every((p) => Math.hypot(p.r - c.r, p.g - c.g, p.b - c.b) > 46)) {
        picked.push(c);
        if (picked.length >= 8) break;
      }
    }
    setPalette(picked.map((p) => ({ hex: rgbToHex(p.r, p.g, p.b), rgb: `rgb(${p.r}, ${p.g}, ${p.b})` })));

    // Full canvas imageData for color blindness simulation
    const fc = document.createElement('canvas');
    fc.width = img.naturalWidth;
    fc.height = img.naturalHeight;
    const fctx = fc.getContext('2d')!;
    fctx.drawImage(img, 0, 0);
    origRef.current = fctx.getImageData(0, 0, fc.width, fc.height);

    try {
      const parsed = await exifr.parse(f, true);
      setExifData(parsed || {});
    } catch {
      setExifData({});
    }
  };

  useEffect(() => {
    if (cfg.mode !== 'cb' || !origRef.current || !canvasRef.current) return;
    (async () => {
      const out = await runImageEffect(cbType, origRef.current!);
      const cv = canvasRef.current!;
      cv.width = out.width;
      cv.height = out.height;
      cv.getContext('2d')?.putImageData(out, 0, 0);
    })();
  }, [cfg.mode, cbType, file]);

  const exportCleanImage = async () => {
    if (!origRef.current || !file) return;
    const cv = document.createElement('canvas');
    cv.width = origRef.current.width;
    cv.height = origRef.current.height;
    cv.getContext('2d')!.putImageData(origRef.current, 0, 0);
    const mime = file.type === 'image/jpeg' ? 'image/jpeg' : file.type === 'image/webp' ? 'image/webp' : 'image/png';
    const blob = await canvasToBlob(cv, mime, 0.94);
    downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-clean.${mime.split('/')[1]}`);
  };

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = dims.w && dims.h ? gcd(dims.w, dims.h) : 1;

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={cfg.mode === 'cb' ? Eye : cfg.mode === 'strip' ? ShieldCheck : cfg.mode === 'meta' ? Info : Palette}
      gradient="from-amber-500 to-rose-600 shadow-amber-200"
    >
      <FileDropArea accept="image/*" onFiles={onFiles} title="Drop an image to inspect" badges={['JPG', 'PNG', 'WEBP', 'HEIC', 'TIFF']} />

      {file && (
        <div className="space-y-5">
          {/* Quick dimensions summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { k: 'Dimensions', v: `${dims.w} × ${dims.h} px` },
              { k: 'Megapixels', v: `${((dims.w * dims.h) / 1e6).toFixed(2)} MP` },
              { k: 'Aspect Ratio', v: `${Math.round(dims.w / divisor)}:${Math.round(dims.h / divisor)}` },
              { k: 'File Size', v: formatBytes(file.size) },
            ].map((s) => (
              <div key={s.k} className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">{s.k}</span>
                <p className="text-base font-extrabold text-slate-900 mt-0.5">{s.v}</p>
              </div>
            ))}
          </div>

          {cfg.mode === 'strip' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Clean Metadata Copy Ready</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Detected {Object.keys(exifData || {}).length} metadata tag(s). Re-encoding via Canvas strips all EXIF, GPS & device tags.
                </p>
              </div>
              <button onClick={exportCleanImage} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shrink-0">
                <Download size={14} /> Download Stripped Image
              </button>
            </div>
          )}

          {cfg.mode === 'palette' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">Extracted Color Palette</h3>
                <CopyBtn text={palette.map((p) => p.hex).join(', ')} label="Copy HEX List" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {palette.map((c) => (
                  <div key={c.hex} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                    <div className="h-16" style={{ backgroundColor: c.hex }} />
                    <div className="p-2.5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-800 uppercase">{c.hex}</p>
                        <p className="text-[10px] text-slate-400">{c.rgb}</p>
                      </div>
                      <CopyBtn text={c.hex} label="" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {cfg.mode === 'cb' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
              <div className="flex flex-wrap gap-2">
                {([
                  { id: 'protanopia', label: 'Protanopia (Red-blind)' },
                  { id: 'deuteranopia', label: 'Deuteranopia (Green-blind)' },
                  { id: 'tritanopia', label: 'Tritanopia (Blue-blind)' },
                  { id: 'achromatopsia', label: 'Achromatopsia (Monochrome)' },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setCbType(t.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${cbType === t.id ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="rounded-xl bg-slate-50 p-3 flex justify-center">
                <canvas ref={canvasRef} className="max-w-full max-h-[50vh] rounded-lg shadow-sm" />
              </div>
            </div>
          )}

          {cfg.mode === 'meta' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-900 text-sm">EXIF / IPTC / XMP Metadata</h3>
                <CopyBtn text={JSON.stringify(exifData || {}, null, 2)} label="Copy JSON" />
              </div>
              {Object.keys(exifData || {}).length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No embedded EXIF/XMP tags found in this image.</p>
              ) : (
                <div className="max-h-72 overflow-y-auto overflow-x-auto custom-scrollbar">
                  <table className="w-full text-xs text-left">
                    <tbody className="divide-y divide-slate-100">
                      {Object.entries(exifData || {}).slice(0, 60).map(([k, v]) => (
                        <tr key={k}>
                          <td className="py-1.5 pr-4 font-semibold text-slate-600 whitespace-nowrap">{k}</td>
                          <td className="py-1.5 text-slate-800 break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
};
