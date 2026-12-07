import React, { useState, useMemo } from 'react';
import { Binary, Braces } from 'lucide-react';
import { ToolShell, CopyBtn } from '../../shared/ToolShell';
import { isForbiddenObjectKey } from '@/utils/security';

export type EncJsonPreset =
  | 'hex-encoder' | 'hex-decoder' | 'binary-converter' | 'ascii-converter' | 'octal-converter'
  | 'unicode-converter' | 'code-point-converter' | 'base32-encoder' | 'rot13' | 'morse-code'
  | 'unicode-inspector' | 'html-entities' | 'html-decode' | 'base64-decode' | 'url-decoder'
  | 'json-sort-keys' | 'json-unflatten' | 'json-escape' | 'json-unescape' | 'json-to-typescript';

const CFG: Record<EncJsonPreset, { title: string; subtitle: string }> = {
  'hex-encoder': { title: 'Hex Encoder', subtitle: 'Encode UTF-8 text into hexadecimal bytes' },
  'hex-decoder': { title: 'Hex Decoder', subtitle: 'Decode hexadecimal byte strings back to readable UTF-8 text' },
  'binary-converter': { title: 'Text ↔ Binary Converter', subtitle: 'Convert text to 8-bit binary strings and decode back' },
  'ascii-converter': { title: 'Text ↔ ASCII Codes', subtitle: 'Convert characters to decimal ASCII codes and back' },
  'octal-converter': { title: 'Text ↔ Octal Converter', subtitle: 'Convert UTF-8 bytes to octal values and back' },
  'unicode-converter': { title: 'Unicode Escape Converter', subtitle: 'Convert text to \\uXXXX escapes and decode Unicode escapes' },
  'code-point-converter': { title: 'Unicode Code Point Converter', subtitle: 'Convert characters to U+XXXX code points' },
  'base32-encoder': { title: 'Base32 Encoder & Decoder', subtitle: 'RFC 4648 Base32 encoding and decoding for TOTP/secrets' },
  'rot13': { title: 'ROT13 Cipher', subtitle: 'Apply symmetric ROT13 letter rotation cipher instantaneously' },
  'morse-code': { title: 'Morse Code Translator', subtitle: 'Encode text to International Morse code or decode dots & dashes' },
  'unicode-inspector': { title: 'Unicode Character Inspector', subtitle: 'Inspect every character code point, UTF-8 hex, and HTML entity' },
  'html-entities': { title: 'HTML Entity Encoder', subtitle: 'Escape HTML special characters into safe named/numeric entities' },
  'html-decode': { title: 'HTML Entity Decoder', subtitle: 'Decode HTML entities back to plain text' },
  'base64-decode': { title: 'Base64 Decoder', subtitle: 'Decode UTF-8 and URL-safe Base64 payloads locally' },
  'url-decoder': { title: 'URL Decoder', subtitle: 'Decode percent-encoded URL components cleanly' },
  'json-sort-keys': { title: 'JSON Key Sorter', subtitle: 'Recursively sort all object keys in a JSON payload alphabetically' },
  'json-unflatten': { title: 'JSON Unflattener', subtitle: 'Expand dot-notation flat JSON keys into nested objects' },
  'json-escape': { title: 'JSON String Escaper', subtitle: 'Escape quotes, newlines, and tabs for embedding inside JSON' },
  'json-unescape': { title: 'JSON String Unescaper', subtitle: 'Unescape JSON-escaped strings back to readable text' },
  'json-to-typescript': { title: 'JSON to TypeScript Interfaces', subtitle: 'Infer clean nested TypeScript interfaces from any JSON sample' },
};

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---',
  '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.', ' ': '/',
};
const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(bytes: Uint8Array): string {
  let bits = 0, value = 0, out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  while (out.length % 8 !== 0) out += '=';
  return out;
}

function decodeBase32(str: string): string {
  const clean = str.replace(/=+$/, '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    value = (value << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

function sortKeysDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      out[k] = sortKeysDeep((v as Record<string, unknown>)[k]);
    }
    return out;
  }
  return v;
}

function unflattenJson(flat: Record<string, unknown>): Record<string, unknown> {
  const root: Record<string, unknown> = Object.create(null);
  for (const [key, val] of Object.entries(flat)) {
    const parts = key.split('.');
    if (parts.some((p) => isForbiddenObjectKey(p))) continue;
    let cur: Record<string, unknown> = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i];
      if (!Object.prototype.hasOwnProperty.call(cur, seg) || !cur[seg] || typeof cur[seg] !== 'object') {
        cur[seg] = Object.create(null);
      }
      cur = cur[seg] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]] = val;
  }
  return root;
}

function toTs(val: unknown, name = 'Root'): string {
  const extra: string[] = [];
  const walk = (v: unknown, n: string): string => {
    if (v === null) return 'null';
    if (Array.isArray(v)) return v.length ? `${walk(v[0], `${n}Item`)}[]` : 'unknown[]';
    if (typeof v === 'object') {
      const lines = Object.entries(v as Record<string, unknown>).map(([k, sub]) => {
        const safe = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `'${k}'`;
        const childName = k.charAt(0).toUpperCase() + k.slice(1).replace(/[^a-zA-Z0-9]/g, '');
        return `  ${safe}: ${walk(sub, childName || 'Nested')};`;
      });
      extra.push(`export interface ${n} {\n${lines.join('\n')}\n}`);
      return n;
    }
    return typeof v;
  };
  walk(val, name);
  return extra.join('\n\n');
}

