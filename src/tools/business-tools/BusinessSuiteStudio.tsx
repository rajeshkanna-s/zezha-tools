import React, { useState, useEffect } from 'react';
import { Receipt, Download, Plus, Trash2, TrendingUp } from 'lucide-react';
import { ToolShell } from '../shared/ToolShell';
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

export type BusinessSuitePreset =
  | 'invoice-generator' | 'receipt-generator' | 'quote-generator' | 'bill-generator'
  | 'expense-report' | 'packing-slip' | 'invoice-hours' | 'purchase-order' | 'proforma-invoice' | 'credit-note'
  | 'profit-margin' | 'markup-calculator' | 'revenue-calculator' | 'commission-calculator'
  | 'salary-calculator' | 'roas-calculator' | 'conversion-rate' | 'ctr-calculator'
  | 'cpm-calculator' | 'cpc-calculator' | 'freelance-rate-calculator';

const DOC_TITLES: Record<string, string> = {
  'invoice-generator': 'INVOICE', 'receipt-generator': 'PAYMENT RECEIPT', 'quote-generator': 'QUOTATION',
  'bill-generator': 'BILL STATEMENT', 'expense-report': 'EXPENSE REPORT', 'packing-slip': 'PACKING SLIP',
  'invoice-hours': 'TIMESHEET INVOICE', 'purchase-order': 'PURCHASE ORDER', 'proforma-invoice': 'PROFORMA INVOICE',
  'credit-note': 'CREDIT NOTE',
};

const METRIC_META: Record<string, { title: string; subtitle: string; gradient: string }> = {
  'profit-margin': { title: 'Profit Margin Calculator', subtitle: 'Compute gross profit, net margin %, markup %, and cost ratio with visual breakdown', gradient: 'from-emerald-500 to-teal-600 shadow-emerald-200' },
  'markup-calculator': { title: 'Markup & Selling Price Calculator', subtitle: 'Convert cost & markup into optimal selling price, gross margin %, and profit per unit', gradient: 'from-indigo-500 to-violet-600 shadow-indigo-200' },
  'revenue-calculator': { title: 'Revenue & SaaS MRR/ARR Calculator', subtitle: 'Forecast Monthly Recurring Revenue, Annual Run Rate, ARPU, and Customer LTV', gradient: 'from-blue-600 to-indigo-600 shadow-blue-200' },
  'commission-calculator': { title: 'Sales Commission Calculator', subtitle: 'Calculate sales commission payout, total OTE compensation, and effective earnings rate', gradient: 'from-amber-500 to-orange-600 shadow-amber-200' },
  'salary-calculator': { title: 'Salary Converter (Hourly ↔ Monthly ↔ Annual)', subtitle: 'Instantly convert any pay period into hourly, daily, weekly, bi-weekly, monthly & annual pay', gradient: 'from-teal-500 to-emerald-600 shadow-teal-200' },
  'roas-calculator': { title: 'ROAS (Return on Ad Spend) Calculator', subtitle: 'Evaluate ad campaign return multiplier, net ad profit, and breakeven ROAS benchmark', gradient: 'from-emerald-500 to-indigo-600 shadow-emerald-200' },
  'conversion-rate': { title: 'Conversion Rate & RPV Calculator', subtitle: 'Measure funnel conversion rate %, visitors per sale, and revenue per visitor', gradient: 'from-violet-500 to-indigo-600 shadow-violet-200' },
  'ctr-calculator': { title: 'CTR (Click-Through Rate) Calculator', subtitle: 'Analyze ad click-through rate against industry benchmarks and impressions per click', gradient: 'from-sky-500 to-indigo-600 shadow-sky-200' },
  'cpm-calculator': { title: 'CPM (Cost per 1,000 Impressions) Calculator', subtitle: 'Calculate cost per mille, single impression cost, and budget reach projections', gradient: 'from-amber-500 to-rose-500 shadow-amber-200' },
  'cpc-calculator': { title: 'CPC (Cost Per Click) & Est. CPA Calculator', subtitle: 'Calculate cost per click, traffic volume per budget, and projected cost per acquisition', gradient: 'from-indigo-500 to-blue-600 shadow-indigo-200' },
  'freelance-rate-calculator': { title: 'Freelance Hourly & Day Rate Calculator', subtitle: 'Price your freelance services after expenses, taxes, non-billable time & vacation', gradient: 'from-emerald-600 to-teal-600 shadow-emerald-200' },
};

