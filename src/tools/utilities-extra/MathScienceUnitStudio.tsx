import React, { useState, useMemo, useEffect } from 'react';
import { Calculator, Plus, Trash2 } from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';
import { NumericInput } from '@/components/NumericInput';
import {
  CalcHero,
  CalcStatCard,
  CalcInput,
  CalcPresetPills,
  CalcGaugeBar,
  CalcFormulaCard,
  fmtNum,
  type CalcTone,
} from '../shared/CalcUI';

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
  'average-calculator': 'Mean / Average & Statistics Calculator',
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
  'amount-in-words': 'Amount in Words (Cheque Writer)',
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
      'fact', 'nCr', 'nPr', 'gcd', 'lcm',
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
  if (num <= 0 || num >= 4000) return 'Enter 1 – 3999';
  const vals: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let n = Math.floor(num), out = '';
  for (const [v, s] of vals) { while (n >= v) { out += s; n -= v; } }
  return out;
}

function numToWords(n: number): string {
  if (!Number.isFinite(n)) return '';
  if (n === 0) return 'zero';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const conv = (x: number): string => {
    if (x < 20) return ones[x];
    if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? '-' + ones[x % 10] : '');
    if (x < 1000) return ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + conv(x % 100) : '');
    if (x < 1e6) return conv(Math.floor(x / 1000)) + ' thousand' + (x % 1000 ? ' ' + conv(x % 1000) : '');
    if (x < 1e9) return conv(Math.floor(x / 1e6)) + ' million' + (x % 1e6 ? ' ' + conv(x % 1e6) : '');
    if (x < 1e12) return conv(Math.floor(x / 1e9)) + ' billion' + (x % 1e9 ? ' ' + conv(x % 1e9) : '');
    return String(x);
  };
  return n < 0 ? 'minus ' + conv(Math.floor(Math.abs(n))) : conv(Math.floor(n));
}

function numToIndianWords(n: number): string {
  if (!Number.isFinite(n)) return '';
  if (n === 0) return 'zero';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const conv = (x: number): string => {
    if (x < 20) return ones[x];
    if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
    if (x < 1000) return ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + conv(x % 100) : '');
    if (x < 100000) return conv(Math.floor(x / 1000)) + ' thousand' + (x % 1000 ? ' ' + conv(x % 1000) : '');
    if (x < 10000000) return conv(Math.floor(x / 100000)) + ' lakh' + (x % 100000 ? ' ' + conv(x % 100000) : '');
    return conv(Math.floor(x / 10000000)) + ' crore' + (x % 10000000 ? ' ' + conv(x % 10000000) : '');
  };
  return n < 0 ? 'minus ' + conv(Math.floor(Math.abs(n))) : conv(Math.floor(n));
}

const titleCase = (s: string) => s.replace(/\b\w/g, (ch) => ch.toUpperCase());

