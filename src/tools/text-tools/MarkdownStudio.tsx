import React, { useState, useMemo, useRef } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { diffLines } from 'diff';
import {
  FileText, Download, Upload, Bold, Italic, Code, Link as LinkIcon, List, ListChecks,
  Quote, Heading1, Heading2, Table, Minus, Columns, Eye, Edit3, ArrowLeftRight
} from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';
import { downloadText } from '../shared/download';

export type MarkdownPreset =
  | 'markdown-editor' | 'markdown-preview' | 'markdown-to-html' | 'html-to-markdown'
  | 'markdown-toc' | 'markdown-link-extractor' | 'markdown-formatter' | 'markdown-diff';

const CFG: Record<MarkdownPreset, { title: string; subtitle: string }> = {
  'markdown-editor': { title: 'Markdown Editor', subtitle: 'Rich formatting toolbar with live sanitized HTML preview, stats & export' },
  'markdown-preview': { title: 'Markdown Live Preview', subtitle: 'Preview GitHub-flavored Markdown cleanly in split or full preview mode' },
  'markdown-to-html': { title: 'Markdown to HTML', subtitle: 'Compile Markdown into clean sanitized HTML via marked + DOMPurify' },
  'html-to-markdown': { title: 'HTML to Markdown', subtitle: 'Convert HTML headings, links, lists, and paragraphs into clean Markdown' },
  'markdown-toc': { title: 'Markdown Table of Contents', subtitle: 'Generate nested Markdown TOC anchors automatically from document headings' },
  'markdown-link-extractor': { title: 'Markdown Link Extractor', subtitle: 'Extract all inline and reference links from Markdown documents' },
  'markdown-formatter': { title: 'Markdown Formatter', subtitle: 'Normalize heading spacing, list bullets, and trailing whitespace' },
  'markdown-diff': { title: 'Markdown Diff Checker', subtitle: 'Compare two Markdown documents line-by-line with added/removed summary' },
};

const SAMPLE_MD = `# Zezha Tools PWA\n\nEverything runs **100% locally in your browser** with zero file uploads.\n\n## Core Features\n- 550+ client-side utilities\n- Offline Service Worker & instant load\n- [Visit Zezha Tools](https://zezhatools.com)\n\n> Built for speed, privacy, and crisp design.\n\n### Quick Example\n\`\`\`ts\nconsole.log('Zero uploads, instant speed');\n\`\`\`\n\n| Tool | Engine | Privacy |\n| --- | --- | --- |\n| Audio Trimmer | Web Audio API | Local |\n| PDF Redactor | pdf-lib + pdf.js | Local |`;

function htmlToMarkdownSimple(html: string): string {
  const doc = new DOMParser().parseFromString(DOMPurify.sanitize(html), 'text/html');
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const inner = Array.from(el.childNodes).map(walk).join('');
    if (tag === 'h1') return `# ${inner.trim()}\n\n`;
    if (tag === 'h2') return `## ${inner.trim()}\n\n`;
    if (tag === 'h3') return `### ${inner.trim()}\n\n`;
    if (tag === 'h4') return `#### ${inner.trim()}\n\n`;
    if (tag === 'strong' || tag === 'b') return `**${inner}**`;
    if (tag === 'em' || tag === 'i') return `*${inner}*`;
    if (tag === 'del' || tag === 's') return `~~${inner}~~`;
    if (tag === 'code') return `\`${inner}\``;
    if (tag === 'blockquote') return `> ${inner.trim()}\n\n`;
    if (tag === 'hr') return `---\n\n`;
    if (tag === 'a') return `[${inner}](${el.getAttribute('href') || ''})`;
    if (tag === 'li') return `- ${inner.trim()}\n`;
    if (tag === 'ul' || tag === 'ol') return `${inner}\n`;
    if (tag === 'p' || tag === 'div') return `${inner.trim()}\n\n`;
    return inner;
  };
  return walk(doc.body).replace(/\n{3,}/g, '\n\n').trim();
}

