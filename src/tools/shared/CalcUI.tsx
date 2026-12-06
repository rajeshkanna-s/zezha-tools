import React from 'react';
import { CopyBtn } from './ToolShell';

export type CalcTone = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'slate';

const HERO_STYLES: Record<CalcTone, string> = {
  indigo: 'from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-indigo-200/60',
  emerald: 'from-emerald-600 via-emerald-600 to-teal-600 text-white shadow-emerald-200/60',
  amber: 'from-amber-500 via-orange-500 to-amber-600 text-white shadow-amber-200/60',
  rose: 'from-rose-600 via-pink-600 to-rose-600 text-white shadow-rose-200/60',
  sky: 'from-sky-600 via-blue-600 to-indigo-600 text-white shadow-sky-200/60',
  violet: 'from-violet-600 via-purple-600 to-indigo-600 text-white shadow-violet-200/60',
  slate: 'from-slate-800 via-slate-900 to-slate-800 text-white shadow-slate-300/60',
};

const BADGE_STYLES: Record<CalcTone, string> = {
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
  violet: 'bg-violet-50 text-violet-700 border-violet-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STAT_ACCENT: Record<CalcTone, string> = {
  indigo: 'text-indigo-600',
  emerald: 'text-emerald-600',
  amber: 'text-amber-600',
  rose: 'text-rose-600',
  sky: 'text-sky-600',
  violet: 'text-violet-600',
  slate: 'text-slate-900',
};

const STAT_BG: Record<CalcTone, string> = {
  indigo: 'bg-indigo-50/70 border-indigo-100',
  emerald: 'bg-emerald-50/70 border-emerald-100',
  amber: 'bg-amber-50/70 border-amber-100',
  rose: 'bg-rose-50/70 border-rose-100',
  sky: 'bg-sky-50/70 border-sky-100',
  violet: 'bg-violet-50/70 border-violet-100',
  slate: 'bg-slate-50/90 border-slate-200/70',
};

export function fmtNum(n: number, maxDecimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(n);
}

export function fmtCurrency(n: number, symbol = '₹', maxDecimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  const sign = n < 0 ? '-' : '';
  return `${sign}${symbol}${fmtNum(Math.abs(n), maxDecimals)}`;
}

/** Primary highlighted result banner */
export const CalcHero: React.FC<{
  label: string;
  value: string;
  sublabel?: string;
  badge?: string;
  tone?: CalcTone;
  copyText?: string;
  secondary?: { label: string; value: string }[];
}> = ({ label, value, sublabel, badge, tone = 'indigo', copyText, secondary }) => (
  <div className={`rounded-2xl bg-gradient-to-br ${HERO_STYLES[tone]} p-5 sm:p-6 shadow-lg relative overflow-hidden`}>
    <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
    <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">{label}</span>
          {badge && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/20 text-white backdrop-blur-xs">
              {badge}
            </span>
          )}
        </div>
        <div className="text-2xl sm:text-4xl font-black tracking-tight tabular-nums mt-1.5 break-words leading-tight">
          {value}
        </div>
        {sublabel && <p className="text-xs sm:text-sm text-white/85 mt-1.5 font-medium">{sublabel}</p>}
      </div>
      {copyText && (
        <div className="shrink-0">
          <CopyBtn text={copyText} label="Copy" />
        </div>
      )}
    </div>
    {secondary && secondary.length > 0 && (
      <div className="relative z-10 mt-4 pt-3.5 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {secondary.map((s) => (
          <div key={s.label} className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/70 truncate">{s.label}</div>
            <div className="text-sm sm:text-base font-extrabold tabular-nums text-white truncate mt-0.5">{s.value}</div>
          </div>
        ))}
      </div>
    )}
  </div>
);

/** Clean metric stat card */
export const CalcStatCard: React.FC<{
  label: string;
  value: string;
  hint?: string;
  tone?: CalcTone;
  copyText?: string;
}> = ({ label, value, hint, tone = 'slate', copyText }) => (
  <div className={`rounded-xl border p-3.5 sm:p-4 transition-colors ${STAT_BG[tone]}`}>
    <div className="flex items-start justify-between gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 leading-tight">{label}</span>
      {copyText && <CopyBtn text={copyText} label="" />}
    </div>
    <div className={`text-lg sm:text-xl font-black tabular-nums mt-1 break-words ${STAT_ACCENT[tone]}`}>{value}</div>
    {hint && <div className="text-[11px] text-slate-500 mt-1 leading-snug">{hint}</div>}
  </div>
);

