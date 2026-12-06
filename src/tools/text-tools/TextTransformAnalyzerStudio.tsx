import React, { useState, useMemo } from 'react';
import { diffWords } from 'diff';
import { Type, Sparkles } from 'lucide-react';
import { ToolShell, CopyBtn } from '../shared/ToolShell';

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
  'case-converter': 'Case Converter', 'camel-case': 'camelCase Converter',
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

export const TextTransformAnalyzerStudio: React.FC<{ preset?: TextStudioPreset }> = ({ preset = 'text-analyzer' }) => {
  const [input, setInput] = useState('Zezha Tools makes 550+ client-side utilities run fast!\nVisit https://zezhatools.com or email hello@zezha.in #PrivacyFirst @zezha_tech');
  const [inputB, setInputB] = useState('Zezha Tools makes 550+ private browser utilities run fast!');
  const [findStr, setFindStr] = useState('fast');
  const [repStr, setRepStr] = useState('instant');
  const [loremCount, setLoremCount] = useState(3);

  const stats = useMemo(() => {
    const words = input.trim() ? input.trim().split(/\s+/) : [];
    const lines = input.split(/\r?\n/);
    const sentences = input.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const paragraphs = input.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    return {
      words: words.length,
      chars: input.length,
      charsNoSpace: input.replace(/\s/g, '').length,
      lines: lines.length,
      sentences: sentences.length,
      paragraphs: paragraphs.length,
      readMin: Math.max(1, Math.ceil(words.length / 200)),
    };
  }, [input]);

  const output = useMemo(() => {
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
      case 'find-replace': return findStr ? input.split(findStr).join(repStr) : input;
      case 'line-numbers': return lines.map((l, i) => `${String(i + 1).padStart(3, ' ')} | ${l}`).join('\n');
      case 'whitespace-visualizer': return input.replace(/ /g, '·').replace(/\t/g, '→   ').replace(/\n/g, '↵\n');
      case 'lorem-ipsum': {
        const para = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.';
        return Array.from({ length: loremCount }, () => para).join('\n\n');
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
  }, [preset, input, findStr, repStr, loremCount]);

  const isFancy = preset.includes('fancy') || preset.includes('bold') || preset.includes('italic') || preset.includes('cursive') || preset.includes('bubble') || preset.includes('small-caps') || preset.includes('strikethrough') || preset.includes('upside');

  return (
    <ToolShell
      title={TITLES[preset] || 'Text Utility'}
      subtitle="Instant browser-native text transformation, analysis & Unicode styling"
      icon={isFancy ? Sparkles : Type}
      gradient="from-indigo-500 to-cyan-600 shadow-indigo-200"
      actions={<CopyBtn text={output} label="Copy Result" />}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
        {[
          ['Words', stats.words], ['Chars', stats.chars], ['No Space', stats.charsNoSpace],
          ['Lines', stats.lines], ['Sentences', stats.sentences], ['Paragraphs', stats.paragraphs], ['Read Time', `${stats.readMin} min`],
        ].map(([k, v]) => (
          <div key={String(k)} className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">{k}</span>
            <p className="text-base font-extrabold text-slate-900">{v}</p>
          </div>
        ))}
      </div>

      {preset === 'find-replace' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <input value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="Find..." className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
          <input value={repStr} onChange={(e) => setRepStr(e.target.value)} placeholder="Replace with..." className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
        </div>
      )}

      {preset === 'lorem-ipsum' && (
        <label className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center gap-3 text-xs font-bold text-slate-700">
          Paragraphs ({loremCount})
          <input type="range" min={1} max={15} value={loremCount} onChange={(e) => setLoremCount(Number(e.target.value))} className="accent-indigo-600" />
        </label>
      )}

      {preset === 'text-diff' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="p-3 bg-white border border-slate-200 rounded-2xl text-xs" />
            <textarea value={inputB} onChange={(e) => setInputB(e.target.value)} rows={8} className="p-3 bg-white border border-slate-200 rounded-2xl text-xs" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-sm leading-relaxed">
            {diffWords(input, inputB).map((p, i) => (
              <span key={i} className={p.added ? 'bg-emerald-100 text-emerald-800 px-0.5 rounded' : p.removed ? 'bg-rose-100 text-rose-800 line-through px-0.5 rounded' : ''}>
                {p.value}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={11} className="p-3.5 bg-white border border-slate-200 rounded-2xl text-xs font-mono" />
          <textarea readOnly value={output} rows={11} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono" />
        </div>
      )}
    </ToolShell>
  );
};
