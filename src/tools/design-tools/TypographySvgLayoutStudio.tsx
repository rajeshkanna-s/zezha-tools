import React, { useState, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { Ruler, Download } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, downloadText, loadImageElement } from '../shared/download';

export type TypographySvgLayoutPreset =
  | 'type-scale' | 'font-pairing' | 'font-inspector' | 'svg-tools' | 'svg-optimizer'
  | 'svg-to-png' | 'svg-inspector' | 'spacing-calculator' | 'clamp-generator'
  | 'responsive-font-calculator' | 'px-to-rem' | 'viewport-calculator' | 'grid-calculator' | 'golden-ratio';

const TITLES: Record<TypographySvgLayoutPreset, string> = {
  'type-scale': 'Modular Type Scale Generator',
  'font-pairing': 'UI Font Pairing Explorer',
  'font-inspector': 'Font File Inspector (TTF/OTF/WOFF2)',
  'svg-tools': 'SVG Studio & Optimizer',
  'svg-optimizer': 'SVG Optimizer & Minifier',
  'svg-to-png': 'SVG to High-DPI PNG Converter',
  'svg-inspector': 'SVG Code & Path Inspector',
  'spacing-calculator': 'Design Spacing Scale Calculator',
  'clamp-generator': 'CSS clamp() Fluid Typography Generator',
  'responsive-font-calculator': 'Responsive Font Size Calculator',
  'px-to-rem': 'PX ↔ REM Converter',
  'viewport-calculator': 'VW / VH Viewport Unit Calculator',
  'grid-calculator': 'CSS Grid & Column Gutter Calculator',
  'golden-ratio': 'Golden Ratio (1.618) Proportion Calculator',
};

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">\n  <!-- Sample Badge -->\n  <rect width="120" height="120" rx="28" fill="#4f46e5"/>\n  <circle cx="60" cy="60" r="28" fill="#ffffff"/>\n</svg>`;

const FONT_PAIRINGS = [
  { name: 'Modern SaaS Clean', heading: 'Plus Jakarta Sans', body: 'Inter', mono: 'JetBrains Mono', mood: 'SaaS, Dashboards, Fintech' },
  { name: 'Editorial Authority', heading: 'Georgia', body: 'Inter', mono: 'monospace', mood: 'Docs, Blogs, Publications' },
  { name: 'Technical Product', heading: 'Space Grotesk', body: 'system-ui', mono: 'Fira Code', mood: 'DevTools, AI, Startup' },
  { name: 'Friendly Studio', heading: 'Poppins', body: 'Nunito', mono: 'monospace', mood: 'Consumer Apps, E-Commerce' },
];