export const EncodingJsonTransformStudio: React.FC<{ preset?: EncJsonPreset }> = ({ preset = 'hex-encoder' }) => {
  const cfg = CFG[preset];
  const isJsonMode = preset.startsWith('json-');
  const [reverse, setReverse] = useState(preset.endsWith('-decoder') || preset.endsWith('-decode'));
  const [input, setInput] = useState(
    preset === 'json-unflatten'
      ? '{\n  "user.name": "Abhinav",\n  "user.role": "Engineer",\n  "app.pwa": true\n}'
      : isJsonMode
      ? '{\n  "zebra": 1,\n  "alpha": { "nested": true, "tags": ["fast", "local"] }\n}'
      : preset === 'base64-decode'
      ? 'SGVsbG8gWmV6aGEgVG9vbHMh'
      : preset === 'hex-decoder'
      ? '5a 65 7a 68 61 20 54 6f 6f 6c 73'
      : 'Zezha Tools 🚀'
  );

  const output = useMemo(() => {
    try {
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      if (preset === 'hex-encoder' || preset === 'hex-decoder') {
        if (reverse) {
          const clean = input.replace(/[^0-9a-fA-F]/g, '');
          const bytes = new Uint8Array(clean.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) || []);
          return dec.decode(bytes);
        }
        return Array.from(enc.encode(input)).map((b) => b.toString(16).padStart(2, '0')).join(' ');
      }
      if (preset === 'binary-converter') {
        return reverse
          ? dec.decode(new Uint8Array(input.trim().split(/\s+/).filter(Boolean).map((b) => parseInt(b, 2))))
          : Array.from(enc.encode(input)).map((b) => b.toString(2).padStart(8, '0')).join(' ');
      }
      if (preset === 'ascii-converter') {
        return reverse
          ? input.trim().split(/[\s,]+/).filter(Boolean).map((n) => String.fromCharCode(Number(n))).join('')
          : Array.from(input).map((c) => c.charCodeAt(0)).join(' ');
      }
      if (preset === 'octal-converter') {
        return reverse
          ? dec.decode(new Uint8Array(input.trim().split(/\s+/).filter(Boolean).map((o) => parseInt(o, 8))))
          : Array.from(enc.encode(input)).map((b) => b.toString(8).padStart(3, '0')).join(' ');
      }
      if (preset === 'unicode-converter') {
        return reverse
          ? input.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
          : Array.from(input).map((c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
      }
      if (preset === 'code-point-converter') {
        return Array.from(input).map((c) => `U+${(c.codePointAt(0) || 0).toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
      }
      if (preset === 'base32-encoder') {
        return reverse ? decodeBase32(input) : encodeBase32(enc.encode(input));
      }
      if (preset === 'rot13') {
        return input.replace(/[a-zA-Z]/g, (c) => String.fromCharCode((c <= 'Z' ? 90 : 122) >= c.charCodeAt(0) + 13 ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13));
      }
      if (preset === 'morse-code') {
        return reverse
          ? input.trim().split(' ').map((m) => MORSE_REV[m] ?? '').join('')
          : input.toUpperCase().split('').map((c) => MORSE[c] ?? c).join(' ');
      }
      if (preset === 'unicode-inspector') {
        return Array.from(input).map((ch) => {
          const cp = ch.codePointAt(0) || 0;
          const utf8 = Array.from(enc.encode(ch)).map((b) => b.toString(16).padStart(2, '0')).join(' ');
          return `${ch}  |  U+${cp.toString(16).toUpperCase().padStart(4, '0')}  |  dec:${cp}  |  UTF-8:[${utf8}]  |  &#${cp};`;
        }).join('\n');
      }
      if (preset === 'html-entities') {
        return input.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m));
      }
      if (preset === 'html-decode') {
        const doc = new DOMParser().parseFromString(input, 'text/html');
        return doc.documentElement.textContent ?? '';
      }
      if (preset === 'base64-decode') {
        const b64 = input.trim().replace(/-/g, '+').replace(/_/g, '/');
        const bin = atob(b64);
        return dec.decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
      }
      if (preset === 'url-decoder') return decodeURIComponent(input);
      if (preset === 'json-sort-keys') return JSON.stringify(sortKeysDeep(JSON.parse(input)), null, 2);
      if (preset === 'json-unflatten') return JSON.stringify(unflattenJson(JSON.parse(input)), null, 2);
      if (preset === 'json-escape') return JSON.stringify(input);
      if (preset === 'json-unescape') return String(JSON.parse(input.startsWith('"') ? input : `"${input}"`));
      if (preset === 'json-to-typescript') return toTs(JSON.parse(input), 'Root');
      return input;
    } catch (e) {
      return `Error: ${e instanceof Error ? e.message : 'Conversion failed'}`;
    }
  }, [input, preset, reverse]);

  const canReverse = ['hex-encoder', 'hex-decoder', 'binary-converter', 'ascii-converter', 'octal-converter', 'unicode-converter', 'base32-encoder', 'morse-code'].includes(preset);

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={isJsonMode ? Braces : Binary}
      gradient="from-cyan-500 to-indigo-600 shadow-cyan-200"
      actions={
        <div className="flex gap-2">
          {canReverse && (
            <button onClick={() => setReverse((r) => !r)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
              {reverse ? 'Mode: Decode → Text' : 'Mode: Text → Encode'}
            </button>
          )}
          <CopyBtn text={output} label="Copy Output" />
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
          <span className="text-xs font-bold text-slate-600">Input</span>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={12} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
          <span className="text-xs font-bold text-slate-600">Output</span>
          <textarea readOnly value={output} rows={12} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs" />
        </div>
      </div>
    </ToolShell>
  );
};
