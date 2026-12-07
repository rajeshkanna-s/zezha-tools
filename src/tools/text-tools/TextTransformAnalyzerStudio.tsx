import React, { useState, useMemo, useRef } from 'react';
import { diffWords } from 'diff';
import { Type, Sparkles, Upload, Download, Trash2, ArrowLeftRight } from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';
import { downloadText } from '../shared/download';

export type TextStudioPreset =
  | 'text-cleaner' | 'text-analyzer' | 'word-counter' | 'character-counter' | 'reading-time'
  | 'remove-duplicate-lines' | 'sort-lines' | 'reverse-lines' | 'remove-empty-lines'
  | 'extract-urls' | 'extract-emails' | 'extract-hashtags' | 'extract-mentions'
  | 'case-converter' | 'camel-case' | 'pascal-case' | 'snake-case' | 'kebab-case'
  | 'slug-generator' | 'lorem-ipsum' | 'text-diff' | 'find-replace' | 'line-numbers'
  | 'whitespace-visualizer' | 'duplicate-word-finder' | 'repeated-phrase-finder'
  | 'shuffle-lines' | 'trim-whitespace' | 'remove-extra-spaces' | 'strip-html-tags'
  | 'smart-quotes' | 'extract-numbers' | 'extract-phone-numbers' | 'constant-case'
  | 'dot-case' | 'path-case' | 'lowercase' | 'uppercase' | 'title-case' | 'sentence-case'
  | 'sentence-counter' | 'paragraph-counter' | 'line-counter'
  | 'fancy-text-generator' | 'bold-text-generator' | 'italic-text-generator' | 'cursive-text-generator'
  | 'strikethrough-text' | 'upside-down-text' | 'small-caps-text' | 'bubble-text' | 'fancy-to-plain-text';

const TITLES: Record<string, string> = {
  'text-cleaner': 'Text Cleaner', 'text-analyzer': 'Text Analyzer', 'word-counter': 'Word Counter',
  'character-counter': 'Character Counter', 'reading-time': 'Reading Time Estimator',
  'remove-duplicate-lines': 'Remove Duplicate Lines', 'sort-lines': 'Sort Lines A–Z',
  'reverse-lines': 'Reverse Lines', 'remove-empty-lines': 'Remove Empty Lines',
  'extract-urls': 'Extract URLs', 'extract-emails': 'Extract Emails',
  'extract-hashtags': 'Extract Hashtags', 'extract-mentions': 'Extract @Mentions',
  'case-converter': 'Case Converter (All 11 Formats)', 'camel-case': 'camelCase Converter',
  'pascal-case': 'PascalCase Converter', 'snake-case': 'snake_case Converter',
  'kebab-case': 'kebab-case Converter', 'slug-generator': 'URL Slug Generator',
  'lorem-ipsum': 'Lorem Ipsum Generator', 'text-diff': 'Text Diff Comparator',
  'find-replace': 'Find & Replace Text', 'line-numbers': 'Add Line Numbers',
  'whitespace-visualizer': 'Whitespace Visualizer', 'duplicate-word-finder': 'Duplicate Word Finder',
  'repeated-phrase-finder': 'Repeated Phrase Finder', 'shuffle-lines': 'Shuffle Lines Randomly',
  'trim-whitespace': 'Trim Line Whitespace', 'remove-extra-spaces': 'Collapse Extra Spaces',
  'strip-html-tags': 'Strip HTML Tags', 'smart-quotes': 'Smart / Curly Quotes Converter',
  'extract-numbers': 'Extract Numbers', 'extract-phone-numbers': 'Extract Phone Numbers',
  'constant-case': 'CONSTANT_CASE Converter', 'dot-case': 'dot.case Converter',
  'path-case': 'path/case Converter', 'lowercase': 'lowercase Converter',
  'uppercase': 'UPPERCASE Converter', 'title-case': 'Title Case Converter',
  'sentence-case': 'Sentence case Converter', 'sentence-counter': 'Sentence Counter',
  'paragraph-counter': 'Paragraph Counter', 'line-counter': 'Line Counter',
  'fancy-text-generator': 'Fancy Unicode Text Generator', 'bold-text-generator': 'Unicode Bold Text',
  'italic-text-generator': 'Unicode Italic Text', 'cursive-text-generator': 'Unicode Cursive / Script Text',
  'strikethrough-text': 'Strikethrough Text Generator', 'upside-down-text': 'Upside Down Text Flipper',
  'small-caps-text': 'Small Caps Text Generator', 'bubble-text': 'Bubble / Circled Text Generator',
  'fancy-to-plain-text': 'Fancy Unicode to Plain Text',
};

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
  'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'is', 'are', 'was',
  'were', 'been', 'has', 'had', 'can', 'of', 'your', 'our', 'into', 'out', 'so', 'up', 'if',
]);

