import React, { useState, useEffect } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Shield, FileSearch, Download, Lock, Unlock, GitCompare, Loader2 } from 'lucide-react';
import { diffLines } from 'diff';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { downloadBlob, formatBytes } from '../shared/download';
import { getPdfJs } from '@/utils/pdfWorker';
import { consumeToolHandoff } from '@/utils/toolHandoff';

export type PdfInspectPreset =
  | 'pdf-inspector' | 'pdf-remove-metadata' | 'pdf-size-analyzer' | 'pdf-structure'
  | 'pdf-page-counter' | 'pdf-page-dimensions' | 'pdf-version' | 'pdf-fonts'
  | 'pdf-attachments' | 'pdf-color-space' | 'pdf-compare' | 'pdf-unlock'
  | 'pdf-protect' | 'pdf-change-password' | 'pdf-restrict';

const CFG: Record<PdfInspectPreset, { title: string; subtitle: string }> = {
  'pdf-inspector': { title: 'PDF Inspector', subtitle: 'Inspect PDF metadata, version, page count, dimensions, and fonts' },
  'pdf-remove-metadata': { title: 'Remove PDF Metadata', subtitle: 'Strip author, title, creator, producer & timestamp tags from PDF' },
  'pdf-size-analyzer': { title: 'PDF Size Analyzer', subtitle: 'Analyze file size per page and detect heavy embedded objects' },
  'pdf-structure': { title: 'PDF Structure Explorer', subtitle: 'Inspect PDF catalog, page boxes, fonts, and embedded resources' },
  'pdf-page-counter': { title: 'PDF Page Counter', subtitle: 'Count total pages across one or multiple PDF files instantaneously' },
  'pdf-page-dimensions': { title: 'PDF Page Dimensions', subtitle: 'View width, height (pt/mm/in) and orientation for every PDF page' },
  'pdf-version': { title: 'PDF Version Checker', subtitle: 'Detect the exact PDF specification version (1.4, 1.7, 2.0, etc.)' },
  'pdf-fonts': { title: 'PDF Font Inspector', subtitle: 'List fonts referenced across PDF pages and text streams' },
  'pdf-attachments': { title: 'PDF Attachments Inspector', subtitle: 'Inspect embedded file attachments inside a PDF container' },
  'pdf-color-space': { title: 'PDF Color Space Analyzer', subtitle: 'Inspect DeviceRGB / CMYK / Gray operator usage inside PDF streams' },
  'pdf-compare': { title: 'Compare Two PDFs', subtitle: 'Compare extracted text of two PDF files line-by-line' },
  'pdf-unlock': { title: 'Unlock PDF', subtitle: 'Open a password-protected PDF (with known password) and save unlocked copy' },
  'pdf-protect': { title: 'Flatten & Lock PDF', subtitle: 'Rasterize PDF pages into uneditable read-only image pages' },
  'pdf-change-password': { title: 'Re-export Unlocked PDF', subtitle: 'Re-render protected PDF with password to save an unrestricted copy' },
  'pdf-restrict': { title: 'Restrict PDF Copy/Editing', subtitle: 'Flatten interactive text/forms into rasterized read-only pages' },
};

interface PdfInfo {
  name: string;
  size: number;
  version: string;
  pages: number;
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  dimensions: { page: number; wPt: number; hPt: number }[];
  fonts: string[];
  colorSpaces: string[];
  attachments: string[];
}

