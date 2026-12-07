import React, { useState } from 'react';
import { Layers, Download, Loader2, Trash2, CheckCircle2 } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { zipFilesInWorker } from '@/workers/workerHelpers';
import { NumericInput } from '@/components/NumericInput';

export type ConvertBatchPreset =
  | 'image-convert' | 'image-optimizer' | 'jpg-to-png' | 'png-to-jpg'
  | 'jpg-to-webp' | 'png-to-webp' | 'webp-to-jpg' | 'webp-to-png'
  | 'avif-to-jpg' | 'avif-to-png' | 'bmp-to-png' | 'gif-to-png'
  | 'batch-images' | 'batch-resize' | 'batch-convert' | 'batch-compress';

const PRESET_MAP: Record<ConvertBatchPreset, { title: string; subtitle: string; targetFmt: 'png' | 'jpeg' | 'webp'; quality: number }> = {
  'image-convert': { title: 'Image Converter', subtitle: 'Convert images between PNG, JPEG, and WebP formats in bulk', targetFmt: 'webp', quality: 90 },
  'image-optimizer': { title: 'Image Optimizer', subtitle: 'Optimize and shrink images with smart quality & dimension settings', targetFmt: 'webp', quality: 82 },
  'jpg-to-png': { title: 'JPG to PNG Converter', subtitle: 'Convert JPEG photos to lossless PNG images locally', targetFmt: 'png', quality: 100 },
  'png-to-jpg': { title: 'PNG to JPG Converter', subtitle: 'Convert PNG images to lightweight JPEG files with white fill', targetFmt: 'jpeg', quality: 88 },
  'jpg-to-webp': { title: 'JPG to WebP Converter', subtitle: 'Convert JPEG images to modern high-compression WebP', targetFmt: 'webp', quality: 84 },
  'png-to-webp': { title: 'PNG to WebP Converter', subtitle: 'Convert transparent PNGs to smaller WebP files', targetFmt: 'webp', quality: 86 },
  'webp-to-jpg': { title: 'WebP to JPG Converter', subtitle: 'Convert WebP files to universally compatible JPEG', targetFmt: 'jpeg', quality: 90 },
  'webp-to-png': { title: 'WebP to PNG Converter', subtitle: 'Convert WebP graphics to lossless PNG images', targetFmt: 'png', quality: 100 },
  'avif-to-jpg': { title: 'AVIF to JPG Converter', subtitle: 'Decode AVIF photos and save as JPEG directly in browser', targetFmt: 'jpeg', quality: 90 },
  'avif-to-png': { title: 'AVIF to PNG Converter', subtitle: 'Decode AVIF images and export lossless PNG', targetFmt: 'png', quality: 100 },
  'bmp-to-png': { title: 'BMP to PNG Converter', subtitle: 'Convert uncompressed BMP bitmaps to compact PNG', targetFmt: 'png', quality: 100 },
  'gif-to-png': { title: 'GIF to PNG Converter', subtitle: 'Convert GIF images into crisp PNG files', targetFmt: 'png', quality: 100 },
  'batch-images': { title: 'Batch Image Processor', subtitle: 'Convert, resize, and compress dozens of images at once', targetFmt: 'webp', quality: 85 },
  'batch-resize': { title: 'Batch Image Resizer', subtitle: 'Resize multiple images simultaneously to a max width or height', targetFmt: 'png', quality: 92 },
  'batch-convert': { title: 'Batch Image Converter', subtitle: 'Bulk convert folders of images and download as one ZIP', targetFmt: 'webp', quality: 88 },
  'batch-compress': { title: 'Batch Image Compressor', subtitle: 'Shrink multiple images together with quality control & ZIP export', targetFmt: 'jpeg', quality: 72 },
};

interface ConvertedItem {
  name: string;
  origSize: number;
  newSize: number;
  blob: Blob;
  previewUrl: string;
}

