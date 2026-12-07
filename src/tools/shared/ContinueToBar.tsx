import React from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';

export interface ContinueTarget {
  id: string;
  label: string;
  busy?: boolean;
  onClick: () => void;
}

export const ContinueToBar: React.FC<{
  label?: string;
  targets: ContinueTarget[];
  compact?: boolean;
  className?: string;
}> = ({ label = 'Continue to', targets, compact = false, className = '' }) => {
  if (targets.length === 0) return null;
  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        compact
          ? 'px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700'
          : 'px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/80 dark:from-indigo-950/40 dark:via-slate-900 dark:to-violet-950/30 border border-indigo-200/70 dark:border-indigo-900/60'
      } ${className}`}
    >
      <span className="text-[11px] font-extrabold uppercase tracking-wide text-indigo-700 dark:text-indigo-300 mr-1">
        {label}:
      </span>
      {targets.map((t) => (
        <button
          key={t.id}
          type="button"
          disabled={t.busy}
          onClick={t.onClick}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <span>{t.label}</span>
          {t.busy ? (
            <Loader2 size={11} className="animate-spin text-indigo-500" />
          ) : (
            <ArrowRight size={11} className="text-indigo-500" />
          )}
        </button>
      ))}
    </div>
  );
};
