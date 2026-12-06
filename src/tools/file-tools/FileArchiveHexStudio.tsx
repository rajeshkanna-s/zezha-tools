import React, { useState } from 'react';
import { FolderArchive, Download, Loader2, FileSearch } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { downloadBlob, formatBytes } from '../shared/download';
import { unzipBlobInWorker, zipFilesInWorker } from '@/workers/workerHelpers';

export type FileToolPreset =
  | 'zip-tool' | 'zip-create' | 'zip-browser'
  | 'file-inspector' | 'file-type-detector' | 'file-size-analyzer' | 'folder-inspector'
  | 'batch-rename' | 'duplicate-files' | 'file-compare' | 'hex-viewer';

const CFG: Record<FileToolPreset, { title: string; subtitle: string }> = {
  'zip-tool': { title: 'ZIP Archive Studio', subtitle: 'Create ZIP archives or inspect and extract files using fflate in a Web Worker' },
  'zip-create': { title: 'Create ZIP Archive', subtitle: 'Bundle multiple files into a compressed ZIP archive locally' },
  'zip-browser': { title: 'ZIP Browser & Extractor', subtitle: 'Browse contents inside a ZIP file and extract individual items' },
  'file-inspector': { title: 'File Inspector', subtitle: 'Inspect MIME type, magic-byte file signature, size, and SHA-256 hash' },
  'file-type-detector': { title: 'File Type & Magic Byte Detector', subtitle: 'Identify true binary file formats from magic header bytes' },
  'file-size-analyzer': { title: 'File Size Analyzer', subtitle: 'Analyze file sizes, percentages, and breakdown across multiple files' },
  'folder-inspector': { title: 'Multi-File / Folder Analyzer', subtitle: 'Inspect batches of files for sizes, extensions, and totals' },
  'batch-rename': { title: 'Batch Rename & ZIP', subtitle: 'Add prefix/suffix, regex-replace, or auto-number files and download ZIP' },
  'duplicate-files': { title: 'Duplicate File Finder', subtitle: 'Detect exact duplicate files using SHA-256 content hashes' },
  'file-compare': { title: 'Binary File Comparator', subtitle: 'Compare two files byte-for-byte and SHA-256 checksum' },
  'hex-viewer': { title: 'Hex & ASCII File Viewer', subtitle: 'Inspect raw hexadecimal bytes and ASCII offsets paginated cleanly' },
};

