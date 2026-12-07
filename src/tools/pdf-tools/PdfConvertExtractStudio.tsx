import React, { useState, useRef } from 'react';
import { jsPDF } from 'jspdf';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { renderAsync } from 'docx-preview';
import { unzipSync } from 'fflate';
import html2canvas from 'html2canvas';
import { FileOutput, Download, Loader2 } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, downloadText } from '../shared/download';
import { getPdfJs } from '@/utils/pdfWorker';
import { zipFilesInWorker } from '@/workers/workerHelpers';

export type PdfConvertPreset =
  | 'pdf-to-text' | 'pdf-images' | 'pdf-word-counter' | 'pdf-to-html'
  | 'pdf-to-webp' | 'pdf-to-jpg' | 'pdf-to-png'
  | 'text-to-pdf' | 'markdown-to-pdf' | 'docx-to-pdf' | 'pptx-to-pdf';

const CFG: Record<PdfConvertPreset, { title: string; subtitle: string }> = {
  'pdf-to-text': { title: 'PDF to Text', subtitle: 'Extract all readable text across every page of a PDF locally' },
  'pdf-images': { title: 'PDF Page Snapshots', subtitle: 'Render and export all PDF pages as crisp PNGs inside a ZIP' },
  'pdf-word-counter': { title: 'PDF Word & Character Counter', subtitle: 'Count words, characters, lines, and estimated reading time in PDFs' },
  'pdf-to-html': { title: 'PDF to HTML', subtitle: 'Convert PDF text blocks per page into clean semantic HTML' },
  'pdf-to-webp': { title: 'PDF to WebP', subtitle: 'Convert PDF pages into compact WebP images and download as ZIP' },
  'pdf-to-jpg': { title: 'PDF to JPG', subtitle: 'Convert PDF pages to high-resolution JPEG images' },
  'pdf-to-png': { title: 'PDF to PNG', subtitle: 'Convert PDF pages to lossless PNG images' },
  'text-to-pdf': { title: 'Text to PDF', subtitle: 'Convert plain text notes or logs into a clean paginated PDF' },
  'markdown-to-pdf': { title: 'Markdown to PDF', subtitle: 'Render formatted Markdown into a styled PDF document locally' },
  'docx-to-pdf': { title: 'DOCX to PDF Converter', subtitle: 'Render Word DOCX documents with docx-preview and export PDF' },
  'pptx-to-pdf': { title: 'PPTX to PDF Converter', subtitle: 'Extract PowerPoint slide decks client-side and export landscape PDF' },
};

