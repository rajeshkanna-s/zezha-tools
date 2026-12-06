import React from 'react';
import { Briefcase, ExternalLink, Sparkles, ArrowRight, FileText, PenTool } from 'lucide-react';

interface CareerPageProps {
    onNavigateSection?: (sectionId: string) => void;
    onSelectTool?: (toolId: string, sectionId?: string) => void;
}

export const CareerPage: React.FC<CareerPageProps> = ({ onSelectTool }) => {
    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 animate-fade-in">
            <div className="space-y-2 border-b border-slate-200 pb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
                    <Briefcase size={13} />
                    <span>Category · Career</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">Career</h1>
                <p className="text-xs sm:text-sm text-slate-500">
                    Opportunities and browser utilities to build your profile and advance your career.
                </p>
            </div>

            {/* Featured ZEZHA Career Platform Card */}
            <a
                href="https://zezhatalent.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 p-6 shadow-sm hover:shadow-md transition-all group no-underline"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-bold uppercase tracking-wider">
                            <Sparkles size={11} /> ZEZHA Ecosystem
                        </span>
                        <h2 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                            Zezha Talent
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
                            Build your developer &amp; tech profile on ZEZHA Technology&apos;s career platform — connect with startups, AI engineering teams, and talent opportunities without endless applications.
                        </p>
                    </div>
                    <div className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 group-hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors">
                        <span>Get started</span>
                        <ExternalLink size={13} />
                    </div>
                </div>
            </a>

            {/* Helpful Local Career Utilities inside Zezha Tools */}
            {onSelectTool && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <button
                        type="button"
                        onClick={() => onSelectTool('latex-editor', 'convertors')}
                        className="flex items-start gap-3 p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-left transition-all cursor-pointer group"
                    >
                        <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <FileText size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 flex items-center gap-1">
                                <span>CV / Résumé LaTeX Builder</span>
                                <ArrowRight size={12} />
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                                Open the one-page technical CV template in LaTeX Editor and export as PDF.
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectTool('signature-extractor', 'image-tools')}
                        className="flex items-start gap-3 p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-left transition-all cursor-pointer group"
                    >
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <PenTool size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 flex items-center gap-1">
                                <span>Signature Extractor &amp; PDF Sign</span>
                                <ArrowRight size={12} />
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                                Lift a clean transparent signature from paper for offer letters and forms.
                            </p>
                        </div>
                    </button>
                </div>
            )}
        </div>
    );
};