export const MarkdownStudio: React.FC<{ preset?: MarkdownPreset }> = ({ preset = 'markdown-editor' }) => {
  const cfg = CFG[preset];
  const [md, setMd] = useState(
    preset === 'html-to-markdown'
      ? '<h1>Zezha Tools</h1><p>Fast <strong>client-side</strong> suite. <a href="https://zezhatools.com">Open Portal</a></p><ul><li>100% Private</li><li>Zero Uploads</li></ul>'
      : SAMPLE_MD
  );
  const [mdB, setMdB] = useState(SAMPLE_MD.replace('Offline Service Worker & instant load', 'Full Offline PWA Mode + Instant Prefetch'));
  const [viewMode, setViewMode] = useState<'split' | 'editor' | 'preview'>('split');
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const renderedHtml = useMemo(() => {
    const raw = marked.parse(md, { async: false }) as string;
    return DOMPurify.sanitize(raw);
  }, [md]);

  const stats = useMemo(() => {
    const words = md.trim() ? md.trim().split(/\s+/).length : 0;
    const chars = md.length;
    const lines = md.split('\n').length;
    const headings = (md.match(/^#{1,6}\s+/gm) || []).length;
    const links = (md.match(/\[[^\]]+\]\([^)]+\)/g) || []).length;
    const readMin = Math.max(1, Math.ceil(words / 200));
    return { words, chars, lines, headings, links, readMin };
  }, [md]);

  const output = useMemo(() => {
    if (preset === 'markdown-to-html') return renderedHtml;
    if (preset === 'html-to-markdown') return htmlToMarkdownSimple(md);
    if (preset === 'markdown-toc') {
      const toc = md
        .split('\n')
        .map((l) => l.match(/^(#{1,6})\s+(.+)/))
        .filter(Boolean)
        .map((m) => {
          const level = m![1].length;
          const text = m![2].trim();
          const slug = text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-');
          return `${'  '.repeat(level - 1)}- [${text}](#${slug})`;
        })
        .join('\n');
      return toc || 'No Markdown headings (# .. ######) found.';
    }
    if (preset === 'markdown-link-extractor') {
      const links = [...md.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((m) => `${m[1]} -> ${m[2]}`);
      return links.join('\n') || 'No Markdown links found.';
    }
    if (preset === 'markdown-formatter') {
      return (
        md
          .split('\n')
          .map((l) => l.replace(/\s+$/, '').replace(/^(\s*)[*+]\s+/, '$1- ').replace(/^(#{1,6})([^\s#])/, '$1 $2'))
          .join('\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim() + '\n'
      );
    }
    return renderedHtml;
  }, [preset, md, renderedHtml]);

  const insertFormat = (before: string, after = '', placeholder = 'text') => {
    const el = taRef.current;
    if (!el) {
      setMd((prev) => `${prev}\n${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = md.slice(start, end) || placeholder;
    const next = md.slice(0, start) + before + selected + after + md.slice(end);
    setMd(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setMd(await f.text());
    e.target.value = '';
  };

  const diffParts = useMemo(() => (preset === 'markdown-diff' ? diffLines(md, mdB) : []), [preset, md, mdB]);
  const addedCount = diffParts.filter((p) => p.added).reduce((s, p) => s + (p.count || 0), 0);
  const removedCount = diffParts.filter((p) => p.removed).reduce((s, p) => s + (p.count || 0), 0);

  const isLivePreviewMode = preset === 'markdown-editor' || preset === 'markdown-preview';

  const toolbarButtons = [
    { icon: Heading1, title: 'Heading 1', fn: () => insertFormat('\n# ', '', 'Heading 1') },
    { icon: Heading2, title: 'Heading 2', fn: () => insertFormat('\n## ', '', 'Heading 2') },
    { icon: Bold, title: 'Bold', fn: () => insertFormat('**', '**', 'bold text') },
    { icon: Italic, title: 'Italic', fn: () => insertFormat('*', '*', 'italic text') },
    { icon: Code, title: 'Inline Code', fn: () => insertFormat('`', '`', 'code') },
    { icon: LinkIcon, title: 'Link', fn: () => insertFormat('[', '](https://example.com)', 'Link Label') },
    { icon: Quote, title: 'Blockquote', fn: () => insertFormat('\n> ', '', 'Quoted insight') },
    { icon: List, title: 'Bullet List', fn: () => insertFormat('\n- ', '', 'List item') },
    { icon: ListChecks, title: 'Checklist', fn: () => insertFormat('\n- [ ] ', '', 'Task item') },
    { icon: Table, title: 'Table', fn: () => insertFormat('\n| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n', '', '') },
    { icon: Minus, title: 'Divider', fn: () => insertFormat('\n---\n', '', '') },
  ];

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={FileText}
      gradient="from-indigo-500 to-purple-600 shadow-indigo-200"
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          <input ref={fileInputRef} type="file" accept=".md,.markdown,.txt,.html" onChange={handleFileUpload} className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50"
          >
            <Upload size={13} /> Open File
          </button>
          <CopyBtn text={isLivePreviewMode ? md : output} label={preset === 'markdown-to-html' ? 'Copy HTML' : isLivePreviewMode ? 'Copy MD' : 'Copy Output'} />
          {isLivePreviewMode && (
            <button
              onClick={() => downloadText(renderedHtml, 'document.html', 'text/html')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold"
            >
              <Download size={13} /> .HTML
            </button>
          )}
          <button
            onClick={() =>
              downloadText(
                preset === 'markdown-to-html' ? output : isLivePreviewMode ? md : output,
                preset === 'markdown-to-html' ? 'document.html' : 'document.md'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-sm"
          >
            <Download size={13} /> {preset === 'markdown-to-html' ? 'Download HTML' : 'Download .MD'}
          </button>
        </div>
      }
    >
      {/* Live Stats + View Switcher Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span><strong className="text-slate-800 dark:text-slate-100">{stats.words}</strong> words</span>
          <span><strong className="text-slate-800 dark:text-slate-100">{stats.chars}</strong> chars</span>
          <span><strong className="text-slate-800 dark:text-slate-100">{stats.lines}</strong> lines</span>
          <span><strong className="text-slate-800 dark:text-slate-100">{stats.headings}</strong> headings</span>
          <span><strong className="text-slate-800 dark:text-slate-100">{stats.links}</strong> links</span>
          <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold">
            ~{stats.readMin} min read
          </span>
        </div>

        {isLivePreviewMode && (
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
            {([
              { id: 'editor', label: 'Editor', icon: Edit3 },
              { id: 'split', label: 'Split', icon: Columns },
              { id: 'preview', label: 'Preview', icon: Eye },
            ] as const).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setViewMode(m.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all ${
                    viewMode === m.id ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon size={12} /> {m.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {preset === 'markdown-diff' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">+{addedCount} added</span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">-{removedCount} removed</span>
            </div>
            <button
              onClick={() => { const tmp = md; setMd(mdB); setMdB(tmp); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              <ArrowLeftRight size={13} /> Swap A ↔ B
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500">Original (A)</span>
              <textarea value={md} onChange={(e) => setMd(e.target.value)} rows={10} className="w-full p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl font-mono text-xs" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500">Revised (B)</span>
              <textarea value={mdB} onChange={(e) => setMdB(e.target.value)} rows={10} className="w-full p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl font-mono text-xs" />
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 font-mono text-xs overflow-x-auto">
            {diffParts.map((p, i) => (
              <div
                key={i}
                className={`whitespace-pre-wrap px-2 py-0.5 rounded-xs ${
                  p.added
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                    : p.removed
                      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                      : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {(p.added ? '+ ' : p.removed ? '- ' : '  ') + p.value}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${!isLivePreviewMode || viewMode === 'split' ? 'md:grid-cols-2' : ''} gap-4`}>
          {(!isLivePreviewMode || viewMode !== 'preview') && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {preset === 'html-to-markdown' ? 'HTML Input' : 'Markdown Source'}
                </span>
                {preset !== 'html-to-markdown' && (
                  <div className="flex flex-wrap items-center gap-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
                    {toolbarButtons.map((b) => {
                      const I = b.icon;
                      return (
                        <button
                          key={b.title}
                          type="button"
                          onClick={b.fn}
                          title={b.title}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:text-indigo-700 transition-colors"
                        >
                          <I size={13} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <textarea
                ref={taRef}
                value={md}
                onChange={(e) => setMd(e.target.value)}
                rows={16}
                className="w-full flex-1 p-3.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-950 rounded-xl font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          )}

          {(!isLivePreviewMode || viewMode !== 'editor') && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col gap-2.5 overflow-auto max-h-[540px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {isLivePreviewMode ? 'Live Sanitized Preview' : 'Transformed Output'}
                </span>
                {!isLivePreviewMode && <CopyBtn text={output} />}
              </div>
              {isLivePreviewMode ? (
                <div
                  className="prose prose-sm dark:prose-invert max-w-none p-2 text-slate-800 dark:text-slate-200 [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-400 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-2.5 [&_th]:py-1.5 [&_td]:border [&_td]:border-slate-200 [&_td]:px-2.5 [&_td]:py-1.5 [&_a]:text-indigo-600 [&_a]:underline [&_code]:bg-slate-100 [&_code]:dark:bg-slate-800 [&_code]:px-1 [&_code]:rounded [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-xl [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit"
                  dangerouslySetInnerHTML={{ __html: renderedHtml }}
                />
              ) : (
                <pre className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs whitespace-pre-wrap break-words flex-1">
                  {output}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
};