/** Styled numeric input with optional prefix, suffix, and synchronized range slider */
export const CalcInput: React.FC<{
  label: string;
  value: number;
  onChange: (val: number) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  slider?: boolean;
  hint?: string;
}> = ({ label, value, onChange, prefix, suffix, min, max, step = 1, slider = false, hint }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2">
      <label className="text-xs font-bold text-slate-700 tracking-tight">{label}</label>
      {hint && <span className="text-[11px] font-medium text-slate-400">{hint}</span>}
    </div>
    <div className="relative flex items-center">
      {prefix && (
        <span className="absolute left-3 text-xs font-bold text-slate-400 pointer-events-none select-none">
          {prefix}
        </span>
      )}
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const parsed = parseFloat(e.target.value);
          onChange(Number.isFinite(parsed) ? parsed : 0);
        }}
        className={`w-full py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
          prefix ? 'pl-8' : 'pl-3.5'
        } ${suffix ? 'pr-14' : 'pr-3.5'}`}
      />
      {suffix && (
        <span className="absolute right-3 text-[11px] font-bold text-slate-400 pointer-events-none select-none">
          {suffix}
        </span>
      )}
    </div>
    {slider && typeof min === 'number' && typeof max === 'number' && (
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 accent-indigo-600 cursor-pointer"
      />
    )}
  </div>
);

/** Quick preset selector chips */
export const CalcPresetPills: React.FC<{
  label?: string;
  options: { label: string; active?: boolean; onClick: () => void }[];
}> = ({ label, options }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    {label && <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">{label}</span>}
    {options.map((opt) => (
      <button
        key={opt.label}
        type="button"
        onClick={opt.onClick}
        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
          opt.active
            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50/50'
        }`}
      >
        {opt.label}
      </button>
    ))}
  </div>
);

/** Horizontal stacked proportion bar with legend */
export const CalcSplitBar: React.FC<{
  title?: string;
  segments: { label: string; value: number; display: string; color: string }[];
}> = ({ title, segments }) => {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0) || 1;
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2.5">
      {title && <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</div>}
      <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex">
        {segments.map((seg) => {
          const pct = Math.max(0, (Math.max(0, seg.value) / total) * 100);
          if (pct <= 0) return null;
          return (
            <div
              key={seg.label}
              style={{ width: `${pct}%` }}
              className={`${seg.color} h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full`}
              title={`${seg.label}: ${seg.display} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {segments.map((seg) => {
          const pct = (Math.max(0, seg.value) / total) * 100;
          return (
            <div key={seg.label} className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.color}`} />
              <span className="text-slate-500 font-medium">{seg.label}:</span>
              <span className="font-bold text-slate-800 tabular-nums">{seg.display}</span>
              <span className="text-[11px] text-slate-400 tabular-nums">({pct.toFixed(1)}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Color-coded segmented range gauge with live pointer (great for BMI, CTR, ROAS, Temp) */
export const CalcGaugeBar: React.FC<{
  title: string;
  valueLabel: string;
  percent: number; // 0..100
  badge?: { text: string; tone: CalcTone };
  zones: { label: string; range: string; color: string; flex: number }[];
}> = ({ title, valueLabel, percent, badge, zones }) => {
  const clamped = Math.max(1, Math.min(99, percent));
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">{title}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-slate-900 tabular-nums">{valueLabel}</span>
          {badge && (
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${BADGE_STYLES[badge.tone]}`}>
              {badge.text}
            </span>
          )}
        </div>
      </div>
      <div className="relative pt-2 pb-1">
        <div className="w-full h-3 rounded-full overflow-hidden flex gap-0.5">
          {zones.map((z) => (
            <div key={z.label} style={{ flex: z.flex }} className={`h-full ${z.color} first:rounded-l-full last:rounded-r-full`} />
          ))}
        </div>
        <div
          style={{ left: `${clamped}%` }}
          className="absolute top-0.5 -translate-x-1/2 flex flex-col items-center pointer-events-none transition-all duration-300"
        >
          <div className="w-4 h-4 rounded-full bg-slate-900 border-2 border-white shadow-md" />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        {zones.map((z) => (
          <div key={z.label} className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${z.color}`} />
            <span className="font-semibold text-slate-700 truncate">{z.label}</span>
            <span className="text-slate-400 font-mono text-[10px] shrink-0">{z.range}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Subtle step-by-step formula card */
export const CalcFormulaCard: React.FC<{
  formula: string;
  note?: string;
}> = ({ formula, note }) => (
  <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 px-4 py-3 text-xs space-y-1">
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Formula</span>
      <code className="font-mono font-semibold text-slate-700">{formula}</code>
    </div>
    {note && <p className="text-[11px] text-slate-500 leading-relaxed">{note}</p>}
  </div>
);

/** Clean responsive breakdown table */
export const CalcTable: React.FC<{
  title?: string;
  headers: string[];
  rows: (string | number)[][];
}> = ({ title, headers, rows }) => (
  <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
    {title && (
      <div className="px-4 py-2.5 bg-slate-50/90 border-b border-slate-100 text-xs font-bold text-slate-700">
        {title}
      </div>
    )}
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
          <tr>
            {headers.map((h, i) => (
              <th key={h} className={`px-3.5 py-2.5 ${i > 0 ? 'text-right' : ''}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-slate-50/70 transition-colors">
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-3.5 py-2 tabular-nums ${
                    cIdx === 0 ? 'font-bold text-slate-700' : 'text-right font-semibold text-slate-600'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
