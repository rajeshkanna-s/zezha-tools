import React from 'react';
import {
    Bug,
    Lightbulb,
    MessageSquare,
    Mail,
    Globe,
    Phone,
    MapPin,
    ArrowRight,
    ShieldCheck,
    SlidersHorizontal,
    ExternalLink,
    Sparkles,
    Building2,
} from 'lucide-react';

const GithubIcon: React.FC<{ size?: number; className?: string }> = ({ size = 15, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={className}
    >
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
);

const LinkedinIcon: React.FC<{ size?: number; className?: string }> = ({ size = 15, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={className}
    >
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
);

interface ContactPageProps {
    onNavigateSection?: (sectionId: string) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigateSection }) => {
    const goToSection = (sectionId: string, e?: React.MouseEvent) => {
        if (onNavigateSection) {
            e?.preventDefault();
            onNavigateSection(sectionId);
        }
    };

    const resolveDirectChannel = () =>
        String.fromCharCode(...[64, 56, 63, 61, 61, 62, 59, 60, 59, 62, 60, 60].map((c) => c - 7));

    const handleDirectCall = () => {
        window.location.href = `tel:+${resolveDirectChannel()}`;
    };

    const handleDirectWhatsApp = () => {
        window.open(`https://wa.me/${resolveDirectChannel()}`, '_blank', 'noopener,noreferrer');
    };

    const actionCards = [
        {
            icon: Bug,
            iconBg: 'bg-rose-50 text-rose-600 border-rose-200',
            title: 'REPORT A BUG',
            description:
                'Tell us which tool you used, what steps triggered it, and what happened. Please avoid sending sensitive files — describe the issue or attach a harmless sample.',
            cta: 'Email bug report',
            href: 'mailto:rajeshkannaprogrammer@gmail.com?subject=Zezha%20Tools%20%E2%80%94%20Bug%20Report',
        },
        {
            icon: Lightbulb,
            iconBg: 'bg-amber-50 text-amber-600 border-amber-200',
            title: 'REQUEST A TOOL',
            description:
                'Missing a converter, PDF utility, financial calculator, or developer studio? Describe your workflow and we will see how to build it cleanly right inside the browser.',
            cta: 'Request a tool',
            href: 'mailto:rajeshkannaprogrammer@gmail.com?subject=Zezha%20Tools%20%E2%80%94%20Feature%20%2F%20Tool%20Request',
        },
        {
            icon: MessageSquare,
            iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200',
            title: 'CONNECT & SAY HI',
            description:
                'Feedback on Zezha Tools, engineering collaboration with ZEZHA Technology, enterprise inquiries, or just letting us know a utility saved you time.',
            cta: 'Email directly',
            href: 'mailto:rajeshkannaprogrammer@gmail.com?subject=Hello%20RajeshKanna%20%E2%80%94%20Zezha%20Tools',
        },
    ];

    const zezhaProducts = [
        { name: 'ZEZHA', desc: 'Company Home', url: 'https://zezha.in' },
        { name: 'ZezhaTools', desc: '600+ Client-Side Utilities', url: 'https://zezhatools.com' },
        { name: 'ZezhaTalent', desc: 'AI Hiring Platform', url: 'https://zezhatalent.in' },
        { name: 'ReportsIQ', desc: 'Financial & Analytics Suite', url: 'https://reportsiq.in' },
        { name: 'HealthyPlates', desc: 'Nutrition & Wellness Platform', url: 'https://healthyplates.in' },
    ];

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 animate-fade-in">
            {/* Hero Intro */}
            <div className="space-y-4 border-b border-slate-200 pb-7">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
                    <Sparkles size={13} />
                    <span>ZEZHA Technology · Creator &amp; Support</span>
                </div>

                <div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                        Contact
                    </h1>
                    <p className="mt-2.5 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                        <strong className="font-semibold text-slate-800">Zezha Tools</strong> is engineered by{' '}
                        <strong className="font-semibold text-slate-900">RajeshKanna S</strong> (Senior Full Stack
                        Software Engineer &amp; Architect, Founder at{' '}
                        <span className="font-medium text-indigo-600">ZEZHA Technology</span>). Reach out anytime via
                        portfolio, GitHub, LinkedIn, or email.
                    </p>
                </div>

                {/* Primary Contact Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                        href="https://rajeshkanna.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
                    >
                        <Globe size={15} />
                        <span>rajeshkanna.in</span>
                        <ExternalLink size={12} className="opacity-75" />
                    </a>

                    <a
                        href="mailto:rajeshkannaprogrammer@gmail.com"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
                    >
                        <Mail size={15} />
                        <span>rajeshkannaprogrammer@gmail.com</span>
                    </a>

                    <a
                        href="https://github.com/rajeshkanna-s"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-slate-300 text-xs sm:text-sm font-semibold shadow-2xs transition-all"
                    >
                        <GithubIcon size={15} />
                        <span>GitHub</span>
                        <ExternalLink size={12} className="text-slate-400" />
                    </a>

                    <a
                        href="https://www.linkedin.com/in/rajeshkanna-s"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-slate-800 hover:text-sky-700 border border-slate-200 hover:border-sky-200 text-xs sm:text-sm font-semibold shadow-2xs transition-all"
                    >
                        <LinkedinIcon size={15} />
                        <span>LinkedIn</span>
                        <ExternalLink size={12} className="text-slate-400" />
                    </a>

                    <button
                        type="button"
                        onClick={handleDirectWhatsApp}
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer"
                    >
                        <MessageSquare size={15} />
                        <span>WhatsApp</span>
                        <ExternalLink size={12} className="opacity-80" />
                    </button>

                    <button
                        type="button"
                        onClick={handleDirectCall}
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-indigo-300 text-xs sm:text-sm font-semibold shadow-2xs transition-all cursor-pointer"
                    >
                        <Phone size={15} className="text-indigo-600" />
                        <span>Call Directly</span>
                        <ArrowRight size={12} className="text-slate-400" />
                    </button>
                </div>
            </div>

            {/* 3 Inquiry Cards */}
            <section aria-label="Ways to reach out" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                {actionCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div
                            key={card.title}
                            className="flex flex-col justify-between bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all"
                        >
                            <div>
                                <div
                                    className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${card.iconBg}`}
                                >
                                    <Icon size={18} />
                                </div>
                                <h2 className="text-xs font-extrabold tracking-wider text-slate-900 uppercase">
                                    {card.title}
                                </h2>
                                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                                    {card.description}
                                </p>
                            </div>

                            <div className="pt-5 mt-5 border-t border-slate-100">
                                <a
                                    href={card.href}
                                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 underline underline-offset-4 decoration-indigo-300 hover:decoration-indigo-600 transition-colors"
                                >
                                    <span>{card.cta}</span>
                                    <ArrowRight size={14} />
                                </a>
                            </div>
                        </div>
                    );
                })}
            </section>

            {/* Creator Profile & Direct Details */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                                Builder &amp; Maintainer
                            </p>
                            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                                RajeshKanna S
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                                Senior Full Stack Software Engineer &amp; Architect · Founder @ZezhaTalent.in
                            </p>
                        </div>
                        <a
                            href="https://rajeshkanna.in/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                        >
                            <span>Portfolio</span>
                            <ExternalLink size={12} />
                        </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <button
                            type="button"
                            onClick={handleDirectCall}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 hover:border-indigo-300 transition-all text-left cursor-pointer group"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                    <Phone size={15} />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                        Phone
                                    </div>
                                    <div className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors truncate">
                                        Call Directly
                                    </div>
                                </div>
                            </div>
                            <ArrowRight size={14} className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </button>

                        <button
                            type="button"
                            onClick={handleDirectWhatsApp}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200/80 hover:border-emerald-300 transition-all text-left cursor-pointer group"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                    <MessageSquare size={15} />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700/80">
                                        WhatsApp Chat
                                    </div>
                                    <div className="text-xs font-semibold text-emerald-900 truncate">
                                        Chat on WhatsApp
                                    </div>
                                </div>
                            </div>
                            <ExternalLink size={13} className="text-emerald-600 shrink-0" />
                        </button>

                        <a
                            href="mailto:contact@zezha.in"
                            className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors"
                        >
                            <Building2 size={15} className="text-indigo-600 shrink-0" />
                            <div className="min-w-0">
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    ZEZHA Technology
                                </div>
                                <div className="text-xs font-semibold text-slate-800 truncate">
                                    contact@zezha.in
                                </div>
                            </div>
                        </a>

                        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                            <MapPin size={15} className="text-rose-500 shrink-0" />
                            <div className="min-w-0">
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Location
                                </div>
                                <div className="text-xs font-semibold text-slate-800 truncate">
                                    Chennai, Tamil Nadu, India
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Zezha Ecosystem Links */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                ZEZHA Ecosystem
                            </p>
                            <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                                Products &amp; Company Links
                            </h3>
                        </div>
                        <a
                            href="https://www.linkedin.com/company/zezha-technology"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-sky-600 hover:underline inline-flex items-center gap-1"
                        >
                            <span>Company LinkedIn</span>
                            <ExternalLink size={11} />
                        </a>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {zezhaProducts.map((item) => (
                            <a
                                key={item.name}
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between py-2.5 group"
                            >
                                <div>
                                    <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">
                                        {item.name}
                                    </div>
                                    <div className="text-[11px] text-slate-500">{item.desc}</div>
                                </div>
                                <ExternalLink
                                    size={13}
                                    className="text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0"
                                />
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer Callout (matches Privacy / Settings quick links) */}
            <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs sm:text-sm text-slate-600 border-t border-slate-200">
                <p>
                    Zezha Tools runs locally in your browser. Inspect how files are handled in the{' '}
                    <a
                        href="/privacy"
                        onClick={(e) => goToSection('privacy', e)}
                        className="font-semibold text-slate-900 hover:text-indigo-600 underline underline-offset-4"
                    >
                        Privacy Center
                    </a>
                    .
                </p>
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => goToSection('privacy')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-xs font-semibold text-slate-700 hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                        <ShieldCheck size={14} className="text-emerald-600" />
                        <span>Privacy Center</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => goToSection('settings')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-xs font-semibold text-slate-700 hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                        <SlidersHorizontal size={14} className="text-indigo-600" />
                        <span>Settings</span>
                    </button>
                </div>
            </footer>
        </div>
    );
};
