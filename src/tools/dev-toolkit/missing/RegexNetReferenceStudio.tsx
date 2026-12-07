import React, { useState, useMemo, useEffect } from 'react';
import { Network, KeyRound, BookOpen, Keyboard, Regex } from 'lucide-react';
import { ToolShell, CopyBtn } from '../../shared/ToolShell';
import { CalcHero, CalcStatCard, CalcPresetPills, CalcTable, fmtNum } from '../../shared/CalcUI';

export type RegexNetRefPreset =
  | 'regex-library' | 'regex-escape' | 'regex-splitter' | 'regex-match-extractor'
  | 'jwt-generator' | 'nanoid-generator'
  | 'subnet-calculator' | 'cidr-splitter' | 'ip-range-to-cidr' | 'ipv6-calculator' | 'ip-converter' | 'chmod-calculator'
  | 'http-status' | 'mime-lookup' | 'user-agent' | 'browser-info' | 'keyboard-tester'
  | 'http-headers-reference' | 'git-commands' | 'ascii-table';

const CFG: Record<RegexNetRefPreset, { title: string; subtitle: string }> = {
  'regex-library': { title: 'Regex Pattern Library', subtitle: 'Common tested regular expressions for email, URL, UUID, IPv4, dates & phone' },
  'regex-escape': { title: 'Regex Escape Tool', subtitle: 'Escape special regex metacharacters safely for literal matching' },
  'regex-splitter': { title: 'Regex String Splitter', subtitle: 'Split input text cleanly using any regular expression delimiter' },
  'regex-match-extractor': { title: 'Regex Match Extractor', subtitle: 'Extract all regex matches and capture groups as JSON or newline lists' },
  'jwt-generator': { title: 'JWT Generator (HS256)', subtitle: 'Sign real HS256 JSON Web Tokens locally using Web Crypto API' },
  'nanoid-generator': { title: 'NanoID Generator', subtitle: 'Generate URL-safe cryptographically random NanoIDs in bulk' },
  'subnet-calculator': { title: 'IPv4 Subnet / CIDR Calculator', subtitle: 'Calculate network, broadcast, usable host range, and subnet mask' },
  'cidr-splitter': { title: 'CIDR Subnet Splitter', subtitle: 'Split an IPv4 CIDR block into smaller equal subnets' },
  'ip-range-to-cidr': { title: 'IP Range to CIDR', subtitle: 'Calculate the CIDR prefix covering a start and end IPv4 address' },
  'ipv6-calculator': { title: 'IPv6 Address Expander & Compressor', subtitle: 'Expand compressed :: IPv6 addresses to full 128-bit notation' },
  'ip-converter': { title: 'IPv4 Decimal / Binary / Hex Converter', subtitle: 'Convert IPv4 addresses to 32-bit integer, binary, and hex' },
  'chmod-calculator': { title: 'Linux Chmod Calculator', subtitle: 'Compute octal (755/644) and symbolic (rwxr-xr-x) Unix permissions' },
  'http-status': { title: 'HTTP Status Code Reference', subtitle: 'Search 1xx–5xx HTTP status codes and meanings offline' },
  'mime-lookup': { title: 'MIME Type Lookup', subtitle: 'Search file extensions and corresponding Content-Type MIME headers' },
  'user-agent': { title: 'User-Agent Parser', subtitle: 'Inspect browser, OS, engine, and device details from a User-Agent string' },
  'browser-info': { title: 'Browser & Device Capabilities', subtitle: 'Inspect viewport, WebGPU, WebAssembly, Workers, and hardware threads' },
  'keyboard-tester': { title: 'Keyboard Key & Code Tester', subtitle: 'Press any key to inspect event.key, event.code, keyCode, and modifiers' },
  'http-headers-reference': { title: 'HTTP Headers Reference', subtitle: 'Quick reference for security, caching, CORS, and content headers' },
  'git-commands': { title: 'Git Commands Cheat Sheet', subtitle: 'Searchable Git workflows for branches, rebase, stash, reset, and logs' },
  'ascii-table': { title: 'ASCII Table (0–127)', subtitle: 'Full decimal, hex, binary, and symbol reference chart' },
};

