import React, { useState, useMemo } from 'react';
import { Calculator } from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';

export type MathSciencePreset =
  | 'scientific-calculator' | 'scientific-calculator-pro' | 'formula-calculator'
  | 'length-converter' | 'weight-converter' | 'temperature-converter' | 'speed-converter'
  | 'area-converter' | 'volume-converter' | 'bytes-converter'
  | 'aspect-ratio' | 'dpi-calculator' | 'resolution-calculator'
  | 'average-calculator' | 'weighted-average' | 'prime-checker' | 'gcd-lcm'
  | 'factorial-calculator' | 'exponent-calculator' | 'logarithm-calculator' | 'modulo-calculator'
  | 'quadratic-solver' | 'fraction-calculator'
  | 'number-base-converter' | 'roman-numerals' | 'number-to-words' | 'amount-in-words';

const TITLES: Record<MathSciencePreset, string> = {
  'scientific-calculator': 'Scientific Calculator',
  'scientific-calculator-pro': 'Scientific Calculator Pro',
  'formula-calculator': 'Math Formula Evaluator',
  'length-converter': 'Length Converter',
  'weight-converter': 'Weight & Mass Converter',
  'temperature-converter': 'Temperature Converter',
  'speed-converter': 'Speed Converter',
  'area-converter': 'Area Converter',
  'volume-converter': 'Volume Converter',
  'bytes-converter': 'Bytes & Data Size Converter',
  'aspect-ratio': 'Aspect Ratio Calculator',
  'dpi-calculator': 'DPI / PPI Calculator',
  'resolution-calculator': 'Screen Resolution Calculator',
  'average-calculator': 'Mean / Average Calculator',
  'weighted-average': 'Weighted Average Calculator',
  'prime-checker': 'Prime Number & Factor Checker',
  'gcd-lcm': 'GCD & LCM Calculator',
  'factorial-calculator': 'Factorial (n!) Calculator',
  'exponent-calculator': 'Exponent (a^b) Calculator',
  'logarithm-calculator': 'Logarithm (log_b x) Calculator',
  'modulo-calculator': 'Modulo & Remainder Calculator',
  'quadratic-solver': 'Quadratic Equation Solver',
  'fraction-calculator': 'Fraction Calculator & Simplifier',
  'number-base-converter': 'Number Base Converter (Bin/Oct/Dec/Hex)',
  'roman-numerals': 'Roman Numerals Converter',
  'number-to-words': 'Number to Words Converter',
  'amount-in-words': 'Currency Amount in Words',
};

const UNIT_TABLES: Record<string, { name: string; factor: number }[]> = {
  'length-converter': [
    { name: 'Millimeters (mm)', factor: 0.001 }, { name: 'Centimeters (cm)', factor: 0.01 },
    { name: 'Meters (m)', factor: 1 }, { name: 'Kilometers (km)', factor: 1000 },
    { name: 'Inches (in)', factor: 0.0254 }, { name: 'Feet (ft)', factor: 0.3048 }, { name: 'Miles (mi)', factor: 1609.344 },
  ],
  'weight-converter': [
    { name: 'Milligrams (mg)', factor: 0.000001 }, { name: 'Grams (g)', factor: 0.001 },
    { name: 'Kilograms (kg)', factor: 1 }, { name: 'Metric Tonnes (t)', factor: 1000 },
    { name: 'Ounces (oz)', factor: 0.0283495 }, { name: 'Pounds (lb)', factor: 0.453592 },
  ],
  'speed-converter': [
    { name: 'm/s', factor: 1 }, { name: 'km/h', factor: 1 / 3.6 }, { name: 'mph', factor: 0.44704 }, { name: 'Knots', factor: 0.514444 },
  ],
  'area-converter': [
    { name: 'Sq Meters (m²)', factor: 1 }, { name: 'Sq Feet (ft²)', factor: 0.092903 },
    { name: 'Acres', factor: 4046.856 }, { name: 'Hectares', factor: 10000 }, { name: 'Sq Kilometers (km²)', factor: 1e6 },
  ],
  'volume-converter': [
    { name: 'Milliliters (mL)', factor: 0.001 }, { name: 'Liters (L)', factor: 1 },
    { name: 'US Gallons', factor: 3.78541 }, { name: 'Cubic Meters (m³)', factor: 1000 },
  ],
  'bytes-converter': [
    { name: 'Bytes (B)', factor: 1 }, { name: 'Kilobytes (KB)', factor: 1024 },
    { name: 'Megabytes (MB)', factor: 1048576 }, { name: 'Gigabytes (GB)', factor: 1073741824 }, { name: 'Terabytes (TB)', factor: 1099511627776 },
  ],
};

