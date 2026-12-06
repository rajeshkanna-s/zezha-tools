import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import JsBarcode from 'jsbarcode';
import { QrCode, Clock, Calculator, Dices, Download } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { downloadBlob, downloadDataUrl, loadImageElement } from '../shared/download';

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

const TITLES: Record<TimeFinanceQrPreset, string> = {
  'percentage-change': 'Percentage Change Calculator', 'ratio-calculator': 'Ratio Simplifier',
  'proportion-calculator': 'Proportion Solver (A:B = C:X)', 'compound-interest': 'Compound Interest Calculator',
  'cagr-calculator': 'CAGR Growth Calculator', 'simple-interest': 'Simple Interest Calculator',
  'inflation-calculator': 'Inflation Future Cost Calculator', 'savings-goal': 'Savings Goal Planner',
  'rule-of-72': 'Rule of 72 Doubling Time', 'unit-price': 'Unit Price Comparison',
  'vat-calculator': 'VAT / Sales Tax Calculator', 'discount-calculator': 'Discount & Final Price',
  'tip-calculator': 'Tip Calculator', 'split-bill': 'Split Bill Calculator',
  'mortgage-calculator': 'Mortgage Payment Calculator', 'bmi-calculator': 'BMI Calculator',
  'calorie-calculator': 'Daily Calorie (TDEE) Calculator', 'age-calculator': 'Exact Age Calculator',
  'fuel-cost-calculator': 'Fuel Trip Cost Calculator', 'electricity-cost-calculator': 'Electricity Cost Calculator',
  'pace-calculator': 'Running Pace Calculator',
  'time-calculator': 'Time Duration Adder', 'date-difference': 'Date Difference Calculator',
  'add-days': 'Add / Subtract Days', 'timezone-converter': 'Timezone Converter', 'world-clock': 'World Clock',
  'week-number': 'ISO Week Number Finder', 'iso-8601-formatter': 'ISO-8601 Date Formatter',
  'relative-time': 'Relative Time Formatter', 'countdown-timer': 'Event Countdown Timer',
  'duration-calculator': 'Duration Calculator', 'working-days': 'Business / Working Days Counter',
  'stopwatch': 'Precision Stopwatch', 'timer': 'Countdown Timer', 'pomodoro-timer': 'Pomodoro Focus Timer (25/5)',
  'qr-generator': 'QR Code Generator', 'wifi-qr': 'WiFi QR Code Generator', 'vcard-qr': 'vCard Contact QR Generator',
  'qr-scanner': 'QR & Barcode Scanner', 'barcode-generator': 'Barcode Generator (CODE128)',
  'ean-barcode': 'EAN-13 Barcode Generator', 'upc-barcode': 'UPC Barcode Generator',
  'random-number': 'Random Number Generator', 'random-color': 'Random Color Generator',
  'random-name': 'Random Name Generator', 'random-picker': 'Random Wheel / List Picker', 'dice-roller': 'Dice Roller',
};

