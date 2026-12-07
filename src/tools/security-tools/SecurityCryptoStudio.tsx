import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield, Lock, Unlock, KeyRound, EyeOff, RefreshCw, Download, CheckCircle2, AlertTriangle, Loader2
} from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { downloadBlob, downloadText, formatBytes } from '../shared/download';

export type SecurityPreset =
  | 'password-generator' | 'passphrase-generator' | 'random-string' | 'secret-generator'
  | 'random-hex' | 'random-base64' | 'pin-generator' | 'text-redactor' | 'jwt-inspect'
  | 'file-hash' | 'encrypt-file' | 'decrypt-file' | 'encrypt-text' | 'decrypt-text'
  | 'totp-generator' | 'key-pair-generator' | 'ssh-key-generator' | 'rsa-key-generator';

const TITLES: Record<SecurityPreset, string> = {
  'password-generator': 'Strong Password Generator',
  'passphrase-generator': 'Diceware Passphrase Generator',
  'random-string': 'Random String Generator',
  'secret-generator': 'API Secret & Key Generator',
  'random-hex': 'Cryptographic Hex Generator',
  'random-base64': 'Cryptographic Base64 Generator',
  'pin-generator': 'Random PIN Generator',
  'text-redactor': 'PII Text Redactor',
  'jwt-inspect': 'JWT Claims & Security Inspector',
  'file-hash': 'File Hash Checksum & Verifier',
  'encrypt-file': 'Encrypt File (AES-256-GCM)',
  'decrypt-file': 'Decrypt File (AES-256-GCM)',
  'encrypt-text': 'Encrypt Text (AES-256-GCM)',
  'decrypt-text': 'Decrypt Text (AES-256-GCM)',
  'totp-generator': 'TOTP 2FA Code Generator',
  'key-pair-generator': 'ECDSA P-256 Key Pair Generator',
  'ssh-key-generator': 'Ed25519 / ECDSA SSH-Style Key Generator',
  'rsa-key-generator': 'RSA-2048 Key Pair Generator (PEM)',
};

const WORDS = [
  'amber','anchor','atlas','aurora','beacon','breeze','canyon','cedar','cipher','cobalt','comet','coral',
  'crystal','delta','dune','echo','ember','falcon','fjord','glacier','harbor','horizon','indigo','ivory',
  'jasper','kestrel','lantern','lotus','meadow','meteor','nebula','nordic','obsidian','onyx','orbit','prism',
  'quartz','raven','ripple','saffron','solstice','summit','timber','topaz','velvet','vertex','zephyr','zenith',
];