function getMetricDefaults(preset: BusinessSuitePreset): { v1: number; v2: number; v3: number; v4: number } {
  switch (preset) {
    case 'profit-margin': return { v1: 120000, v2: 75000, v3: 0, v4: 0 };
    case 'markup-calculator': return { v1: 500, v2: 40, v3: 100, v4: 0 };
    case 'revenue-calculator': return { v1: 1499, v2: 120, v3: 4, v4: 0 };
    case 'commission-calculator': return { v1: 500000, v2: 8, v3: 45000, v4: 0 };
    case 'salary-calculator': return { v1: 1200000, v2: 40, v3: 52, v4: 0 };
    case 'roas-calculator': return { v1: 240000, v2: 60000, v3: 40, v4: 0 };
    case 'conversion-rate': return { v1: 320, v2: 10000, v3: 1500, v4: 0 };
    case 'ctr-calculator': return { v1: 1450, v2: 50000, v3: 0, v4: 0 };
    case 'cpm-calculator': return { v1: 25000, v2: 250000, v3: 0, v4: 0 };
    case 'cpc-calculator': return { v1: 18000, v2: 1200, v3: 3.5, v4: 0 };
    case 'freelance-rate-calculator': return { v1: 1500000, v2: 180000, v3: 30, v4: 4 };
    default: return { v1: 50000, v2: 32000, v3: 0, v4: 0 };
  }
}

