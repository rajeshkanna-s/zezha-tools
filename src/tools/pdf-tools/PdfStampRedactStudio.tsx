import React, { useState } from 'react';
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import { Stamp, Download, Loader2 } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { downloadBlob } from '../shared/download';

export type PdfStampPreset = 'pdf-watermark' | 'pdf-page-numbers' | 'pdf-header-footer' | 'pdf-add-date' | 'pdf-bates' | 'pdf-redact';

const CFG: Record<PdfStampPreset, { title: string; subtitle: string }> = {
  'pdf-watermark': { title: 'Watermark PDF', subtitle: 'Stamp diagonal custom text watermarks across every page' },
  'pdf-page-numbers': { title: 'Add PDF Page Numbers', subtitle: 'Insert crisp page numbers (e.g. Page 1 of N) on all pages' },
  'pdf-header-footer': { title: 'PDF Header & Footer', subtitle: 'Add custom top headers and bottom footers across a PDF' },
  'pdf-add-date': { title: 'Add Date Stamp to PDF', subtitle: 'Stamp formatted dates onto PDF corners cleanly' },
  'pdf-bates': { title: 'Bates Numbering PDF', subtitle: 'Apply legal Bates sequential numbering (e.g. DOC-0001) to pages' },
  'pdf-redact': { title: 'Redact PDF Region', subtitle: 'Permanently cover header, footer, or custom box coordinates in black' },
};

export const PdfStampRedactStudio: React.FC<{ preset?: PdfStampPreset }> = ({ preset = 'pdf-watermark' }) => {
  const cfg = CFG[preset];
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState(
    preset === 'pdf-bates' ? 'CASE-' : preset === 'pdf-add-date' ? new Date().toISOString().slice(0, 10) : 'CONFIDENTIAL'
  );
  const [footerText, setFooterText] = useState('Zezha Tools — Client-Side Confidential');
  const [opacity, setOpacity] = useState(0.22);
  const [batesStart, setBatesStart] = useState(1);
  const [redactBox, setRedactBox] = useState({ x: 40, y: 700, w: 240, h: 40 });
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((p, idx) => {
        const { width, height } = p.getSize();
        if (preset === 'pdf-watermark') {
          p.drawText(text || 'CONFIDENTIAL', {
            x: width * 0.22,
            y: height * 0.42,
            size: Math.min(54, width / 10),
            font,
            color: rgb(0.35, 0.35, 0.45),
            opacity,
            rotate: degrees(35),
          });
        } else if (preset === 'pdf-page-numbers') {
          const label = `Page ${idx + 1} of ${total}`;
          p.drawText(label, { x: width / 2 - 32, y: 24, size: 10, font, color: rgb(0.2, 0.25, 0.35) });
        } else if (preset === 'pdf-header-footer') {
          if (text) p.drawText(text, { x: 36, y: height - 28, size: 10, font, color: rgb(0.25, 0.3, 0.4) });
          if (footerText) p.drawText(footerText, { x: 36, y: 22, size: 10, font, color: rgb(0.25, 0.3, 0.4) });
        } else if (preset === 'pdf-add-date') {
          p.drawText(text, { x: width - 110, y: height - 28, size: 10, font, color: rgb(0.2, 0.25, 0.35) });
        } else if (preset === 'pdf-bates') {
          const bates = `${text}${String(batesStart + idx).padStart(4, '0')}`;
          p.drawText(bates, { x: width - 120, y: 22, size: 10, font, color: rgb(0.1, 0.1, 0.2) });
        } else if (preset === 'pdf-redact') {
          p.drawRectangle({ x: redactBox.x, y: redactBox.y, width: redactBox.w, height: redactBox.h, color: rgb(0, 0, 0) });
        }
      });

      const bytes = await doc.save();
      downloadBlob(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-${preset}.pdf`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={Stamp} gradient="from-rose-500 to-orange-600 shadow-rose-200">
      <FileDropArea accept=".pdf,application/pdf" onFiles={(fs) => setFile(fs[0] || null)} title="Drop a PDF file" badges={['PDF']} />

      {file && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <p className="text-xs font-bold text-slate-700">{file.name}</p>

          {preset !== 'pdf-page-numbers' && preset !== 'pdf-redact' && (
            <label className="text-xs font-semibold text-slate-600 block">
              {preset === 'pdf-bates' ? 'Bates Prefix' : preset === 'pdf-header-footer' ? 'Header Text' : 'Stamp / Watermark Text'}
              <input type="text" value={text} onChange={(e) => setText(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </label>
          )}

          {preset === 'pdf-header-footer' && (
            <label className="text-xs font-semibold text-slate-600 block">
              Footer Text
              <input type="text" value={footerText} onChange={(e) => setFooterText(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </label>
          )}

          {preset === 'pdf-watermark' && (
            <label className="text-xs font-semibold text-slate-600 block">
              Opacity ({Math.round(opacity * 100)}%)
              <input type="range" min={0.05} max={0.8} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </label>
          )}

          {preset === 'pdf-bates' && (
            <label className="text-xs font-semibold text-slate-600 block">
              Starting Number
              <input type="number" min={1} value={batesStart} onChange={(e) => setBatesStart(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </label>
          )}

          {preset === 'pdf-redact' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['x', 'y', 'w', 'h'] as const).map((k) => (
                <label key={k} className="text-xs font-semibold text-slate-600 uppercase">
                  {k} (pt)
                  <input type="number" value={redactBox[k]} onChange={(e) => setRedactBox((b) => ({ ...b, [k]: Number(e.target.value) || 0 }))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" />
                </label>
              ))}
            </div>
          )}

          <button onClick={run} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Apply &amp; Download PDF
          </button>
        </div>
      )}
    </ToolShell>
  );
};
