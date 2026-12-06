import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import JsBarcode from 'jsbarcode';
import { QrCode, Clock, Calculator, Dices, Download, Play, Pause, RotateCcw, Flag, ArrowRightLeft } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { downloadBlob, downloadDataUrl, loadImageElement } from '../shared/download';
import {
  CalcHero,
  CalcStatCard,
  CalcInput,
  CalcPresetPills,
  CalcSplitBar,
  CalcGaugeBar,
  CalcFormulaCard,
  CalcTable,
  fmtNum,
  fmtCurrency,
  type CalcTone,
} from '../shared/CalcUI';

export type TimeFinanceQrPreset =
  | 'percentage-change' | 'ratio-calculator' | 'proportion-calculator' | 'compound-interest'
  | 'cagr-calculator' | 'simple-interest' | 'inflation-calculator' | 'savings-goal' | 'rule-of-72'
  | 'unit-price' | 'vat-calculator' | 'discount-calculator' | 'tip-calculator' | 'split-bill'
  | 'mortgage-calculator' | 'bmi-calculator' | 'calorie-calculator' | 'age-calculator'
  | 'fuel-cost-calculator' | 'electricity-cost-calculator' | 'pace-calculator'
  | 'time-calculator' | 'date-difference' | 'add-days' | 'timezone-converter' | 'world-clock'
  | 'week-number' | 'iso-8601-formatter' | 'relative-time' | 'countdown-timer' | 'duration-calculator'
  | 'working-days' | 'stopwatch' | 'timer' | 'pomodoro-timer'
  | 'qr-generator' | 'wifi-qr' | 'vcard-qr' | 'qr-scanner' | 'barcode-generator' | 'ean-barcode' | 'upc-barcode'
  | 'random-number' | 'random-color' | 'random-name' | 'random-picker' | 'dice-roller';

const TITLES: Record<TimeFinanceQrPreset, { title: string; subtitle: string; gradient: string }> = {
  'percentage-change': { title: 'Percentage Change Calculator', subtitle: 'Calculate percentage increase, decrease, absolute delta, and growth multiplier', gradient: 'from-indigo-500 to-violet-600 shadow-indigo-200' },
  'ratio-calculator': { title: 'Ratio Simplifier & Aspect Preview', subtitle: 'Simplify any ratio to lowest terms with live proportional preview & scaled sizes', gradient: 'from-indigo-500 to-blue-600 shadow-indigo-200' },
  'proportion-calculator': { title: 'Proportion Solver (A : B = C : X)', subtitle: 'Solve cross-multiplication proportions instantly with step-by-step verification', gradient: 'from-violet-500 to-indigo-600 shadow-violet-200' },
  'compound-interest': { title: 'Compound Interest Calculator', subtitle: 'Project wealth growth across compounding frequencies with yearly breakdown', gradient: 'from-emerald-500 to-teal-600 shadow-emerald-200' },
  'cagr-calculator': { title: 'CAGR Growth Calculator', subtitle: 'Measure Compound Annual Growth Rate, total return multiplier, and yearly path', gradient: 'from-emerald-500 to-cyan-600 shadow-emerald-200' },
  'simple-interest': { title: 'Simple Interest Calculator', subtitle: 'Calculate flat interest, monthly accruals, and total maturity payout', gradient: 'from-sky-500 to-indigo-600 shadow-sky-200' },
  'inflation-calculator': { title: 'Inflation Future Cost Calculator', subtitle: 'See future price equivalent and purchasing power erosion over time', gradient: 'from-amber-500 to-orange-600 shadow-amber-200' },
  'savings-goal': { title: 'Savings Goal Planner', subtitle: 'Find exact monthly contributions needed to hit your target corpus', gradient: 'from-teal-500 to-emerald-600 shadow-teal-200' },
  'rule-of-72': { title: 'Rule of 72 Doubling Time', subtitle: 'Estimate how fast an investment doubles, triples, or quadruples', gradient: 'from-indigo-500 to-purple-600 shadow-indigo-200' },
  'unit-price': { title: 'Unit Price Comparator', subtitle: 'Compare two pack sizes side-by-side to spot the best value & exact savings', gradient: 'from-emerald-500 to-indigo-600 shadow-emerald-200' },
  'vat-calculator': { title: 'VAT / GST / Sales Tax Calculator', subtitle: 'Add or reverse-extract tax with instant net price & CGST/SGST split', gradient: 'from-blue-500 to-indigo-600 shadow-blue-200' },
  'discount-calculator': { title: 'Discount & Sale Price Calculator', subtitle: 'Compute final checkout price, instant savings, and optional extra tax', gradient: 'from-rose-500 to-pink-600 shadow-rose-200' },
  'tip-calculator': { title: 'Tip Calculator', subtitle: 'Calculate restaurant tips, total bill, and fair per-person split', gradient: 'from-amber-500 to-rose-500 shadow-amber-200' },
  'split-bill': { title: 'Split Bill Calculator', subtitle: 'Split group bills with custom tip percentages and clear per-person totals', gradient: 'from-indigo-500 to-teal-600 shadow-indigo-200' },
  'mortgage-calculator': { title: 'Mortgage Payment Calculator', subtitle: 'Calculate monthly mortgage payment, down payment LTV, and yearly amortization', gradient: 'from-blue-600 to-indigo-700 shadow-blue-200' },
  'bmi-calculator': { title: 'BMI Calculator', subtitle: 'Body Mass Index, WHO health range gauge, ideal weight range & ponderal index', gradient: 'from-emerald-500 to-teal-600 shadow-emerald-200' },
  'calorie-calculator': { title: 'Daily Calorie (TDEE) & Macro Calculator', subtitle: 'Mifflin-St Jeor BMR, activity-adjusted TDEE, weight goals & macro breakdown', gradient: 'from-rose-500 to-orange-500 shadow-rose-200' },
  'age-calculator': { title: 'Exact Age Calculator', subtitle: 'Exact years, months, days, next birthday countdown, weekday & zodiac sign', gradient: 'from-violet-500 to-indigo-600 shadow-violet-200' },
  'fuel-cost-calculator': { title: 'Fuel Trip Cost Calculator', subtitle: 'Estimate fuel required, trip budget, cost per km, passenger split & CO₂ emissions', gradient: 'from-amber-500 to-orange-600 shadow-amber-200' },
  'electricity-cost-calculator': { title: 'Electricity Cost Calculator', subtitle: 'Calculate appliance kWh usage and daily, weekly, monthly & yearly power bills', gradient: 'from-sky-500 to-indigo-600 shadow-sky-200' },
  'pace-calculator': { title: 'Running Pace & Race Split Calculator', subtitle: 'Compute pace per km/mile, running speed, and predicted 5K–Marathon finish times', gradient: 'from-emerald-500 to-sky-600 shadow-emerald-200' },
  'time-calculator': { title: 'Time Duration Adder', subtitle: 'Add or subtract hours, minutes, and seconds cleanly', gradient: 'from-indigo-500 to-sky-600 shadow-indigo-200' },
  'date-difference': { title: 'Date Difference Calculator', subtitle: 'Exact days, weeks, months, hours, and working days between two dates', gradient: 'from-indigo-500 to-violet-600 shadow-indigo-200' },
  'add-days': { title: 'Add / Subtract Days Calculator', subtitle: 'Jump forward or backward from any date by days, weeks, or months', gradient: 'from-sky-500 to-indigo-600 shadow-sky-200' },
  'timezone-converter': { title: 'Timezone Converter', subtitle: 'Compare live date & time across major global timezones simultaneously', gradient: 'from-blue-500 to-teal-600 shadow-blue-200' },
  'world-clock': { title: 'World Clock', subtitle: 'Live synchronized clocks across major international cities', gradient: 'from-indigo-500 to-cyan-600 shadow-indigo-200' },
  'week-number': { title: 'ISO Week Number Finder', subtitle: 'Find ISO-8601 week number, day of year, quarter & remaining days', gradient: 'from-violet-500 to-indigo-600 shadow-violet-200' },
  'iso-8601-formatter': { title: 'ISO-8601 Date Formatter', subtitle: 'Convert dates into ISO-8601, UTC, RFC-2822 & Unix timestamps', gradient: 'from-slate-700 to-indigo-700 shadow-slate-200' },
  'relative-time': { title: 'Relative Time Calculator', subtitle: 'Calculate how far in the past or future any date sits from today', gradient: 'from-indigo-500 to-teal-600 shadow-indigo-200' },
  'countdown-timer': { title: 'Event Countdown Calculator', subtitle: 'Days, hours, minutes & weeks remaining until your target date', gradient: 'from-rose-500 to-indigo-600 shadow-rose-200' },
  'duration-calculator': { title: 'Duration Calculator', subtitle: 'Measure elapsed calendar days, business days, weeks, and total hours', gradient: 'from-indigo-500 to-blue-600 shadow-indigo-200' },
  'working-days': { title: 'Business / Working Days Counter', subtitle: 'Count Mon–Fri working days vs weekend days between any two dates', gradient: 'from-emerald-500 to-indigo-600 shadow-emerald-200' },
  'stopwatch': { title: 'Precision Stopwatch', subtitle: 'Millisecond stopwatch with split lap history and delta tracking', gradient: 'from-indigo-500 to-blue-600 shadow-indigo-200' },
  'timer': { title: 'Countdown Timer', subtitle: 'Visual circular countdown timer with one-click quick presets', gradient: 'from-rose-500 to-amber-500 shadow-rose-200' },
  'pomodoro-timer': { title: 'Pomodoro Focus Timer', subtitle: '25-minute focus sprints with 5-minute short breaks and 15-minute long breaks', gradient: 'from-rose-500 to-red-600 shadow-rose-200' },
  'qr-generator': { title: 'QR Code Generator', subtitle: 'Create high-resolution QR codes locally and export PNG instantly', gradient: 'from-indigo-500 to-teal-600 shadow-indigo-200' },
  'wifi-qr': { title: 'WiFi QR Code Generator', subtitle: 'Generate a scannable WiFi QR code so guests join in one tap', gradient: 'from-sky-500 to-indigo-600 shadow-sky-200' },
  'vcard-qr': { title: 'vCard Contact QR Generator', subtitle: 'Share contact details via a scannable vCard QR code', gradient: 'from-violet-500 to-indigo-600 shadow-violet-200' },
  'qr-scanner': { title: 'QR & Barcode Scanner', subtitle: 'Decode QR codes and barcodes from uploaded images privately', gradient: 'from-emerald-500 to-teal-600 shadow-emerald-200' },
  'barcode-generator': { title: 'Barcode Generator (CODE128)', subtitle: 'Generate crisp vector CODE128 barcodes and download as SVG', gradient: 'from-slate-700 to-indigo-700 shadow-slate-200' },
  'ean-barcode': { title: 'EAN-13 Barcode Generator', subtitle: 'Create retail EAN-13 barcodes locally and export as SVG', gradient: 'from-slate-700 to-indigo-700 shadow-slate-200' },
  'upc-barcode': { title: 'UPC Barcode Generator', subtitle: 'Create UPC product barcodes locally and export as SVG', gradient: 'from-slate-700 to-indigo-700 shadow-slate-200' },
  'random-number': { title: 'Random Number Generator', subtitle: 'Generate cryptographically fair random numbers within any range', gradient: 'from-indigo-500 to-violet-600 shadow-indigo-200' },
  'random-color': { title: 'Random Color Generator', subtitle: 'Discover random hex & RGB colors with live swatch preview', gradient: 'from-pink-500 to-violet-600 shadow-pink-200' },
  'random-name': { title: 'Random Name Generator', subtitle: 'Generate realistic placeholder names in one click', gradient: 'from-indigo-500 to-teal-600 shadow-indigo-200' },
  'random-picker': { title: 'Random List Picker', subtitle: 'Pick a fair random winner from your custom list of choices', gradient: 'from-amber-500 to-rose-500 shadow-amber-200' },
  'dice-roller': { title: 'Dice Roller', subtitle: 'Roll 1 to 10 six-sided dice with visual pips and roll totals', gradient: 'from-indigo-500 to-emerald-600 shadow-indigo-200' },
};

