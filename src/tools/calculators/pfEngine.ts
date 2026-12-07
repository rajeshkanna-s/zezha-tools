/**
 * Indian PF (EPF / VPF / EPS / EDLI) Calculation Engine
 *
 * Verified against official EPFO rules & latest 2026 notifications:
 * - Official EPFO Interest Rate: 8.25% p.a. (FY 2024-25 & FY 2025-26 officially notified; FY 2026-27 pending CBT review)
 * - Statutory Wage Ceiling: Rs. 25,000/month effective September 17, 2026 (Notification S.O. 5109(E), raised from Rs. 15,000)
 * - Interest Method: Para 60 Monthly Running Balance — computed monthly at (rate / 12), credited ONCE annually on March 31
 * - Income Tax Rule 9D (Sec 10(11)/10(12)): Dual-bucket tracking when Employee EPF + VPF > Rs. 2,50,000/FY
 * - Section 17(2)(vii): Employer aggregate PF + NPS + Superannuation > Rs. 7,50,000/FY perquisite flag
 * - Section 192A: Premature withdrawal (< 5 yrs continuous service) TDS check (10% with PAN / 20% without PAN if >= Rs. 50,000)
 * - EPS-95 Monthly Pension: (Pensionable Salary * Pensionable Service) / 70 (+2 yrs weightage if service >= 20 yrs)
 */

export const LATEST_EPF_RATE = 8.25;
export const NEW_WAGE_CEILING = 25_000;
export const LEGACY_WAGE_CEILING = 15_000;
export const EMPLOYEE_TAX_FREE_CAP = 250_000;
export const EMPLOYER_PERQUISITE_CAP = 750_000;
export const PREMATURE_TDS_THRESHOLD = 50_000;

export const FY_MONTH_LABELS = [
  'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep',
  'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar',
] as const;

export const EPFO_RATE_HISTORY: { fy: string; rate: number; status: string }[] = [
  { fy: 'FY 2026–27', rate: 8.25, status: 'Est. (Pending CBT)' },
  { fy: 'FY 2025–26', rate: 8.25, status: 'Notified' },
  { fy: 'FY 2024–25', rate: 8.25, status: 'Notified' },
  { fy: 'FY 2023–24', rate: 8.25, status: 'Notified' },
  { fy: 'FY 2022–23', rate: 8.15, status: 'Notified' },
  { fy: 'FY 2021–22', rate: 8.10, status: 'Notified' },
  { fy: 'FY 2020–21', rate: 8.50, status: 'Notified' },
  { fy: 'FY 2019–20', rate: 8.50, status: 'Notified' },
];

export type PfCeilingMode =
  | 'actual-new-25k'
  | 'capped-25k'
  | 'actual-legacy-15k'
  | 'capped-15k'
  | 'no-eps-full-12';

export interface PfCalculationInput {
  monthlyBasicDa: number;
  currentAge: number;
  retirementAge: number;
  existingEpfBalance: number;
  employeeContribPct: number; // default 12
  vpfExtraPct: number; // 0..88
  annualSalaryHikePct: number; // default 8
  interestRatePct: number; // default 8.25
  ceilingMode: PfCeilingMode;
  inflationRatePct: number; // default 6
  taxSlabPct: number; // 0..30 (for Rule 9D excess interest tax)
  existingServiceYears: number; // prior continuous EPF/EPS years
}

export interface MonthlyPfSplit {
  pfWage: number;
  epsWage: number;
  wageCeiling: number;
  employeeMandatory: number;
  employeeVpf: number;
  employeeTotal: number;
  employerEps: number;
  employerEpf: number;
  employerTotal: number;
  totalMonthlyToEpf: number; // Employee EPF + VPF + Employer EPF (earns interest)
  employerEdli: number; // 0.50% up to ceiling (paid outside PF corpus)
  employerAdmin: number; // 0.50% EPF admin charge (paid outside PF corpus)
}