function isPrimeNum(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

export const MathScienceUnitStudio: React.FC<{ preset?: MathSciencePreset }> = ({ preset = 'scientific-calculator' }) => {
  const [expr, setExpr] = useState('sin(30) + sqrt(144) * 2');
  const [angleMode, setAngleMode] = useState<'DEG' | 'RAD' | 'GRAD'>('DEG');
  const [numFormat, setNumFormat] = useState<'Norm' | 'Fix' | 'Sci' | 'Eng'>('Norm');
  const [secondFn, setSecondFn] = useState(false);
  const [memoryVal, setMemoryVal] = useState(0);
  const [calcHistory, setCalcHistory] = useState<{ expr: string; res: string }[]>([]);
  const [valIn, setValIn] = useState(preset === 'temperature-converter' ? 25 : preset === 'roman-numerals' ? 2026 : preset === 'amount-in-words' ? 125450 : 10);
  const [unitIdx, setUnitIdx] = useState(2);
  const [tempUnit, setTempUnit] = useState<'C' | 'F' | 'K'>('C');
  const [wPx, setWPx] = useState(1920);
  const [hPx, setHPx] = useState(1080);
  const [diagIn, setDiagIn] = useState(24);
  const [aNum, setANum] = useState(preset === 'quadratic-solver' ? 1 : preset === 'factorial-calculator' ? 10 : preset === 'prime-checker' ? 97 : preset === 'exponent-calculator' ? 2 : preset === 'logarithm-calculator' ? 1000 : 24);
  const [bNum, setBNum] = useState(preset === 'quadratic-solver' ? -5 : preset === 'exponent-calculator' ? 10 : preset === 'logarithm-calculator' ? 10 : preset === 'modulo-calculator' ? 7 : 36);
  const [cNum, setCNum] = useState(6);
  const [numList, setNumList] = useState('12, 18, 25, 25, 34, 42, 54');
  const [weightRows, setWeightRows] = useState([
    { label: 'Assignments', val: 88, weight: 20 },
    { label: 'Midterm Exam', val: 82, weight: 30 },
    { label: 'Final Exam', val: 91, weight: 50 },
  ]);
  const [baseIn, setBaseIn] = useState('255');
  const [fromBase, setFromBase] = useState(10);
  const [wordCurrency, setWordCurrency] = useState<'INR' | 'USD'>('INR');

  useEffect(() => {
    if (preset === 'temperature-converter') setValIn(25);
    else if (preset === 'roman-numerals') setValIn(2026);
    else if (preset === 'amount-in-words') setValIn(125450);
    else if (preset === 'number-to-words') setValIn(42500);
    else setValIn(10);

    if (preset === 'quadratic-solver') { setANum(1); setBNum(-5); setCNum(6); }
    else if (preset === 'factorial-calculator') { setANum(10); }
    else if (preset === 'prime-checker') { setANum(97); }
    else if (preset === 'exponent-calculator') { setANum(2); setBNum(10); }
    else if (preset === 'logarithm-calculator') { setANum(1000); setBNum(10); }
    else if (preset === 'modulo-calculator') { setANum(100); setBNum(7); }
    else if (preset === 'fraction-calculator') { setANum(48); setBNum(18); }
    else if (preset === 'gcd-lcm') { setANum(24); setBNum(36); }
    setUnitIdx(preset === 'speed-converter' || preset === 'area-converter' || preset === 'volume-converter' ? 1 : 2);
  }, [preset]);

  const unitList = UNIT_TABLES[preset];
  const gcd = (x: number, y: number): number => {
    let a = Math.round(Math.abs(x)), b = Math.round(Math.abs(y));
    while (b !== 0) { const t = b; b = a % b; a = t; }
    return a || 1;
  };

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
    const divisors: number[] = [];
    for (let d = 1; d * d <= n && divisors.length < 40; d++) {
      if (n % d === 0) {
        divisors.push(d);
        if (d !== n / d) divisors.push(n / d);
      }
    }
    divisors.sort((x, y) => x - y);
    let nextP = n + 1;
    while (!isPrimeNum(nextP) && nextP < n + 10000) nextP++;
    let prevP = n - 1;
    while (prevP >= 2 && !isPrimeNum(prevP)) prevP--;
    return { n, isPrime: factors.length === 1 && factors[0] === n, factors, divisors, nextP, prevP: prevP >= 2 ? prevP : null };
  }, [aNum]);

  return (
    <ToolShell
      title={TITLES[preset]}
      subtitle="Fast client-side math, conversions & engineering calculations"
      icon={Calculator}
      gradient="from-indigo-500 to-blue-600 shadow-indigo-200"
      maxWidth="max-w-4xl"
    >
      {/* ── SCIENTIFIC / FORMULA CALCULATOR ── */}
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
                  secondFn ? 'asin(' : 'sin(', secondFn ? 'acos(' : 'cos(', secondFn ? 'atan(' : 'tan(',
                  secondFn ? 'asinh(' : 'sinh(', secondFn ? 'acosh(' : 'cosh(', secondFn ? 'atanh(' : 'tanh(',
                  'log(', secondFn ? 'log2(' : 'log10(', 'sqrt(', '^', '!', ' mod ',
                  'nCr(', 'nPr(', 'gcd(', 'lcm(', 'floor(', 'ceil(',
                  'π', 'τ', 'e', 'φ', '(', ')',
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
                  <button key={idx} type="button" onClick={() => setExpr(item.expr)} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 text-left text-xs font-mono cursor-pointer">
                    <span className="truncate text-slate-600">{item.expr}</span>
                    <span className="font-bold text-indigo-700 shrink-0">= {item.res}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── UNIT CONVERTERS ── */}
      {unitList && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalcInput label="Input Value" value={valIn} onChange={setValIn} />
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">From Unit</label>
              <select value={unitIdx} onChange={(e) => setUnitIdx(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900">
                {unitList.map((u, i) => <option key={u.name} value={i}>{u.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unitList.map((u, idx) => {
              const converted = (valIn * (unitList[unitIdx]?.factor || 1)) / u.factor;
              const str = String(Number(converted.toPrecision(8)));
              return (
                <CalcStatCard
                  key={u.name}
                  label={u.name}
                  value={str}
                  tone={idx === unitIdx ? 'indigo' : 'slate'}
                  copyText={str}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ── TEMPERATURE CONVERTER ── */}
      {preset === 'temperature-converter' && (() => {
        const c = tempUnit === 'C' ? valIn : tempUnit === 'F' ? ((valIn - 32) * 5) / 9 : valIn - 273.15;
        const f = (c * 9) / 5 + 32;
        const k = c + 273.15;
        const tone: CalcTone = c <= 0 ? 'sky' : c <= 28 ? 'emerald' : c <= 45 ? 'amber' : 'rose';
        const pct = ((Math.min(100, Math.max(-20, c)) + 20) / 120) * 100;
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <CalcPresetPills
                label="Benchmarks"
                options={[
                  { label: 'Freezing (0°C)', active: tempUnit === 'C' && valIn === 0, onClick: () => { setTempUnit('C'); setValIn(0); } },
                  { label: 'Room (22°C)', active: tempUnit === 'C' && valIn === 22, onClick: () => { setTempUnit('C'); setValIn(22); } },
                  { label: 'Body (37°C)', active: tempUnit === 'C' && valIn === 37, onClick: () => { setTempUnit('C'); setValIn(37); } },
                  { label: 'Boiling (100°C)', active: tempUnit === 'C' && valIn === 100, onClick: () => { setTempUnit('C'); setValIn(100); } },
                ]}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CalcInput label="Temperature Value" value={valIn} onChange={setValIn} />
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Input Scale</label>
                  <select value={tempUnit} onChange={(e) => setTempUnit(e.target.value as 'C' | 'F' | 'K')} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900">
                    <option value="C">°C — Celsius</option>
                    <option value="F">°F — Fahrenheit</option>
                    <option value="K">K — Kelvin</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <CalcStatCard label="Celsius (°C)" value={`${c.toFixed(2)} °C`} tone={tempUnit === 'C' ? 'indigo' : 'sky'} copyText={`${c.toFixed(2)} °C`} />
              <CalcStatCard label="Fahrenheit (°F)" value={`${f.toFixed(2)} °F`} tone={tempUnit === 'F' ? 'indigo' : 'amber'} copyText={`${f.toFixed(2)} °F`} />
              <CalcStatCard label="Kelvin (K)" value={`${k.toFixed(2)} K`} tone={tempUnit === 'K' ? 'indigo' : 'violet'} copyText={`${k.toFixed(2)} K`} />
            </div>

            <CalcGaugeBar
              title="Thermal Reference Scale (°C)"
              valueLabel={`${c.toFixed(1)} °C`}
              percent={pct}
              badge={{ text: c <= 0 ? 'Freezing' : c <= 28 ? 'Mild / Room' : c <= 45 ? 'Hot' : 'Extreme Heat', tone }}
              zones={[
                { label: 'Cold', range: '≤ 0°C', color: 'bg-sky-400', flex: 17 },
                { label: 'Mild', range: '1–28°C', color: 'bg-emerald-500', flex: 25 },
                { label: 'Warm', range: '29–45°C', color: 'bg-amber-400', flex: 18 },
                { label: 'Boiling+', range: '45–100°C', color: 'bg-rose-500', flex: 40 },
              ]}
            />
          </div>
        );
      })()}

      {/* ── ASPECT RATIO / DPI / RESOLUTION ── */}
      {['aspect-ratio', 'dpi-calculator', 'resolution-calculator'].includes(preset) && (() => {
        const g = gcd(wPx, hPx);
        const rw = Math.round(wPx / g), rh = Math.round(hPx / g);
        const ppi = Math.hypot(wPx, hPx) / Math.max(0.5, diagIn);
        const mp = (wPx * hPx) / 1e6;
        const dotPitch = 25.4 / Math.max(1, ppi);
        const previewW = 160;
        const previewH = Math.max(44, Math.min(140, Math.round(previewW * (hPx / Math.max(1, wPx)))));

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <CalcPresetPills
                label="Screens"
                options={[
                  { label: '1080p FHD (24")', active: wPx === 1920 && hPx === 1080, onClick: () => { setWPx(1920); setHPx(1080); setDiagIn(24); } },
                  { label: '1440p QHD (27")', active: wPx === 2560 && hPx === 1440, onClick: () => { setWPx(2560); setHPx(1440); setDiagIn(27); } },
                  { label: '4K UHD (32")', active: wPx === 3840 && hPx === 2160, onClick: () => { setWPx(3840); setHPx(2160); setDiagIn(32); } },
                  { label: 'Mobile 9:16 (6.1")', active: wPx === 1170 && hPx === 2532, onClick: () => { setWPx(1170); setHPx(2532); setDiagIn(6.1); } },
                ]}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CalcInput label="Width" value={wPx} onChange={(v) => setWPx(Math.max(1, Math.round(v)))} suffix="px" min={1} />
                <CalcInput label="Height" value={hPx} onChange={(v) => setHPx(Math.max(1, Math.round(v)))} suffix="px" min={1} />
                <CalcInput label="Screen Diagonal" value={diagIn} onChange={(v) => setDiagIn(Math.max(0.5, v))} suffix="in" min={1} step={0.1} />
              </div>
            </div>

            <CalcHero
              label={preset === 'dpi-calculator' ? 'Pixel Density (PPI / DPI)' : 'Aspect Ratio & Screen Metrics'}
              value={preset === 'dpi-calculator' ? `${ppi.toFixed(1)} PPI` : `${rw} : ${rh}`}
              badge={`${mp.toFixed(2)} MP`}
              sublabel={`${fmtNum(wPx, 0)} × ${fmtNum(hPx, 0)} (${fmtNum(wPx * hPx, 0)} pixels) · Dot pitch ${dotPitch.toFixed(3)} mm`}
              tone="indigo"
              copyText={`${wPx}x${hPx} | Aspect ${rw}:${rh} | ${ppi.toFixed(1)} PPI | ${mp.toFixed(2)} MP`}
              secondary={[
                { label: 'Aspect Ratio', value: `${rw} : ${rh}` },
                { label: 'Pixel Density', value: `${ppi.toFixed(1)} PPI` },
                { label: 'Print @ 300 DPI', value: `${(wPx / 300).toFixed(1)}" × ${(hPx / 300).toFixed(1)}"` },
              ]}
            />

            <div className="rounded-xl border border-slate-200/80 bg-white p-4 flex flex-col items-center justify-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Live Frame Preview</span>
              <div style={{ width: previewW, height: previewH }} className="rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-black text-xs flex flex-col items-center justify-center shadow-md">
                <span>{rw} : {rh}</span>
                <span className="text-[10px] font-medium text-white/80">{wPx}×{hPx}</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── NUMBER BASE / ROMAN / WORDS / AMOUNT IN WORDS ── */}
      {['number-base-converter', 'roman-numerals', 'number-to-words', 'amount-in-words'].includes(preset) && (
        <div className="space-y-4">
          {preset === 'number-base-converter' ? (() => {
            const n = parseInt(baseIn.trim(), fromBase);
            const valid = !Number.isNaN(n);
            return (
              <>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">Input Value</label>
                    <input value={baseIn} onChange={(e) => setBaseIn(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold text-slate-900" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">Input Base</label>
                    <select value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900">
                      <option value={10}>Decimal (Base 10)</option>
                      <option value={2}>Binary (Base 2)</option>
                      <option value={8}>Octal (Base 8)</option>
                      <option value={16}>Hexadecimal (Base 16)</option>
                    </select>
                  </div>
                </div>
                {!valid ? (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                    Invalid digits for Base {fromBase}.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <CalcStatCard label="Decimal (Base 10)" value={n.toString(10)} tone="indigo" copyText={n.toString(10)} />
                    <CalcStatCard label="Hexadecimal (Base 16)" value={`0x${n.toString(16).toUpperCase()}`} tone="violet" copyText={n.toString(16).toUpperCase()} />
                    <CalcStatCard label="Octal (Base 8)" value={`0o${n.toString(8)}`} tone="sky" copyText={n.toString(8)} />
                    <CalcStatCard label="Binary (Base 2)" value={n.toString(2)} hint={`${n.toString(2).length} bits`} tone="emerald" copyText={n.toString(2)} />
                  </div>
                )}
              </>
            );
          })() : (() => {
            const whole = Math.floor(Math.abs(valIn));
            const paise = Math.round((Math.abs(valIn) - whole) * 100);
            const resultText =
              preset === 'roman-numerals'
                ? toRoman(valIn)
                : preset === 'amount-in-words'
                ? wordCurrency === 'INR'
                  ? `${titleCase(numToIndianWords(whole))} Rupees${paise > 0 ? ` and ${titleCase(numToIndianWords(paise))} Paise` : ''} Only`
                  : `${titleCase(numToWords(whole))} Dollars${paise > 0 ? ` and ${titleCase(numToWords(paise))} Cents` : ''} Only`
                : titleCase(numToWords(valIn));

            return (
              <>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
                  {preset === 'amount-in-words' && (
                    <CalcPresetPills
                      label="Currency Format"
                      options={[
                        { label: 'INR (Lakhs / Crores)', active: wordCurrency === 'INR', onClick: () => setWordCurrency('INR') },
                        { label: 'USD (Thousands / Millions)', active: wordCurrency === 'USD', onClick: () => setWordCurrency('USD') },
                      ]}
                    />
                  )}
                  <CalcInput
                    label={preset === 'roman-numerals' ? 'Arabic Integer (1 – 3999)' : preset === 'amount-in-words' ? 'Cheque / Invoice Amount' : 'Enter Number'}
                    value={valIn}
                    onChange={setValIn}
                    prefix={preset === 'amount-in-words' ? (wordCurrency === 'INR' ? '₹' : '$') : undefined}
                    step={preset === 'amount-in-words' ? 0.01 : 1}
                  />
                </div>
                <CalcHero
                  label={preset === 'roman-numerals' ? 'Roman Numeral' : preset === 'amount-in-words' ? 'Written Cheque Amount' : 'Spelled Out Number'}
                  value={resultText}
                  badge={preset === 'amount-in-words' ? `${wordCurrency === 'INR' ? '₹' : '$'}${fmtNum(valIn)}` : undefined}
                  tone="indigo"
                  copyText={resultText}
                />
              </>
            );
          })()}
        </div>
      )}

      {/* ── AVERAGE & WEIGHTED AVERAGE ── */}
      {preset === 'average-calculator' && (() => {
        const ns = numList.split(/[\s,;]+/).filter(Boolean).map(Number).filter((x) => !Number.isNaN(x));
        const sorted = [...ns].sort((x, y) => x - y);
        const count = ns.length;
        const sum = ns.reduce((acc, x) => acc + x, 0);
        const mean = count ? sum / count : 0;
        const median = count ? (count % 2 === 1 ? sorted[(count - 1) / 2] : (sorted[count / 2 - 1] + sorted[count / 2]) / 2) : 0;
        const min = count ? sorted[0] : 0;
        const max = count ? sorted[count - 1] : 0;
        const variance = count ? ns.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0) / count : 0;
        const stdDev = Math.sqrt(variance);
        const freq = new Map<number, number>();
        ns.forEach((n) => freq.set(n, (freq.get(n) ?? 0) + 1));
        let maxF = 0;
        freq.forEach((f) => { if (f > maxF) maxF = f; });
        const modes = maxF > 1 ? Array.from(freq.entries()).filter(([, f]) => f === maxF).map(([k]) => k) : [];

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Numbers (comma, space, or newline separated)</label>
              <textarea value={numList} onChange={(e) => setNumList(e.target.value)} rows={3} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-semibold focus:bg-white" />
            </div>

            <CalcHero
              label="Arithmetic Mean (Average)"
              value={fmtNum(mean, 4)}
              badge={`${count} values`}
              sublabel={`Sum = ${fmtNum(sum, 4)} · Median = ${fmtNum(median, 4)} · Std Dev = ${fmtNum(stdDev, 4)}`}
              tone="indigo"
              copyText={`Mean: ${mean.toFixed(4)} | Median: ${median.toFixed(4)} | Sum: ${sum} | Count: ${count} | Std Dev: ${stdDev.toFixed(4)}`}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <CalcStatCard label="Median" value={fmtNum(median, 4)} tone="violet" />
              <CalcStatCard label="Mode" value={modes.length ? modes.join(', ') : 'None'} hint={modes.length ? `${maxF}× frequency` : 'All unique'} tone="sky" />
              <CalcStatCard label="Min / Max" value={`${fmtNum(min)} / ${fmtNum(max)}`} hint={`Range: ${fmtNum(max - min)}`} tone="emerald" />
              <CalcStatCard label="Std Deviation (SD)" value={fmtNum(stdDev, 4)} hint={`Variance: ${fmtNum(variance, 2)}`} tone="amber" />
            </div>
          </div>
        );
      })()}

      {preset === 'weighted-average' && (() => {
        const totalW = weightRows.reduce((s, r) => s + Math.max(0, r.weight), 0);
        const weightedSum = weightRows.reduce((s, r) => s + r.val * Math.max(0, r.weight), 0);
        const wAvg = totalW > 0 ? weightedSum / totalW : 0;
        const simpleAvg = weightRows.length ? weightRows.reduce((s, r) => s + r.val, 0) / weightRows.length : 0;

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
              <div className="grid grid-cols-12 gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                <span className="col-span-5">Item / Component</span>
                <span className="col-span-3">Score / Value</span>
                <span className="col-span-3">Weight</span>
                <span className="col-span-1" />
              </div>
              {weightRows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input value={row.label} onChange={(e) => setWeightRows((p) => p.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))} className="col-span-5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold" />
                  <NumericInput value={row.val} allowNegative={true} onChange={(v) => setWeightRows((p) => p.map((x, i) => (i === idx ? { ...x, val: v } : x)))} className="col-span-3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums" />
                  <NumericInput value={row.weight} min={0} onChange={(v) => setWeightRows((p) => p.map((x, i) => (i === idx ? { ...x, weight: v } : x)))} className="col-span-3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums" />
                  <button type="button" onClick={() => setWeightRows((p) => p.filter((_, i) => i !== idx))} className="col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg justify-self-end cursor-pointer"><Trash2 size={14} /></button>
                </div>
              ))}
              <button type="button" onClick={() => setWeightRows((p) => [...p, { label: `Item ${p.length + 1}`, val: 80, weight: 10 }])} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                <Plus size={13} /> Add Row
              </button>
            </div>

            <CalcHero
              label="Weighted Average"
              value={fmtNum(wAvg, 4)}
              badge={`Total Weight: ${fmtNum(totalW)}`}
              sublabel={`Simple unweighted mean: ${fmtNum(simpleAvg, 4)} (Delta: ${wAvg - simpleAvg >= 0 ? '+' : ''}${fmtNum(wAvg - simpleAvg, 2)})`}
              tone="indigo"
              copyText={wAvg.toFixed(4)}
            />
          </div>
        );
      })()}

      {/* ── NUMBER THEORY & ALGEBRA TOOLS ── */}
      {preset === 'prime-checker' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <CalcInput label="Positive Integer to Inspect" value={aNum} onChange={(v) => setANum(Math.max(2, Math.floor(Math.abs(v) || 2)))} min={2} />
          </div>
          <CalcHero
            label="Primality Verdict"
            value={`${fmtNum(primeInfo.n, 0)} is ${primeInfo.isPrime ? 'PRIME' : 'COMPOSITE'}`}
            badge={`${primeInfo.divisors.length} Divisors`}
            sublabel={`Prime Factorization: ${primeInfo.factors.join(' × ')}`}
            tone={primeInfo.isPrime ? 'emerald' : 'amber'}
            copyText={`${primeInfo.n} is ${primeInfo.isPrime ? 'PRIME' : 'COMPOSITE'} (${primeInfo.factors.join(' × ')})`}
            secondary={[
              { label: 'Previous Prime', value: primeInfo.prevP ? fmtNum(primeInfo.prevP, 0) : 'None' },
              { label: 'Next Prime', value: fmtNum(primeInfo.nextP, 0) },
              { label: 'Prime Factors', value: String(primeInfo.factors.length) },
            ]}
          />
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">All Divisors</div>
            <div className="flex flex-wrap gap-1.5">
              {primeInfo.divisors.map((d) => (
                <span key={d} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-mono font-bold text-slate-700">{d}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {preset === 'gcd-lcm' && (() => {
        const ia = Math.round(Math.abs(aNum)) || 1, ib = Math.round(Math.abs(bNum)) || 1;
        const g = gcd(ia, ib);
        const l = Math.abs(ia * ib) / g;
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label="Integer A" value={aNum} onChange={setANum} />
              <CalcInput label="Integer B" value={bNum} onChange={setBNum} />
            </div>
            <CalcHero
              label="Greatest Common Divisor & Least Common Multiple"
              value={`GCD = ${fmtNum(g, 0)}  ·  LCM = ${fmtNum(l, 0)}`}
              badge={g === 1 ? 'Coprime Numbers' : `Simplified Ratio ${ia / g} : ${ib / g}`}
              tone="indigo"
              copyText={`GCD(${ia}, ${ib}) = ${g} | LCM(${ia}, ${ib}) = ${l}`}
            />
            <CalcFormulaCard formula={`LCM(a, b) = |a × b| ÷ GCD(a, b) = (${ia} × ${ib}) ÷ ${g} = ${l}`} />
          </div>
        );
      })()}

      {preset === 'factorial-calculator' && (() => {
        const n = Math.min(170, Math.max(0, Math.floor(aNum)));
        let r = 1n;
        for (let i = 2n; i <= BigInt(n); i++) r *= i;
        const fullStr = r.toString();
        let zeros = 0;
        for (let d = 5; Math.floor(n / d) > 0; d *= 5) zeros += Math.floor(n / d);
        const sci = factorialNum(n);
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <CalcInput label="Integer n (0 – 170)" value={n} onChange={(v) => setANum(Math.min(170, Math.max(0, Math.floor(v))))} min={0} max={170} slider />
            </div>
            <CalcHero
              label={`Exact Factorial (${n}!)`}
              value={fullStr.length > 26 ? `${fullStr.slice(0, 18)}… (${fullStr.length} digits)` : fullStr}
              badge={`${fullStr.length} digits`}
              sublabel={`Scientific: ${Number.isFinite(sci) ? sci.toExponential(6) : 'Overflow'} · Trailing zeros: ${zeros}`}
              tone="violet"
              copyText={fullStr}
            />
            {fullStr.length > 26 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-700 break-all leading-relaxed">
                {fullStr}
              </div>
            )}
          </div>
        );
      })()}

      {preset === 'exponent-calculator' && (() => {
        const res = Math.pow(aNum, bNum);
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label="Base (a)" value={aNum} onChange={setANum} />
              <CalcInput label="Exponent (b)" value={bNum} onChange={setBNum} />
            </div>
            <CalcHero
              label={`Power Result (${aNum}^${bNum})`}
              value={Number.isFinite(res) ? (Math.abs(res) >= 1e12 ? res.toExponential(6) : fmtNum(res, 6)) : String(res)}
              badge={`Scientific: ${Number.isFinite(res) ? res.toExponential(4) : '∞'}`}
              tone="indigo"
              copyText={String(res)}
              secondary={[
                { label: 'Reciprocal (a^-b)', value: res !== 0 && Number.isFinite(res) ? (1 / res).toPrecision(6) : '—' },
                { label: 'Square (a²)', value: fmtNum(aNum * aNum, 4) },
                { label: 'Cube (a³)', value: fmtNum(aNum * aNum * aNum, 4) },
              ]}
            />
          </div>
        );
      })()}

      {preset === 'logarithm-calculator' && (() => {
        const x = Math.max(1e-12, aNum);
        const base = bNum > 0 && bNum !== 1 ? bNum : 10;
        const res = Math.log(x) / Math.log(base);
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <CalcPresetPills
                label="Common Bases"
                options={[
                  { label: 'Base 2 (log₂)', active: bNum === 2, onClick: () => setBNum(2) },
                  { label: 'Base e (ln)', active: Math.abs(bNum - Math.E) < 0.01, onClick: () => setBNum(Number(Math.E.toFixed(6))) },
                  { label: 'Base 10 (log₁₀)', active: bNum === 10, onClick: () => setBNum(10) },
                ]}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CalcInput label="Value (x > 0)" value={aNum} onChange={setANum} min={0.0001} />
                <CalcInput label="Base (b > 0, b ≠ 1)" value={bNum} onChange={setBNum} min={0.01} />
              </div>
            </div>
            <CalcHero
              label={`Logarithm log_${base}(${x})`}
              value={res.toFixed(6)}
              sublabel={`Verification: ${base}^${res.toFixed(4)} ≈ ${Math.pow(base, res).toPrecision(6)}`}
              tone="sky"
              copyText={res.toFixed(6)}
              secondary={[
                { label: 'Natural Log ln(x)', value: Math.log(x).toFixed(6) },
                { label: 'Common Log log₁₀(x)', value: Math.log10(x).toFixed(6) },
                { label: 'Binary Log log₂(x)', value: Math.log2(x).toFixed(6) },
              ]}
            />
          </div>
        );
      })()}

      {preset === 'modulo-calculator' && (() => {
        const divisor = bNum === 0 ? 1 : bNum;
        const q = Math.trunc(aNum / divisor);
        const rem = aNum % divisor;
        const eucRem = ((aNum % divisor) + Math.abs(divisor)) % Math.abs(divisor);
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label="Dividend (a)" value={aNum} onChange={setANum} />
              <CalcInput label="Divisor (b)" value={bNum} onChange={setBNum} />
            </div>
            <CalcHero
              label={`Modulo Remainder (${aNum} mod ${divisor})`}
              value={String(rem)}
              badge={rem === 0 ? 'Evenly Divisible ✓' : `Quotient = ${q}`}
              sublabel={`${aNum} = (${q} × ${divisor}) + ${rem} · Euclidean positive mod = ${eucRem}`}
              tone={rem === 0 ? 'emerald' : 'indigo'}
              copyText={String(rem)}
            />
          </div>
        );
      })()}

      {preset === 'quadratic-solver' && (() => {
        const disc = bNum * bNum - 4 * aNum * cNum;
        const valid = aNum !== 0;
        const vertexX = valid ? -bNum / (2 * aNum) : 0;
        const vertexY = valid ? aNum * vertexX * vertexX + bNum * vertexX + cNum : 0;
        let rootsDisplay = 'Coefficient a cannot be 0';
        let nature = 'Linear (not quadratic)';
        let tone: CalcTone = 'amber';
        if (valid) {
          if (disc > 0) {
            const x1 = (-bNum + Math.sqrt(disc)) / (2 * aNum);
            const x2 = (-bNum - Math.sqrt(disc)) / (2 * aNum);
            rootsDisplay = `x₁ = ${x1.toFixed(4)}  ,  x₂ = ${x2.toFixed(4)}`;
            nature = '2 Distinct Real Roots';
            tone = 'emerald';
          } else if (disc === 0) {
            rootsDisplay = `x = ${(-bNum / (2 * aNum)).toFixed(4)}`;
            nature = '1 Repeated Real Root';
            tone = 'indigo';
          } else {
            const real = (-bNum / (2 * aNum)).toFixed(3);
            const imag = (Math.sqrt(-disc) / Math.abs(2 * aNum)).toFixed(3);
            rootsDisplay = `x₁ = ${real} + ${imag}i  ,  x₂ = ${real} − ${imag}i`;
            nature = '2 Complex Conjugate Roots';
            tone = 'violet';
          }
        }
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="text-center py-2 px-4 rounded-xl bg-slate-50 font-mono text-base font-black text-slate-800">
                {aNum}x² {bNum >= 0 ? '+' : '−'} {Math.abs(bNum)}x {cNum >= 0 ? '+' : '−'} {Math.abs(cNum)} = 0
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CalcInput label="Coefficient a (x²)" value={aNum} onChange={setANum} />
                <CalcInput label="Coefficient b (x)" value={bNum} onChange={setBNum} />
                <CalcInput label="Constant c" value={cNum} onChange={setCNum} />
              </div>
            </div>
            <CalcHero
              label="Quadratic Roots"
              value={rootsDisplay}
              badge={nature}
              sublabel={`Discriminant Δ = b² − 4ac = ${fmtNum(disc, 4)}`}
              tone={tone}
              copyText={rootsDisplay}
              secondary={[
                { label: 'Discriminant (Δ)', value: fmtNum(disc, 2) },
                { label: 'Vertex (h, k)', value: valid ? `(${vertexX.toFixed(2)}, ${vertexY.toFixed(2)})` : '—' },
                { label: 'Parabola Opens', value: !valid ? '—' : aNum > 0 ? 'Upward (Min)' : 'Downward (Max)' },
              ]}
            />
            <CalcFormulaCard formula="x = (−b ± √(b² − 4ac)) ÷ (2a)" />
          </div>
        );
      })()}

      {preset === 'fraction-calculator' && (() => {
        const den = bNum === 0 ? 1 : bNum;
        const g = gcd(aNum, den);
        const sn = Math.round(aNum / g);
        const sd = Math.round(den / g);
        const dec = aNum / den;
        const whole = Math.trunc(sn / sd);
        const rem = Math.abs(sn % sd);
        const mixed = Math.abs(sn) >= Math.abs(sd) && rem !== 0 ? `${whole} ${rem}/${Math.abs(sd)}` : `${sn}/${sd}`;

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label="Numerator" value={aNum} onChange={setANum} />
              <CalcInput label="Denominator" value={bNum} onChange={setBNum} />
            </div>
            <CalcHero
              label="Simplified Fraction"
              value={`${sn} / ${sd}`}
              badge={`GCD = ${g}`}
              sublabel={`Decimal: ${dec.toFixed(6)} · Percentage: ${(dec * 100).toFixed(2)}%`}
              tone="indigo"
              copyText={`${sn}/${sd} (${dec.toFixed(4)})`}
              secondary={[
                { label: 'Mixed Number', value: mixed },
                { label: 'Decimal Value', value: dec.toFixed(4) },
                { label: 'Percentage', value: `${(dec * 100).toFixed(2)}%` },
              ]}
            />
          </div>
        );
      })()}
    </ToolShell>
  );
};
