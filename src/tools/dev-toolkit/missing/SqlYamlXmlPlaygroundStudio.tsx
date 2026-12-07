import React, { useState, useMemo, useRef } from 'react';
import * as yaml from 'js-yaml';
import Papa from 'papaparse';
import { Code2, Database, Play, Download } from 'lucide-react';
import { ToolShell, CopyBtn } from '../../shared/ToolShell';
import { canvasToBlob, downloadBlob } from '../../shared/download';

export type SqlYamlPlaygroundPreset =
  | 'sql-minifier' | 'csv-to-sql' | 'json-to-sql' | 'sql-insert-generator' | 'sql-in-clause'
  | 'mock-data-generator' | 'mock-json' | 'mock-csv'
  | 'yaml-formatter' | 'yaml-json' | 'xml-formatter' | 'xml-validator'
  | 'html-formatter' | 'html-minifier' | 'css-formatter' | 'css-minifier'
  | 'html-playground' | 'css-playground' | 'javascript-playground' | 'code-to-image';

const CFG: Record<SqlYamlPlaygroundPreset, { title: string; subtitle: string }> = {
  'sql-minifier': { title: 'SQL Minifier', subtitle: 'Compact SQL queries by removing comments and excess whitespace' },
  'csv-to-sql': { title: 'CSV to SQL INSERT', subtitle: 'Convert CSV datasets into multi-row SQL INSERT statements' },
  'json-to-sql': { title: 'JSON to SQL INSERT', subtitle: 'Convert JSON object arrays into SQL INSERT queries' },
  'sql-insert-generator': { title: 'SQL INSERT Generator', subtitle: 'Generate parameterized or batch SQL INSERT statements' },
  'sql-in-clause': { title: 'SQL IN (...) Clause Builder', subtitle: 'Format lists of IDs or strings into clean SQL IN clauses' },
  'mock-data-generator': { title: 'Mock Data Generator', subtitle: 'Generate realistic test user records in JSON, CSV, or SQL' },
  'mock-json': { title: 'Mock JSON Generator', subtitle: 'Generate randomized JSON datasets locally without API calls' },
  'mock-csv': { title: 'Mock CSV Generator', subtitle: 'Generate structured mock CSV rows for spreadsheets & testing' },
  'yaml-formatter': { title: 'YAML Formatter & Validator', subtitle: 'Validate and pretty-format YAML config files with js-yaml' },
  'yaml-json': { title: 'YAML ↔ JSON Converter', subtitle: 'Convert cleanly between YAML and JSON formats' },
  'xml-formatter': { title: 'XML Formatter', subtitle: 'Pretty-indent XML documents cleanly in your browser' },
  'xml-validator': { title: 'XML Validator', subtitle: 'Check XML well-formedness using browser DOMParser' },
  'html-formatter': { title: 'HTML Formatter', subtitle: 'Indent and clean HTML markup' },
  'html-minifier': { title: 'HTML Minifier', subtitle: 'Strip comments and whitespace from HTML documents' },
  'css-formatter': { title: 'CSS Formatter', subtitle: 'Format minified CSS stylesheets into readable blocks' },
  'css-minifier': { title: 'CSS Minifier', subtitle: 'Compress CSS rules and comments for production' },
  'html-playground': { title: 'HTML Live Playground', subtitle: 'Write HTML and preview live inside a sandboxed iframe' },
  'css-playground': { title: 'CSS Live Playground', subtitle: 'Experiment with CSS styles and preview live locally' },
  'javascript-playground': { title: 'JavaScript Sandbox Playground', subtitle: 'Run JavaScript snippets safely and inspect console output' },
  'code-to-image': { title: 'Code to Beautiful PNG Image', subtitle: 'Turn code snippets into gradient-framed social PNG cards' },
};