export interface MonthlyPassbookRow {
  monthIndex: number; // 0..11 (Apr..Mar)
  monthLabel: string;
  openingBalance: number;
  employeeDeposit: number;
  vpfDeposit: number;
  employerEpfDeposit: number;
  employerEpsDeposit: number;
  withdrawal: number;
  closingBalanceForInterest: number;
  monthlyInterestAccrued: number;
}

export interface YearlyPfRow {
  yearNumber: number;
  age: number;
  fyLabel: string;
  monthlyBasicDa: number;
  openingBalance: number;
  employeeMandatoryYearly: number;
  vpfYearly: number;
  employerEpfYearly: number;
  employerEpsYearly: number;
  interestNonTaxable: number;
  interestTaxable: number;
  interestTotal: number;
  taxOnExcessInterest: number;
  closingBalance: number;
  closingNetPostTax: number;
  cumulativeEmployee: number;
  cumulativeEmployerEpf: number;
  cumulativeInterest: number;
  exceedsEmployee250k: boolean;
  exceedsEmployer750k: boolean;
}

export interface EpsPensionEstimate {
  eligible: boolean;
  reason: string;
  totalServiceYears: number;
  bonusWeightageYears: number;
  pensionableServiceYears: number;
  pensionableSalary: number;
  monthlyPension: number;
  earlyOrDeferredFactorPct: number;
  totalEpsContributed: number;
}

export interface PfProjectionResult {
  yearsToRetire: number;
  firstYearMonthlySplit: MonthlyPfSplit;
  finalYearMonthlySplit: MonthlyPfSplit;
  totalEmployeeMandatory: number;
  totalVpf: number;
  totalEmployeeAll: number;
  totalEmployerEpf: number;
  totalEmployerEps: number;
  totalInterestEarned: number;
  totalTaxableInterest: number;
  totalRule9DTax: number;
  finalGrossCorpus: number;
  finalNetPostTaxCorpus: number;
  inflationAdjustedCorpus: number;
  firstYearPassbook: MonthlyPassbookRow[];
  yearlySchedule: YearlyPfRow[];
  epsPension: EpsPensionEstimate;
  anyYearExceeds250k: boolean;
  anyYearExceeds750k: boolean;
  yearsExceeding250k: number;
}

/**
 * Compute monthly EPF / VPF / EPS / EDLI statutory split under the selected ceiling regime.
 */
export function computeMonthlyPfSplit(
  monthlyBasicDa: number,
  employeeContribPct: number,
  vpfExtraPct: number,
  ceilingMode: PfCeilingMode
): MonthlyPfSplit {
  const basic = Math.max(0, monthlyBasicDa);
  const empPct = Math.max(0, Math.min(100, employeeContribPct));
  const vpfPct = Math.max(0, Math.min(100 - empPct, vpfExtraPct));

  const wageCeiling =
    ceilingMode === 'actual-legacy-15k' || ceilingMode === 'capped-15k'
      ? LEGACY_WAGE_CEILING
      : NEW_WAGE_CEILING;

  const isCappedPf = ceilingMode === 'capped-25k' || ceilingMode === 'capped-15k';
  const pfWage = isCappedPf ? Math.min(basic, wageCeiling) : basic;

  const employeeMandatory = Math.round(pfWage * (empPct / 100));
  const employeeVpf = Math.round(basic * (vpfPct / 100));
  const employeeTotal = employeeMandatory + employeeVpf;

  // Statutory employer contribution is 12% of PF wage
  const employerTotal = Math.round(pfWage * 0.12);

  let epsWage = 0;
  let employerEps = 0;
  if (ceilingMode === 'no-eps-full-12') {
    epsWage = 0;
    employerEps = 0;
  } else {
    epsWage = Math.min(pfWage, wageCeiling);
    // 8.33% of EPS wage (max Rs. 2,083 on Rs. 25,000 ceiling; Rs. 1,250 on Rs. 15,000 ceiling)
    employerEps = Math.round(epsWage * (8.33 / 100));
    if (employerEps > employerTotal) employerEps = employerTotal;
  }

  const employerEpf = Math.max(0, employerTotal - employerEps);
  const totalMonthlyToEpf = employeeTotal + employerEpf;

  // Employer statutory ancillary costs (NOT deducted from employee passbook)
  const employerEdli = Math.round(Math.min(pfWage, wageCeiling) * 0.005);
  const employerAdmin = Math.round(pfWage * 0.005);

  return {
    pfWage,
    epsWage,
    wageCeiling,
    employeeMandatory,
    employeeVpf,
    employeeTotal,
    employerEps,
    employerEpf,
    employerTotal,
    totalMonthlyToEpf,
    employerEdli,
    employerAdmin,
  };
}