const HTTP_CODES = [
  ['200', 'OK'], ['201', 'Created'], ['204', 'No Content'], ['301', 'Moved Permanently'], ['302', 'Found'], ['304', 'Not Modified'],
  ['400', 'Bad Request'], ['401', 'Unauthorized'], ['403', 'Forbidden'], ['404', 'Not Found'], ['409', 'Conflict'], ['429', 'Too Many Requests'],
  ['500', 'Internal Server Error'], ['502', 'Bad Gateway'], ['503', 'Service Unavailable'], ['504', 'Gateway Timeout'],
];
const MIMES = [
  ['.html', 'text/html'], ['.css', 'text/css'], ['.js/.mjs', 'text/javascript'], ['.json', 'application/json'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.webp', 'image/webp'], ['.svg', 'image/svg+xml'],
  ['.pdf', 'application/pdf'], ['.zip', 'application/zip'], ['.woff2', 'font/woff2'], ['.mp4', 'video/mp4'], ['.wasm', 'application/wasm'],
];
const REGEX_LIB = [
  { name: 'Email', pat: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}' },
  { name: 'URL (HTTP/S)', pat: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*' },
  { name: 'IPv4', pat: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b' },
  { name: 'UUID v4', pat: '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}' },
  { name: 'ISO Date', pat: '\\d{4}-\\d{2}-\\d{2}' },
  { name: 'Hex Color', pat: '#(?:[0-9a-fA-F]{3}){1,2}\\b' },
];

function ipToInt(ip: string): number {
  const parts = ip.trim().split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return 0;
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}
function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}
function b64Url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const RegexNetReferenceStudio: React.FC<{ preset?: RegexNetRefPreset }> = ({ preset = 'subnet-calculator' }) => {
  const cfg = CFG[preset];
  const [cidr, setCidr] = useState('192.168.1.45/24');
  const [splitCount, setSplitCount] = useState(4);
  const [rangeStart, setRangeStart] = useState('192.168.1.0');
  const [rangeEnd, setRangeEnd] = useState('192.168.1.255');
  const [ipv6In, setIpv6In] = useState('2001:db8::8a2e:370:7334');
  const [perm, setPerm] = useState([true, true, true, true, false, true, true, false, true]); // 755
  const [regexPat, setRegexPat] = useState('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [regexInput, setRegexInput] = useState('Contact team@zezhatools.com or support@zezha.in today!');
  const [jwtPayload, setJwtPayload] = useState('{\n  "sub": "123456",\n  "name": "Zezha User",\n  "role": "admin"\n}');
  const [jwtSecret, setJwtSecret] = useState('super-secret-signing-key');
  const [jwtOut, setJwtOut] = useState('');
  const [nanoCount, setNanoCount] = useState(10);
  const [nanoLen, setNanoLen] = useState(21);
  const [lastKey, setLastKey] = useState<{ key: string; code: string; keyCode: number; mods: string } | null>(null);
  const [filterQ, setFilterQ] = useState('');

  useEffect(() => {
    if (preset !== 'keyboard-tester') return;
    const onDown = (e: KeyboardEvent) => {
      e.preventDefault();
      const mods = [e.ctrlKey && 'Ctrl', e.shiftKey && 'Shift', e.altKey && 'Alt', e.metaKey && 'Meta'].filter(Boolean).join(' + ');
      setLastKey({ key: e.key === ' ' ? 'Space' : e.key, code: e.code, keyCode: e.keyCode, mods: mods || 'None' });
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [preset]);

  const subnetInfo = useMemo(() => {
    const [ipStr, maskStr = '24'] = cidr.split('/');
    const prefix = Math.max(0, Math.min(32, Number(maskStr) || 24));
    const ipInt = ipToInt(ipStr);
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const net = (ipInt & mask) >>> 0;
    const bcast = (net | wildcard) >>> 0;
    const totalIps = Math.pow(2, 32 - prefix);
    const hosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : totalIps - 2;
    const firstOctet = (ipInt >>> 24) & 255;
    const secondOctet = (ipInt >>> 16) & 255;
    const ipClass = firstOctet < 128 ? 'Class A' : firstOctet < 192 ? 'Class B' : firstOctet < 224 ? 'Class C' : firstOctet < 240 ? 'Class D' : 'Class E';
    const isPrivate =
      firstOctet === 10 ||
      (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) ||
      (firstOctet === 192 && secondOctet === 168) ||
      firstOctet === 127;

    const addBits = Math.round(Math.log2(splitCount));
    const childPrefix = Math.min(32, prefix + addBits);
    const childSize = Math.pow(2, 32 - childPrefix);
    const childHosts = childPrefix >= 31 ? (childPrefix === 32 ? 1 : 2) : childSize - 2;
    const childSubnets = Array.from({ length: Math.min(splitCount, Math.pow(2, childPrefix - prefix)) }, (_, i) => {
      const cNet = (net + i * childSize) >>> 0;
      const cBcast = (cNet + childSize - 1) >>> 0;
      return {
        idx: i + 1,
        cidr: `${intToIp(cNet)}/${childPrefix}`,
        range: childPrefix >= 31 ? `${intToIp(cNet)} – ${intToIp(cBcast)}` : `${intToIp((cNet + 1) >>> 0)} – ${intToIp((cBcast - 1) >>> 0)}`,
        broadcast: intToIp(cBcast),
        hosts: childHosts,
      };
    });

    // IP range to covering CIDR
    const sInt = ipToInt(rangeStart);
    const eInt = ipToInt(rangeEnd);
    const lo = Math.min(sInt, eInt);
    const hi = Math.max(sInt, eInt);
    const xor = (lo ^ hi) >>> 0;
    let diffBits = 0;
    let tmpX = xor;
    while (tmpX > 0) { diffBits++; tmpX >>>= 1; }
    const covPrefix = 32 - diffBits;
    const covMask = covPrefix === 0 ? 0 : (0xffffffff << diffBits) >>> 0;
    const covNet = (lo & covMask) >>> 0;
    const covBcast = (covNet | (~covMask >>> 0)) >>> 0;

    return {
      prefix,
      ip: intToIp(ipInt),
      ipInt,
      ipBin: ipInt.toString(2).padStart(32, '0').match(/.{8}/g)?.join('.') || '',
      octetsBin: ipInt.toString(2).padStart(32, '0').match(/.{8}/g) || ['00000000', '00000000', '00000000', '00000000'],
      octetsDec: [(ipInt >>> 24) & 255, (ipInt >>> 16) & 255, (ipInt >>> 8) & 255, ipInt & 255],
      ipHex: '0x' + ipInt.toString(16).padStart(8, '0').toUpperCase(),
      mask: intToIp(mask),
      wildcard: intToIp(wildcard),
      network: `${intToIp(net)}/${prefix}`,
      broadcast: intToIp(bcast),
      firstHost: prefix >= 31 ? intToIp(net) : intToIp(net + 1),
      lastHost: prefix >= 31 ? intToIp(bcast) : intToIp(bcast - 1),
      hosts,
      totalIps,
      ipClass,
      isPrivate,
      childPrefix,
      childHosts,
      childSubnets,
      rangeCovCidr: `${intToIp(covNet)}/${covPrefix}`,
      rangeCovMask: intToIp(covMask),
      rangeCovBroadcast: intToIp(covBcast),
      rangeSpanCount: hi - lo + 1,
      rangeCovTotal: Math.pow(2, diffBits),
    };
  }, [cidr, splitCount, rangeStart, rangeEnd]);

  const expandedIpv6 = useMemo(() => {
    const [left, right] = ipv6In.split('::');
    const lParts = left ? left.split(':').filter(Boolean) : [];
    const rParts = right !== undefined ? right.split(':').filter(Boolean) : [];
    const missing = Math.max(0, 8 - lParts.length - rParts.length);
    const full = [...lParts, ...Array(missing).fill('0'), ...rParts].slice(0, 8);
    return full.map((p) => p.padStart(4, '0')).join(':');
  }, [ipv6In]);

  const signJwt = async () => {
    const enc = new TextEncoder();
    const h = b64Url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
    const p = b64Url(enc.encode(jwtPayload));
    const key = await crypto.subtle.importKey('raw', enc.encode(jwtSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${h}.${p}`));
    setJwtOut(`${h}.${p}.${b64Url(sig)}`);
  };

  const nanoList = useMemo(() => {
    const alpha = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-';
    return Array.from({ length: nanoCount }, () => {
      const rnd = crypto.getRandomValues(new Uint8Array(nanoLen));
      return Array.from(rnd, (b) => alpha[b % alpha.length]).join('');
    }).join('\n');
  }, [nanoCount, nanoLen]);

  const chmodOctal = [0, 3, 6].map((o) => (perm[o] ? 4 : 0) + (perm[o + 1] ? 2 : 0) + (perm[o + 2] ? 1 : 0)).join('');
  const chmodSym = perm.map((on, i) => (on ? 'rwx'[i % 3] : '-')).join('');

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={preset.includes('regex') ? Regex : preset.includes('jwt') || preset.includes('nano') ? KeyRound : preset === 'keyboard-tester' ? Keyboard : preset.includes('subnet') || preset.includes('ip') ? Network : BookOpen}
      gradient="from-indigo-500 to-emerald-600 shadow-indigo-200"
    >
      {['subnet-calculator', 'cidr-splitter', 'ip-range-to-cidr', 'ip-converter'].includes(preset) && (
        <div className="space-y-4">
          {preset === 'ip-range-to-cidr' ? (
            <>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
                <CalcPresetPills
                  label="Sample Ranges"
                  options={[
                    { label: '192.168.1.0 – .255', onClick: () => { setRangeStart('192.168.1.0'); setRangeEnd('192.168.1.255'); } },
                    { label: '10.0.0.0 – 10.0.15.255', onClick: () => { setRangeStart('10.0.0.0'); setRangeEnd('10.0.15.255'); } },
                    { label: '172.16.0.0 – 172.16.3.255', onClick: () => { setRangeStart('172.16.0.0'); setRangeEnd('172.16.3.255'); } },
                  ]}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold text-slate-700">
                  <label className="space-y-1.5">
                    <span>Start IPv4 Address</span>
                    <input value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold text-slate-900" />
                  </label>
                  <label className="space-y-1.5">
                    <span>End IPv4 Address</span>
                    <input value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold text-slate-900" />
                  </label>
                </div>
              </div>
              <CalcHero
                label="Smallest Covering CIDR Block"
                value={subnetInfo.rangeCovCidr}
                badge={`${fmtNum(subnetInfo.rangeCovTotal, 0)} Total IPs`}
                sublabel={`Covers ${rangeStart} – ${rangeEnd} (${fmtNum(subnetInfo.rangeSpanCount, 0)} addresses in range)`}
                tone="emerald"
                copyText={subnetInfo.rangeCovCidr}
                secondary={[
                  { label: 'Subnet Mask', value: subnetInfo.rangeCovMask },
                  { label: 'Broadcast IP', value: subnetInfo.rangeCovBroadcast },
                  { label: 'Range Span', value: `${fmtNum(subnetInfo.rangeSpanCount, 0)} IPs` },
                ]}
              />
            </>
          ) : (
            <>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CalcPresetPills
                    label="Presets"
                    options={[
                      { label: '192.168.1.45/24', active: cidr === '192.168.1.45/24', onClick: () => setCidr('192.168.1.45/24') },
                      { label: '10.0.0.1/16', active: cidr === '10.0.0.1/16', onClick: () => setCidr('10.0.0.1/16') },
                      { label: '172.16.10.5/28', active: cidr === '172.16.10.5/28', onClick: () => setCidr('172.16.10.5/28') },
                      { label: '8.8.8.8/30', active: cidr === '8.8.8.8/30', onClick: () => setCidr('8.8.8.8/30') },
                    ]}
                  />
                  {preset === 'cidr-splitter' && (
                    <CalcPresetPills
                      label="Split Into"
                      options={[2, 4, 8, 16].map((cnt) => ({ label: `${cnt} subnets`, active: splitCount === cnt, onClick: () => setSplitCount(cnt) }))}
                    />
                  )}
                </div>
                <label className="text-xs font-bold text-slate-700 block space-y-1.5">
                  <span>IPv4 Address / CIDR Prefix</span>
                  <input value={cidr} onChange={(e) => setCidr(e.target.value)} placeholder="192.168.1.45/24" className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold text-slate-900" />
                </label>
              </div>

              <CalcHero
                label={preset === 'ip-converter' ? 'IPv4 Address Conversion' : preset === 'cidr-splitter' ? `Split ${subnetInfo.network} into ${subnetInfo.childSubnets.length} × /${subnetInfo.childPrefix}` : 'Network CIDR Block'}
                value={preset === 'ip-converter' ? `${subnetInfo.ip}  (${subnetInfo.ipHex})` : preset === 'cidr-splitter' ? `${subnetInfo.childSubnets.length} Subnets (/${subnetInfo.childPrefix})` : subnetInfo.network}
                badge={`${subnetInfo.ipClass} · ${subnetInfo.isPrivate ? 'Private RFC1918' : 'Public'}`}
                sublabel={
                  preset === 'cidr-splitter'
                    ? `Each child subnet provides ${fmtNum(subnetInfo.childHosts, 0)} usable host addresses`
                    : `Usable Hosts: ${fmtNum(subnetInfo.hosts, 0)} · Host Range: ${subnetInfo.firstHost} – ${subnetInfo.lastHost}`
                }
                tone="indigo"
                copyText={preset === 'ip-converter' ? `${subnetInfo.ip} | Int: ${subnetInfo.ipInt} | Hex: ${subnetInfo.ipHex} | Bin: ${subnetInfo.ipBin}` : subnetInfo.network}
                secondary={[
                  { label: 'Subnet Mask', value: subnetInfo.mask },
                  { label: 'Broadcast', value: subnetInfo.broadcast },
                  { label: 'Usable Hosts', value: fmtNum(subnetInfo.hosts, 0) },
                ]}
              />

              {preset === 'cidr-splitter' ? (
                <CalcTable
                  title={`Child Subnets (/${subnetInfo.childPrefix})`}
                  headers={['#', 'Network CIDR', 'Usable Host Range', 'Broadcast', 'Hosts']}
                  rows={subnetInfo.childSubnets.map((s) => [`#${s.idx}`, s.cidr, s.range, s.broadcast, fmtNum(s.hosts, 0)])}
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <CalcStatCard label="First – Last Host" value={`${subnetInfo.firstHost}`} hint={`to ${subnetInfo.lastHost}`} tone="emerald" copyText={`${subnetInfo.firstHost} - ${subnetInfo.lastHost}`} />
                    <CalcStatCard label="Wildcard Mask" value={subnetInfo.wildcard} hint={`Inverse of /${subnetInfo.prefix}`} tone="sky" copyText={subnetInfo.wildcard} />
                    <CalcStatCard label="Total Addresses" value={fmtNum(subnetInfo.totalIps, 0)} hint={`${fmtNum(subnetInfo.hosts, 0)} usable hosts`} tone="indigo" />
                    <CalcStatCard label="32-bit Integer" value={String(subnetInfo.ipInt)} hint="Unsigned decimal" tone="violet" copyText={String(subnetInfo.ipInt)} />
                    <CalcStatCard label="Hexadecimal" value={subnetInfo.ipHex} hint="32-bit hex" tone="amber" copyText={subnetInfo.ipHex} />
                    <CalcStatCard label="IP Scope" value={subnetInfo.isPrivate ? 'Private' : 'Public'} hint={subnetInfo.ipClass} tone="slate" />
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">32-Bit Binary Octets</span>
                      <CopyBtn text={subnetInfo.ipBin} label="Copy Binary" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {subnetInfo.octetsBin.map((oct, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center">
                          <div className="text-[10px] font-bold text-slate-400">Octet {idx + 1} ({subnetInfo.octetsDec[idx]})</div>
                          <div className="font-mono text-xs font-black text-indigo-700 mt-0.5">{oct}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {preset === 'ipv6-calculator' && (() => {
        const hextets = expandedIpv6.split(':');
        const compressed = hextets
          .map((h) => h.replace(/^0+/, '') || '0')
          .join(':')
          .replace(/(^|:)(0:){2,}/, '::')
          .replace(/:{3,}/, '::');
        const scope = expandedIpv6.startsWith('fe80') ? 'Link-Local' : expandedIpv6.startsWith('fc') || expandedIpv6.startsWith('fd') ? 'Unique Local (ULA)' : expandedIpv6.startsWith('2001:0db8') ? 'Documentation (RFC 3849)' : expandedIpv6 === '0000:0000:0000:0000:0000:0000:0000:0001' ? 'Loopback' : 'Global Unicast';
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
              <CalcPresetPills
                label="Examples"
                options={[
                  { label: 'RFC Doc (2001:db8::)', onClick: () => setIpv6In('2001:db8::8a2e:370:7334') },
                  { label: 'Link-Local (fe80::1)', onClick: () => setIpv6In('fe80::1') },
                  { label: 'Loopback (::1)', onClick: () => setIpv6In('::1') },
                ]}
              />
              <label className="text-xs font-bold text-slate-700 block space-y-1.5">
                <span>IPv6 Address</span>
                <input value={ipv6In} onChange={(e) => setIpv6In(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold text-slate-900" />
              </label>
            </div>

            <CalcHero
              label="Full Expanded 128-Bit IPv6"
              value={expandedIpv6}
              badge={scope}
              sublabel={`Canonical compressed form: ${compressed}`}
              tone="indigo"
              copyText={expandedIpv6}
              secondary={[
                { label: 'Compressed Form', value: compressed },
                { label: 'Network Prefix (/64)', value: `${hextets.slice(0, 4).join(':')}::/64` },
                { label: 'Interface ID', value: hextets.slice(4).join(':') },
              ]}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {hextets.map((hx, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-center">
                  <div className="text-[10px] font-bold text-slate-400">Hextet {idx + 1}</div>
                  <div className="font-mono text-sm font-black text-indigo-700 mt-0.5">{hx}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {preset === 'chmod-calculator' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <CalcPresetPills
              label="Common Presets"
              options={[
                { label: '755 (Executable)', active: chmodOctal === '755', onClick: () => setPerm([true, true, true, true, false, true, true, false, true]) },
                { label: '644 (Standard File)', active: chmodOctal === '644', onClick: () => setPerm([true, true, false, true, false, false, true, false, false]) },
                { label: '600 (SSH Key)', active: chmodOctal === '600', onClick: () => setPerm([true, true, false, false, false, false, false, false, false]) },
                { label: '400 (Read-Only)', active: chmodOctal === '400', onClick: () => setPerm([true, false, false, false, false, false, false, false, false]) },
                { label: '777 (Full Access)', active: chmodOctal === '777', onClick: () => setPerm([true, true, true, true, true, true, true, true, true]) },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {['Owner (u)', 'Group (g)', 'Public / Others (o)'].map((grp, gIdx) => {
                const digit = (perm[gIdx * 3] ? 4 : 0) + (perm[gIdx * 3 + 1] ? 2 : 0) + (perm[gIdx * 3 + 2] ? 1 : 0);
                return (
                  <div key={grp} className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-800">{grp}</span>
                      <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-mono font-black">{digit}</span>
                    </div>
                    {['Read (4)', 'Write (2)', 'Execute (1)'].map((lbl, bIdx) => {
                      const idx = gIdx * 3 + bIdx;
                      return (
                        <label key={lbl} className="flex items-center gap-2.5 cursor-pointer font-semibold text-slate-700">
                          <input type="checkbox" checked={perm[idx]} onChange={() => setPerm((p) => p.map((v, k) => (k === idx ? !v : v)))} className="w-4 h-4 accent-indigo-600 rounded" />
                          <span>{lbl}</span>
                        </label>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <CalcHero
            label="Linux File Permission Command"
            value={`chmod ${chmodOctal} filename`}
            badge={`-${chmodSym}`}
            sublabel={`Octal: 0${chmodOctal} · Symbolic: -${chmodSym} · Directory: d${chmodSym}`}
            tone={chmodOctal === '777' ? 'rose' : 'emerald'}
            copyText={`chmod ${chmodOctal}`}
            secondary={[
              { label: 'Octal Notation', value: chmodOctal },
              { label: 'Symbolic (File)', value: `-${chmodSym}` },
              { label: 'Recursive Folder', value: `chmod -R ${chmodOctal}` },
            ]}
          />
        </div>
      )}

      {preset === 'jwt-generator' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <textarea value={jwtPayload} onChange={(e) => setJwtPayload(e.target.value)} rows={5} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
          <input value={jwtSecret} onChange={(e) => setJwtSecret(e.target.value)} placeholder="HMAC Secret" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-xs" />
          <button onClick={signJwt} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">Sign HS256 JWT</button>
          {jwtOut && (
            <div className="p-3 rounded-xl bg-slate-50 space-y-2">
              <CopyBtn text={jwtOut} />
              <p className="font-mono text-xs break-all text-slate-800">{jwtOut}</p>
            </div>
          )}
        </div>
      )}

      {preset === 'nanoid-generator' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap gap-3 items-center text-xs">
            <label>Length ({nanoLen})<input type="range" min={8} max={48} value={nanoLen} onChange={(e) => setNanoLen(Number(e.target.value))} className="ml-2 accent-indigo-600" /></label>
            <label>Count ({nanoCount})<input type="range" min={1} max={50} value={nanoCount} onChange={(e) => setNanoCount(Number(e.target.value))} className="ml-2 accent-indigo-600" /></label>
            <CopyBtn text={nanoList} />
          </div>
          <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs">{nanoList}</pre>
        </div>
      )}

      {['regex-library', 'regex-escape', 'regex-splitter', 'regex-match-extractor'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          {preset === 'regex-library' ? (
            <div className="space-y-2">
              {REGEX_LIB.map((r) => (
                <div key={r.name} className="p-3 rounded-xl bg-slate-50 flex items-center justify-between gap-2 text-xs">
                  <div><strong>{r.name}:</strong> <code className="font-mono text-indigo-700">{r.pat}</code></div>
                  <CopyBtn text={r.pat} />
                </div>
              ))}
            </div>
          ) : (
            <>
              <input value={regexPat} onChange={(e) => setRegexPat(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-xs" />
              <textarea value={regexInput} onChange={(e) => setRegexInput(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
              <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs whitespace-pre-wrap">
                {(() => {
                  if (preset === 'regex-escape') return regexInput.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                  try {
                    const rx = new RegExp(regexPat, 'g');
                    if (preset === 'regex-splitter') return JSON.stringify(regexInput.split(rx), null, 2);
                    return JSON.stringify([...regexInput.matchAll(rx)].map((m) => m[0]), null, 2);
                  } catch (e) {
                    return String(e);
                  }
                })()}
              </pre>
            </>
          )}
        </div>
      )}

      {preset === 'keyboard-tester' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm text-center space-y-4">
          <p className="text-xs font-semibold text-slate-400">Press any key on your keyboard</p>
          {lastKey ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs max-w-xl mx-auto">
              <div className="p-3 rounded-xl bg-indigo-50"><span className="text-slate-400">event.key</span><p className="text-lg font-extrabold text-indigo-700">{lastKey.key}</p></div>
              <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-400">event.code</span><p className="text-base font-bold text-slate-900">{lastKey.code}</p></div>
              <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-400">keyCode</span><p className="text-base font-bold text-slate-900">{lastKey.keyCode}</p></div>
              <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-400">Modifiers</span><p className="text-base font-bold text-slate-900">{lastKey.mods}</p></div>
            </div>
          ) : (
            <div className="text-3xl font-black text-slate-300 py-4">Waiting for keypress...</div>
          )}
        </div>
      )}

      {['http-status', 'mime-lookup', 'user-agent', 'browser-info', 'http-headers-reference', 'git-commands', 'ascii-table'].includes(preset) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          {['http-status', 'mime-lookup'].includes(preset) && (
            <>
              <input value={filterQ} onChange={(e) => setFilterQ(e.target.value)} placeholder="Search..." className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <div className="divide-y divide-slate-100 text-xs">
                {(preset === 'http-status' ? HTTP_CODES : MIMES)
                  .filter(([a, b]) => (a + b).toLowerCase().includes(filterQ.toLowerCase()))
                  .map(([a, b]) => (
                    <div key={a} className="py-2 flex justify-between"><span className="font-mono font-bold text-indigo-700">{a}</span><span className="text-slate-700">{b}</span></div>
                  ))}
              </div>
            </>
          )}
          {(preset === 'user-agent' || preset === 'browser-info') && (
            <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs whitespace-pre-wrap">
              {JSON.stringify({
                userAgent: navigator.userAgent,
                language: navigator.language,
                platform: navigator.platform,
                cores: navigator.hardwareConcurrency,
                viewport: `${window.innerWidth}x${window.innerHeight}`,
                serviceWorker: 'serviceWorker' in navigator,
                webGpu: 'gpu' in navigator,
                webAssembly: typeof WebAssembly === 'object',
              }, null, 2)}
            </pre>
          )}
          {preset === 'ascii-table' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[11px] max-h-96 overflow-y-auto">
              {Array.from({ length: 95 }, (_, idx) => idx + 32).map((code) => (
                <div key={code} className="p-1.5 rounded bg-slate-50 flex justify-between">
                  <span>{code} / 0x{code.toString(16).toUpperCase()}</span>
                  <strong className="text-indigo-700">{code === 32 ? 'SPACE' : String.fromCharCode(code)}</strong>
                </div>
              ))}
            </div>
          )}
          {(preset === 'http-headers-reference' || preset === 'git-commands') && (
            <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs whitespace-pre-wrap">
              {preset === 'git-commands'
                ? 'git switch -c feat/name\ngit add -p\ngit commit -m "feat: ..."\ngit rebase -i HEAD~3\ngit stash push -m "wip"\ngit cherry-pick <sha>'
                : 'Cache-Control: public, max-age=31536000, immutable\nStrict-Transport-Security: max-age=63072000\nContent-Security-Policy: default-src \'self\'\nX-Content-Type-Options: nosniff'}
            </pre>
          )}
        </div>
      )}
    </ToolShell>
  );
};
