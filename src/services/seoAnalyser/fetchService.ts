// CORS proxy fetching + HTML parsing for SEO Analyser
import { isSafePublicUrl } from '@/utils/security';

export async function fetchSiteHTML(url: string): Promise<{ html: string; headers: Record<string, string> }> {
  const safeUrl = normalizeUrl(url);
  if (!isSafePublicUrl(safeUrl)) {
    throw new Error('Blocked unsafe URL: only public http(s) websites can be analyzed.');
  }

  const proxies = [
    { url: `https://api.allorigins.win/get?url=${encodeURIComponent(safeUrl)}`, type: 'json' as const },
    { url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(safeUrl)}`, type: 'text' as const },
  ];

  for (const proxy of proxies) {
    try {
      const res = await fetch(proxy.url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;

      if (proxy.type === 'json') {
        const data = await res.json();
        if (typeof data.contents === 'string' && data.contents.length > 0) {
          return {
            html: data.contents.slice(0, 2 * 1024 * 1024),
            headers: data.status?.response_headers || {},
          };
        }
      } else {
        const text = await res.text();
        if (text) return { html: text.slice(0, 2 * 1024 * 1024), headers: {} };
      }
    } catch {
      continue;
    }
  }
  throw new Error('Unable to fetch the site. It may be blocking proxy access or is down.');
}

export function parseHTML(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

export function normalizeUrl(input: string): string {
  let url = input.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url;
  }
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  return parsed.href;
}