/**
 * Estimate monthly EPS-95 pension using statutory formula:
 * Monthly Pension = (Pensionable Salary * Pensionable Service) / 70
 * Includes +2 years bonus weightage when service >= 20 years & retirement age >= 58,
 * and early (-4%/yr from age 50-57) or deferred (+4%/yr age 59-60) adjustment.
 */
export function calculateEpsPension(params: {
  ceilingMode: PfCeilingMode;
  finalMonthlyBasicDa: number;
  totalServiceYears: number;
  retirementAge: number;
  totalEpsContributed: number;
}): EpsPensionEstimate {
  const { ceilingMode, finalMonthlyBasicDa, totalServiceYears, retirementAge, totalEpsContributed } = params;
  const wageCeiling =
    ceilingMode === 'actual-legacy-15k' || ceilingMode === 'capped-15k'
      ? LEGACY_WAGE_CEILING
      : NEW_WAGE_CEILING;

  if (ceilingMode === 'no-eps-full-12') {
    return {
      eligible: false,
      reason: 'Non-EPS member — 100% of employer 12% flows into EPF earning compound interest.',
      totalServiceYears,
      bonusWeightageYears: 0,
      pensionableServiceYears: 0,
      pensionableSalary: 0,
      monthlyPension: 0,
      earlyOrDeferredFactorPct: 100,
      totalEpsContributed: 0,
    };
  }

  if (totalServiceYears < 10) {
    return {
      eligible: false,
      reason: 'Minimum 10 years of pensionable service is required for monthly EPS pension (under 10 yrs, you can withdraw EPS via Form 10C using Table-D).',
      totalServiceYears,
      bonusWeightageYears: 0,
      pensionableServiceYears: totalServiceYears,
      pensionableSalary: Math.min(Math.max(0, finalMonthlyBasicDa), wageCeiling),
      monthlyPension: 0,
      earlyOrDeferredFactorPct: 100,
      totalEpsContributed,
    };
  }

  // EPFO EPS-95 rounding: 6 months or more counts as a full completed year
  const roundedService = Math.floor(totalServiceYears) + (totalServiceYears % 1 >= 0.5 ? 1 : 0);
  const pensionableSalary = Math.min(Math.max(0, finalMonthlyBasicDa), wageCeiling);
  if (pensionableSalary <= 0) {
    return {
      eligible: false,
      reason: 'Enter a positive monthly Basic + DA salary to estimate monthly EPS-95 pension.',
      totalServiceYears: roundedService,
      bonusWeightageYears: 0,
      pensionableServiceYears: 0,
      pensionableSalary: 0,
      monthlyPension: 0,
      earlyOrDeferredFactorPct: 100,
      totalEpsContributed,
    };
  }
  const bonusWeightageYears = roundedService >= 20 && retirementAge >= 58 ? 2 : 0;
  const pensionableServiceYears = Math.min(35, roundedService + bonusWeightageYears);

  let factorPct = 100;
  if (retirementAge < 50) {
    return {
      eligible: false,
      reason: 'Monthly EPS pension starts at age 58 (or reduced early pension from age 50). Issue a Scheme Certificate to claim pension at age 58.',
      totalServiceYears: roundedService,
      bonusWeightageYears: roundedService >= 20 ? 2 : 0,
      pensionableServiceYears: Math.min(35, roundedService + (roundedService >= 20 ? 2 : 0)),
      pensionableSalary,
      monthlyPension: Math.max(1000, Math.round((pensionableSalary * Math.min(35, roundedService + (roundedService >= 20 ? 2 : 0))) / 70)),
      earlyOrDeferredFactorPct: 100,
      totalEpsContributed,
    };
  } else if (retirementAge < 58) {
    // Early reduced pension: -4% per year before 58 (compounded/simple statutory reduction; standard approximation 4%/yr)
    const yearsEarly = 58 - retirementAge;
    factorPct = Math.round(Math.pow(0.96, yearsEarly) * 1000) / 10;
  } else if (retirementAge > 58) {
    // Deferred pension: +4% per year up to age 60 (max 2 years = +8.16% / +8%)
    const yearsDeferred = Math.min(2, retirementAge - 58);
    factorPct = Math.round((1 + 0.04 * yearsDeferred) * 1000) / 10;
  }

  const basePension = (pensionableSalary * pensionableServiceYears) / 70;
  const adjustedPension = Math.max(1000, Math.round(basePension * (factorPct / 100)));

  return {
    eligible: true,
    reason:
      retirementAge < 58
        ? `Early reduced EPS-95 pension at age ${retirementAge} (${factorPct}% of full age-58 pension).`
        : retirementAge > 58
        ? `Deferred EPS-95 pension bonus (+${(factorPct - 100).toFixed(1)}%) for deferring past age 58.`
        : `Full statutory EPS-95 monthly pension at age 58${bonusWeightageYears > 0 ? ' (includes +2 yr weightage bonus)' : ''}.`,
    totalServiceYears: roundedService,
    bonusWeightageYears,
    pensionableServiceYears,
    pensionableSalary,
    monthlyPension: adjustedPension,
    earlyOrDeferredFactorPct: factorPct,
    totalEpsContributed,
  };
}