function factorialNum(n: number): number {
  const k = Math.floor(n);
  if (k < 0 || k > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

function nCrNum(n: number, r: number): number {
  const nn = Math.floor(n), rr = Math.floor(r);
  if (rr < 0 || rr > nn) return 0;
  return factorialNum(nn) / (factorialNum(rr) * factorialNum(nn - rr));
}

function nPrNum(n: number, r: number): number {
  const nn = Math.floor(n), rr = Math.floor(r);
  if (rr < 0 || rr > nn) return 0;
  return factorialNum(nn) / factorialNum(nn - rr);
}

function evalMathExpr(raw: string, angleMode: 'DEG' | 'RAD' | 'GRAD' = 'RAD'): string {
  const toRad = angleMode === 'DEG' ? '(Math.PI/180)*' : angleMode === 'GRAD' ? '(Math.PI/200)*' : '';
  const fromRad = angleMode === 'DEG' ? '*(180/Math.PI)' : angleMode === 'GRAD' ? '*(200/Math.PI)' : '';
  const trigWrap = (fn: string, exprArg: string) => `Math.${fn}(${toRad}(${exprArg}))`;
  const invTrigWrap = (fn: string, exprArg: string) => `(Math.${fn}(${exprArg})${fromRad})`;

  let clean = raw
    .trim()
    .replace(/\^/g, '**')
    .replace(/π|pi/gi, 'Math.PI')
    .replace(/τ|tau/gi, '(2*Math.PI)')
    .replace(/φ|phi/gi, '((1+Math.sqrt(5))/2)')
    .replace(/\bmod\b/gi, '%')
    .replace(/\be\b/g, 'Math.E')
    .replace(/(\d+(?:\.\d+)?)\s*!/g, 'fact($1)');

  clean = clean
    .replace(/\b(asin|acos|atan)\(([^()]+)\)/g, (_, fn, arg) => invTrigWrap(fn, arg))
    .replace(/\b(sin|cos|tan)\(([^()]+)\)/g, (_, fn, arg) => trigWrap(fn, arg))
    .replace(/\b(sinh|cosh|tanh|asinh|acosh|atanh|sqrt|abs|log10|log2|log|exp|pow|round|floor|ceil)\b/g, 'Math.$1');

  if (!/^[0-9+\-*/().,%\sA-Za-z_*$]+$/.test(clean)) return 'Invalid characters';
  try {
    const gcdFn = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdFn(b, a % b));
    const lcmFn = (a: number, b: number): number => Math.abs(a * b) / (gcdFn(a, b) || 1);
    const val = Function(
      'fact',
      'nCr',
      'nPr',
      'gcd',
      'lcm',
      `"use strict"; return (${clean});`
    )(factorialNum, nCrNum, nPrNum, gcdFn, lcmFn);
    if (typeof val === 'number') {
      return Number.isFinite(val) ? String(Number(val.toPrecision(12))) : String(val);
    }
    return String(val);
  } catch {
    return 'Syntax error';
  }
}

function toRoman(num: number): string {
  if (num <= 0 || num >= 4000) return 'Enter 1–3999';
  const vals: [number, string][] = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let n = Math.floor(num), out = '';
  for (const [v, s] of vals) { while (n >= v) { out += s; n -= v; } }
  return out;
}

function numToWords(n: number): string {
  if (!Number.isFinite(n)) return '';
  if (n === 0) return 'zero';
  const ones = ['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
  const tens = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  const conv = (x: number): string => {
    if (x < 20) return ones[x];
    if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? '-' + ones[x % 10] : '');
    if (x < 1000) return ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + conv(x % 100) : '');
    if (x < 1e6) return conv(Math.floor(x / 1000)) + ' thousand' + (x % 1000 ? ' ' + conv(x % 1000) : '');
    if (x < 1e9) return conv(Math.floor(x / 1e6)) + ' million' + (x % 1e6 ? ' ' + conv(x % 1e6) : '');
    return String(x);
  };
  return n < 0 ? 'minus ' + conv(Math.floor(Math.abs(n))) : conv(Math.floor(n));
}

