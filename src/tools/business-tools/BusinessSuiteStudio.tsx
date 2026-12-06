import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { Receipt, Download, Plus, Trash2, TrendingUp } from 'lucide-react';
import { ToolShell } from '../shared/ToolShell';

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

const METRIC_TITLES: Record<string, string> = {
  'profit-margin': 'Profit Margin Calculator', 'markup-calculator': 'Markup Calculator',
  'revenue-calculator': 'Revenue & MRR Calculator', 'commission-calculator': 'Sales Commission Calculator',
  'salary-calculator': 'Salary Hourly/Monthly/Annual Converter', 'roas-calculator': 'ROAS (Return on Ad Spend)',
  'conversion-rate': 'Conversion Rate Calculator', 'ctr-calculator': 'CTR (Click-Through Rate) Calculator',
  'cpm-calculator': 'CPM Ad Cost Calculator', 'cpc-calculator': 'CPC (Cost Per Click) Calculator',
  'freelance-rate-calculator': 'Freelance Hourly Rate Calculator',
};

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

  // Metrics state
  const [mA, setMA] = useState(50000);
  const [mB, setMB] = useState(32000);

  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
  const taxAmt = (subtotal * taxRate) / 100;
  const total = subtotal + taxAmt;

  const exportDocPdf = () => {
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

  return (
    <ToolShell
      title={isDoc ? `${docLabel[0] + docLabel.slice(1).toLowerCase()} Generator` : METRIC_TITLES[preset]}
      subtitle={isDoc ? 'Build printable business documents and export instant PDFs locally' : 'Fast business, marketing & revenue metric calculations'}
      icon={isDoc ? Receipt : TrendingUp}
      gradient="from-amber-500 to-indigo-600 shadow-amber-200"
      actions={
        isDoc && (
          <button onClick={exportDocPdf} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md">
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
                <button onClick={() => setItems((p) => p.filter((_, i) => i !== idx))} className="sm:col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg justify-self-end"><Trash2 size={14} /></button>
              </div>
            ))}
            <button onClick={() => setItems((p) => [...p, { desc: 'New Line Item', qty: 1, price: 1000 }])} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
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
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold text-slate-600">
            <label>{preset === 'salary-calculator' ? 'Annual Salary' : 'Revenue / Conversions / Clicks / Value A'}
              <input type="number" value={mA} onChange={(e) => setMA(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </label>
            <label>{preset === 'salary-calculator' ? 'Working Hours / Year' : 'Cost / Impressions / Spend / Value B'}
              <input type="number" value={mB} onChange={(e) => setMB(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </label>
          </div>
          <div className="p-4 rounded-xl bg-indigo-50 text-sm font-extrabold text-indigo-900">
            {preset === 'profit-margin' && `Profit: ${(mA - mB).toFixed(2)} · Margin: ${(((mA - mB) / (mA || 1)) * 100).toFixed(2)}%`}
            {preset === 'markup-calculator' && `Markup: ${(((mA - mB) / (mB || 1)) * 100).toFixed(2)}%`}
            {preset === 'roas-calculator' && `ROAS: ${(mA / (mB || 1)).toFixed(2)}× (${((mA / (mB || 1)) * 100).toFixed(0)}%)`}
            {preset === 'conversion-rate' && `Conversion Rate: ${((mA / (mB || 1)) * 100).toFixed(2)}%`}
            {preset === 'ctr-calculator' && `CTR: ${((mA / (mB || 1)) * 100).toFixed(2)}%`}
            {preset === 'cpm-calculator' && `CPM (Cost per 1,000): ${((mA / Math.max(1, mB)) * 1000).toFixed(2)}`}
            {preset === 'cpc-calculator' && `CPC: ${(mA / Math.max(1, mB)).toFixed(2)}`}
            {preset === 'salary-calculator' && `Monthly: ${(mA / 12).toFixed(2)} · Hourly: ${(mA / Math.max(1, mB || 2080)).toFixed(2)}`}
            {['revenue-calculator', 'commission-calculator', 'freelance-rate-calculator'].includes(preset) && `Net Computed: ${(mA - mB).toFixed(2)} · Effective Rate: ${(mA / Math.max(1, mB)).toFixed(2)}`}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
