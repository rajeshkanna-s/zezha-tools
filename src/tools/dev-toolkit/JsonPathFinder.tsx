import React, { useState, useCallback, useMemo } from 'react';
import { MousePointer, Copy, Search, ChevronRight, ChevronDown } from 'lucide-react';
import { LineNumberedTextarea } from './LineNumberedTextarea';

interface PathResult {
    dot: string;
    bracket: string;
    jsonPath: string;
    jsAccessor: string;
    value: unknown;
    type: string;
}

interface TreeNodeProps {
    keyName: string | number;
    value: unknown;
    path: string;
    depth: number;
    onSelect: (path: string, value: unknown) => void;
    selectedPath: string | null;
    searchTerm: string;
}

const getType = (v: unknown): string => {
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    return typeof v;
};

const formatPreview = (v: unknown): string => {
    if (v === null) return 'null';
    if (typeof v === 'string') return v.length > 60 ? `"${v.slice(0, 57)}..."` : `"${v}"`;
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    if (Array.isArray(v)) return `Array(${v.length})`;
    if (typeof v === 'object') return `{${Object.keys(v as object).length} keys}`;
    return String(v);
};

const typeColor: Record<string, string> = {
    string: 'text-green-600',
    number: 'text-blue-600',
    boolean: 'text-orange-600',
    null: 'text-slate-400',
    array: 'text-purple-600',
    object: 'text-slate-700',
};

const buildDotPath = (path: string): string => path || '(root)';

const buildBracketPath = (path: string): string => {
    if (!path) return '(root)';
    return path.replace(/\.([^.[]+)/g, '["$1"]').replace(/^([^[]+)/, '["$1"]').replace(/\[(\d+)\]/g, '[$1]');
};

const buildJsonPath = (path: string): string => {
    if (!path) return '$';
    return '$.' + path;
};

const buildJsAccessor = (path: string): string => {
    if (!path) return 'obj';
    return 'obj.' + path;
};

const TreeNode: React.FC<TreeNodeProps> = ({ keyName, value, path, depth, onSelect, selectedPath, searchTerm }) => {
    const [expanded, setExpanded] = useState(depth < 3);
    const isObject = typeof value === 'object' && value !== null;
    const isArray = Array.isArray(value);
    const type = getType(value);
    const isSelected = selectedPath === path;
    const keyStr = String(keyName);
    const matchesSearch = searchTerm && keyStr.toLowerCase().includes(searchTerm.toLowerCase());

    const handleClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onSelect(path, value);
    }, [path, value, onSelect]);

    const handleToggle = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        setExpanded(!expanded);
    }, [expanded]);

    if (!isObject) {
        return (
            <div
                className={`flex items-center gap-1 py-0.5 px-1 rounded cursor-pointer hover:bg-blue-50 transition-colors text-xs font-mono ${isSelected ? 'bg-blue-100 ring-1 ring-blue-400' : ''}`}
                style={{ paddingLeft: depth * 16 + 4 }}
                onClick={handleClick}
            >
                <span className={`font-semibold ${matchesSearch ? 'bg-yellow-200 px-0.5 rounded' : 'text-slate-700'}`}>{keyStr}</span>
                <span className="text-slate-400">:</span>
                <span className={typeColor[type] || 'text-slate-600'}>{formatPreview(value)}</span>
                <span className="text-[10px] text-slate-400 ml-1">({type})</span>
            </div>
        );
    }

    const children = isArray
        ? (value as unknown[]).map((item, i) => ({ key: i, val: item, childPath: `${path}[${i}]` }))
        : Object.keys(value as object).map(k => ({ key: k, val: (value as Record<string, unknown>)[k], childPath: path ? `${path}.${k}` : k }));

    return (
        <div>
            <div
                className={`flex items-center gap-1 py-0.5 px-1 rounded cursor-pointer hover:bg-blue-50 transition-colors text-xs font-mono ${isSelected ? 'bg-blue-100 ring-1 ring-blue-400' : ''}`}
                style={{ paddingLeft: depth * 16 + 4 }}
                onClick={handleClick}
            >
                <button onClick={handleToggle} className="p-0 text-slate-400 hover:text-slate-600 flex-shrink-0">
                    {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </button>
                <span className={`font-semibold ${matchesSearch ? 'bg-yellow-200 px-0.5 rounded' : 'text-slate-700'}`}>{keyStr}</span>
                <span className="text-slate-400">:</span>
                <span className={typeColor[type]}>
                    {isArray ? `Array(${(value as unknown[]).length})` : `{${Object.keys(value as object).length} keys}`}
                </span>
            </div>
            {expanded && children.map(({ key, val, childPath }) => (
                <TreeNode
                    key={String(key)}
                    keyName={key}
                    value={val}
                    path={childPath}
                    depth={depth + 1}
                    onSelect={onSelect}
                    selectedPath={selectedPath}
                    searchTerm={searchTerm}
                />
            ))}
        </div>
    );
};