function getDefaults(preset: TimeFinanceQrPreset): { a: number; b: number; c: number; d: number } {
  switch (preset) {
    case 'bmi-calculator': return { a: 70, b: 172, c: 0, d: 0 };
    case 'calorie-calculator': return { a: 72, b: 175, c: 28, d: 1.55 };
    case 'fuel-cost-calculator': return { a: 350, b: 18, c: 105, d: 1 };
    case 'electricity-cost-calculator': return { a: 1500, b: 6, c: 8, d: 30 };
    case 'pace-calculator': return { a: 10, b: 52, c: 30, d: 0 };
    case 'compound-interest': return { a: 100000, b: 12, c: 10, d: 12 };
    case 'simple-interest': return { a: 100000, b: 8.5, c: 5, d: 0 };
    case 'cagr-calculator': return { a: 100000, b: 250000, c: 5, d: 0 };
    case 'inflation-calculator': return { a: 100000, b: 6, c: 10, d: 0 };
    case 'savings-goal': return { a: 1000000, b: 10, c: 5, d: 50000 };
    case 'rule-of-72': return { a: 100000, b: 10, c: 0, d: 0 };
    case 'mortgage-calculator': return { a: 5000000, b: 8.5, c: 20, d: 1000000 };
    case 'discount-calculator': return { a: 2499, b: 25, c: 0, d: 0 };
    case 'vat-calculator': return { a: 10000, b: 18, c: 0, d: 0 };
    case 'tip-calculator': return { a: 2400, b: 15, c: 4, d: 0 };
    case 'split-bill': return { a: 3600, b: 10, c: 4, d: 0 };
    case 'percentage-change': return { a: 1200, b: 1560, c: 0, d: 0 };
    case 'ratio-calculator': return { a: 1920, b: 1080, c: 0, d: 0 };
    case 'proportion-calculator': return { a: 4, b: 3, c: 1200, d: 0 };
    case 'unit-price': return { a: 240, b: 500, c: 420, d: 1000 };
    case 'random-number': return { a: 1, b: 100, c: 1, d: 0 };
    case 'dice-roller': return { a: 1, b: 6, c: 2, d: 0 };
    default: return { a: 10000, b: 8.5, c: 5, d: 0 };
  }
}

function getZodiac(month: number, day: number): string {
  const signs: [string, number, number][] = [
    ['Capricorn ♑', 1, 19], ['Aquarius ♒', 2, 18], ['Pisces ♓', 3, 20], ['Aries ♈', 4, 19],
    ['Taurus ♉', 5, 20], ['Gemini ♊', 6, 20], ['Cancer ♋', 7, 22], ['Leo ♌', 8, 22],
    ['Virgo ♍', 9, 22], ['Libra ♎', 10, 22], ['Scorpio ♏', 11, 21], ['Sagittarius ♐', 12, 21],
  ];
  for (const [name, m, d] of signs) {
    if (month === m && day <= d) return name;
    if (month === m && day > d) {
      const idx = signs.findIndex((s) => s[0] === name);
      return signs[(idx + 1) % 12][0];
    }
  }
  return 'Capricorn ♑';
}

const gcd = (x: number, y: number): number => {
  let a = Math.round(Math.abs(x));
  let b = Math.round(Math.abs(y));
  while (b !== 0) { const t = b; b = a % b; a = t; }
  return a || 1;
};

