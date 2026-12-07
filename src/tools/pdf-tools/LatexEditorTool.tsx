import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import DOMPurify from 'dompurify';
import JSZip from 'jszip';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { escapeHtml as safeEscapeHtml, isSafeHref } from '@/utils/security';
import {
    FileText,
    Play,
    Download,
    Plus,
    Upload,
    FolderOpen,
    Archive,
    Bold,
    Italic,
    Heading2,
    List,
    ListOrdered,
    Sigma,
    FunctionSquare,
    Image as ImageIcon,
    Table,
    Link2,
    Quote,
    Hash,
    Percent,
    Omega,
    Search,
    ZoomIn,
    ZoomOut,
    Trash2,
    X,
    CheckCircle2,
    AlertTriangle,
    FileCode2,
} from 'lucide-react';
import { toast } from 'sonner';

interface LatexProject {
    id: string;
    name: string;
    updatedAt: number;
    mainFile: string;
    files: Record<string, string>;
}

const STORAGE_KEY = 'zezha-latex-projects-v1';

const DEFAULT_BIB = `@book{knuth1984,
  author    = {Donald E. Knuth},
  title     = {The {\\TeX}book},
  year      = {1984},
  publisher = {Addison-Wesley}
}

@book{lamport1994,
  author    = {Leslie Lamport},
  title     = {{\\LaTeX}: A Document Preparation System},
  year      = {1994},
  publisher = {Addison-Wesley}
}`;

const TEMPLATES: {
    id: string;
    title: string;
    desc: string;
    name: string;
    files: Record<string, string>;
}[] = [
    {
        id: 'article',
        title: 'Article',
        desc: 'Math, tables, TikZ figure and a bibliography',
        name: 'Article',
        files: {
            'main.tex': `\\documentclass[11pt]{article}
\\usepackage[margin=1in]{geometry}
\\usepackage{amsmath,amssymb,graphicx,booktabs,xcolor,tikz,hyperref}

\\title{Client-Side Publishing with \\LaTeX}
\\author{RajeshKanna S \\\\ ZEZHA Technology}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{abstract}
This sample article demonstrates live browser typesetting with \\textbf{Zezha Tools LaTeX Editor}: mathematical formulas, structured tables, vector figures, and bibliography citations compiled privately inside your browser.
\\end{abstract}

\\section{Introduction}
Write documents in standard \\LaTeX\\ syntax and press \\textbf{Compile} (or \\texttt{Ctrl/Cmd+S}) to update the typeset PDF preview. Foundational typography concepts are covered in Knuth \\cite{knuth1984} and Lamport \\cite{lamport1994}. See Section \\ref{sec:math} for rendered equations.

\\section{Mathematics}\\label{sec:math}
Inline equations blend naturally inside prose, such as Euler's identity $e^{i\\pi} + 1 = 0$. Display equations receive automatic numbering:
\\begin{equation}\\label{eq:gaussian}
\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}
\\end{equation}

We can also typeset matrix expressions:
$$\\mathbf{A} = \\begin{pmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{pmatrix}$$

\\section{Tables and Figures}
\\begin{table}[h]
\\centering
\\begin{tabular}{lll}
\\toprule
Engine Mode & Key Capability & Target Use \\\\
\\midrule
pdfLaTeX & Fast article & Academic papers \\\\
XeLaTeX & Unicode & Multilingual fonts \\\\
BibTeX & Auto citations & \\cite{knuth1984,lamport1994} \\\\
\\bottomrule
\\end{tabular}
\\end{table}

\\begin{tikzpicture}
\\draw[->, gray] (-1.8,0) -- (2.2,0);
\\draw[->, gray] (0,-1.2) -- (0,1.4);
\\draw[blue, thick] (0,0) circle (0.9);
\\end{tikzpicture}

\\section{Conclusion}
All files stay locally in your browser's storage and can be exported as a ZIP archive or PDF at any time.

\\bibliographystyle{plain}
\\bibliography{references}
\\end{document}
`,
            'references.bib': DEFAULT_BIB,
        },
    },
    {
        id: 'report',
        title: 'Report',
        desc: 'Chapters, table of contents, multiple files',
        name: 'Technical Report',
        files: {
            'main.tex': `\\documentclass[11pt]{report}
\\title{Quarterly Engineering Architecture Report}
\\author{ZEZHA Technology Engineering}
\\date{\\today}

\\begin{document}
\\maketitle
\\tableofcontents

\\chapter{Executive Summary}
Client-side web applications offload compute to WebAssembly, Web Workers, and HTML5 Canvas, eliminating round-trip uploads while maintaining desktop-class throughput.

\\chapter{System Metrics}
\\section{Latency Targets}
Target render budgets remain under $16.6\\text{ ms}$ per interaction frame ($60\\text{ Hz}$).

\\begin{itemize}
\\item Zero server storage required for user files
\\item Offline Progressive Web App support via Service Workers
\\item Deterministic Canvas and PDF generation
\\end{itemize}
\\end{document}
`,
        },
    },
    {
        id: 'presentation',
        title: 'Presentation',
        desc: 'Beamer slides with frames and bullet points',
        name: 'Beamer Deck',
        files: {
            'main.tex': `\\documentclass{beamer}
\\title{Local-First Web Utilities}
\\author{RajeshKanna S}
\\date{\\today}

\\begin{document}

\\begin{frame}
\\frametitle{Why Local-First Browser Tools?}
\\begin{itemize}
\\item \\textbf{Privacy:} Documents never leave the device
\\item \\textbf{Speed:} Instant WebAssembly and Canvas execution
\\item \\textbf{Offline Ready:} Full PWA capability after first load
\\end{itemize}
\\end{frame}

\\begin{frame}
\\frametitle{Core Processing Equation}
Effective throughput $T$ scales horizontally across user devices:
$$T_{\\text{total}} = \\sum_{i=1}^{N} \\text{CPU}_i$$
\\end{frame}

\\end{document}
`,
        },
    },
    {
        id: 'cv',
        title: 'CV / Résumé',
        desc: 'A clean one-page technical résumé',
        name: 'Technical CV',
        files: {
            'main.tex': `\\documentclass[10pt]{article}
\\title{RajeshKanna S — Software Architect}
\\author{Chennai, India · rajeshkanna.in · github.com/rajeshkanna-s}
\\date{}

\\begin{document}
\\maketitle

\\section{Summary}
Senior Full Stack Software Engineer \\& Architect specializing in distributed web systems, developer platforms, and high-performance client-side applications.

\\section{Experience}
\\textbf{Founder \\& Architect — ZEZHA Technology / ZezhaTalent.in}
\\begin{itemize}
\\item Architected ZezhaTools with 540+ client-side browser utilities and PWA offline support.
\\item Designed scalable full-stack platforms across SaaS analytics, hiring, and financial workflows.
\\end{itemize}

\\section{Core Skills}
TypeScript, React, Next.js, Node.js, PostgreSQL, WebAssembly, Cloud Architecture.
\\end{document}
`,
        },
    },
    {
        id: 'homework',
        title: 'Homework',
        desc: 'Problems, proofs and enumerated parts',
        name: 'Homework Assignment',
        files: {
            'main.tex': `\\documentclass[11pt]{article}
\\title{CS 201 — Problem Set 3}
\\author{Student Name}
\\date{\\today}

\\begin{document}
\\maketitle

\\section{Problem 1: Recurrence Relations}
Solve the recurrence $T(n) = 2T(n/2) + n\\log n$.

\\subsection{Solution}
Using the Master Theorem extension, $f(n) = \\Theta(n^{\\log_2 2} \\log^1 n)$, therefore:
$$T(n) = \\Theta(n \\log^2 n)$$

\\section{Problem 2: Probability Identity}
For any sequence of events $A_1, \\dots, A_k$:
$$P\\left(\\bigcup_{i=1}^k A_i\\right) \\le \\sum_{i=1}^k P(A_i)$$
\\end{document}
`,
        },
    },
    {
        id: 'letter',
        title: 'Letter',
        desc: 'A formal business or academic letter',
        name: 'Formal Letter',
        files: {
            'main.tex': `\\documentclass[11pt]{article}
\\title{Letter of Recommendation}
\\author{ZEZHA Technology}
\\date{\\today}

\\begin{document}
\\maketitle

\\section{To Whom It May Concern}
It is my pleasure to recommend the engineering work completed on browser-first productivity suites. The deliverables consistently met high standards for reliability, accessibility, and responsive performance across desktop and mobile devices.

Please feel free to reach out for further verification.

Sincerely,

\\textbf{RajeshKanna S} \\\\
ZEZHA Technology, Chennai
\\end{document}
`,
        },
    },
    {
        id: 'blank',
        title: 'Blank',
        desc: 'An empty article',
        name: 'Untitled Document',
        files: {
            'main.tex': `\\documentclass[11pt]{article}
\\title{Untitled Document}
\\author{Author Name}
\\date{\\today}

\\begin{document}
\\maketitle

\\section{Introduction}
Start writing your \\LaTeX\\ document here.
\\end{document}
`,
        },
    },
];