/**
 * Full multi-year Indian EPF + VPF + EPS retirement projection using EPFO Para 60
 * Monthly Running Balance (credited annually on March 31) + Rule 9D dual-account tax tracking.
 */
export function calculatePfProjection(input: PfCalculationInput): PfProjectionResult {
  const yearsToRetire = Math.max(1, Math.min(45, Math.round(input.retirementAge - input.currentAge)));
  const monthlyRate = Math.max(0, input.interestRatePct) / 100 / 12;
  const startFyYear = new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1;

  // Rule 9D dual buckets: existing balance starts in Non-Taxable account
  let nonTaxableBal = Math.max(0, input.existingEpfBalance);
  let taxableBal = 0;
  let cumulativeRule9DTax = 0;

  let totalEmployeeMandatory = 0;
  let totalVpf = 0;
  let totalEmployerEpf = 0;
  let totalEmployerEps = 0;
  let totalInterestEarned = 0;
  let totalTaxableInterest = 0;

  let firstYearMonthlySplit = computeMonthlyPfSplit(
    input.monthlyBasicDa,
    input.employeeContribPct,
    input.vpfExtraPct,
    input.ceilingMode
  );
  let finalYearMonthlySplit = firstYearMonthlySplit;

  const firstYearPassbook: MonthlyPassbookRow[] = [];
  const yearlySchedule: YearlyPfRow[] = [];
  let yearsExceeding250k = 0;
  let anyYearExceeds750k = false;

  for (let y = 1; y <= yearsToRetire; y++) {
    const basicDa = Math.round(
      Math.max(0, input.monthlyBasicDa) * Math.pow(1 + Math.max(0, input.annualSalaryHikePct) / 100, y - 1)
    );
    const split = computeMonthlyPfSplit(
      basicDa,
      input.employeeContribPct,
      input.vpfExtraPct,
      input.ceilingMode
    );
    if (y === 1) firstYearMonthlySplit = split;
    finalYearMonthlySplit = split;

    const yearOpening = nonTaxableBal + taxableBal;
    let fyEmployeeContribSoFar = 0;
    let fyNonTaxableInterest = 0;
    let fyTaxableInterest = 0;
    let fyEmpMandatory = 0;
    let fyVpf = 0;
    let fyEmployerEpf = 0;
    let fyEmployerEps = 0;

    for (let m = 0; m < 12; m++) {
      const monthOpening = nonTaxableBal + taxableBal;

      // Allocate employee EPF + VPF across Rule 9D Rs. 2.5 Lakh annual non-taxable cap
      const remainingFreeCap = Math.max(0, EMPLOYEE_TAX_FREE_CAP - fyEmployeeContribSoFar);
      const empNonTaxablePortion = Math.min(split.employeeTotal, remainingFreeCap);
      const empTaxablePortion = Math.max(0, split.employeeTotal - empNonTaxablePortion);
      fyEmployeeContribSoFar += split.employeeTotal;

      nonTaxableBal += empNonTaxablePortion + split.employerEpf;
      taxableBal += empTaxablePortion;

      const mIntNonTax = nonTaxableBal * monthlyRate;
      const mIntTax = taxableBal * monthlyRate;
      fyNonTaxableInterest += mIntNonTax;
      fyTaxableInterest += mIntTax;

      fyEmpMandatory += split.employeeMandatory;
      fyVpf += split.employeeVpf;
      fyEmployerEpf += split.employerEpf;
      fyEmployerEps += split.employerEps;

      if (y === 1) {
        firstYearPassbook.push({
          monthIndex: m,
          monthLabel: FY_MONTH_LABELS[m],
          openingBalance: Math.round(monthOpening),
          employeeDeposit: split.employeeMandatory,
          vpfDeposit: split.employeeVpf,
          employerEpfDeposit: split.employerEpf,
          employerEpsDeposit: split.employerEps,
          withdrawal: 0,
          closingBalanceForInterest: Math.round(nonTaxableBal + taxableBal),
          monthlyInterestAccrued: Math.round((mIntNonTax + mIntTax) * 100) / 100,
        });
      }
    }

    // Annual March 31 EPFO Interest Credit (compounds once per FY)
    const fyTotalInt = fyNonTaxableInterest + fyTaxableInterest;
    const fyTaxOnExcess = fyTaxableInterest * (Math.max(0, Math.min(45, input.taxSlabPct)) / 100);

    nonTaxableBal += fyNonTaxableInterest;
    taxableBal += fyTaxableInterest;
    cumulativeRule9DTax += fyTaxOnExcess;

    totalEmployeeMandatory += fyEmpMandatory;
    totalVpf += fyVpf;
    totalEmployerEpf += fyEmployerEpf;
    totalEmployerEps += fyEmployerEps;
    totalInterestEarned += fyTotalInt;
    totalTaxableInterest += fyTaxableInterest;

    const exceeds250k = fyEmpMandatory + fyVpf > EMPLOYEE_TAX_FREE_CAP;
    const exceeds750k = fyEmployerEpf + fyEmployerEps > EMPLOYER_PERQUISITE_CAP;
    if (exceeds250k) yearsExceeding250k++;
    if (exceeds750k) anyYearExceeds750k = true;

    const fyStart = startFyYear + (y - 1);
    const fyShortEnd = String((fyStart + 1) % 100).padStart(2, '0');
    const closingGross = nonTaxableBal + taxableBal;

    yearlySchedule.push({
      yearNumber: y,
      age: input.currentAge + y,
      fyLabel: `FY ${fyStart}–${fyShortEnd}`,
      monthlyBasicDa: basicDa,
      openingBalance: Math.round(yearOpening),
      employeeMandatoryYearly: fyEmpMandatory,
      vpfYearly: fyVpf,
      employerEpfYearly: fyEmployerEpf,
      employerEpsYearly: fyEmployerEps,
      interestNonTaxable: Math.round(fyNonTaxableInterest),
      interestTaxable: Math.round(fyTaxableInterest),
      interestTotal: Math.round(fyTotalInt),
      taxOnExcessInterest: Math.round(fyTaxOnExcess),
      closingBalance: Math.round(closingGross),
      closingNetPostTax: Math.round(closingGross - cumulativeRule9DTax),
      cumulativeEmployee: Math.round(totalEmployeeMandatory + totalVpf),
      cumulativeEmployerEpf: Math.round(totalEmployerEpf),
      cumulativeInterest: Math.round(totalInterestEarned),
      exceedsEmployee250k: exceeds250k,
      exceedsEmployer750k: exceeds750k,
    });
  }

  const finalGrossCorpus = Math.round(nonTaxableBal + taxableBal);
  const finalNetPostTaxCorpus = Math.round(finalGrossCorpus - cumulativeRule9DTax);
  const inflation = Math.max(0, input.inflationRatePct) / 100;
  const inflationAdjustedCorpus = Math.round(
    finalNetPostTaxCorpus / Math.pow(1 + inflation, yearsToRetire)
  );

  const epsPension = calculateEpsPension({
    ceilingMode: input.ceilingMode,
    finalMonthlyBasicDa: finalYearMonthlySplit.pfWage,
    totalServiceYears: Math.max(0, input.existingServiceYears) + yearsToRetire,
    retirementAge: input.retirementAge,
    totalEpsContributed: Math.round(totalEmployerEps),
  });

  return {
    yearsToRetire,
    firstYearMonthlySplit,
    finalYearMonthlySplit,
    totalEmployeeMandatory: Math.round(totalEmployeeMandatory),
    totalVpf: Math.round(totalVpf),
    totalEmployeeAll: Math.round(totalEmployeeMandatory + totalVpf),
    totalEmployerEpf: Math.round(totalEmployerEpf),
    totalEmployerEps: Math.round(totalEmployerEps),
    totalInterestEarned: Math.round(totalInterestEarned),
    totalTaxableInterest: Math.round(totalTaxableInterest),
    totalRule9DTax: Math.round(cumulativeRule9DTax),
    finalGrossCorpus,
    finalNetPostTaxCorpus,
    inflationAdjustedCorpus,
    firstYearPassbook,
    yearlySchedule,
    epsPension,
    anyYearExceeds250k: yearsExceeding250k > 0,
    anyYearExceeds750k,
    yearsExceeding250k,
  };
}