function toB64(bytes: Uint8Array): string {
  let s = '';
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s);
}
function fromB64(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function toPem(label: string, buf: ArrayBuffer): string {
  const b64 = toB64(new Uint8Array(buf)).match(/.{1,64}/g)?.join('\n') || '';
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}
function decodeB32(secret: string): Uint8Array {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = secret.toUpperCase().replace(/=+$/, '').replace(/[^A-Z2-7]/g, '');
  let bits = 0, val = 0;
  const out: number[] = [];
  for (const ch of clean) {
    val = (val << 5) | alpha.indexOf(ch);
    bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
function randomBase32(len = 20): string {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const rnd = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(rnd, (x) => alpha[x % alpha.length]).join('');
}

async function deriveAesKey(pass: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function estimateCrackTime(bits: number): { label: string; strength: string; color: string; pct: number } {
  // Assume 10^10 offline GPU guesses/sec
  const secs = Math.pow(2, Math.max(0, bits - 1)) / 1e10;
  let label = 'Instant';
  if (secs < 1) label = 'Instant';
  else if (secs < 60) label = `${Math.round(secs)} seconds`;
  else if (secs < 3600) label = `${Math.round(secs / 60)} minutes`;
  else if (secs < 86400) label = `${Math.round(secs / 3600)} hours`;
  else if (secs < 31536000) label = `${Math.round(secs / 86400)} days`;
  else if (secs < 3.15e10) label = `${Math.round(secs / 31536000).toLocaleString()} years`;
  else if (secs < 3.15e13) label = `${Math.round(secs / 3.15e10).toLocaleString()} millennia`;
  else label = 'Centuries+ (Heat death)';

  if (bits < 40) return { label, strength: 'Weak', color: 'bg-rose-500', pct: 25 };
  if (bits < 60) return { label, strength: 'Fair', color: 'bg-amber-500', pct: 50 };
  if (bits < 80) return { label, strength: 'Strong', color: 'bg-emerald-500', pct: 75 };
  if (bits < 110) return { label, strength: 'Very Strong', color: 'bg-indigo-600', pct: 90 };
  return { label, strength: 'Unbreakable', color: 'bg-violet-600', pct: 100 };
}

export const SecurityCryptoStudio: React.FC<{ preset?: SecurityPreset }> = ({ preset = 'password-generator' }) => {
  const [length, setLength] = useState(preset === 'pin-generator' ? 6 : preset === 'passphrase-generator' ? 5 : 20);
  const [nonce, setNonce] = useState(0);
  const [bulkCount, setBulkCount] = useState<1 | 5>(1);

  // Charset options for password/secret/random-string
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useDigits, setUseDigits] = useState(true);
  const [useSymbols, setUseSymbols] = useState(preset !== 'random-string');
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [phraseSep, setPhraseSep] = useState('-');
  const [phraseCap, setPhraseCap] = useState(false);

  const [passphrase, setPassphrase] = useState('my-strong-secret-password');
  const [textIn, setTextIn] = useState(
    preset === 'jwt-inspect'
      ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ6ZXpoYS0xMjMiLCJuYW1lIjoiWmV6aGEgVXNlciIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc3MDAwMDAwMCwiZXhwIjoxOTAwMDAwMDAwfQ.sample-signature'
      : 'Email: alice@example.com | Phone: +1-555-234-5678 | IP: 192.168.1.10 | Card: 4532-1190-8821-4432'
  );
  const [textOut, setTextOut] = useState('');

  // Redactor selective rules
  const [redactEmail, setRedactEmail] = useState(true);
  const [redactPhone, setRedactPhone] = useState(true);
  const [redactIp, setRedactIp] = useState(true);
  const [redactCard, setRedactCard] = useState(true);

  // TOTP
  const [totpSecret, setTotpSecret] = useState('JBSWY3DPEHPK3PXP');
  const [totpCode, setTotpCode] = useState('000000');
  const [totpRem, setTotpRem] = useState(30);

  // Keys & file hashes
  const [keysOut, setKeysOut] = useState<{ pub: string; priv: string } | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const [fileHashes, setFileHashes] = useState<{ name: string; size: number; sha1: string; sha256: string; sha512: string }[]>([]);
  const [expectedHash, setExpectedHash] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    setLength(preset === 'pin-generator' ? 6 : preset === 'passphrase-generator' ? 5 : 20);
    setUseSymbols(preset !== 'random-string');
  }, [preset]);

  const { secrets, entropyBits } = useMemo(() => {
    void nonce;
    const makeOne = (): { val: string; bits: number } => {
      if (preset === 'passphrase-generator') {
        const rnd = crypto.getRandomValues(new Uint32Array(length));
        const words = Array.from(rnd, (x) => {
          const w = WORDS[x % WORDS.length];
          return phraseCap ? w[0].toUpperCase() + w.slice(1) : w;
        });
        return { val: words.join(phraseSep), bits: Math.round(length * Math.log2(WORDS.length)) };
      }
      if (preset === 'random-hex') {
        const rnd = crypto.getRandomValues(new Uint8Array(length));
        return {
          val: Array.from(rnd, (b) => b.toString(16).padStart(2, '0')).join(''),
          bits: length * 8,
        };
      }
      if (preset === 'random-base64') {
        return { val: toB64(crypto.getRandomValues(new Uint8Array(length))), bits: length * 8 };
      }
      if (preset === 'pin-generator') {
        const charset = '0123456789';
        const rnd = crypto.getRandomValues(new Uint32Array(length));
        return { val: Array.from(rnd, (x) => charset[x % charset.length]).join(''), bits: Math.round(length * Math.log2(10)) };
      }

      let pool = '';
      if (useUpper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (useLower) pool += 'abcdefghijklmnopqrstuvwxyz';
      if (useDigits) pool += '0123456789';
      if (useSymbols) pool += '!@#$%^&*()-_=+[]{}';
      if (excludeAmbiguous) pool = pool.replace(/[0O1lI]/g, '');
      if (!pool) pool = 'abcdefghijklmnopqrstuvwxyz0123456789';
      const rnd = crypto.getRandomValues(new Uint32Array(length));
      return {
        val: Array.from(rnd, (x) => pool[x % pool.length]).join(''),
        bits: Math.round(length * Math.log2(pool.length)),
      };
    };

    const list = Array.from({ length: bulkCount }, () => makeOne());
    return { secrets: list.map((x) => x.val), entropyBits: list[0]?.bits || 0 };
  }, [preset, length, nonce, bulkCount, useUpper, useLower, useDigits, useSymbols, excludeAmbiguous, phraseSep, phraseCap]);

  useEffect(() => {
    if (preset !== 'totp-generator') return;
    const tick = async () => {
      const epoch = Math.floor(Date.now() / 1000);
      setTotpRem(30 - (epoch % 30));
      const counter = Math.floor(epoch / 30);
      const buf = new ArrayBuffer(8);
      new DataView(buf).setUint32(4, counter, false);
      const keyBytes = decodeB32(totpSecret);
      if (keyBytes.length === 0) return;
      const key = await crypto.subtle.importKey('raw', keyBytes as BufferSource, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
      const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
      const off = hmac[hmac.length - 1] & 0x0f;
      const code = (((hmac[off] & 0x7f) << 24) | ((hmac[off + 1] & 0xff) << 16) | ((hmac[off + 2] & 0xff) << 8) | (hmac[off + 3] & 0xff)) % 1_000_000;
      setTotpCode(String(code).padStart(6, '0'));
    };
    void tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [preset, totpSecret]);

  const runTextCrypto = async (encrypt: boolean) => {
    setErr('');
    try {
      if (encrypt) {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveAesKey(passphrase, salt);
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(textIn)));
        const packed = new Uint8Array(28 + cipher.length);
        packed.set(salt, 0);
        packed.set(iv, 16);
        packed.set(cipher, 28);
        setTextOut(toB64(packed));
      } else {
        const packed = fromB64(textIn);
        const salt = packed.slice(0, 16);
        const iv = packed.slice(16, 28);
        const cipher = packed.slice(28);
        const key = await deriveAesKey(passphrase, salt);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
        setTextOut(new TextDecoder().decode(plain));
      }
    } catch {
      setErr('Decryption failed: wrong password or corrupted ciphertext.');
    }
  };

  const runFileCrypto = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setErr('');
    try {
      if (preset === 'file-hash') {
        const buf = await f.arrayBuffer();
        const [d1, d256, d512] = await Promise.all([
          crypto.subtle.digest('SHA-1', buf),
          crypto.subtle.digest('SHA-256', buf),
          crypto.subtle.digest('SHA-512', buf),
        ]);
        const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
        setFileHashes([{ name: f.name, size: f.size, sha1: hex(d1), sha256: hex(d256), sha512: hex(d512) }]);
      } else if (preset === 'encrypt-file') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveAesKey(passphrase, salt);
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await f.arrayBuffer()));
        const out = new Uint8Array(28 + cipher.length);
        out.set(salt, 0);
        out.set(iv, 16);
        out.set(cipher, 28);
        downloadBlob(new Blob([out.buffer], { type: 'application/octet-stream' }), `${f.name}.enc`);
      } else if (preset === 'decrypt-file') {
        const buf = new Uint8Array(await f.arrayBuffer());
        const key = await deriveAesKey(passphrase, buf.slice(0, 16));
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(16, 28) }, key, buf.slice(28));
        downloadBlob(new Blob([plain]), f.name.replace(/\.enc$/i, '') || 'decrypted.bin');
      }
    } catch {
      setErr('Operation failed (check passphrase for decryption).');
    }
  };

  const genKeyPair = async () => {
    setGenLoading(true);
    try {
      const alg = preset === 'rsa-key-generator'
        ? { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
        : { name: 'ECDSA', namedCurve: 'P-256' };
      const kp = await crypto.subtle.generateKey(alg, true, preset === 'rsa-key-generator' ? ['encrypt', 'decrypt'] : ['sign', 'verify']);
      const [pub, priv] = await Promise.all([crypto.subtle.exportKey('spki', kp.publicKey), crypto.subtle.exportKey('pkcs8', kp.privateKey)]);
      setKeysOut({ pub: toPem('PUBLIC KEY', pub), priv: toPem('PRIVATE KEY', priv) });
    } finally {
      setGenLoading(false);
    }
  };

  const isGen = ['password-generator', 'passphrase-generator', 'random-string', 'secret-generator', 'random-hex', 'random-base64', 'pin-generator'].includes(preset);
  const isCharsetGen = ['password-generator', 'secret-generator', 'random-string'].includes(preset);
  const strengthInfo = estimateCrackTime(entropyBits);

  const redactionResult = useMemo(() => {
    let out = textIn;
    let count = 0;
    const applyRx = (rx: RegExp, token: string) => {
      out = out.replace(rx, () => { count++; return token; });
    };
    if (redactEmail) applyRx(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');
    if (redactCard) applyRx(/\b(?:\d{4}[-\s]?){3}\d{4}\b/g, '[REDACTED_CARD]');
    if (redactIp) applyRx(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[REDACTED_IP]');
    if (redactPhone) applyRx(/(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}/g, '[REDACTED_PHONE]');
    return { out, count };
  }, [textIn, redactEmail, redactPhone, redactIp, redactCard]);

  const jwtParsed = useMemo(() => {
    if (preset !== 'jwt-inspect') return null;
    const parts = textIn.trim().split('.');
    if (parts.length < 2) return { error: 'Paste a valid 3-part JWT token (header.payload.signature) to inspect claims.' };
    try {
      const dec = (s: string) => {
        const norm = s.replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(norm.padEnd(Math.ceil(norm.length / 4) * 4, '='))) as Record<string, unknown>;
      };
      const header = dec(parts[0]);
      const payload = dec(parts[1]);
      const nowSec = Math.floor(Date.now() / 1000);
      const exp = typeof payload.exp === 'number' ? payload.exp : null;
      const iat = typeof payload.iat === 'number' ? payload.iat : null;
      return {
        header,
        payload,
        signature: parts[2] || '',
        expired: exp !== null ? exp < nowSec : null,
        expDate: exp !== null ? new Date(exp * 1000).toLocaleString() : null,
        iatDate: iat !== null ? new Date(iat * 1000).toLocaleString() : null,
      };
    } catch {
      return { error: 'Invalid Base64Url JWT payload.' };
    }
  }, [preset, textIn]);

  // SVG countdown ring for TOTP
  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - totpRem / 30);
  const ringColor = totpRem <= 5 ? '#e11d48' : totpRem <= 10 ? '#d97706' : '#4f46e5';

  return (
    <ToolShell
      title={TITLES[preset]}
      subtitle="Cryptographically secure Web Crypto API execution — zero network calls"
      icon={preset.includes('encrypt') ? Lock : preset.includes('decrypt') ? Unlock : preset === 'text-redactor' ? EyeOff : preset.includes('key') ? KeyRound : Shield}
      gradient="from-emerald-600 to-indigo-700 shadow-emerald-200"
    >
      {err && <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">{err}</div>}

      {isGen && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-3 flex-1 min-w-[220px]">
              <span className="whitespace-nowrap">{preset === 'passphrase-generator' ? 'Words' : preset === 'random-hex' || preset === 'random-base64' ? 'Bytes' : 'Length'}: <span className="font-mono text-indigo-600">{length}</span></span>
              <input
                type="range"
                min={preset === 'passphrase-generator' ? 3 : 4}
                max={preset === 'passphrase-generator' ? 12 : 64}
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
              />
            </label>

            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
              {([1, 5] as const).map((cnt) => (
                <button
                  key={cnt}
                  onClick={() => setBulkCount(cnt)}
                  className={`px-3 py-1 rounded-lg ${bulkCount === cnt ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500'}`}
                >
                  {cnt === 1 ? 'Single' : 'Bulk 5×'}
                </button>
              ))}
            </div>
          </div>

          {isCharsetGen && (
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'A–Z Upper', on: useUpper, toggle: () => setUseUpper((v) => !v) },
                { label: 'a–z Lower', on: useLower, toggle: () => setUseLower((v) => !v) },
                { label: '0–9 Digits', on: useDigits, toggle: () => setUseDigits((v) => !v) },
                { label: '!@# Symbols', on: useSymbols, toggle: () => setUseSymbols((v) => !v) },
                { label: 'No Ambiguous (0O1lI)', on: excludeAmbiguous, toggle: () => setExcludeAmbiguous((v) => !v) },
              ].map((o) => (
                <button
                  key={o.label}
                  onClick={o.toggle}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                    o.on
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}

          {preset === 'passphrase-generator' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-600 dark:text-slate-300">Separator:</span>
              {['-', '_', '.', ' '].map((sep) => (
                <button
                  key={sep}
                  onClick={() => setPhraseSep(sep)}
                  className={`px-2.5 py-1 rounded-lg border font-mono font-bold ${
                    phraseSep === sep ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600'
                  }`}
                >
                  {sep === ' ' ? 'Space' : sep}
                </button>
              ))}
              <label className="flex items-center gap-1.5 ml-2 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={phraseCap} onChange={(e) => setPhraseCap(e.target.checked)} className="accent-indigo-600" />
                Capitalize Words
              </label>
            </div>
          )}

          {/* Entropy & Crack-Time Gauge */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 dark:text-slate-200">Entropy: <span className="font-mono text-indigo-600 dark:text-indigo-400">{entropyBits} bits</span></span>
                <span className={`px-2 py-0.5 rounded-full text-white text-[10px] font-bold ${strengthInfo.color}`}>
                  {strengthInfo.strength}
                </span>
              </div>
              <span className="text-[11px] text-slate-500">Offline GPU crack time: <strong className="text-slate-700 dark:text-slate-200">{strengthInfo.label}</strong></span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${strengthInfo.color}`} style={{ width: `${strengthInfo.pct}%` }} />
            </div>
          </div>

          {/* Generated Outputs */}
          <div className="space-y-2">
            {secrets.map((sec, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-slate-900 text-emerald-400 font-mono text-sm break-all flex items-center justify-between gap-2">
                <span>{sec}</span>
                <div className="flex gap-1.5 shrink-0">
                  {i === 0 && (
                    <button onClick={() => setNonce((n) => n + 1)} title="Regenerate" className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white">
                      <RefreshCw size={14} />
                    </button>
                  )}
                  <CopyBtn text={sec} />
                </div>
              </div>
            ))}
          </div>

          {bulkCount > 1 && (
            <div className="flex justify-between items-center pt-1">
              <button onClick={() => setNonce((n) => n + 1)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200">
                <RefreshCw size={13} /> Regenerate All 5
              </button>
              <CopyBtn text={secrets.join('\n')} label="Copy All 5" />
            </div>
          )}
        </div>
      )}

      {preset === 'totp-generator' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-5 flex flex-col items-center">
          <div className="w-full max-w-md flex gap-2">
            <input
              value={totpSecret}
              onChange={(e) => setTotpSecret(e.target.value)}
              placeholder="Base32 Secret (e.g. JBSWY3DPEHPK3PXP)"
              className="flex-1 px-3.5 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl font-mono text-xs text-center"
            />
            <button
              onClick={() => setTotpSecret(randomBase32(20))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Random
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Circular SVG Countdown Ring */}
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                <circle cx="56" cy="56" r={ringRadius} fill="none" stroke="currentColor" strokeWidth="8" className="text-slate-100 dark:text-slate-800" />
                <circle
                  cx="56" cy="56" r={ringRadius} fill="none"
                  stroke={ringColor} strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={ringCirc} strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-xl font-black font-mono text-slate-800 dark:text-slate-100">{totpRem}s</span>
                <span className="block text-[10px] font-bold text-slate-400 uppercase">left</span>
              </div>
            </div>

            <div className="text-center sm:text-left space-y-2">
              <div className="text-4xl sm:text-5xl font-black font-mono tracking-widest text-indigo-700 dark:text-indigo-400">
                {totpCode.slice(0, 3)} {totpCode.slice(3)}
              </div>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <CopyBtn text={totpCode} label="Copy 6-Digit Code" />
              </div>
            </div>
          </div>
        </div>
      )}

      {['key-pair-generator', 'ssh-key-generator', 'rsa-key-generator'].includes(preset) && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <button
            onClick={genKeyPair}
            disabled={genLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md disabled:opacity-60"
          >
            {genLoading ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
            Generate New {preset === 'rsa-key-generator' ? 'RSA-2048' : 'ECDSA P-256'} Key Pair
          </button>
          {keysOut && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-emerald-700 dark:text-emerald-400">Public Key (SPKI PEM)</span>
                  <div className="flex gap-1.5">
                    <CopyBtn text={keysOut.pub} />
                    <button onClick={() => downloadText(keysOut.pub, 'public_key.pem')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                      <Download size={12} /> .pem
                    </button>
                  </div>
                </div>
                <textarea readOnly value={keysOut.pub} rows={9} className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-[11px]" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-rose-700 dark:text-rose-400">Private Key (PKCS#8 PEM — Keep Secret)</span>
                  <div className="flex gap-1.5">
                    <CopyBtn text={keysOut.priv} />
                    <button onClick={() => downloadText(keysOut.priv, 'private_key.pem')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                      <Download size={12} /> .pem
                    </button>
                  </div>
                </div>
                <textarea readOnly value={keysOut.priv} rows={9} className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-[11px]" />
              </div>
            </div>
          )}
        </div>
      )}

      {(preset === 'encrypt-text' || preset === 'decrypt-text') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <input type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="Encryption Passphrase (PBKDF2 100k + AES-256-GCM)" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-xs" />
          <textarea value={textIn} onChange={(e) => setTextIn(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-950 rounded-xl font-mono text-xs" />
          <button onClick={() => runTextCrypto(preset === 'encrypt-text')} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-sm">
            {preset === 'encrypt-text' ? 'Encrypt AES-256-GCM' : 'Decrypt AES-256-GCM'}
          </button>
          {textOut && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-slate-500">Output</span>
                <CopyBtn text={textOut} />
              </div>
              <p className="font-mono text-xs break-all text-slate-800 dark:text-slate-200">{textOut}</p>
            </div>
          )}
        </div>
      )}

      {['file-hash', 'encrypt-file', 'decrypt-file'].includes(preset) && (
        <div className="space-y-4">
          {preset !== 'file-hash' && (
            <input type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="Encryption / Decryption Passphrase" className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs" />
          )}
          <FileDropArea onFiles={runFileCrypto} title="Drop a file to hash or encrypt/decrypt locally" badges={['AES-256-GCM', 'SHA-256', 'SHA-512']} />
          {fileHashes.map((h) => {
            const cleanExp = expectedHash.trim().toLowerCase();
            const matched = cleanExp && (cleanExp === h.sha256 || cleanExp === h.sha512 || cleanExp === h.sha1);
            return (
              <div key={h.name} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-800 dark:text-slate-100">{h.name}</p>
                  <span className="font-mono text-slate-400">{formatBytes(h.size)}</span>
                </div>
                {[
                  ['SHA-256', h.sha256],
                  ['SHA-512', h.sha512],
                  ['SHA-1', h.sha1],
                ].map(([alg, val]) => (
                  <div key={alg} className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold text-indigo-600 uppercase block">{alg}</span>
                      <code className="font-mono break-all text-[11px]">{val}</code>
                    </div>
                    <CopyBtn text={val} />
                  </div>
                ))}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <input
                    value={expectedHash}
                    onChange={(e) => setExpectedHash(e.target.value)}
                    placeholder="Verify checksum — paste expected SHA-256 / SHA-512 / SHA-1 here..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl font-mono text-xs"
                  />
                  {cleanExp && (
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${matched ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                      {matched ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                      {matched ? 'CHECKSUM MATCH VERIFIED' : 'MISMATCH — Hash does not match this file'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {preset === 'text-redactor' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { l: 'Emails', on: redactEmail, t: () => setRedactEmail((v) => !v) },
                { l: 'Phones', on: redactPhone, t: () => setRedactPhone((v) => !v) },
                { l: 'IP Addresses', on: redactIp, t: () => setRedactIp((v) => !v) },
                { l: 'Card Numbers', on: redactCard, t: () => setRedactCard((v) => !v) },
              ].map((r) => (
                <button
                  key={r.l}
                  onClick={r.t}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                    r.on ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {r.l}
                </button>
              ))}
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              {redactionResult.count} sensitive item{redactionResult.count === 1 ? '' : 's'} redacted
            </span>
          </div>
          <textarea value={textIn} onChange={(e) => setTextIn(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-950 rounded-xl font-mono text-xs" />
          <div className="flex justify-end"><CopyBtn text={redactionResult.out} label="Copy Redacted" /></div>
          <pre className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs whitespace-pre-wrap break-all">{redactionResult.out}</pre>
        </div>
      )}

      {preset === 'jwt-inspect' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
          <textarea value={textIn} onChange={(e) => setTextIn(e.target.value)} rows={3} placeholder="Paste JWT token..." className="w-full p-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-950 rounded-xl font-mono text-xs break-all" />
          {jwtParsed && 'error' in jwtParsed ? (
            <p className="text-xs font-semibold text-amber-700 bg-amber-50 p-3 rounded-xl">{jwtParsed.error}</p>
          ) : jwtParsed && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {jwtParsed.expired !== null && (
                  <span className={`px-2.5 py-1 rounded-full font-bold ${jwtParsed.expired ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {jwtParsed.expired ? 'EXPIRED TOKEN' : 'NOT EXPIRED'}
                  </span>
                )}
                {jwtParsed.iatDate && <span className="text-slate-500">Issued: <strong className="text-slate-700 dark:text-slate-200">{jwtParsed.iatDate}</strong></span>}
                {jwtParsed.expDate && <span className="text-slate-500">Expires: <strong className="text-slate-700 dark:text-slate-200">{jwtParsed.expDate}</strong></span>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-1.5">
                  <div className="flex justify-between items-center text-xs font-extrabold text-rose-700 dark:text-rose-300">
                    <span>HEADER (Algorithm &amp; Type)</span>
                    <CopyBtn text={JSON.stringify(jwtParsed.header, null, 2)} />
                  </div>
                  <pre className="font-mono text-xs whitespace-pre-wrap">{JSON.stringify(jwtParsed.header, null, 2)}</pre>
                </div>
                <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                  <div className="flex justify-between items-center text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                    <span>PAYLOAD (Claims)</span>
                    <CopyBtn text={JSON.stringify(jwtParsed.payload, null, 2)} />
                  </div>
                  <pre className="font-mono text-xs whitespace-pre-wrap">{JSON.stringify(jwtParsed.payload, null, 2)}</pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
};