const formatPace = (mins: number): string => {
  if (!Number.isFinite(mins) || mins <= 0) return '0:00';
  const totalSec = Math.round(mins * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const TimeFinanceQrStudio: React.FC<{ preset?: TimeFinanceQrPreset }> = ({ preset = 'qr-generator' }) => {
  const init = getDefaults(preset);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [c, setC] = useState(init.c);
  const [d, setD] = useState(init.d);

  // Extra mode states for rich calculators
  const [currency, setCurrency] = useState('₹');
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [roundTrip, setRoundTrip] = useState(false);
  const [vatMode, setVatMode] = useState<'add' | 'remove'>('add');
  const [paceHrs, setPaceHrs] = useState(0);

  // Date & Time state
  const todayIso = new Date().toISOString().slice(0, 10);
  const [date1, setDate1] = useState(preset === 'age-calculator' ? '1996-06-15' : todayIso);
  const [date2, setDate2] = useState(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 90);
    return dt.toISOString().slice(0, 10);
  });
  const [daysOffset, setDaysOffset] = useState(30);
  const [tz, setTz] = useState('Asia/Kolkata');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [timeA, setTimeA] = useState({ h: 2, m: 45, s: 30 });
  const [timeB, setTimeB] = useState({ h: 1, m: 30, s: 45 });
  const [timeOp, setTimeOp] = useState<'add' | 'sub'>('add');

  // Timer/Stopwatch state
  const [running, setRunning] = useState(false);
  const [pomoMode, setPomoMode] = useState<'work' | 'short' | 'long'>('work');
  const [timerInitMs, setTimerInitMs] = useState(preset === 'pomodoro-timer' ? 25 * 60 * 1000 : preset === 'timer' ? 5 * 60 * 1000 : 0);
  const [ms, setMs] = useState(preset === 'pomodoro-timer' ? 25 * 60 * 1000 : preset === 'timer' ? 5 * 60 * 1000 : 0);
  const [laps, setLaps] = useState<number[]>([]);

  // QR & Barcode state
  const [qrText, setQrText] = useState('https://zezhatools.com');
  const [wifiSsid, setWifiSsid] = useState('ZezhaOffice');
  const [wifiPass, setWifiPass] = useState('secret123');
  const [vcardName, setVcardName] = useState('RajeshKanna S');
  const [vcardPhone, setVcardPhone] = useState('+919876543210');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [scanResult, setScanResult] = useState('');
  const [barcodeVal, setBarcodeVal] = useState(preset === 'ean-barcode' ? '5901234123457' : preset === 'upc-barcode' ? '012345678905' : 'ZEZHA-2026');
  const barcodeSvgRef = useRef<SVGSVGElement>(null);

  // Random state
  const [pickInput, setPickInput] = useState('Pizza\nBiryani\nTacos\nSushi\nDosa');
  const [randOut, setRandOut] = useState('');
  const [diceRolls, setDiceRolls] = useState<number[]>([4, 6]);

  // Reset sensible defaults whenever the active preset changes
  useEffect(() => {
    const def = getDefaults(preset);
    setA(def.a);
    setB(def.b);
    setC(def.c);
    setD(def.d);
    setPaceHrs(0);
    setRoundTrip(false);
    setUnitSystem('metric');
    if (preset === 'age-calculator') {
      setDate1('1996-06-15');
      setDate2(new Date().toISOString().slice(0, 10));
    }
    if (preset === 'pomodoro-timer') {
      setRunning(false);
      setPomoMode('work');
      setTimerInitMs(25 * 60 * 1000);
      setMs(25 * 60 * 1000);
    } else if (preset === 'timer') {
      setRunning(false);
      setTimerInitMs(5 * 60 * 1000);
      setMs(5 * 60 * 1000);
    } else if (preset === 'stopwatch') {
      setRunning(false);
      setMs(0);
      setLaps([]);
    }
  }, [preset]);

  const isQr = ['qr-generator', 'wifi-qr', 'vcard-qr', 'qr-scanner', 'barcode-generator', 'ean-barcode', 'upc-barcode'].includes(preset);
  const isTimer = ['stopwatch', 'timer', 'pomodoro-timer'].includes(preset);
  const isDate = ['time-calculator', 'date-difference', 'add-days', 'timezone-converter', 'world-clock', 'week-number', 'iso-8601-formatter', 'relative-time', 'countdown-timer', 'duration-calculator', 'working-days'].includes(preset);
  const isRandom = ['random-number', 'random-color', 'random-name', 'random-picker', 'dice-roller'].includes(preset);

  useEffect(() => {
    if (!isDate) return;
    if (preset !== 'world-clock' && preset !== 'timezone-converter' && preset !== 'countdown-timer') return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isDate, preset]);

  useEffect(() => {
    if (!running) return;
    const isCountDown = preset === 'timer' || preset === 'pomodoro-timer';
    const id = window.setInterval(() => {
      setMs((prev) => {
        if (isCountDown) {
          if (prev <= 100) { setRunning(false); return 0; }
          return prev - 100;
        }
        return prev + 100;
      });
    }, 100);
    return () => clearInterval(id);
  }, [running, preset]);

  useEffect(() => {
    if (['qr-generator', 'wifi-qr', 'vcard-qr'].includes(preset)) {
      const payload =
        preset === 'wifi-qr'
          ? `WIFI:T:WPA;S:${wifiSsid};P:${wifiPass};;`
          : preset === 'vcard-qr'
          ? `BEGIN:VCARD\nVERSION:3.0\nFN:${vcardName}\nTEL:${vcardPhone}\nEND:VCARD`
          : qrText;
      QRCode.toDataURL(payload || ' ', { width: 320, margin: 2 }).then(setQrDataUrl).catch(() => {});
    }
    if (['barcode-generator', 'ean-barcode', 'upc-barcode'].includes(preset) && barcodeSvgRef.current) {
      try {
        JsBarcode(barcodeSvgRef.current, barcodeVal || '123456', {
          format: preset === 'ean-barcode' ? 'EAN13' : preset === 'upc-barcode' ? 'UPC' : 'CODE128',
          lineColor: '#0f172a',
          width: 2,
          height: 80,
          displayValue: true,
        });
      } catch { /* invalid length while typing */ }
    }
  }, [preset, qrText, wifiSsid, wifiPass, vcardName, vcardPhone, barcodeVal]);

  const scanQrImage = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const u = URL.createObjectURL(f);
    try {
      const img = await loadImageElement(u);
      if ('BarcodeDetector' in window) {
        try {
          const BD = (window as unknown as { BarcodeDetector: any }).BarcodeDetector;
          const det = new BD();
          const res = await det.detect(img);
          if (res.length) {
            setScanResult(res.map((r: any) => `${r.format}: ${r.rawValue}`).join('\n'));
            return;
          }
        } catch { /* fallback to jsQR */ }
      }
      const cv = document.createElement('canvas');
      cv.width = img.naturalWidth;
      cv.height = img.naturalHeight;
      const ctx = cv.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, cv.width, cv.height);
      const code = jsQR(id.data, id.width, id.height);
      setScanResult(code ? code.data : 'No QR code detected in image.');
    } finally {
      URL.revokeObjectURL(u);
    }
  };

  const rollRandom = () => {
    if (preset === 'random-number') {
      const min = Math.min(a, b), max = Math.max(a, b);
      setRandOut(String(Math.floor(Math.random() * (max - min + 1)) + min));
    } else if (preset === 'random-color') {
      setRandOut('#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0').toUpperCase());
    } else if (preset === 'random-name') {
      const first = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Liam', 'Sophia', 'Noah', 'Ananya', 'Rohan', 'Priya', 'Arjun', 'Kavya'];
      const last = ['Sharma', 'Nair', 'Patel', 'Reddy', 'Chen', 'Walker', 'Iyer', 'Verma', 'Krishnan', 'Menon'];
      setRandOut(`${first[Math.floor(Math.random() * first.length)]} ${last[Math.floor(Math.random() * last.length)]}`);
    } else if (preset === 'dice-roller') {
      const count = Math.max(1, Math.min(10, Math.floor(c) || 2));
      const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
      setDiceRolls(rolls);
      setRandOut(`Total: ${rolls.reduce((x, y) => x + y, 0)} (${rolls.join(' + ')})`);
    } else {
      const items = pickInput.split('\n').map((x) => x.trim()).filter(Boolean);
      setRandOut(items[Math.floor(Math.random() * items.length)] || '');
    }
  };

  const currencyBar = (
    <CalcPresetPills
      label="Currency"
      options={['₹', '$', '€', '£'].map((sym) => ({
        label: sym,
        active: currency === sym,
        onClick: () => setCurrency(sym),
      }))}
    />
  );

  const renderCalculator = () => {
    // ── 1. BMI CALCULATOR ──
    if (preset === 'bmi-calculator') {
      const weightKg = unitSystem === 'metric' ? Math.max(1, a) : Math.max(1, a) * 0.45359237;
      const heightM = unitSystem === 'metric' ? Math.max(0.5, b / 100) : Math.max(0.5, b * 0.0254);
      const bmi = weightKg / (heightM * heightM);
      const ponderal = weightKg / Math.pow(heightM, 3);
      const minHealthyKg = 18.5 * heightM * heightM;
      const maxHealthyKg = 24.9 * heightM * heightM;
      const toDisplayWeight = (kg: number) => unitSystem === 'metric' ? `${kg.toFixed(1)} kg` : `${(kg / 0.45359237).toFixed(1)} lb`;

      let category = 'Normal Weight';
      let tone: CalcTone = 'emerald';
      let advice = 'Your BMI is inside the WHO healthy weight range (18.5 – 24.9).';
      if (bmi < 18.5) {
        category = 'Underweight';
        tone = 'sky';
        advice = `Gain ~${toDisplayWeight(minHealthyKg - weightKg)} to enter the healthy BMI range.`;
      } else if (bmi >= 25 && bmi < 30) {
        category = 'Overweight';
        tone = 'amber';
        advice = `Lose ~${toDisplayWeight(weightKg - maxHealthyKg)} to reach the healthy BMI range.`;
      } else if (bmi >= 30) {
        category = 'Obese';
        tone = 'rose';
        advice = `Lose ~${toDisplayWeight(weightKg - maxHealthyKg)} to enter the healthy BMI range.`;
      }
      const gaugePct = ((Math.min(40, Math.max(12, bmi)) - 12) / (40 - 12)) * 100;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Units"
                options={[
                  {
                    label: 'Metric (kg / cm)',
                    active: unitSystem === 'metric',
                    onClick: () => {
                      if (unitSystem !== 'metric') {
                        setA(Math.round(a * 0.45359237));
                        setB(Math.round(b * 2.54));
                        setUnitSystem('metric');
                      }
                    },
                  },
                  {
                    label: 'Imperial (lb / in)',
                    active: unitSystem === 'imperial',
                    onClick: () => {
                      if (unitSystem !== 'imperial') {
                        setA(Math.round(a / 0.45359237));
                        setB(Math.round(b / 2.54));
                        setUnitSystem('imperial');
                      }
                    },
                  },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput
                label={unitSystem === 'metric' ? 'Weight' : 'Weight (Pounds)'}
                value={a}
                onChange={setA}
                suffix={unitSystem === 'metric' ? 'kg' : 'lb'}
                min={unitSystem === 'metric' ? 20 : 45}
                max={unitSystem === 'metric' ? 200 : 440}
                step={0.5}
                slider
              />
              <CalcInput
                label={unitSystem === 'metric' ? 'Height' : 'Height (Inches)'}
                value={b}
                onChange={setB}
                suffix={unitSystem === 'metric' ? 'cm' : 'in'}
                min={unitSystem === 'metric' ? 100 : 40}
                max={unitSystem === 'metric' ? 230 : 90}
                step={1}
                slider
              />
            </div>
          </div>

          <CalcHero
            label="Your Body Mass Index (BMI)"
            value={bmi.toFixed(1)}
            badge={category}
            sublabel={advice}
            tone={tone}
            copyText={`BMI: ${bmi.toFixed(1)} (${category}) | Healthy Range: ${toDisplayWeight(minHealthyKg)} – ${toDisplayWeight(maxHealthyKg)}`}
            secondary={[
              { label: 'Healthy Weight Range', value: `${toDisplayWeight(minHealthyKg)} – ${toDisplayWeight(maxHealthyKg)}` },
              { label: 'BMI Prime', value: (bmi / 25).toFixed(2) },
              { label: 'Ponderal Index', value: `${ponderal.toFixed(1)} kg/m³` },
            ]}
          />

          <CalcGaugeBar
            title="WHO BMI Classification Scale"
            valueLabel={`BMI ${bmi.toFixed(1)}`}
            percent={gaugePct}
            badge={{ text: category, tone }}
            zones={[
              { label: 'Underweight', range: '< 18.5', color: 'bg-sky-400', flex: 23 },
              { label: 'Normal', range: '18.5–24.9', color: 'bg-emerald-500', flex: 23 },
              { label: 'Overweight', range: '25–29.9', color: 'bg-amber-400', flex: 18 },
              { label: 'Obese', range: '30+', color: 'bg-rose-500', flex: 36 },
            ]}
          />

          <CalcFormulaCard
            formula="BMI = Weight (kg) ÷ Height (m)²"
            note="Standard WHO adult screening index. Athletes with high muscle mass may register higher BMI despite low body fat."
          />
        </div>
      );
    }

    // ── 2. CALORIE / TDEE CALCULATOR ──
    if (preset === 'calorie-calculator') {
      const weight = Math.max(25, a);
      const height = Math.max(100, b);
      const age = Math.max(10, Math.min(100, c));
      const act = d || 1.55;
      const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161);
      const tdee = bmr * act;
      const cutCal = Math.max(1200, tdee - 500);
      const bulkCal = tdee + 300;
      const proteinG = Math.round((tdee * 0.3) / 4);
      const carbsG = Math.round((tdee * 0.45) / 4);
      const fatG = Math.round((tdee * 0.25) / 9);

      const activities = [
        { label: 'Sedentary', mult: 1.2 },
        { label: 'Light (1–3d)', mult: 1.375 },
        { label: 'Moderate (3–5d)', mult: 1.55 },
        { label: 'Active (6–7d)', mult: 1.725 },
        { label: 'Athlete', mult: 1.9 },
      ];

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CalcPresetPills
                label="Sex"
                options={[
                  { label: 'Male', active: gender === 'male', onClick: () => setGender('male') },
                  { label: 'Female', active: gender === 'female', onClick: () => setGender('female') },
                ]}
              />
              <CalcPresetPills
                label="Activity"
                options={activities.map((item) => ({
                  label: item.label,
                  active: Math.abs(act - item.mult) < 0.01,
                  onClick: () => setD(item.mult),
                }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Weight" value={a} onChange={setA} suffix="kg" min={30} max={180} slider />
              <CalcInput label="Height" value={b} onChange={setB} suffix="cm" min={120} max={220} slider />
              <CalcInput label="Age" value={c} onChange={setC} suffix="yrs" min={14} max={90} slider />
            </div>
          </div>

          <CalcHero
            label="Daily Maintenance Calories (TDEE)"
            value={`${fmtNum(Math.round(tdee), 0)} kcal/day`}
            badge={`BMR ${fmtNum(Math.round(bmr), 0)} kcal`}
            sublabel="Mifflin-St Jeor equation adjusted for your weekly activity level"
            tone="rose"
            copyText={`BMR: ${Math.round(bmr)} kcal | TDEE: ${Math.round(tdee)} kcal | Cut: ${Math.round(cutCal)} kcal | Bulk: ${Math.round(bulkCal)} kcal`}
            secondary={[
              { label: 'Fat Loss (-0.5 kg/wk)', value: `${fmtNum(Math.round(cutCal), 0)} kcal` },
              { label: 'Maintenance', value: `${fmtNum(Math.round(tdee), 0)} kcal` },
              { label: 'Lean Bulk (+0.25 kg/wk)', value: `${fmtNum(Math.round(bulkCal), 0)} kcal` },
            ]}
          />

          <CalcSplitBar
            title="Balanced Maintenance Macro Split (30% P / 45% C / 25% F)"
            segments={[
              { label: 'Protein', value: proteinG * 4, display: `${proteinG}g`, color: 'bg-rose-500' },
              { label: 'Carbs', value: carbsG * 4, display: `${carbsG}g`, color: 'bg-indigo-500' },
              { label: 'Fats', value: fatG * 9, display: `${fatG}g`, color: 'bg-amber-400' },
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CalcStatCard label="Mild Weight Loss (-250)" value={`${fmtNum(Math.round(tdee - 250), 0)} kcal`} hint="~0.25 kg loss per week" tone="emerald" />
            <CalcStatCard label="Steady Fat Loss (-500)" value={`${fmtNum(Math.round(cutCal), 0)} kcal`} hint="~0.5 kg loss per week" tone="sky" />
            <CalcStatCard label="Weekly Maintenance" value={`${fmtNum(Math.round(tdee * 7), 0)} kcal`} hint="7-day total energy budget" tone="violet" />
          </div>
        </div>
      );
    }

    // ── 3. FUEL TRIP COST CALCULATOR ──
    if (preset === 'fuel-cost-calculator') {
      const distance = Math.max(0, a) * (roundTrip ? 2 : 1);
      const mileage = Math.max(0.5, b);
      const fuelPrice = Math.max(0, c);
      const passengers = Math.max(1, Math.round(d || 1));
      const liters = distance / mileage;
      const totalCost = liters * fuelPrice;
      const costPerKm = distance > 0 ? totalCost / distance : 0;
      const costPerPerson = totalCost / passengers;
      const co2Kg = liters * 2.31; // avg petrol kg CO2/L

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Vehicle"
                options={[
                  { label: 'Bike (45 km/L)', active: b === 45, onClick: () => setB(45) },
                  { label: 'Hatchback (20)', active: b === 20, onClick: () => setB(20) },
                  { label: 'Sedan (16)', active: b === 16, onClick: () => setB(16) },
                  { label: 'SUV (12)', active: b === 12, onClick: () => setB(12) },
                ]}
              />
              {currencyBar}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <CalcInput label={roundTrip ? 'One-Way Distance' : 'Trip Distance'} value={a} onChange={setA} suffix="km" min={1} max={3000} slider />
              <CalcInput label="Vehicle Mileage" value={b} onChange={setB} suffix="km/L" min={4} max={80} step={0.5} slider />
              <CalcInput label="Fuel Price / Liter" value={c} onChange={setC} prefix={currency} min={1} max={300} step={0.5} slider />
              <CalcInput label="Split Passengers" value={passengers} onChange={(v) => setD(Math.max(1, Math.round(v)))} suffix="ppl" min={1} max={12} />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRoundTrip((r) => !r)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  roundTrip ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-300'
                }`}
              >
                <ArrowRightLeft size={13} />
                {roundTrip ? `Round-Trip Active (${fmtNum(distance, 0)} km total)` : 'Include Return Trip (×2)'}
              </button>
            </div>
          </div>

          <CalcHero
            label={roundTrip ? 'Total Round-Trip Fuel Cost' : 'Total Trip Fuel Cost'}
            value={fmtCurrency(totalCost, currency)}
            badge={`${liters.toFixed(2)} Liters`}
            sublabel={`${fmtNum(distance, 0)} km at ${mileage} km/L · ${fmtCurrency(fuelPrice, currency)}/L`}
            tone="amber"
            copyText={`Trip: ${distance} km | Fuel: ${liters.toFixed(2)} L | Total Cost: ${fmtCurrency(totalCost, currency)} | Per Person (${passengers}): ${fmtCurrency(costPerPerson, currency)}`}
            secondary={[
              { label: 'Cost per km', value: fmtCurrency(costPerKm, currency) },
              { label: `Per Person (${passengers})`, value: fmtCurrency(costPerPerson, currency) },
              { label: 'Est. CO₂ Emissions', value: `${co2Kg.toFixed(1)} kg` },
            ]}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <CalcStatCard label="Fuel Required" value={`${liters.toFixed(2)} L`} hint="Exact liters burned" tone="amber" />
            <CalcStatCard label="Cost per 100 km" value={fmtCurrency(costPerKm * 100, currency)} hint="Standard efficiency metric" tone="indigo" />
            <CalcStatCard label="Per Passenger" value={fmtCurrency(costPerPerson, currency)} hint={`Split ${passengers} ways`} tone="emerald" />
            <CalcStatCard label="Return Trip Est." value={fmtCurrency(roundTrip ? totalCost : totalCost * 2, currency)} hint={`${fmtNum(roundTrip ? distance : distance * 2, 0)} km round-trip`} tone="slate" />
          </div>

          <CalcFormulaCard formula="Fuel Needed = Distance ÷ Mileage  |  Total Cost = Fuel Needed × Fuel Price" />
        </div>
      );
    }

    // ── 4. ELECTRICITY COST CALCULATOR ──
    if (preset === 'electricity-cost-calculator') {
      const watts = Math.max(0, a);
      const hrs = Math.max(0, Math.min(24, b));
      const rate = Math.max(0, c);
      const dailyKwh = (watts / 1000) * hrs;
      const dailyCost = dailyKwh * rate;
      const weeklyKwh = dailyKwh * 7;
      const monthlyKwh = dailyKwh * 30;
      const yearlyKwh = dailyKwh * 365;

      const appliances = [
        { label: 'LED Bulb (12W)', w: 12 },
        { label: 'Ceiling Fan (75W)', w: 75 },
        { label: 'Fridge (150W)', w: 150 },
        { label: 'Desktop PC (400W)', w: 400 },
        { label: 'AC 1.5T (1500W)', w: 1500 },
        { label: 'Geyser (2000W)', w: 2000 },
      ];

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Appliance"
                options={appliances.map((ap) => ({
                  label: ap.label,
                  active: watts === ap.w,
                  onClick: () => setA(ap.w),
                }))}
              />
              {currencyBar}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Appliance Power" value={a} onChange={setA} suffix="W" min={5} max={5000} step={5} slider />
              <CalcInput label="Usage per Day" value={b} onChange={setB} suffix="hrs" min={0.5} max={24} step={0.5} slider />
              <CalcInput label="Electricity Tariff" value={c} onChange={setC} prefix={currency} suffix="/kWh" min={1} max={30} step={0.25} slider />
            </div>
          </div>

          <CalcHero
            label="Estimated Monthly Electricity Bill (30 Days)"
            value={fmtCurrency(dailyCost * 30, currency)}
            badge={`${monthlyKwh.toFixed(1)} kWh / mo`}
            sublabel={`${fmtNum(watts, 0)}W (${(watts / 1000).toFixed(2)} kW) running ${hrs} hrs/day at ${fmtCurrency(rate, currency)}/unit`}
            tone="sky"
            copyText={`Daily: ${dailyKwh.toFixed(2)} kWh (${fmtCurrency(dailyCost, currency)}) | Monthly (30d): ${monthlyKwh.toFixed(1)} kWh (${fmtCurrency(dailyCost * 30, currency)}) | Yearly: ${yearlyKwh.toFixed(0)} kWh (${fmtCurrency(dailyCost * 365, currency)})`}
            secondary={[
              { label: 'Daily Cost', value: fmtCurrency(dailyCost, currency) },
              { label: 'Weekly Cost', value: fmtCurrency(dailyCost * 7, currency) },
              { label: 'Yearly Cost (365d)', value: fmtCurrency(dailyCost * 365, currency) },
            ]}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <CalcStatCard label="Daily Usage" value={`${dailyKwh.toFixed(2)} kWh`} hint={fmtCurrency(dailyCost, currency)} tone="sky" />
            <CalcStatCard label="Weekly Usage" value={`${weeklyKwh.toFixed(1)} kWh`} hint={fmtCurrency(dailyCost * 7, currency)} tone="indigo" />
            <CalcStatCard label="Monthly (30d)" value={`${monthlyKwh.toFixed(1)} kWh`} hint={fmtCurrency(dailyCost * 30, currency)} tone="violet" />
            <CalcStatCard label="Annual (365d)" value={`${fmtNum(yearlyKwh, 0)} kWh`} hint={fmtCurrency(dailyCost * 365, currency)} tone="amber" />
          </div>

          <CalcFormulaCard
            formula="kWh / Day = (Watts ÷ 1000) × Hours  |  Cost = kWh × Tariff"
            note={`Running 1 hour less per day saves ${fmtCurrency((watts / 1000) * rate * 30, currency)}/month (${fmtCurrency((watts / 1000) * rate * 365, currency)}/year).`}
          />
        </div>
      );
    }

    // ── 5. RUNNING PACE CALCULATOR ──
    if (preset === 'pace-calculator') {
      const distKm = Math.max(0.1, a);
      const totalMins = Math.max(0.01, paceHrs * 60 + Math.max(0, b) + Math.max(0, c) / 60);
      const paceKm = totalMins / distKm;
      const paceMile = paceKm * 1.609344;
      const speedKmh = (distKm / totalMins) * 60;
      const speedMph = speedKmh / 1.609344;

      const distances = [
        { label: '5K', km: 5 },
        { label: '10K', km: 10 },
        { label: 'Half (21.1K)', km: 21.0975 },
        { label: 'Marathon (42.2K)', km: 42.195 },
      ];

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <CalcPresetPills
              label="Race Distance"
              options={distances.map((item) => ({
                label: item.label,
                active: Math.abs(a - item.km) < 0.05,
                onClick: () => setA(item.km),
              }))}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <CalcInput label="Distance" value={a} onChange={setA} suffix="km" min={0.1} step={0.1} />
              <CalcInput label="Hours" value={paceHrs} onChange={(v) => setPaceHrs(Math.max(0, Math.floor(v)))} suffix="hr" min={0} max={24} />
              <CalcInput label="Minutes" value={b} onChange={(v) => setB(Math.max(0, Math.floor(v)))} suffix="min" min={0} max={59} />
              <CalcInput label="Seconds" value={c} onChange={(v) => setC(Math.max(0, Math.floor(v)))} suffix="sec" min={0} max={59} />
            </div>
          </div>

          <CalcHero
            label="Running Pace"
            value={`${formatPace(paceKm)} /km`}
            badge={`${speedKmh.toFixed(2)} km/h`}
            sublabel={`Pace per mile: ${formatPace(paceMile)} /mi · Speed: ${speedMph.toFixed(2)} mph`}
            tone="emerald"
            copyText={`Pace: ${formatPace(paceKm)} /km (${formatPace(paceMile)} /mi) · Speed: ${speedKmh.toFixed(2)} km/h`}
            secondary={[
              { label: 'Pace / Mile', value: `${formatPace(paceMile)} /mi` },
              { label: 'Speed (km/h)', value: `${speedKmh.toFixed(2)} km/h` },
              { label: 'Speed (mph)', value: `${speedMph.toFixed(2)} mph` },
            ]}
          />

          <CalcTable
            title="Projected Race Finish Times at This Pace"
            headers={['Distance', 'Kilometers', 'Projected Finish Time']}
            rows={[
              ['1K Split', '1.0 km', formatPace(paceKm * 1)],
              ['5K Run', '5.0 km', formatPace(paceKm * 5)],
              ['10K Run', '10.0 km', formatPace(paceKm * 10)],
              ['Half Marathon', '21.1 km', formatPace(paceKm * 21.0975)],
              ['Full Marathon', '42.2 km', formatPace(paceKm * 42.195)],
            ]}
          />
        </div>
      );
    }

    // ── 6. AGE CALCULATOR ──
    if (preset === 'age-calculator') {
      const birth = new Date(`${date1}T00:00:00`);
      const asOf = new Date(`${date2}T00:00:00`);
      const valid = !Number.isNaN(birth.getTime()) && !Number.isNaN(asOf.getTime()) && asOf >= birth;
      let yrs = 0, mos = 0, days = 0, totalDays = 0, daysUntilBday = 0;
      if (valid) {
        yrs = asOf.getFullYear() - birth.getFullYear();
        mos = asOf.getMonth() - birth.getMonth();
        days = asOf.getDate() - birth.getDate();
        if (days < 0) { mos--; days += new Date(asOf.getFullYear(), asOf.getMonth(), 0).getDate(); }
        if (mos < 0) { yrs--; mos += 12; }
        totalDays = Math.floor((asOf.getTime() - birth.getTime()) / 86400000);
        const nextBday = new Date(asOf.getFullYear(), birth.getMonth(), birth.getDate());
        if (nextBday < asOf) nextBday.setFullYear(asOf.getFullYear() + 1);
        daysUntilBday = Math.ceil((nextBday.getTime() - asOf.getTime()) / 86400000);
      }
      const weekday = valid ? birth.toLocaleDateString('en-US', { weekday: 'long' }) : '—';
      const zodiac = valid ? getZodiac(birth.getMonth() + 1, birth.getDate()) : '—';

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold text-slate-700">
            <label className="space-y-1.5">
              <span>Date of Birth</span>
              <input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900" />
            </label>
            <label className="space-y-1.5">
              <span>Age as of Date</span>
              <input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900" />
            </label>
          </div>

          <CalcHero
            label="Exact Chronological Age"
            value={valid ? `${yrs} yrs, ${mos} mos, ${days} days` : 'Select a valid Date of Birth'}
            badge={valid ? (daysUntilBday === 0 ? 'Happy Birthday! 🎉' : `Next birthday in ${daysUntilBday}d`) : undefined}
            sublabel={valid ? `Born on a ${weekday} · Zodiac: ${zodiac}` : 'Date of Birth must be on or before As-of Date'}
            tone="violet"
            copyText={valid ? `Age: ${yrs} years, ${mos} months, ${days} days (${fmtNum(totalDays, 0)} days)` : undefined}
          />

          {valid && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <CalcStatCard label="Total Months" value={fmtNum(yrs * 12 + mos, 0)} hint={`+ ${days} extra days`} tone="violet" />
              <CalcStatCard label="Total Weeks" value={fmtNum(Math.floor(totalDays / 7), 0)} hint={`+ ${totalDays % 7} extra days`} tone="indigo" />
              <CalcStatCard label="Total Days" value={fmtNum(totalDays, 0)} hint="Calendar days lived" tone="sky" />
              <CalcStatCard label="Total Hours" value={fmtNum(totalDays * 24, 0)} hint={`~${fmtNum(totalDays * 1440, 0)} mins`} tone="emerald" />
            </div>
          )}
        </div>
      );
    }

    // ── 7. COMPOUND INTEREST CALCULATOR ──
    if (preset === 'compound-interest') {
      const P = Math.max(0, a);
      const rate = Math.max(0, b);
      const yrs = Math.max(1, Math.min(50, Math.round(c)));
      const n = Math.max(1, d || 12);
      const finalAmt = P * Math.pow(1 + rate / 100 / n, n * yrs);
      const interest = finalAmt - P;
      const effApy = (Math.pow(1 + rate / 100 / n, n) - 1) * 100;
      const rows = Array.from({ length: Math.min(yrs, 15) }, (_, idx) => {
        const yr = idx + 1;
        const val = P * Math.pow(1 + rate / 100 / n, n * yr);
        return [`Year ${yr}`, fmtCurrency(P, currency, 0), fmtCurrency(val - P, currency, 0), fmtCurrency(val, currency, 0)];
      });

      const freqs = [
        { label: 'Yearly', v: 1 },
        { label: 'Half-Yearly', v: 2 },
        { label: 'Quarterly', v: 4 },
        { label: 'Monthly', v: 12 },
        { label: 'Daily', v: 365 },
      ];

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Compounding"
                options={freqs.map((f) => ({ label: f.label, active: n === f.v, onClick: () => setD(f.v) }))}
              />
              {currencyBar}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Principal Amount" value={a} onChange={setA} prefix={currency} min={1000} max={10000000} step={5000} slider />
              <CalcInput label="Annual Interest Rate" value={b} onChange={setB} suffix="%" min={1} max={30} step={0.25} slider />
              <CalcInput label="Time Period" value={c} onChange={setC} suffix="yrs" min={1} max={40} slider />
            </div>
          </div>

          <CalcHero
            label="Future Maturity Value"
            value={fmtCurrency(finalAmt, currency, 0)}
            badge={`${P > 0 ? (finalAmt / P).toFixed(2) : '0'}× Wealth`}
            sublabel={`Interest Earned: ${fmtCurrency(interest, currency, 0)} · Effective APY: ${effApy.toFixed(2)}%`}
            tone="emerald"
            copyText={`Principal: ${fmtCurrency(P, currency, 0)} | Interest: ${fmtCurrency(interest, currency, 0)} | Maturity: ${fmtCurrency(finalAmt, currency, 0)}`}
            secondary={[
              { label: 'Invested Principal', value: fmtCurrency(P, currency, 0) },
              { label: 'Total Interest', value: fmtCurrency(interest, currency, 0) },
              { label: 'Effective APY', value: `${effApy.toFixed(2)}%` },
            ]}
          />

          <CalcSplitBar
            title="Principal vs Compound Interest"
            segments={[
              { label: 'Principal', value: P, display: fmtCurrency(P, currency, 0), color: 'bg-indigo-500' },
              { label: 'Interest Earned', value: interest, display: fmtCurrency(interest, currency, 0), color: 'bg-emerald-500' },
            ]}
          />

          <CalcTable title="Year-by-Year Growth Schedule" headers={['Year', 'Principal', 'Interest Earned', 'Balance']} rows={rows} />
        </div>
      );
    }

    // ── 8. SIMPLE INTEREST CALCULATOR ──
    if (preset === 'simple-interest') {
      const P = Math.max(0, a);
      const r = Math.max(0, b);
      const t = Math.max(0.5, c);
      const si = (P * r * t) / 100;
      const total = P + si;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Principal Amount" value={a} onChange={setA} prefix={currency} min={1000} max={5000000} step={5000} slider />
              <CalcInput label="Interest Rate (p.a.)" value={b} onChange={setB} suffix="%" min={1} max={30} step={0.25} slider />
              <CalcInput label="Tenure" value={c} onChange={setC} suffix="yrs" min={1} max={30} step={0.5} slider />
            </div>
          </div>

          <CalcHero
            label="Total Maturity Amount"
            value={fmtCurrency(total, currency)}
            badge={`+${P > 0 ? ((si / P) * 100).toFixed(1) : '0'}% Total Return`}
            sublabel={`Simple Interest: ${fmtCurrency(si, currency)} (${fmtCurrency(si / (t * 12), currency)}/month)`}
            tone="sky"
            copyText={`Principal: ${fmtCurrency(P, currency)} | Simple Interest: ${fmtCurrency(si, currency)} | Total: ${fmtCurrency(total, currency)}`}
            secondary={[
              { label: 'Principal', value: fmtCurrency(P, currency) },
              { label: 'Total Interest', value: fmtCurrency(si, currency) },
              { label: 'Annual Interest', value: fmtCurrency(si / t, currency) },
            ]}
          />

          <CalcSplitBar
            title="Principal vs Simple Interest"
            segments={[
              { label: 'Principal', value: P, display: fmtCurrency(P, currency, 0), color: 'bg-sky-500' },
              { label: 'Simple Interest', value: si, display: fmtCurrency(si, currency, 0), color: 'bg-indigo-500' },
            ]}
          />

          <CalcFormulaCard formula="Simple Interest = (P × R × T) ÷ 100" />
        </div>
      );
    }

    // ── 9. CAGR CALCULATOR ──
    if (preset === 'cagr-calculator') {
      const start = Math.max(0.01, a);
      const end = Math.max(0, b);
      const yrs = Math.max(0.5, c);
      const cagr = (Math.pow(end / start, 1 / yrs) - 1) * 100;
      const absGain = end - start;
      const absPct = ((end - start) / start) * 100;
      const mult = end / start;
      const rows = Array.from({ length: Math.min(Math.ceil(yrs), 12) }, (_, idx) => {
        const y = idx + 1;
        const proj = start * Math.pow(1 + cagr / 100, y);
        return [`Year ${y}`, fmtCurrency(proj, currency, 0), `${(((proj - start) / start) * 100).toFixed(1)}%`];
      });

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Beginning Value" value={a} onChange={setA} prefix={currency} min={1} />
              <CalcInput label="Ending Value" value={b} onChange={setB} prefix={currency} min={0} />
              <CalcInput label="Duration" value={c} onChange={setC} suffix="yrs" min={1} max={40} step={0.5} slider />
            </div>
          </div>

          <CalcHero
            label="Compound Annual Growth Rate (CAGR)"
            value={`${cagr >= 0 ? '+' : ''}${cagr.toFixed(2)}%`}
            badge={`${mult.toFixed(2)}× Multiple`}
            sublabel={`Absolute change: ${absGain >= 0 ? '+' : ''}${fmtCurrency(absGain, currency, 0)} (${absPct >= 0 ? '+' : ''}${absPct.toFixed(1)}%) over ${yrs} yrs`}
            tone={cagr >= 0 ? 'emerald' : 'rose'}
            copyText={`CAGR: ${cagr.toFixed(2)}% | Absolute Return: ${absPct.toFixed(1)}% | Multiple: ${mult.toFixed(2)}x`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CalcStatCard label="Absolute Gain / Loss" value={`${absGain >= 0 ? '+' : ''}${fmtCurrency(absGain, currency, 0)}`} tone={absGain >= 0 ? 'emerald' : 'rose'} />
            <CalcStatCard label="Total Return %" value={`${absPct >= 0 ? '+' : ''}${absPct.toFixed(2)}%`} tone={absPct >= 0 ? 'indigo' : 'rose'} />
            <CalcStatCard label="Growth Multiplier" value={`${mult.toFixed(2)}×`} hint="Ending ÷ Beginning" tone="violet" />
          </div>

          <CalcTable title="Implied Annual Growth Path" headers={['Year', 'Implied Value', 'Cumulative Return']} rows={rows} />
        </div>
      );
    }

    // ── 10. INFLATION CALCULATOR ──
    if (preset === 'inflation-calculator') {
      const todayCost = Math.max(0, a);
      const inf = Math.max(0, b);
      const yrs = Math.max(1, Math.round(c));
      const futureCost = todayCost * Math.pow(1 + inf / 100, yrs);
      const realValueOfToday = todayCost / Math.pow(1 + inf / 100, yrs);
      const erosionPct = todayCost > 0 ? ((todayCost - realValueOfToday) / todayCost) * 100 : 0;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Current Cost" value={a} onChange={setA} prefix={currency} min={100} max={10000000} step={5000} slider />
              <CalcInput label="Annual Inflation Rate" value={b} onChange={setB} suffix="%" min={1} max={20} step={0.25} slider />
              <CalcInput label="Years Ahead" value={c} onChange={setC} suffix="yrs" min={1} max={40} slider />
            </div>
          </div>

          <CalcHero
            label={`Future Equivalent Cost in ${yrs} Years`}
            value={fmtCurrency(futureCost, currency, 0)}
            badge={`+${(((futureCost - todayCost) / (todayCost || 1)) * 100).toFixed(0)}% Price Rise`}
            sublabel={`What costs ${fmtCurrency(todayCost, currency, 0)} today will cost ${fmtCurrency(futureCost, currency, 0)} at ${inf}% inflation`}
            tone="amber"
            copyText={`Today: ${fmtCurrency(todayCost, currency, 0)} | Future (${yrs}y @ ${inf}%): ${fmtCurrency(futureCost, currency, 0)}`}
            secondary={[
              { label: 'Extra Cost Added', value: fmtCurrency(futureCost - todayCost, currency, 0) },
              { label: "Today's Value in Future", value: fmtCurrency(realValueOfToday, currency, 0) },
              { label: 'Purchasing Power Lost', value: `${erosionPct.toFixed(1)}%` },
            ]}
          />

          <CalcSplitBar
            title="Purchasing Power Retained vs Eroded"
            segments={[
              { label: 'Retained Value', value: realValueOfToday, display: fmtCurrency(realValueOfToday, currency, 0), color: 'bg-emerald-500' },
              { label: 'Eroded by Inflation', value: todayCost - realValueOfToday, display: fmtCurrency(todayCost - realValueOfToday, currency, 0), color: 'bg-amber-500' },
            ]}
          />
        </div>
      );
    }

    // ── 11. SAVINGS GOAL PLANNER ──
    if (preset === 'savings-goal') {
      const target = Math.max(0, a);
      const rate = Math.max(0, b);
      const yrs = Math.max(1, c);
      const initial = Math.max(0, d);
      const months = Math.max(1, Math.round(yrs * 12));
      const r = rate / 100 / 12;
      const fvInitial = initial * Math.pow(1 + r, months);
      const remaining = Math.max(0, target - fvInitial);
      const monthly = r === 0 ? remaining / months : (remaining * r) / (Math.pow(1 + r, months) - 1);
      const totalContributed = initial + monthly * months;
      const interestEarned = Math.max(0, target - totalContributed);

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <CalcInput label="Target Savings Goal" value={a} onChange={setA} prefix={currency} min={10000} max={50000000} step={25000} slider />
              <CalcInput label="Starting Savings" value={d} onChange={setD} prefix={currency} min={0} max={Math.max(100000, a)} step={5000} />
              <CalcInput label="Expected Return (p.a.)" value={b} onChange={setB} suffix="%" min={0} max={24} step={0.5} slider />
              <CalcInput label="Timeline" value={c} onChange={setC} suffix="yrs" min={1} max={35} slider />
            </div>
          </div>

          <CalcHero
            label="Required Monthly Deposit"
            value={`${fmtCurrency(monthly, currency, 0)} /mo`}
            badge={`${months} Months`}
            sublabel={`Reach ${fmtCurrency(target, currency, 0)} in ${yrs} years assuming ${rate}% annual return`}
            tone="emerald"
            copyText={`Goal: ${fmtCurrency(target, currency, 0)} in ${yrs}y @ ${rate}% -> Save ${fmtCurrency(monthly, currency, 0)}/month`}
            secondary={[
              { label: 'Total You Contribute', value: fmtCurrency(totalContributed, currency, 0) },
              { label: 'Investment Growth', value: fmtCurrency(interestEarned, currency, 0) },
              { label: 'Daily Equivalent', value: fmtCurrency(monthly / 30, currency, 0) },
            ]}
          />

          <CalcSplitBar
            title="Goal Composition: Your Contributions vs Compounding Growth"
            segments={[
              { label: 'Your Deposits', value: totalContributed, display: fmtCurrency(totalContributed, currency, 0), color: 'bg-indigo-500' },
              { label: 'Returns Earned', value: interestEarned, display: fmtCurrency(interestEarned, currency, 0), color: 'bg-emerald-500' },
            ]}
          />
        </div>
      );
    }

    // ── 12. RULE OF 72 ──
    if (preset === 'rule-of-72') {
      const r = Math.max(0.25, b);
      const rule72 = 72 / r;
      const exactDouble = Math.log(2) / Math.log(1 + r / 100);
      const exactTriple = Math.log(3) / Math.log(1 + r / 100);
      const exactQuad = Math.log(4) / Math.log(1 + r / 100);

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <CalcPresetPills
              label="Quick Rate"
              options={[4, 6, 8, 10, 12, 15, 18].map((rt) => ({
                label: `${rt}%`,
                active: b === rt,
                onClick: () => setB(rt),
              }))}
            />
            <CalcInput label="Expected Annual Return Rate" value={b} onChange={setB} suffix="%" min={1} max={30} step={0.25} slider />
          </div>

          <CalcHero
            label="Time to Double Your Money (Rule of 72)"
            value={`${rule72.toFixed(2)} years`}
            badge={`Exact: ${exactDouble.toFixed(2)} yrs`}
            sublabel={`At ${r}% compounded annually, every ${currency}1,00,000 becomes ${currency}2,00,000 in ~${rule72.toFixed(1)} years`}
            tone="indigo"
            copyText={`At ${r}% annual return: Rule of 72 = ${rule72.toFixed(2)} yrs (Exact = ${exactDouble.toFixed(2)} yrs)`}
            secondary={[
              { label: 'Exact 2× Time', value: `${exactDouble.toFixed(2)} yrs` },
              { label: 'Exact 3× Time', value: `${exactTriple.toFixed(2)} yrs` },
              { label: 'Exact 4× Time', value: `${exactQuad.toFixed(2)} yrs` },
            ]}
          />

          <CalcTable
            title="Doubling Time Comparison by Return Rate"
            headers={['Annual Return', 'Rule of 72', 'Exact Doubling Time', 'Rule of 114 (3×)']}
            rows={[6, 8, 10, 12, 15, 18].map((rt) => [
              `${rt}%`,
              `${(72 / rt).toFixed(1)} yrs`,
              `${(Math.log(2) / Math.log(1 + rt / 100)).toFixed(2)} yrs`,
              `${(114 / rt).toFixed(1)} yrs`,
            ])}
          />
        </div>
      );
    }

    // ── 13. MORTGAGE CALCULATOR ──
    if (preset === 'mortgage-calculator') {
      const homePrice = Math.max(0, a);
      const down = Math.max(0, Math.min(homePrice, d));
      const loanAmt = Math.max(0, homePrice - down);
      const rate = Math.max(0, b);
      const yrs = Math.max(1, Math.min(40, Math.round(c)));
      const n = yrs * 12;
      const r = rate / 1200;
      const monthly = r === 0 ? loanAmt / n : (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalPayment = monthly * n;
      const totalInterest = Math.max(0, totalPayment - loanAmt);
      const ltv = homePrice > 0 ? (loanAmt / homePrice) * 100 : 0;

      // First 10 years annual amortization preview
      const schedRows: (string | number)[][] = [];
      let bal = loanAmt;
      for (let yr = 1; yr <= Math.min(yrs, 10); yr++) {
        let yrInt = 0, yrPrin = 0;
        for (let m = 0; m < 12; m++) {
          const mInt = bal * r;
          const mPrin = Math.min(bal, monthly - mInt);
          yrInt += mInt;
          yrPrin += mPrin;
          bal = Math.max(0, bal - mPrin);
        }
        schedRows.push([`Year ${yr}`, fmtCurrency(yrPrin, currency, 0), fmtCurrency(yrInt, currency, 0), fmtCurrency(bal, currency, 0)]);
      }

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <CalcInput label="Home Price" value={a} onChange={setA} prefix={currency} min={100000} max={50000000} step={100000} slider />
              <CalcInput label="Down Payment" value={d} onChange={setD} prefix={currency} min={0} max={homePrice} step={50000} />
              <CalcInput label="Interest Rate (p.a.)" value={b} onChange={setB} suffix="%" min={1} max={18} step={0.1} slider />
              <CalcInput label="Loan Term" value={c} onChange={setC} suffix="yrs" min={5} max={35} slider />
            </div>
          </div>

          <CalcHero
            label="Estimated Monthly Mortgage Payment"
            value={fmtCurrency(monthly, currency, 0)}
            badge={`LTV ${ltv.toFixed(0)}%`}
            sublabel={`Loan Principal: ${fmtCurrency(loanAmt, currency, 0)} over ${n} monthly installments`}
            tone="indigo"
            copyText={`Monthly Mortgage: ${fmtCurrency(monthly, currency, 0)} | Principal: ${fmtCurrency(loanAmt, currency, 0)} | Total Interest: ${fmtCurrency(totalInterest, currency, 0)}`}
            secondary={[
              { label: 'Loan Amount', value: fmtCurrency(loanAmt, currency, 0) },
              { label: 'Total Interest', value: fmtCurrency(totalInterest, currency, 0) },
              { label: 'Total Repayment', value: fmtCurrency(totalPayment, currency, 0) },
            ]}
          />

          <CalcSplitBar
            title="Loan Principal vs Total Interest Payable"
            segments={[
              { label: 'Loan Principal', value: loanAmt, display: fmtCurrency(loanAmt, currency, 0), color: 'bg-indigo-600' },
              { label: 'Total Interest', value: totalInterest, display: fmtCurrency(totalInterest, currency, 0), color: 'bg-amber-500' },
            ]}
          />

          <CalcTable title="Annual Amortization Preview (First 10 Years)" headers={['Year', 'Principal Paid', 'Interest Paid', 'Ending Balance']} rows={schedRows} />
        </div>
      );
    }

    // ── 14. DISCOUNT CALCULATOR ──
    if (preset === 'discount-calculator') {
      const orig = Math.max(0, a);
      const discPct = Math.max(0, Math.min(100, b));
      const extraTax = Math.max(0, Math.min(50, c));
      const saved = (orig * discPct) / 100;
      const afterDisc = orig - saved;
      const taxAmt = (afterDisc * extraTax) / 100;
      const finalPrice = afterDisc + taxAmt;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Quick Discount"
                options={[10, 15, 20, 25, 30, 50, 70].map((p) => ({ label: `${p}%`, active: b === p, onClick: () => setB(p) }))}
              />
              {currencyBar}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Original Price" value={a} onChange={setA} prefix={currency} min={0} />
              <CalcInput label="Discount" value={b} onChange={setB} suffix="%" min={0} max={95} step={1} slider />
              <CalcInput label="Extra Tax (Optional)" value={c} onChange={setC} suffix="%" min={0} max={30} step={0.5} />
            </div>
          </div>

          <CalcHero
            label="Final Sale Price"
            value={fmtCurrency(finalPrice, currency)}
            badge={`You Save ${fmtCurrency(saved, currency)}`}
            sublabel={extraTax > 0 ? `Discounted: ${fmtCurrency(afterDisc, currency)} + ${extraTax}% Tax (${fmtCurrency(taxAmt, currency)})` : `${discPct}% off original price of ${fmtCurrency(orig, currency)}`}
            tone="rose"
            copyText={`Final Price: ${fmtCurrency(finalPrice, currency)} (Saved ${fmtCurrency(saved, currency)} / ${discPct}% off)`}
            secondary={[
              { label: 'Original Price', value: fmtCurrency(orig, currency) },
              { label: 'You Save', value: fmtCurrency(saved, currency) },
              { label: 'Effective Off', value: `${orig > 0 ? (((orig - finalPrice) / orig) * 100).toFixed(1) : '0'}%` },
            ]}
          />

          <CalcSplitBar
            title="You Pay vs You Save"
            segments={[
              { label: 'You Pay', value: afterDisc, display: fmtCurrency(afterDisc, currency), color: 'bg-indigo-600' },
              { label: 'Savings', value: saved, display: fmtCurrency(saved, currency), color: 'bg-emerald-500' },
            ]}
          />
        </div>
      );
    }

    // ── 15. VAT / GST / SALES TAX CALCULATOR ──
    if (preset === 'vat-calculator') {
      const amount = Math.max(0, a);
      const rate = Math.max(0, b);
      const net = vatMode === 'add' ? amount : amount / (1 + rate / 100);
      const tax = vatMode === 'add' ? (amount * rate) / 100 : amount - net;
      const gross = vatMode === 'add' ? amount + tax : amount;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Mode"
                options={[
                  { label: 'Add Tax (Exclusive)', active: vatMode === 'add', onClick: () => setVatMode('add') },
                  { label: 'Remove Tax (Inclusive)', active: vatMode === 'remove', onClick: () => setVatMode('remove') },
                ]}
              />
              {currencyBar}
            </div>
            <CalcPresetPills
              label="Tax Slab"
              options={[5, 10, 12, 18, 20, 28].map((r) => ({ label: `${r}%`, active: b === r, onClick: () => setB(r) }))}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label={vatMode === 'add' ? 'Net Amount (Pre-Tax)' : 'Gross Amount (Tax Included)'} value={a} onChange={setA} prefix={currency} min={0} />
              <CalcInput label="Tax Rate (VAT / GST)" value={b} onChange={setB} suffix="%" min={0} max={50} step={0.5} slider />
            </div>
          </div>

          <CalcHero
            label={vatMode === 'add' ? 'Gross Total (Tax Included)' : 'Net Base Price (Excl. Tax)'}
            value={fmtCurrency(vatMode === 'add' ? gross : net, currency)}
            badge={`${rate}% Tax = ${fmtCurrency(tax, currency)}`}
            sublabel={`Net: ${fmtCurrency(net, currency)} + Tax: ${fmtCurrency(tax, currency)} = Gross: ${fmtCurrency(gross, currency)}`}
            tone="indigo"
            copyText={`Net: ${fmtCurrency(net, currency)} | Tax (${rate}%): ${fmtCurrency(tax, currency)} | Gross: ${fmtCurrency(gross, currency)}`}
            secondary={[
              { label: 'Net Base Price', value: fmtCurrency(net, currency) },
              { label: `CGST (${(rate / 2).toFixed(1)}%)`, value: fmtCurrency(tax / 2, currency) },
              { label: `SGST (${(rate / 2).toFixed(1)}%)`, value: fmtCurrency(tax / 2, currency) },
            ]}
          />

          <CalcSplitBar
            title="Base Amount vs Tax Component"
            segments={[
              { label: 'Net Amount', value: net, display: fmtCurrency(net, currency), color: 'bg-indigo-600' },
              { label: `Tax (${rate}%)`, value: tax, display: fmtCurrency(tax, currency), color: 'bg-amber-500' },
            ]}
          />
        </div>
      );
    }

    // ── 16. TIP & SPLIT BILL CALCULATOR ──
    if (preset === 'tip-calculator' || preset === 'split-bill') {
      const bill = Math.max(0, a);
      const tipPct = Math.max(0, b);
      const people = Math.max(1, Math.round(c || 1));
      const tipAmt = (bill * tipPct) / 100;
      const total = bill + tipAmt;
      const perPerson = total / people;
      const tipPerPerson = tipAmt / people;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Tip %"
                options={[0, 5, 10, 15, 18, 20, 25].map((t) => ({ label: `${t}%`, active: b === t, onClick: () => setB(t) }))}
              />
              {currencyBar}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Bill Amount" value={a} onChange={setA} prefix={currency} min={0} />
              <CalcInput label="Tip Percentage" value={b} onChange={setB} suffix="%" min={0} max={50} slider />
              <CalcInput label="Split Between" value={people} onChange={(v) => setC(Math.max(1, Math.round(v)))} suffix="people" min={1} max={30} slider />
            </div>
          </div>

          <CalcHero
            label={people > 1 ? `Per Person Total (${people} People)` : 'Total Payable with Tip'}
            value={fmtCurrency(perPerson, currency)}
            badge={`Tip ${fmtCurrency(tipAmt, currency)}`}
            sublabel={`Grand Total: ${fmtCurrency(total, currency)} (${fmtCurrency(bill, currency)} bill + ${tipPct}% tip)`}
            tone="indigo"
            copyText={`Total: ${fmtCurrency(total, currency)} (Tip: ${fmtCurrency(tipAmt, currency)}) | Per Person (${people}): ${fmtCurrency(perPerson, currency)}`}
            secondary={[
              { label: 'Grand Total', value: fmtCurrency(total, currency) },
              { label: 'Total Tip', value: fmtCurrency(tipAmt, currency) },
              { label: 'Tip / Person', value: fmtCurrency(tipPerPerson, currency) },
            ]}
          />

          <CalcSplitBar
            title="Bill vs Tip Breakdown"
            segments={[
              { label: 'Base Bill', value: bill, display: fmtCurrency(bill, currency), color: 'bg-indigo-600' },
              { label: `Tip (${tipPct}%)`, value: tipAmt, display: fmtCurrency(tipAmt, currency), color: 'bg-emerald-500' },
            ]}
          />
        </div>
      );
    }

    // ── 17. PERCENTAGE CHANGE ──
    if (preset === 'percentage-change') {
      const diff = b - a;
      const pct = a !== 0 ? (diff / Math.abs(a)) * 100 : 0;
      const mult = a !== 0 ? b / a : 0;
      const isUp = diff >= 0;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalcInput label="Original Value (From)" value={a} onChange={setA} />
            <CalcInput label="New Value (To)" value={b} onChange={setB} />
          </div>

          <CalcHero
            label="Percentage Change"
            value={`${isUp ? '+' : ''}${pct.toFixed(2)}%`}
            badge={diff === 0 ? 'No Change' : isUp ? 'Increase ↑' : 'Decrease ↓'}
            sublabel={`From ${fmtNum(a)} to ${fmtNum(b)} is a ${isUp ? 'gain' : 'drop'} of ${fmtNum(Math.abs(diff))}`}
            tone={diff === 0 ? 'slate' : isUp ? 'emerald' : 'rose'}
            copyText={`${isUp ? '+' : ''}${pct.toFixed(2)}% (Change: ${isUp ? '+' : ''}${fmtNum(diff)})`}
            secondary={[
              { label: 'Absolute Delta', value: `${isUp ? '+' : ''}${fmtNum(diff)}` },
              { label: 'Multiplier', value: `${mult.toFixed(3)}×` },
              { label: 'Reverse % Back', value: b !== 0 ? `${(((a - b) / Math.abs(b)) * 100).toFixed(2)}%` : '—' },
            ]}
          />

          <CalcFormulaCard formula="((New − Original) ÷ |Original|) × 100" />
        </div>
      );
    }

    // ── 18. RATIO SIMPLIFIER ──
    if (preset === 'ratio-calculator') {
      const ia = Math.max(1, Math.round(Math.abs(a) || 1));
      const ib = Math.max(1, Math.round(Math.abs(b) || 1));
      const g = gcd(ia, ib);
      const sa = ia / g;
      const sb = ib / g;
      const previewW = 140;
      const previewH = Math.max(36, Math.min(140, Math.round(previewW * (sb / sa))));

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <CalcPresetPills
              label="Presets"
              options={[
                { label: '1920 × 1080 (16:9)', active: ia === 1920 && ib === 1080, onClick: () => { setA(1920); setB(1080); } },
                { label: '1080 × 1080 (1:1)', active: ia === 1080 && ib === 1080, onClick: () => { setA(1080); setB(1080); } },
                { label: '1080 × 1920 (9:16)', active: ia === 1080 && ib === 1920, onClick: () => { setA(1080); setB(1920); } },
                { label: '1440 × 1080 (4:3)', active: ia === 1440 && ib === 1080, onClick: () => { setA(1440); setB(1080); } },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label="Value A (Width / First)" value={a} onChange={setA} min={1} />
              <CalcInput label="Value B (Height / Second)" value={b} onChange={setB} min={1} />
            </div>
          </div>

          <CalcHero
            label="Simplified Ratio"
            value={`${sa} : ${sb}`}
            badge={`GCD = ${g}`}
            sublabel={`Decimal ratio: ${(ia / ib).toFixed(4)} · Share split: ${((ia / (ia + ib)) * 100).toFixed(1)}% / ${((ib / (ia + ib)) * 100).toFixed(1)}%`}
            tone="indigo"
            copyText={`${sa}:${sb}`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 flex flex-col items-center justify-center gap-2 min-h-[170px]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Visual Proportion</span>
              <div
                style={{ width: previewW, height: previewH }}
                className="rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black text-xs flex items-center justify-center shadow-md transition-all duration-300"
              >
                {sa} : {sb}
              </div>
            </div>
            <CalcTable
              title="Equivalent Scaled Multiples"
              headers={['Scale', 'Value A', 'Value B']}
              rows={[1, 2, 5, 10, 100].map((m) => [`×${m}`, fmtNum(sa * m, 0), fmtNum(sb * m, 0)])}
            />
          </div>
        </div>
      );
    }

    // ── 19. PROPORTION SOLVER ──
    if (preset === 'proportion-calculator') {
      const x = a !== 0 ? (b * c) / a : 0;
      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CalcInput label="Value A" value={a} onChange={setA} />
            <CalcInput label="Value B" value={b} onChange={setB} />
            <CalcInput label="Value C" value={c} onChange={setC} />
          </div>

          <CalcHero
            label="Solved Proportion (A : B = C : X)"
            value={`X = ${fmtNum(x, 4)}`}
            badge={`${fmtNum(a)} : ${fmtNum(b)} = ${fmtNum(c)} : ${fmtNum(x, 2)}`}
            sublabel={`Scale factor C ÷ A = ${a !== 0 ? (c / a).toFixed(4) : '—'}×`}
            tone="violet"
            copyText={String(Number(x.toFixed(6)))}
          />

          <CalcFormulaCard
            formula={`X = (B × C) ÷ A = (${fmtNum(b)} × ${fmtNum(c)}) ÷ ${fmtNum(a)} = ${fmtNum(x, 4)}`}
            note={`Cross-check: A × X = ${fmtNum(a * x, 2)} and B × C = ${fmtNum(b * c, 2)}.`}
          />
        </div>
      );
    }

    // ── 20. UNIT PRICE COMPARATOR ──
    if (preset === 'unit-price') {
      const unitA = a / Math.max(0.0001, b);
      const unitB = c / Math.max(0.0001, d || 1);
      const winner = Math.abs(unitA - unitB) < 1e-9 ? 'Tie' : unitA < unitB ? 'Option A' : 'Option B';
      const savingsPct = Math.max(unitA, unitB) > 0 ? (Math.abs(unitA - unitB) / Math.max(unitA, unitB)) * 100 : 0;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border space-y-3 ${winner === 'Option A' ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">Option A (Pack 1)</span>
                  {winner === 'Option A' && <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">BEST VALUE</span>}
                </div>
                <CalcInput label="Price" value={a} onChange={setA} prefix={currency} min={0} />
                <CalcInput label="Quantity (g / mL / pcs)" value={b} onChange={setB} min={0.01} />
              </div>

              <div className={`p-4 rounded-xl border space-y-3 ${winner === 'Option B' ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">Option B (Pack 2)</span>
                  {winner === 'Option B' && <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">BEST VALUE</span>}
                </div>
                <CalcInput label="Price" value={c} onChange={setC} prefix={currency} min={0} />
                <CalcInput label="Quantity (g / mL / pcs)" value={d || 1} onChange={setD} min={0.01} />
              </div>
            </div>
          </div>

          <CalcHero
            label="Best Value Verdict"
            value={winner === 'Tie' ? 'Both Options Cost the Same' : `${winner} is ${savingsPct.toFixed(1)}% Cheaper`}
            badge={winner !== 'Tie' ? `${fmtCurrency(Math.min(unitA, unitB), currency, 4)} / unit` : 'Exact Tie'}
            sublabel={`Option A: ${fmtCurrency(unitA, currency, 4)}/unit vs Option B: ${fmtCurrency(unitB, currency, 4)}/unit`}
            tone="emerald"
            secondary={[
              { label: 'Option A / 100 units', value: fmtCurrency(unitA * 100, currency) },
              { label: 'Option B / 100 units', value: fmtCurrency(unitB * 100, currency) },
              { label: 'Savings per 100 units', value: fmtCurrency(Math.abs(unitA - unitB) * 100, currency) },
            ]}
          />
        </div>
      );
    }

    return null;
  };

  const renderDateTools = () => {
    if (preset === 'time-calculator') {
      const secA = timeA.h * 3600 + timeA.m * 60 + timeA.s;
      const secB = timeB.h * 3600 + timeB.m * 60 + timeB.s;
      const res = timeOp === 'add' ? secA + secB : secA - secB;
      const sign = res < 0 ? '-' : '';
      const abs = Math.abs(res);
      const hh = Math.floor(abs / 3600);
      const mm = Math.floor((abs % 3600) / 60);
      const ss = abs % 60;
      const formatted = `${sign}${hh}h ${mm}m ${ss}s`;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <CalcPresetPills
              label="Operation"
              options={[
                { label: 'Add (+)', active: timeOp === 'add', onClick: () => setTimeOp('add') },
                { label: 'Subtract (−)', active: timeOp === 'sub', onClick: () => setTimeOp('sub') },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="text-xs font-bold text-slate-700">Duration A</div>
                <div className="grid grid-cols-3 gap-2">
                  <CalcInput label="Hrs" value={timeA.h} onChange={(v) => setTimeA((p) => ({ ...p, h: Math.max(0, Math.floor(v)) }))} />
                  <CalcInput label="Min" value={timeA.m} onChange={(v) => setTimeA((p) => ({ ...p, m: Math.max(0, Math.floor(v)) }))} />
                  <CalcInput label="Sec" value={timeA.s} onChange={(v) => setTimeA((p) => ({ ...p, s: Math.max(0, Math.floor(v)) }))} />
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="text-xs font-bold text-slate-700">Duration B</div>
                <div className="grid grid-cols-3 gap-2">
                  <CalcInput label="Hrs" value={timeB.h} onChange={(v) => setTimeB((p) => ({ ...p, h: Math.max(0, Math.floor(v)) }))} />
                  <CalcInput label="Min" value={timeB.m} onChange={(v) => setTimeB((p) => ({ ...p, m: Math.max(0, Math.floor(v)) }))} />
                  <CalcInput label="Sec" value={timeB.s} onChange={(v) => setTimeB((p) => ({ ...p, s: Math.max(0, Math.floor(v)) }))} />
                </div>
              </div>
            </div>
          </div>

          <CalcHero
            label="Resulting Duration"
            value={formatted}
            badge={`${sign}${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`}
            tone="indigo"
            copyText={formatted}
            secondary={[
              { label: 'Total Minutes', value: `${(res / 60).toFixed(2)} min` },
              { label: 'Total Seconds', value: fmtNum(res, 0) },
              { label: 'Decimal Hours', value: `${(res / 3600).toFixed(3)} hr` },
            ]}
          />
        </div>
      );
    }

    if (preset === 'world-clock' || preset === 'timezone-converter') {
      const now = new Date(nowTick);
      const zones = [
        { city: 'Mumbai / Delhi (IST)', tz: 'Asia/Kolkata' },
        { city: 'London (GMT/BST)', tz: 'Europe/London' },
        { city: 'New York (EST/EDT)', tz: 'America/New_York' },
        { city: 'San Francisco (PST)', tz: 'America/Los_Angeles' },
        { city: 'Dubai (GST)', tz: 'Asia/Dubai' },
        { city: 'Singapore (SGT)', tz: 'Asia/Singapore' },
        { city: 'Tokyo (JST)', tz: 'Asia/Tokyo' },
        { city: 'Sydney (AEST)', tz: 'Australia/Sydney' },
      ];
      const selectedNow = new Intl.DateTimeFormat('en-US', { timeStyle: 'medium', timeZone: tz }).format(now);
      const selectedDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: tz }).format(now);

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-700">Primary Timezone</span>
            <select value={tz} onChange={(e) => setTz(e.target.value)} className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-slate-50">
              {zones.map((z) => <option key={z.tz} value={z.tz}>{z.city}</option>)}
              <option value="UTC">UTC (Coordinated Universal Time)</option>
            </select>
          </div>

          <CalcHero
            label={tz}
            value={selectedNow}
            sublabel={selectedDate}
            tone="sky"
            copyText={`${selectedDate} ${selectedNow} (${tz})`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {zones.map((z) => (
              <CalcStatCard
                key={z.tz}
                label={z.city}
                value={new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: z.tz }).format(now)}
                hint={new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: z.tz }).format(now)}
                tone={z.tz === tz ? 'indigo' : 'slate'}
              />
            ))}
          </div>
        </div>
      );
    }

    // Calendar date tools (date-difference, add-days, working-days, week-number, iso-8601-formatter, relative-time, countdown-timer, duration-calculator)
    const d1 = new Date(`${date1}T00:00:00`);
    const d2 = new Date(`${date2}T00:00:00`);
    const diffDays = Math.round((d2.getTime() - d1.getTime()) / 86400000);
    const absDays = Math.abs(diffDays);
    const added = new Date(d1.getTime() + daysOffset * 86400000);
    const tmp = new Date(Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate()));
    tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
    const weekNo = Math.ceil((((tmp.getTime() - Date.UTC(tmp.getUTCFullYear(), 0, 1)) / 86400000) + 1) / 7);
    const dayOfYear = Math.floor((d1.getTime() - new Date(d1.getFullYear(), 0, 0).getTime()) / 86400000);
    let workDays = 0;
    const stepDir = d2 >= d1 ? 1 : -1;
    const cur = new Date(d1);
    for (let i = 0; i <= Math.min(3650, absDays); i++) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) workDays++;
      cur.setDate(cur.getDate() + stepDir);
    }
    const weekendDays = Math.max(0, absDays + 1 - workDays);
    const daysFromNow = Math.round((d1.getTime() - Date.now()) / 86400000);

    const heroData = (() => {
      if (preset === 'add-days') {
        return {
          label: `Date After ${daysOffset >= 0 ? `+${daysOffset}` : daysOffset} Days`,
          value: added.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
          badge: added.toISOString().slice(0, 10),
          copy: added.toISOString().slice(0, 10),
        };
      }
      if (preset === 'working-days') {
        return {
          label: 'Working Days (Mon–Fri)',
          value: `${fmtNum(workDays, 0)} business days`,
          badge: `${weekendDays} weekend days`,
          copy: `${workDays} working days`,
        };
      }
      if (preset === 'week-number') {
        return {
          label: 'ISO-8601 Week Number',
          value: `Week ${weekNo}`,
          badge: `Day ${dayOfYear} of ${d1.getFullYear()}`,
          copy: `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
        };
      }
      if (preset === 'iso-8601-formatter') {
        return {
          label: 'ISO-8601 Formatted Date',
          value: d1.toISOString(),
          badge: `Unix ${Math.floor(d1.getTime() / 1000)}`,
          copy: d1.toISOString(),
        };
      }
      if (preset === 'relative-time' || preset === 'countdown-timer') {
        const rel = daysFromNow === 0 ? 'Today' : daysFromNow > 0 ? `In ${fmtNum(daysFromNow, 0)} days` : `${fmtNum(Math.abs(daysFromNow), 0)} days ago`;
        return {
          label: preset === 'countdown-timer' ? 'Countdown to Target Date' : 'Relative to Today',
          value: rel,
          badge: `${Math.floor(Math.abs(daysFromNow) / 7)}w ${Math.abs(daysFromNow) % 7}d`,
          copy: rel,
        };
      }
      return {
        label: 'Calendar Date Difference',
        value: `${fmtNum(absDays, 0)} days`,
        badge: `${Math.floor(absDays / 7)} weeks, ${absDays % 7} days`,
        copy: `${absDays} days (${workDays} working days)`,
      };
    })();

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-bold text-slate-700">
          <label className="space-y-1.5">
            <span>{preset === 'countdown-timer' ? 'Target Date' : 'Start / Reference Date'}</span>
            <input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900" />
          </label>
          {preset === 'add-days' ? (
            <CalcInput label="Days Offset (+ or −)" value={daysOffset} onChange={(v) => setDaysOffset(Math.round(v))} suffix="days" />
          ) : (
            <label className="space-y-1.5">
              <span>End Date</span>
              <input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900" />
            </label>
          )}
          <label className="space-y-1.5">
            <span>Timezone</span>
            <select value={tz} onChange={(e) => setTz(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900">
              {['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'].map((z) => <option key={z}>{z}</option>)}
            </select>
          </label>
        </div>

        <CalcHero label={heroData.label} value={heroData.value} badge={heroData.badge} tone="indigo" copyText={heroData.copy} />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <CalcStatCard label="Working Days" value={fmtNum(workDays, 0)} hint="Mon–Fri inclusive" tone="emerald" />
          <CalcStatCard label="Total Hours" value={fmtNum(absDays * 24, 0)} hint={`${fmtNum(absDays * 1440, 0)} mins`} tone="sky" />
          <CalcStatCard label="ISO Week" value={`W${String(weekNo).padStart(2, '0')}`} hint={`Quarter Q${Math.ceil((d1.getMonth() + 1) / 3)}`} tone="violet" />
          <CalcStatCard label="Unix Timestamp" value={String(Math.floor(d1.getTime() / 1000))} hint="Seconds (UTC)" copyText={String(Math.floor(d1.getTime() / 1000))} />
        </div>
      </div>
    );
  };

  const renderTimer = () => {
    const isCountDown = preset === 'timer' || preset === 'pomodoro-timer';
    const progress = isCountDown && timerInitMs > 0 ? Math.max(0, Math.min(1, ms / timerInitMs)) : ((ms % 60000) / 60000);
    const radius = 84;
    const circ = 2 * Math.PI * radius;
    const dashOffset = circ * (1 - progress);

    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    const timeText = preset === 'stopwatch'
      ? `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const setCountdownMinutes = (m: number) => {
      setRunning(false);
      setTimerInitMs(m * 60 * 1000);
      setMs(m * 60 * 1000);
    };

    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6 text-center">
        {preset === 'pomodoro-timer' && (
          <div className="flex justify-center">
            <CalcPresetPills
              options={[
                { label: 'Focus (25m)', active: pomoMode === 'work', onClick: () => { setPomoMode('work'); setCountdownMinutes(25); } },
                { label: 'Short Break (5m)', active: pomoMode === 'short', onClick: () => { setPomoMode('short'); setCountdownMinutes(5); } },
                { label: 'Long Break (15m)', active: pomoMode === 'long', onClick: () => { setPomoMode('long'); setCountdownMinutes(15); } },
              ]}
            />
          </div>
        )}
        {preset === 'timer' && (
          <div className="flex justify-center">
            <CalcPresetPills
              label="Presets"
              options={[1, 3, 5, 10, 15, 30].map((m) => ({
                label: `${m}m`,
                active: timerInitMs === m * 60 * 1000,
                onClick: () => setCountdownMinutes(m),
              }))}
            />
          </div>
        )}

        <div className="relative inline-flex items-center justify-center">
          <svg width="204" height="204" className="-rotate-90">
            <circle cx="102" cy="102" r={radius} stroke="#e2e8f0" strokeWidth="10" fill="none" />
            <circle
              cx="102"
              cy="102"
              r={radius}
              stroke={preset === 'pomodoro-timer' ? '#e11d48' : '#4f46e5'}
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              className="transition-all duration-150"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-black font-mono tabular-nums text-slate-900">{timeText}</span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mt-1">
              {running ? 'Running' : ms === 0 && isCountDown ? 'Completed' : 'Paused'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer"
          >
            {running ? <Pause size={14} /> : <Play size={14} />}
            {running ? 'Pause' : 'Start'}
          </button>
          {preset === 'stopwatch' && (
            <button
              type="button"
              onClick={() => setLaps((prev) => [ms, ...prev])}
              disabled={!running && ms === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Flag size={14} /> Lap
            </button>
          )}
          <button
            type="button"
            onClick={() => { setRunning(false); setMs(isCountDown ? timerInitMs : 0); setLaps([]); }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        {preset === 'stopwatch' && laps.length > 0 && (
          <CalcTable
            title={`Recorded Laps (${laps.length})`}
            headers={['Lap #', 'Split Time', 'Delta']}
            rows={laps.map((t, idx) => {
              const prev = laps[idx + 1] ?? 0;
              const delta = t - prev;
              const fmt = (v: number) => `${String(Math.floor(v / 60000)).padStart(2, '0')}:${String(Math.floor((v % 60000) / 1000)).padStart(2, '0')}.${Math.floor((v % 1000) / 100)}`;
              return [`Lap ${laps.length - idx}`, fmt(t), `+${fmt(delta)}`];
            })}
          />
        )}
      </div>
    );
  };

  const metaInfo = TITLES[preset];

  return (
    <ToolShell
      title={metaInfo.title}
      subtitle={metaInfo.subtitle}
      icon={isQr ? QrCode : isTimer || isDate ? Clock : isRandom ? Dices : Calculator}
      gradient={metaInfo.gradient}
      maxWidth="max-w-4xl"
    >
      {isQr && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'qr-scanner' ? (
            <>
              <FileDropArea accept="image/*" onFiles={scanQrImage} title="Upload an image containing a QR or barcode" badges={['PNG', 'JPG', 'WEBP']} />
              {scanResult && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-emerald-900 break-all">{scanResult}</span>
                  <CopyBtn text={scanResult} />
                </div>
              )}
            </>
          ) : ['barcode-generator', 'ean-barcode', 'upc-barcode'].includes(preset) ? (
            <div className="space-y-4 text-center">
              <input value={barcodeVal} onChange={(e) => setBarcodeVal(e.target.value)} className="w-full max-w-md px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono text-sm font-bold" />
              <div className="flex justify-center p-4 bg-slate-50 rounded-xl overflow-x-auto"><svg ref={barcodeSvgRef} /></div>
              <button
                type="button"
                onClick={() => {
                  if (!barcodeSvgRef.current) return;
                  const svgStr = new XMLSerializer().serializeToString(barcodeSvgRef.current);
                  downloadBlob(new Blob([svgStr], { type: 'image/svg+xml' }), `${preset}.svg`);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                <Download size={14} /> Download Barcode SVG
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {preset === 'wifi-qr' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="WiFi Network Name (SSID)" className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold" />
                  <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="WiFi Password" className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold" />
                </div>
              ) : preset === 'vcard-qr' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={vcardName} onChange={(e) => setVcardName(e.target.value)} placeholder="Full Name" className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold" />
                  <input value={vcardPhone} onChange={(e) => setVcardPhone(e.target.value)} placeholder="Phone Number" className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold" />
                </div>
              ) : (
                <input value={qrText} onChange={(e) => setQrText(e.target.value)} placeholder="Enter URL or text for QR code" className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold" />
              )}
              {qrDataUrl && (
                <div className="flex flex-col items-center gap-3 pt-2">
                  <img src={qrDataUrl} alt="QR Code" className="w-56 h-56 rounded-2xl border border-slate-200 p-3 bg-white shadow-sm" />
                  <button type="button" onClick={() => downloadDataUrl(qrDataUrl, `${preset}.png`)} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md cursor-pointer">
                    <Download size={14} /> Download QR PNG
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {isTimer && renderTimer()}
      {isDate && renderDateTools()}

      {isRandom && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {preset === 'random-picker' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Options (one per line)</label>
                <textarea value={pickInput} onChange={(e) => setPickInput(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 rounded-xl text-xs font-medium bg-slate-50 focus:bg-white" />
              </div>
            )}
            {preset === 'random-number' && (
              <div className="grid grid-cols-2 gap-4">
                <CalcInput label="Minimum" value={a} onChange={setA} />
                <CalcInput label="Maximum" value={b} onChange={setB} />
              </div>
            )}
            {preset === 'dice-roller' && (
              <CalcInput label="Number of Dice (1–10)" value={c} onChange={(v) => setC(Math.max(1, Math.min(10, Math.round(v))))} min={1} max={10} slider />
            )}
            <button type="button" onClick={rollRandom} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer">
              {preset === 'dice-roller' ? 'Roll Dice' : preset === 'random-picker' ? 'Pick Winner' : 'Generate'}
            </button>
          </div>

          {preset === 'dice-roller' && diceRolls.length > 0 && (
            <div className="flex flex-wrap gap-3 justify-center py-2">
              {diceRolls.map((val, idx) => (
                <div key={idx} className="w-16 h-16 rounded-2xl bg-white border-2 border-indigo-200 shadow-md flex items-center justify-center text-2xl font-black text-indigo-700 tabular-nums">
                  {val}
                </div>
              ))}
            </div>
          )}

          {randOut && (
            <CalcHero
              label={preset === 'random-picker' ? 'Selected Winner' : 'Generated Result'}
              value={randOut}
              tone={preset === 'random-color' ? 'slate' : 'indigo'}
              copyText={randOut}
            />
          )}
          {preset === 'random-color' && randOut && (
            <div className="h-20 rounded-2xl border border-slate-200 shadow-inner" style={{ backgroundColor: randOut }} />
          )}
        </div>
      )}

      {!isQr && !isTimer && !isDate && !isRandom && renderCalculator()}
    </ToolShell>
  );
};
