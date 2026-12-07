import React, { useState, useMemo } from 'react';
import { FolderArchive, Download, Loader2, FileSearch, Search, Trash2, ArrowRight } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { downloadBlob, formatBytes } from '../shared/download';
import { unzipBlobInWorker, zipFilesInWorker } from '@/workers/workerHelpers';
import { NumericInput } from '@/components/NumericInput';

export type FileToolPreset =
  | 'zip-tool' | 'zip-create' | 'zip-browser'
  | 'file-inspector' | 'file-type-detector' | 'file-size-analyzer' | 'folder-inspector'
  | 'batch-rename' | 'duplicate-files' | 'file-compare' | 'hex-viewer';

const CFG: Record<FileToolPreset, { title: string; subtitle: string }> = {
  'zip-tool': { title: 'ZIP Archive Studio', subtitle: 'Create ZIP archives or search & extract files using fflate in a Web Worker' },
  'zip-create': { title: 'Create ZIP Archive', subtitle: 'Bundle multiple files into a custom-named compressed ZIP archive locally' },
  'zip-browser': { title: 'ZIP Browser & Extractor', subtitle: 'Search, inspect & extract individual items safely inside any ZIP archive' },
  'file-inspector': { title: 'File Inspector', subtitle: 'Inspect MIME type, magic-byte file signature, visual size share & SHA-256 hash' },
  'file-type-detector': { title: 'File Type & Magic Byte Detector', subtitle: 'Identify true binary file formats from magic header bytes' },
  'file-size-analyzer': { title: 'File Size Analyzer', subtitle: 'Visual size distribution bars, extension summary & totals across files' },
  'folder-inspector': { title: 'Multi-File / Folder Analyzer', subtitle: 'Inspect batches of files for sizes, extensions, and percentage breakdown' },
  'batch-rename': { title: 'Batch Rename & ZIP', subtitle: 'Live before → after rename preview with prefix, suffix, regex & numbering' },
  'duplicate-files': { title: 'Duplicate File Finder', subtitle: 'Detect exact byte-for-byte duplicate files using SHA-256 content hashes' },
  'file-compare': { title: 'Binary File Comparator', subtitle: 'Compare two files byte-for-byte, first diff offset & SHA-256 checksum' },
  'hex-viewer': { title: 'Hex & ASCII File Viewer', subtitle: 'Inspect raw hexadecimal bytes with ASCII/Hex search & offset jump' },
};

