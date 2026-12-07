import React, { useState, useMemo, useRef, useEffect } from 'react';
import Papa from 'papaparse';
import { Table2, Download, BarChart3, Upload } from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';
import { downloadText } from '../shared/download';

export type CsvDataPreset =
  | 'csv-studio' | 'csv-analyzer' | 'csv-cleaner' | 'csv-chart' | 'csv-duplicates'
  | 'csv-missing' | 'csv-split-column' | 'csv-merge-columns' | 'csv-sort-filter'
  | 'csv-to-json' | 'json-to-csv' | 'tsv-to-csv' | 'csv-to-tsv'
  | 'csv-delimiter-converter' | 'csv-validator' | 'csv-formatter';

const CFG: Record<CsvDataPreset, { title: string; subtitle: string }> = {
  'csv-studio': { title: 'CSV Studio', subtitle: 'Analyze, clean, filter, chart, and export CSV datasets locally' },
  'csv-analyzer': { title: 'CSV Profiler & Analyzer', subtitle: 'Inspect column types, null counts, unique values, and stats' },
  'csv-cleaner': { title: 'CSV Cleaner', subtitle: 'Trim whitespace, drop empty rows, and remove duplicate records' },
  'csv-chart': { title: 'CSV Chart Builder (ECharts)', subtitle: 'Visualize CSV columns immediately as interactive bar, line, or pie charts' },
  'csv-duplicates': { title: 'CSV Duplicate Remover', subtitle: 'Find and deduplicate rows by full row or selected key column' },
  'csv-missing': { title: 'CSV Missing Values Inspector', subtitle: 'Detect blank/null cells per column and fill or drop missing rows' },
  'csv-split-column': { title: 'Split CSV Column', subtitle: 'Split one column into multiple columns using a delimiter' },
  'csv-merge-columns': { title: 'Merge CSV Columns', subtitle: 'Combine two CSV columns together with a custom separator' },
  'csv-sort-filter': { title: 'CSV Sort & Filter', subtitle: 'Filter rows by query and sort any column ascending or descending' },
  'csv-to-json': { title: 'CSV to JSON Converter', subtitle: 'Parse CSV into typed JSON arrays using PapaParse' },
  'json-to-csv': { title: 'JSON to CSV Converter', subtitle: 'Convert JSON object arrays cleanly into RFC-4180 CSV' },
  'tsv-to-csv': { title: 'TSV to CSV Converter', subtitle: 'Convert tab-separated TSV text to comma-separated CSV' },
  'csv-to-tsv': { title: 'CSV to TSV Converter', subtitle: 'Convert CSV datasets to tab-separated TSV format' },
  'csv-delimiter-converter': { title: 'CSV Delimiter Converter', subtitle: 'Convert delimiters between comma, semicolon, tab, and pipe' },
  'csv-validator': { title: 'CSV Validator', subtitle: 'Detect ragged row lengths, unclosed quotes, and structural errors' },
  'csv-formatter': { title: 'CSV Formatter & Pretty Table', subtitle: 'Normalize quoting, line endings, and inspect tabular grid' },
};

const SAMPLE_CSV = `month,revenue,expenses,users
Jan,12400,6200,410
Feb,15800,7100,520
Mar,19200,7800,680
Apr,22100,8400,790
May,26400,9100,940`;

