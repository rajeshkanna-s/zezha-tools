import React, { useState } from 'react';
import { Frame, Download, Loader2 } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, loadImageElement } from '../shared/download';
import { zipFilesInWorker } from '@/workers/workerHelpers';

export type TransformPreset =
  | 'image-transform' | 'image-flip' | 'batch-rotate' | 'batch-crop'
  | 'image-border' | 'rounded-corners' | 'circle-crop';

const CFG: Record<TransformPreset, { title: string; subtitle: string; defAngle: number; defFlipH: boolean; defRadius: number; defCircle: boolean; defBorder: number }> = {
  'image-transform': { title: 'Image Transform Studio', subtitle: 'Rotate, flip, crop aspect ratio, add borders & round corners in batch', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 0 },
  'image-flip': { title: 'Flip Image', subtitle: 'Mirror images horizontally or vertically in one click', defAngle: 0, defFlipH: true, defRadius: 0, defCircle: false, defBorder: 0 },
  'batch-rotate': { title: 'Batch Rotate Images', subtitle: 'Rotate multiple images by 90°, 180°, or 270° and download as ZIP', defAngle: 90, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 0 },
  'batch-crop': { title: 'Batch Aspect Crop', subtitle: 'Center-crop dozens of photos to 1:1, 16:9, 4:3, or 4:5 uniformly', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 0 },
  'image-border': { title: 'Add Image Border', subtitle: 'Frame photos with customizable border thickness and color', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: false, defBorder: 24 },
  'rounded-corners': { title: 'Rounded Corners', subtitle: 'Apply smooth transparent rounded corners to any image', defAngle: 0, defFlipH: false, defRadius: 36, defCircle: false, defBorder: 0 },
  'circle-crop': { title: 'Circle Crop Image', subtitle: 'Crop avatars and logos into crisp transparent circles', defAngle: 0, defFlipH: false, defRadius: 0, defCircle: true, defBorder: 0 },
};

export const ImageTransformStudio: React.FC<{ preset?: TransformPreset }> = ({ preset = 'image-transform' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [angle, setAngle] = useState(cfg.defAngle);
  const [flipH, setFlipH] = useState(cfg.defFlipH);
  const [flipV, setFlipV] = useState(false);
  const [aspect, setAspect] = useState<'none' | '1:1' | '16:9' | '4:3' | '4:5'>(preset === 'batch-crop' || cfg.defCircle ? '1:1' : 'none');
  const [radius, setRadius] = useState(cfg.defRadius);
  const [circle, setCircle] = useState(cfg.defCircle);
  const [border, setBorder] = useState(cfg.defBorder);
  const [borderColor, setBorderColor] = useState('#ffffff');
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [outputs, setOutputs] = useState<{ name: string; blob: Blob }[]>([]);

  const renderOne = async (f: File): Promise<{ name: string; blob: Blob; url: string }> => {
    const srcUrl = URL.createObjectURL(f);
    try {
      const img = await loadImageElement(srcUrl);
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (aspect !== 'none') {
        const [rw, rh] = aspect.split(':').map(Number);
        let cw = sw, ch = Math.round((cw * rh) / rw);
        if (ch > sh) { ch = sh; cw = Math.round((ch * rw) / rh); }
        sx = Math.round((sw - cw) / 2);
        sy = Math.round((sh - ch) / 2);
        sw = cw; sh = ch;
      }

      const rotated = angle % 180 !== 0;
      const bw = (rotated ? sh : sw) + border * 2;
      const bh = (rotated ? sw : sh) + border * 2;
      const canvas = document.createElement('canvas');
      canvas.width = bw;
      canvas.height = bh;
      const ctx = canvas.getContext('2d')!;

      if (circle) {
        const size = Math.min(bw, bh);
        canvas.width = size;
        canvas.height = size;
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.clip();
      } else if (radius > 0) {
        ctx.beginPath();
        ctx.roundRect(0, 0, bw, bh, radius);
        ctx.clip();
      }

      if (border > 0) {
        ctx.fillStyle = borderColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();

      const blob = await canvasToBlob(canvas, 'image/png');
      const name = `${f.name.replace(/\.[^.]+$/, '')}-transformed.png`;
      return { name, blob, url: URL.createObjectURL(blob) };
    } finally {
      URL.revokeObjectURL(srcUrl);
    }
  };

  const run = async () => {
    if (files.length === 0) return;
    setLoading(true);
    try {
      const res = await Promise.all(files.map(renderOne));
      setOutputs(res.map(({ name, blob }) => ({ name, blob })));
      if (res[0]) setPreviewUrl(res[0].url);
    } finally {
      setLoading(false);
    }
  };

  const downloadAll = async () => {
    if (outputs.length === 1) return downloadBlob(outputs[0].blob, outputs[0].name);
    const zip = await zipFilesInWorker(outputs);
    downloadBlob(zip, 'transformed-images.zip');
  };

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={Frame} gradient="from-sky-500 to-indigo-600 shadow-sky-200">
      <FileDropArea
        accept="image/*"
        multiple
        onFiles={(incoming) => {
          setFiles(incoming);
          setOutputs([]);
          setPreviewUrl('');
        }}
        title="Drop one or multiple images"
        badges={['PNG', 'JPG', 'WEBP']}
      />

      {files.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-3 mb-3 border-b border-slate-100">
              <span className="font-bold text-slate-700">{files.length} file(s) selected</span>
              {outputs.length > 0 && (
                <button onClick={downloadAll} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">
                  <Download size={13} /> {outputs.length > 1 ? 'Download ZIP' : 'Download PNG'}
                </button>
              )}
            </div>
            <div className="flex-1 min-h-[260px] rounded-xl bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] bg-slate-50 flex items-center justify-center p-4">
              {previewUrl ? (
                <img src={previewUrl} alt="Transformed preview" className="max-w-full max-h-[50vh] rounded-lg shadow-sm" />
              ) : (
                <p className="text-xs text-slate-400">Adjust options and click Apply Transform to preview</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3.5">
            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1.5">Rotation</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 90, 180, 270].map((a) => (
                  <button key={a} onClick={() => setAngle(a)} className={`py-1.5 rounded-lg border text-xs font-bold ${angle === a ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                    {a}°
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setFlipH((v) => !v)} className={`py-2 rounded-xl border text-xs font-bold ${flipH ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>Flip Horizontal</button>
              <button onClick={() => setFlipV((v) => !v)} className={`py-2 rounded-xl border text-xs font-bold ${flipV ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>Flip Vertical</button>
            </div>

            <label className="text-xs font-bold text-slate-700 block">
              Aspect Crop
              <select value={aspect} onChange={(e) => setAspect(e.target.value as typeof aspect)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
                <option value="none">Original Aspect</option>
                <option value="1:1">1:1 Square</option>
                <option value="16:9">16:9 Widescreen</option>
                <option value="4:3">4:3 Standard</option>
                <option value="4:5">4:5 Portrait</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={circle} onChange={(e) => setCircle(e.target.checked)} className="accent-indigo-600" />
              Circle Mask Crop
            </label>

            {!circle && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Corner Radius</span><span>{radius}px</span>
                </div>
                <input type="range" min={0} max={200} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-slate-600">
                Border (px)
                <input type="number" min={0} max={200} value={border} onChange={(e) => setBorder(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Border Color
                <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="mt-1 w-full h-8 rounded-lg border border-slate-200" />
              </label>
            </div>

            <button onClick={run} disabled={loading} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5">
              {loading && <Loader2 size={14} className="animate-spin" />}
              Apply Transform
            </button>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