function detectMagic(bytes: Uint8Array): string {
  const hex = Array.from(bytes.slice(0, 12)).map((b) => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
  if (hex.startsWith('25 50 44 46')) return 'PDF Document (%PDF)';
  if (hex.startsWith('89 50 4E 47')) return 'PNG Image';
  if (hex.startsWith('FF D8 FF')) return 'JPEG Image';
  if (hex.startsWith('47 49 46 38')) return 'GIF Image';
  if (hex.startsWith('52 49 46 46') && hex.includes('57 45 42 50')) return 'WebP Image';
  if (hex.startsWith('52 49 46 46') && hex.includes('57 41 56 45')) return 'WAV Audio';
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
  const [zipName, setZipName] = useState(preset === 'batch-rename' ? 'renamed-files' : 'archive');
  const [zipEntries, setZipEntries] = useState<{ name: string; size: number; data: Uint8Array }[]>([]);
  const [zipFilter, setZipFilter] = useState('');
  const [inspected, setInspected] = useState<{ name: string; size: number; mime: string; magic: string; hash: string }[]>([]);

  // Batch rename controls
  const [prefix, setPrefix] = useState('zezha-');
  const [suffix, setSuffix] = useState('');
  const [findPat, setFindPat] = useState('');
  const [repPat, setRepPat] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [autoNumber, setAutoNumber] = useState(true);
  const [startNum, setStartNum] = useState(1);
  const [renameCase, setRenameCase] = useState<'keep' | 'lower' | 'upper' | 'kebab'>('keep');

  // Hex viewer controls
  const [hexPage, setHexPage] = useState(0);
  const [hexPageSize, setHexPageSize] = useState<256 | 512 | 1024>(512);
  const [hexBytes, setHexBytes] = useState<Uint8Array>(new Uint8Array());
  const [hexSearch, setHexSearch] = useState('');
  const [hexOffsetInput, setHexOffsetInput] = useState('');
  const [hexMatchOffset, setHexMatchOffset] = useState<number | null>(null);

  const [compareOut, setCompareOut] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const handleFiles = async (incoming: File[]) => {
    setFiles(incoming);
    setZipEntries([]);
    setInspected([]);
    setCompareOut('');
    setErrMsg('');
    setHexPage(0);
    setHexMatchOffset(null);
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
            : `Files DIFFER.\nFile 1: ${incoming[0].name} (${formatBytes(u1.length)}) SHA-256: ${h1}\nFile 2: ${incoming[1].name} (${formatBytes(u2.length)}) SHA-256: ${h2}\nFirst differing byte offset: 0x${(firstDiff === -1 ? Math.min(u1.length, u2.length) : firstDiff).toString(16).toUpperCase()} (${firstDiff === -1 ? Math.min(u1.length, u2.length) : firstDiff})`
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
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Failed to process file.');
    } finally {
      setLoading(false);
    }
  };

  // Live batch rename preview
  const renamePreview = useMemo(() => {
    let rx: RegExp | null = null;
    let rxError = '';
    if (preset === 'batch-rename' && findPat) {
      try {
        rx = new RegExp(useRegex ? findPat : findPat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      } catch (e) {
        rxError = e instanceof Error ? e.message : 'Invalid pattern';
      }
    }
    const items = files.map((f, idx) => {
      const dot = f.name.lastIndexOf('.');
      let stem = dot > 0 ? f.name.slice(0, dot) : f.name;
      const ext = dot > 0 ? f.name.slice(dot) : '';
      if (rx) stem = stem.replace(rx, repPat);
      if (renameCase === 'lower') stem = stem.toLowerCase();
      else if (renameCase === 'upper') stem = stem.toUpperCase();
      else if (renameCase === 'kebab') stem = stem.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const numPart = autoNumber ? `${String(startNum + idx).padStart(2, '0')}-` : '';
      const newName = `${prefix}${numPart}${stem}${suffix}${ext}`;
      return { orig: f.name, next: newName, file: f };
    });
    return { items, rxError };
  }, [preset, files, prefix, suffix, findPat, repPat, useRegex, autoNumber, startNum, renameCase]);

  const createZip = async () => {
    if (files.length === 0) return;
    if (renamePreview.rxError) {
      setErrMsg(`Invalid regex: ${renamePreview.rxError}`);
      return;
    }
    setErrMsg('');
    setLoading(true);
    try {
      const payload =
        preset === 'batch-rename'
          ? renamePreview.items.map((it) => ({ name: it.next, blob: it.file }))
          : files.map((f) => ({ name: f.name, blob: f }));
      const zip = await zipFilesInWorker(payload);
      const safeZip = (zipName.trim() || 'archive').replace(/\.zip$/i, '');
      downloadBlob(zip, `${safeZip}.zip`);
    } finally {
      setLoading(false);
    }
  };

  const filteredZipEntries = useMemo(() => {
    const q = zipFilter.trim().toLowerCase();
    return q ? zipEntries.filter((e) => e.name.toLowerCase().includes(q)) : zipEntries;
  }, [zipEntries, zipFilter]);

  const totalZipSize = useMemo(() => zipEntries.reduce((s, e) => s + e.size, 0), [zipEntries]);
  const totalInspectedSize = useMemo(() => inspected.reduce((s, r) => s + r.size, 0), [inspected]);

  const extSummary = useMemo(() => {
    const map = new Map<string, { count: number; bytes: number }>();
    for (const r of inspected) {
      const ext = (r.name.includes('.') ? r.name.split('.').pop()!.toUpperCase() : 'NO EXT');
      const cur = map.get(ext) || { count: 0, bytes: 0 };
      cur.count += 1;
      cur.bytes += r.size;
      map.set(ext, cur);
    }
    return [...map.entries()].sort((a, b) => b[1].bytes - a[1].bytes);
  }, [inspected]);

  const dupGroups = useMemo(() => {
    const map = new Map<string, string[]>();
    inspected.forEach((f) => {
      const list = map.get(f.hash) || [];
      list.push(f.name);
      map.set(f.hash, list);
    });
    return [...map.entries()].filter(([, names]) => names.length > 1);
  }, [inspected]);

  // Hex viewer search & jump
  const runHexSearch = () => {
    const q = hexSearch.trim();
    if (!q || hexBytes.length === 0) return;
    // Detect hex pattern like "89 50 4E" vs ASCII text
    const isHexPattern = /^([0-9a-fA-F]{2}\s*)+$/.test(q);
    const needle = isHexPattern
      ? q.split(/\s+/).filter(Boolean).map((h) => parseInt(h, 16))
      : Array.from(new TextEncoder().encode(q));
    if (needle.length === 0) return;

    const startFrom = hexMatchOffset !== null ? hexMatchOffset + 1 : 0;
    const searchRange = (from: number, to: number) => {
      for (let i = from; i <= to - needle.length; i++) {
        let ok = true;
        for (let j = 0; j < needle.length; j++) {
          if (hexBytes[i + j] !== needle[j]) { ok = false; break; }
        }
        if (ok) return i;
      }
      return -1;
    };
    let found = searchRange(startFrom, hexBytes.length);
    if (found === -1 && startFrom > 0) found = searchRange(0, startFrom);
    if (found !== -1) {
      setHexMatchOffset(found);
      setHexPage(Math.floor(found / hexPageSize));
      setErrMsg('');
    } else {
      setHexMatchOffset(null);
      setErrMsg(`Pattern "${q}" not found in first ${formatBytes(hexBytes.length)}.`);
    }
  };

  const jumpHexOffset = () => {
    const raw = hexOffsetInput.trim();
    if (!raw) return;
    const off = raw.startsWith('0x') || raw.startsWith('0X') ? parseInt(raw, 16) : parseInt(raw, 10);
    if (Number.isNaN(off) || off < 0 || off >= hexBytes.length) {
      setErrMsg(`Offset out of range (0 .. 0x${Math.max(0, hexBytes.length - 1).toString(16).toUpperCase()})`);
      return;
    }
    setErrMsg('');
    setHexMatchOffset(off);
    setHexPage(Math.floor(off / hexPageSize));
  };

  const hexRows: { addr: string; hex: string; ascii: string; highlight: boolean }[] = [];
  if (preset === 'hex-viewer' && hexBytes.length > 0) {
    const start = hexPage * hexPageSize;
    const slice = hexBytes.subarray(start, start + hexPageSize);
    for (let i = 0; i < slice.length; i += 16) {
      const row = slice.subarray(i, i + 16);
      const rowStart = start + i;
      const addr = rowStart.toString(16).padStart(8, '0');
      const hex = Array.from(row).map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const ascii = Array.from(row).map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
      const highlight = hexMatchOffset !== null && hexMatchOffset >= rowStart && hexMatchOffset < rowStart + 16;
      hexRows.push({ addr, hex, ascii, highlight });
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
        title={preset === 'file-compare' ? 'Drop 2 files to compare byte-for-byte' : preset === 'zip-browser' ? 'Drop a .zip archive to search & extract' : 'Drop one or multiple files'}
        badges={['ANY FILE', 'LOCAL WORKER', 'ZIP-SLIP SAFE']}
      />

      {loading && <div className="text-xs font-semibold text-indigo-600 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Processing in Web Worker...</div>}
      {errMsg && <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">{errMsg}</div>}

      {(preset === 'zip-create' || preset === 'batch-rename' || (preset === 'zip-tool' && zipEntries.length === 0)) && files.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
          {preset === 'batch-rename' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <label className="text-[11px] font-bold text-slate-500">
                  Prefix
                  <input type="text" value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="e.g. photo-" className="mt-1 w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono text-slate-800 dark:text-slate-100" />
                </label>
                <label className="text-[11px] font-bold text-slate-500">
                  Suffix (before ext)
                  <input type="text" value={suffix} onChange={(e) => setSuffix(e.target.value)} placeholder="e.g. -final" className="mt-1 w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono text-slate-800 dark:text-slate-100" />
                </label>
                <label className="text-[11px] font-bold text-slate-500">
                  Find
                  <input type="text" value={findPat} onChange={(e) => setFindPat(e.target.value)} placeholder="Text or regex" className="mt-1 w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono text-slate-800 dark:text-slate-100" />
                </label>
                <label className="text-[11px] font-bold text-slate-500">
                  Replace With
                  <input type="text" value={repPat} onChange={(e) => setRepPat(e.target.value)} placeholder="Replacement" className="mt-1 w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono text-slate-800 dark:text-slate-100" />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={autoNumber} onChange={(e) => setAutoNumber(e.target.checked)} className="accent-indigo-600" />
                  Auto-number from
                  <NumericInput min={0} allowDecimal={false} value={startNum} onChange={setStartNum} className="w-14 px-2 py-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg font-mono text-xs" />
                </label>
                <label className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} className="accent-indigo-600" />
                  Regex mode
                </label>
                <div className="flex items-center gap-1 ml-auto">
                  {(['keep', 'lower', 'upper', 'kebab'] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setRenameCase(c)}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${
                        renameCase === c ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {renamePreview.rxError && <p className="text-xs font-bold text-rose-600">Regex error: {renamePreview.rxError}</p>}

              {/* Live Before -> After Preview Table */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                    <tr>
                      <th className="p-2 text-left font-bold">Original Filename</th>
                      <th className="p-2 w-8" />
                      <th className="p-2 text-left font-bold text-indigo-600">New Filename (Preview)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px]">
                    {renamePreview.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="p-2 text-slate-500 truncate max-w-[200px]">{it.orig}</td>
                        <td className="p-2 text-slate-400 text-center"><ArrowRight size={12} /></td>
                        <td className="p-2 font-bold text-emerald-700 dark:text-emerald-400 truncate max-w-[240px]">{it.next}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {preset !== 'batch-rename' && (
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl px-3">
              {files.map((f, idx) => (
                <div key={`${f.name}-${idx}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-700 dark:text-slate-200 truncate">{f.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-400 font-mono text-[11px]">{formatBytes(f.size)}</span>
                    <button onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-rose-600" title="Remove">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {files.length} file(s) · {formatBytes(files.reduce((s, f) => s + f.size, 0))}
              </span>
              <input
                value={zipName}
                onChange={(e) => setZipName(e.target.value)}
                placeholder="archive name"
                className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg font-mono text-xs w-36"
              />
              <span className="text-slate-400 font-mono">.zip</span>
            </div>
            <button onClick={createZip} disabled={loading} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
              <Download size={14} /> Download {zipName.replace(/\.zip$/i, '') || 'archive'}.zip
            </button>
          </div>
        </div>
      )}

      {zipEntries.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Archive Entries ({filteredZipEntries.length} / {zipEntries.length}) · <span className="font-mono text-indigo-600">{formatBytes(totalZipSize)}</span> uncompressed
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={zipFilter}
                onChange={(e) => setZipFilter(e.target.value)}
                placeholder="Search inside ZIP..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs"
              />
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {filteredZipEntries.map((ent) => (
              <div key={ent.name} className="py-2 flex items-center justify-between gap-2">
                <span className="font-mono text-slate-800 dark:text-slate-200 truncate">{ent.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-slate-400 font-mono text-[11px]">{formatBytes(ent.size)}</span>
                  {!ent.name.endsWith('/') && (
                    <button
                      onClick={() => downloadBlob(new Blob([new Uint8Array(ent.data).buffer]), ent.name.split('/').pop() || 'file')}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-100"
                    >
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
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-2">
          <div className="flex justify-between items-center">
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${compareOut.includes('IDENTICAL') ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {compareOut.includes('IDENTICAL') ? 'IDENTICAL FILES' : 'FILES DIFFER'}
            </span>
            <CopyBtn text={compareOut} />
          </div>
          <pre className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-xs whitespace-pre-wrap">{compareOut}</pre>
        </div>
      )}

      {preset === 'hex-viewer' && hexRows.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <input
                value={hexSearch}
                onChange={(e) => setHexSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') runHexSearch(); }}
                placeholder='Search ASCII ("PNG") or Hex ("89 50 4E")...'
                className="flex-1 px-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl font-mono text-xs"
              />
              <button onClick={runHexSearch} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">Find Next</button>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                value={hexOffsetInput}
                onChange={(e) => setHexOffsetInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') jumpHexOffset(); }}
                placeholder="Offset (0x100)"
                className="w-28 px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl font-mono text-xs"
              />
              <button onClick={jumpHexOffset} className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">Jump</button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300">
              Page {hexPage + 1} / {Math.max(1, Math.ceil(hexBytes.length / hexPageSize))} · Loaded {formatBytes(hexBytes.length)}
              {hexMatchOffset !== null && <span className="ml-2 text-emerald-600 font-mono">Match @ 0x{hexMatchOffset.toString(16).toUpperCase()}</span>}
            </span>
            <div className="flex items-center gap-2">
              <select
                value={hexPageSize}
                onChange={(e) => { setHexPageSize(Number(e.target.value) as 256 | 512 | 1024); setHexPage(0); }}
                className="px-2 py-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-xs font-mono"
              >
                <option value={256}>256 B/pg</option>
                <option value={512}>512 B/pg</option>
                <option value={1024}>1 KB/pg</option>
              </select>
              <button disabled={hexPage === 0} onClick={() => setHexPage((p) => p - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-bold">Prev</button>
              <button disabled={(hexPage + 1) * hexPageSize >= hexBytes.length} onClick={() => setHexPage((p) => p + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-bold">Next</button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 text-emerald-400 font-mono text-[11px] overflow-x-auto leading-relaxed">
            {hexRows.map((row) => (
              <div key={row.addr} className={`whitespace-pre px-1 rounded-xs ${row.highlight ? 'bg-amber-500/25 text-amber-200' : ''}`}>
                <span className="text-slate-500">{row.addr}</span>{'  '}<span>{row.hex}</span>{'  '}<span className="text-sky-300">|{row.ascii}|</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {inspected.length > 0 && !['zip-create', 'batch-rename'].includes(preset) && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
          {/* Summary KPI & Extension Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Files</span>
              <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono">{inspected.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Size</span>
              <p className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">{formatBytes(totalInspectedSize)}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Largest File</span>
              <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono">{formatBytes(Math.max(...inspected.map((r) => r.size)))}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Extensions</span>
              <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono">{extSummary.length}</p>
            </div>
          </div>

          {extSummary.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {extSummary.map(([ext, info]) => (
                <span key={ext} className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                  .{ext} · {info.count} ({formatBytes(info.bytes)})
                </span>
              ))}
            </div>
          )}

          {preset === 'duplicate-files' && (
            <div className={`p-3 rounded-xl text-xs font-bold ${dupGroups.length > 0 ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200'}`}>
              {dupGroups.length > 0
                ? `Found ${dupGroups.length} duplicate group(s): ${dupGroups.map(([, n]) => n.join(' == ')).join(' | ')}`
                : 'No duplicate files detected across uploaded set.'}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="p-2.5 font-bold text-slate-600 dark:text-slate-300">File</th>
                  <th className="p-2.5 font-bold text-slate-600 dark:text-slate-300 w-44">Size Share</th>
                  <th className="p-2.5 font-bold text-slate-600 dark:text-slate-300">Magic Signature</th>
                  <th className="p-2.5 font-bold text-slate-600 dark:text-slate-300">SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {inspected.map((r, i) => {
                  const pct = totalInspectedSize > 0 ? Math.max(2, Math.round((r.size / totalInspectedSize) * 100)) : 100;
                  return (
                    <tr key={i}>
                      <td className="p-2.5 font-semibold text-slate-800 dark:text-slate-200">{r.name}</td>
                      <td className="p-2.5">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-300 mb-1">
                          <span>{formatBytes(r.size)}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="p-2.5 text-indigo-700 dark:text-indigo-400 font-medium">{r.magic}</td>
                      <td className="p-2.5">
                        <div className="flex items-center gap-1.5">
                          <code className="font-mono text-[11px] text-slate-500">{r.hash.slice(0, 16)}…</code>
                          <CopyBtn text={r.hash} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