export const BusinessSuiteStudio: React.FC<{ preset?: BusinessSuitePreset }> = ({ preset = 'invoice-generator' }) => {
  const isDoc = preset in DOC_TITLES;
  const docLabel = DOC_TITLES[preset] || 'DOCUMENT';

  const [docNo, setDocNo] = useState(`${docLabel.slice(0, 3)}-2026-001`);
  const [fromName, setFromName] = useState('Zezha Technology Pvt Ltd');
  const [toName, setToName] = useState('Acme Client Corp');
  const [taxRate, setTaxRate] = useState(18);
  const [currency, setCurrency] = useState('₹');
  const [items, setItems] = useState([
    { desc: 'Product Engineering & Consulting', qty: 10, price: 2500 },
    { desc: 'Cloud Architecture Setup', qty: 1, price: 15000 },
  ]);

  const init = getMetricDefaults(preset);
  const [v1, setV1] = useState(init.v1);
  const [v2, setV2] = useState(init.v2);
  const [v3, setV3] = useState(init.v3);
  const [v4, setV4] = useState(init.v4);
  const [salaryPeriod, setSalaryPeriod] = useState<'annual' | 'monthly' | 'weekly' | 'daily' | 'hourly'>('annual');
  const [taxBufferPct, setTaxBufferPct] = useState(20);

  useEffect(() => {
    const def = getMetricDefaults(preset);
    setV1(def.v1);
    setV2(def.v2);
    setV3(def.v3);
    setV4(def.v4);
    setSalaryPeriod('annual');
    setTaxBufferPct(20);
  }, [preset]);

  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
  const taxAmt = (subtotal * taxRate) / 100;
  const total = subtotal + taxAmt;

  const exportDocPdf = async () => {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    pdf.setFontSize(22);
    pdf.setTextColor(79, 70, 229);
    pdf.text(docLabel, 40, 56);
    pdf.setFontSize(10);
    pdf.setTextColor(100);
    pdf.text(`Document #: ${docNo}   |   Date: ${new Date().toISOString().slice(0, 10)}`, 40, 76);

    pdf.setFontSize(11);
    pdf.setTextColor(15, 23, 42);
    pdf.text(`From: ${fromName}`, 40, 114);
    pdf.text(`To: ${toName}`, 320, 114);

    let y = 160;
    pdf.setFillColor(241, 245, 249);
    pdf.rect(40, y - 16, 515, 24, 'F');
    pdf.setFontSize(10);
    pdf.text('Description', 48, y);
    pdf.text('Qty', 340, y);
    pdf.text('Unit Price', 400, y);
    pdf.text('Amount', 485, y);

    y += 24;
    items.forEach((it) => {
      pdf.text(it.desc.slice(0, 48), 48, y);
      pdf.text(String(it.qty), 340, y);
      pdf.text(`${currency}${it.price.toFixed(2)}`, 400, y);
      pdf.text(`${currency}${(it.qty * it.price).toFixed(2)}`, 485, y);
      y += 22;
    });

    y += 16;
    pdf.line(340, y, 555, y);
    y += 20;
    pdf.text(`Subtotal: ${currency}${subtotal.toFixed(2)}`, 390, y);
    y += 18;
    pdf.text(`Tax (${taxRate}%): ${currency}${taxAmt.toFixed(2)}`, 390, y);
    y += 20;
    pdf.setFontSize(13);
    pdf.setTextColor(79, 70, 229);
    pdf.text(`Total: ${currency}${total.toFixed(2)}`, 390, y);

    pdf.save(`${docNo}.pdf`);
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

  const renderMetricCalculator = () => {
    // ── 1. PROFIT MARGIN ──
    if (preset === 'profit-margin') {
      const rev = Math.max(0, v1);
      const cost = Math.max(0, v2);
      const profit = rev - cost;
      const marginPct = rev > 0 ? (profit / rev) * 100 : 0;
      const markupPct = cost > 0 ? (profit / cost) * 100 : 0;
      const costRatio = rev > 0 ? (cost / rev) * 100 : 0;
      const tone: CalcTone = profit >= 0 ? 'emerald' : 'rose';

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label="Selling Price / Total Revenue" value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Cost of Goods Sold (COGS)" value={v2} onChange={setV2} prefix={currency} min={0} />
            </div>
          </div>

          <CalcHero
            label="Gross Profit Margin"
            value={`${marginPct.toFixed(2)}%`}
            badge={profit >= 0 ? `Profit ${fmtCurrency(profit, currency)}` : `Loss ${fmtCurrency(profit, currency)}`}
            sublabel={`Markup on cost: ${markupPct.toFixed(2)}% · Cost ratio: ${costRatio.toFixed(1)}%`}
            tone={tone}
            copyText={`Revenue: ${fmtCurrency(rev, currency)} | Cost: ${fmtCurrency(cost, currency)} | Profit: ${fmtCurrency(profit, currency)} | Margin: ${marginPct.toFixed(2)}% | Markup: ${markupPct.toFixed(2)}%`}
            secondary={[
              { label: 'Gross Profit', value: fmtCurrency(profit, currency) },
              { label: 'Markup %', value: `${markupPct.toFixed(2)}%` },
              { label: 'Cost Ratio', value: `${costRatio.toFixed(1)}%` },
            ]}
          />

          <CalcSplitBar
            title="Revenue Breakdown: Cost vs Gross Profit"
            segments={[
              { label: 'Cost (COGS)', value: Math.min(cost, rev), display: fmtCurrency(cost, currency), color: 'bg-slate-500' },
              { label: 'Gross Profit', value: Math.max(0, profit), display: fmtCurrency(Math.max(0, profit), currency), color: 'bg-emerald-500' },
            ]}
          />

          <CalcFormulaCard formula="Margin % = ((Revenue − Cost) ÷ Revenue) × 100  |  Markup % = ((Revenue − Cost) ÷ Cost) × 100" />
        </div>
      );
    }

    // ── 2. MARKUP CALCULATOR ──
    if (preset === 'markup-calculator') {
      const cost = Math.max(0, v1);
      const markupPct = Math.max(0, v2);
      const qty = Math.max(1, Math.round(v3 || 1));
      const profitUnit = (cost * markupPct) / 100;
      const sellingPrice = cost + profitUnit;
      const grossMargin = sellingPrice > 0 ? (profitUnit / sellingPrice) * 100 : 0;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Markup"
                options={[20, 30, 40, 50, 75, 100].map((m) => ({ label: `${m}%`, active: v2 === m, onClick: () => setV2(m) }))}
              />
              {currencyBar}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Unit Cost" value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Desired Markup %" value={v2} onChange={setV2} suffix="%" min={0} max={300} slider />
              <CalcInput label="Units Sold (Batch)" value={qty} onChange={(x) => setV3(Math.max(1, Math.round(x)))} suffix="units" min={1} />
            </div>
          </div>

          <CalcHero
            label="Recommended Selling Price (Per Unit)"
            value={fmtCurrency(sellingPrice, currency)}
            badge={`Gross Margin ${grossMargin.toFixed(1)}%`}
            sublabel={`Profit per unit: ${fmtCurrency(profitUnit, currency)} · Batch profit (${qty} units): ${fmtCurrency(profitUnit * qty, currency)}`}
            tone="indigo"
            copyText={`Cost: ${fmtCurrency(cost, currency)} | Markup: ${markupPct}% | Selling Price: ${fmtCurrency(sellingPrice, currency)} | Margin: ${grossMargin.toFixed(2)}%`}
            secondary={[
              { label: 'Profit / Unit', value: fmtCurrency(profitUnit, currency) },
              { label: 'Batch Revenue', value: fmtCurrency(sellingPrice * qty, currency) },
              { label: 'Batch Profit', value: fmtCurrency(profitUnit * qty, currency) },
            ]}
          />

          <CalcSplitBar
            title="Selling Price Composition"
            segments={[
              { label: 'Base Cost', value: cost, display: fmtCurrency(cost, currency), color: 'bg-indigo-500' },
              { label: 'Markup Profit', value: profitUnit, display: fmtCurrency(profitUnit, currency), color: 'bg-emerald-500' },
            ]}
          />
        </div>
      );
    }

    // ── 3. REVENUE & MRR/ARR ──
    if (preset === 'revenue-calculator') {
      const arpu = Math.max(0, v1);
      const customers = Math.max(0, Math.round(v2));
      const churnPct = Math.max(0, Math.min(100, v3));
      const mrr = arpu * customers;
      const arr = mrr * 12;
      const avgLifetimeMonths = churnPct > 0 ? 100 / churnPct : 36;
      const ltv = arpu * avgLifetimeMonths;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Monthly Price / ARPU" value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Active Paying Customers" value={customers} onChange={(x) => setV2(Math.max(0, Math.round(x)))} suffix="users" min={0} />
              <CalcInput label="Monthly Churn Rate" value={v3} onChange={setV3} suffix="%" min={0} max={30} step={0.5} slider />
            </div>
          </div>

          <CalcHero
            label="Monthly Recurring Revenue (MRR)"
            value={fmtCurrency(mrr, currency, 0)}
            badge={`ARR ${fmtCurrency(arr, currency, 0)}`}
            sublabel={`${fmtNum(customers, 0)} customers × ${fmtCurrency(arpu, currency)}/month`}
            tone="indigo"
            copyText={`MRR: ${fmtCurrency(mrr, currency, 0)} | ARR: ${fmtCurrency(arr, currency, 0)} | Est. LTV: ${fmtCurrency(ltv, currency, 0)}`}
            secondary={[
              { label: 'Annual Run Rate (ARR)', value: fmtCurrency(arr, currency, 0) },
              { label: 'Quarterly Revenue', value: fmtCurrency(mrr * 3, currency, 0) },
              { label: 'Est. Customer LTV', value: fmtCurrency(ltv, currency, 0) },
            ]}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <CalcStatCard label="Daily Run Rate" value={fmtCurrency(mrr / 30, currency, 0)} tone="sky" />
            <CalcStatCard label="Monthly Churn Loss" value={fmtCurrency((mrr * churnPct) / 100, currency, 0)} hint={`${churnPct}% monthly`} tone="rose" />
            <CalcStatCard label="Avg Customer Life" value={`${avgLifetimeMonths.toFixed(1)} mos`} hint="1 ÷ monthly churn" tone="violet" />
            <CalcStatCard label="Est. Customer LTV" value={fmtCurrency(ltv, currency, 0)} hint="ARPU × avg lifetime" tone="emerald" />
          </div>
        </div>
      );
    }

    // ── 4. COMMISSION CALCULATOR ──
    if (preset === 'commission-calculator') {
      const sales = Math.max(0, v1);
      const rate = Math.max(0, v2);
      const base = Math.max(0, v3);
      const commission = (sales * rate) / 100;
      const totalPay = base + commission;
      const effRate = sales > 0 ? (totalPay / sales) * 100 : 0;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Rate"
                options={[2, 5, 8, 10, 15, 20].map((r) => ({ label: `${r}%`, active: v2 === r, onClick: () => setV2(r) }))}
              />
              {currencyBar}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Total Sales Closed" value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Commission Rate" value={v2} onChange={setV2} suffix="%" min={0} max={50} step={0.5} slider />
              <CalcInput label="Base Salary (Optional)" value={v3} onChange={setV3} prefix={currency} min={0} />
            </div>
          </div>

          <CalcHero
            label="Total Payout (Base + Commission)"
            value={fmtCurrency(totalPay, currency)}
            badge={`Commission ${fmtCurrency(commission, currency)}`}
            sublabel={`${rate}% commission on ${fmtCurrency(sales, currency, 0)} in sales · Effective payout ratio: ${effRate.toFixed(2)}%`}
            tone="amber"
            copyText={`Commission: ${fmtCurrency(commission, currency)} | Base: ${fmtCurrency(base, currency)} | Total Pay: ${fmtCurrency(totalPay, currency)}`}
          />

          <CalcSplitBar
            title="Compensation Breakdown"
            segments={[
              { label: 'Base Salary', value: base, display: fmtCurrency(base, currency, 0), color: 'bg-indigo-500' },
              { label: 'Commission Earned', value: commission, display: fmtCurrency(commission, currency, 0), color: 'bg-amber-500' },
            ]}
          />
        </div>
      );
    }

    // ── 5. SALARY CONVERTER ──
    if (preset === 'salary-calculator') {
      const amt = Math.max(0, v1);
      const hrsWk = Math.max(1, Math.min(100, v2 || 40));
      const wksYr = Math.max(1, Math.min(52, v3 || 52));
      const totalHrsYr = hrsWk * wksYr;
      const annual =
        salaryPeriod === 'annual' ? amt
        : salaryPeriod === 'monthly' ? amt * 12
        : salaryPeriod === 'weekly' ? amt * wksYr
        : salaryPeriod === 'daily' ? amt * 5 * wksYr
        : amt * totalHrsYr;

      const monthly = annual / 12;
      const biweekly = annual / 26;
      const weekly = annual / wksYr;
      const daily = weekly / 5;
      const hourly = annual / totalHrsYr;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CalcPresetPills
                label="Input Period"
                options={(['annual', 'monthly', 'weekly', 'daily', 'hourly'] as const).map((p) => ({
                  label: p[0].toUpperCase() + p.slice(1),
                  active: salaryPeriod === p,
                  onClick: () => setSalaryPeriod(p),
                }))}
              />
              {currencyBar}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label={`${salaryPeriod[0].toUpperCase() + salaryPeriod.slice(1)} Pay`} value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Hours / Week" value={hrsWk} onChange={setV2} suffix="hrs" min={5} max={80} slider />
              <CalcInput label="Working Weeks / Year" value={wksYr} onChange={setV3} suffix="wks" min={1} max={52} slider />
            </div>
          </div>

          <CalcHero
            label="Equivalent Annual Compensation"
            value={fmtCurrency(annual, currency, 0)}
            badge={`${fmtCurrency(hourly, currency)} / hr`}
            sublabel={`Based on ${hrsWk} hrs/week × ${wksYr} weeks (${fmtNum(totalHrsYr, 0)} hours/year)`}
            tone="emerald"
            copyText={`Annual: ${fmtCurrency(annual, currency, 0)} | Monthly: ${fmtCurrency(monthly, currency, 0)} | Weekly: ${fmtCurrency(weekly, currency, 0)} | Hourly: ${fmtCurrency(hourly, currency)}`}
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <CalcStatCard label="Monthly" value={fmtCurrency(monthly, currency, 0)} hint="÷ 12 months" tone="indigo" />
            <CalcStatCard label="Bi-Weekly" value={fmtCurrency(biweekly, currency, 0)} hint="26 paychecks/yr" tone="sky" />
            <CalcStatCard label="Weekly" value={fmtCurrency(weekly, currency, 0)} hint={`÷ ${wksYr} weeks`} tone="violet" />
            <CalcStatCard label="Daily (5d/wk)" value={fmtCurrency(daily, currency)} hint="Per workday" tone="amber" />
            <CalcStatCard label="Hourly Rate" value={fmtCurrency(hourly, currency)} hint={`÷ ${fmtNum(totalHrsYr, 0)} hrs`} tone="emerald" />
            <CalcStatCard label="Annual Total" value={fmtCurrency(annual, currency, 0)} hint="Gross yearly" tone="slate" />
          </div>
        </div>
      );
    }

    // ── 6. ROAS CALCULATOR ──
    if (preset === 'roas-calculator') {
      const adRev = Math.max(0, v1);
      const adSpend = Math.max(0.01, v2);
      const grossMarginPct = Math.max(1, Math.min(100, v3 || 40));
      const roas = adRev / adSpend;
      const roasPct = roas * 100;
      const netProfit = adRev * (grossMarginPct / 100) - adSpend;
      const breakevenRoas = 100 / grossMarginPct;
      const tone: CalcTone = roas >= breakevenRoas * 1.25 ? 'emerald' : roas >= breakevenRoas ? 'amber' : 'rose';
      const status = roas >= breakevenRoas * 1.25 ? 'Profitable Scale' : roas >= breakevenRoas ? 'Near Breakeven' : 'Losing Money';

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Ad-Attributed Revenue" value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Total Ad Spend" value={v2} onChange={setV2} prefix={currency} min={1} />
              <CalcInput label="Product Gross Margin" value={v3} onChange={setV3} suffix="%" min={5} max={100} slider />
            </div>
          </div>

          <CalcHero
            label="Return on Ad Spend (ROAS)"
            value={`${roas.toFixed(2)}×`}
            badge={`${status} (${roasPct.toFixed(0)}%)`}
            sublabel={`Every ${currency}1 spent on ads returned ${fmtCurrency(roas, currency)} · Breakeven ROAS: ${breakevenRoas.toFixed(2)}×`}
            tone={tone}
            copyText={`ROAS: ${roas.toFixed(2)}x (${roasPct.toFixed(0)}%) | Net Ad Profit: ${fmtCurrency(netProfit, currency, 0)} | Breakeven ROAS: ${breakevenRoas.toFixed(2)}x`}
            secondary={[
              { label: 'Net Ad Profit', value: fmtCurrency(netProfit, currency, 0) },
              { label: 'Breakeven ROAS', value: `${breakevenRoas.toFixed(2)}×` },
              { label: 'Ad Cost Ratio (ACoS)', value: `${adRev > 0 ? ((adSpend / adRev) * 100).toFixed(1) : '—'}%` },
            ]}
          />

          <CalcGaugeBar
            title="ROAS Performance Benchmark"
            valueLabel={`${roas.toFixed(2)}×`}
            percent={Math.min(98, (roas / 8) * 100)}
            badge={{ text: status, tone }}
            zones={[
              { label: 'Loss', range: '< 2×', color: 'bg-rose-500', flex: 25 },
              { label: 'Moderate', range: '2–3.5×', color: 'bg-amber-400', flex: 20 },
              { label: 'Strong', range: '3.5–5×', color: 'bg-emerald-500', flex: 25 },
              { label: 'Top Tier', range: '5×+', color: 'bg-indigo-600', flex: 30 },
            ]}
          />
        </div>
      );
    }

    // ── 7. CONVERSION RATE ──
    if (preset === 'conversion-rate') {
      const conv = Math.max(0, v1);
      const visits = Math.max(1, v2);
      const aov = Math.max(0, v3);
      const cvr = (conv / visits) * 100;
      const visitsPerSale = conv > 0 ? visits / conv : 0;
      const totalRev = conv * aov;
      const rpv = totalRev / visits;
      const tone: CalcTone = cvr >= 3 ? 'emerald' : cvr >= 1.5 ? 'sky' : 'amber';

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Total Conversions / Sales" value={v1} onChange={setV1} min={0} />
              <CalcInput label="Total Visitors / Sessions" value={v2} onChange={setV2} min={1} />
              <CalcInput label="Avg Order Value (Optional)" value={v3} onChange={setV3} prefix={currency} min={0} />
            </div>
          </div>

          <CalcHero
            label="Funnel Conversion Rate (CVR)"
            value={`${cvr.toFixed(2)}%`}
            badge={cvr >= 5 ? 'High Converting' : cvr >= 2.5 ? 'Above Average' : 'Room to Optimize'}
            sublabel={`1 conversion for every ${visitsPerSale.toFixed(1)} visitors`}
            tone={tone}
            copyText={`Conversion Rate: ${cvr.toFixed(2)}% (${conv} / ${visits}) | Revenue per Visitor: ${fmtCurrency(rpv, currency)}`}
            secondary={[
              { label: 'Visitors / Conversion', value: fmtNum(visitsPerSale, 1) },
              { label: 'Revenue / Visitor', value: fmtCurrency(rpv, currency) },
              { label: 'Total Revenue', value: fmtCurrency(totalRev, currency, 0) },
            ]}
          />

          <CalcFormulaCard formula="Conversion Rate (%) = (Conversions ÷ Total Visitors) × 100" />
        </div>
      );
    }

    // ── 8. CTR CALCULATOR ──
    if (preset === 'ctr-calculator') {
      const clicks = Math.max(0, v1);
      const impressions = Math.max(1, v2);
      const ctr = (clicks / impressions) * 100;
      const impPerClick = clicks > 0 ? impressions / clicks : 0;
      const tone: CalcTone = ctr >= 3 ? 'emerald' : ctr >= 1.5 ? 'sky' : 'amber';
      const label = ctr >= 4 ? 'Excellent CTR' : ctr >= 2 ? 'Healthy CTR' : ctr >= 1 ? 'Average CTR' : 'Low CTR';

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalcInput label="Total Clicks" value={v1} onChange={setV1} min={0} />
            <CalcInput label="Total Impressions" value={v2} onChange={setV2} min={1} />
          </div>

          <CalcHero
            label="Click-Through Rate (CTR)"
            value={`${ctr.toFixed(2)}%`}
            badge={label}
            sublabel={`${fmtNum(clicks, 0)} clicks from ${fmtNum(impressions, 0)} impressions (~1 click per ${fmtNum(impPerClick, 1)} views)`}
            tone={tone}
            copyText={`CTR: ${ctr.toFixed(2)}% (${clicks} clicks / ${impressions} impressions)`}
          />

          <CalcGaugeBar
            title="Digital Ad CTR Benchmark"
            valueLabel={`${ctr.toFixed(2)}%`}
            percent={Math.min(98, (ctr / 6) * 100)}
            badge={{ text: label, tone }}
            zones={[
              { label: 'Low', range: '< 1%', color: 'bg-rose-400', flex: 17 },
              { label: 'Average', range: '1–2%', color: 'bg-amber-400', flex: 17 },
              { label: 'Good', range: '2–4%', color: 'bg-emerald-500', flex: 33 },
              { label: 'Excellent', range: '4%+', color: 'bg-indigo-600', flex: 33 },
            ]}
          />
        </div>
      );
    }

    // ── 9. CPM CALCULATOR ──
    if (preset === 'cpm-calculator') {
      const spend = Math.max(0, v1);
      const impressions = Math.max(1, v2);
      const cpm = (spend / impressions) * 1000;
      const costPerImp = spend / impressions;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalcInput label="Total Ad Spend" value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Total Impressions" value={v2} onChange={setV2} min={1} />
            </div>
          </div>

          <CalcHero
            label="Cost Per 1,000 Impressions (CPM)"
            value={fmtCurrency(cpm, currency)}
            badge={`${fmtNum(impressions / 1000, 1)}k Impressions`}
            sublabel={`Cost per single impression: ${fmtCurrency(costPerImp, currency, 4)}`}
            tone="amber"
            copyText={`CPM: ${fmtCurrency(cpm, currency)} (Spend: ${fmtCurrency(spend, currency)} / ${fmtNum(impressions, 0)} impressions)`}
            secondary={[
              { label: 'Cost / 10k Views', value: fmtCurrency(cpm * 10, currency) },
              { label: 'Cost / 100k Views', value: fmtCurrency(cpm * 100, currency, 0) },
              { label: `Views per ${currency}1,000`, value: cpm > 0 ? fmtNum((1000 / cpm) * 1000, 0) : '—' },
            ]}
          />

          <CalcFormulaCard formula="CPM = (Total Ad Spend ÷ Total Impressions) × 1,000" />
        </div>
      );
    }

    // ── 10. CPC CALCULATOR ──
    if (preset === 'cpc-calculator') {
      const spend = Math.max(0, v1);
      const clicks = Math.max(1, v2);
      const cvrPct = Math.max(0.1, v3 || 3.5);
      const cpc = spend / clicks;
      const estConversions = clicks * (cvrPct / 100);
      const estCpa = estConversions > 0 ? spend / estConversions : 0;

      return (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {currencyBar}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalcInput label="Total Ad Spend" value={v1} onChange={setV1} prefix={currency} min={0} />
              <CalcInput label="Total Clicks" value={v2} onChange={setV2} min={1} />
              <CalcInput label="Est. Conversion Rate" value={v3} onChange={setV3} suffix="%" min={0.1} max={30} step={0.1} slider />
            </div>
          </div>

          <CalcHero
            label="Cost Per Click (CPC)"
            value={fmtCurrency(cpc, currency)}
            badge={`${fmtNum(clicks, 0)} Clicks`}
            sublabel={`At ${cvrPct}% CVR, projected Cost per Acquisition (CPA) is ${fmtCurrency(estCpa, currency)}`}
            tone="indigo"
            copyText={`CPC: ${fmtCurrency(cpc, currency)} | Est. CPA (@ ${cvrPct}% CVR): ${fmtCurrency(estCpa, currency)}`}
            secondary={[
              { label: 'Est. Conversions', value: fmtNum(estConversions, 1) },
              { label: 'Est. CPA', value: fmtCurrency(estCpa, currency) },
              { label: `Clicks per ${currency}1,000`, value: cpc > 0 ? fmtNum(1000 / cpc, 0) : '—' },
            ]}
          />
        </div>
      );
    }

    // ── 11. FREELANCE RATE CALCULATOR ──
    const targetNet = Math.max(0, v1);
    const expenses = Math.max(0, v2);
    const billableHrsWk = Math.max(5, Math.min(60, v3 || 30));
    const vacationWks = Math.max(0, Math.min(20, v4 || 4));
    const workingWks = Math.max(1, 52 - vacationWks);
    const billableHrsYr = workingWks * billableHrsWk;
    const grossNeeded = (targetNet + expenses) / Math.max(0.1, 1 - taxBufferPct / 100);
    const taxReserve = grossNeeded - (targetNet + expenses);
    const hourlyRate = grossNeeded / billableHrsYr;
    const dayRate = hourlyRate * 8;
    const weeklyRate = hourlyRate * billableHrsWk;
    const monthlyRetainer = grossNeeded / 12;

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CalcPresetPills
              label="Tax Reserve"
              options={[10, 15, 20, 25, 30].map((t) => ({ label: `${t}%`, active: taxBufferPct === t, onClick: () => setTaxBufferPct(t) }))}
            />
            {currencyBar}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <CalcInput label="Target Annual Take-Home" value={v1} onChange={setV1} prefix={currency} min={0} />
            <CalcInput label="Annual Business Expenses" value={v2} onChange={setV2} prefix={currency} min={0} />
            <CalcInput label="Billable Hours / Week" value={billableHrsWk} onChange={setV3} suffix="hrs" min={5} max={55} slider />
            <CalcInput label="Vacation / Off Weeks" value={vacationWks} onChange={setV4} suffix="wks" min={0} max={16} slider />
          </div>
        </div>

        <CalcHero
          label="Recommended Freelance Hourly Rate"
          value={`${fmtCurrency(hourlyRate, currency, 0)} / hr`}
          badge={`Day Rate ${fmtCurrency(dayRate, currency, 0)}`}
          sublabel={`Covers ${fmtCurrency(targetNet, currency, 0)} take-home + ${fmtCurrency(expenses, currency, 0)} expenses + ${taxBufferPct}% tax across ${fmtNum(billableHrsYr, 0)} billable hrs/yr`}
          tone="emerald"
          copyText={`Hourly Rate: ${fmtCurrency(hourlyRate, currency, 0)} | Day Rate: ${fmtCurrency(dayRate, currency, 0)} | Monthly Retainer: ${fmtCurrency(monthlyRetainer, currency, 0)}`}
          secondary={[
            { label: 'Day Rate (8h)', value: fmtCurrency(dayRate, currency, 0) },
            { label: 'Weekly Rate', value: fmtCurrency(weeklyRate, currency, 0) },
            { label: 'Monthly Target', value: fmtCurrency(monthlyRetainer, currency, 0) },
          ]}
        />

        <CalcSplitBar
          title="Annual Gross Billing Allocation"
          segments={[
            { label: 'Take-Home Pay', value: targetNet, display: fmtCurrency(targetNet, currency, 0), color: 'bg-emerald-500' },
            { label: 'Expenses', value: expenses, display: fmtCurrency(expenses, currency, 0), color: 'bg-indigo-500' },
            { label: `Tax Reserve (${taxBufferPct}%)`, value: taxReserve, display: fmtCurrency(taxReserve, currency, 0), color: 'bg-amber-500' },
          ]}
        />

        <CalcTable
          title="Project Pricing Quick Reference"
          headers={['Engagement Scope', 'Estimated Hours', 'Recommended Quote']}
          rows={[
            ['Half-Day Consultation', '4 hrs', fmtCurrency(hourlyRate * 4, currency, 0)],
            ['Full-Day Sprint', '8 hrs', fmtCurrency(dayRate, currency, 0)],
            ['1-Week Deliverable', `${billableHrsWk} hrs`, fmtCurrency(weeklyRate, currency, 0)],
            ['Monthly Retainer', `${Math.round(billableHrsYr / 12)} hrs`, fmtCurrency(monthlyRetainer, currency, 0)],
          ]}
        />
      </div>
    );
  };

  const metricInfo = METRIC_META[preset];

  return (
    <ToolShell
      title={isDoc ? `${docLabel[0] + docLabel.slice(1).toLowerCase()} Generator` : metricInfo?.title || 'Business Calculator'}
      subtitle={isDoc ? 'Build printable business documents and export instant PDFs locally' : metricInfo?.subtitle || 'Fast business, marketing & revenue calculations'}
      icon={isDoc ? Receipt : TrendingUp}
      gradient={isDoc ? 'from-amber-500 to-indigo-600 shadow-amber-200' : metricInfo?.gradient || 'from-amber-500 to-indigo-600 shadow-amber-200'}
      maxWidth="max-w-4xl"
      actions={
        isDoc && (
          <button type="button" onClick={exportDocPdf} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer">
            <Download size={14} /> Export PDF
          </button>
        )
      }
    >
      {isDoc ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs font-semibold text-slate-600">
            <label>Doc #<input value={docNo} onChange={(e) => setDocNo(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>From<input value={fromName} onChange={(e) => setFromName(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <label>Bill To<input value={toName} onChange={(e) => setToName(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" /></label>
            <div className="grid grid-cols-2 gap-2">
              <label>Currency<input value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1 w-full px-2.5 py-2 border border-slate-200 rounded-xl" /></label>
              <label>Tax %<input type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-2 border border-slate-200 rounded-xl" /></label>
            </div>
          </div>

          <div className="space-y-2">
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input value={it.desc} onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))} className="sm:col-span-6 px-3 py-2 border border-slate-200 rounded-xl text-xs" placeholder="Item / Service" />
                <input type="number" value={it.qty} onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) || 0 } : x)))} className="sm:col-span-2 px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                <input type="number" value={it.price} onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) || 0 } : x)))} className="sm:col-span-3 px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                <button type="button" onClick={() => setItems((p) => p.filter((_, i) => i !== idx))} className="sm:col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg justify-self-end cursor-pointer"><Trash2 size={14} /></button>
              </div>
            ))}
            <button type="button" onClick={() => setItems((p) => [...p, { desc: 'New Line Item', qty: 1, price: 1000 }])} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
              <Plus size={13} /> Add Line Item
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col items-end text-xs space-y-1">
            <span>Subtotal: <strong>{currency}{subtotal.toFixed(2)}</strong></span>
            <span>Tax ({taxRate}%): <strong>{currency}{taxAmt.toFixed(2)}</strong></span>
            <span className="text-base font-black text-indigo-700">Total: {currency}{total.toFixed(2)}</span>
          </div>
        </div>
      ) : (
        renderMetricCalculator()
      )}
    </ToolShell>
  );
};