export const PdfConvertExtractStudio: React.FC<{ preset?: PdfConvertPreset }> = ({ preset = 'pdf-to-text' }) => {
  const cfg = CFG[preset];
  const [textInput, setTextInput] = useState('# Project Brief\n\nWrite Markdown or plain text here to generate a clean PDF locally.\n\n- Zero server uploads\n- Instant browser export');
  const [outputText, setOutputText] = useState('');
  const [stats, setStats] = useState<{ words: number; chars: number; pages: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const docxHostRef = useRef<HTMLDivElement>(null);

  const handlePdfFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setLoading(true);
    try {
      const pdfjs = getPdfJs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;

      if (['pdf-to-webp', 'pdf-to-jpg', 'pdf-to-png', 'pdf-images'].includes(preset)) {
        const fmt = preset === 'pdf-to-webp' ? 'webp' : preset === 'pdf-to-jpg' ? 'jpeg' : 'png';
        const blobs: { name: string; blob: Blob }[] = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const p = await doc.getPage(i);
          const vp = p.getViewport({ scale: 2 });
          const cv = document.createElement('canvas');
          cv.width = vp.width;
          cv.height = vp.height;
          await p.render({ canvasContext: cv.getContext('2d')!, viewport: vp, canvas: cv }).promise;
          const blob = await canvasToBlob(cv, `image/${fmt}`, 0.92);
          blobs.push({ name: `page-${i}.${fmt === 'jpeg' ? 'jpg' : fmt}`, blob });
        }
        if (blobs.length === 1) {
          downloadBlob(blobs[0].blob, blobs[0].name);
        } else {
          const zip = await zipFilesInWorker(blobs);
          downloadBlob(zip, `${f.name.replace(/\.pdf$/i, '')}-${fmt}.zip`);
        }
        setOutputText(`Exported ${blobs.length} page image(s).`);
        return;
      }

      const pagesText: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i);
        const tc = await p.getTextContent();
        pagesText.push(tc.items.map((it: any) => it.str || '').join(' ').replace(/\s+/g, ' ').trim());
      }
      if (preset === 'pdf-to-html') {
        const html = `<!doctype html>\n<html><head><meta charset="utf-8"><title>${f.name}</title></head><body>\n${pagesText
          .map((t, i) => `<section data-page="${i + 1}"><h2>Page ${i + 1}</h2><p>${t.replace(/</g, '&lt;')}</p></section>`)
          .join('\n')}\n</body></html>`;
        setOutputText(html);
      } else {
        const joined = pagesText.join('\n\n');
        setOutputText(joined);
        const words = joined.trim() ? joined.trim().split(/\s+/).length : 0;
        setStats({ words, chars: joined.length, pages: doc.numPages });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOfficeFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setLoading(true);
    try {
      const buf = await f.arrayBuffer();
      if (preset === 'docx-to-pdf' && docxHostRef.current) {
        const host = docxHostRef.current;
        host.textContent = '';
        await renderAsync(buf, host);
        // Strip any active scripts or inline event handlers from rendered DOCX DOM
        host.querySelectorAll('script, iframe, object, embed, form').forEach((el) => el.remove());
        host.querySelectorAll('*').forEach((el) => {
          Array.from(el.attributes).forEach((attr) => {
            if (/^on/i.test(attr.name) || (/^(href|src|xlink:href)$/i.test(attr.name) && /^\s*javascript:/i.test(attr.value))) {
              el.removeAttribute(attr.name);
            }
          });
        });
        const prevMaxH = host.style.maxHeight;
        const prevOverflow = host.style.overflow;
        host.style.maxHeight = 'none';
        host.style.overflow = 'visible';
        const canvas = await html2canvas(host, { scale: 1.5, backgroundColor: '#ffffff', windowHeight: host.scrollHeight });
        host.style.maxHeight = prevMaxH;
        host.style.overflow = prevOverflow;
        const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
        const pw = pdf.internal.pageSize.getWidth();
        const ph = pdf.internal.pageSize.getHeight();
        const imgH = (canvas.height * pw) / canvas.width;
        let left = imgH, pos = 0;
        const imgData = canvas.toDataURL('image/jpeg', 0.92);
        pdf.addImage(imgData, 'JPEG', 0, pos, pw, imgH);
        left -= ph;
        while (left > 0) {
          pos -= ph;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, pos, pw, imgH);
          left -= ph;
        }
        pdf.save(`${f.name.replace(/\.docx$/i, '')}.pdf`);
      } else if (preset === 'pptx-to-pdf') {
        const entries = unzipSync(new Uint8Array(buf));
        const slideKeys = Object.keys(entries)
          .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
          .sort((a, b) => Number(a.match(/\d+/)?.[0] || 0) - Number(b.match(/\d+/)?.[0] || 0));
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
        const pw = pdf.internal.pageSize.getWidth();
        slideKeys.forEach((key, idx) => {
          if (idx > 0) pdf.addPage();
          const xml = new TextDecoder().decode(entries[key]);
          const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]);
          pdf.setFontSize(10);
          pdf.setTextColor(100);
          pdf.text(`Slide ${idx + 1}`, 40, 34);
          pdf.setFontSize(18);
          pdf.setTextColor(15, 23, 42);
          const title = texts[0] || `Slide ${idx + 1}`;
          pdf.text(title.slice(0, 90), 40, 70);
          pdf.setFontSize(12);
          pdf.setTextColor(51, 65, 85);
          const body = texts.slice(1).join('\n');
          const lines = pdf.splitTextToSize(body, pw - 80);
          pdf.text(lines.slice(0, 26), 40, 108);
        });
        pdf.save(`${f.name.replace(/\.pptx$/i, '')}.pdf`);
      }
    } finally {
      setLoading(false);
    }
  };

  const generateTextOrMarkdownPdf = async () => {
    setLoading(true);
    try {
      if (preset === 'markdown-to-pdf') {
        const html = DOMPurify.sanitize(await marked.parse(textInput));
        const host = document.createElement('div');
        host.style.width = '720px';
        host.style.padding = '36px';
        host.style.background = '#ffffff';
        host.style.color = '#0f172a';
        host.style.fontFamily = 'Inter, sans-serif';
        host.innerHTML = `<style>h1{font-size:24px;font-weight:800;margin-bottom:10px}h2{font-size:18px;font-weight:700;margin:14px 0 6px}p,li{font-size:13px;line-height:1.6}ul{padding-left:20px;list-style:disc}</style>${html}`;
        host.style.position = 'fixed';
        host.style.left = '-9999px';
        document.body.appendChild(host);
        const cv = await html2canvas(host, { scale: 1.8 });
        document.body.removeChild(host);
        const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
        const pw = pdf.internal.pageSize.getWidth();
        const ih = (cv.height * pw) / cv.width;
        pdf.addImage(cv.toDataURL('image/png'), 'PNG', 0, 0, pw, ih);
        pdf.save('markdown.pdf');
      } else {
        const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
        const lines = pdf.splitTextToSize(textInput, 515);
        let y = 48;
        lines.forEach((line: string) => {
          if (y > 790) { pdf.addPage(); y = 48; }
          pdf.text(line, 40, y);
          y += 16;
        });
        pdf.save('document.pdf');
      }
    } finally {
      setLoading(false);
    }
  };

  const isTextInputMode = preset === 'text-to-pdf' || preset === 'markdown-to-pdf';
  const isOfficeMode = preset === 'docx-to-pdf' || preset === 'pptx-to-pdf';

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={FileOutput} gradient="from-indigo-500 to-cyan-600 shadow-indigo-200">
      {isTextInputMode ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            rows={12}
            className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button onClick={generateTextOrMarkdownPdf} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Export PDF
          </button>
        </div>
      ) : isOfficeMode ? (
        <>
          <FileDropArea
            accept={preset === 'docx-to-pdf' ? '.docx' : '.pptx'}
            onFiles={handleOfficeFile}
            title={preset === 'docx-to-pdf' ? 'Drop a Word (.docx) file to convert to PDF' : 'Drop a PowerPoint (.pptx) file to convert to PDF'}
            badges={[preset === 'docx-to-pdf' ? 'DOCX' : 'PPTX']}
          />
          {loading && <div className="text-xs font-semibold text-indigo-600 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Converting document...</div>}
          <div ref={docxHostRef} className="bg-white rounded-2xl border border-slate-200 p-4 overflow-auto max-h-[55vh]" />
        </>
      ) : (
        <>
          <FileDropArea accept=".pdf,application/pdf" onFiles={handlePdfFile} title="Drop a PDF file" badges={['PDF']} />
          {loading && <div className="text-xs font-semibold text-indigo-600 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Processing PDF...</div>}
          {stats && (
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm"><span className="text-[11px] font-semibold text-slate-400">WORDS</span><p className="text-lg font-extrabold text-slate-900">{stats.words.toLocaleString()}</p></div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm"><span className="text-[11px] font-semibold text-slate-400">CHARACTERS</span><p className="text-lg font-extrabold text-slate-900">{stats.chars.toLocaleString()}</p></div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm"><span className="text-[11px] font-semibold text-slate-400">PAGES</span><p className="text-lg font-extrabold text-slate-900">{stats.pages}</p></div>
            </div>
          )}
          {outputText && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2.5">
              <div className="flex justify-end gap-2">
                <CopyBtn text={outputText} />
                <button onClick={() => downloadText(outputText, preset === 'pdf-to-html' ? 'document.html' : 'extracted.txt')} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                  Download
                </button>
              </div>
              <textarea readOnly value={outputText} rows={12} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
            </div>
          )}
        </>
      )}
    </ToolShell>
  );
};
