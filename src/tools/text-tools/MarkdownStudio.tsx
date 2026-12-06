import React, { useState, useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { diffLines } from 'diff';
import { FileText } from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';
import { downloadText } from '../shared/download';

export type MarkdownPreset =
  | 'markdown-editor' | 'markdown-preview' | 'markdown-to-html' | 'html-to-markdown'
  | 'markdown-toc' | 'markdown-link-extractor' | 'markdown-formatter' | 'markdown-diff';

const CFG: Record<MarkdownPreset, { title: string; subtitle: string }> = {
  'markdown-editor': { title: 'Markdown Editor', subtitle: 'Write Markdown with live sanitized HTML preview and export' },
  'markdown-preview': { title: 'Markdown Live Preview', subtitle: 'Preview GitHub-flavored Markdown cleanly and export HTML' },
  'markdown-to-html': { title: 'Markdown to HTML', subtitle: 'Compile Markdown into clean sanitized HTML via marked + DOMPurify' },
  'html-to-markdown': { title: 'HTML to Markdown', subtitle: 'Convert HTML headings, links, lists, and paragraphs into Markdown' },
  'markdown-toc': { title: 'Markdown Table of Contents', subtitle: 'Generate nested Markdown TOC anchors automatically from headings' },
  'markdown-link-extractor': { title: 'Markdown Link Extractor', subtitle: 'Extract all inline and reference links from Markdown documents' },
  'markdown-formatter': { title: 'Markdown Formatter', subtitle: 'Normalize heading spacing, list bullets, and trailing whitespace' },
  'markdown-diff': { title: 'Markdown Diff Checker', subtitle: 'Compare two Markdown documents line-by-line' },
};

const SAMPLE_MD = `# Zezha Tools PWA\n\nEverything runs **locally in your browser**.\n\n## Features\n- 550+ client-side tools\n- Offline Service Worker\n- [Visit Zezha Tools](https://zezhatools.com)\n\n### Quick Code\n\`\`\`ts\nconsole.log('Zero uploads');\n\`\`\``;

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
    if (tag === 'strong' || tag === 'b') return `**${inner}**`;
    if (tag === 'em' || tag === 'i') return `*${inner}*`;
    if (tag === 'code') return `\`${inner}\``;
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
  const [md, setMd] = useState(preset === 'html-to-markdown' ? '<h1>Zezha Tools</h1><p>Fast <strong>client-side</strong> suite. <a href="https://zezhatools.com">Open</a></p>' : SAMPLE_MD);
  const [mdB, setMdB] = useState(SAMPLE_MD.replace('Offline Service Worker', 'Full Offline PWA Mode'));

  const renderedHtml = useMemo(() => {
    const raw = marked.parse(md, { async: false }) as string;
    return DOMPurify.sanitize(raw);
  }, [md]);

  const output = useMemo(() => {
    if (preset === 'markdown-to-html') return renderedHtml;
    if (preset === 'html-to-markdown') return htmlToMarkdownSimple(md);
    if (preset === 'markdown-toc') {
      return md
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
    }
    if (preset === 'markdown-link-extractor') {
      const links = [...md.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((m) => `${m[1]} -> ${m[2]}`);
      return links.join('\n') || 'No Markdown links found.';
    }
    if (preset === 'markdown-formatter') {
      return md
        .split('\n')
        .map((l) => l.replace(/\s+$/, '').replace(/^(\s*)[*+]\s+/, '$1- ').replace(/^(#{1,6})([^\s#])/, '$1 $2'))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim() + '\n';
    }
    return renderedHtml;
  }, [preset, md, renderedHtml]);

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={FileText}
      gradient="from-indigo-500 to-purple-600 shadow-indigo-200"
      actions={
        <div className="flex gap-2">
          <CopyBtn text={output} label={preset === 'markdown-to-html' ? 'Copy HTML' : 'Copy Output'} />
          <button onClick={() => downloadText(output, preset === 'markdown-to-html' ? 'document.html' : 'document.md')} className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
            Download
          </button>
        </div>
      }
    >
      {preset === 'markdown-diff' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <textarea value={md} onChange={(e) => setMd(e.target.value)} rows={10} className="p-3 bg-white border border-slate-200 rounded-2xl font-mono text-xs" />
            <textarea value={mdB} onChange={(e) => setMdB(e.target.value)} rows={10} className="p-3 bg-white border border-slate-200 rounded-2xl font-mono text-xs" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 font-mono text-xs">
            {diffLines(md, mdB).map((p, i) => (
              <div key={i} className={`whitespace-pre-wrap px-2 py-0.5 ${p.added ? 'bg-emerald-50 text-emerald-800' : p.removed ? 'bg-rose-50 text-rose-800' : 'text-slate-600'}`}>
                {(p.added ? '+ ' : p.removed ? '- ' : '  ') + p.value}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
            <span className="text-xs font-bold text-slate-600">{preset === 'html-to-markdown' ? 'HTML Input' : 'Markdown Input'}</span>
            <textarea value={md} onChange={(e) => setMd(e.target.value)} rows={15} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2 overflow-auto max-h-[440px]">
            <span className="text-xs font-bold text-slate-600">{preset === 'markdown-editor' || preset === 'markdown-preview' ? 'Live Preview' : 'Output'}</span>
            {preset === 'markdown-editor' || preset === 'markdown-preview' ? (
              <div className="prose prose-sm max-w-none p-2 text-slate-800 [&_h1]:text-xl [&_h1]:font-extrabold [&_h2]:text-lg [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_a]:text-indigo-600 [&_code]:bg-slate-100 [&_code]:px-1 [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-xl [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit" dangerouslySetInnerHTML={{ __html: renderedHtml }} />
            ) : (
              <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs whitespace-pre-wrap">{output}</pre>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
};