export const TypographySvgLayoutStudio: React.FC<{ preset?: TypographySvgLayoutPreset }> = ({ preset = 'type-scale' }) => {
  const [basePx, setBasePx] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [minPx, setMinPx] = useState(18);
  const [maxPx, setMaxPx] = useState(48);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1280);
  const [pxInput, setPxInput] = useState(24);
  const [svgCode, setSvgCode] = useState(SAMPLE_SVG);
  const [pngScale, setPngScale] = useState(2);
  const [fontInfo, setFontInfo] = useState<{ name: string; size: number; loaded: boolean } | null>(null);

  const clampCss = useMemo(() => {
    const slope = (maxPx - minPx) / Math.max(1, maxVw - minVw);
    const intercept = minPx - slope * minVw;
    return `font-size: clamp(${(minPx / 16).toFixed(3)}rem, ${(intercept / 16).toFixed(3)}rem + ${(slope * 100).toFixed(3)}vw, ${(maxPx / 16).toFixed(3)}rem);`;
  }, [minPx, maxPx, minVw, maxVw]);

  const optimizedSvg = useMemo(() => {
    const clean = DOMPurify.sanitize(svgCode, { USE_PROFILES: { svg: true } });
    return clean.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
  }, [svgCode]);

  const convertSvgToPng = async () => {
    const blob = new Blob([optimizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const u = URL.createObjectURL(blob);
    try {
      const img = await loadImageElement(u);
      const cv = document.createElement('canvas');
      cv.width = (img.naturalWidth || 256) * pngScale;
      cv.height = (img.naturalHeight || 256) * pngScale;
      cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
      downloadBlob(await canvasToBlob(cv, 'image/png'), 'icon.png');
    } finally {
      URL.revokeObjectURL(u);
    }
  };

  const inspectFont = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const buf = await f.arrayBuffer();
    const face = new FontFace('PreviewFont', buf);
    await face.load();
    document.fonts.add(face);
    setFontInfo({ name: f.name, size: f.size, loaded: true });
  };

  const isSvg = ['svg-tools', 'svg-optimizer', 'svg-to-png', 'svg-inspector'].includes(preset);

  return (
    <ToolShell title={TITLES[preset]} subtitle="Design tokens, fluid CSS math & clean SVG utilities" icon={Ruler} gradient="from-violet-500 to-indigo-600 shadow-violet-200">
      {isSvg ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
            <span className="text-xs font-bold text-slate-600">SVG Markup</span>
            <textarea value={svgCode} onChange={(e) => setSvgCode(e.target.value)} rows={10} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
            <div className="flex flex-wrap gap-2 items-center">
              <CopyBtn text={optimizedSvg} label="Copy Optimized SVG" />
              <button onClick={() => downloadText(optimizedSvg, 'optimized.svg', 'image/svg+xml')} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold">Download SVG</button>
              <select value={pngScale} onChange={(e) => setPngScale(Number(e.target.value))} className="px-2 py-1.5 border border-slate-200 rounded-xl text-xs bg-white">
                <option value={1}>1x PNG</option><option value={2}>2x PNG</option><option value={4}>4x PNG</option>
              </select>
              <button onClick={convertSvgToPng} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                <Download size={13} /> Export PNG
              </button>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col items-center justify-center bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:14px_14px]">
            <div dangerouslySetInnerHTML={{ __html: optimizedSvg }} />
            <p className="text-[11px] text-slate-400 mt-3">Raw: {svgCode.length} B → Optimized: {optimizedSvg.length} B</p>
          </div>
        </div>
      ) : preset === 'font-inspector' ? (
        <div className="space-y-4">
          <FileDropArea accept=".ttf,.otf,.woff,.woff2" onFiles={inspectFont} title="Drop a font file (.ttf, .otf, .woff2)" badges={['TTF', 'OTF', 'WOFF2']} />
          {fontInfo && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <p className="text-xs font-bold text-slate-500">{fontInfo.name} · {(fontInfo.size / 1024).toFixed(1)} KB</p>
              <p style={{ fontFamily: 'PreviewFont' }} className="text-3xl text-slate-900">The quick brown fox jumps over the lazy dog 0123456789</p>
            </div>
          )}
        </div>
      ) : (preset === 'clamp-generator' || preset === 'responsive-font-calculator') ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold text-slate-600">
            <label>Min Size (px)<input type="number" value={minPx} onChange={(e) => setMinPx(Number(e.target.value) || 12)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Max Size (px)<input type="number" value={maxPx} onChange={(e) => setMaxPx(Number(e.target.value) || 48)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Min Viewport (px)<input type="number" value={minVw} onChange={(e) => setMinVw(Number(e.target.value) || 375)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Max Viewport (px)<input type="number" value={maxVw} onChange={(e) => setMaxVw(Number(e.target.value) || 1280)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 flex items-center justify-between gap-2">
            <code className="text-xs font-mono font-bold text-indigo-800">{clampCss}</code>
            <CopyBtn text={clampCss} />
          </div>
        </div>
      ) : preset === 'font-pairing' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FONT_PAIRINGS.map((p) => {
            const css = `--font-heading: '${p.heading}', sans-serif;\n--font-body: '${p.body}', sans-serif;\n--font-mono: '${p.mono}', monospace;`;
            return (
              <div key={p.name} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600">{p.name}</h3>
                    <p className="text-[11px] text-slate-400">{p.mood}</p>
                  </div>
                  <CopyBtn text={css} label="Copy CSS" />
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 space-y-1">
                  <p style={{ fontFamily: `${p.heading}, sans-serif` }} className="text-xl font-extrabold text-slate-900">Heading: {p.heading}</p>
                  <p style={{ fontFamily: `${p.body}, sans-serif` }} className="text-xs text-slate-600 leading-relaxed">Body text in {p.body} — fast, readable hierarchy with clear visual rhythm.</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : preset === 'golden-ratio' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <label className="text-xs font-semibold text-slate-600 block">
            Total Width / Dimension (px)
            <input type="number" value={maxVw} onChange={(e) => setMaxVw(Math.max(10, Number(e.target.value) || 1000))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-indigo-50"><strong>Larger (φ ≈ 61.8%):</strong> {(maxVw / 1.618034).toFixed(1)} px</div>
            <div className="p-3.5 rounded-xl bg-slate-50"><strong>Smaller (38.2%):</strong> {(maxVw - maxVw / 1.618034).toFixed(1)} px</div>
            <div className="p-3.5 rounded-xl bg-slate-50"><strong>Next × φ:</strong> {(maxVw * 1.618034).toFixed(1)} px</div>
          </div>
        </div>
      ) : (preset === 'spacing-calculator' || preset === 'grid-calculator') ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-600">
            <label>Columns<input type="number" min={1} max={24} value={minPx} onChange={(e) => setMinPx(Math.max(1, Number(e.target.value) || 12))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Gutter / Gap (px)<input type="number" min={0} max={96} value={pxInput} onChange={(e) => setPxInput(Math.max(0, Number(e.target.value) || 24))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Container Max (px)<input type="number" min={320} max={2560} value={maxVw} onChange={(e) => setMaxVw(Math.max(320, Number(e.target.value) || 1280))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 flex items-center justify-between gap-2 text-xs">
            <code className="font-mono font-bold text-indigo-800">grid-template-columns: repeat({minPx}, minmax(0, 1fr)); gap: {pxInput}px; /* Col width ≈ {((maxVw - Math.max(0, minPx - 1) * pxInput) / minPx).toFixed(1)}px */</code>
            <CopyBtn text={`grid-template-columns: repeat(${minPx}, minmax(0, 1fr)); gap: ${pxInput}px;`} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[1, 2, 3, 4, 6, 8, 12, 16].map((unit) => (
              <div key={unit} className="p-2.5 rounded-xl bg-slate-50 flex justify-between font-mono">
                <span className="font-bold text-slate-700">{unit * 4}px</span>
                <span className="text-slate-500">{((unit * 4) / basePx).toFixed(2)}rem</span>
              </div>
            ))}
          </div>
        </div>
      ) : preset === 'viewport-calculator' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-600">
            <label>Element Size (px)<input type="number" value={pxInput} onChange={(e) => setPxInput(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Viewport Width (px)<input type="number" value={maxVw} onChange={(e) => setMaxVw(Math.max(1, Number(e.target.value) || 1280))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Viewport Height (px)<input type="number" value={minVw} onChange={(e) => setMinVw(Math.max(1, Number(e.target.value) || 800))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-indigo-50 font-bold text-indigo-900">{pxInput}px = {((pxInput / maxVw) * 100).toFixed(3)}vw</div>
            <div className="p-3.5 rounded-xl bg-slate-50 font-bold text-slate-800">{pxInput}px = {((pxInput / minVw) * 100).toFixed(3)}vh</div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-600">
            <label>Root Base (px)<input type="number" value={basePx} onChange={(e) => setBasePx(Math.max(8, Number(e.target.value) || 16))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Scale Ratio<select value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"><option value={1.125}>1.125 Major Second</option><option value={1.25}>1.25 Major Third</option><option value={1.333}>1.333 Perfect Fourth</option><option value={1.5}>1.5 Perfect Fifth</option><option value={1.618}>1.618 Golden Ratio</option></select></label>
            <label>PX Input ({(pxInput / basePx).toFixed(3)} rem)<input type="number" value={pxInput} onChange={(e) => setPxInput(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
          </div>
          <div className="space-y-2">
            {[0, 1, 2, 3, 4, 5].map((step) => {
              const size = Math.round(basePx * Math.pow(ratio, step) * 100) / 100;
              return (
                <div key={step} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                  <span style={{ fontSize: Math.min(44, size) }} className="font-bold text-slate-800 leading-tight">{preset === 'px-to-rem' ? `${size}px` : `Heading Step ${step}`}</span>
                  <span className="text-xs font-mono text-slate-500">{size}px / {(size / basePx).toFixed(3)}rem</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