export const CsvDataStudio: React.FC<{ preset?: CsvDataPreset }> = ({ preset = 'csv-studio' }) => {
  const cfg = CFG[preset];
  const [input, setInput] = useState(preset === 'json-to-csv' ? '[{"month":"Jan","revenue":12400},{"month":"Feb","revenue":15800}]' : SAMPLE_CSV);
  const [delimiter, setDelimiter] = useState(preset === 'tsv-to-csv' ? '\t' : ',');
  const [outDelim, setOutDelim] = useState(preset === 'csv-to-tsv' ? '\t' : ',');
  const [filterText, setFilterText] = useState('');
  const [sortCol, setSortCol] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar');
  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [splitCol, setSplitCol] = useState('');
  const [splitSep, setSplitSep] = useState(' ');
  const [mergeA, setMergeA] = useState('');
  const [mergeB, setMergeB] = useState('');
  const chartElRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => {
    if (preset === 'json-to-csv') {
      try {
        const arr = JSON.parse(input);
        if (!Array.isArray(arr)) return { rows: [] as Record<string, string>[], cols: [] as string[], errors: ['JSON must be an array of objects'] };
        const csvStr = Papa.unparse(arr);
        const res = Papa.parse<Record<string, string>>(csvStr, { header: true, skipEmptyLines: true });
        return { rows: res.data, cols: res.meta.fields || [], errors: [] as string[], rawOut: csvStr };
      } catch (e) {
        return { rows: [] as Record<string, string>[], cols: [] as string[], errors: [e instanceof Error ? e.message : 'Invalid JSON'] };
      }
    }
    const res = Papa.parse<Record<string, string>>(input.trim(), {
      header: true,
      skipEmptyLines: true,
      delimiter: delimiter === 'auto' ? '' : delimiter,
    });
    const cols = res.meta.fields || [];
    return {
      rows: res.data,
      cols,
      errors: res.errors.map((e) => `Row ${e.row ?? '?'}: ${e.message}`),
      rawOut: '',
    };
  }, [input, delimiter, preset]);

  const activeX = xCol && parsed.cols.includes(xCol) ? xCol : parsed.cols[0] || '';
  const activeY = yCol && parsed.cols.includes(yCol) ? yCol : parsed.cols[1] || parsed.cols[0] || '';

  const processedRows = useMemo(() => {
    let rows = parsed.rows.map((r) => ({ ...r }));
    if (preset === 'csv-cleaner') {
      rows = rows.map((r) => {
        const nr: Record<string, string> = {};
        for (const k of Object.keys(r)) nr[k.trim()] = String(r[k] ?? '').trim();
        return nr;
      });
    }
    if (preset === 'csv-duplicates' || preset === 'csv-cleaner') {
      const seen = new Set<string>();
      rows = rows.filter((r) => {
        const key = JSON.stringify(r);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    if (preset === 'csv-split-column' && splitCol) {
      rows = rows.map((r) => {
        const parts = String(r[splitCol] ?? '').split(splitSep);
        return { ...r, [`${splitCol}_1`]: parts[0] || '', [`${splitCol}_2`]: parts.slice(1).join(splitSep) };
      });
    }
    if (preset === 'csv-merge-columns' && mergeA && mergeB) {
      rows = rows.map((r) => ({ ...r, [`${mergeA}_${mergeB}`]: `${r[mergeA] ?? ''} ${r[mergeB] ?? ''}`.trim() }));
    }
    if (filterText.trim()) {
      const q = filterText.toLowerCase();
      rows = rows.filter((r) => Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q)));
    }
    if (sortCol) {
      rows.sort((a, b) => {
        const va = a[sortCol] ?? '';
        const vb = b[sortCol] ?? '';
        const na = Number(va), nb = Number(vb);
        const cmp = !Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '' ? na - nb : String(va).localeCompare(String(vb));
        return sortAsc ? cmp : -cmp;
      });
    }
    return rows;
  }, [parsed.rows, preset, splitCol, splitSep, mergeA, mergeB, filterText, sortCol, sortAsc]);

  const colStats = useMemo(() => {
    return parsed.cols.map((col) => {
      const vals = parsed.rows.map((r) => r[col]);
      const missing = vals.filter((v) => v === undefined || v === null || String(v).trim() === '').length;
      const nonEmpty = vals.filter((v) => v !== undefined && v !== null && String(v).trim() !== '');
      const unique = new Set(nonEmpty).size;
      const nums = nonEmpty.map(Number).filter((n) => !Number.isNaN(n));
      return { col, missing, unique, isNumeric: nums.length === nonEmpty.length && nonEmpty.length > 0 };
    });
  }, [parsed]);

  const outputText = useMemo(() => {
    if (preset === 'csv-to-json') return JSON.stringify(processedRows, null, 2);
    if (preset === 'json-to-csv') return parsed.rawOut || '';
    return Papa.unparse(processedRows, { delimiter: outDelim });
  }, [preset, processedRows, outDelim, parsed.rawOut]);

  useEffect(() => {
    if ((preset !== 'csv-chart' && preset !== 'csv-studio') || !chartElRef.current || !activeX || !activeY) return;
    let cancelled = false;
    let chart: { setOption: (opt: unknown) => void; resize: () => void; dispose: () => void } | null = null;
    const onResize = () => chart?.resize();

    void import('echarts').then((echarts) => {
      if (cancelled || !chartElRef.current) return;
      chart = echarts.init(chartElRef.current);
      const labels = processedRows.slice(0, 50).map((r) => String(r[activeX] ?? ''));
      const values = processedRows.slice(0, 50).map((r) => Number(r[activeY]) || 0);
      chart.setOption({
        tooltip: { trigger: chartType === 'pie' ? 'item' : 'axis' },
        color: ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b'],
        ...(chartType === 'pie'
          ? {
              series: [{ type: 'pie', radius: ['40%', '72%'], data: labels.map((name, i) => ({ name, value: values[i] })) }],
            }
          : {
              grid: { left: 46, right: 20, top: 24, bottom: 34 },
              xAxis: { type: 'category', data: labels },
              yAxis: { type: 'value' },
              series: [{ type: chartType, data: values, smooth: true, itemStyle: { borderRadius: 6 } }],
            }),
      });
      window.addEventListener('resize', onResize);
    });

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      chart?.dispose();
    };
  }, [preset, processedRows, activeX, activeY, chartType]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setInput(await f.text());
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={preset === 'csv-chart' ? BarChart3 : Table2}
      gradient="from-emerald-500 to-teal-600 shadow-emerald-200"
      maxWidth="max-w-6xl"
      actions={
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
            <Upload size={13} /> Upload File
            <input type="file" accept=".csv,.tsv,.txt,.json" onChange={handleUpload} className="hidden" />
          </label>
          <CopyBtn text={outputText} label="Copy Output" />
          <button
            onClick={() => downloadText(outputText, preset === 'csv-to-json' ? 'data.json' : preset === 'csv-to-tsv' ? 'data.tsv' : 'data.csv')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-md"
          >
            <Download size={14} /> Export
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Input ({parsed.rows.length} rows, {parsed.cols.length} cols)</span>
            {preset !== 'json-to-csv' && (
              <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white">
                <option value=",">Comma (,)</option>
                <option value={'\t'}>Tab (TSV)</option>
                <option value=";">Semicolon (;)</option>
                <option value="|">Pipe (|)</option>
              </select>
            )}
          </div>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={9} className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>{preset === 'csv-to-json' ? 'JSON Output' : 'Processed Output'}</span>
            {preset === 'csv-delimiter-converter' && (
              <select value={outDelim} onChange={(e) => setOutDelim(e.target.value)} className="px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white">
                <option value=",">Output: Comma</option>
                <option value=";">Output: Semicolon</option>
                <option value={'\t'}>Output: Tab</option>
                <option value="|">Output: Pipe</option>
              </select>
            )}
          </div>
          <textarea readOnly value={outputText} rows={9} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
        </div>
      </div>

      {parsed.errors.length > 0 && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
          <strong>Validation Warnings ({parsed.errors.length}):</strong>
          {parsed.errors.slice(0, 5).map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      {(preset === 'csv-split-column' || preset === 'csv-merge-columns') && parsed.cols.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-wrap gap-3 items-end">
          {preset === 'csv-split-column' ? (
            <>
              <label className="text-xs font-semibold text-slate-600">Column
                <select value={splitCol} onChange={(e) => setSplitCol(e.target.value)} className="mt-1 ml-2 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
                  <option value="">Select...</option>
                  {parsed.cols.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600">Separator
                <input type="text" value={splitSep} onChange={(e) => setSplitSep(e.target.value)} className="mt-1 ml-2 w-20 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </label>
            </>
          ) : (
            <>
              <select value={mergeA} onChange={(e) => setMergeA(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
                <option value="">First column...</option>
                {parsed.cols.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={mergeB} onChange={(e) => setMergeB(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
                <option value="">Second column...</option>
                {parsed.cols.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </>
          )}
        </div>
      )}

      {(preset === 'csv-analyzer' || preset === 'csv-missing' || preset === 'csv-studio') && colStats.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Column Profile</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {colStats.map((s) => (
              <div key={s.col} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="font-bold text-slate-800 truncate">{s.col}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{s.isNumeric ? 'Numeric' : 'Text'} · {s.unique} unique · <span className={s.missing > 0 ? 'text-rose-600 font-bold' : ''}>{s.missing} missing</span></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(preset === 'csv-chart' || preset === 'csv-studio') && parsed.cols.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-700">Chart:</span>
            {(['bar', 'line', 'pie'] as const).map((ct) => (
              <button key={ct} onClick={() => setChartType(ct)} className={`px-3 py-1 rounded-lg border font-bold capitalize ${chartType === ct ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>{ct}</button>
            ))}
            <select value={activeX} onChange={(e) => setXCol(e.target.value)} className="px-2.5 py-1 border border-slate-200 rounded-lg bg-white">{parsed.cols.map((c) => <option key={c} value={c}>X: {c}</option>)}</select>
            <select value={activeY} onChange={(e) => setYCol(e.target.value)} className="px-2.5 py-1 border border-slate-200 rounded-lg bg-white">{parsed.cols.map((c) => <option key={c} value={c}>Y: {c}</option>)}</select>
          </div>
          <div ref={chartElRef} className="w-full h-72" />
        </div>
      )}

      {/* Interactive preview table */}
      {processedRows.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter rows..."
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs w-full sm:w-64"
            />
            <span className="text-xs text-slate-400">Showing {Math.min(100, processedRows.length)} of {processedRows.length} rows</span>
          </div>
          <div className="overflow-x-auto max-h-80 custom-scrollbar">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  {Object.keys(processedRows[0]).map((c) => (
                    <th
                      key={c}
                      onClick={() => { setSortCol(c); setSortAsc((s) => (sortCol === c ? !s : true)); }}
                      className="px-3 py-2 font-bold text-slate-700 border-b border-slate-200 cursor-pointer whitespace-nowrap hover:bg-slate-100"
                    >
                      {c} {sortCol === c ? (sortAsc ? '↑' : '↓') : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {processedRows.slice(0, 100).map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    {Object.keys(processedRows[0]).map((c) => (
                      <td key={c} className="px-3 py-1.5 text-slate-600 whitespace-nowrap">{String(row[c] ?? '')}</td>
                    ))}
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