export const MathScienceUnitStudio: React.FC<{ preset?: MathSciencePreset }> = ({ preset = 'scientific-calculator' }) => {
  const [expr, setExpr] = useState('sin(30) + sqrt(144) * 2');
  const [angleMode, setAngleMode] = useState<'DEG' | 'RAD' | 'GRAD'>('DEG');
  const [numFormat, setNumFormat] = useState<'Norm' | 'Fix' | 'Sci' | 'Eng'>('Norm');
  const [secondFn, setSecondFn] = useState(false);
  const [memoryVal, setMemoryVal] = useState(0);
  const [calcHistory, setCalcHistory] = useState<{ expr: string; res: string }[]>([]);
  const [valIn, setValIn] = useState(10);
  const [unitIdx, setUnitIdx] = useState(2);
  const [tempUnit, setTempUnit] = useState<'C' | 'F' | 'K'>('C');
  const [wPx, setWPx] = useState(1920);
  const [hPx, setHPx] = useState(1080);
  const [diagIn, setDiagIn] = useState(24);
  const [aNum, setANum] = useState(24);
  const [bNum, setBNum] = useState(36);
  const [cNum, setCNum] = useState(-10);
  const [numList, setNumList] = useState('10, 20, 30, 40, 50');
  const [baseIn, setBaseIn] = useState('255');
  const [fromBase, setFromBase] = useState(10);

  const unitList = UNIT_TABLES[preset];
  const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));

  const sciResult = useMemo(() => evalMathExpr(expr, preset === 'scientific-calculator-pro' ? angleMode : 'RAD'), [expr, angleMode, preset]);
  const formattedSciResult = useMemo(() => {
    const n = Number(sciResult);
    if (Number.isNaN(n) || !Number.isFinite(n)) return sciResult;
    if (numFormat === 'Fix') return n.toFixed(4);
    if (numFormat === 'Sci') return n.toExponential(6);
    if (numFormat === 'Eng') {
      if (n === 0) return '0';
      const exp = Math.floor(Math.log10(Math.abs(n)) / 3) * 3;
      return `${(n / Math.pow(10, exp)).toPrecision(6)}e${exp >= 0 ? '+' : ''}${exp}`;
    }
    return sciResult;
  }, [sciResult, numFormat]);

  const primeInfo = useMemo(() => {
    const n = Math.max(2, Math.floor(Math.abs(aNum)));
    const factors: number[] = [];
    let rem = n;
    for (let d = 2; d * d <= rem; d++) {
      while (rem % d === 0) { factors.push(d); rem /= d; }
    }
    if (rem > 1) factors.push(rem);
    return { n, isPrime: factors.length === 1 && factors[0] === n, factors };
  }, [aNum]);

  const quadResult = useMemo(() => {
    const disc = bNum * bNum - 4 * aNum * cNum;
    if (aNum === 0) return 'Coefficient a cannot be 0';
    if (disc > 0) return `x₁ = ${((-bNum + Math.sqrt(disc)) / (2 * aNum)).toFixed(4)}, x₂ = ${((-bNum - Math.sqrt(disc)) / (2 * aNum)).toFixed(4)}`;
    if (disc === 0) return `x = ${(-bNum / (2 * aNum)).toFixed(4)}`;
    const real = (-bNum / (2 * aNum)).toFixed(3);
    const imag = (Math.sqrt(-disc) / (2 * aNum)).toFixed(3);
    return `x₁ = ${real} + ${imag}i, x₂ = ${real} - ${imag}i`;
  }, [aNum, bNum, cNum]);

  return (
    <ToolShell title={TITLES[preset]} subtitle="Fast client-side math, conversions & engineering calculations" icon={Calculator} gradient="from-indigo-500 to-blue-600 shadow-indigo-200">
      {['scientific-calculator', 'scientific-calculator-pro', 'formula-calculator'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'scientific-calculator-pro' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 text-xs">
              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                {(['DEG', 'RAD', 'GRAD'] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setAngleMode(m)} className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${angleMode === m ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}>{m}</button>
                ))}
              </div>
              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                {(['Norm', 'Fix', 'Sci', 'Eng'] as const).map((fmt) => (
                  <button key={fmt} type="button" onClick={() => setNumFormat(fmt)} className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${numFormat === fmt ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}>{fmt}</button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setSecondFn((s) => !s)} className={`px-2.5 py-1 rounded-md font-bold border cursor-pointer ${secondFn ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-slate-200 text-slate-700'}`}>2nd</button>
                {[
                  { k: 'MC', fn: () => setMemoryVal(0) },
                  { k: 'MR', fn: () => setExpr((e) => e + String(memoryVal)) },
                  { k: 'MS', fn: () => { const n = Number(sciResult); if (Number.isFinite(n)) setMemoryVal(n); } },
                  { k: 'M+', fn: () => { const n = Number(sciResult); if (Number.isFinite(n)) setMemoryVal((m) => m + n); } },
                  { k: 'M-', fn: () => { const n = Number(sciResult); if (Number.isFinite(n)) setMemoryVal((m) => m - n); } },
                ].map((m) => (
                  <button key={m.k} type="button" onClick={m.fn} className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer">{m.k}</button>
                ))}
                {memoryVal !== 0 && <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[11px]">M={memoryVal}</span>}
              </div>
            </div>
          )}

          <input
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && sciResult !== 'Syntax error' && sciResult !== 'Invalid characters') {
                setCalcHistory((h) => [{ expr, res: formattedSciResult }, ...h].slice(0, 12));
              }
            }}
            className="w-full px-4 py-3 border border-slate-200 rounded-xl font-mono text-base"
          />
          <div className="p-4 rounded-xl bg-slate-900 text-emerald-400 font-mono text-2xl font-bold flex items-center justify-between">
            <span className="truncate">= {formattedSciResult}</span>
            <CopyBtn text={formattedSciResult} />
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 text-xs">
            {(preset === 'scientific-calculator-pro'
              ? [
                  secondFn ? 'asin(' : 'sin(',
                  secondFn ? 'acos(' : 'cos(',
                  secondFn ? 'atan(' : 'tan(',
                  secondFn ? 'asinh(' : 'sinh(',
                  secondFn ? 'acosh(' : 'cosh(',
                  secondFn ? 'atanh(' : 'tanh(',
                  'log(',
                  secondFn ? 'log2(' : 'log10(',
                  'sqrt(',
                  '^',
                  '!',
                  ' mod ',
                  'nCr(',
                  'nPr(',
                  'gcd(',
                  'lcm(',
                  'floor(',
                  'ceil(',
                  'π',
                  'τ',
                  'e',
                  'φ',
                  '(',
                  ')',
                  '7', '8', '9', '/', '*', '4', '5', '6', '-', '+', '1', '2', '3', '0', '.', ','
                ]
              : ['sin(', 'cos(', 'tan(', 'sqrt(', 'log10(', 'pow(', 'pi', '(', ')', '+', '-', '*', '/', '7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.']
            ).map((tok) => (
              <button key={tok} type="button" onClick={() => setExpr((e) => e + tok)} className="py-2 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 font-bold text-slate-700 cursor-pointer">
                {tok}
              </button>
            ))}
            <button type="button" onClick={() => { if (expr.trim()) setCalcHistory((h) => [{ expr, res: formattedSciResult }, ...h].slice(0, 12)); }} className="py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">=</button>
            <button type="button" onClick={() => setExpr('')} className="col-span-2 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold cursor-pointer">Clear</button>
          </div>

          {calcHistory.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-500 uppercase tracking-wider">History</span>
                <button type="button" onClick={() => setCalcHistory([])} className="text-slate-400 hover:text-rose-500">Clear history</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                {calcHistory.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setExpr(item.expr)}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 text-left text-xs font-mono cursor-pointer"
                  >
                    <span className="truncate text-slate-600">{item.expr}</span>
                    <span className="font-bold text-indigo-700 shrink-0">= {item.res}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {unitList && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="number" value={valIn} onChange={(e) => setValIn(Number(e.target.value) || 0)} className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-bold" />
            <select value={unitIdx} onChange={(e) => setUnitIdx(Number(e.target.value))} className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white">
              {unitList.map((u, i) => <option key={u.name} value={i}>{u.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {unitList.map((u) => {
              const converted = (valIn * (unitList[unitIdx]?.factor || 1)) / u.factor;
              return (
                <div key={u.name} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center">
                  <span className="font-semibold text-slate-600">{u.name}</span>
                  <span className="font-mono font-bold text-slate-900">{Number(converted.toPrecision(8))}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {preset === 'temperature-converter' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex gap-2">
            <input type="number" value={valIn} onChange={(e) => setValIn(Number(e.target.value) || 0)} className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold" />
            <select value={tempUnit} onChange={(e) => setTempUnit(e.target.value as 'C' | 'F' | 'K')} className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
              <option value="C">°C Celsius</option><option value="F">°F Fahrenheit</option><option value="K">K Kelvin</option>
            </select>
          </div>
          {(() => {
            const c = tempUnit === 'C' ? valIn : tempUnit === 'F' ? ((valIn - 32) * 5) / 9 : valIn - 273.15;
            return (
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50"><strong>Celsius:</strong> {c.toFixed(2)} °C</div>
                <div className="p-3 rounded-xl bg-slate-50"><strong>Fahrenheit:</strong> {((c * 9) / 5 + 32).toFixed(2)} °F</div>
                <div className="p-3 rounded-xl bg-slate-50"><strong>Kelvin:</strong> {(c + 273.15).toFixed(2)} K</div>
              </div>
            );
          })()}
        </div>
      )}

      {['aspect-ratio', 'dpi-calculator', 'resolution-calculator'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-600">
            <label>Width (px)<input type="number" value={wPx} onChange={(e) => setWPx(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Height (px)<input type="number" value={hPx} onChange={(e) => setHPx(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Diagonal (in)<input type="number" value={diagIn} onChange={(e) => setDiagIn(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
          </div>
          {(() => {
            const g = gcd(wPx, hPx);
            const ppi = Math.hypot(wPx, hPx) / diagIn;
            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-indigo-50"><strong>Aspect Ratio:</strong> {wPx / g}:{hPx / g}</div>
                <div className="p-3 rounded-xl bg-slate-50"><strong>Megapixels:</strong> {((wPx * hPx) / 1e6).toFixed(2)} MP</div>
                <div className="p-3 rounded-xl bg-slate-50"><strong>Pixel Density:</strong> {ppi.toFixed(1)} PPI</div>
              </div>
            );
          })()}
        </div>
      )}

      {['number-base-converter', 'roman-numerals', 'number-to-words', 'amount-in-words'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'number-base-converter' ? (
            <>
              <div className="flex gap-2">
                <input value={baseIn} onChange={(e) => setBaseIn(e.target.value)} className="flex-1 px-3 py-2 border border-slate-200 rounded-xl font-mono text-sm" />
                <select value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))} className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
                  <option value={10}>Dec (10)</option><option value={2}>Bin (2)</option><option value={8}>Oct (8)</option><option value={16}>Hex (16)</option>
                </select>
              </div>
              {(() => {
                const n = parseInt(baseIn, fromBase);
                if (Number.isNaN(n)) return <p className="text-xs text-rose-600">Invalid number for base {fromBase}</p>;
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-slate-50"><strong>DEC:</strong> {n.toString(10)}</div>
                    <div className="p-3 rounded-xl bg-slate-50"><strong>HEX:</strong> {n.toString(16).toUpperCase()}</div>
                    <div className="p-3 rounded-xl bg-slate-50"><strong>OCT:</strong> {n.toString(8)}</div>
                    <div className="p-3 rounded-xl bg-slate-50"><strong>BIN:</strong> {n.toString(2)}</div>
                  </div>
                );
              })()}
            </>
          ) : (
            <>
              <input type="number" value={valIn} onChange={(e) => setValIn(Number(e.target.value) || 0)} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-bold" />
              <div className="p-4 rounded-xl bg-indigo-50 font-bold text-indigo-800 text-sm flex justify-between items-center">
                <span>
                  {preset === 'roman-numerals'
                    ? toRoman(valIn)
                    : preset === 'amount-in-words'
                    ? `${numToWords(Math.floor(valIn))} rupees / dollars only`
                    : numToWords(valIn)}
                </span>
                <CopyBtn text={preset === 'roman-numerals' ? toRoman(valIn) : numToWords(valIn)} />
              </div>
            </>
          )}
        </div>
      )}

      {['average-calculator', 'weighted-average', 'prime-checker', 'gcd-lcm', 'factorial-calculator', 'exponent-calculator', 'logarithm-calculator', 'modulo-calculator', 'quadratic-solver', 'fraction-calculator'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'average-calculator' || preset === 'weighted-average' ? (
            <>
              <textarea value={numList} onChange={(e) => setNumList(e.target.value)} rows={3} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
              {(() => {
                const ns = numList.split(/[\s,;]+/).map(Number).filter((x) => !Number.isNaN(x));
                const avg = ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
                return <p className="text-sm font-bold text-indigo-700">Count: {ns.length} · Sum: {ns.reduce((a, b) => a + b, 0)} · Average: {avg.toFixed(4)}</p>;
              })()}
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-600">
                <label>A / Number<input type="number" value={aNum} onChange={(e) => setANum(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
                {!['prime-checker', 'factorial-calculator'].includes(preset) && (
                  <label>B / Base<input type="number" value={bNum} onChange={(e) => setBNum(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
                )}
                {preset === 'quadratic-solver' && (
                  <label>C<input type="number" value={cNum} onChange={(e) => setCNum(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
                )}
              </div>
              <div className="p-4 rounded-xl bg-indigo-50 text-sm font-bold text-indigo-900">
                {preset === 'prime-checker' && `${primeInfo.n} is ${primeInfo.isPrime ? 'PRIME' : 'COMPOSITE'} (Factors: ${primeInfo.factors.join(' × ')})`}
                {preset === 'gcd-lcm' && (() => { const g = gcd(aNum, bNum) || 1; return `GCD = ${g} · LCM = ${Math.abs(aNum * bNum) / g}`; })()}
                {preset === 'factorial-calculator' && (() => { let r = 1n; for (let i = 2n; i <= BigInt(Math.min(170, Math.max(0, Math.floor(aNum)))); i++) r *= i; return `${Math.floor(aNum)}! = ${r.toString()}`; })()}
                {preset === 'exponent-calculator' && `${aNum}^${bNum} = ${Math.pow(aNum, bNum)}`}
                {preset === 'logarithm-calculator' && `log_${bNum || 10}(${aNum}) = ${(Math.log(aNum) / Math.log(bNum || 10)).toFixed(6)}`}
                {preset === 'modulo-calculator' && `${aNum} mod ${bNum || 1} = ${aNum % (bNum || 1)}`}
                {preset === 'quadratic-solver' && quadResult}
                {preset === 'fraction-calculator' && (() => { const g = gcd(aNum, bNum || 1) || 1; return `Simplified: ${aNum / g} / ${(bNum || 1) / g} (${(aNum / (bNum || 1)).toFixed(4)})`; })()}
              </div>
            </>
          )}
        </div>
      )}
    </ToolShell>
  );
};