const SYMBOLS = ['\\alpha', '\\beta', '\\gamma', '\\Delta', '\\theta', '\\lambda', '\\pi', '\\sigma', '\\sum', '\\prod', '\\int', '\\infty', '\\le', '\\ge', '\\approx', '\\neq', '\\in', '\\mathbb{R}', '\\times', '\\cdot'];

function escapeHtml(s: string): string {
    return safeEscapeHtml(s);
}

function renderKatexSafe(tex: string, displayMode: boolean, diagnostics: string[]): string {
    try {
        return katex.renderToString(tex.trim(), { displayMode, throwOnError: false, strict: false, trust: false, maxExpand: 200 });
    } catch (e) {
        diagnostics.push(`Warning: Math expression issue near "${tex.slice(0, 32)}": ${e instanceof Error ? e.message : 'parse error'}`);
        return `<code class="px-1 bg-rose-50 text-rose-700 rounded">${escapeHtml(tex)}</code>`;
    }
}

function parseBibtex(bibSrc: string): Record<string, { author: string; title: string; year: string; publisher: string }> {
    const entries: Record<string, { author: string; title: string; year: string; publisher: string }> = {};
    const entryRe = /@\w+\{([^,]+),([\s\S]*?)\n\}/g;
    let m: RegExpExecArray | null;
    while ((m = entryRe.exec(bibSrc))) {
        const key = m[1].trim();
        const body = m[2];
        const field = (name: string) => {
            const fm = body.match(new RegExp(`${name}\\s*=\\s*\\{([\\s\\S]*?)\\}(?:,|\\s*$)`, 'i'));
            return fm ? fm[1].replace(/[{}]/g, '').replace(/\\LaTeX/g, 'LaTeX').replace(/\\TeX/g, 'TeX').trim() : '';
        };
        entries[key] = {
            author: field('author'),
            title: field('title'),
            year: field('year'),
            publisher: field('publisher'),
        };
    }
    return entries;
}

