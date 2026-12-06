import React from 'react';
import {
    ShieldCheck,
    Cpu,
    Wifi,
    HardDrive,
    Trash2,
    Lock,
    SlidersHorizontal,
    Mail,
    ArrowRight,
    FileCheck2,
    EyeOff,
} from 'lucide-react';

interface PrivacyCenterPageProps {
    onNavigateSection?: (sectionId: string) => void;
}

export const PrivacyCenterPage: React.FC<PrivacyCenterPageProps> = ({ onNavigateSection }) => {
    const goToSection = (sectionId: string, e?: React.MouseEvent) => {
        if (onNavigateSection) {
            e?.preventDefault();
            onNavigateSection(sectionId);
        }
    };

    const sections = [
        {
            icon: Cpu,
            heading: 'WHAT HAPPENS TO YOUR FILES',
            paragraphs: [
                'When you open a document, image, audio track, or video in Zezha Tools, the browser grants this page read access only to the file you selected. Tools read it into local memory as an ArrayBuffer or Blob and process it directly on your device using JavaScript, WebAssembly (PDF.js, pdf-lib, FFmpeg.wasm), HTML5 Canvas, Web Audio, Web Crypto, and Web Workers.',
                'Outputs are generated as local Blobs inside the browser and saved through your standard device download mechanism. Core file-processing tools never require uploading private documents to any server.',
                'Heavy operations (image resizing & filters, CSV parsing, ZIP bundling, PDF merging/splitting, waveform rendering, and pattern matching) run locally in your tab or background Web Workers so the UI remains fast and responsive.',
            ],
        },
        {
            icon: Wifi,
            heading: 'WHAT THE NETWORK IS USED FOR',
            paragraphs: [
                'Normal page loads fetch the static application bundle, styles, fonts, and client-side WebAssembly modules from Zezha Tools hosting. Once cached by our Progressive Web App (PWA) Service Worker, tools continue working smoothly offline.',
                'To stop untrusted files from making background requests, uploaded markup is sanitized locally: SVG inputs are cleaned and Markdown/HTML previews strip unsafe scripts by default.',
                'Optional external features only run when you explicitly invoke them — for example, fetching a remote media URL inside Get Img/Video or connecting your Google account in Settings -> Google Drive Cloud Sync.',
            ],
        },
        {
            icon: HardDrive,
            heading: 'WHAT IS STORED IN THIS BROWSER',
            paragraphs: [
                'Zezha Tools stores preferences locally using browser localStorage and IndexedDB: selected theme (Light, Dark, or System), text size, compact sidebar toggle, sidebar collapse state, favorite tools, recently used tool history, and recent file metadata (file name, size, timestamp, and optional small thumbnail).',
                'Optionally saving copies of recent files (up to 25 MB per file in IndexedDB so you can reopen files in one click) is OFF by default and only enabled if you explicitly turn it on inside Settings.',
                'There are no mandatory user accounts, no third-party advertising pixels, and no hidden cross-site tracking profiles.',
            ],
        },
        {
            icon: Lock,
            heading: 'SECURITY & CLIENT-SIDE CRYPTOGRAPHY',
            paragraphs: [
                'Password generators, hash calculators (SHA-256 / SHA-512), UUID generators, HMAC signers, and AES encryption helpers rely on your browser’s built-in Web Crypto API (crypto.subtle and crypto.getRandomValues). Keys and plaintext values remain inside your browser session.',
            ],
        },
        {
            icon: Trash2,
            heading: 'YOUR CONTROLS & DATA ERASURE',
            paragraphs: [
                'You control every byte stored by Zezha Tools. Inside Settings you can toggle Recent Files off, disable IndexedDB file copies, clear recent file records, clear recently used tool history, export a JSON backup, or permanently erase 100% of localStorage + IndexedDB data in a single click.',
            ],
        },
    ];

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 animate-fade-in">
            {/* Dark High-Contrast Privacy Hero Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-10 shadow-lg border border-slate-800">
                <div
                    className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl"
                    aria-hidden="true"
                />
                <div
                    className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-sky-500/15 blur-3xl"
                    aria-hidden="true"
                />

                <div className="relative z-10 max-w-2xl space-y-4">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Privacy Center · Zezha Tools by ZEZHA Technology</span>
                    </div>

                    <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08] uppercase">
                        YOUR FILES
                        <br />
                        STAY{' '}
                        <span className="inline-block px-2.5 py-0.5 rounded-lg bg-sky-300 text-slate-950 font-black">
                            HERE.
                        </span>
                    </h1>

                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                        Your files are processed inside this browser. Nothing is uploaded for core processing,
                        no account is required, and anything saved locally in your browser can be inspected or
                        erased by you at any time.
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/10">
                            <ShieldCheck size={13} className="text-emerald-400" />
                            <span>Zero Server File Storage</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/10">
                            <FileCheck2 size={13} className="text-sky-300" />
                            <span>Client-Side Wasm &amp; Canvas</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/10">
                            <EyeOff size={13} className="text-indigo-300" />
                            <span>No Mandatory Sign-In</span>
                        </span>
                    </div>
                </div>
            </section>

            {/* Privacy Breakdown Rows */}
            <section aria-label="Privacy architecture details" className="divide-y divide-slate-200 bg-white rounded-2xl border border-slate-200 px-5 sm:px-8">
                {sections.map((section) => {
                    const Icon = section.icon;
                    return (
                        <div
                            key={section.heading}
                            className="py-6 sm:py-7 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 md:gap-8"
                        >
                            <div className="flex md:flex-col items-center md:items-start gap-2.5">
                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0">
                                    <Icon size={16} />
                                </span>
                                <h2 className="text-xs font-extrabold tracking-wider uppercase text-slate-900 leading-snug">
                                    {section.heading}
                                </h2>
                            </div>

                            <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                                {section.paragraphs.map((text, idx) => (
                                    <p key={idx}>{text}</p>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </section>

            {/* Action Bar */}
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-5">
                <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900">
                        Manage Local Data or Ask a Privacy Question
                    </h3>
                    <p className="text-xs text-slate-500">
                        Maintained by RajeshKanna S · ZEZHA Technology (Chennai, India).
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <a
                        href="/settings"
                        onClick={(e) => goToSection('settings', e)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
                    >
                        <SlidersHorizontal size={14} />
                        <span>Manage Data in Settings</span>
                        <ArrowRight size={13} />
                    </a>
                    <a
                        href="/contact"
                        onClick={(e) => goToSection('contact', e)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors"
                    >
                        <Mail size={14} className="text-indigo-600" />
                        <span>Contact RajeshKanna S</span>
                    </a>
                </div>
            </section>
        </div>
    );
};