function formatXml(xml: string): string {
  const tokens = xml.replace(/>\s*</g, '><').replace(/</g, '~::~<').split('~::~').filter(Boolean);
  let pad = 0;
  return tokens
    .map((node) => {
      if (/^<\//.test(node)) pad = Math.max(0, pad - 1);
      const line = '  '.repeat(pad) + node;
      if (/^<[^!?/][^>]*[^/]>$/.test(node) && !node.includes('</')) pad++;
      return line;
    })
    .join('\n');
}

export const SqlYamlXmlPlaygroundStudio: React.FC<{ preset?: SqlYamlPlaygroundPreset }> = ({ preset = 'yaml-formatter' }) => {
  const cfg = CFG[preset];
  const [tableName, setTableName] = useState('users');
  const [mockCount, setMockCount] = useState(10);
  const [yamlToJson, setYamlToJson] = useState(true);
  const [input, setInput] = useState(
    preset === 'yaml-formatter' || preset === 'yaml-json'
      ? 'app: Zezha Tools\nversion: 2\nfeatures:\n  - offline-pwa\n  - client-side'
      : preset === 'csv-to-sql'
      ? 'id,name,role\n1,Asha,Admin\n2,Vikram,Editor'
      : preset === 'json-to-sql'
      ? '[{"id":1,"name":"Asha"},{"id":2,"name":"Vikram"}]'
      : preset === 'sql-in-clause'
      ? '101\n102\n103\n104'
      : preset === 'xml-formatter' || preset === 'xml-validator'
      ? '<root><item id="1"><name>Zezha</name></item></root>'
      : preset === 'css-formatter' || preset === 'css-minifier'
      ? '.card{background:#fff;padding:16px;border-radius:12px;}'
      : preset === 'javascript-playground'
      ? 'const items = [1, 2, 3, 4];\nconsole.log("Sum:", items.reduce((a,b) => a+b, 0));'
      : preset === 'code-to-image'
      ? 'export function greet(name: string) {\n  return `Hello, ${name} — 100% local!`;\n}'
      : '<div style="font-family:sans-serif;padding:24px">\n  <h2>Hello Zezha Tools</h2>\n  <p>Live sandbox preview</p>\n</div>'
  );
  const [jsLogs, setJsLogs] = useState<string[]>([]);
  const codeCardRef = useRef<HTMLDivElement>(null);

  const mockData = useMemo(() => {
    const first = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Ananya', 'Vikram', 'Neha'];
    const roles = ['Admin', 'Developer', 'Designer', 'Analyst'];
    return Array.from({ length: Math.min(200, Math.max(1, mockCount)) }, (_, i) => ({
      id: i + 1,
      name: `${first[i % first.length]} ${String.fromCharCode(65 + (i % 26))}.`,
      email: `user${i + 1}@example.com`,
      role: roles[i % roles.length],
      active: i % 3 !== 0,
    }));
  }, [mockCount]);

  const output = useMemo(() => {
    try {
      if (preset === 'sql-minifier') {
        return input
          .replace(/\/\*[\s\S]*?\*\//g, ' ')
          .replace(/--.*$/gm, '')
          .replace(/\s+/g, ' ')
          .replace(/\s*([,();=<>])\s*/g, '$1')
          .trim();
      }
      if (preset === 'csv-to-sql' || preset === 'sql-insert-generator') {
        const parsed = Papa.parse<Record<string, string>>(input.trim(), { header: true, skipEmptyLines: true });
        if (!parsed.data.length) return '';
        const cols = Object.keys(parsed.data[0]);
        const vals = parsed.data.map((r) => `(${cols.map((c) => `'${String(r[c] ?? '').replace(/'/g, "''")}'`).join(', ')})`).join(',\n  ');
        return `INSERT INTO ${tableName} (${cols.join(', ')})\nVALUES\n  ${vals};`;
      }
      if (preset === 'json-to-sql') {
        const arr = JSON.parse(input) as Record<string, unknown>[];
        if (!Array.isArray(arr) || !arr.length) return '';
        const cols = Object.keys(arr[0]);
        const vals = arr.map((r) => `(${cols.map((c) => (typeof r[c] === 'number' ? r[c] : `'${String(r[c] ?? '').replace(/'/g, "''")}'`)).join(', ')})`).join(',\n  ');
        return `INSERT INTO ${tableName} (${cols.join(', ')})\nVALUES\n  ${vals};`;
      }
      if (preset === 'sql-in-clause') {
        const items = input.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
        return `IN (${items.map((x) => (/^\d+$/.test(x) ? x : `'${x.replace(/'/g, "''")}'`)).join(', ')})`;
      }
      if (preset === 'mock-data-generator' || preset === 'mock-json') return JSON.stringify(mockData, null, 2);
      if (preset === 'mock-csv') return Papa.unparse(mockData);
      if (preset === 'yaml-formatter') return yaml.dump(yaml.load(input), { indent: 2 });
      if (preset === 'yaml-json') return yamlToJson ? JSON.stringify(yaml.load(input), null, 2) : yaml.dump(JSON.parse(input));
      if (preset === 'xml-formatter') return formatXml(input);
      if (preset === 'xml-validator') {
        const doc = new DOMParser().parseFromString(input, 'application/xml');
        const err = doc.querySelector('parsererror');
        return err ? `XML Error:\n${err.textContent}` : 'Valid well-formed XML document!';
      }
      if (preset === 'html-formatter') return formatXml(input);
      if (preset === 'html-minifier') return input.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
      if (preset === 'css-formatter') return input.replace(/\{/g, ' {\n  ').replace(/;/g, ';\n  ').replace(/\s+\}/g, '\n}\n').trim();
      if (preset === 'css-minifier') return input.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{}:;,])\s*/g, '$1').replace(/\s+/g, ' ').trim();
      return '';
    } catch (e) {
      return `Error: ${e instanceof Error ? e.message : String(e)}`;
    }
  }, [preset, input, tableName, mockData, yamlToJson]);

  const runJs = () => {
    setJsLogs(['// Running in isolated sandbox...']);
    const nonce = `zjs_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.display = 'none';

    let settled = false;
    const cleanup = () => {
      window.removeEventListener('message', onMsg);
      clearTimeout(timer);
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    };

    const onMsg = (ev: MessageEvent) => {
      if (ev.source !== iframe.contentWindow) return;
      if (!ev.data || ev.data.nonce !== nonce) return;
      settled = true;
      const out = Array.isArray(ev.data.logs) ? ev.data.logs.map((x: unknown) => String(x)).slice(0, 200) : [];
      setJsLogs(out.length > 0 ? out : ['// Completed with no console output']);
      cleanup();
    };

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        setJsLogs(['Execution timed out after 3000ms (sandbox terminated).']);
        cleanup();
      }
    }, 3000);

    window.addEventListener('message', onMsg);

    const safeCodeJson = JSON.stringify(input).replace(/<\//g, '<\\/');
    iframe.srcdoc = `<!doctype html><html><body><script>
      (function () {
        var logs = [];
        var fmt = function (a) {
          if (typeof a === 'object' && a !== null) {
            try { return JSON.stringify(a); } catch (e) { return String(a); }
          }
          return String(a);
        };
        var push = function (line) { if (logs.length < 200) logs.push(line); };
        var customConsole = {
          log: function () { push(Array.prototype.slice.call(arguments).map(fmt).join(' ')); },
          info: function () { push(Array.prototype.slice.call(arguments).map(fmt).join(' ')); },
          warn: function () { push('WARN: ' + Array.prototype.slice.call(arguments).map(fmt).join(' ')); },
          error: function () { push('ERROR: ' + Array.prototype.slice.call(arguments).map(fmt).join(' ')); }
        };
        try {
          var code = ${safeCodeJson};
          var fn = new Function('console', code);
          var res = fn(customConsole);
          if (res !== undefined) push('=> ' + fmt(res));
        } catch (err) {
          push('Exception: ' + (err && err.message ? err.message : String(err)));
        }
        parent.postMessage({ nonce: ${JSON.stringify(nonce)}, logs: logs }, '*');
      })();
    <\/script></body></html>`;

    document.body.appendChild(iframe);
  };

  const exportCodePng = async () => {
    if (!codeCardRef.current) return;
    const { default: html2canvas } = await import('html2canvas');
    const cv = await html2canvas(codeCardRef.current, { scale: 2 });
    downloadBlob(await canvasToBlob(cv, 'image/png'), 'code-snippet.png');
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={preset.includes('sql') ? Database : Code2}
      gradient="from-indigo-500 to-sky-600 shadow-indigo-200"
      actions={
        preset === 'code-to-image' ? (
          <button onClick={exportCodePng} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
            <Download size={14} /> Export PNG
          </button>
        ) : !['html-playground', 'css-playground', 'javascript-playground'].includes(preset) ? (
          <CopyBtn text={output} label="Copy Output" />
        ) : null
      }
    >
      {['mock-data-generator', 'mock-json', 'mock-csv'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-3">
            Row Count ({mockCount})
            <input type="range" min={1} max={200} value={mockCount} onChange={(e) => setMockCount(Number(e.target.value))} className="accent-indigo-600" />
          </label>
          <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs max-h-96 overflow-auto">{output}</pre>
        </div>
      )}

      {preset === 'code-to-image' && (
        <div className="space-y-4">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={6} className="w-full p-3 bg-white border border-slate-200 rounded-2xl font-mono text-xs" />
          <div ref={codeCardRef} className="p-8 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 flex justify-center">
            <div className="w-full max-w-2xl bg-slate-900 rounded-xl shadow-2xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-800 flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-rose-500" />
                <span className="w-3 h-3 rounded-full bg-amber-400" />
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
              </div>
              <pre className="p-5 text-slate-100 font-mono text-xs leading-relaxed whitespace-pre-wrap">{input}</pre>
            </div>
          </div>
        </div>
      )}

      {(preset === 'html-playground' || preset === 'css-playground') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={14} className="p-3 bg-white border border-slate-200 rounded-2xl font-mono text-xs" />
          <iframe
            title="Sandbox Preview"
            sandbox=""
            referrerPolicy="no-referrer"
            srcDoc={preset === 'css-playground' ? `<style>${input.replace(/<\/style/gi, '')}</style><div class="card">Preview Element</div>` : input}
            className="w-full h-80 bg-white border border-slate-200 rounded-2xl"
          />
        </div>
      )}

      {preset === 'javascript-playground' && (
        <div className="space-y-3">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="w-full p-3 bg-white border border-slate-200 rounded-2xl font-mono text-xs" />
          <button onClick={runJs} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            <Play size={13} /> Run JavaScript
          </button>
          <pre className="p-4 rounded-2xl bg-slate-900 text-emerald-400 font-mono text-xs min-h-[100px]">{jsLogs.join('\n') || '// Console output appears here'}</pre>
        </div>
      )}

      {!['mock-data-generator', 'mock-json', 'mock-csv', 'code-to-image', 'html-playground', 'css-playground', 'javascript-playground'].includes(preset) && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            {['csv-to-sql', 'json-to-sql', 'sql-insert-generator'].includes(preset) && (
              <input value={tableName} onChange={(e) => setTableName(e.target.value)} placeholder="Table name" className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono" />
            )}
            {preset === 'yaml-json' && (
              <button onClick={() => setYamlToJson((v) => !v)} className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold">
                {yamlToJson ? 'YAML → JSON' : 'JSON → YAML'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={12} className="p-3 bg-white border border-slate-200 rounded-2xl font-mono text-xs" />
            <textarea readOnly value={output} rows={12} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-xs" />
          </div>
        </div>
      )}
    </ToolShell>
  );
};
