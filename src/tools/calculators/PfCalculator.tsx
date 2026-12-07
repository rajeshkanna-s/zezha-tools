import React, { useState, useMemo } from 'react';
import {
  Landmark, ShieldCheck, Calculator, Calendar, AlertTriangle, CheckCircle2,
  Download, Copy, Check, TrendingUp, Coins, FileSpreadsheet, Info, Scale, Sparkles
} from 'lucide-react';
import {
  LATEST_EPF_RATE,
  NEW_WAGE_CEILING,
  LEGACY_WAGE_CEILING,
  EMPLOYEE_TAX_FREE_CAP,
  EPFO_RATE_HISTORY,
  FY_MONTH_LABELS,
  calculatePfProjection,
  calculateSingleFyPassbook,
  calculateEpsPension,
  evaluateWithdrawalTax,
  type PfCeilingMode,
} from './pfEngine';
import { downloadBlob } from '../shared/download';
import { NumericInput } from '@/components/NumericInput';

type ActiveTab = 'retirement' | 'passbook' | 'pension' | 'withdrawal';

const CEILING_MODES: {
  id: PfCeilingMode;
  label: string;
  badge: string;
  desc: string;
}[] = [
  {
    id: 'actual-new-25k',
    label: 'Actual Basic + ₹25K EPS Cap',
    badge: '2026 Standard',
    desc: '12% on actual Basic+DA; Employer EPS capped at ₹2,083/mo (8.33% of ₹25K), balance to EPF',
  },
  {
    id: 'capped-25k',
    label: 'Capped at ₹25,000 Ceiling',
    badge: 'New Sep 2026',
    desc: 'Statutory cap: Employee ₹3,000/mo, Employer EPF ₹917/mo + EPS ₹2,083/mo',
  },
  {
    id: 'no-eps-full-12',
    label: 'No EPS (100% Employer to EPF)',
    badge: 'Max Corpus',
    desc: 'First-time EPF joiner earning > ceiling — entire Employer 12% goes into EPF (₹0 EPS)',
  },
  {
    id: 'actual-legacy-15k',
    label: 'Actual Basic + Legacy ₹15K EPS',
    badge: 'Pre-Sep 2026',
    desc: '12% on actual Basic+DA with legacy ₹1,250/mo EPS cap',
  },
  {
    id: 'capped-15k',
    label: 'Capped at ₹15,000 (Legacy)',
    badge: 'Old Rule',
    desc: 'Legacy cap: Employee ₹1,800/mo, Employer EPF ₹550/mo + EPS ₹1,250/mo',
  },
];