function detectMagic(bytes: Uint8Array): string {
  const hex = Array.from(bytes.slice(0, 12)).map((b) => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
  if (hex.startsWith('25 50 44 46')) return 'PDF Document (%PDF)';
  if (hex.startsWith('89 50 4E 47')) return 'PNG Image';
  if (hex.startsWith('FF D8 FF')) return 'JPEG Image';
  if (hex.startsWith('47 49 46 38')) return 'GIF Image';
  if (hex.startsWith('52 49 46 46') && hex.includes('57 45 42 50')) return 'WebP Image';
  if (hex.startsWith('50 4B 03 04')) return 'ZIP / Office OpenXML (DOCX/XLSX/PPTX)';
  if (hex.startsWith('49 44 33') || hex.startsWith('FF FB')) return 'MP3 Audio';
  if (hex.startsWith('1A 45 DF A3')) return 'WebM / Matroska Video';
  if (hex.slice(12, 23) === '66 74 79 70') return 'MP4 / QuickTime / HEIC Container';
  if (hex.startsWith('7F 45 4C 46')) return 'ELF Executable';
  if (hex.startsWith('4D 5A')) return 'Windows PE/EXE/DLL';
  return `Unknown / Text (Header: ${hex.slice(0, 23)})`;
}

async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const FileArchiveHexStudio: React.FC<{ preset?: FileToolPreset }> = ({ preset = 'zip-tool' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [zipEntries, setZipEntries] = useState<{ name: string; size: number; data: Uint8Array }[]>([]);
  const [inspected, setInspected] = useState<{ name: string; size: number; mime: string; magic: string; hash: string }[]>([]);
  const [prefix, setPrefix] = useState('zezha-');
  const [findPat, setFindPat] = useState('');
  const [repPat, setRepPat] = useState('');
  const [hexPage, setHexPage] = useState(0);
  const [hexBytes, setHexBytes] = useState<Uint8Array>(new Uint8Array());
  const [compareOut, setCompareOut] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const handleFiles = async (incoming: File[]) => {
    setFiles(incoming);
    setZipEntries([]);
    setInspected([]);
    setCompareOut('');
    setHexPage(0);
    if (incoming.length === 0) return;

    setLoading(true);
    try {
      if ((preset === 'zip-browser' || (preset === 'zip-tool' && incoming[0].name.toLowerCase().endsWith('.zip'))) && incoming[0]) {
        const entries = await unzipBlobInWorker(incoming[0]);
        setZipEntries(entries);
      } else if (preset === 'hex-viewer') {
        const slice = incoming[0].slice(0, 1024 * 512);
        setHexBytes(new Uint8Array(await slice.arrayBuffer()));
      } else if (preset === 'file-compare' && incoming.length >= 2) {
        const [b1, b2] = await Promise.all([incoming[0].arrayBuffer(), incoming[1].arrayBuffer()]);
        const [h1, h2] = await Promise.all([sha256Hex(b1), sha256Hex(b2)]);
        const u1 = new Uint8Array(b1), u2 = new Uint8Array(b2);
        let firstDiff = -1;
        for (let i = 0; i < Math.min(u1.length, u2.length); i++) {
          if (u1[i] !== u2[i]) { firstDiff = i; break; }
        }
        setCompareOut(
          h1 === h2
            ? `Files are byte-for-byte IDENTICAL.\nSHA-256: ${h1}\nSize: ${formatBytes(u1.length)}`
            : `Files DIFFER.\nFile 1: ${incoming[0].name} (${formatBytes(u1.length)}) SHA-256: ${h1}\nFile 2: ${incoming[1].name} (${formatBytes(u2.length)}) SHA-256: ${h2}\nFirst differing byte offset: ${firstDiff === -1 ? Math.min(u1.length, u2.length) : firstDiff}`
        );
      } else {
        const rows = await Promise.all(
          incoming.map(async (f) => {
            const buf = await f.arrayBuffer();
            const u = new Uint8Array(buf);
            return {
              name: f.name,
              size: f.size,
              mime: f.type || 'application/octet-stream',
              magic: detectMagic(u),
              hash: await sha256Hex(buf),
            };
          })
        );
        setInspected(rows);
      }
    } finally {
      setLoading(false);
    }
  };

  const createZip = async () => {
    if (files.length === 0) return;
    setErrMsg('');
    setLoading(true);
    try {
      let rx: RegExp | null = null;
      if (preset === 'batch-rename' && findPat) {
        try {
          rx = new RegExp(findPat, 'g');
        } catch (e) {
          setErrMsg(e instanceof Error ? `Invalid pattern: ${e.message}` : 'Invalid find regex pattern');
          return;
        }
      }
      const payload = files.map((f, idx) => {
        let name = f.name;
        if (preset === 'batch-rename') {
          if (rx) name = name.replace(rx, repPat);
          name = `${prefix}${String(idx + 1).padStart(2, '0')}-${name}`;
        }
        return { name, blob: f };
      });
      const zip = await zipFilesInWorker(payload);
      downloadBlob(zip, `${preset === 'batch-rename' ? 'renamed-files' : 'archive'}.zip`);
    } finally {
      setLoading(false);
    }
  };

  const dupGroups = (() => {
    const map = new Map<string, string[]>();
    inspected.forEach((f) => {
      const list = map.get(f.hash) || [];
      list.push(f.name);
      map.set(f.hash, list);
    });
    return [...map.entries()].filter(([, names]) => names.length > 1);
  })();

  const hexRows: string[] = [];
  if (preset === 'hex-viewer' && hexBytes.length > 0) {
    const pageBytes = 512;
    const start = hexPage * pageBytes;
    const slice = hexBytes.subarray(start, start + pageBytes);
    for (let i = 0; i < slice.length; i += 16) {
      const row = slice.subarray(i, i + 16);
      const addr = (start + i).toString(16).padStart(8, '0');
      const hex = Array.from(row).map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const ascii = Array.from(row).map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
      hexRows.push(`${addr}  ${hex}  |${ascii}|`);
    }
  }

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={preset.startsWith('zip') ? FolderArchive : FileSearch}
      gradient="from-slate-700 to-indigo-700 shadow-slate-200"
    >
      <FileDropArea
        accept={preset === 'zip-browser' ? '.zip,application/zip' : undefined}
        multiple={preset !== 'zip-browser' && preset !== 'hex-viewer'}
        onFiles={handleFiles}
        title={preset === 'file-compare' ? 'Drop 2 files to compare byte-for-byte' : preset === 'zip-browser' ? 'Drop a .zip archive to browse & extract' : 'Drop one or multiple files'}
        badges={['ANY FILE', 'LOCAL WORKER']}
      />

      {loading && <div className="text-xs font-semibold text-indigo-600 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Processing...</div>}
      {errMsg && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{errMsg}</div>}

      {(preset === 'zip-create' || preset === 'batch-rename' || (preset === 'zip-tool' && zipEntries.length === 0)) && files.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          {preset === 'batch-rename' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input type="text" value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="Prefix" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <input type="text" value={findPat} onChange={(e) => setFindPat(e.target.value)} placeholder="Find regex" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <input type="text" value={repPat} onChange={(e) => setRepPat(e.target.value)} placeholder="Replace with" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">{files.length} file(s) ready</span>
            <button onClick={createZip} disabled={loading} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md">
              <Download size={14} /> Download ZIP
            </button>
          </div>
        </div>
      )}

      {zipEntries.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
          <h3 className="text-xs font-bold text-slate-700">Archive Entries ({zipEntries.length})</h3>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
            {zipEntries.map((ent) => (
              <div key={ent.name} className="py-2 flex items-center justify-between gap-2">
                <span className="font-mono text-slate-800 truncate">{ent.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-slate-400">{formatBytes(ent.size)}</span>
                  {!ent.name.endsWith('/') && (
                    <button onClick={() => downloadBlob(new Blob([new Uint8Array(ent.data).buffer]), ent.name.split('/').pop() || 'file')} className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold">
                      Extract
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {compareOut && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
          <CopyBtn text={compareOut} />
          <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs whitespace-pre-wrap">{compareOut}</pre>
        </div>
      )}

      {preset === 'hex-viewer' && hexRows.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">Offset Page {hexPage + 1} (showing up to 512 KB)</span>
            <div className="flex gap-2">
              <button disabled={hexPage === 0} onClick={() => setHexPage((p) => p - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40">Prev</button>
              <button disabled={(hexPage + 1) * 512 >= hexBytes.length} onClick={() => setHexPage((p) => p + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40">Next</button>
            </div>
          </div>
          <pre className="p-3 rounded-xl bg-slate-900 text-emerald-400 font-mono text-[11px] overflow-x-auto">{hexRows.join('\n')}</pre>
        </div>
      )}

      {inspected.length > 0 && !['zip-create', 'batch-rename'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          {preset === 'duplicate-files' && (
            <div className={`p-3 rounded-xl text-xs font-bold ${dupGroups.length > 0 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
              {dupGroups.length > 0
                ? `Found ${dupGroups.length} duplicate group(s): ${dupGroups.map(([, n]) => n.join(' == ')).join(' | ')}`
                : 'No duplicate files detected across uploaded set.'}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-2 font-bold text-slate-600">File</th>
                  <th className="p-2 font-bold text-slate-600">Size</th>
                  <th className="p-2 font-bold text-slate-600">Signature / Magic Bytes</th>
                  <th className="p-2 font-bold text-slate-600">SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inspected.map((r, i) => (
                  <tr key={i}>
                    <td className="p-2 font-semibold text-slate-800">{r.name}</td>
                    <td className="p-2 text-slate-600 whitespace-nowrap">{formatBytes(r.size)}</td>
                    <td className="p-2 text-indigo-700 font-medium">{r.magic}</td>
                    <td className="p-2 font-mono text-[11px] text-slate-500">{r.hash.slice(0, 20)}...</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
