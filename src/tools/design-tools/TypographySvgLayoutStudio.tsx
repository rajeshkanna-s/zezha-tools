import React, { useState, useMemo, useEffect } from 'react';
import DOMPurify from 'dompurify';
import { Ruler, Download } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, downloadText, loadImageElement } from '../shared/download';
import {
  CalcHero,
  CalcStatCard,
  CalcInput,
  CalcPresetPills,
  CalcSplitBar,
  CalcFormulaCard,
  CalcTable,
  fmtNum,
} from '../shared/CalcUI';

export type TypographySvgLayoutPreset =
  | 'type-scale' | 'font-pairing' | 'font-inspector' | 'svg-tools' | 'svg-optimizer'
  | 'svg-to-png' | 'svg-inspector' | 'spacing-calculator' | 'clamp-generator'
  | 'responsive-font-calculator' | 'px-to-rem' | 'viewport-calculator' | 'grid-calculator' | 'golden-ratio';

const TITLES: Record<TypographySvgLayoutPreset, { title: string; subtitle: string }> = {
  'type-scale': { title: 'Modular Type Scale Generator', subtitle: 'Generate harmonious typographic scales with live specimen previews & copyable rem tokens' },
  'font-pairing': { title: 'UI Font Pairing Explorer', subtitle: 'Curated heading, body & monospace font stacks with ready-to-paste CSS variables' },
  'font-inspector': { title: 'Font File Inspector (TTF/OTF/WOFF2)', subtitle: 'Load local font files privately and preview specimen weights & glyphs' },
  'svg-tools': { title: 'SVG Studio & Optimizer', subtitle: 'Sanitize, minify, inspect & export SVG icons to high-DPI PNG locally' },
  'svg-optimizer': { title: 'SVG Optimizer & Minifier', subtitle: 'Strip comments and redundant whitespace from SVG markup with live preview' },
  'svg-to-png': { title: 'SVG to High-DPI PNG Converter', subtitle: 'Rasterize vector SVG code to crisp 1×, 2×, or 4× PNG files in your browser' },
  'svg-inspector': { title: 'SVG Code & Path Inspector', subtitle: 'Inspect SVG byte savings, rendered preview & clean markup' },
  'spacing-calculator': { title: 'Design Spacing Scale Calculator', subtitle: 'Build consistent 4px / 8px spacing systems with px, rem & CSS custom properties' },
  'clamp-generator': { title: 'CSS clamp() Fluid Typography Generator', subtitle: 'Calculate smooth fluid font-size clamp() rules with live viewport preview table' },
  'responsive-font-calculator': { title: 'Responsive Font Size Calculator', subtitle: 'Interpolate responsive typography seamlessly from mobile to desktop screens' },
  'px-to-rem': { title: 'PX ⇄ REM / EM Converter', subtitle: 'Convert pixels to rem and em accurately with customizable root base size' },
  'viewport-calculator': { title: 'VW / VH Viewport Unit Calculator', subtitle: 'Convert pixel dimensions to vw, vh, vmin, and vmax across device presets' },
  'grid-calculator': { title: 'CSS Grid & Column Gutter Calculator', subtitle: 'Calculate column widths, gutters, and CSS Grid templates with live column preview' },
  'golden-ratio': { title: 'Golden Ratio (φ = 1.618) Calculator', subtitle: 'Split any dimension into golden proportions with visual preview & harmonic φ scale' },
};

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">\n  <!-- Sample Badge -->\n  <rect width="120" height="120" rx="28" fill="#4f46e5"/>\n  <circle cx="60" cy="60" r="28" fill="#ffffff"/>\n</svg>`;

const FONT_PAIRINGS = [
  { name: 'Modern SaaS Clean', heading: 'Plus Jakarta Sans', body: 'Inter', mono: 'JetBrains Mono', mood: 'SaaS, Dashboards, Fintech' },
  { name: 'Editorial Authority', heading: 'Georgia', body: 'Inter', mono: 'monospace', mood: 'Docs, Blogs, Publications' },
  { name: 'Technical Product', heading: 'Space Grotesk', body: 'system-ui', mono: 'Fira Code', mood: 'DevTools, AI, Startup' },
  { name: 'Friendly Studio', heading: 'Poppins', body: 'Nunito', mono: 'monospace', mood: 'Consumer Apps, E-Commerce' },
];