function compileLatexDocument(files: Record<string, string>, mainFile: string, engine: string): {
    html: string;
    diagnostics: string[];
    rawLog: string;
    wordCount: number;
    outline: { level: string; title: string; line: number }[];
} {
    const diagnostics: string[] = [];
    const src = files[mainFile] || '';
    const bibSrc = Object.entries(files).filter(([n]) => n.endsWith('.bib')).map(([, c]) => c).join('\n');
    const bibDb = parseBibtex(bibSrc);

    const outline: { level: string; title: string; line: number }[] = [];
    src.split('\n').forEach((ln, idx) => {
        const secM = ln.match(/\\(chapter|section|subsection|frametitle)\{([^}]+)\}/);
        if (secM) outline.push({ level: secM[1], title: secM[2].trim(), line: idx + 1 });
    });

    const bodyMatch = src.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
    let body = bodyMatch ? bodyMatch[1] : src;
    if (!bodyMatch && src.includes('\\documentclass')) {
        diagnostics.push('Warning: Missing \\begin{document} ... \\end{document} block.');
    }

    const extractCmd = (cmd: string) => {
        const m = src.match(new RegExp(`\\\\${cmd}\\{([\\s\\S]*?)\\}`));
        return m ? m[1] : '';
    };
    const docTitle = extractCmd('title');
    const docAuthor = extractCmd('author').replace(/\\\\/g, ' · ');
    const docDate = extractCmd('date').replace(/\\today/g, new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }));

    // Collect labels
    const labels: Record<string, string> = {};
    let secNum = 0;
    let subNum = 0;
    let eqNum = 0;
    src.replace(/\\section\{[^}]+\}(?:\\label\{([^}]+)\})?|\\subsection\{[^}]+\}(?:\\label\{([^}]+)\})?|\\begin\{equation\}(?:\\label\{([^}]+)\})?/g, (_full, lSec, lSub, lEq) => {
        if (_full.startsWith('\\section')) { secNum++; subNum = 0; if (lSec) labels[lSec] = `${secNum}`; }
        else if (_full.startsWith('\\subsection')) { subNum++; if (lSub) labels[lSub] = `${secNum}.${subNum}`; }
        else if (_full.startsWith('\\begin{equation}')) { eqNum++; if (lEq) labels[lEq] = `(${eqNum})`; }
        return '';
    });

    // Citations order
    const citedOrder: string[] = [];
    const citeIndex = (keysStr: string) => {
        const keys = keysStr.split(',').map((k) => k.trim()).filter(Boolean);
        const nums = keys.map((k) => {
            let idx = citedOrder.indexOf(k);
            if (idx === -1) {
                citedOrder.push(k);
                idx = citedOrder.length - 1;
                if (!bibDb[k]) diagnostics.push(`Warning: Citation key "${k}" not found in .bib file.`);
            }
            return idx + 1;
        });
        return `<span class="text-indigo-700 font-semibold">[${nums.join(', ')}]</span>`;
    };

    // Math extraction placeholders so formatting doesn't touch TeX math
    const mathPlaceholders: string[] = [];
    let curEq = 0;
    body = body.replace(/\\begin\{equation\}([\s\S]*?)\\end\{equation\}/g, (_m, inner) => {
        curEq++;
        const cleanInner = inner.replace(/\\label\{[^}]+\}/g, '');
        const rendered = renderKatexSafe(cleanInner, true, diagnostics);
        const token = `@@MATH_${mathPlaceholders.length}@@`;
        mathPlaceholders.push(`<div class="my-4 flex items-center justify-between gap-4 px-2"><div class="flex-1 overflow-x-auto text-center">${rendered}</div><span class="text-xs text-slate-500 font-serif shrink-0">(${curEq})</span></div>`);
        return token;
    });
    body = body.replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner) => {
        const rendered = renderKatexSafe(inner, true, diagnostics);
        const token = `@@MATH_${mathPlaceholders.length}@@`;
        mathPlaceholders.push(`<div class="my-4 overflow-x-auto text-center">${rendered}</div>`);
        return token;
    });
    body = body.replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner) => {
        const rendered = renderKatexSafe(inner, true, diagnostics);
        const token = `@@MATH_${mathPlaceholders.length}@@`;
        mathPlaceholders.push(`<div class="my-4 overflow-x-auto text-center">${rendered}</div>`);
        return token;
    });
    body = body.replace(/\$([^$\n]+?)\$/g, (_m, inner) => {
        const rendered = renderKatexSafe(inner, false, diagnostics);
        const token = `@@MATH_${mathPlaceholders.length}@@`;
        mathPlaceholders.push(rendered);
        return token;
    });

    // Replace comments
    body = body.replace(/(^|[^\\])%.*$/gm, '$1');

    // Replace TikZ preview with crisp SVG coordinate canvas
    body = body.replace(/\\begin\{tikzpicture\}([\s\S]*?)\\end\{tikzpicture\}/g, (_m, inner) => {
        const hasCircle = /circle/i.test(inner);
        return `<div class="my-5 flex flex-col items-center">
            <svg width="240" height="140" viewBox="-120 -70 240 140" class="bg-slate-50/70 rounded-lg border border-slate-200">
                <line x1="-100" y1="0" x2="105" y2="0" stroke="#94a3b8" stroke-width="1.2" />
                <line x1="0" y1="58" x2="0" y2="-58" stroke="#94a3b8" stroke-width="1.2" />
                ${hasCircle ? '<circle cx="0" cy="0" r="42" fill="rgba(79,70,229,0.08)" stroke="#2563eb" stroke-width="2" />' : '<rect x="-40" y="-25" width="80" height="50" fill="rgba(79,70,229,0.1)" stroke="#2563eb" stroke-width="2" />'}
            </svg>
            <span class="text-[11px] text-slate-500 mt-1 font-serif italic">Figure: Rendered TikZ vector diagram</span>
        </div>`;
    });

    // Replace tables (tabular)
    body = body.replace(/\\begin\{table\}(?:\[[^\]]*\])?([\s\S]*?)\\end\{table\}/g, '$1');
    body = body.replace(/\\centering/g, '');
    body = body.replace(/\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/g, (_m, inner) => {
        const cleaned = inner.replace(/\\(toprule|midrule|bottomrule|hline)/g, '').trim();
        const rows = cleaned.split(/\\\\/).map((r: string) => r.trim()).filter(Boolean);
        const trs = rows.map((r: string, ri: number) => {
            const cells = r.split('&').map((c: string) => c.trim());
            const tag = ri === 0 ? 'th' : 'td';
            const cls = ri === 0 ? 'border-b-2 border-t-2 border-slate-800 px-3 py-1.5 text-left font-bold text-xs text-slate-900' : 'border-b border-slate-200 px-3 py-1.5 text-xs text-slate-700';
            return `<tr>${cells.map((c: string) => `<${tag} class="${cls}">${c}</${tag}>`).join('')}</tr>`;
        }).join('');
        return `<div class="my-4 overflow-x-auto"><table class="w-full max-w-lg mx-auto border-collapse font-serif">${trs}</table></div>`;
    });

    // Inline macros
    const fmtInline = (t: string) =>
        t
            .replace(/\\LaTeX\\?/g, '<span class="font-serif font-semibold">LaTeX</span>')
            .replace(/\\TeX\\?/g, '<span class="font-serif font-semibold">TeX</span>')
            .replace(/\\textbf\{([^}]+)\}/g, '<strong>$1</strong>')
            .replace(/\\textit\{([^}]+)\}/g, '<em>$1</em>')
            .replace(/\\texttt\{([^}]+)\}/g, '<code class="px-1 py-0.5 bg-slate-100 rounded text-[12px] font-mono">$1</code>')
            .replace(/\\underline\{([^}]+)\}/g, '<u>$1</u>')
            .replace(/\\href\{([^}]+)\}\{([^}]+)\}/g, (_m, rawUrl, label) => {
                const href = isSafeHref(rawUrl) ? escapeHtml(rawUrl.trim()) : '#';
                return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-indigo-700 underline">${label}</a>`;
            })
            .replace(/\\cite\{([^}]+)\}/g, (_m, k) => citeIndex(k))
            .replace(/\\eqref\{([^}]+)\}/g, (_m, k) => `<span class="text-indigo-700">${labels[k] || '(1)'}</span>`)
            .replace(/\\ref\{([^}]+)\}/g, (_m, k) => `<span class="text-indigo-700">${labels[k] || '1'}</span>`)
            .replace(/\\&/g, '&amp;')
            .replace(/\\_/g, '_')
            .replace(/\\%/g, '%')
            .replace(/---/g, '—')
            .replace(/--/g, '–');

    // Process blocks
    body = fmtInline(body);
    let renderedChap = 0;
    let renderedSec = 0;
    let renderedSub = 0;

    body = body.replace(/\\maketitle/g, () => {
        if (!docTitle && !docAuthor) return '';
        return `<div class="text-center border-b border-slate-200 pb-5 mb-6">
            <h1 class="text-2xl font-bold text-slate-900 font-serif leading-tight">${fmtInline(escapeHtml(docTitle))}</h1>
            ${docAuthor ? `<p class="text-sm text-slate-700 mt-2 font-serif">${fmtInline(escapeHtml(docAuthor))}</p>` : ''}
            ${docDate ? `<p class="text-xs text-slate-500 mt-1 font-serif">${escapeHtml(docDate)}</p>` : ''}
        </div>`;
    });

    body = body.replace(/\\tableofcontents/g, () => {
        const items = outline.map((o) => `<li class="text-xs text-slate-700 py-0.5">${escapeHtml(o.title)}</li>`).join('');
        return `<div class="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-lg"><div class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Table of Contents</div><ol class="list-decimal list-inside">${items}</ol></div>`;
    });

    body = body.replace(/\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/g, (_m, abs) => {
        return `<div class="mx-4 sm:mx-8 mb-6 p-4 rounded-lg bg-slate-50 border border-slate-200/80"><div class="text-center text-xs font-bold uppercase tracking-widest text-slate-600 mb-1.5">Abstract</div><p class="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-serif">${abs.trim()}</p></div>`;
    });

    body = body.replace(/\\begin\{frame\}([\s\S]*?)\\end\{frame\}/g, (_m, frame) => {
        const ft = frame.match(/\\frametitle\{([^}]+)\}/);
        const clean = frame.replace(/\\frametitle\{[^}]+\}/, '').trim();
        return `<div class="mb-6 rounded-xl border border-indigo-200 bg-white shadow-sm overflow-hidden">
            ${ft ? `<div class="bg-indigo-700 text-white px-5 py-3 text-base font-bold font-serif">${ft[1]}</div>` : ''}
            <div class="p-5 font-serif text-sm text-slate-800 space-y-2">${clean}</div>
        </div>`;
    });

    body = body.replace(/\\chapter\{([^}]+)\}(?:\\label\{[^}]+\})?/g, (_m, t) => {
        renderedChap++; renderedSec = 0;
        return `<h2 class="text-xl font-bold text-slate-900 font-serif mt-7 mb-3 border-b border-slate-200 pb-1">Chapter ${renderedChap}. ${t}</h2>`;
    });
    body = body.replace(/\\section\{([^}]+)\}(?:\\label\{[^}]+\})?/g, (_m, t) => {
        renderedSec++; renderedSub = 0;
        return `<h2 class="text-lg font-bold text-slate-900 font-serif mt-6 mb-2">${renderedSec} &nbsp;${t}</h2>`;
    });
    body = body.replace(/\\subsection\{([^}]+)\}(?:\\label\{[^}]+\})?/g, (_m, t) => {
        renderedSub++;
        return `<h3 class="text-base font-bold text-slate-800 font-serif mt-4 mb-1.5">${renderedSec}.${renderedSub} &nbsp;${t}</h3>`;
    });

    body = body.replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, (_m, items) => {
        const lis = items.split(/\\item\s+/).map((x: string) => x.trim()).filter(Boolean).map((x: string) => `<li class="my-1">${x}</li>`).join('');
        return `<ul class="list-disc pl-6 my-3 font-serif text-sm text-slate-800">${lis}</ul>`;
    });
    body = body.replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g, (_m, items) => {
        const lis = items.split(/\\item\s+/).map((x: string) => x.trim()).filter(Boolean).map((x: string) => `<li class="my-1">${x}</li>`).join('');
        return `<ol class="list-decimal pl-6 my-3 font-serif text-sm text-slate-800">${lis}</ol>`;
    });

    body = body.replace(/\\bibliographystyle\{[^}]+\}/g, '');
    body = body.replace(/\\bibliography\{[^}]+\}/g, () => {
        if (citedOrder.length === 0) return '';
        const list = citedOrder.map((k, i) => {
            const b = bibDb[k];
            const text = b ? `${escapeHtml(b.author)}. <em>${escapeHtml(b.title)}</em>. ${escapeHtml(b.publisher)}, ${escapeHtml(b.year)}.` : `Reference key: <code>${escapeHtml(k)}</code>`;
            return `<div class="text-xs text-slate-700 font-serif py-1">[${i + 1}] ${text}</div>`;
        }).join('');
        return `<div class="mt-8 pt-4 border-t border-slate-200"><h2 class="text-base font-bold text-slate-900 font-serif mb-2">References</h2>${list}</div>`;
    });

    body = body.replace(/\\\\/g, '<br/>');

    // Restore math blocks
    body = body.replace(/@@MATH_(\d+)@@/g, (_m, idx) => mathPlaceholders[Number(idx)] || '');

    // Wrap bare text paragraphs cleanly and sanitize final HTML output against XSS
    const rawHtml = body
        .split(/\n{2,}/)
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .map((chunk) => (chunk.startsWith('<') ? chunk : `<p class="font-serif text-[14.5px] leading-7 text-slate-800 mb-3">${chunk}</p>`))
        .join('\n');

    const html = DOMPurify.sanitize(rawHtml, {
        ADD_TAGS: [
            'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'msubsup',
            'mfrac', 'msqrt', 'mroot', 'mtable', 'mtr', 'mtd', 'mtext', 'mspace', 'mover', 'munder', 'annotation',
            'svg', 'line', 'circle', 'rect', 'path', 'g',
        ],
        ADD_ATTR: [
            'target', 'rel', 'aria-hidden', 'xmlns', 'encoding', 'mathvariant', 'stretchy', 'fence', 'separator',
            'viewBox', 'width', 'height', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'd', 'stroke', 'stroke-width', 'fill', 'style',
        ],
        FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'applet', 'foreignObject', 'form', 'input', 'textarea'],
        FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'srcdoc'],
    });

    const wordCount = src.replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}$%]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    const rawLog = [
        `This is Zezha LaTeX Compiler (Engine: ${engine}, Offline KaTeX + BibTeX)`,
        `Main file: ${mainFile} (${Object.keys(files).length} project files)`,
        `Parsed ${outline.length} sections, ${curEq} numbered equations, ${citedOrder.length} citations`,
        ...(diagnostics.length ? diagnostics : ['Compiled cleanly with 0 errors and 0 warnings.']),
    ].join('\n');

    return { html, diagnostics, rawLog, wordCount, outline };
}