/**
 * Exact Single-FY EPFO Passbook Interest Checker (Para 60 Monthly Running Balance).
 * Supports optional mid-year partial withdrawal (e.g. Form 31 advance) which reduces running balance immediately.
 */
export function calculateSingleFyPassbook(params: {
  openingBalance: number;
  monthlyEmployeeEpf: number;
  monthlyVpf: number;
  monthlyEmployerEpf: number;
  interestRatePct: number;
  withdrawalAmount?: number;
  withdrawalMonthIndex?: number; // 0..11 (Apr..Mar)
}): {
  rows: MonthlyPassbookRow[];
  totalDeposits: number;
  totalWithdrawal: number;
  totalInterestExact: number;
  totalInterestRounded: number;
  closingBalance: number;
} {
  const {
    openingBalance,
    monthlyEmployeeEpf,
    monthlyVpf,
    monthlyEmployerEpf,
    interestRatePct,
    withdrawalAmount = 0,
    withdrawalMonthIndex = -1,
  } = params;

  const monthlyRate = Math.max(0, interestRatePct) / 100 / 12;
  let running = Math.max(0, openingBalance);
  let totalInterestExact = 0;
  let totalDeposits = 0;
  let totalWithdrawal = 0;
  const rows: MonthlyPassbookRow[] = [];

  for (let m = 0; m < 12; m++) {
    const mOpen = running;
    const w = m === withdrawalMonthIndex ? Math.min(running, Math.max(0, withdrawalAmount)) : 0;
    const deposit = Math.max(0, monthlyEmployeeEpf) + Math.max(0, monthlyVpf) + Math.max(0, monthlyEmployerEpf);
    running = Math.max(0, running - w + deposit);
    const mInt = running * monthlyRate;

    totalDeposits += deposit;
    totalWithdrawal += w;
    totalInterestExact += mInt;

    rows.push({
      monthIndex: m,
      monthLabel: FY_MONTH_LABELS[m],
      openingBalance: Math.round(mOpen),
      employeeDeposit: Math.round(monthlyEmployeeEpf),
      vpfDeposit: Math.round(monthlyVpf),
      employerEpfDeposit: Math.round(monthlyEmployerEpf),
      employerEpsDeposit: 0,
      withdrawal: Math.round(w),
      closingBalanceForInterest: Math.round(running),
      monthlyInterestAccrued: Math.round(mInt * 100) / 100,
    });
  }

  const totalInterestRounded = Math.round(totalInterestExact);
  return {
    rows,
    totalDeposits: Math.round(totalDeposits),
    totalWithdrawal: Math.round(totalWithdrawal),
    totalInterestExact: Math.round(totalInterestExact * 100) / 100,
    totalInterestRounded,
    closingBalance: Math.round(running + totalInterestExact),
  };
}

