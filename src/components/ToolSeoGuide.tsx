import React from 'react';
import { ShieldCheck, HelpCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import guidesRaw from '@/data/topToolSeoGuides.json';

interface SeoStep {
  title: string;
  detail: string;
}

interface SeoFaq {
  q: string;
  a: string;
}

interface SeoRelated {
  id: string;
  label: string;
}

interface ToolSeoGuideEntry {
  heading: string;
  howToSteps: SeoStep[];
  privacyHighlight: string;
  relatedTools: SeoRelated[];
  faqs: SeoFaq[];
}

const GUIDES = guidesRaw as Record<string, ToolSeoGuideEntry>;

interface ToolSeoGuideProps {
  toolId: string;
  onSelectTool: (toolId: string) => void;
}

export const ToolSeoGuide: React.FC<ToolSeoGuideProps> = ({ toolId, onSelectTool }) => {
  const guide = GUIDES[toolId];
  if (!guide) return null;

  return (
    <section
      aria-label={guide.heading}
      className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-14 mt-4 border-t border-slate-200/70 dark:border-slate-800 space-y-6"
    >
      {/* Heading + Privacy Badge */}
      <div className="space-y-2">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
          {guide.heading}
        </h2>
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 text-xs text-emerald-900 dark:text-emerald-200">
          <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed font-medium">{guide.privacyHighlight}</p>
        </div>
      </div>

      {/* 3-Step How-To Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {guide.howToSteps.map((step, idx) => (
          <div
            key={step.title}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-1.5"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-black flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                {step.title}
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {step.detail}
            </p>
          </div>
        ))}
      </div>

      {/* Frequently Asked Questions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle size={16} className="text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            Frequently Asked Questions
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {guide.faqs.map((faq) => (
            <details key={faq.q} className="group py-2.5 first:pt-1 last:pb-0">
              <summary className="list-none cursor-pointer flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400">
                <span>{faq.q}</span>
                <span className="text-slate-400 group-open:rotate-45 transition-transform text-base font-bold leading-none shrink-0">
                  +
                </span>
              </summary>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed pr-4">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </div>

      {/* Curated Related Tools */}
      {guide.relatedTools.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <CheckCircle2 size={13} className="text-indigo-500" />
            <span>Related Free Tools</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {guide.relatedTools.map((rt) => (
              <button
                key={rt.id}
                type="button"
                onClick={() => onSelectTool(rt.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/40 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <span>{rt.label}</span>
                <ArrowRight size={12} className="text-indigo-500" />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