const PHI = 1.61803398875;

export const TypographySvgLayoutStudio: React.FC<{ preset?: TypographySvgLayoutPreset }> = ({ preset = 'type-scale' }) => {
  const [basePx, setBasePx] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [minPx, setMinPx] = useState(18);
  const [maxPx, setMaxPx] = useState(48);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1280);
  const [vpHeight, setVpHeight] = useState(900);
  const [gridCols, setGridCols] = useState(12);
  const [gridGap, setGridGap] = useState(24);
  const [gridMaxW, setGridMaxW] = useState(1280);
  const [goldenDim, setGoldenDim] = useState(1200);
  const [pxInput, setPxInput] = useState(24);
  const [remMode, setRemMode] = useState<'px2rem' | 'rem2px'>('px2rem');
  const [remInput, setRemInput] = useState(1.5);
  const [previewVw, setPreviewVw] = useState(768);
  const [svgCode, setSvgCode] = useState(SAMPLE_SVG);
  const [pngScale, setPngScale] = useState(2);
  const [fontInfo, setFontInfo] = useState<{ name: string; size: number; loaded: boolean } | null>(null);

  useEffect(() => {
    if (preset === 'grid-calculator' || preset === 'spacing-calculator') {
      setGridCols(12);
      setGridGap(24);
      setGridMaxW(1280);
    } else if (preset === 'viewport-calculator') {
      setPxInput(320);
      setMaxVw(1440);
      setVpHeight(900);
    } else if (preset === 'golden-ratio') {
      setGoldenDim(1200);
    } else if (preset === 'clamp-generator' || preset === 'responsive-font-calculator') {
      setMinPx(18);
      setMaxPx(48);
      setMinVw(375);
      setMaxVw(1280);
      setPreviewVw(768);
    }
  }, [preset]);

  const clampData = useMemo(() => {
    const spanVw = Math.max(1, maxVw - minVw);
    const slope = (maxPx - minPx) / spanVw;
    const intercept = minPx - slope * minVw;
    const minRem = (minPx / basePx).toFixed(3);
    const maxRem = (maxPx / basePx).toFixed(3);
    const intRem = (intercept / basePx).toFixed(3);
    const slopeVw = (slope * 100).toFixed(3);
    const preferred = `${intRem}rem + ${slopeVw}vw`;
    const css = `font-size: clamp(${minRem}rem, ${preferred}, ${maxRem}rem);`;
    const evalAt = (vw: number) => Math.min(Math.max(minPx, maxPx), Math.max(Math.min(minPx, maxPx), intercept + slope * vw));
    return { css, evalAt, slopeVw };
  }, [minPx, maxPx, minVw, maxVw, basePx]);

  const optimizedSvg = useMemo(() => {
    const clean = DOMPurify.sanitize(svgCode, {
      USE_PROFILES: { svg: true, svgFilters: true },
      FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'use'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
    });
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
  const cfg = TITLES[preset];

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Ruler}
      gradient="from-violet-500 to-indigo-600 shadow-violet-200"
      maxWidth="max-w-4xl"
    >
      {isSvg ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
            <span className="text-xs font-bold text-slate-600">SVG Markup</span>
            <textarea value={svgCode} onChange={(e) => setSvgCode(e.target.value)} rows={10} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
            <div className="flex flex-wrap gap-2 items-center">
              <CopyBtn text={optimizedSvg} label="Copy Optimized SVG" />
              <button type="button" onClick={() => downloadText(optimizedSvg, 'optimized.svg', 'image/svg+xml')} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">Download SVG</button>
              <select value={pngScale} onChange={(e) => setPngScale(Number(e.target.value))} className="px-2 py-1.5 border border-slate-200 rounded-xl text-xs bg-white">
                <option value={1}>1x PNG</option><option value={2}>2x PNG</option><option value={4}>4x PNG</option>
              </select>
              <button type="button" onClick={convertSvgToPng} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer">
                <Download size={13} /> Export PNG
              </button>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col items-center justify-center bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:14px_14px]">
            <div dangerouslySetInnerHTML={{ __html: optimizedSvg }} />
            <p className="text-[11px] text-slate-500 mt-3 font-semibold">
              Raw: {svgCode.length} B → Optimized: {optimizedSvg.length} B ({svgCode.length > 0 ? Math.max(0, Math.round(((svgCode.length - optimizedSvg.length) / svgCode.length) * 100)) : 0}% saved)
            </p>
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
      ) : (preset === 'clamp-generator' || preset === 'responsive-font-calculator') ? (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <CalcPresetPills
              label="Presets"
              options={[
                { label: 'Hero H1 (28→56px)', active: minPx === 28 && maxPx === 56, onClick: () => { setMinPx(28); setMaxPx(56); } },
                { label: 'Section H2 (20→36px)', active: minPx === 20 && maxPx === 36, onClick: () => { setMinPx(20); setMaxPx(36); } },
                { label: 'Body (15→18px)', active: minPx === 15 && maxPx === 18, onClick: () => { setMinPx(15); setMaxPx(18); } },
              ]}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <CalcInput label="Min Font Size" value={minPx} onChange={(v) => setMinPx(Math.max(8, v))} suffix="px" min={8} max={120} />
              <CalcInput label="Max Font Size" value={maxPx} onChange={(v) => setMaxPx(Math.max(8, v))} suffix="px" min={8} max={160} />
              <CalcInput label="Min Viewport" value={minVw} onChange={(v) => setMinVw(Math.max(200, v))} suffix="px" min={240} max={1600} />
              <CalcInput label="Max Viewport" value={maxVw} onChange={(v) => setMaxVw(Math.max(320, v))} suffix="px" min={360} max={2560} />
            </div>
          </div>

          <CalcHero
            label="Generated CSS clamp() Rule"
            value={clampData.css}
            badge={`Slope ${clampData.slopeVw}vw`}
            sublabel={`Scales smoothly from ${minPx}px (@${minVw}px) to ${maxPx}px (@${maxVw}px) with root ${basePx}px`}
            tone="violet"
            copyText={clampData.css}
          />

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Live Viewport Simulator ({previewVw}px)</span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black tabular-nums">
                Computed: {clampData.evalAt(previewVw).toFixed(1)}px
              </span>
            </div>
            <input type="range" min={320} max={1600} value={previewVw} onChange={(e) => setPreviewVw(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden">
              <p style={{ fontSize: `${clampData.evalAt(previewVw)}px` }} className="font-black text-slate-900 leading-tight truncate">
                Fluid Responsive Heading
              </p>
            </div>
          </div>

          <CalcTable
            title="Computed Font Size Across Common Breakpoints"
            headers={['Breakpoint', 'Viewport', 'Computed Size (px)', 'Computed Size (rem)']}
            rows={[
              ['Mobile S', '375px', `${clampData.evalAt(375).toFixed(1)}px`, `${(clampData.evalAt(375) / basePx).toFixed(3)}rem`],
              ['Mobile L / sm', '640px', `${clampData.evalAt(640).toFixed(1)}px`, `${(clampData.evalAt(640) / basePx).toFixed(3)}rem`],
              ['Tablet / md', '768px', `${clampData.evalAt(768).toFixed(1)}px`, `${(clampData.evalAt(768) / basePx).toFixed(3)}rem`],
              ['Laptop / lg', '1024px', `${clampData.evalAt(1024).toFixed(1)}px`, `${(clampData.evalAt(1024) / basePx).toFixed(3)}rem`],
              ['Desktop / xl', '1280px', `${clampData.evalAt(1280).toFixed(1)}px`, `${(clampData.evalAt(1280) / basePx).toFixed(3)}rem`],
              ['Wide / 2xl', '1536px', `${clampData.evalAt(1536).toFixed(1)}px`, `${(clampData.evalAt(1536) / basePx).toFixed(3)}rem`],
            ]}
          />
        </div>
      ) : preset === 'golden-ratio' ? (() => {
        const major = goldenDim / PHI;
        const minor = goldenDim - major;
        const nextUp = goldenDim * PHI;
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <CalcPresetPills
                label="Quick Dimension"
                options={[320, 640, 1000, 1200, 1440, 1920].map((v) => ({ label: `${v}px`, active: goldenDim === v, onClick: () => setGoldenDim(v) }))}
              />
              <CalcInput label="Total Width / Dimension" value={goldenDim} onChange={(v) => setGoldenDim(Math.max(10, v))} suffix="px" min={100} max={2560} slider />
            </div>

            <CalcHero
              label="Golden Section Split (φ = 1.618034)"
              value={`${major.toFixed(1)}px  +  ${minor.toFixed(1)}px`}
              badge="61.8% / 38.2%"
              sublabel={`Major section (${major.toFixed(1)}px) ÷ Minor section (${minor.toFixed(1)}px) = 1.618`}
              tone="amber"
              copyText={`Total: ${goldenDim}px | Major (61.8%): ${major.toFixed(1)}px | Minor (38.2%): ${minor.toFixed(1)}px | Next (×φ): ${nextUp.toFixed(1)}px`}
              secondary={[
                { label: 'Major (61.8%)', value: `${major.toFixed(1)} px` },
                { label: 'Minor (38.2%)', value: `${minor.toFixed(1)} px` },
                { label: 'Scaled Up (× φ)', value: `${nextUp.toFixed(1)} px` },
              ]}
            />

            <CalcSplitBar
              title="Visual Golden Ratio Proportion"
              segments={[
                { label: 'Major Section (a)', value: major, display: `${major.toFixed(1)}px`, color: 'bg-amber-500' },
                { label: 'Minor Section (b)', value: minor, display: `${minor.toFixed(1)}px`, color: 'bg-indigo-600' },
              ]}
            />

            <CalcTable
              title="Harmonic Golden Scale (φ Powers)"
              headers={['Step', 'Factor', 'Dimension (px)', 'Dimension (rem)']}
              rows={[-2, -1, 0, 1, 2].map((p) => {
                const val = goldenDim * Math.pow(PHI, p);
                return [p === 0 ? 'Base (1×)' : p > 0 ? `× φ^${p}` : `÷ φ^${Math.abs(p)}`, `${Math.pow(PHI, p).toFixed(3)}×`, `${val.toFixed(1)} px`, `${(val / basePx).toFixed(2)} rem`];
              })}
            />
          </div>
        );
      })() : (preset === 'spacing-calculator' || preset === 'grid-calculator') ? (() => {
        const cols = Math.max(1, Math.min(24, Math.round(gridCols)));
        const gap = Math.max(0, gridGap);
        const container = Math.max(320, gridMaxW);
        const totalGap = Math.max(0, cols - 1) * gap;
        const colW = Math.max(0, (container - totalGap) / cols);
        const cssRule = `display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: ${gap}px; max-width: ${container}px;`;

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <CalcPresetPills
                label="Layout Presets"
                options={[
                  { label: '12-Col Desktop', active: cols === 12 && container === 1280, onClick: () => { setGridCols(12); setGridGap(24); setGridMaxW(1280); } },
                  { label: '8-Col Tablet', active: cols === 8 && container === 768, onClick: () => { setGridCols(8); setGridGap(16); setGridMaxW(768); } },
                  { label: '4-Col Mobile', active: cols === 4 && container === 390, onClick: () => { setGridCols(4); setGridGap(16); setGridMaxW(390); } },
                ]}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CalcInput label="Columns" value={cols} onChange={(v) => setGridCols(Math.max(1, Math.min(24, Math.round(v))))} suffix="cols" min={1} max={24} slider />
                <CalcInput label="Gutter / Gap" value={gap} onChange={(v) => setGridGap(Math.max(0, v))} suffix="px" min={0} max={64} step={4} slider />
                <CalcInput label="Container Max Width" value={container} onChange={(v) => setGridMaxW(Math.max(320, v))} suffix="px" min={320} max={1920} step={16} slider />
              </div>
            </div>

            <CalcHero
              label="Single Column Width"
              value={`${colW.toFixed(1)} px`}
              badge={`${cols} Columns · ${gap}px Gap`}
              sublabel={cssRule}
              tone="indigo"
              copyText={cssRule}
              secondary={[
                { label: 'Total Gutter Space', value: `${fmtNum(totalGap, 0)} px` },
                { label: 'Content Area', value: `${fmtNum(container - totalGap, 0)} px` },
                { label: '2-Column Span', value: `${(colW * 2 + gap).toFixed(1)} px` },
              ]}
            />

            <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Live Column Grid Preview</span>
              <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${Math.min(cols, 16)}, minmax(0, 1fr))`, gap: `${Math.min(12, Math.max(2, gap / 3))}px` }}>
                {Array.from({ length: Math.min(cols, 16) }, (_, i) => (
                  <div key={i} className="rounded-lg bg-indigo-100 border border-indigo-200 flex items-center justify-center text-[10px] font-bold text-indigo-700">
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[1, 2, 3, 4, 6, 8, 12, 16].map((unit) => {
                const px = unit * 4;
                const rem = `${(px / basePx).toFixed(2)}rem`;
                return <CalcStatCard key={unit} label={`Space-${unit} (${unit * 4}px)`} value={rem} hint={`${px}px · ${px / 8}× 8px grid`} copyText={rem} />;
              })}
            </div>
          </div>
        );
      })() : preset === 'viewport-calculator' ? (() => {
        const vw = (pxInput / Math.max(1, maxVw)) * 100;
        const vh = (pxInput / Math.max(1, vpHeight)) * 100;
        const vmin = (pxInput / Math.max(1, Math.min(maxVw, vpHeight))) * 100;
        const vmax = (pxInput / Math.max(1, Math.max(maxVw, vpHeight))) * 100;

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <CalcPresetPills
                label="Device Viewport"
                options={[
                  { label: 'Mobile (390×844)', active: maxVw === 390 && vpHeight === 844, onClick: () => { setMaxVw(390); setVpHeight(844); } },
                  { label: 'Tablet (768×1024)', active: maxVw === 768 && vpHeight === 1024, onClick: () => { setMaxVw(768); setVpHeight(1024); } },
                  { label: 'Laptop (1366×768)', active: maxVw === 1366 && vpHeight === 768, onClick: () => { setMaxVw(1366); setVpHeight(768); } },
                  { label: 'Desktop (1440×900)', active: maxVw === 1440 && vpHeight === 900, onClick: () => { setMaxVw(1440); setVpHeight(900); } },
                  { label: 'FHD (1920×1080)', active: maxVw === 1920 && vpHeight === 1080, onClick: () => { setMaxVw(1920); setVpHeight(1080); } },
                ]}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CalcInput label="Element Size" value={pxInput} onChange={setPxInput} suffix="px" min={0} />
                <CalcInput label="Viewport Width" value={maxVw} onChange={(v) => setMaxVw(Math.max(1, v))} suffix="px" min={200} />
                <CalcInput label="Viewport Height" value={vpHeight} onChange={(v) => setVpHeight(Math.max(1, v))} suffix="px" min={200} />
              </div>
            </div>

            <CalcHero
              label={`${pxInput}px in Viewport Units (${maxVw} × ${vpHeight})`}
              value={`${vw.toFixed(3)}vw  ·  ${vh.toFixed(3)}vh`}
              badge={`${vmin.toFixed(2)}vmin`}
              tone="indigo"
              copyText={`width: ${vw.toFixed(3)}vw; height: ${vh.toFixed(3)}vh;`}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <CalcStatCard label="Viewport Width (vw)" value={`${vw.toFixed(3)}vw`} tone="indigo" copyText={`${vw.toFixed(3)}vw`} />
              <CalcStatCard label="Viewport Height (vh)" value={`${vh.toFixed(3)}vh`} tone="sky" copyText={`${vh.toFixed(3)}vh`} />
              <CalcStatCard label="Viewport Min (vmin)" value={`${vmin.toFixed(3)}vmin`} tone="violet" copyText={`${vmin.toFixed(3)}vmin`} />
              <CalcStatCard label="Viewport Max (vmax)" value={`${vmax.toFixed(3)}vmax`} tone="emerald" copyText={`${vmax.toFixed(3)}vmax`} />
            </div>

            <CalcFormulaCard formula="vw = (Element px ÷ Viewport Width) × 100  |  vh = (Element px ÷ Viewport Height) × 100" />
          </div>
        );
      })() : (() => {
        const activePx = remMode === 'px2rem' ? pxInput : remInput * basePx;
        const activeRem = remMode === 'px2rem' ? pxInput / basePx : remInput;

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CalcPresetPills
                  label="Root Base"
                  options={[14, 16, 18, 20].map((b) => ({ label: `${b}px`, active: basePx === b, onClick: () => setBasePx(b) }))}
                />
                {preset === 'px-to-rem' && (
                  <CalcPresetPills
                    options={[
                      { label: 'PX → REM', active: remMode === 'px2rem', onClick: () => setRemMode('px2rem') },
                      { label: 'REM → PX', active: remMode === 'rem2px', onClick: () => setRemMode('rem2px') },
                    ]}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CalcInput label="Root Base Size" value={basePx} onChange={(v) => setBasePx(Math.max(8, v))} suffix="px" min={8} max={32} />
                {preset === 'px-to-rem' ? (
                  remMode === 'px2rem' ? (
                    <CalcInput label="Pixels Input" value={pxInput} onChange={setPxInput} suffix="px" min={0} />
                  ) : (
                    <CalcInput label="REM Input" value={remInput} onChange={setRemInput} suffix="rem" step={0.125} min={0} />
                  )
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">Modular Scale Ratio</label>
                    <select value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900">
                      <option value={1.125}>1.125 — Major Second</option>
                      <option value={1.2}>1.200 — Minor Third</option>
                      <option value={1.25}>1.250 — Major Third</option>
                      <option value={1.333}>1.333 — Perfect Fourth</option>
                      <option value={1.5}>1.500 — Perfect Fifth</option>
                      <option value={1.618}>1.618 — Golden Ratio</option>
                    </select>
                  </div>
                )}
                <div className="flex flex-col justify-end">
                  <CalcStatCard
                    label={remMode === 'px2rem' ? 'Converted REM' : 'Converted PX'}
                    value={remMode === 'px2rem' ? `${activeRem.toFixed(4)}rem` : `${activePx.toFixed(2)}px`}
                    tone="indigo"
                    copyText={remMode === 'px2rem' ? `${Number(activeRem.toFixed(4))}rem` : `${Number(activePx.toFixed(2))}px`}
                  />
                </div>
              </div>
            </div>

            {preset === 'px-to-rem' && (
              <CalcHero
                label="Bidirectional CSS Unit Conversion"
                value={`${Number(activePx.toFixed(2))}px  =  ${Number(activeRem.toFixed(4))}rem`}
                badge={`Root ${basePx}px`}
                sublabel={`Equivalent in points: ${(activePx * 0.75).toFixed(2)}pt · Equivalent in em (at base): ${Number(activeRem.toFixed(4))}em`}
                tone="indigo"
                copyText={remMode === 'px2rem' ? `${Number(activeRem.toFixed(4))}rem` : `${Number(activePx.toFixed(2))}px`}
              />
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-2.5">
              <div className="text-xs font-bold text-slate-700 mb-1">
                {preset === 'px-to-rem' ? `Common PX → REM Reference (Base ${basePx}px)` : `Modular Type Scale Specimen (×${ratio})`}
              </div>
              {(preset === 'px-to-rem' ? [12, 14, 16, 18, 20, 24, 30, 36, 48] : [0, 1, 2, 3, 4, 5]).map((item, idx) => {
                const size = preset === 'px-to-rem' ? item : Math.round(basePx * Math.pow(ratio, item) * 100) / 100;
                const remStr = `${Number((size / basePx).toFixed(3))}rem`;
                return (
                  <div key={idx} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span style={{ fontSize: Math.min(40, Math.max(12, size)) }} className="font-bold text-slate-800 leading-tight truncate">
                      {preset === 'px-to-rem' ? `${size}px Text Sample` : `Heading Step ${item}`}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono font-bold text-slate-600">{size}px / {remStr}</span>
                      <CopyBtn text={remStr} label="" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </ToolShell>
  );
};
