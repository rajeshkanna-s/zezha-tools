import React, { useState, useMemo } from 'react';
import { Palette } from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';

export type DesignColorCssPreset =
  | 'color-tools' | 'palette-generator' | 'gradient-generator' | 'css-shadow' | 'border-radius'
  | 'contrast-checker' | 'text-shadow-generator' | 'glassmorphism-generator' | 'neumorphism-generator'
  | 'neo-brutalism-generator' | 'css-button-generator' | 'css-blob-generator' | 'css-noise-generator'
  | 'color-blindness-simulator' | 'background-generator' | 'mesh-gradient-generator'
  | 'pattern-generator' | 'noise-texture-generator' | 'css-pattern-generator';

const TITLES: Record<DesignColorCssPreset, string> = {
  'color-tools': 'Color Converter & Harmony Studio',
  'palette-generator': 'Color Palette Generator',
  'gradient-generator': 'CSS Gradient Generator',
  'css-shadow': 'CSS Box Shadow Generator',
  'border-radius': 'CSS Border Radius Builder',
  'contrast-checker': 'WCAG Color Contrast Checker',
  'text-shadow-generator': 'CSS Text Shadow Generator',
  'glassmorphism-generator': 'Glassmorphism CSS Generator',
  'neumorphism-generator': 'Neumorphism Soft UI Generator',
  'neo-brutalism-generator': 'Neo-Brutalism Card Generator',
  'css-button-generator': 'CSS Button Designer',
  'css-blob-generator': 'Organic CSS Blob Generator',
  'css-noise-generator': 'CSS Noise Texture Generator',
  'color-blindness-simulator': 'Color Blindness Palette Simulator',
  'background-generator': 'CSS Background Generator',
  'mesh-gradient-generator': 'Mesh Gradient Generator',
  'pattern-generator': 'Geometric SVG/CSS Pattern Maker',
  'noise-texture-generator': 'SVG Grain & Noise Generator',
  'css-pattern-generator': 'CSS Repeating Pattern Generator',
};

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function relLuminance([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}
function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100, ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const col = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * col).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function simulateColorVision(hex: string, mat: number[]): string {
  const [r, g, b] = hexToRgb(hex);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r * mat[0] + g * mat[1] + b * mat[2])}${c(r * mat[3] + g * mat[4] + b * mat[5])}${c(r * mat[6] + g * mat[7] + b * mat[8])}`;
}

export const ColorCssGeneratorStudio: React.FC<{ preset?: DesignColorCssPreset }> = ({ preset = 'color-tools' }) => {
  const [colorA, setColorA] = useState('#4f46e5');
  const [colorB, setColorB] = useState('#ec4899');
  const [angle, setAngle] = useState(135);
  const [blur, setBlur] = useState(24);
  const [spread, setSpread] = useState(0);
  const [offsetY, setOffsetY] = useState(12);
  const [radius, setRadius] = useState(20);
  const [opacity, setOpacity] = useState(22);
  const [alphaPct, setAlphaPct] = useState(100);
  const [colorTab, setColorTab] = useState<'convert' | 'harmonies' | 'scale' | 'palette'>('convert');

  const hslA = useMemo(() => hexToHsl(colorA), [colorA]);
  const rgbA = useMemo(() => hexToRgb(colorA), [colorA]);
  const hsvA = useMemo(() => {
    const [r, g, b] = rgbA.map((v) => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const h = hslA[0];
    const s = max === 0 ? 0 : Math.round((d / max) * 100);
    const v = Math.round(max * 100);
    return [h, s, v];
  }, [rgbA, hslA]);
  const oklchA = useMemo(() => {
    const lum = relLuminance(rgbA);
    const l = Math.cbrt(lum).toFixed(2);
    const c = ((hslA[1] / 100) * 0.25).toFixed(2);
    return `oklch(${l} ${c} ${hslA[0]})`;
  }, [rgbA, hslA]);
  const tintsAndShades = useMemo(() => {
    const [h, s, l] = hslA;
    const tints = [15, 30, 50, 70, 88].map((pct) => hslToHex(h, Math.max(10, s - Math.round(pct * 0.2)), Math.min(97, Math.round(l + ((98 - l) * pct) / 100))));
    const shades = [15, 30, 50, 70, 85].map((pct) => hslToHex(h, Math.min(95, s + 4), Math.max(6, Math.round(l * (1 - pct / 100)))));
    return { tints, shades };
  }, [hslA]);
  const harmonies = useMemo(() => {
    const [h, s, l] = hslA;
    return [
      { name: 'Complementary', colors: [colorA, hslToHex((h + 180) % 360, s, l)] },
      { name: 'Analogous', colors: [hslToHex((h + 330) % 360, s, l), colorA, hslToHex((h + 30) % 360, s, l)] },
      { name: 'Triadic', colors: [colorA, hslToHex((h + 120) % 360, s, l), hslToHex((h + 240) % 360, s, l)] },
      { name: 'Split-Complementary', colors: [colorA, hslToHex((h + 150) % 360, s, l), hslToHex((h + 210) % 360, s, l)] },
      { name: 'Tetradic', colors: [colorA, hslToHex((h + 90) % 360, s, l), hslToHex((h + 180) % 360, s, l), hslToHex((h + 270) % 360, s, l)] },
    ];
  }, [colorA, hslA]);

  const randomizeColor = () => {
    const hex = '#' + Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) => b.toString(16).padStart(2, '0')).join('');
    setColorA(hex);
  };

  const contrastRatio = useMemo(() => {
    const l1 = relLuminance(hexToRgb(colorA));
    const l2 = relLuminance(hexToRgb(colorB));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }, [colorA, colorB]);

  const palette = useMemo(() => {
    const [h, s, l] = hexToHsl(colorA);
    return [
      { label: 'Base', hex: colorA },
      { label: 'Complement', hex: hslToHex((h + 180) % 360, s, l) },
      { label: 'Triadic 1', hex: hslToHex((h + 120) % 360, s, l) },
      { label: 'Triadic 2', hex: hslToHex((h + 240) % 360, s, l) },
      { label: 'Light Tint', hex: hslToHex(h, Math.max(20, s - 10), Math.min(92, l + 28)) },
      { label: 'Dark Shade', hex: hslToHex(h, Math.min(95, s + 5), Math.max(18, l - 24)) },
    ];
  }, [colorA]);

  const noiseSvgUri = useMemo(() => {
    const freq = (0.4 + (blur / 64) * 1.4).toFixed(2);
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='3' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='${(opacity / 100).toFixed(2)}'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }, [blur, opacity]);

  const cbSimulations = useMemo(() => {
    return [
      { name: 'Normal Vision', a: colorA, b: colorB },
      { name: 'Protanopia (Red-Blind)', a: simulateColorVision(colorA, [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758]), b: simulateColorVision(colorB, [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758]) },
      { name: 'Deuteranopia (Green-Blind)', a: simulateColorVision(colorA, [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7]), b: simulateColorVision(colorB, [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7]) },
      { name: 'Tritanopia (Blue-Blind)', a: simulateColorVision(colorA, [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525]), b: simulateColorVision(colorB, [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525]) },
      { name: 'Achromatopsia (Mono)', a: simulateColorVision(colorA, [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114]), b: simulateColorVision(colorB, [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114]) },
    ];
  }, [colorA, colorB]);

  const cssSnippet = useMemo(() => {
    if (preset === 'gradient-generator' || preset === 'background-generator') {
      return `background: linear-gradient(${angle}deg, ${colorA}, ${colorB});`;
    }
    if (preset === 'mesh-gradient-generator') {
      return `background-color: ${colorA};\nbackground-image: radial-gradient(at 20% 20%, ${colorB} 0px, transparent 55%), radial-gradient(at 80% 75%, #06b6d4 0px, transparent 50%);`;
    }
    if (preset === 'css-shadow') {
      return `box-shadow: 0px ${offsetY}px ${blur}px ${spread}px rgba(15, 23, 42, ${opacity / 100});\nborder-radius: ${radius}px;`;
    }
    if (preset === 'border-radius') {
      return `border-radius: ${radius}px;`;
    }
    if (preset === 'text-shadow-generator') {
      return `text-shadow: 2px ${Math.round(offsetY / 2)}px ${Math.round(blur / 2)}px ${colorB};`;
    }
    if (preset === 'glassmorphism-generator') {
      return `background: rgba(255, 255, 255, ${opacity / 100});\nbackdrop-filter: blur(${blur}px);\n-webkit-backdrop-filter: blur(${blur}px);\nborder-radius: ${radius}px;\nborder: 1px solid rgba(255, 255, 255, 0.3);`;
    }
    if (preset === 'neumorphism-generator') {
      return `background: #e2e8f0;\nborder-radius: ${radius}px;\nbox-shadow: ${offsetY}px ${offsetY}px ${blur}px #cbd5e1, -${offsetY}px -${offsetY}px ${blur}px #ffffff;`;
    }
    if (preset === 'neo-brutalism-generator') {
      return `background: ${colorA};\ncolor: #ffffff;\nborder: 3px solid #0f172a;\nbox-shadow: 6px 6px 0px #0f172a;\nborder-radius: ${Math.min(12, radius)}px;`;
    }
    if (preset === 'css-button-generator') {
      return `background: linear-gradient(135deg, ${colorA}, ${colorB});\ncolor: #ffffff;\npadding: 12px 24px;\nborder-radius: ${radius}px;\nfont-weight: 700;\nbox-shadow: 0 8px ${blur}px -4px ${colorA}66;`;
    }
    if (preset === 'css-blob-generator') {
      return `border-radius: 62% 38% 72% 28% / 44% 58% 42% 56%;\nbackground: linear-gradient(135deg, ${colorA}, ${colorB});`;
    }
    if (preset === 'css-noise-generator' || preset === 'noise-texture-generator') {
      return `background-color: ${colorA};\nbackground-image: ${noiseSvgUri};`;
    }
    if (preset === 'pattern-generator' || preset === 'css-pattern-generator') {
      return `background-color: #f8fafc;\nbackground-image: radial-gradient(${colorA} 1.5px, transparent 1.5px);\nbackground-size: 20px 20px;`;
    }
    return `background: ${colorA};`;
  }, [preset, angle, colorA, colorB, blur, spread, offsetY, radius, opacity, noiseSvgUri]);

  return (
    <ToolShell
      title={TITLES[preset]}
      subtitle="Design, test, and copy clean production CSS & color palettes locally"
      icon={Palette}
      gradient="from-pink-500 to-indigo-600 shadow-pink-200"
      actions={
        preset === 'color-tools' ? (
          <div className="flex items-center gap-2">
            <button type="button" onClick={randomizeColor} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
              Random
            </button>
            <CopyBtn text={colorA} label="Copy HEX" />
          </div>
        ) : (
          <CopyBtn text={cssSnippet} label="Copy CSS" />
        )
      }
    >
      {preset === 'color-tools' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1 w-fit">
            {([
              { id: 'convert', label: 'Convert' },
              { id: 'harmonies', label: 'Harmonies' },
              { id: 'scale', label: 'Scale' },
              { id: 'palette', label: 'Palette generator' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setColorTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  colorTab === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-4">
                <input
                  type="color"
                  value={colorA}
                  onChange={(e) => setColorA(e.target.value)}
                  className="w-16 h-16 rounded-xl border border-slate-200 cursor-pointer shrink-0"
                />
                <div className="flex-1 h-16 rounded-xl border border-slate-200 flex items-center justify-center font-mono text-sm font-bold text-white shadow-inner" style={{ backgroundColor: colorA, opacity: alphaPct / 100 }}>
                  <span className="px-2.5 py-0.5 rounded bg-black/35 backdrop-blur-xs">{colorA.toUpperCase()}</span>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-600 block">
                  Hue ({hslA[0]}°)
                  <input type="range" min={0} max={359} value={hslA[0]} onChange={(e) => setColorA(hslToHex(Number(e.target.value), hslA[1], hslA[2]))} className="w-full accent-indigo-600 mt-1" />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">
                  Saturation ({hslA[1]}%)
                  <input type="range" min={0} max={100} value={hslA[1]} onChange={(e) => setColorA(hslToHex(hslA[0], Number(e.target.value), hslA[2]))} className="w-full accent-indigo-600 mt-1" />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">
                  Lightness ({hslA[2]}%)
                  <input type="range" min={0} max={100} value={hslA[2]} onChange={(e) => setColorA(hslToHex(hslA[0], hslA[1], Number(e.target.value)))} className="w-full accent-indigo-600 mt-1" />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">
                  Alpha ({alphaPct}%)
                  <input type="range" min={0} max={100} value={alphaPct} onChange={(e) => setAlphaPct(Number(e.target.value))} className="w-full accent-indigo-600 mt-1" />
                </label>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              {colorTab === 'convert' && (
                <div className="space-y-2">
                  {[
                    { label: 'HEX', val: colorA.toUpperCase() },
                    { label: 'RGB', val: alphaPct < 100 ? `rgba(${rgbA.join(', ')}, ${(alphaPct / 100).toFixed(2)})` : `rgb(${rgbA.join(', ')})` },
                    { label: 'HSL', val: `hsl(${hslA[0]}deg ${hslA[1]}% ${hslA[2]}%)` },
                    { label: 'HSV', val: `hsv(${hsvA[0]}°, ${hsvA[1]}%, ${hsvA[2]}%)` },
                    { label: 'OKLCH', val: oklchA },
                    { label: 'CSS var', val: `--color-brand: ${colorA.toLowerCase()};` },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
                      <span className="font-bold text-slate-500 w-16 shrink-0">{row.label}</span>
                      <code className="font-mono text-slate-800 truncate flex-1">{row.val}</code>
                      <CopyBtn text={row.val} label="" />
                    </div>
                  ))}
                </div>
              )}

              {colorTab === 'harmonies' && (
                <div className="space-y-3">
                  {harmonies.map((h) => (
                    <div key={h.name} className="space-y-1">
                      <div className="text-xs font-bold text-slate-700">{h.name}</div>
                      <div className="flex gap-1.5">
                        {h.colors.map((c, idx) => (
                          <button key={`${h.name}-${idx}`} type="button" onClick={() => setColorA(c)} className="flex-1 rounded-lg border border-slate-200 overflow-hidden text-left cursor-pointer hover:ring-2 hover:ring-indigo-400">
                            <div className="h-9" style={{ backgroundColor: c }} />
                            <div className="px-1.5 py-1 text-[10px] font-mono text-slate-700 bg-white truncate">{c}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {colorTab === 'scale' && (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-1.5">Tints (Lighter)</div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {tintsAndShades.tints.map((c) => (
                        <button key={c} type="button" onClick={() => setColorA(c)} className="rounded-lg border border-slate-200 overflow-hidden cursor-pointer">
                          <div className="h-10" style={{ backgroundColor: c }} />
                          <div className="p-1 text-[10px] font-mono text-slate-600 bg-white truncate">{c}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-1.5">Shades (Darker)</div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {tintsAndShades.shades.map((c) => (
                        <button key={c} type="button" onClick={() => setColorA(c)} className="rounded-lg border border-slate-200 overflow-hidden cursor-pointer">
                          <div className="h-10" style={{ backgroundColor: c }} />
                          <div className="p-1 text-[10px] font-mono text-slate-600 bg-white truncate">{c}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {colorTab === 'palette' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {palette.map((p) => (
                    <div key={p.label} className="rounded-xl border border-slate-200 overflow-hidden">
                      <div className="h-14" style={{ backgroundColor: p.hex }} />
                      <div className="p-2 flex items-center justify-between text-xs">
                        <div><p className="font-bold text-slate-800">{p.label}</p><p className="font-mono text-slate-500">{p.hex}</p></div>
                        <CopyBtn text={p.hex} label="" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-slate-600">
              Primary Color ({colorA})
              <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-slate-200 cursor-pointer" />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Secondary / Text ({colorB})
              <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-slate-200 cursor-pointer" />
            </label>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-slate-600 block">Angle ({angle}°)<input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-indigo-600" /></label>
            <label className="text-xs font-semibold text-slate-600 block">Blur ({blur}px)<input type="range" min={0} max={64} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full accent-indigo-600" /></label>
            <label className="text-xs font-semibold text-slate-600 block">Radius ({radius}px)<input type="range" min={0} max={120} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-indigo-600" /></label>
            <label className="text-xs font-semibold text-slate-600 block">Offset / Opacity ({offsetY}px / {opacity}%)<input type="range" min={0} max={80} value={opacity} onChange={(e) => { setOpacity(Number(e.target.value)); setOffsetY(Math.round(Number(e.target.value) / 2)); setSpread(0); }} className="w-full accent-indigo-600" /></label>
          </div>

          <pre className="p-3 rounded-xl bg-slate-900 text-indigo-200 font-mono text-xs overflow-auto">{cssSnippet}</pre>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'contrast-checker' ? (
            <div className="space-y-4">
              <div className="p-8 rounded-2xl text-center" style={{ backgroundColor: colorA, color: colorB }}>
                <p className="text-2xl font-extrabold">Sample Heading Text</p>
                <p className="text-sm mt-1">Body copy readability preview under WCAG 2.1</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-3 rounded-xl bg-slate-50"><strong>Ratio</strong><p className="text-lg font-black text-indigo-600">{contrastRatio.toFixed(2)}:1</p></div>
                <div className={`p-3 rounded-xl font-bold ${contrastRatio >= 4.5 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>AA Normal: {contrastRatio >= 4.5 ? 'PASS' : 'FAIL'}</div>
                <div className={`p-3 rounded-xl font-bold ${contrastRatio >= 7 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>AAA Normal: {contrastRatio >= 7 ? 'PASS' : 'FAIL'}</div>
              </div>
            </div>
          ) : preset === 'color-blindness-simulator' ? (
            <div className="space-y-2.5">
              {cbSimulations.map((sim) => (
                <div key={sim.name} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-slate-700">{sim.name}</span>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-1"><span className="w-6 h-6 rounded-md border border-slate-200" style={{ backgroundColor: sim.a }} />{sim.a}</span>
                    <span className="inline-flex items-center gap-1"><span className="w-6 h-6 rounded-md border border-slate-200" style={{ backgroundColor: sim.b }} />{sim.b}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : preset === 'palette-generator' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {palette.map((p) => (
                <div key={p.label} className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="h-16" style={{ backgroundColor: p.hex }} />
                  <div className="p-2 flex items-center justify-between text-xs">
                    <div><p className="font-bold text-slate-800">{p.label}</p><p className="font-mono text-slate-500">{p.hex}</p></div>
                    <CopyBtn text={p.hex} label="" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-64 rounded-2xl flex items-center justify-center p-6 bg-gradient-to-br from-indigo-100 via-slate-100 to-pink-100">
              <div
                className="w-56 h-36 flex items-center justify-center text-sm font-bold text-slate-800"
                style={{
                  backgroundColor: preset === 'pattern-generator' || preset === 'css-pattern-generator' ? '#f8fafc' : preset === 'mesh-gradient-generator' || preset === 'css-noise-generator' || preset === 'noise-texture-generator' ? colorA : undefined,
                  backgroundImage:
                    preset === 'mesh-gradient-generator'
                      ? `radial-gradient(at 20% 20%, ${colorB} 0px, transparent 55%), radial-gradient(at 80% 75%, #06b6d4 0px, transparent 50%)`
                      : preset === 'css-noise-generator' || preset === 'noise-texture-generator'
                      ? noiseSvgUri
                      : preset === 'pattern-generator' || preset === 'css-pattern-generator'
                      ? `radial-gradient(${colorA} 1.5px, transparent 1.5px)`
                      : undefined,
                  backgroundSize: preset === 'pattern-generator' || preset === 'css-pattern-generator' ? '20px 20px' : undefined,
                  background:
                    preset === 'neumorphism-generator'
                      ? '#e2e8f0'
                      : preset === 'glassmorphism-generator'
                      ? `rgba(255,255,255,${opacity / 100})`
                      : ['mesh-gradient-generator', 'pattern-generator', 'css-pattern-generator', 'css-noise-generator', 'noise-texture-generator'].includes(preset)
                      ? undefined
                      : `linear-gradient(${angle}deg, ${colorA}, ${colorB})`,
                  backdropFilter: preset === 'glassmorphism-generator' ? `blur(${blur}px)` : undefined,
                  borderRadius: preset === 'css-blob-generator' ? '62% 38% 72% 28% / 44% 58% 42% 56%' : `${radius}px`,
                  border: preset === 'neo-brutalism-generator' ? '3px solid #0f172a' : undefined,
                  textShadow: preset === 'text-shadow-generator' ? `2px ${Math.round(offsetY / 2)}px ${Math.round(blur / 2)}px ${colorB}` : undefined,
                  boxShadow:
                    preset === 'neo-brutalism-generator'
                      ? '6px 6px 0px #0f172a'
                      : preset === 'neumorphism-generator'
                      ? `${offsetY}px ${offsetY}px ${blur}px #cbd5e1, -${offsetY}px -${offsetY}px ${blur}px #ffffff`
                      : preset === 'css-shadow' || preset === 'css-button-generator'
                      ? `0 ${offsetY}px ${blur}px rgba(15,23,42,${opacity / 100})`
                      : undefined,
                  color: ['glassmorphism-generator', 'neumorphism-generator', 'pattern-generator', 'css-pattern-generator'].includes(preset) ? '#0f172a' : '#ffffff',
                }}
              >
                {preset === 'css-button-generator' ? 'Button Preview' : 'Live Preview'}
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </ToolShell>
  );
};