/**
 * Evaluate EPF Withdrawal Taxability & Section 192A TDS Liability.
 */
export function evaluateWithdrawalTax(params: {
  withdrawalAmount: number;
  continuousServiceYears: number;
  hasPanSeeded: boolean;
  submittedForm15GH: boolean;
  involuntaryTermination: boolean;
}): {
  taxFree: boolean;
  tdsApplicable: boolean;
  tdsRatePct: number;
  tdsAmount: number;
  netPayout: number;
  headline: string;
  explanation: string;
} {
  const amt = Math.max(0, params.withdrawalAmount);
  if (params.continuousServiceYears >= 5) {
    return {
      taxFree: true,
      tdsApplicable: false,
      tdsRatePct: 0,
      tdsAmount: 0,
      netPayout: Math.round(amt),
      headline: '100% Tax-Free Withdrawal · ₹0 TDS',
      explanation: 'You have completed 5+ years of continuous EPF service (including job transfers via UAN). Both principal and interest are completely exempt from tax and Section 192A TDS.',
    };
  }
  if (params.involuntaryTermination) {
    return {
      taxFree: true,
      tdsApplicable: false,
      tdsRatePct: 0,
      tdsAmount: 0,
      netPayout: Math.round(amt),
      headline: 'Exempt (Involuntary Termination / Ill Health) · ₹0 TDS',
      explanation: 'Service terminated due to ill health, employer business closure, or reasons beyond employee control is exempt from premature withdrawal tax & TDS even under 5 years.',
    };
  }
  if (amt < PREMATURE_TDS_THRESHOLD) {
    return {
      taxFree: false,
      tdsApplicable: false,
      tdsRatePct: 0,
      tdsAmount: 0,
      netPayout: Math.round(amt),
      headline: 'No TDS Deducted (Below ₹50,000 Threshold)',
      explanation: 'Section 192A TDS does not trigger below ₹50,000, though premature withdrawal before 5 years of service remains reportable in your ITR.',
    };
  }
  if (params.submittedForm15GH && params.hasPanSeeded) {
    return {
      taxFree: false,
      tdsApplicable: false,
      tdsRatePct: 0,
      tdsAmount: 0,
      netPayout: Math.round(amt),
      headline: '₹0 TDS with Form 15G / 15H + PAN',
      explanation: 'Submitting Form 15G (or 15H for senior citizens) with seeded PAN avoids upfront 10% TDS when your total annual taxable income is below the basic exemption limit.',
    };
  }

  const rate = params.hasPanSeeded ? 10 : 20;
  const tdsAmount = Math.round(amt * (rate / 100));
  return {
    taxFree: false,
    tdsApplicable: true,
    tdsRatePct: rate,
    tdsAmount,
    netPayout: Math.round(amt - tdsAmount),
    headline: params.hasPanSeeded
      ? `10% Section 192A TDS Applies (₹${tdsAmount.toLocaleString('en-IN')})`
      : `20% Penal TDS Applies — PAN Not Seeded (₹${tdsAmount.toLocaleString('en-IN')})`,
    explanation: params.hasPanSeeded
      ? 'Premature EPF withdrawal (service < 5 yrs) of ₹50,000+ attracts 10% TDS with PAN. Tip: If changing jobs, transfer via UAN Form 13 instead of withdrawing to keep your 5-year clock alive!'
      : 'Without PAN seeded on UAN, Section 192A deducts penal 20%+ TDS. Seed your PAN on the EPFO Unified Portal before claiming!',
  };
}
