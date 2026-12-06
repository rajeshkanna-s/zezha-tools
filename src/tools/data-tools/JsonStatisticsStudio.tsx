import React, { useState, useMemo } from 'react';
import { Braces, BarChart2 } from 'lucide-react';
import { diffLines } from 'diff';
import { ToolShell, CopyBtn } from '../shared/ToolShell';

export type JsonStatsPreset =
  | 'json-studio' | 'json-viewer' | 'json-schema' | 'json-diff'
  | 'statistics-calculator' | 'standard-deviation' | 'percentile-calculator';

const CFG: Record<JsonStatsPreset, { title: string; subtitle: string }> = {
  'json-studio': { title: 'JSON Studio', subtitle: 'Format, validate, inspect tree nodes, and generate JSON Schema' },
  'json-viewer': { title: 'Interactive JSON Tree Viewer', subtitle: 'Explore deeply nested JSON objects with collapsible nodes' },
  'json-schema': { title: 'JSON Schema Generator', subtitle: 'Infer Draft-07 JSON Schema types and properties automatically' },
  'json-diff': { title: 'JSON Diff Comparator', subtitle: 'Compare two JSON payloads structurally line-by-line' },
  'statistics-calculator': { title: 'Statistics Calculator', subtitle: 'Compute mean, median, mode, range, variance, std dev & quartiles' },
  'standard-deviation': { title: 'Standard Deviation Calculator', subtitle: 'Calculate population & sample standard deviation and variance' },
  'percentile-calculator': { title: 'Percentile & Quartile Calculator', subtitle: 'Compute Q1, Q2, Q3, IQR, and custom percentiles from numeric data' },
};

function inferSchema(val: unknown): Record<string, unknown> {
  if (val === null) return { type: 'null' };
  if (Array.isArray(val)) {
    return { type: 'array', items: val.length > 0 ? inferSchema(val[0]) : {} };
  }
  if (typeof val === 'object') {
    const props: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      props[k] = inferSchema(v);
      if (v !== null && v !== undefined) required.push(k);
    }
    return { type: 'object', properties: props, required };
  }
  if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
  return { type: typeof val };
}