function tokenizeWords(s: string): string[] {
  return s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
}

function mapAlpha(text: string, upperStart: number, lowerStart: number): string {
  return Array.from(text).map((ch) => {
    const c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) return String.fromCodePoint(upperStart + c - 65);
    if (c >= 97 && c <= 122) return String.fromCodePoint(lowerStart + c - 97);
    return ch;
  }).join('');
}

const SMALL_CAPS: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
  n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};
const UPSIDE_DOWN: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ',
  n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W',
  N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
};

const ANALYZER_PRESETS = new Set<TextStudioPreset>([
  'text-analyzer', 'word-counter', 'character-counter', 'reading-time',
  'sentence-counter', 'paragraph-counter', 'line-counter',
]);

export const TextTransformAnalyzerStudio: React.FC<{ preset?: TextStudioPreset }> = ({ preset = 'text-analyzer' }) => {
  const [input, setInput] = useState(
    'Zezha Tools makes 550+ client-side utilities run fast and privately!\nVisit https://zezhatools.com or email hello@zezha.in #PrivacyFirst @zezha_tech\nFast local tools never upload your files to any server.'
  );
  const [inputB, setInputB] = useState('Zezha Tools makes 550+ private browser utilities run instantly!');
  const [findStr, setFindStr] = useState('fast');
  const [repStr, setRepStr] = useState('instant');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [loremCount, setLoremCount] = useState(3);
  const [ignoreStopWords, setIgnoreStopWords] = useState(true);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const words = input.trim() ? input.trim().split(/\s+/) : [];
    const lines = input.split(/\r?\n/);
    const sentences = input.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const paragraphs = input.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    const cleanWords = (input.toLowerCase().match(/\b[a-z0-9']+\b/g) || []);
    const uniqueWords = new Set(cleanWords).size;
    const avgWordLen = cleanWords.length ? (cleanWords.reduce((s, w) => s + w.length, 0) / cleanWords.length).toFixed(1) : '0.0';

    const freq = new Map<string, number>();
    for (const w of cleanWords) {
      if (w.length < 2) continue;
      if (ignoreStopWords && STOP_WORDS.has(w)) continue;
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    const topKeywords = [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word, count]) => ({
        word,
        count,
        pct: cleanWords.length ? ((count / cleanWords.length) * 100).toFixed(1) : '0.0',
      }));

    return {
      words: words.length,
      uniqueWords,
      avgWordLen,
      chars: input.length,
      charsNoSpace: input.replace(/\s/g, '').length,
      lines: lines.length,
      sentences: sentences.length,
      paragraphs: paragraphs.length,
      readMin: Math.max(1, Math.ceil(words.length / 200)),
      speakMin: Math.max(1, Math.ceil(words.length / 130)),
      topKeywords,
    };
  }, [input, ignoreStopWords]);

  const allCases = useMemo(() => {
    const words = tokenizeWords(input);
    return [
      { label: 'UPPERCASE', val: input.toUpperCase() },
      { label: 'lowercase', val: input.toLowerCase() },
      { label: 'Title Case', val: input.replace(/\w\S*/g, (t) => t[0].toUpperCase() + t.slice(1).toLowerCase()) },
      { label: 'Sentence case', val: input.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase()) },
      { label: 'camelCase', val: words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('') },
      { label: 'PascalCase', val: words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('') },
      { label: 'snake_case', val: words.map((w) => w.toLowerCase()).join('_') },
      { label: 'kebab-case', val: words.map((w) => w.toLowerCase()).join('-') },
      { label: 'CONSTANT_CASE', val: words.map((w) => w.toUpperCase()).join('_') },
      { label: 'dot.case', val: words.map((w) => w.toLowerCase()).join('.') },
      { label: 'path/case', val: words.map((w) => w.toLowerCase()).join('/') },
    ];
  }, [input]);

  const allFancyStyles = useMemo(() => [
    { label: 'Bold Serif', val: mapAlpha(input, 0x1D400, 0x1D41A) },
    { label: 'Bold Sans', val: mapAlpha(input, 0x1D5D4, 0x1D5EE) },
    { label: 'Italic', val: mapAlpha(input, 0x1D434, 0x1D44E) },
    { label: 'Bold Italic', val: mapAlpha(input, 0x1D468, 0x1D482) },
    { label: 'Cursive / Script', val: mapAlpha(input, 0x1D4D0, 0x1D4EA) },
    { label: 'Monospace', val: mapAlpha(input, 0x1D670, 0x1D68A) },
    { label: 'Small Caps', val: Array.from(input.toLowerCase()).map((c) => SMALL_CAPS[c] || c).join('') },
    { label: 'Bubble / Circled', val: mapAlpha(input, 0x24B6, 0x24D0) },
    { label: 'Strikethrough', val: Array.from(input).map((c) => (c === '\n' ? c : c + '\u0336')).join('') },
    { label: 'Upside Down', val: Array.from(input).reverse().map((c) => UPSIDE_DOWN[c] || c).join('') },
  ], [input]);

  const findReplaceResult = useMemo(() => {
    if (preset !== 'find-replace' || !findStr) return { out: input, count: 0, error: '' };
    try {
      const escaped = useRegex ? findStr : findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = wholeWord ? `\\b${escaped}\\b` : escaped;
      const rx = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
      const matches = input.match(rx);
      return { out: input.replace(rx, repStr), count: matches ? matches.length : 0, error: '' };
    } catch (e) {
      return { out: input, count: 0, error: e instanceof Error ? e.message : 'Invalid regex' };
    }
  }, [preset, input, findStr, repStr, caseSensitive, useRegex, wholeWord]);

  const output = useMemo(() => {
    void shuffleSeed;
    const words = tokenizeWords(input);
    const lines = input.split(/\r?\n/);
    switch (preset) {
      case 'text-cleaner': return input.replace(/[^\S\r\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      case 'remove-duplicate-lines': return [...new Set(lines)].join('\n');
      case 'sort-lines': return [...lines].sort((a, b) => a.localeCompare(b)).join('\n');
      case 'reverse-lines': return [...lines].reverse().join('\n');
      case 'shuffle-lines': return [...lines].sort(() => Math.random() - 0.5).join('\n');
      case 'remove-empty-lines': return lines.filter((l) => l.trim() !== '').join('\n');
      case 'trim-whitespace': return lines.map((l) => l.trim()).join('\n');
      case 'remove-extra-spaces': return input.replace(/ {2,}/g, ' ');
      case 'strip-html-tags': return input.replace(/<[^>]+>/g, '');
      case 'smart-quotes': return input.replace(/(^|\s)"/g, '$1\u201C').replace(/"/g, '\u201D').replace(/(^|\s)'/g, '$1\u2018').replace(/'/g, '\u2019');
      case 'extract-urls': return (input.match(/https?:\/\/[^\s]+/g) || []).join('\n') || 'No URLs found';
      case 'extract-emails': return (input.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).join('\n') || 'No emails found';
      case 'extract-hashtags': return (input.match(/#[a-zA-Z0-9_]+/g) || []).join('\n') || 'No hashtags found';
      case 'extract-mentions': return (input.match(/@[a-zA-Z0-9_]+/g) || []).join('\n') || 'No mentions found';
      case 'extract-numbers': return (input.match(/-?\d+(?:\.\d+)?/g) || []).join('\n') || 'No numbers found';
      case 'extract-phone-numbers': return (input.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}|\d{10})/g) || []).join('\n') || 'No phone numbers found';
      case 'camel-case': return words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('');
      case 'pascal-case': return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
      case 'snake-case': return words.map((w) => w.toLowerCase()).join('_');
      case 'kebab-case': case 'slug-generator': return words.map((w) => w.toLowerCase()).join('-');
      case 'constant-case': return words.map((w) => w.toUpperCase()).join('_');
      case 'dot-case': return words.map((w) => w.toLowerCase()).join('.');
      case 'path-case': return words.map((w) => w.toLowerCase()).join('/');
      case 'lowercase': return input.toLowerCase();
      case 'uppercase': case 'case-converter': return input.toUpperCase();
      case 'title-case': return input.replace(/\w\S*/g, (t) => t[0].toUpperCase() + t.slice(1).toLowerCase());
      case 'sentence-case': return input.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
      case 'find-replace': return findReplaceResult.out;
      case 'line-numbers': return lines.map((l, i) => `${String(i + 1).padStart(3, ' ')} | ${l}`).join('\n');
      case 'whitespace-visualizer': return input.replace(/ /g, '·').replace(/\t/g, '→   ').replace(/\n/g, '↵\n');
      case 'lorem-ipsum': {
        const paras = [
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
          'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
          'Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.',
        ];
        return Array.from({ length: loremCount }, (_, i) => paras[i % paras.length]).join('\n\n');
      }
      case 'duplicate-word-finder': {
        const freq = new Map<string, number>();
        input.toLowerCase().match(/\b[a-z0-9]+\b/g)?.forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
        return [...freq.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).map(([w, c]) => `${w}: ${c}x`).join('\n') || 'No duplicate words.';
      }
      case 'repeated-phrase-finder': {
        const ws = input.toLowerCase().match(/\b\w+\b/g) || [];
        const freq = new Map<string, number>();
        for (let i = 0; i < ws.length - 1; i++) {
          const bg = `${ws[i]} ${ws[i + 1]}`;
          freq.set(bg, (freq.get(bg) || 0) + 1);
        }
        return [...freq.entries()].filter(([, c]) => c > 1).map(([p, c]) => `"${p}": ${c}x`).join('\n') || 'No repeated 2-word phrases.';
      }
      case 'bold-text-generator': case 'fancy-text-generator': return mapAlpha(input, 0x1D400, 0x1D41A);
      case 'italic-text-generator': return mapAlpha(input, 0x1D434, 0x1D44E);
      case 'cursive-text-generator': return mapAlpha(input, 0x1D4D0, 0x1D4EA);
      case 'strikethrough-text': return Array.from(input).map((c) => c + '\u0336').join('');
      case 'upside-down-text': return Array.from(input).reverse().map((c) => UPSIDE_DOWN[c] || c).join('');
      case 'small-caps-text': return Array.from(input.toLowerCase()).map((c) => SMALL_CAPS[c] || c).join('');
      case 'bubble-text': return mapAlpha(input, 0x24B6, 0x24D0);
      case 'fancy-to-plain-text': return input.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
      default: return input;
    }
  }, [preset, input, findReplaceResult.out, loremCount, shuffleSeed]);

  const isFancy = preset.includes('fancy') || preset.includes('bold') || preset.includes('italic') || preset.includes('cursive') || preset.includes('bubble') || preset.includes('small-caps') || preset.includes('strikethrough') || preset.includes('upside');

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setInput(await f.text());
    e.target.value = '';
  };

  return (
    <ToolShell
      title={TITLES[preset] || 'Text Utility'}
      subtitle="Instant browser-native text transformation, deep analysis & multi-style Unicode styling"
      icon={isFancy ? Sparkles : Type}
      gradient="from-indigo-500 to-cyan-600 shadow-indigo-200"
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          <input ref={fileRef} type="file" accept=".txt,.md,.csv,.log,.json" onChange={handleUpload} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            <Upload size={13} /> Upload .txt
          </button>
          <button
            onClick={() => setInput('')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-500 hover:text-rose-600"
          >
            <Trash2 size={13} /> Clear
          </button>
          <CopyBtn text={output} label="Copy Result" />
          <button
            onClick={() => downloadText(output, `${preset}.txt`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-xs"
          >
            <Download size={13} /> Download .txt
          </button>
        </div>
      }
    >
      {/* Live KPI Stat Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
        {[
          ['Words', stats.words],
          ['Chars', stats.chars],
          ['No Space', stats.charsNoSpace],
          ['Unique', stats.uniqueWords],
          ['Lines', stats.lines],
          ['Sentences', stats.sentences],
          ['Read Time', `${stats.readMin}m`],
          ['Speak Time', `${stats.speakMin}m`],
        ].map(([k, v]) => (
          <div key={String(k)} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-2.5 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">{k}</span>
            <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono">{v}</p>
          </div>
        ))}
      </div>

      {preset === 'find-replace' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="Find text or regex..." className="px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono" />
            <input value={repStr} onChange={(e) => setRepStr(e.target.value)} placeholder="Replace with..." className="px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs font-mono" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Case Sensitive (Aa)', on: caseSensitive, toggle: () => setCaseSensitive((v) => !v) },
                { label: 'Whole Word', on: wholeWord, toggle: () => setWholeWord((v) => !v) },
                { label: 'Regex (.*)', on: useRegex, toggle: () => setUseRegex((v) => !v) },
              ].map((opt) => (
                <button
                  key={opt.label}
                  onClick={opt.toggle}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${
                    opt.on
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {findReplaceResult.error ? (
              <span className="text-xs font-bold text-rose-600">{findReplaceResult.error}</span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                {findReplaceResult.count} match{findReplaceResult.count === 1 ? '' : 'es'} replaced
              </span>
            )}
          </div>
        </div>
      )}

      {preset === 'shuffle-lines' && (
        <div className="flex justify-end">
          <button onClick={() => setShuffleSeed((s) => s + 1)} className="px-3.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
            Reshuffle Lines
          </button>
        </div>
      )}

      {preset === 'lorem-ipsum' && (
        <label className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex items-center gap-4 text-xs font-bold text-slate-700 dark:text-slate-200">
          <span>Paragraphs ({loremCount})</span>
          <input type="range" min={1} max={15} value={loremCount} onChange={(e) => setLoremCount(Number(e.target.value))} className="flex-1 max-w-xs accent-indigo-600" />
        </label>
      )}

      {preset === 'case-converter' ? (
        <div className="space-y-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
            placeholder="Type or paste text to convert into all 11 cases at once..."
            className="w-full p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {allCases.map((c) => (
              <div key={c.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">{c.label}</span>
                  <CopyBtn text={c.val} />
                </div>
                <p className="text-xs font-mono text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 rounded-xl p-2.5 break-all max-h-24 overflow-y-auto">
                  {c.val || '—'}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : preset === 'fancy-text-generator' ? (
        <div className="space-y-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            placeholder="Type text to preview across all 10 fancy Unicode styles..."
            className="w-full p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allFancyStyles.map((st) => (
              <div key={st.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">{st.label}</span>
                  <CopyBtn text={st.val} />
                </div>
                <p className="text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-950 rounded-xl p-3 break-words">
                  {st.val || '—'}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : ANALYZER_PRESETS.has(preset) ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
              <span>Input Text</span>
              <span className="font-mono text-[11px] text-slate-400">Avg word length: {stats.avgWordLen} chars · {stats.paragraphs} paragraphs</span>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={13}
              placeholder="Paste or type your article, essay, or copy to analyze..."
              className="w-full flex-1 p-3.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-950 rounded-xl text-sm leading-relaxed"
            />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">Top Keyword Density</h3>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 cursor-pointer">
                <input type="checkbox" checked={ignoreStopWords} onChange={(e) => setIgnoreStopWords(e.target.checked)} className="accent-indigo-600" />
                Hide common
              </label>
            </div>
            {stats.topKeywords.length === 0 ? (
              <p className="text-xs text-slate-400">Enter more text to see keyword frequency bars.</p>
            ) : (
              <div className="space-y-2.5">
                {stats.topKeywords.map((kw) => {
                  const maxCount = stats.topKeywords[0].count || 1;
                  const barW = Math.max(8, Math.round((kw.count / maxCount) * 100));
                  return (
                    <div key={kw.word} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-200 truncate">{kw.word}</span>
                        <span className="font-mono text-[11px] text-slate-500">{kw.count}× ({kw.pct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500" style={{ width: `${barW}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : preset === 'text-diff' ? (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              onClick={() => { const tmp = input; setInput(inputB); setInputB(tmp); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              <ArrowLeftRight size={13} /> Swap Inputs
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs" />
            <textarea value={inputB} onChange={(e) => setInputB(e.target.value)} rows={8} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs" />
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-sm leading-relaxed">
            {diffWords(input, inputB).map((p, i) => (
              <span key={i} className={p.added ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 px-0.5 rounded' : p.removed ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 line-through px-0.5 rounded' : ''}>
                {p.value}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-500">Input</span>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={12} className="w-full p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Output</span>
              <CopyBtn text={output} />
            </div>
            <textarea readOnly value={output} rows={12} className="w-full p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-mono" />
          </div>
        </div>
      )}
    </ToolShell>
  );
};