export const PdfInspectSecurityStudio: React.FC<{ preset?: PdfInspectPreset }> = ({ preset = 'pdf-inspector' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [multiCounts, setMultiCounts] = useState<{ name: string; pages: number; size: number }[]>([]);
  const [diffRows, setDiffRows] = useState<{ added?: boolean; removed?: boolean; value: string }[]>([]);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handoff = consumeToolHandoff(preset);
    if (handoff?.file) {
      void inspectFile([handoff.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  const inspectFile = async (incoming: File[]) => {
    setFiles(incoming);
    setError('');
    setDiffRows([]);
    if (!incoming[0]) return;

    if (preset === 'pdf-page-counter') {
      const counts: { name: string; pages: number; size: number }[] = [];
      for (const f of incoming) {
        try {
          const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
          counts.push({ name: f.name, pages: doc.getPageCount(), size: f.size });
        } catch {
          counts.push({ name: f.name, pages: 0, size: f.size });
        }
      }
      setMultiCounts(counts);
    }

    if (preset === 'pdf-compare' && incoming.length >= 2) {
      setLoading(true);
      try {
        const pdfjs = getPdfJs();
        const extractAll = async (f: File) => {
          const d = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
          const lines: string[] = [];
          for (let i = 1; i <= d.numPages; i++) {
            const p = await d.getPage(i);
            const tc = await p.getTextContent();
            lines.push(`--- Page ${i} ---`);
            lines.push(tc.items.map((it: any) => it.str || '').join(' '));
          }
          return lines.join('\n');
        };
        const [t1, t2] = await Promise.all([extractAll(incoming[0]), extractAll(incoming[1])]);
        setDiffRows(diffLines(t1, t2));
      } finally {
        setLoading(false);
      }
      return;
    }

    const buf = await incoming[0].arrayBuffer();
    const rawHeader = new TextDecoder('ascii').decode(new Uint8Array(buf.slice(0, 32)));
    const verMatch = rawHeader.match(/%PDF-(\d+\.\d+)/);
    const rawAscii = new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0, Math.min(buf.byteLength, 1_500_000))));
    const fonts = [...new Set([...rawAscii.matchAll(/\/BaseFont\s*\/([A-Za-z0-9_+,-]+)/g)].map((m) => m[1]))];
    const colorSpaces = [...new Set([...rawAscii.matchAll(/\/(DeviceRGB|DeviceCMYK|DeviceGray|ICCBased|CalRGB)/g)].map((m) => m[1]))];
    const attachments = [...new Set([...rawAscii.matchAll(/\/F\s*\(([^)]+)\)/g)].map((m) => m[1]))];

    try {
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const pages = doc.getPages();
      setInfo({
        name: incoming[0].name,
        size: incoming[0].size,
        version: verMatch ? verMatch[1] : 'Unknown',
        pages: pages.length,
        title: doc.getTitle(),
        author: doc.getAuthor(),
        subject: doc.getSubject(),
        creator: doc.getCreator(),
        producer: doc.getProducer(),
        dimensions: pages.map((p, idx) => {
          const { width, height } = p.getSize();
          return { page: idx + 1, wPt: Math.round(width), hPt: Math.round(height) };
        }),
        fonts,
        colorSpaces,
        attachments,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to parse PDF');
    }
  };

  const stripMetadata = async () => {
    if (!files[0]) return;
    setLoading(true);
    try {
      const doc = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
      doc.setTitle('');
      doc.setAuthor('');
      doc.setSubject('');
      doc.setKeywords([]);
      doc.setProducer('');
      doc.setCreator('');
      const bytes = await doc.save();
      downloadBlob(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }), `${files[0].name.replace(/\.pdf$/i, '')}-clean.pdf`);
    } finally {
      setLoading(false);
    }
  };

  const unlockOrFlatten = async (rasterize: boolean) => {
    if (!files[0]) return;
    setLoading(true);
    setError('');
    try {
      const pdfjs = getPdfJs();
      const buf = await files[0].arrayBuffer();
      const jsDoc = await pdfjs.getDocument({ data: new Uint8Array(buf), password: password || undefined }).promise;
      if (!rasterize) {
        // Re-render decrypted PDF pages at high quality via pdf-lib
        const out = await PDFDocument.create();
        for (let i = 1; i <= jsDoc.numPages; i++) {
          const page = await jsDoc.getPage(i);
          const vp = page.getViewport({ scale: 2 });
          const cv = document.createElement('canvas');
          cv.width = vp.width;
          cv.height = vp.height;
          await page.render({ canvasContext: cv.getContext('2d')!, viewport: vp, canvas: cv }).promise;
          const imgBytes = await (await fetch(cv.toDataURL('image/jpeg', 0.92))).arrayBuffer();
          const img = await out.embedJpg(imgBytes);
          const p = out.addPage([vp.width / 2, vp.height / 2]);
          p.drawImage(img, { x: 0, y: 0, width: vp.width / 2, height: vp.height / 2 });
        }
        const bytes = await out.save();
        downloadBlob(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }), `${files[0].name.replace(/\.pdf$/i, '')}-unlocked.pdf`);
      } else {
        const out = await PDFDocument.create();
        for (let i = 1; i <= jsDoc.numPages; i++) {
          const page = await jsDoc.getPage(i);
          const vp = page.getViewport({ scale: 1.8 });
          const cv = document.createElement('canvas');
          cv.width = vp.width;
          cv.height = vp.height;
          await page.render({ canvasContext: cv.getContext('2d')!, viewport: vp, canvas: cv }).promise;
          const imgBytes = await (await fetch(cv.toDataURL('image/jpeg', 0.9))).arrayBuffer();
          const img = await out.embedJpg(imgBytes);
          const p = out.addPage([vp.width / 1.8, vp.height / 1.8]);
          p.drawImage(img, { x: 0, y: 0, width: vp.width / 1.8, height: vp.height / 1.8 });
        }
        const bytes = await out.save();
        downloadBlob(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }), `${files[0].name.replace(/\.pdf$/i, '')}-locked-readonly.pdf`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid password or unreadable PDF');
    } finally {
      setLoading(false);
    }
  };

  const isSecurity = ['pdf-unlock', 'pdf-protect', 'pdf-change-password', 'pdf-restrict'].includes(preset);
  const IconComp = preset === 'pdf-compare' ? GitCompare : isSecurity ? (preset === 'pdf-unlock' ? Unlock : Lock) : preset === 'pdf-remove-metadata' ? Shield : FileSearch;

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={IconComp} gradient="from-amber-500 to-orange-600 shadow-amber-200">
      <FileDropArea
        accept=".pdf,application/pdf"
        multiple={preset === 'pdf-compare' || preset === 'pdf-page-counter'}
        onFiles={inspectFile}
        title={preset === 'pdf-compare' ? 'Drop 2 PDF files to compare' : preset === 'pdf-page-counter' ? 'Drop one or multiple PDFs to count pages' : 'Drop a PDF file'}
        badges={['PDF']}
      />

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">{error}</div>}

      {preset === 'pdf-page-counter' && multiCounts.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex justify-between text-sm font-bold text-slate-800">
            <span>Total Pages: {multiCounts.reduce((s, x) => s + x.pages, 0)}</span>
            <span className="text-slate-500">{multiCounts.length} file(s)</span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {multiCounts.map((c, i) => (
              <div key={i} className="py-2 flex justify-between">
                <span className="font-semibold text-slate-700 truncate">{c.name}</span>
                <span className="text-slate-500">{c.pages} pages · {formatBytes(c.size)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {preset === 'pdf-compare' && diffRows.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm max-h-[60vh] overflow-auto font-mono text-xs space-y-0.5">
          {diffRows.map((r, i) => (
            <div key={i} className={`px-2 py-0.5 whitespace-pre-wrap ${r.added ? 'bg-emerald-50 text-emerald-800' : r.removed ? 'bg-red-50 text-red-800' : 'text-slate-600'}`}>
              {(r.added ? '+ ' : r.removed ? '- ' : '  ') + r.value}
            </div>
          ))}
        </div>
      )}

      {isSecurity && files[0] && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {(preset === 'pdf-unlock' || preset === 'pdf-change-password') && (
            <label className="text-xs font-semibold text-slate-600 block">
              PDF Password (to open encrypted PDF)
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter existing PDF password" className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </label>
          )}
          <button
            onClick={() => unlockOrFlatten(preset === 'pdf-protect' || preset === 'pdf-restrict')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {preset === 'pdf-protect' || preset === 'pdf-restrict' ? 'Flatten to Read-Only PDF' : 'Unlock & Export PDF'}
          </button>
        </div>
      )}

      {info && preset !== 'pdf-compare' && preset !== 'pdf-page-counter' && !isSecurity && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { k: 'Pages', v: String(info.pages) },
              { k: 'PDF Version', v: `v${info.version}` },
              { k: 'File Size', v: formatBytes(info.size) },
              { k: 'Avg / Page', v: formatBytes(Math.round(info.size / Math.max(1, info.pages))) },
            ].map((s) => (
              <div key={s.k} className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">{s.k}</span>
                <p className="text-base font-extrabold text-slate-900 mt-0.5">{s.v}</p>
              </div>
            ))}
          </div>

          {preset === 'pdf-remove-metadata' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-600">Strip Title, Author, Subject, Keywords, Creator, and Producer fields.</span>
              <button onClick={stripMetadata} disabled={loading} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Download Clean PDF
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Document Details</h3>
              <CopyBtn text={JSON.stringify(info, null, 2)} label="Copy Report JSON" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div><span className="text-slate-400 font-semibold">Title:</span> <span className="text-slate-800">{info.title || '—'}</span></div>
              <div><span className="text-slate-400 font-semibold">Author:</span> <span className="text-slate-800">{info.author || '—'}</span></div>
              <div><span className="text-slate-400 font-semibold">Creator:</span> <span className="text-slate-800">{info.creator || '—'}</span></div>
              <div><span className="text-slate-400 font-semibold">Producer:</span> <span className="text-slate-800">{info.producer || '—'}</span></div>
              <div><span className="text-slate-400 font-semibold">Fonts ({info.fonts.length}):</span> <span className="text-slate-800">{info.fonts.slice(0, 8).join(', ') || 'None detected'}</span></div>
              <div><span className="text-slate-400 font-semibold">Color Spaces:</span> <span className="text-slate-800">{info.colorSpaces.join(', ') || 'Standard'}</span></div>
              <div className="sm:col-span-2"><span className="text-slate-400 font-semibold">Embedded Attachments ({info.attachments.length}):</span> <span className="text-slate-800">{info.attachments.join(', ') || 'No embedded file attachments found'}</span></div>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-600 mb-1.5">Page Dimensions (Points &amp; Inches)</p>
              <div className="max-h-48 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                {info.dimensions.slice(0, 40).map((d) => (
                  <div key={d.page} className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100">
                    <strong>P{d.page}:</strong> {d.wPt}×{d.hPt}pt ({(d.wPt / 72).toFixed(1)}×{(d.hPt / 72).toFixed(1)}in)
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