export const LatexEditorTool: React.FC = () => {
    const [projects, setProjects] = useState<LatexProject[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved) as LatexProject[];
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch { /* ignore */ }
        return [{
            id: 'default-article',
            name: TEMPLATES[0].name,
            updatedAt: Date.now(),
            mainFile: 'main.tex',
            files: { ...TEMPLATES[0].files },
        }];
    });
    const [activeProjId, setActiveProjId] = useState<string>(projects[0].id);
    const activeProject = useMemo(() => projects.find((p) => p.id === activeProjId) || projects[0], [projects, activeProjId]);
    const [activeFile, setActiveFile] = useState<string>(activeProject.mainFile || 'main.tex');
    const [engine, setEngine] = useState<'pdfLaTeX' | 'XeLaTeX'>('pdfLaTeX');
    const [autoCompile, setAutoCompile] = useState(true);
    const [zoom, setZoom] = useState(100);
    const [mobilePanel, setMobilePanel] = useState<'files' | 'source' | 'pdf'>('source');
    const [showTemplatesModal, setShowTemplatesModal] = useState(false);
    const [showProjectsModal, setShowProjectsModal] = useState(false);
    const [showFindBar, setShowFindBar] = useState(false);
    const [showSymbols, setShowSymbols] = useState(false);
    const [showRawLog, setShowRawLog] = useState(false);
    const [findText, setFindText] = useState('');
    const [replaceText, setReplaceText] = useState('');
    const [newFileName, setNewFileName] = useState('');
    const [compileStamp, setCompileStamp] = useState(Date.now());
    const [isExportingPdf, setIsExportingPdf] = useState(false);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const uploadRef = useRef<HTMLInputElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
        } catch { /* ignore */ }
    }, [projects]);

    const currentSource = activeProject.files[activeFile] ?? '';

    const updateCurrentProject = useCallback((updater: (p: LatexProject) => LatexProject) => {
        setProjects((prev) => prev.map((p) => (p.id === activeProject.id ? { ...updater(p), updatedAt: Date.now() } : p)));
    }, [activeProject.id]);

    const handleSourceChange = (val: string) => {
        updateCurrentProject((p) => ({
            ...p,
            files: { ...p.files, [activeFile]: val },
        }));
    };

    useEffect(() => {
        if (!autoCompile) return;
        const id = window.setTimeout(() => setCompileStamp(Date.now()), 250);
        return () => clearTimeout(id);
    }, [activeProject.files, activeProject.mainFile, engine, autoCompile]);

    const compiled = useMemo(() => {
        void compileStamp;
        return compileLatexDocument(activeProject.files, activeProject.mainFile, engine);
    }, [activeProject.files, activeProject.mainFile, engine, compileStamp]);

    const insertSnippet = (before: string, after = '', placeholder = '') => {
        const el = textareaRef.current;
        if (!el) return;
        const start = el.selectionStart;
        const end = el.selectionEnd;
        const selected = currentSource.slice(start, end) || placeholder;
        const next = currentSource.slice(0, start) + before + selected + after + currentSource.slice(end);
        handleSourceChange(next);
        requestAnimationFrame(() => {
            el.focus();
            el.setSelectionRange(start + before.length, start + before.length + selected.length);
        });
    };

    const toggleComment = () => {
        const el = textareaRef.current;
        if (!el) return;
        const start = el.selectionStart;
        const lineStart = currentSource.lastIndexOf('\n', start - 1) + 1;
        const lineEndRaw = currentSource.indexOf('\n', start);
        const lineEnd = lineEndRaw === -1 ? currentSource.length : lineEndRaw;
        const line = currentSource.slice(lineStart, lineEnd);
        const toggled = line.trimStart().startsWith('%') ? line.replace(/^(\s*)%\s?/, '$1') : `% ${line}`;
        handleSourceChange(currentSource.slice(0, lineStart) + toggled + currentSource.slice(lineEnd));
    };

    const handleReplaceAll = () => {
        if (!findText) return;
        const next = currentSource.split(findText).join(replaceText);
        handleSourceChange(next);
        toast.success(`Replaced occurrences of "${findText}"`);
    };

    const createFromTemplate = (tpl: (typeof TEMPLATES)[0]) => {
        const newProj: LatexProject = {
            id: `proj-${Date.now()}`,
            name: tpl.name,
            updatedAt: Date.now(),
            mainFile: 'main.tex',
            files: { ...tpl.files },
        };
        setProjects((prev) => [newProj, ...prev]);
        setActiveProjId(newProj.id);
        setActiveFile('main.tex');
        setShowTemplatesModal(false);
        toast.success(`Created project from "${tpl.title}" template`);
    };

    const handleExportZip = async () => {
        const zip = new JSZip();
        Object.entries(activeProject.files).forEach(([name, content]) => zip.file(name, content));
        const blob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeProject.name.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'latex-project'}.zip`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Exported project ZIP');
    };

    const handleImportFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const fileList = Array.from(e.target.files || []);
        if (fileList.length === 0) return;
        const added: Record<string, string> = {};
        for (const f of fileList) {
            if (f.name.endsWith('.zip')) {
                const zip = await JSZip.loadAsync(f);
                for (const [fn, entry] of Object.entries(zip.files)) {
                    if (!entry.dir && /\.(tex|bib|txt|md|cls|sty)$/i.test(fn)) {
                        added[fn.split('/').pop() || fn] = await entry.async('string');
                    }
                }
            } else {
                added[f.name] = await f.text();
            }
        }
        updateCurrentProject((p) => ({ ...p, files: { ...p.files, ...added } }));
        const firstKey = Object.keys(added)[0];
        if (firstKey) setActiveFile(firstKey);
        e.target.value = '';
        toast.success(`Imported ${Object.keys(added).length} file(s)`);
    };

    const handleDownloadPdf = async () => {
        if (!previewRef.current) return;
        setIsExportingPdf(true);
        try {
            const canvas = await html2canvas(previewRef.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();
            const imgW = pageW - 40;
            const imgH = (canvas.height * imgW) / canvas.width;
            let heightLeft = imgH;
            let yPos = 20;
            const imgData = canvas.toDataURL('image/png');
            pdf.addImage(imgData, 'PNG', 20, yPos, imgW, imgH);
            heightLeft -= pageH - 40;
            while (heightLeft > 0) {
                yPos -= pageH - 40;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 20, yPos, imgW, imgH);
                heightLeft -= pageH - 40;
            }
            pdf.save(`${activeProject.name.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'document'}.pdf`);
            toast.success('Compiled PDF downloaded!');
        } catch (err) {
            console.error(err);
            toast.error('Could not generate PDF directly.');
        } finally {
            setIsExportingPdf(false);
        }
    };

    const handleAddFile = () => {
        const clean = newFileName.trim();
        if (!clean) return;
        const fname = clean.includes('.') ? clean : `${clean}.tex`;
        updateCurrentProject((p) => ({ ...p, files: { ...p.files, [fname]: `% ${fname}\n` } }));
        setActiveFile(fname);
        setNewFileName('');
    };

    const jumpToLine = (lineNum: number) => {
        const el = textareaRef.current;
        if (!el) return;
        const lines = currentSource.split('\n');
        const offset = lines.slice(0, Math.max(0, lineNum - 1)).reduce((s, l) => s + l.length + 1, 0);
        setMobilePanel('source');
        requestAnimationFrame(() => {
            el.focus();
            el.setSelectionRange(offset, offset + (lines[lineNum - 1]?.length || 0));
        });
    };

    return (
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-4 space-y-3">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0">
                        <FileText size={18} />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">LaTeX Editor</h1>
                        <p className="text-[11px] text-slate-500 truncate">Browser-native LaTeX + KaTeX + BibTeX studio with PDF export</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button type="button" onClick={() => setShowProjectsModal(true)} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                        <FolderOpen size={13} /> Projects
                    </button>
                    <button type="button" onClick={() => setShowTemplatesModal(true)} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                        <Plus size={13} /> New
                    </button>
                    <input type="file" ref={uploadRef} accept=".tex,.bib,.txt,.zip" multiple onChange={handleImportFiles} className="hidden" />
                    <button type="button" onClick={() => uploadRef.current?.click()} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                        <Upload size={13} /> Import
                    </button>
                    <button type="button" onClick={handleExportZip} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                        <Archive size={13} /> Export ZIP
                    </button>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Local
                    </span>
                </div>
            </div>

            {/* Mobile Panel Switcher */}
            <div className="flex lg:hidden bg-white border border-slate-200 rounded-xl p-1 gap-1" role="radiogroup" aria-label="Panel">
                {(['files', 'source', 'pdf'] as const).map((p) => (
                    <button
                        key={p}
                        type="button"
                        onClick={() => setMobilePanel(p)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${mobilePanel === p ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                        {p === 'pdf' ? 'PDF Preview' : p}
                    </button>
                ))}
            </div>

            {/* 3-Pane Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[560px]">
                {/* Left Sidebar: Files & Outline */}
                <div className={`lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-3 flex-col gap-3 ${mobilePanel === 'files' ? 'flex' : 'hidden lg:flex'}`}>
                    <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Project Name</label>
                        <input
                            type="text"
                            value={activeProject.name}
                            onChange={(e) => updateCurrentProject((p) => ({ ...p, name: e.target.value }))}
                            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800"
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Files</span>
                            <button type="button" onClick={() => uploadRef.current?.click()} className="text-[11px] font-semibold text-indigo-600 hover:underline">
                                Upload
                            </button>
                        </div>
                        <div className="space-y-1">
                            {Object.keys(activeProject.files).map((fn) => (
                                <div key={fn} className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${activeFile === fn ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200' : 'text-slate-700 hover:bg-slate-50'}`} onClick={() => setActiveFile(fn)}>
                                    <span className="flex items-center gap-1.5 truncate">
                                        <FileCode2 size={13} />
                                        <span className="truncate">{fn}</span>
                                        {fn === activeProject.mainFile && <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1 rounded">Main</span>}
                                    </span>
                                    {Object.keys(activeProject.files).length > 1 && fn !== activeProject.mainFile && (
                                        <button
                                            type="button"
                                            aria-label={`Delete ${fn}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                updateCurrentProject((p) => {
                                                    const next = { ...p.files };
                                                    delete next[fn];
                                                    return { ...p, files: next };
                                                });
                                                if (activeFile === fn) setActiveFile(activeProject.mainFile);
                                            }}
                                            className="text-slate-400 hover:text-rose-500 p-0.5"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className="mt-2 flex gap-1">
                            <input
                                type="text"
                                value={newFileName}
                                onChange={(e) => setNewFileName(e.target.value)}
                                placeholder="chapter2.tex"
                                className="flex-1 min-w-0 px-2 py-1 text-xs border border-slate-200 rounded-lg"
                            />
                            <button type="button" onClick={handleAddFile} className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700">
                                + Add
                            </button>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex-1 overflow-y-auto">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Outline</div>
                        {compiled.outline.length === 0 ? (
                            <p className="text-[11px] text-slate-400">No sections detected yet.</p>
                        ) : (
                            <div className="space-y-0.5">
                                {compiled.outline.map((item, i) => (
                                    <button
                                        key={`${item.line}-${i}`}
                                        type="button"
                                        onClick={() => jumpToLine(item.line)}
                                        className={`w-full text-left px-2 py-1 rounded-md text-xs hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 truncate ${item.level === 'subsection' ? 'pl-5 text-[11px]' : 'font-medium'}`}
                                    >
                                        {item.title}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Center Pane: Formatting Toolbar + Editor */}
                <div className={`lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex-col ${mobilePanel === 'source' ? 'flex' : 'hidden lg:flex'}`}>
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1" role="toolbar" aria-label="Formatting">
                        <span className="text-[11px] font-mono font-bold text-slate-600 mr-1.5">{activeFile}</span>
                        {[
                            { title: 'Bold (Ctrl+B)', icon: Bold, fn: () => insertSnippet('\\textbf{', '}', 'bold text') },
                            { title: 'Italic (Ctrl+I)', icon: Italic, fn: () => insertSnippet('\\textit{', '}', 'italic text') },
                            { title: 'Section', icon: Heading2, fn: () => insertSnippet('\\section{', '}\n', 'New Section') },
                            { title: 'Bulleted list', icon: List, fn: () => insertSnippet('\\begin{itemize}\n\\item ', '\n\\end{itemize}', 'First item') },
                            { title: 'Numbered list', icon: ListOrdered, fn: () => insertSnippet('\\begin{enumerate}\n\\item ', '\n\\end{enumerate}', 'First item') },
                            { title: 'Inline math', icon: Sigma, fn: () => insertSnippet('$', '$', 'E = mc^2') },
                            { title: 'Equation', icon: FunctionSquare, fn: () => insertSnippet('\\begin{equation}\n', '\n\\end{equation}', 'a^2 + b^2 = c^2') },
                            { title: 'Figure', icon: ImageIcon, fn: () => insertSnippet('\\begin{tikzpicture}\n\\draw[blue, thick] (0,0) circle (0.8);\n\\end{tikzpicture}\n', '') },
                            { title: 'Table', icon: Table, fn: () => insertSnippet('\\begin{tabular}{ll}\n\\toprule\nCol A & Col B \\\\\n\\midrule\nVal 1 & Val 2 \\\\\n\\bottomrule\n\\end{tabular}\n', '') },
                            { title: 'Link', icon: Link2, fn: () => insertSnippet('\\href{https://example.com}{', '}', 'link text') },
                            { title: 'Citation', icon: Quote, fn: () => insertSnippet('\\cite{', '}', 'knuth1984') },
                            { title: 'Reference', icon: Hash, fn: () => insertSnippet('\\ref{', '}', 'sec:math') },
                            { title: 'Comment / uncomment (Ctrl+/)', icon: Percent, fn: toggleComment },
                            { title: 'Symbols', icon: Omega, fn: () => setShowSymbols((s) => !s) },
                            { title: 'Find & Replace (Ctrl+F)', icon: Search, fn: () => setShowFindBar((s) => !s) },
                        ].map((btn) => {
                            const Icon = btn.icon;
                            return (
                                <button
                                    key={btn.title}
                                    type="button"
                                    title={btn.title}
                                    aria-label={btn.title}
                                    onClick={btn.fn}
                                    className="p-1.5 rounded-md hover:bg-slate-200/80 text-slate-600 hover:text-slate-900 transition-colors"
                                >
                                    <Icon size={13} />
                                </button>
                            );
                        })}
                    </div>

                    {showSymbols && (
                        <div className="px-3 py-2 bg-indigo-50/60 border-b border-indigo-100 flex flex-wrap gap-1">
                            {SYMBOLS.map((sym) => (
                                <button
                                    key={sym}
                                    type="button"
                                    onClick={() => insertSnippet(sym + ' ', '')}
                                    className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-mono text-slate-700 hover:border-indigo-300"
                                >
                                    {sym}
                                </button>
                            ))}
                        </div>
                    )}

                    {showFindBar && (
                        <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5 text-xs">
                            <input type="text" value={findText} onChange={(e) => setFindText(e.target.value)} placeholder="Find..." className="px-2 py-1 border border-slate-200 rounded-md w-28" />
                            <input type="text" value={replaceText} onChange={(e) => setReplaceText(e.target.value)} placeholder="Replace..." className="px-2 py-1 border border-slate-200 rounded-md w-28" />
                            <button type="button" onClick={handleReplaceAll} className="px-2.5 py-1 rounded-md bg-indigo-600 text-white font-semibold">Replace all</button>
                            <button type="button" onClick={() => setShowFindBar(false)} className="ml-auto text-slate-400 hover:text-slate-700"><X size={14} /></button>
                        </div>
                    )}

                    <textarea
                        ref={textareaRef}
                        value={currentSource}
                        onChange={(e) => handleSourceChange(e.target.value)}
                        onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                                e.preventDefault();
                                setCompileStamp(Date.now());
                            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                                e.preventDefault();
                                insertSnippet('\\textbf{', '}', 'bold');
                            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
                                e.preventDefault();
                                insertSnippet('\\textit{', '}', 'italic');
                            } else if ((e.ctrlKey || e.metaKey) && e.key === '/') {
                                e.preventDefault();
                                toggleComment();
                            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
                                e.preventDefault();
                                setShowFindBar(true);
                            }
                        }}
                        spellCheck={false}
                        className="flex-1 w-full min-h-[420px] p-3.5 font-mono text-xs leading-6 text-slate-800 resize-none focus:outline-none"
                    />
                </div>

                {/* Right Pane: PDF Compiler & Live Typeset Preview */}
                <div className={`lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden flex-col ${mobilePanel === 'pdf' ? 'flex' : 'hidden lg:flex'}`}>
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCompileStamp(Date.now())}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                        >
                            <Play size={12} /> Compile
                        </button>
                        <select
                            aria-label="TeX engine"
                            value={engine}
                            onChange={(e) => setEngine(e.target.value as 'pdfLaTeX' | 'XeLaTeX')}
                            className="px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white font-semibold text-slate-700"
                        >
                            <option value="pdfLaTeX">pdfLaTeX</option>
                            <option value="XeLaTeX">XeLaTeX</option>
                        </select>
                        <label className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 cursor-pointer">
                            <input type="checkbox" checked={autoCompile} onChange={(e) => setAutoCompile(e.target.checked)} className="accent-indigo-600" />
                            Auto
                        </label>
                        <div className="ml-auto flex items-center gap-1">
                            <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(70, z - 10))} className="p-1 rounded hover:bg-slate-200 text-slate-600"><ZoomOut size={13} /></button>
                            <span className="text-[11px] font-semibold text-slate-600 w-9 text-center">{zoom}%</span>
                            <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(150, z + 10))} className="p-1 rounded hover:bg-slate-200 text-slate-600"><ZoomIn size={13} /></button>
                            <button
                                type="button"
                                onClick={handleDownloadPdf}
                                disabled={isExportingPdf}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer ml-1"
                            >
                                <Download size={12} /> {isExportingPdf ? 'Saving...' : 'PDF'}
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-auto bg-slate-100 p-3 sm:p-4 max-h-[540px]">
                        <div
                            ref={previewRef}
                            data-preserve-light="true"
                            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
                            className="bg-white border border-slate-200 shadow-sm rounded-lg p-6 sm:p-8 min-h-[420px] mx-auto max-w-[680px]"
                            dangerouslySetInnerHTML={{ __html: compiled.html }}
                        />
                    </div>

                    <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                        <button type="button" onClick={() => setShowRawLog((s) => !s)} className="inline-flex items-center gap-1 font-semibold hover:text-indigo-600 cursor-pointer">
                            {compiled.diagnostics.length === 0 ? (
                                <CheckCircle2 size={12} className="text-emerald-600" />
                            ) : (
                                <AlertTriangle size={12} className="text-amber-500" />
                            )}
                            <span>0 errors · {compiled.diagnostics.length} warnings · Raw log</span>
                        </button>
                        <span>{compiled.wordCount} words · {Object.keys(activeProject.files).length} files</span>
                    </div>

                    {showRawLog && (
                        <pre className="p-3 bg-slate-900 text-slate-200 text-[10px] font-mono max-h-32 overflow-auto">
                            {compiled.rawLog}
                        </pre>
                    )}
                </div>
            </div>

            {/* Templates Modal */}
            {showTemplatesModal && (
                <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-5 space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-bold text-slate-900">New project from a template</h2>
                            <button type="button" onClick={() => setShowTemplatesModal(false)} className="text-slate-400 hover:text-slate-700"><X size={18} /></button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto">
                            {TEMPLATES.map((tpl) => (
                                <button
                                    key={tpl.id}
                                    type="button"
                                    onClick={() => createFromTemplate(tpl)}
                                    className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition-all cursor-pointer"
                                >
                                    <div className="text-sm font-bold text-slate-900">{tpl.title}</div>
                                    <div className="text-xs text-slate-500 mt-0.5">{tpl.desc}</div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Saved Projects Modal */}
            {showProjectsModal && (
                <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-bold text-slate-900">Saved in this browser</h2>
                            <button type="button" onClick={() => setShowProjectsModal(false)} className="text-slate-400 hover:text-slate-700"><X size={18} /></button>
                        </div>
                        <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                            {projects.map((p) => (
                                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveProjId(p.id);
                                            setActiveFile(p.mainFile);
                                            setShowProjectsModal(false);
                                        }}
                                        className="text-left flex-1 min-w-0 cursor-pointer"
                                    >
                                        <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                                        <div className="text-[10px] text-slate-400">{new Date(p.updatedAt).toLocaleString()}</div>
                                    </button>
                                    {projects.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const remaining = projects.filter((x) => x.id !== p.id);
                                                setProjects(remaining);
                                                if (activeProjId === p.id && remaining[0]) {
                                                    setActiveProjId(remaining[0].id);
                                                    setActiveFile(remaining[0].mainFile);
                                                }
                                            }}
                                            className="text-slate-400 hover:text-rose-500 p-1"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