const SAMPLE_BOOKS_JSON = JSON.stringify({
    store: {
        name: 'Corner Books',
        open: true,
        book: [
            { title: 'Sayings of the Century', author: 'Nigel Rees', price: 8.95 },
            { title: 'Moby Dick', author: 'Herman Melville', price: 8.99, isbn: '0-553-21311-3' },
            { title: 'The Lord of the Rings', author: 'J. R. R. Tolkien', price: 22.99, isbn: '0-395-19395-8' },
        ],
    },
}, null, 2);

function evalJsonPath(root: unknown, query: string): unknown[] {
    const q = query.trim();
    if (!q || root === null || root === undefined) return [];
    let rest = q.startsWith('$') ? q.slice(1) : q;
    let current: unknown[] = [root];

    const collectDeep = (node: unknown): unknown[] => {
        const out: unknown[] = [node];
        if (Array.isArray(node)) {
            node.forEach((c) => out.push(...collectDeep(c)));
        } else if (node && typeof node === 'object') {
            Object.values(node as Record<string, unknown>).forEach((c) => out.push(...collectDeep(c)));
        }
        return out;
    };

    const evalFilter = (item: unknown, expr: string): boolean => {
        const clean = expr.replace(/^\?\s*\(([\s\S]*)\)$/, '$1').trim();
        const m = clean.match(/^@\.([A-Za-z0-9_.$]+)\s*(==|!=|<=|>=|<|>)\s*(.+)$/);
        if (m) {
            const [, propPath, op, rhsRaw] = m;
            let val: unknown = item;
            for (const part of propPath.split('.')) {
                if (val && typeof val === 'object') val = (val as Record<string, unknown>)[part];
                else { val = undefined; break; }
            }
            const trimmedRhs = rhsRaw.trim();
            const rhs = (trimmedRhs.startsWith('"') || trimmedRhs.startsWith("'"))
                ? trimmedRhs.slice(1, -1)
                : trimmedRhs === 'true' ? true
                : trimmedRhs === 'false' ? false
                : trimmedRhs === 'null' ? null
                : Number(trimmedRhs);
            if (val === undefined) return false;
            if (op === '==') return val == rhs;
            if (op === '!=') return val != rhs;
            if (op === '<') return Number(val) < Number(rhs);
            if (op === '<=') return Number(val) <= Number(rhs);
            if (op === '>') return Number(val) > Number(rhs);
            if (op === '>=') return Number(val) >= Number(rhs);
        }
        const existsM = clean.match(/^@\.([A-Za-z0-9_.$]+)$/);
        if (existsM) {
            let val: unknown = item;
            for (const part of existsM[1].split('.')) {
                if (val && typeof val === 'object') val = (val as Record<string, unknown>)[part];
                else return false;
            }
            return val !== undefined;
        }
        return false;
    };

    while (rest.length > 0) {
        if (rest.startsWith('..')) {
            rest = rest.slice(2);
            const allDescendants = current.flatMap(collectDeep);
            if (!rest) { current = allDescendants; break; }
            const keyM = rest.match(/^([A-Za-z0-9_$-]+|\*)/);
            if (keyM) {
                rest = rest.slice(keyM[0].length);
                const key = keyM[1];
                current = allDescendants.flatMap((n) => {
                    if (key === '*') {
                        if (Array.isArray(n)) return n;
                        if (n && typeof n === 'object') return Object.values(n as object);
                        return [];
                    }
                    if (n && typeof n === 'object' && !Array.isArray(n) && key in (n as object)) {
                        return [(n as Record<string, unknown>)[key]];
                    }
                    return [];
                });
                continue;
            }
            current = allDescendants;
            continue;
        }
        if (rest.startsWith('.')) {
            rest = rest.slice(1);
            const m = rest.match(/^([A-Za-z0-9_$-]+|\*)/);
            if (!m) break;
            rest = rest.slice(m[0].length);
            const key = m[1];
            current = current.flatMap((n) => {
                if (key === '*') {
                    if (Array.isArray(n)) return n;
                    if (n && typeof n === 'object') return Object.values(n as object);
                    return [];
                }
                if (n && typeof n === 'object' && !Array.isArray(n) && key in (n as object)) {
                    return [(n as Record<string, unknown>)[key]];
                }
                return [];
            });
            continue;
        }
        if (rest.startsWith('[')) {
            const closeIdx = rest.indexOf(']');
            if (closeIdx === -1) break;
            const inner = rest.slice(1, closeIdx).trim();
            rest = rest.slice(closeIdx + 1);
            if (inner === '*') {
                current = current.flatMap((n) => Array.isArray(n) ? n : (n && typeof n === 'object' ? Object.values(n as object) : []));
            } else if (inner.startsWith('?')) {
                current = current.flatMap((n) => Array.isArray(n) ? n.filter((item) => evalFilter(item, inner)) : []);
            } else if (inner.includes(':')) {
                const [sRaw, eRaw] = inner.split(':');
                current = current.flatMap((n) => {
                    if (!Array.isArray(n)) return [];
                    const start = sRaw ? Number(sRaw) : 0;
                    const end = eRaw ? Number(eRaw) : n.length;
                    return n.slice(start, end);
                });
            } else if ((inner.startsWith("'") && inner.endsWith("'")) || (inner.startsWith('"') && inner.endsWith('"'))) {
                const key = inner.slice(1, -1);
                current = current.flatMap((n) => (n && typeof n === 'object' && key in (n as object)) ? [(n as Record<string, unknown>)[key]] : []);
            } else if (/^-?\d+$/.test(inner)) {
                const idx = Number(inner);
                current = current.flatMap((n) => {
                    if (!Array.isArray(n)) return [];
                    const realIdx = idx < 0 ? n.length + idx : idx;
                    return realIdx >= 0 && realIdx < n.length ? [n[realIdx]] : [];
                });
            } else if (inner.includes(',')) {
                const parts = inner.split(',').map((p) => p.trim().replace(/^['"]|['"]$/g, ''));
                current = current.flatMap((n) => {
                    if (Array.isArray(n)) return parts.map((p) => n[Number(p)]).filter((v) => v !== undefined);
                    if (n && typeof n === 'object') return parts.map((p) => (n as Record<string, unknown>)[p]).filter((v) => v !== undefined);
                    return [];
                });
            }
            continue;
        }
        break;
    }
    return current;
}

export const JsonPathFinder: React.FC = () => {
    const [input, setInput] = useState(SAMPLE_BOOKS_JSON);
    const [parsedJson, setParsedJson] = useState<unknown>(() => JSON.parse(SAMPLE_BOOKS_JSON));
    const [jsonPathQuery, setJsonPathQuery] = useState('$.store.book[?(@.price < 10)].title');
    const [indentSize, setIndentSize] = useState<2 | 4>(2);
    const [error, setError] = useState('');
    const [selectedPath, setSelectedPath] = useState<PathResult | null>(null);
    const [selectedPathStr, setSelectedPathStr] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [copiedField, setCopiedField] = useState<string | null>(null);

    const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setInput(val);
        if (!val.trim()) {
            setParsedJson(null);
            setError('');
            setSelectedPath(null);
            setSelectedPathStr(null);
            return;
        }
        try {
            const parsed = JSON.parse(val);
            setParsedJson(parsed);
            setError('');
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Invalid JSON';
            setError(msg);
            setParsedJson(null);
            setSelectedPath(null);
            setSelectedPathStr(null);
        }
    }, []);

    const handleNodeSelect = useCallback((path: string, value: unknown) => {
        const result: PathResult = {
            dot: buildDotPath(path),
            bracket: buildBracketPath(path),
            jsonPath: buildJsonPath(path),
            jsAccessor: buildJsAccessor(path),
            value,
            type: getType(value),
        };
        setSelectedPath(result);
        setSelectedPathStr(path);
        setJsonPathQuery(result.jsonPath);
    }, []);

    const queryMatches = useMemo(() => {
        if (parsedJson === null) return [];
        return evalJsonPath(parsedJson, jsonPathQuery);
    }, [parsedJson, jsonPathQuery]);

    const matchesJsonText = useMemo(() => JSON.stringify(queryMatches, null, indentSize), [queryMatches, indentSize]);

    const copyField = useCallback(async (label: string, text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedField(label);
        setTimeout(() => setCopiedField(null), 1500);
    }, []);

    // Collect all matching key paths for the search
    const searchResults = useMemo(() => {
        if (!searchTerm || !parsedJson) return [];
        const results: string[] = [];

        const walk = (val: unknown, path: string) => {
            if (typeof val !== 'object' || val === null) return;
            const keys = Array.isArray(val) ? (val as unknown[]).map((_, i) => String(i)) : Object.keys(val as object);
            for (const k of keys) {
                const childPath = Array.isArray(val) ? `${path}[${k}]` : (path ? `${path}.${k}` : k);
                if (k.toLowerCase().includes(searchTerm.toLowerCase())) {
                    results.push(childPath);
                }
                const child = Array.isArray(val) ? (val as unknown[])[Number(k)] : (val as Record<string, unknown>)[k];
                walk(child, childPath);
            }
        };
        walk(parsedJson, '');
        return results;
    }, [searchTerm, parsedJson]);

    const pathFields = selectedPath ? [
        { label: 'Dot Notation', value: selectedPath.dot },
        { label: 'Bracket Notation', value: selectedPath.bracket },
        { label: 'JSONPath', value: selectedPath.jsonPath },
        { label: 'JS Accessor', value: selectedPath.jsAccessor },
    ] : [];

    return (
        <div className="p-4 max-w-6xl mx-auto space-y-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center text-pink-600">
                    <MousePointer size={22} />
                </div>
                <div>
                    <h2 className="text-base font-bold text-slate-800">JSONPath Tester &amp; Path Finder</h2>
                    <p className="text-xs text-slate-500">Query JSON with JSONPath filters or click any tree node to inspect paths</p>
                </div>
            </div>

            {/* Live JSONPath Query Bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">JSONPath Expression</label>
                        <input
                            type="text"
                            value={jsonPathQuery}
                            onChange={(e) => setJsonPathQuery(e.target.value)}
                            placeholder="$.store.book[?(@.price < 10)].title"
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>
                    <div className="flex items-center gap-2 self-end">
                        <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5 text-xs">
                            <span className="px-2 text-slate-500 font-semibold">Indent</span>
                            {([2, 4] as const).map((sz) => (
                                <button key={sz} type="button" onClick={() => setIndentSize(sz)} className={`px-2 py-1 rounded-md font-bold cursor-pointer ${indentSize === sz ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}>
                                    {sz}
                                </button>
                            ))}
                        </div>
                        <button type="button" onClick={() => copyField('matches', matchesJsonText)} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
                            {copiedField === 'matches' ? 'Copied!' : `Copy (${queryMatches.length})`}
                        </button>
                    </div>
                </div>
                <p className="text-[11px] text-slate-400">
                    Supports <code className="font-mono">$ . .. * [n] [a:b] [&apos;key&apos;] [?(@.x &lt; 1)]</code> · <strong>{queryMatches.length}</strong> match{queryMatches.length === 1 ? '' : 'es'}
                </p>
                <pre className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 font-mono text-xs text-slate-800 max-h-40 overflow-auto">{matchesJsonText}</pre>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                {/* Left: Input */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col">
                    <label className="text-xs font-semibold text-slate-600 mb-2 block">Paste JSON</label>
                    <LineNumberedTextarea
                        value={input}
                        onChange={handleInputChange}
                        placeholder={'{\n  "store": {\n    "books": [\n      {"title": "Clean Code", "price": 450}\n    ]\n  }\n}'}
                        className="w-full h-80 border-none rounded-none focus:ring-0 resize-none"
                        containerClassName="flex-1 focus-within:ring-pink-500/20"
                        spellCheck={false}
                    />
                    {error && (
                        <div className="mt-2 bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700">
                            <span className="font-bold">Error: </span>{error}
                        </div>
                    )}
                </div>

                {/* Right: Tree */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                        <label className="text-xs font-semibold text-slate-600">Interactive Tree</label>
                        <div className="ml-auto relative flex-1 max-w-48">
                            <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                placeholder="Search keys..."
                                className="w-full pl-7 pr-2 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                            />
                        </div>
                    </div>

                    {searchTerm && searchResults.length > 0 && (
                        <div className="mb-2 text-[10px] text-pink-600 font-semibold">
                            {searchResults.length} match{searchResults.length > 1 ? 'es' : ''} found
                        </div>
                    )}

                    <div className="flex-1 overflow-auto border border-slate-200 rounded-lg p-2 bg-slate-50 min-h-[300px] max-h-[360px]">
                        {parsedJson !== null ? (
                            <TreeNode
                                keyName="(root)"
                                value={parsedJson}
                                path=""
                                depth={0}
                                onSelect={handleNodeSelect}
                                selectedPath={selectedPathStr}
                                searchTerm={searchTerm}
                            />
                        ) : (
                            <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                                Paste valid JSON to see the tree
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Path Results Panel */}
            {selectedPath && (
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                        <h4 className="text-xs font-bold text-slate-700">Path to Selected Value</h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${selectedPath.type === 'string' ? 'bg-green-100 text-green-700' :
                            selectedPath.type === 'number' ? 'bg-blue-100 text-blue-700' :
                                selectedPath.type === 'boolean' ? 'bg-orange-100 text-orange-700' :
                                    selectedPath.type === 'null' ? 'bg-slate-100 text-slate-500' :
                                        selectedPath.type === 'array' ? 'bg-purple-100 text-purple-700' :
                                            'bg-slate-100 text-slate-700'
                            }`}>
                            {selectedPath.type}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                        {pathFields.map(f => (
                            <div key={f.label} className="bg-slate-50 rounded-lg p-2.5 flex items-center gap-2">
                                <div className="flex-1 min-w-0">
                                    <div className="text-[10px] font-semibold text-slate-500 mb-0.5">{f.label}</div>
                                    <div className="font-mono text-xs text-slate-800 truncate">{f.value}</div>
                                </div>
                                <button
                                    onClick={() => copyField(f.label, f.value)}
                                    className="p-1.5 rounded-md hover:bg-slate-200 transition-colors flex-shrink-0"
                                    title={`Copy ${f.label}`}
                                >
                                    <Copy size={12} className={copiedField === f.label ? 'text-emerald-600' : 'text-slate-400'} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="bg-slate-50 rounded-lg p-2.5">
                        <div className="text-[10px] font-semibold text-slate-500 mb-0.5">Value Preview</div>
                        <div className={`font-mono text-xs break-all ${typeColor[selectedPath.type] || 'text-slate-700'}`}>
                            {typeof selectedPath.value === 'object'
                                ? JSON.stringify(selectedPath.value, null, 2).slice(0, 500)
                                : formatPreview(selectedPath.value)
                            }
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