function JsonNode({ name, val, depth = 0 }: { name?: string; val: unknown; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  if (val === null || typeof val !== 'object') {
    const color = typeof val === 'string' ? 'text-emerald-700' : typeof val === 'number' ? 'text-blue-600' : 'text-amber-600';
    return (
      <div className="font-mono text-xs py-0.5" style={{ paddingLeft: depth * 14 }}>
        {name !== undefined && <span className="text-purple-700 font-semibold">{name}: </span>}
        <span className={color}>{JSON.stringify(val)}</span>
      </div>
    );
  }
  const entries = Array.isArray(val) ? val.map((v, i) => [String(i), v] as const) : Object.entries(val);
  return (
    <div className="font-mono text-xs">
      <button onClick={() => setOpen((o) => !o)} className="hover:bg-slate-100 rounded px-1 py-0.5 text-left" style={{ marginLeft: depth * 14 }}>
        <span className="text-slate-400 mr-1">{open ? '▼' : '▶'}</span>
        {name !== undefined && <span className="text-purple-700 font-semibold">{name}: </span>}
        <span className="text-slate-500">{Array.isArray(val) ? `Array(${val.length})` : `Object(${entries.length})`}</span>
      </button>
      {open && entries.map(([k, v]) => <JsonNode key={k} name={k} val={v} depth={depth + 1} />)}
    </div>
  );
}

function canonicalSort(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonicalSort);
  if (v && typeof v === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      sorted[k] = canonicalSort((v as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return v;
}

export const JsonStatisticsStudio: React.FC<{ preset?: JsonStatsPreset }> = ({ preset = 'json-studio' }) => {
  const cfg = CFG[preset];
  const isStats = ['statistics-calculator', 'standard-deviation', 'percentile-calculator'].includes(preset);
  const [numsText, setNumsText] = useState('12, 15, 18, 22, 24, 24, 29, 35, 42, 58');
  const [pct, setPct] = useState(90);

  const [jsonA, setJsonA] = useState('{\n  "product": "Zezha Tools",\n  "version": 2,\n  "features": ["PWA", "Workers", "Offline"]\n}');
  const [jsonB, setJsonB] = useState('{\n  "features": ["PWA", "Workers", "Offline", "Fast"],\n  "version": 3,\n  "product": "Zezha Tools"\n}');
  const [diffMode, setDiffMode] = useState<'semantic' | 'text'>('semantic');
  const [diffLayout, setDiffLayout] = useState<'side-by-side' | 'unified'>('side-by-side');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);

  const stats = useMemo(() => {
    const nums = numsText.split(/[\s,;]+/).map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
    if (nums.length === 0) return null;
    const n = nums.length;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const mid = Math.floor(n / 2);
    const median = n % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
    const freq = new Map<number, number>();
    nums.forEach((x) => freq.set(x, (freq.get(x) || 0) + 1));
    const maxF = Math.max(...freq.values());
    const modes = [...freq.entries()].filter(([, c]) => c === maxF).map(([v]) => v);
    const popVar = nums.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
    const sampVar = n > 1 ? nums.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) : 0;
    const pAt = (p: number) => {
      const idx = (p / 100) * (n - 1);
      const lo = Math.floor(idx), hi = Math.ceil(idx);
      return nums[lo] + (nums[hi] - nums[lo]) * (idx - lo);
    };
    return {
      n, sum, mean, median,
      mode: maxF > 1 ? modes.join(', ') : 'None',
      min: nums[0], max: nums[n - 1], range: nums[n - 1] - nums[0],
      popSd: Math.sqrt(popVar), sampSd: Math.sqrt(sampVar),
      q1: pAt(25), q3: pAt(75), customP: pAt(pct),
    };
  }, [numsText, pct]);

  const parsedJson = useMemo(() => {
    try {
      return { ok: true as const, value: JSON.parse(jsonA) };
    } catch (e) {
      return { ok: false as const, err: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  }, [jsonA]);

  const diffComputed = useMemo(() => {
    if (preset !== 'json-diff') return { parts: [], err: '', addedLines: 0, removedLines: 0, patchText: '' };
    let textA = jsonA;
    let textB = jsonB;
    if (diffMode === 'semantic') {
      try {
        const parsedA = JSON.parse(jsonA);
        textA = JSON.stringify(canonicalSort(parsedA), null, 2);
      } catch {
        return { parts: [], err: 'The original text is not valid JSON. Switch to Text / code mode or fix the JSON.', addedLines: 0, removedLines: 0, patchText: '' };
      }
      try {
        const parsedB = JSON.parse(jsonB);
        textB = JSON.stringify(canonicalSort(parsedB), null, 2);
      } catch {
        return { parts: [], err: 'The modified text is not valid JSON. Switch to Text / code mode or fix the JSON.', addedLines: 0, removedLines: 0, patchText: '' };
      }
    }
    if (ignoreWhitespace) {
      textA = textA.split('\n').map((l) => l.trim()).join('\n');
      textB = textB.split('\n').map((l) => l.trim()).join('\n');
    }
    if (ignoreCase) {
      textA = textA.toLowerCase();
      textB = textB.toLowerCase();
    }
    const parts = diffLines(textA, textB);
    let addedLines = 0;
    let removedLines = 0;
    const patchLines: string[] = ['--- Original', '+++ Modified'];
    for (const p of parts) {
      const lines = p.value.split('\n').filter((_, idx, arr) => !(idx === arr.length - 1 && arr[idx] === ''));
      if (p.added) addedLines += lines.length;
      if (p.removed) removedLines += lines.length;
      const prefix = p.added ? '+' : p.removed ? '-' : ' ';
      lines.forEach((l) => patchLines.push(`${prefix}${l}`));
    }
    return { parts, err: '', addedLines, removedLines, patchText: patchLines.join('\n') };
  }, [preset, jsonA, jsonB, diffMode, ignoreWhitespace, ignoreCase]);

  const schemaOut = useMemo(() => {
    if (!parsedJson.ok) return '';
    return JSON.stringify({ $schema: 'http://json-schema.org/draft-07/schema#', ...inferSchema(parsedJson.value) }, null, 2);
  }, [parsedJson]);

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={isStats ? BarChart2 : Braces} gradient="from-indigo-500 to-violet-600 shadow-indigo-200">
      {isStats ? (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
            <label className="text-xs font-bold text-slate-700 block">Numbers (comma, space, or newline separated)
              <textarea value={numsText} onChange={(e) => setNumsText(e.target.value)} rows={4} className="mt-1.5 w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
            </label>
            {preset === 'percentile-calculator' && (
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-2">
                Target Percentile: {pct}th
                <input type="range" min={1} max={99} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="accent-indigo-600" />
              </label>
            )}
          </div>
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { k: 'Count (N)', v: String(stats.n) },
                { k: 'Mean', v: stats.mean.toFixed(4) },
                { k: 'Median', v: stats.median.toFixed(4) },
                { k: 'Mode', v: stats.mode },
                { k: 'Sample Std Dev', v: stats.sampSd.toFixed(4) },
                { k: 'Pop. Std Dev', v: stats.popSd.toFixed(4) },
                { k: 'Min / Max', v: `${stats.min} / ${stats.max}` },
                { k: `${pct}th Percentile`, v: stats.customP.toFixed(4) },
              ].map((m) => (
                <div key={m.k} className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase">{m.k}</span>
                  <p className="text-base font-extrabold text-slate-900 mt-0.5">{m.v}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : preset === 'json-diff' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200/80 rounded-2xl p-3 shadow-xs text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5" role="radiogroup" aria-label="Comparison mode">
                <button type="button" onClick={() => setDiffMode('semantic')} className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${diffMode === 'semantic' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}>JSON (semantic)</button>
                <button type="button" onClick={() => setDiffMode('text')} className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${diffMode === 'text' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}>Text / code</button>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5" role="radiogroup" aria-label="Layout">
                <button type="button" onClick={() => setDiffLayout('side-by-side')} className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${diffLayout === 'side-by-side' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}>Side by side</button>
                <button type="button" onClick={() => setDiffLayout('unified')} className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${diffLayout === 'unified' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}>Unified</button>
              </div>
              <label className="inline-flex items-center gap-1.5 text-slate-600 font-medium cursor-pointer">
                <input type="checkbox" checked={ignoreWhitespace} onChange={(e) => setIgnoreWhitespace(e.target.checked)} className="accent-indigo-600" />
                Ignore whitespace
              </label>
              <label className="inline-flex items-center gap-1.5 text-slate-600 font-medium cursor-pointer">
                <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} className="accent-indigo-600" />
                Ignore case
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const tmp = jsonA;
                  setJsonA(jsonB);
                  setJsonB(tmp);
                }}
                className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
              >
                Swap
              </button>
              <button
                type="button"
                disabled={Boolean(diffComputed.err)}
                onClick={() => {
                  const blob = new Blob([diffComputed.patchText], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'json-diff.patch';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 text-white font-semibold cursor-pointer"
              >
                Export patch
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Original</span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-normal text-slate-400">{jsonA.split('\n').length} lines</span>
                  <button type="button" onClick={() => setJsonA('')} className="text-slate-400 hover:text-rose-500">Clear</button>
                </div>
              </div>
              <textarea value={jsonA} onChange={(e) => setJsonA(e.target.value)} rows={10} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Modified</span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-normal text-slate-400">{jsonB.split('\n').length} lines</span>
                  <button type="button" onClick={() => setJsonB('')} className="text-slate-400 hover:text-rose-500">Clear</button>
                </div>
              </div>
              <textarea value={jsonB} onChange={(e) => setJsonB(e.target.value)} rows={10} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Comparison Result {diffMode === 'semantic' ? '(Key order ignored)' : ''}</span>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-emerald-700 font-bold">+{diffComputed.addedLines}</span>
                <span className="text-rose-700 font-bold">-{diffComputed.removedLines}</span>
              </div>
            </div>
            {diffComputed.err ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{diffComputed.err}</div>
            ) : diffLayout === 'unified' ? (
              <div className="font-mono text-xs overflow-auto max-h-80 rounded-xl border border-slate-100">
                {diffComputed.parts.map((part, i) => (
                  <div key={i} className={`whitespace-pre-wrap px-2 py-0.5 ${part.added ? 'bg-emerald-50 text-emerald-800' : part.removed ? 'bg-rose-50 text-rose-800' : 'text-slate-600'}`}>
                    {(part.added ? '+ ' : part.removed ? '- ' : '  ') + part.value}
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-xs max-h-80 overflow-auto">
                <div className="rounded-xl border border-slate-100 p-2 bg-slate-50/40">
                  {diffComputed.parts.filter((p) => !p.added).map((part, i) => (
                    <div key={`l-${i}`} className={`whitespace-pre-wrap px-2 py-0.5 ${part.removed ? 'bg-rose-50 text-rose-800' : 'text-slate-600'}`}>
                      {(part.removed ? '- ' : '  ') + part.value}
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-100 p-2 bg-slate-50/40">
                  {diffComputed.parts.filter((p) => !p.removed).map((part, i) => (
                    <div key={`r-${i}`} className={`whitespace-pre-wrap px-2 py-0.5 ${part.added ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600'}`}>
                      {(part.added ? '+ ' : '  ') + part.value}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
            <span className="text-xs font-bold text-slate-700">Input JSON</span>
            <textarea value={jsonA} onChange={(e) => setJsonA(e.target.value)} rows={14} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
            {!parsedJson.ok && <p className="text-xs font-semibold text-rose-600">{parsedJson.err}</p>}
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2 overflow-auto max-h-[420px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">{preset === 'json-schema' ? 'Generated JSON Schema' : 'Tree View'}</span>
              <CopyBtn text={preset === 'json-schema' ? schemaOut : jsonA} />
            </div>
            {parsedJson.ok && (preset === 'json-schema' ? (
              <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs overflow-auto">{schemaOut}</pre>
            ) : (
              <div className="p-2"><JsonNode val={parsedJson.value} /></div>
            ))}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