export const TimeFinanceQrStudio: React.FC<{ preset?: TimeFinanceQrPreset }> = ({ preset = 'qr-generator' }) => {
  const [a, setA] = useState(preset === 'ratio-calculator' ? 1920 : preset === 'proportion-calculator' ? 4 : preset === 'calorie-calculator' ? 70 : preset === 'age-calculator' ? 1996 : preset === 'fuel-cost-calculator' ? 350 : preset === 'electricity-cost-calculator' ? 1500 : preset === 'pace-calculator' ? 10 : 10000);
  const [b, setB] = useState(preset === 'ratio-calculator' ? 1080 : preset === 'proportion-calculator' ? 3 : preset === 'calorie-calculator' ? 175 : preset === 'fuel-cost-calculator' ? 18 : preset === 'electricity-cost-calculator' ? 6 : preset === 'pace-calculator' ? 50 : preset === 'bmi-calculator' ? 172 : 8.5);
  const [c, setC] = useState(preset === 'proportion-calculator' ? 1200 : preset === 'calorie-calculator' ? 28 : preset === 'fuel-cost-calculator' ? 105 : preset === 'electricity-cost-calculator' ? 8 : preset === 'pace-calculator' ? 0 : 5);
  const [date1, setDate1] = useState('2026-01-01');
  const [date2, setDate2] = useState('2026-12-31');
  const [daysOffset, setDaysOffset] = useState(30);
  const [tz, setTz] = useState('Asia/Kolkata');

  // Timer/Stopwatch
  const [running, setRunning] = useState(false);
  const [ms, setMs] = useState(preset === 'pomodoro-timer' ? 25 * 60 * 1000 : preset === 'timer' ? 5 * 60 * 1000 : 0);

  // QR & Barcode
  const [qrText, setQrText] = useState('https://zezhatools.com');
  const [wifiSsid, setWifiSsid] = useState('ZezhaOffice');
  const [wifiPass, setWifiPass] = useState('secret123');
  const [vcardName, setVcardName] = useState('Abhinav Jha');
  const [vcardPhone, setVcardPhone] = useState('+919876543210');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [scanResult, setScanResult] = useState('');
  const [barcodeVal, setBarcodeVal] = useState(preset === 'ean-barcode' ? '5901234123457' : preset === 'upc-barcode' ? '012345678905' : 'ZEZHA-2026');
  const barcodeSvgRef = useRef<SVGSVGElement>(null);

  // Random
  const [pickInput, setPickInput] = useState('Pizza\nBiryani\nTacos\nSushi\nDosa');
  const [randOut, setRandOut] = useState('');

  useEffect(() => {
    if (!running) return;
    const isCountDown = preset === 'timer' || preset === 'pomodoro-timer';
    const id = window.setInterval(() => {
      setMs((prev) => (isCountDown ? Math.max(0, prev - 100) : prev + 100));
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
      setRandOut('#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'));
    } else if (preset === 'random-name') {
      const first = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Liam', 'Sophia', 'Noah', 'Ananya'];
      const last = ['Sharma', 'Nair', 'Patel', 'Reddy', 'Chen', 'Walker', 'Iyer', 'Verma'];
      setRandOut(`${first[Math.floor(Math.random() * first.length)]} ${last[Math.floor(Math.random() * last.length)]}`);
    } else if (preset === 'dice-roller') {
      const count = Math.max(1, Math.min(10, Math.floor(c)));
      const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
      setRandOut(`Rolls: [${rolls.join(', ')}] — Total: ${rolls.reduce((x, y) => x + y, 0)}`);
    } else {
      const items = pickInput.split('\n').map((x) => x.trim()).filter(Boolean);
      setRandOut(items[Math.floor(Math.random() * items.length)] || '');
    }
  };

  const isQr = ['qr-generator', 'wifi-qr', 'vcard-qr', 'qr-scanner', 'barcode-generator', 'ean-barcode', 'upc-barcode'].includes(preset);
  const isTimer = ['stopwatch', 'timer', 'pomodoro-timer'].includes(preset);
  const isDate = ['time-calculator', 'date-difference', 'add-days', 'timezone-converter', 'world-clock', 'week-number', 'iso-8601-formatter', 'relative-time', 'countdown-timer', 'duration-calculator', 'working-days'].includes(preset);
  const isRandom = ['random-number', 'random-color', 'random-name', 'random-picker', 'dice-roller'].includes(preset);

  const calcOutput = (() => {
    const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
    if (preset === 'percentage-change') return `Change: ${(((b - a) / (a || 1)) * 100).toFixed(2)}%`;
    if (preset === 'ratio-calculator') {
      const ia = Math.round(Math.abs(a)) || 1, ib = Math.round(Math.abs(b)) || 1;
      const g = gcd(ia, ib) || 1;
      return `Simplified Ratio: ${ia / g} : ${ib / g} (Decimal ${(ia / ib).toFixed(4)})`;
    }
    if (preset === 'proportion-calculator') {
      const x = (b * c) / (a || 1);
      return `${a} : ${b} = ${c} : ${x.toFixed(4)}`;
    }
    if (preset === 'unit-price') {
      const unitCost = a / Math.max(0.0001, b);
      return `Unit Cost: ${unitCost.toFixed(4)} / unit · Cost for ${Math.max(1, c)} units: ${(unitCost * Math.max(1, c)).toFixed(2)}`;
    }
    if (preset === 'compound-interest') { const amt = a * Math.pow(1 + b / 100, c); return `Final: ${amt.toFixed(2)} (Interest: ${(amt - a).toFixed(2)})`; }
    if (preset === 'simple-interest') { const si = (a * b * c) / 100; return `Final: ${(a + si).toFixed(2)} (Interest: ${si.toFixed(2)})`; }
    if (preset === 'cagr-calculator') return `CAGR: ${((Math.pow((b || 1) / (a || 1), 1 / Math.max(1, c)) - 1) * 100).toFixed(2)}%`;
    if (preset === 'rule-of-72') return `Doubles in ~${(72 / Math.max(0.1, b)).toFixed(2)} years at ${b}%`;
    if (preset === 'inflation-calculator') return `Future Equivalent: ${(a * Math.pow(1 + b / 100, c)).toFixed(2)}`;
    if (preset === 'savings-goal') return `Monthly Deposit Needed: ${(a / Math.max(1, c * 12)).toFixed(2)}`;
    if (preset === 'discount-calculator') return `Discount: ${((a * b) / 100).toFixed(2)} · Final Price: ${(a - (a * b) / 100).toFixed(2)}`;
    if (preset === 'vat-calculator') return `Tax (${b}%): ${((a * b) / 100).toFixed(2)} · Total: ${(a + (a * b) / 100).toFixed(2)}`;
    if (preset === 'tip-calculator' || preset === 'split-bill') {
      const tot = a + (a * b) / 100;
      return `Total: ${tot.toFixed(2)} · Per Person (${Math.max(1, c)}): ${(tot / Math.max(1, c)).toFixed(2)}`;
    }
    if (preset === 'bmi-calculator') { const m = (b || 170) / 100; const bmi = (a || 70) / (m * m); return `BMI: ${bmi.toFixed(1)} (${bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese'})`; }
    if (preset === 'calorie-calculator') {
      const bmr = 10 * (a || 70) + 6.25 * (b || 175) - 5 * (c || 28) + 5;
      return `BMR: ${Math.round(bmr)} kcal/day · Light TDEE: ${Math.round(bmr * 1.375)} kcal · Active TDEE: ${Math.round(bmr * 1.55)} kcal`;
    }
    if (preset === 'age-calculator') {
      const birth = new Date(date1), now = new Date();
      let yrs = now.getFullYear() - birth.getFullYear();
      let mos = now.getMonth() - birth.getMonth();
      let days = now.getDate() - birth.getDate();
      if (days < 0) { mos--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
      if (mos < 0) { yrs--; mos += 12; }
      return `Exact Age: ${yrs} years, ${mos} months, ${days} days`;
    }
    if (preset === 'fuel-cost-calculator') {
      const liters = a / Math.max(0.1, b);
      return `Fuel Needed: ${liters.toFixed(2)} L · Total Trip Cost: ${(liters * c).toFixed(2)}`;
    }
    if (preset === 'electricity-cost-calculator') {
      const kwhDay = (a / 1000) * b;
      return `Daily: ${kwhDay.toFixed(2)} kWh (${(kwhDay * c).toFixed(2)}) · Monthly (30d): ${(kwhDay * 30).toFixed(1)} kWh (${(kwhDay * 30 * c).toFixed(2)})`;
    }
    if (preset === 'pace-calculator') {
      const minPerKm = b / Math.max(0.01, a);
      const mm = Math.floor(minPerKm), ss = Math.round((minPerKm - mm) * 60);
      return `Pace: ${mm}:${String(ss).padStart(2, '0')} /km · Speed: ${((a / Math.max(0.01, b)) * 60).toFixed(2)} km/h`;
    }
    if (preset === 'mortgage-calculator') {
      const r = b / 1200, n = Math.max(1, c * 12);
      const emi = r === 0 ? a / n : (a * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      return `Monthly: ${emi.toFixed(2)} · Total Interest: ${(emi * n - a).toFixed(2)}`;
    }
    return `Result: ${((a * b) / (c || 1)).toFixed(2)}`;
  })();

  return (
    <ToolShell
      title={TITLES[preset]}
      subtitle="100% browser-native, mobile-friendly calculation & generation"
      icon={isQr ? QrCode : isTimer || isDate ? Clock : isRandom ? Dices : Calculator}
      gradient="from-indigo-500 to-teal-600 shadow-indigo-200"
    >
      {isQr && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'qr-scanner' ? (
            <>
              <FileDropArea accept="image/*" onFiles={scanQrImage} title="Upload an image containing a QR or barcode" badges={['PNG', 'JPG', 'WEBP']} />
              {scanResult && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-emerald-900 break-all">{scanResult}</span>
                  <CopyBtn text={scanResult} />
                </div>
              )}
            </>
          ) : ['barcode-generator', 'ean-barcode', 'upc-barcode'].includes(preset) ? (
            <div className="space-y-4 text-center">
              <input value={barcodeVal} onChange={(e) => setBarcodeVal(e.target.value)} className="w-full max-w-md px-3.5 py-2 border border-slate-200 rounded-xl font-mono text-sm" />
              <div className="flex justify-center p-4 bg-slate-50 rounded-xl overflow-x-auto"><svg ref={barcodeSvgRef} /></div>
              <button
                onClick={() => {
                  if (!barcodeSvgRef.current) return;
                  const svgStr = new XMLSerializer().serializeToString(barcodeSvgRef.current);
                  downloadBlob(new Blob([svgStr], { type: 'image/svg+xml' }), `${preset}.svg`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                <Download size={14} /> Download Barcode SVG
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {preset === 'wifi-qr' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="WiFi SSID" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                  <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Password" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                </div>
              ) : preset === 'vcard-qr' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={vcardName} onChange={(e) => setVcardName(e.target.value)} placeholder="Full Name" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                  <input value={vcardPhone} onChange={(e) => setVcardPhone(e.target.value)} placeholder="Phone" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                </div>
              ) : (
                <input value={qrText} onChange={(e) => setQrText(e.target.value)} placeholder="URL or text for QR" className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs" />
              )}
              {qrDataUrl && (
                <div className="flex flex-col items-center gap-3">
                  <img src={qrDataUrl} alt="QR Code" className="w-56 h-56 rounded-xl border border-slate-200 p-2 bg-white" />
                  <button onClick={() => downloadDataUrl(qrDataUrl, `${preset}.png`)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                    <Download size={14} /> Download QR PNG
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {isTimer && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm text-center space-y-5">
          <div className="text-5xl font-black font-mono text-slate-900">
            {String(Math.floor(ms / 60000)).padStart(2, '0')}:{String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.{Math.floor((ms % 1000) / 100)}
          </div>
          <div className="flex justify-center gap-2">
            <button onClick={() => setRunning((r) => !r)} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
              {running ? 'Pause' : 'Start'}
            </button>
            <button onClick={() => { setRunning(false); setMs(preset === 'pomodoro-timer' ? 25 * 60 * 1000 : preset === 'timer' ? 5 * 60 * 1000 : 0); }} className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
              Reset
            </button>
          </div>
        </div>
      )}

      {isDate && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl" />
            {preset === 'add-days' ? (
              <input type="number" value={daysOffset} onChange={(e) => setDaysOffset(Number(e.target.value) || 0)} className="px-3 py-2 border border-slate-200 rounded-xl" />
            ) : (
              <select value={tz} onChange={(e) => setTz(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
                {['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'].map((z) => <option key={z}>{z}</option>)}
              </select>
            )}
          </div>
          <div className="p-4 rounded-xl bg-indigo-50 text-xs font-bold text-indigo-900 space-y-1.5">
            {(() => {
              const d1 = new Date(date1), d2 = new Date(date2);
              const diffDays = Math.round((d2.getTime() - d1.getTime()) / 86400000);
              const added = new Date(d1.getTime() + daysOffset * 86400000);
              const tmp = new Date(Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate()));
              tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
              const weekNo = Math.ceil((((tmp.getTime() - Date.UTC(tmp.getUTCFullYear(), 0, 1)) / 86400000) + 1) / 7);
              let workDays = 0;
              const stepDir = d2 >= d1 ? 1 : -1;
              const cur = new Date(d1);
              for (let i = 0; i <= Math.min(3650, Math.abs(diffDays)); i++) {
                const day = cur.getDay();
                if (day !== 0 && day !== 6) workDays++;
                cur.setDate(cur.getDate() + stepDir);
              }
              const daysFromNow = Math.round((d1.getTime() - Date.now()) / 86400000);
              return (
                <>
                  <p>Difference: {diffDays} days ({Math.abs(diffDays * 24)} hours) | Working Days (Mon–Fri): {workDays}</p>
                  <p>ISO Week: Week {weekNo} of {tmp.getUTCFullYear()} | ISO-8601: {d1.toISOString()}</p>
                  <p>Relative to Now: {daysFromNow === 0 ? 'Today' : daysFromNow > 0 ? `In ${daysFromNow} day(s)` : `${Math.abs(daysFromNow)} day(s) ago`} | Add {daysOffset} days: {added.toDateString()}</p>
                  <p>{tz} Now: {new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeStyle: 'medium', timeZone: tz }).format(new Date())}</p>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {isRandom && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'random-picker' && <textarea value={pickInput} onChange={(e) => setPickInput(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 rounded-xl text-xs" />}
          {preset === 'random-number' && (
            <div className="grid grid-cols-2 gap-3">
              <input type="number" value={a} onChange={(e) => setA(Number(e.target.value) || 0)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <input type="number" value={b} onChange={(e) => setB(Number(e.target.value) || 100)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </div>
          )}
          <button onClick={rollRandom} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">Generate / Pick</button>
          {randOut && (
            <div className="p-4 rounded-xl bg-slate-50 flex items-center justify-between font-bold text-base text-slate-900">
              <span className="flex items-center gap-2">
                {preset === 'random-color' && <span className="w-6 h-6 rounded-md border" style={{ backgroundColor: randOut }} />}
                {randOut}
              </span>
              <CopyBtn text={randOut} />
            </div>
          )}
        </div>
      )}

      {!isQr && !isTimer && !isDate && !isRandom && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset === 'age-calculator' ? (
            <label className="text-xs font-semibold text-slate-600 block">
              Date of Birth
              <input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className="mt-1 w-full max-w-xs px-3 py-2 border border-slate-200 rounded-xl" />
            </label>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-600">
              <label>{preset === 'bmi-calculator' || preset === 'calorie-calculator' ? 'Weight (kg)' : preset === 'fuel-cost-calculator' ? 'Distance (km)' : preset === 'electricity-cost-calculator' ? 'Wattage (W)' : preset === 'pace-calculator' ? 'Distance (km)' : preset === 'ratio-calculator' || preset === 'proportion-calculator' ? 'Value A' : 'Value / Principal'}<input type="number" value={a} onChange={(e) => setA(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
              <label>{preset === 'bmi-calculator' || preset === 'calorie-calculator' ? 'Height (cm)' : preset === 'fuel-cost-calculator' ? 'Mileage (km/L)' : preset === 'electricity-cost-calculator' ? 'Hours / Day' : preset === 'pace-calculator' ? 'Total Time (min)' : preset === 'ratio-calculator' || preset === 'proportion-calculator' ? 'Value B' : 'Rate (%) / Target'}<input type="number" step="0.1" value={b} onChange={(e) => setB(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
              <label>{preset === 'calorie-calculator' ? 'Age (years)' : preset === 'fuel-cost-calculator' ? 'Fuel Price / L' : preset === 'electricity-cost-calculator' ? 'Rate per kWh' : preset === 'proportion-calculator' ? 'Value C' : 'Years / Count / Split'}<input type="number" step="0.1" value={c} onChange={(e) => setC(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            </div>
          )}
          <div className="p-4 rounded-xl bg-indigo-50 text-base font-extrabold text-indigo-900">{calcOutput}</div>
        </div>
      )}
    </ToolShell>
  );
};
