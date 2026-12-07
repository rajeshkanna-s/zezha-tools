/**
 * Shared client-side security utilities for Zezha Tools:
 * - HTML & SVG attribute escaping
 * - Safe URL & same-origin path validation (blocks javascript:, data:, open redirects & SSRF)
 * - Prototype-pollution key guards
 * - Archive filename sanitization (blocks Zip Slip)
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isForbiddenObjectKey(key: string): boolean {
  return FORBIDDEN_KEYS.has(key);
}

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHref(raw: string): boolean {
  const s = raw.trim();
  if (!s) return false;
  if (s.startsWith('#')) return true;
  if (s.startsWith('/') && !s.startsWith('//') && !s.includes('\\')) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function isSafeSameOriginPath(path: string): boolean {
  if (!path || typeof path !== 'string') return false;
  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return false;
  if (/[\r\n\0\\]/.test(path)) return false;
  try {
    const resolved = new URL(path, 'https://zezhatools.com');
    return resolved.origin === 'https://zezhatools.com';
  } catch {
    return false;
  }
}

/**
 * Blocks loopback, RFC1918 private, link-local/cloud-metadata, and non-HTTP(S) URLs
 * before handing a URL to client-side proxy fetchers.
 */
export function isSafePublicUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
      return false;
    }
    if (host === '::1' || host === '::' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
      return false;
    }
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
      if (a === 0 || a === 10 || a === 127) return false;
      if (a === 169 && b === 254) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a === 100 && b >= 64 && b <= 127) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeSvgColor(val: string, fallback = '#000000'): string {
  const s = String(val || '').trim();
  if (/^(none|transparent|currentColor)$/i.test(s)) return s;
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
  if (/^(rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/+-]+\)$/i.test(s)) return s;
  if (/^[a-z]{3,24}$/i.test(s)) return s;
  return fallback;
}

export function sanitizeSvgId(val: string): string {
  return String(val || 'id').replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeArchiveFilename(rawName: string): string {
  const normalized = String(rawName || 'file')
    .replace(/\0/g, '')
    .replace(/\\/g, '/')
    .replace(/^[a-zA-Z]:/, '')
    .replace(/^\/+/, '');
  const safeParts = normalized
    .split('/')
    .map((p) => p.trim())
    .filter((p) => p && p !== '.' && p !== '..' && !isForbiddenObjectKey(p));
  return safeParts.join('/') || 'unnamed_file';
}

export function safeOpenExternal(url: string): void {
  if (!isSafeHttpUrl(url)) return;
  window.open(url, '_blank', 'noopener,noreferrer');
}