export const ImageConvertBatchStudio: React.FC<{ preset?: ConvertBatchPreset }> = ({ preset = 'image-convert' }) => {
  const cfg = PRESET_MAP[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [targetFmt, setTargetFmt] = useState<'png' | 'jpeg' | 'webp'>(cfg.targetFmt);
  const [quality, setQuality] = useState(cfg.quality);
  const [maxDim, setMaxDim] = useState<number>(0);
  const [bgFill, setBgFill] = useState('#ffffff');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ConvertedItem[]>([]);

  const processAll = async () => {
    if (files.length === 0) return;
    setLoading(true);
    const out: ConvertedItem[] = [];
    const mime = `image/${targetFmt}`;
    const ext = targetFmt === 'jpeg' ? 'jpg' : targetFmt;

    try {
      for (const f of files) {
        const url = URL.createObjectURL(f);
        try {
          const img = await loadImageElement(url);
          let w = img.naturalWidth;
          let h = img.naturalHeight;
          if (maxDim > 0 && (w > maxDim || h > maxDim)) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d')!;
          if (targetFmt === 'jpeg') {
            ctx.fillStyle = bgFill;
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          const blob = await canvasToBlob(canvas, mime, quality / 100);
          out.push({
            name: `${f.name.replace(/\.[^.]+$/, '')}.${ext}`,
            origSize: f.size,
            newSize: blob.size,
            blob,
            previewUrl: URL.createObjectURL(blob),
          });
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      setResults(out);
    } finally {
      setLoading(false);
    }
  };

  const downloadZip = async () => {
    if (results.length === 1) {
      downloadBlob(results[0].blob, results[0].name);
      return;
    }
    const zipBlob = await zipFilesInWorker(results.map((r) => ({ name: r.name, blob: r.blob })));
    downloadBlob(zipBlob, `converted-images-${targetFmt}.zip`);
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Layers}
      gradient="from-cyan-500 to-indigo-600 shadow-cyan-200"
    >
      <FileDropArea
        accept="image/*"
        multiple
        onFiles={(incoming) => {
          setFiles((prev) => [...prev, ...incoming]);
          setResults([]);
        }}
        title="Drop one or multiple images here"
        hint="Fast batch conversion & ZIP packaging in Web Worker"
        badges={['PNG', 'JPG', 'WEBP', 'AVIF', 'BMP', 'GIF']}
      />

      {files.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <label className="text-xs font-semibold text-slate-600">
              Output Format
              <select
                value={targetFmt}
                onChange={(e) => setTargetFmt(e.target.value as 'png' | 'jpeg' | 'webp')}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white"
              >
                <option value="webp">WebP (Smallest)</option>
                <option value="png">PNG (Lossless)</option>
                <option value="jpeg">JPEG (Universal)</option>
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-600">
              Quality ({quality}%)
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                disabled={targetFmt === 'png'}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2.5 w-full accent-indigo-600"
              />
            </label>

            <label className="text-xs font-semibold text-slate-600">
              Max Dimension (px, 0=keep)
              <NumericInput
                min={0}
                allowDecimal={false}
                value={maxDim}
                onChange={setMaxDim}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
            </label>

            {targetFmt === 'jpeg' && (
              <label className="text-xs font-semibold text-slate-600">
                Transparency Fill
                <input
                  type="color"
                  value={bgFill}
                  onChange={(e) => setBgFill(e.target.value)}
                  className="mt-1 w-full h-9 rounded-xl border border-slate-200 cursor-pointer"
                />
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-600">{files.length} image(s) queued</span>
            <div className="flex gap-2">
              <button
                onClick={() => { setFiles([]); setResults([]); }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Trash2 size={13} /> Clear
              </button>
              <button
                onClick={processAll}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md disabled:opacity-50"
              >
                {loading && <Loader2 size={14} className="animate-spin" />}
                Convert All
              </button>
            </div>
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <CheckCircle2 size={16} />
              <span>Converted {results.length} image(s)</span>
            </div>
            <button
              onClick={downloadZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
            >
              <Download size={14} /> {results.length > 1 ? 'Download All (ZIP)' : 'Download'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {results.map((r, i) => {
              const savedPct = Math.round(((r.origSize - r.newSize) / Math.max(1, r.origSize)) * 100);
              return (
                <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100 bg-slate-50/70">
                  <img src={r.previewUrl} alt={r.name} className="w-12 h-12 rounded-lg object-cover bg-white border border-slate-200 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">{r.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatBytes(r.origSize)} → <strong className="text-slate-700">{formatBytes(r.newSize)}</strong>
                      {savedPct > 0 && <span className="text-emerald-600 font-semibold ml-1">(-{savedPct}%)</span>}
                    </p>
                  </div>
                  <button
                    onClick={() => downloadBlob(r.blob, r.name)}
                    className="p-2 rounded-lg bg-white border border-slate-200 text-indigo-600 hover:bg-indigo-50 shrink-0"
                    title="Download"
                  >
                    <Download size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
