import React, { useState, useEffect, useMemo } from 'react';
import { Shield, Lock, Unlock, KeyRound, EyeOff, RefreshCw } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { downloadBlob } from '../shared/download';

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
  'file-hash': 'File Hash Checksum (SHA-256 / SHA-512)',
  'encrypt-file': 'Encrypt File (AES-256-GCM)',
  'decrypt-file': 'Decrypt File (AES-256-GCM)',
  'encrypt-text': 'Encrypt Text (AES-256-GCM)',
  'decrypt-text': 'Decrypt Text (AES-256-GCM)',
  'totp-generator': 'TOTP 2FA Code Generator',
  'key-pair-generator': 'ECDSA P-256 Key Pair Generator',
  'ssh-key-generator': 'Ed25519 / ECDSA SSH-Style Key Generator',
  'rsa-key-generator': 'RSA-2048 Key Pair Generator (PEM)',
};

const WORDS = ['amber','anchor','atlas','beacon','cedar','cobalt','comet','coral','delta','ember','falcon','fjord','glacier','harbor','indigo','jasper','kestrel','lantern','meadow','nebula','obsidian','onyx','prism','quartz','ripple','saffron','summit','timber','velvet','zenith'];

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

export const SecurityCryptoStudio: React.FC<{ preset?: SecurityPreset }> = ({ preset = 'password-generator' }) => {
  const [length, setLength] = useState(preset === 'pin-generator' ? 6 : preset === 'passphrase-generator' ? 5 : 20);
  const [nonce, setNonce] = useState(0);
  const [passphrase, setPassphrase] = useState('my-strong-secret-password');
  const [textIn, setTextIn] = useState(
    preset === 'jwt-inspect'
      ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ6ZXpoYS0xMjMiLCJuYW1lIjoiWmV6aGEgVXNlciIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc3MDAwMDAwMH0.sample-signature'
      : 'Email: alice@example.com | Phone: +1-555-234-5678 | IP: 192.168.1.10'
  );
  const [textOut, setTextOut] = useState('');
  const [totpSecret, setTotpSecret] = useState('JBSWY3DPEHPK3PXP');
  const [totpCode, setTotpCode] = useState('000000');
  const [totpRem, setTotpRem] = useState(30);
  const [keysOut, setKeysOut] = useState<{ pub: string; priv: string } | null>(null);
  const [fileHashes, setFileHashes] = useState<{ name: string; sha256: string; sha512: string }[]>([]);
  const [err, setErr] = useState('');

  const generatedSecret = useMemo(() => {
    void nonce;
    if (preset === 'passphrase-generator') {
      const rnd = crypto.getRandomValues(new Uint32Array(length));
      return Array.from(rnd, (x) => WORDS[x % WORDS.length]).join('-');
    }
    if (preset === 'random-hex') {
      const rnd = crypto.getRandomValues(new Uint8Array(length));
      return Array.from(rnd, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    if (preset === 'random-base64') {
      return toB64(crypto.getRandomValues(new Uint8Array(length)));
    }
    const charset =
      preset === 'pin-generator'
        ? '0123456789'
        : preset === 'random-string'
        ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
        : 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+';
    const rnd = crypto.getRandomValues(new Uint32Array(length));
    return Array.from(rnd, (x) => charset[x % charset.length]).join('');
  }, [preset, length, nonce]);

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
        const [d256, d512] = await Promise.all([crypto.subtle.digest('SHA-256', buf), crypto.subtle.digest('SHA-512', buf)]);
        const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
        setFileHashes([{ name: f.name, sha256: hex(d256), sha512: hex(d512) }]);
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
      setErr('Operation failed (check password for decryption).');
    }
  };

  const genKeyPair = async () => {
    const alg = preset === 'rsa-key-generator'
      ? { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
      : { name: 'ECDSA', namedCurve: 'P-256' };
    const kp = await crypto.subtle.generateKey(alg, true, preset === 'rsa-key-generator' ? ['encrypt', 'decrypt'] : ['sign', 'verify']);
    const [pub, priv] = await Promise.all([crypto.subtle.exportKey('spki', kp.publicKey), crypto.subtle.exportKey('pkcs8', kp.privateKey)]);
    setKeysOut({ pub: toPem('PUBLIC KEY', pub), priv: toPem('PRIVATE KEY', priv) });
  };

  const isGen = ['password-generator', 'passphrase-generator', 'random-string', 'secret-generator', 'random-hex', 'random-base64', 'pin-generator'].includes(preset);
  const redactedText = textIn
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[REDACTED_IP]')
    .replace(/(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}/g, '[REDACTED_PHONE]');

  return (
    <ToolShell
      title={TITLES[preset]}
      subtitle="Cryptographically secure Web Crypto API execution (zero server calls)"
      icon={preset.includes('encrypt') ? Lock : preset.includes('decrypt') ? Unlock : preset === 'text-redactor' ? EyeOff : preset.includes('key') ? KeyRound : Shield}
      gradient="from-emerald-600 to-indigo-700 shadow-emerald-200"
    >
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">{err}</div>}

      {isGen && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <label className="text-xs font-bold text-slate-600 flex items-center gap-3">
            Length / Words ({length})
            <input type="range" min={4} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} className="flex-1 accent-indigo-600" />
          </label>
          <div className="p-4 rounded-xl bg-slate-900 text-emerald-400 font-mono text-sm break-all flex items-center justify-between gap-2">
            <span>{generatedSecret}</span>
            <div className="flex gap-1.5 shrink-0">
              <button onClick={() => setNonce((n) => n + 1)} className="p-2 rounded-lg bg-slate-800 text-white"><RefreshCw size={14} /></button>
              <CopyBtn text={generatedSecret} />
            </div>
          </div>
        </div>
      )}

      {preset === 'totp-generator' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4 text-center">
          <input value={totpSecret} onChange={(e) => setTotpSecret(e.target.value)} placeholder="Base32 Secret" className="w-full max-w-md px-3.5 py-2 border border-slate-200 rounded-xl font-mono text-xs text-center" />
          <div className="text-4xl font-black font-mono tracking-widest text-indigo-700">{totpCode.slice(0, 3)} {totpCode.slice(3)}</div>
          <p className="text-xs text-slate-500">Refreshes in {totpRem}s</p>
        </div>
      )}

      {['key-pair-generator', 'ssh-key-generator', 'rsa-key-generator'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <button onClick={genKeyPair} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md">Generate New Key Pair</button>
          {keysOut && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><div className="flex justify-between mb-1 text-xs font-bold"><span>Public Key</span><CopyBtn text={keysOut.pub} /></div><textarea readOnly value={keysOut.pub} rows={8} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]" /></div>
              <div><div className="flex justify-between mb-1 text-xs font-bold"><span>Private Key</span><CopyBtn text={keysOut.priv} /></div><textarea readOnly value={keysOut.priv} rows={8} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]" /></div>
            </div>
          )}
        </div>
      )}

      {(preset === 'encrypt-text' || preset === 'decrypt-text') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
          <input type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="Encryption Passphrase" className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs" />
          <textarea value={textIn} onChange={(e) => setTextIn(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
          <button onClick={() => runTextCrypto(preset === 'encrypt-text')} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
            {preset === 'encrypt-text' ? 'Encrypt AES-256-GCM' : 'Decrypt AES-256-GCM'}
          </button>
          {textOut && (
            <div className="p-3 rounded-xl bg-slate-50 space-y-2">
              <CopyBtn text={textOut} />
              <p className="font-mono text-xs break-all">{textOut}</p>
            </div>
          )}
        </div>
      )}

      {['file-hash', 'encrypt-file', 'decrypt-file'].includes(preset) && (
        <div className="space-y-4">
          {preset !== 'file-hash' && (
            <input type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="Passphrase" className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs" />
          )}
          <FileDropArea onFiles={runFileCrypto} title="Drop a file to hash or encrypt/decrypt locally" badges={['AES-256-GCM', 'SHA-256']} />
          {fileHashes.map((h) => (
            <div key={h.name} className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-2">
              <p className="font-bold text-slate-800">{h.name}</p>
              <div className="flex items-center justify-between gap-2 bg-slate-50 p-2 rounded-lg"><code className="font-mono break-all">SHA-256: {h.sha256}</code><CopyBtn text={h.sha256} /></div>
              <div className="flex items-center justify-between gap-2 bg-slate-50 p-2 rounded-lg"><code className="font-mono break-all">SHA-512: {h.sha512}</code><CopyBtn text={h.sha512} /></div>
            </div>
          ))}
        </div>
      )}

      {(preset === 'text-redactor' || preset === 'jwt-inspect') && (() => {
        const jwtDecoded = (() => {
          if (preset !== 'jwt-inspect') return '';
          const parts = textIn.trim().split('.');
          if (parts.length < 2) return 'Paste a valid 3-part JWT token (header.payload.signature) to inspect claims.';
          try {
            const dec = (s: string) => {
              const norm = s.replace(/-/g, '+').replace(/_/g, '/');
              return JSON.parse(atob(norm.padEnd(Math.ceil(norm.length / 4) * 4, '=')));
            };
            return JSON.stringify({ header: dec(parts[0]), payload: dec(parts[1]) }, null, 2);
          } catch {
            return 'Invalid Base64Url JWT payload.';
          }
        })();
        const displayOut = preset === 'text-redactor' ? redactedText : jwtDecoded;
        return (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
            <textarea value={textIn} onChange={(e) => setTextIn(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
            <div className="flex justify-end"><CopyBtn text={displayOut} /></div>
            <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs whitespace-pre-wrap break-all">{displayOut}</pre>
          </div>
        );
      })()}
    </ToolShell>
  );
};