function fmtInr(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function fmtInrExact(n: number): string {
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtCompactInr(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return fmtInr(n);
}

export const PfCalculator: React.FC = () => {
  const [tab, setTab] = useState<ActiveTab>('retirement');

  // ── Tab 1: Retirement Projection State ──
  const [monthlyBasicDa, setMonthlyBasicDa] = useState(50000);
  const [currentAge, setCurrentAge] = useState(28);
  const [retirementAge, setRetirementAge] = useState(58);
  const [existingBalance, setExistingBalance] = useState(250000);
  const [existingServiceYears, setExistingServiceYears] = useState(3);
  const [employeePct, setEmployeePct] = useState(12);
  const [vpfExtraPct, setVpfExtraPct] = useState(0);
  const [annualHikePct, setAnnualHikePct] = useState(8);
  const [interestRatePct, setInterestRatePct] = useState(LATEST_EPF_RATE);
  const [ceilingMode, setCeilingMode] = useState<PfCeilingMode>('actual-new-25k');
  const [inflationPct, setInflationPct] = useState(6);
  const [taxSlabPct, setTaxSlabPct] = useState(30);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportingXlsx, setExportingXlsx] = useState(false);

  // ── Tab 2: Single-FY Passbook Checker State ──
  const [pbOpening, setPbOpening] = useState(300000);
  const [pbEmpMonthly, setPbEmpMonthly] = useState(6000);
  const [pbVpfMonthly, setPbVpfMonthly] = useState(0);
  const [pbErEpfMonthly, setPbErEpfMonthly] = useState(3917);
  const [pbRate, setPbRate] = useState(LATEST_EPF_RATE);
  const [pbWithdrawal, setPbWithdrawal] = useState(0);
  const [pbWithdrawMonth, setPbWithdrawMonth] = useState(6); // Oct

  // ── Tab 3: EPS-95 Pension Standalone Estimator State ──
  const [epsBasicDa, setEpsBasicDa] = useState(40000);
  const [epsServiceYears, setEpsServiceYears] = useState(25);
  const [epsRetireAge, setEpsRetireAge] = useState(58);

  // ── Tab 4: Withdrawal & Section 192A TDS Checker State ──
  const [wdAmount, setWdAmount] = useState(180000);
  const [wdYears, setWdYears] = useState(3.5);
  const [wdHasPan, setWdHasPan] = useState(true);
  const [wdForm15GH, setWdForm15GH] = useState(false);
  const [wdInvoluntary, setWdInvoluntary] = useState(false);

  const safeRetireAge = Math.max(currentAge + 1, Math.min(65, retirementAge));

  const projection = useMemo(
    () =>
      calculatePfProjection({
        monthlyBasicDa,
        currentAge,
        retirementAge: safeRetireAge,
        existingEpfBalance: existingBalance,
        employeeContribPct: employeePct,
        vpfExtraPct,
        annualSalaryHikePct: annualHikePct,
        interestRatePct,
        ceilingMode,
        inflationRatePct: inflationPct,
        taxSlabPct,
        existingServiceYears,
      }),
    [
      monthlyBasicDa,
      currentAge,
      safeRetireAge,
      existingBalance,
      employeePct,
      vpfExtraPct,
      annualHikePct,
      interestRatePct,
      ceilingMode,
      inflationPct,
      taxSlabPct,
      existingServiceYears,
    ]
  );

  const passbookResult = useMemo(
    () =>
      calculateSingleFyPassbook({
        openingBalance: pbOpening,
        monthlyEmployeeEpf: pbEmpMonthly,
        monthlyVpf: pbVpfMonthly,
        monthlyEmployerEpf: pbErEpfMonthly,
        interestRatePct: pbRate,
        withdrawalAmount: pbWithdrawal,
        withdrawalMonthIndex: pbWithdrawal > 0 ? pbWithdrawMonth : -1,
      }),
    [pbOpening, pbEmpMonthly, pbVpfMonthly, pbErEpfMonthly, pbRate, pbWithdrawal, pbWithdrawMonth]
  );

  const epsNew25k = useMemo(
    () =>
      calculateEpsPension({
        ceilingMode: 'actual-new-25k',
        finalMonthlyBasicDa: epsBasicDa,
        totalServiceYears: epsServiceYears,
        retirementAge: epsRetireAge,
        totalEpsContributed: Math.round(Math.min(epsBasicDa, NEW_WAGE_CEILING) * 0.0833 * 12 * epsServiceYears),
      }),
    [epsBasicDa, epsServiceYears, epsRetireAge]
  );

  const epsOld15k = useMemo(
    () =>
      calculateEpsPension({
        ceilingMode: 'actual-legacy-15k',
        finalMonthlyBasicDa: epsBasicDa,
        totalServiceYears: epsServiceYears,
        retirementAge: epsRetireAge,
        totalEpsContributed: Math.round(Math.min(epsBasicDa, LEGACY_WAGE_CEILING) * 0.0833 * 12 * epsServiceYears),
      }),
    [epsBasicDa, epsServiceYears, epsRetireAge]
  );

  const withdrawalEval = useMemo(
    () =>
      evaluateWithdrawalTax({
        withdrawalAmount: wdAmount,
        continuousServiceYears: wdYears,
        hasPanSeeded: wdHasPan,
        submittedForm15GH: wdForm15GH,
        involuntaryTermination: wdInvoluntary,
      }),
    [wdAmount, wdYears, wdHasPan, wdForm15GH, wdInvoluntary]
  );

  // Sync Year-1 monthly numbers into Passbook Checker with 1 click
  const syncProjectionToPassbook = () => {
    setPbOpening(existingBalance);
    setPbEmpMonthly(projection.firstYearMonthlySplit.employeeMandatory);
    setPbVpfMonthly(projection.firstYearMonthlySplit.employeeVpf);
    setPbErEpfMonthly(projection.firstYearMonthlySplit.employerEpf);
    setPbRate(interestRatePct);
    setPbWithdrawal(0);
    setTab('passbook');
  };

  // Copy summary report
  const handleCopySummary = async () => {
    const lines = [
      `Indian EPF / PF Retirement Projection (Zezha Tools)`,
      `EPFO Interest Rate: ${interestRatePct}% p.a. | Ceiling Mode: ${CEILING_MODES.find((m) => m.id === ceilingMode)?.label}`,
      `Basic + DA: ${fmtInr(monthlyBasicDa)}/mo | Age: ${currentAge} -> ${safeRetireAge} (${projection.yearsToRetire} yrs) | Hike: ${annualHikePct}%/yr`,
      `Year-1 Monthly Split: Employee EPF ${fmtInr(projection.firstYearMonthlySplit.employeeMandatory)}${projection.firstYearMonthlySplit.employeeVpf > 0 ? ` + VPF ${fmtInr(projection.firstYearMonthlySplit.employeeVpf)}` : ''} | Employer EPF ${fmtInr(projection.firstYearMonthlySplit.employerEpf)} | Employer EPS ${fmtInr(projection.firstYearMonthlySplit.employerEps)}`,
      `Projected Gross EPF Corpus: ${fmtInr(projection.finalGrossCorpus)} (${fmtCompactInr(projection.finalGrossCorpus)})`,
      projection.totalRule9DTax > 0
        ? `Net Post-Tax Corpus (after Rule 9D excess interest tax): ${fmtInr(projection.finalNetPostTaxCorpus)}`
        : `Tax Status: 100% EEE Tax-Free (within ₹2.5L/yr employee limit)`,
      `Today's Value (${inflationPct}% inflation): ${fmtInr(projection.inflationAdjustedCorpus)}`,
      projection.epsPension.eligible
        ? `Est. Monthly EPS-95 Pension: ${fmtInr(projection.epsPension.monthlyPension)}/month`
        : `EPS-95 Pension: ${projection.epsPension.reason}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  // Export Year-by-Year Schedule to CSV
  const handleExportCsv = () => {
    const headers = [
      'Year', 'FY', 'Age', 'Monthly Basic+DA (INR)', 'Opening Balance (INR)',
      'Employee EPF (INR)', 'VPF (INR)', 'Employer EPF (INR)', 'Employer EPS (INR)',
      'Non-Taxable Interest (INR)', 'Taxable Interest (INR)', 'Rule 9D Tax (INR)',
      'Closing Balance Gross (INR)', 'Closing Balance Post-Tax (INR)',
    ];
    const rows = projection.yearlySchedule.map((r) => [
      r.yearNumber, r.fyLabel, r.age, r.monthlyBasicDa, r.openingBalance,
      r.employeeMandatoryYearly, r.vpfYearly, r.employerEpfYearly, r.employerEpsYearly,
      r.interestNonTaxable, r.interestTaxable, r.taxOnExcessInterest,
      r.closingBalance, r.closingNetPostTax,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `indian-epf-projection-${currentAge}-to-${safeRetireAge}.csv`);
  };

  // Export Year-by-Year Schedule to native Excel (.xlsx) lazily via our zero-dep OOXML writer
  const handleExportExcel = async () => {
    setExportingXlsx(true);
    try {
      const { exportRowsToExcel } = await import('@/utils/excelExport');
      const rows = projection.yearlySchedule.map((r) => ({
        Year: r.yearNumber,
        'Financial Year': r.fyLabel,
        Age: r.age,
        'Monthly Basic+DA (INR)': r.monthlyBasicDa,
        'Opening Balance (INR)': r.openingBalance,
        'Employee EPF (INR)': r.employeeMandatoryYearly,
        'VPF (INR)': r.vpfYearly,
        'Employer EPF (INR)': r.employerEpfYearly,
        'Employer EPS (INR)': r.employerEpsYearly,
        'Non-Taxable Interest (INR)': r.interestNonTaxable,
        'Taxable Interest (INR)': r.interestTaxable,
        'Rule 9D Tax (INR)': r.taxOnExcessInterest,
        'Closing Balance (INR)': r.closingBalance,
        'Net Post-Tax Corpus (INR)': r.closingNetPostTax,
      }));
      exportRowsToExcel(rows, 'EPF Schedule', `indian-epf-schedule-${currentAge}-to-${safeRetireAge}.xlsx`);
    } finally {
      setExportingXlsx(false);
    }
  };

  // Donut proportions
  const donutTotal = Math.max(
    1,
    existingBalance + projection.totalEmployeeAll + projection.totalEmployerEpf + projection.totalInterestEarned
  );
  const segExisting = ((existingBalance / donutTotal) * 100);
  const segEmployee = ((projection.totalEmployeeAll / donutTotal) * 100);
  const segEmployer = ((projection.totalEmployerEpf / donutTotal) * 100);
  const segInterest = Math.max(0, 100 - segExisting - segEmployee - segEmployer);

  const circumference = 2 * Math.PI * 40; // ~251.327
  const dExisting = (segExisting / 100) * circumference;
  const dEmployee = (segEmployee / 100) * circumference;
  const dEmployer = (segEmployer / 100) * circumference;
  const dInterest = (segInterest / 100) * circumference;

  // Year-1 Rule 9D employee cap usage
  const yr1EmpAnnual = projection.firstYearMonthlySplit.employeeTotal * 12;
  const capUsedPct = Math.min(100, Math.round((yr1EmpAnnual / EMPLOYEE_TAX_FREE_CAP) * 100));

  // Sample up to 24 evenly spaced bars for clean SVG stacked growth chart
  const chartRows = useMemo(() => {
    const all = projection.yearlySchedule;
    if (all.length <= 24) return all;
    const step = (all.length - 1) / 23;
    return Array.from({ length: 24 }, (_, i) => all[Math.round(i * step)]);
  }, [projection.yearlySchedule]);
  const maxChartVal = Math.max(1, chartRows[chartRows.length - 1]?.closingBalance || 1);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-12 space-y-5">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 rounded-2xl sm:rounded-3xl p-5 sm:p-6 text-white shadow-lg shadow-emerald-200/50 dark:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
              <Landmark size={24} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                  Indian PF / EPF Calculator
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wide">
                  2026 Updated
                </span>
              </div>
              <p className="text-xs sm:text-sm text-emerald-50/95 mt-1 max-w-2xl">
                Official EPFO Para 60 monthly running-balance interest · 8.25% rate · New ₹25,000 wage ceiling (Sep 2026) · VPF &amp; Rule 9D ₹2.5L tax tracker · EPS-95 pension
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/20">
              EPFO Rate: <strong>8.25% p.a.</strong> (FY 25–26)
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/20">
              Wage Ceiling: <strong>₹25,000/mo</strong>
            </span>
          </div>
        </div>

        {/* 4 Interactive Mode Tabs */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-950/20 p-1.5 rounded-2xl">
          {([
            { id: 'retirement', icon: TrendingUp, label: 'EPF + VPF Corpus' },
            { id: 'passbook', icon: Calendar, label: 'FY Passbook (Apr–Mar)' },
            { id: 'pension', icon: Coins, label: 'EPS-95 Pension' },
            { id: 'withdrawal', icon: ShieldCheck, label: 'Withdrawal & Tax Rules' },
          ] as const).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-emerald-50 hover:bg-white/10'
                }`}
              >
                <Icon size={14} />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: EPF + VPF RETIREMENT STUDIO                                      */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {tab === 'retirement' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: Inputs */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-5">
              {/* Monthly Basic + DA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                    Monthly Basic Salary + DA
                  </label>
                  <div className="relative w-36">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                    <NumericInput
                      min={0}
                      max={5000000}
                      fallbackValue={0}
                      allowDecimal={false}
                      formatIndian={true}
                      value={monthlyBasicDa}
                      onChange={(v) => setMonthlyBasicDa(v)}
                      placeholder="50,000"
                      className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold text-right text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min={10000}
                  max={250000}
                  step={1000}
                  value={Math.min(250000, monthlyBasicDa)}
                  onChange={(e) => setMonthlyBasicDa(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { l: '₹25K', v: 25000 },
                    { l: '₹50K', v: 50000 },
                    { l: '₹80K', v: 80000 },
                    { l: '₹1.25L', v: 125000 },
                    { l: '₹2L', v: 200000 },
                  ].map((p) => (
                    <button
                      key={p.v}
                      type="button"
                      onClick={() => setMonthlyBasicDa(p.v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        monthlyBasicDa === p.v
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      {p.l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Wage Ceiling & Company PF Structure */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200 uppercase tracking-wide block">
                  PF Wage Ceiling &amp; EPS Rule
                </label>
                <div className="space-y-1.5">
                  {CEILING_MODES.map((m) => {
                    const active = ceilingMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCeilingMode(m.id)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-emerald-400'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                            {m.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                              active
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {m.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {m.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Age & Existing Corpus Grid */}
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Current Age <span className="font-normal text-slate-400">(18–59)</span>
                  <NumericInput
                    min={18}
                    max={59}
                    fallbackValue={28}
                    allowDecimal={false}
                    value={currentAge}
                    onChange={(v) => {
                      setCurrentAge(v);
                      if (retirementAge <= v) setRetirementAge(Math.min(65, v + 5));
                    }}
                    placeholder="28"
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Retirement Age <span className="font-normal text-slate-400">({projection.yearsToRetire} yrs)</span>
                  <NumericInput
                    min={currentAge + 1}
                    max={65}
                    fallbackValue={Math.max(currentAge + 1, 58)}
                    allowDecimal={false}
                    value={safeRetireAge}
                    onChange={(v) => setRetirementAge(v)}
                    placeholder="58"
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Existing EPF Balance (₹)
                  <NumericInput
                    min={0}
                    max={1000000000}
                    fallbackValue={0}
                    allowDecimal={false}
                    formatIndian={true}
                    value={existingBalance}
                    onChange={(v) => setExistingBalance(v)}
                    placeholder="0"
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Prior EPF Service (Yrs)
                  <NumericInput
                    min={0}
                    max={40}
                    fallbackValue={0}
                    allowDecimal={true}
                    maxDecimals={1}
                    value={existingServiceYears}
                    onChange={(v) => setExistingServiceYears(v)}
                    placeholder="0"
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </label>
              </div>

              {/* Rate, Hike & VPF Sliders */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      <span>EPFO Rate (%)</span>
                      {interestRatePct !== LATEST_EPF_RATE ? (
                        <button
                          type="button"
                          onClick={() => setInterestRatePct(LATEST_EPF_RATE)}
                          className="text-[10px] font-extrabold text-emerald-600 hover:underline cursor-pointer"
                        >
                          Reset 8.25%
                        </button>
                      ) : (
                        <span className="font-mono text-emerald-700 dark:text-emerald-400">8.25% Official</span>
                      )}
                    </div>
                    <NumericInput
                      min={0}
                      max={15}
                      fallbackValue={LATEST_EPF_RATE}
                      allowDecimal={true}
                      maxDecimals={2}
                      value={interestRatePct}
                      onChange={(v) => setInterestRatePct(v)}
                      placeholder="8.25"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      <span>Annual Salary Hike</span>
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">{annualHikePct}%/yr</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      step={0.5}
                      value={annualHikePct}
                      onChange={(e) => setAnnualHikePct(Number(e.target.value))}
                      className="w-full accent-indigo-600 mt-2"
                    />
                  </div>
                </div>

                {/* VPF Extra Contribution Slider + Live Rule 9D Meter */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-200">
                      Voluntary PF (VPF Extra)
                    </span>
                    <span className="font-mono text-violet-700 dark:text-violet-300">
                      +{Math.min(vpfExtraPct, Math.max(0, 100 - employeePct))}% ({fmtInr(projection.firstYearMonthlySplit.employeeVpf)}/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, Math.min(88, Math.round(100 - employeePct)))}
                    step={1}
                    value={Math.min(vpfExtraPct, Math.max(0, Math.round(100 - employeePct)))}
                    onChange={(e) => setVpfExtraPct(Number(e.target.value))}
                    className="w-full accent-violet-600"
                  />
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-slate-500">Year-1 Employee EPF+VPF vs ₹2.5L Tax-Free Cap</span>
                      <span className={yr1EmpAnnual > EMPLOYEE_TAX_FREE_CAP ? 'text-amber-600' : 'text-emerald-600'}>
                        {fmtInr(yr1EmpAnnual)} / ₹2,50,000
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          yr1EmpAnnual > EMPLOYEE_TAX_FREE_CAP ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${capUsedPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Employee Mandatory %, Inflation & Tax Slab */}
                <div className="grid grid-cols-3 gap-2">
                  <label className="text-[10px] font-bold text-slate-500">
                    Employee %
                    <NumericInput
                      min={0}
                      max={100}
                      fallbackValue={12}
                      allowDecimal={true}
                      maxDecimals={2}
                      value={employeePct}
                      onChange={(v) => setEmployeePct(v)}
                      placeholder="12"
                      className="mt-1 w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                    />
                  </label>
                  <label className="text-[10px] font-bold text-slate-500">
                    Inflation %
                    <NumericInput
                      min={0}
                      max={15}
                      fallbackValue={6}
                      allowDecimal={true}
                      maxDecimals={2}
                      value={inflationPct}
                      onChange={(v) => setInflationPct(v)}
                      placeholder="6"
                      className="mt-1 w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                    />
                  </label>
                  <label className="text-[10px] font-bold text-slate-500">
                    Tax Slab %
                    <select
                      value={taxSlabPct}
                      onChange={(e) => setTaxSlabPct(Number(e.target.value))}
                      className="mt-1 w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                    >
                      {[0, 5, 10, 15, 20, 25, 30].map((s) => (
                        <option key={s} value={s}>{s}%</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Results Dashboard */}
            <div className="lg:col-span-7 space-y-4">
              {/* Main Maturity Hero Card */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-5 shadow-lg space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                      Projected EPF Corpus at Age {safeRetireAge}
                    </span>
                    <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                      <span className="text-3xl sm:text-4xl font-black tracking-tight">
                        {fmtCompactInr(projection.finalNetPostTaxCorpus)}
                      </span>
                      <span className="text-xs sm:text-sm font-mono text-slate-300">
                        ({fmtInr(projection.finalNetPostTaxCorpus)})
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1">
                      Today&apos;s Purchasing Power (@ {inflationPct}% inflation):{' '}
                      <strong className="text-white">{fmtCompactInr(projection.inflationAdjustedCorpus)}</strong>
                      {projection.totalRule9DTax > 0 && (
                        <>
                          {' '}· Gross before Rule 9D tax:{' '}
                          <strong className="text-amber-300">{fmtCompactInr(projection.finalGrossCorpus)}</strong>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopySummary()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer"
                    >
                      {copiedSummary ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
                      {copiedSummary ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={syncProjectionToPassbook}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/30 text-[11px] font-bold text-emerald-200 cursor-pointer"
                    >
                      <Calendar size={13} /> Inspect FY Passbook
                    </button>
                  </div>
                </div>

                {/* 4 KPI Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl bg-white/10 p-3 border border-white/10">
                    <span className="text-[10px] font-bold text-slate-300 uppercase block">Your EPF + VPF</span>
                    <span className="text-sm sm:text-base font-black text-sky-300 mt-0.5 block">
                      {fmtCompactInr(projection.totalEmployeeAll)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {existingBalance > 0 ? `+ ${fmtCompactInr(existingBalance)} opening` : 'Fresh start'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3 border border-white/10">
                    <span className="text-[10px] font-bold text-slate-300 uppercase block">Employer EPF</span>
                    <span className="text-sm sm:text-base font-black text-indigo-300 mt-0.5 block">
                      {fmtCompactInr(projection.totalEmployerEpf)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {projection.totalEmployerEps > 0 ? `+ ${fmtCompactInr(projection.totalEmployerEps)} to EPS` : '100% into EPF'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3 border border-white/10">
                    <span className="text-[10px] font-bold text-slate-300 uppercase block">Interest Earned</span>
                    <span className="text-sm sm:text-base font-black text-emerald-300 mt-0.5 block">
                      {fmtCompactInr(projection.totalInterestEarned)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {Math.round((projection.totalInterestEarned / Math.max(1, projection.finalGrossCorpus)) * 100)}% of corpus
                    </span>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3 border border-white/10">
                    <span className="text-[10px] font-bold text-slate-300 uppercase block">EPS-95 Pension</span>
                    <span className="text-sm sm:text-base font-black text-amber-300 mt-0.5 block">
                      {projection.epsPension.eligible
                        ? `${fmtInr(projection.epsPension.monthlyPension)}/mo`
                        : ceilingMode === 'no-eps-full-12'
                        ? '₹0 (No EPS)'
                        : 'Needs 10+ yrs'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {projection.epsPension.eligible
                        ? `${projection.epsPension.pensionableServiceYears} yrs pensionable`
                        : 'Paid separately'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Year-1 Monthly Payslip Split Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                    Year-1 Monthly PF Breakdown (On {fmtInr(monthlyBasicDa)} Basic + DA)
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                    {fmtInr(projection.firstYearMonthlySplit.totalMonthlyToEpf)}/mo into EPF
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-900">
                    <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 block">Employee EPF ({employeePct}%)</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-slate-100">
                      {fmtInr(projection.firstYearMonthlySplit.employeeMandatory)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-900">
                    <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300 block">Voluntary VPF ({vpfExtraPct}%)</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-slate-100">
                      {fmtInr(projection.firstYearMonthlySplit.employeeVpf)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-900">
                    <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 block">Employer EPF</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-slate-100">
                      {fmtInr(projection.firstYearMonthlySplit.employerEpf)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-900">
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 block">Employer EPS (0% int.)</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-slate-100">
                      {fmtInr(projection.firstYearMonthlySplit.employerEps)}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Employer statutory extra (outside your passbook): EDLI Insurance (0.5% up to cap) ={' '}
                  <strong>{fmtInr(projection.firstYearMonthlySplit.employerEdli)}/mo</strong> · EPF Admin (0.5%) ={' '}
                  <strong>{fmtInr(projection.firstYearMonthlySplit.employerAdmin)}/mo</strong>.
                </p>
              </div>

              {/* Rule 9D / Tax Status Banner */}
              <div
                className={`rounded-2xl border p-3.5 flex items-start gap-2.5 text-xs ${
                  projection.anyYearExceeds250k || projection.anyYearExceeds750k
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                }`}
              >
                {projection.anyYearExceeds250k || projection.anyYearExceeds750k ? (
                  <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  {projection.anyYearExceeds250k ? (
                    <p className="leading-relaxed">
                      <strong>Rule 9D Triggered ({projection.yearsExceeding250k} yr{projection.yearsExceeding250k === 1 ? '' : 's'}):</strong>{' '}
                      Your Employee EPF + VPF exceeds <strong>₹2,50,000/FY</strong>. Total interest on the taxable bucket ={' '}
                      <strong>{fmtInr(projection.totalTaxableInterest)}</strong> → estimated tax @ {taxSlabPct}% slab ={' '}
                      <strong>{fmtInr(projection.totalRule9DTax)}</strong> (already deducted in Net Post-Tax Corpus).
                    </p>
                  ) : (
                    <p className="leading-relaxed">
                      <strong>100% EEE Tax-Free Projection:</strong> Your annual Employee EPF + VPF stays within the{' '}
                      <strong>₹2,50,000/FY</strong> tax-free threshold in every projected year — ₹0 Rule 9D tax!
                    </p>
                  )}
                  {projection.anyYearExceeds750k && (
                    <p className="text-[11px] font-semibold">
                      Section 17(2)(vii) Notice: Employer PF crosses ₹7,50,000/FY in later high-salary years (excess employer contribution + interest is taxable as a perquisite).
                    </p>
                  )}
                </div>
              </div>

              {/* Charts: Pure SVG Donut + Stacked Growth Bar Chart (Zero Bloat!) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Corpus Composition Donut */}
                <div className="md:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs flex flex-col items-center justify-center">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 mb-2">
                    Corpus Composition
                  </span>
                  <svg width="136" height="136" viewBox="0 0 100 100" className="-rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="14" />
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#64748b" strokeWidth="14"
                      strokeDasharray={`${dExisting} ${circumference}`}
                      strokeDashoffset={0}
                    />
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#0ea5e9" strokeWidth="14"
                      strokeDasharray={`${dEmployee} ${circumference}`}
                      strokeDashoffset={-dExisting}
                    />
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#6366f1" strokeWidth="14"
                      strokeDasharray={`${dEmployer} ${circumference}`}
                      strokeDashoffset={-(dExisting + dEmployee)}
                    />
                    <circle
                      cx="50" cy="50" r="40" fill="none" stroke="#10b981" strokeWidth="14"
                      strokeDasharray={`${dInterest} ${circumference}`}
                      strokeDashoffset={-(dExisting + dEmployee + dEmployer)}
                    />
                  </svg>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3 text-[11px] w-full">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-slate-600 dark:text-slate-300 truncate">Interest ({Math.round(segInterest)}%)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
                      <span className="text-slate-600 dark:text-slate-300 truncate">Employee ({Math.round(segEmployee)}%)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" />
                      <span className="text-slate-600 dark:text-slate-300 truncate">Employer ({Math.round(segEmployer)}%)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                      <span className="text-slate-600 dark:text-slate-300 truncate">Opening ({Math.round(segExisting)}%)</span>
                    </div>
                  </div>
                </div>

                {/* Year-by-Year Stacked Growth Chart */}
                <div className="md:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                      Compounding Growth Curve
                    </span>
                    {hoveredBarIdx !== null && chartRows[hoveredBarIdx] ? (
                      <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        Age {chartRows[hoveredBarIdx].age}: {fmtCompactInr(chartRows[hoveredBarIdx].closingBalance)}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Hover bars to inspect</span>
                    )}
                  </div>

                  <div className="h-36 flex items-end gap-1 pt-2">
                    {chartRows.map((row, idx) => {
                      const totalH = Math.max(4, (row.closingBalance / maxChartVal) * 100);
                      const intShare = (row.cumulativeInterest / Math.max(1, row.closingBalance)) * 100;
                      const erShare = (row.cumulativeEmployerEpf / Math.max(1, row.closingBalance)) * 100;
                      const isHov = hoveredBarIdx === idx;
                      return (
                        <div
                          key={row.yearNumber}
                          onMouseEnter={() => setHoveredBarIdx(idx)}
                          onMouseLeave={() => setHoveredBarIdx(null)}
                          className="flex-1 h-full flex flex-col justify-end group cursor-pointer"
                          title={`Age ${row.age} (${row.fyLabel}): ${fmtInr(row.closingBalance)}`}
                        >
                          <div
                            style={{ height: `${totalH}%` }}
                            className={`w-full rounded-t-sm overflow-hidden flex flex-col transition-opacity ${
                              isHov ? 'opacity-100 ring-1 ring-emerald-500' : 'opacity-90'
                            }`}
                          >
                            <div style={{ height: `${intShare}%` }} className="bg-emerald-500 w-full" />
                            <div style={{ height: `${erShare}%` }} className="bg-indigo-500 w-full" />
                            <div className="bg-sky-500 flex-1 w-full" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1.5 border-t border-slate-100 dark:border-slate-800 pt-1">
                    <span>Age {currentAge + 1}</span>
                    <span>Age {Math.round((currentAge + safeRetireAge) / 2)}</span>
                    <span>Age {safeRetireAge}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Year-by-Year Schedule Table with Excel & CSV Export */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Year-by-Year EPF Accumulation Ledger ({projection.yearsToRetire} Financial Years)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Computed via EPFO Para 60 monthly running balance · interest credited once every March 31
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download size={13} /> CSV
                </button>
                <button
                  type="button"
                  disabled={exportingXlsx}
                  onClick={() => void handleExportExcel()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <FileSpreadsheet size={13} /> {exportingXlsx ? 'Exporting...' : 'Excel (.xlsx)'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px] custom-scrollbar">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">FY / Age</th>
                    <th className="px-3 py-2.5 text-right">Basic+DA/mo</th>
                    <th className="px-3 py-2.5 text-right">Opening</th>
                    <th className="px-3 py-2.5 text-right">Emp EPF+VPF</th>
                    <th className="px-3 py-2.5 text-right">Employer EPF</th>
                    <th className="px-3 py-2.5 text-right">Interest (Mar 31)</th>
                    <th className="px-3 py-2.5 text-right">Rule 9D Tax</th>
                    <th className="px-3 py-2.5 text-right">Closing Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {projection.yearlySchedule.map((row) => (
                    <tr
                      key={row.yearNumber}
                      className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 text-slate-700 dark:text-slate-300"
                    >
                      <td className="px-3 py-2 font-sans font-bold whitespace-nowrap">
                        {row.fyLabel}{' '}
                        <span className="text-[10px] font-normal text-slate-400">(Age {row.age})</span>
                        {row.exceedsEmployee250k && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold">
                            &gt;₹2.5L
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">{fmtInr(row.monthlyBasicDa)}</td>
                      <td className="px-3 py-2 text-right">{fmtInr(row.openingBalance)}</td>
                      <td className="px-3 py-2 text-right text-sky-700 dark:text-sky-400">
                        +{fmtInr(row.employeeMandatoryYearly + row.vpfYearly)}
                      </td>
                      <td className="px-3 py-2 text-right text-indigo-700 dark:text-indigo-400">
                        +{fmtInr(row.employerEpfYearly)}
                      </td>
                      <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400 font-bold">
                        +{fmtInr(row.interestTotal)}
                      </td>
                      <td className="px-3 py-2 text-right text-amber-700 dark:text-amber-400">
                        {row.taxOnExcessInterest > 0 ? `-${fmtInr(row.taxOnExcessInterest)}` : '₹0'}
                      </td>
                      <td className="px-3 py-2 text-right font-extrabold text-slate-900 dark:text-slate-100">
                        {fmtInr(row.closingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: SINGLE-FY PASSBOOK INTEREST CHECKER (APRIL–MARCH PARA 60)        */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {tab === 'passbook' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  EPFO Passbook Interest Verifier (Para 60 Monthly Running Balance)
                </h2>
                <p className="text-xs text-slate-500">
                  Check the exact March 31 interest entry in your EPFO Member Passbook — including optional Form 31 mid-year advance withdrawal.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                Monthly Rate = {(pbRate / 12).toFixed(4)}%
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Apr 1 Opening Balance (₹)
                <NumericInput
                  min={0}
                  max={1000000000}
                  fallbackValue={0}
                  allowDecimal={false}
                  formatIndian={true}
                  value={pbOpening}
                  onChange={setPbOpening}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Monthly Employee EPF (₹)
                <NumericInput
                  min={0}
                  max={5000000}
                  fallbackValue={0}
                  allowDecimal={false}
                  formatIndian={true}
                  value={pbEmpMonthly}
                  onChange={setPbEmpMonthly}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Monthly Employer EPF (₹)
                <NumericInput
                  min={0}
                  max={5000000}
                  fallbackValue={0}
                  allowDecimal={false}
                  formatIndian={true}
                  value={pbErEpfMonthly}
                  onChange={setPbErEpfMonthly}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Monthly VPF (₹)
                <NumericInput
                  min={0}
                  max={5000000}
                  fallbackValue={0}
                  allowDecimal={false}
                  formatIndian={true}
                  value={pbVpfMonthly}
                  onChange={setPbVpfMonthly}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                EPFO Rate (% p.a.)
                <NumericInput
                  min={0}
                  max={15}
                  fallbackValue={LATEST_EPF_RATE}
                  allowDecimal={true}
                  maxDecimals={2}
                  value={pbRate}
                  onChange={setPbRate}
                  placeholder="8.25"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Mid-Year Withdrawal (₹)
                <NumericInput
                  min={0}
                  max={1000000000}
                  fallbackValue={0}
                  allowDecimal={false}
                  formatIndian={true}
                  value={pbWithdrawal}
                  onChange={setPbWithdrawal}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Withdrawal Month
                <select
                  disabled={pbWithdrawal <= 0}
                  value={pbWithdrawMonth}
                  onChange={(e) => setPbWithdrawMonth(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-bold disabled:opacity-40"
                >
                  {FY_MONTH_LABELS.map((m, idx) => (
                    <option key={m} value={idx}>{m}</option>
                  ))}
                </select>
              </label>
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Mar 31 Interest Credit</span>
                <span className="text-base font-black text-emerald-800 dark:text-emerald-200 font-mono">
                  +{fmtInrExact(passbookResult.totalInterestExact)}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Month</th>
                    <th className="px-3 py-2.5 text-right">Opening</th>
                    <th className="px-3 py-2.5 text-right">Monthly Deposit</th>
                    <th className="px-3 py-2.5 text-right">Withdrawal</th>
                    <th className="px-3 py-2.5 text-right">Running Balance</th>
                    <th className="px-3 py-2.5 text-right">Interest Accrued</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {passbookResult.rows.map((r) => (
                    <tr key={r.monthLabel} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-2 font-sans font-bold text-slate-800 dark:text-slate-200">{r.monthLabel}</td>
                      <td className="px-3 py-2 text-right">{fmtInr(r.openingBalance)}</td>
                      <td className="px-3 py-2 text-right text-sky-700 dark:text-sky-400">
                        +{fmtInr(r.employeeDeposit + r.vpfDeposit + r.employerEpfDeposit)}
                      </td>
                      <td className="px-3 py-2 text-right text-rose-600">
                        {r.withdrawal > 0 ? `-${fmtInr(r.withdrawal)}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">{fmtInr(r.closingBalanceForInterest)}</td>
                      <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400 font-bold">
                        +{fmtInrExact(r.monthlyInterestAccrued)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-emerald-50/70 dark:bg-emerald-950/40 font-extrabold text-slate-900 dark:text-slate-100">
                    <td className="px-3 py-2.5 font-sans">Mar 31 Closing (After Credit)</td>
                    <td className="px-3 py-2.5 text-right">{fmtInr(pbOpening)}</td>
                    <td className="px-3 py-2.5 text-right">+{fmtInr(passbookResult.totalDeposits)}</td>
                    <td className="px-3 py-2.5 text-right">{passbookResult.totalWithdrawal > 0 ? `-${fmtInr(passbookResult.totalWithdrawal)}` : '—'}</td>
                    <td className="px-3 py-2.5 text-right">{fmtInr(passbookResult.closingBalance)}</td>
                    <td className="px-3 py-2.5 text-right text-emerald-700 dark:text-emerald-300">
                      +{fmtInrExact(passbookResult.totalInterestExact)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: EPS-95 MONTHLY PENSION ESTIMATOR (NEW ₹25K vs OLD ₹15K)         */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {tab === 'pension' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                EPS-95 Monthly Pension Estimator (Sep 2026 ₹25,000 Cap vs Legacy ₹15,000 Cap)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Formula: <strong>Monthly Pension = (Pensionable Salary × Pensionable Service) ÷ 70</strong> · Includes +2 yr bonus weightage when service ≥ 20 yrs at age 58+.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Last 60-Month Avg Basic+DA (₹)
                <NumericInput
                  min={0}
                  max={5000000}
                  fallbackValue={25000}
                  allowDecimal={false}
                  formatIndian={true}
                  value={epsBasicDa}
                  onChange={setEpsBasicDa}
                  placeholder="40,000"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-mono font-bold"
                />
              </label>
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Total Pensionable Service ({epsServiceYears} yrs)
                <input
                  type="range"
                  min={1}
                  max={35}
                  value={epsServiceYears}
                  onChange={(e) => setEpsServiceYears(Number(e.target.value))}
                  className="mt-3 w-full accent-emerald-600"
                />
              </label>
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Pension Start Age ({epsRetireAge} yrs)
                <input
                  type="range"
                  min={50}
                  max={60}
                  value={epsRetireAge}
                  onChange={(e) => setEpsRetireAge(Number(e.target.value))}
                  className="mt-3 w-full accent-indigo-600"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* New ₹25K Ceiling Card */}
              <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                    New ₹25,000 Ceiling (Sep 17, 2026)
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                    Latest Rule
                  </span>
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-slate-100">
                  {epsNew25k.eligible ? `${fmtInr(epsNew25k.monthlyPension)} / mo` : 'Not Yet Eligible'}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{epsNew25k.reason}</p>
                <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800 grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Capped Salary</span>
                    <strong className="font-mono">{fmtInr(epsNew25k.pensionableSalary)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Service + Bonus</span>
                    <strong className="font-mono">{epsNew25k.pensionableServiceYears} yrs</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Age Factor</span>
                    <strong className="font-mono">{epsNew25k.earlyOrDeferredFactorPct}%</strong>
                  </div>
                </div>
              </div>

              {/* Legacy ₹15K Ceiling Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300">
                    Legacy ₹15,000 Ceiling (2014–2026)
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                    Old Benchmark
                  </span>
                </div>
                <div className="text-3xl font-black text-slate-700 dark:text-slate-200">
                  {epsOld15k.eligible ? `${fmtInr(epsOld15k.monthlyPension)} / mo` : 'Not Yet Eligible'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {epsNew25k.eligible && epsOld15k.eligible && epsNew25k.monthlyPension > epsOld15k.monthlyPension
                    ? `The September 2026 ceiling hike boosts your monthly EPS pension by +${fmtInr(epsNew25k.monthlyPension - epsOld15k.monthlyPension)}/month (+${Math.round(((epsNew25k.monthlyPension - epsOld15k.monthlyPension) / Math.max(1, epsOld15k.monthlyPension)) * 100)}%).`
                    : epsOld15k.reason}
                </p>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Capped Salary</span>
                    <strong className="font-mono">{fmtInr(epsOld15k.pensionableSalary)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Service + Bonus</span>
                    <strong className="font-mono">{epsOld15k.pensionableServiceYears} yrs</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Age Factor</span>
                    <strong className="font-mono">{epsOld15k.earlyOrDeferredFactorPct}%</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 4: WITHDRAWAL TAX & 2026 EPFO RULES REFERENCE                       */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {tab === 'withdrawal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Section 192A TDS Checker */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Scale size={18} className="text-emerald-600" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                Premature Withdrawal &amp; Section 192A TDS Checker
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Withdrawal Amount (₹)
                <NumericInput
                  min={0}
                  max={1000000000}
                  fallbackValue={0}
                  allowDecimal={false}
                  formatIndian={true}
                  value={wdAmount}
                  onChange={setWdAmount}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-mono font-bold"
                />
              </label>
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Continuous EPF Service (Years)
                <NumericInput
                  min={0}
                  max={45}
                  fallbackValue={0}
                  allowDecimal={true}
                  maxDecimals={2}
                  value={wdYears}
                  onChange={setWdYears}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-mono font-bold"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={wdHasPan} onChange={(e) => setWdHasPan(e.target.checked)} className="accent-emerald-600" />
                PAN seeded with UAN
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={wdForm15GH} onChange={(e) => setWdForm15GH(e.target.checked)} className="accent-emerald-600" />
                Submitted Form 15G / 15H
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={wdInvoluntary} onChange={(e) => setWdInvoluntary(e.target.checked)} className="accent-emerald-600" />
                Involuntary job loss / ill health
              </label>
            </div>

            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                withdrawalEval.tdsApplicable
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                  : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              <div className="text-sm font-black text-slate-900 dark:text-slate-100">
                {withdrawalEval.headline}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {withdrawalEval.explanation}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">TDS Rate</span>
                  <strong className="font-mono">{withdrawalEval.tdsRatePct}%</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">TDS Deducted</span>
                  <strong className="font-mono text-rose-700 dark:text-rose-400">{fmtInr(withdrawalEval.tdsAmount)}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Net Bank Payout</span>
                  <strong className="font-mono text-emerald-700 dark:text-emerald-400">{fmtInr(withdrawalEval.netPayout)}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Historical EPFO Rates & 2026 Update Card */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-emerald-600" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                Official EPFO Interest Rate History
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {EPFO_RATE_HISTORY.map((row) => (
                <div key={row.fy} className="flex items-center justify-between py-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200">{row.fy}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">{row.status}</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono font-extrabold">
                      {row.rate.toFixed(2)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-800 dark:text-slate-100">
                <Info size={13} className="text-emerald-600" />
                <span>Sep 17, 2026 Ceiling Update (S.O. 5109(E))</span>
              </div>
              <p className="leading-relaxed">
                Statutory wage ceiling rose from <strong>₹15,000</strong> to <strong>₹25,000/month</strong>: capped Employee EPF shifts from ₹1,800 → <strong>₹3,000/mo</strong>, Employer EPS from ₹1,250 → <strong>₹2,083/mo</strong>, and Employer EPF from ₹550 → <strong>₹917/mo</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Privacy & Formula Footer */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400 pt-1">
        <Calculator size={13} className="text-emerald-500" />
        <span>100% Client-Side EPFO Simulation · Your salary &amp; PF data never leave your browser</span>
      </div>
    </div>
  );
};
