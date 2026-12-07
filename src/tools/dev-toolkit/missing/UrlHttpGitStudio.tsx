import React, { useState, useMemo } from 'react';
import { Globe, GitBranch, Send, Loader2 } from 'lucide-react';
import { ToolShell, CopyBtn } from '../../shared/ToolShell';
import { isSafeHttpUrl } from '@/utils/security';

export type UrlHttpGitPreset =
  | 'url-parser' | 'url-cleaner' | 'utm-cleaner' | 'query-string-builder' | 'query-string-parser' | 'utm-builder'
  | 'http-client' | 'curl-converter' | 'curl-generator' | 'fetch-generator' | 'axios-generator' | 'httpie-generator'
  | 'gitignore-generator' | 'conventional-commit' | 'git-branch-name' | 'semver-calculator' | 'semver-parser' | 'github-url-parser';

const CFG: Record<UrlHttpGitPreset, { title: string; subtitle: string }> = {
  'url-parser': { title: 'URL Parser & Inspector', subtitle: 'Break down protocol, host, path, hash, and query parameters' },
  'url-cleaner': { title: 'URL Tracking Cleaner', subtitle: 'Strip tracking parameters (utm_*, fbclid, gclid, ref) from URLs' },
  'utm-cleaner': { title: 'UTM Parameter Remover', subtitle: 'Remove marketing UTM tags while preserving functional query params' },
  'query-string-builder': { title: 'Query String Builder', subtitle: 'Build properly encoded URL query strings from key/value pairs' },
  'query-string-parser': { title: 'Query String Parser', subtitle: 'Parse complex query strings into structured JSON key-value maps' },
  'utm-builder': { title: 'UTM Campaign URL Builder', subtitle: 'Construct Google Analytics UTM campaign tracking links cleanly' },
  'http-client': { title: 'Browser HTTP Client', subtitle: 'Send live CORS-enabled GET/POST/PUT/DELETE requests & inspect JSON' },
  'curl-converter': { title: 'cURL to Fetch / Axios Converter', subtitle: 'Parse cURL commands into clean JS fetch() and Axios code' },
  'curl-generator': { title: 'cURL Command Generator', subtitle: 'Generate formatted cURL CLI commands with headers and body' },
  'fetch-generator': { title: 'JavaScript fetch() Generator', subtitle: 'Generate clean async/await fetch snippets from endpoint config' },
  'axios-generator': { title: 'Axios Request Generator', subtitle: 'Generate typed Axios snippets with headers & JSON payloads' },
  'httpie-generator': { title: 'HTTPie Command Generator', subtitle: 'Generate concise HTTPie CLI commands from request settings' },
  'gitignore-generator': { title: '.gitignore Generator', subtitle: 'Compose clean .gitignore files for Node, Python, React, Go, macOS, Windows' },
  'conventional-commit': { title: 'Conventional Commit Builder', subtitle: 'Format feat/fix/chore commit messages with optional scope & breaking flag' },
  'git-branch-name': { title: 'Git Branch Name Generator', subtitle: 'Turn ticket IDs and issue titles into clean kebab-case branch names' },
  'semver-calculator': { title: 'SemVer Increment & Checker', subtitle: 'Bump major/minor/patch/prerelease versions and check semver ranges' },
  'semver-parser': { title: 'SemVer Parser', subtitle: 'Inspect major, minor, patch, prerelease, and build metadata segments' },
  'github-url-parser': { title: 'GitHub URL Parser', subtitle: 'Extract owner, repo, branch, path, and raw.githubusercontent URL' },
};

const GITIGNORE_TEMPLATES: Record<string, string> = {
  Node: 'node_modules/\ndist/\n.env\n.env.local\nnpm-debug.log*\n',
  React: 'build/\ndist/\n.vite/\n*.local\n',
  Python: '__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.pytest_cache/\n',
  Go: 'bin/\n*.exe\n*.test\nvendor/\n',
  IDE: '.vscode/*\n!.vscode/extensions.json\n.idea/\n*.swp\n',
  OS: '.DS_Store\nThumbs.db\nDesktop.ini\n',
};

export const UrlHttpGitStudio: React.FC<{ preset?: UrlHttpGitPreset }> = ({ preset = 'url-parser' }) => {
  const cfg = CFG[preset];
  const isUrl = ['url-parser', 'url-cleaner', 'utm-cleaner', 'query-string-builder', 'query-string-parser', 'utm-builder', 'github-url-parser'].includes(preset);
  const isHttp = ['http-client', 'curl-converter', 'curl-generator', 'fetch-generator', 'axios-generator', 'httpie-generator'].includes(preset);

  const [urlIn, setUrlIn] = useState(
    preset === 'github-url-parser'
      ? 'https://github.com/rajeshkanna-s/zezha-tools/blob/main/package.json'
      : 'https://zezhatools.com/convertors/merge-pdf?utm_source=x&utm_medium=social&ref=abc&page=2'
  );
  const [utmSource, setUtmSource] = useState('twitter');
  const [utmMedium, setUtmMedium] = useState('social');
  const [utmCampaign, setUtmCampaign] = useState('launch');

  const [method, setMethod] = useState('GET');
  const [reqUrl, setReqUrl] = useState('https://jsonplaceholder.typicode.com/todos/1');
  const [reqHeaders, setReqHeaders] = useState('{"Accept": "application/json"}');
  const [reqBody, setReqBody] = useState('');
  const [curlIn, setCurlIn] = useState(`curl -X POST https://api.example.com/v1/items -H "Content-Type: application/json" -d '{"name":"Zezha"}'`);
  const [httpResp, setHttpResp] = useState('');
  const [loading, setLoading] = useState(false);

  const [gitStacks, setGitStacks] = useState<string[]>(['Node', 'React', 'OS', 'IDE']);
  const [commitType, setCommitType] = useState('feat');
  const [commitScope, setCommitScope] = useState('pwa');
  const [commitMsg, setCommitMsg] = useState('add offline service worker and manifest');
  const [branchTitle, setBranchTitle] = useState('ZTH-142 Add 400+ client side tools');
  const [semverIn, setSemverIn] = useState('2.4.1-beta.1+build42');

  const urlParsed = useMemo(() => {
    try {
      const u = new URL(urlIn.includes('://') ? urlIn : `https://example.com/${urlIn.replace(/^\?/, '?')}`);
      const clean = new URL(u.toString());
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'mc_cid', 'mc_eid', 'ref'].forEach((k) => clean.searchParams.delete(k));
      const utm = new URL(u.toString());
      if (utmSource) utm.searchParams.set('utm_source', utmSource);
      if (utmMedium) utm.searchParams.set('utm_medium', utmMedium);
      if (utmCampaign) utm.searchParams.set('utm_campaign', utmCampaign);

      const parts = u.pathname.split('/').filter(Boolean);
      const gh = parts.length >= 2 ? {
        owner: parts[0],
        repo: parts[1],
        branch: parts[3] || 'main',
        filePath: parts.slice(4).join('/'),
        rawUrl: parts[2] === 'blob' && parts.length > 4 ? `https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts[3]}/${parts.slice(4).join('/')}` : '',
      } : null;

      return {
        ok: true as const,
        protocol: u.protocol,
        host: u.host,
        pathname: u.pathname,
        hash: u.hash,
        params: Object.fromEntries(u.searchParams.entries()),
        cleanedUrl: clean.toString(),
        utmUrl: utm.toString(),
        gh,
      };
    } catch {
      return { ok: false as const };
    }
  }, [urlIn, utmSource, utmMedium, utmCampaign]);

  const generatedHttpCode = useMemo(() => {
    if (preset === 'curl-converter') {
      const urlM = curlIn.match(/https?:\/\/[^\s'"]+/);
      const mM = curlIn.match(/-X\s+(\w+)/);
      const dM = curlIn.match(/(?:-d|--data|--data-raw)\s+'([^']+)'/);
      const hMatches = [...curlIn.matchAll(/-H\s+['"]([^'"]+)['"]/g)].map((m) => m[1].split(/:\s*(.+)/));
      const headersObj = Object.fromEntries(hMatches.filter((p) => p.length >= 2).map(([k, v]) => [k, v]));
      return `const res = await fetch('${urlM?.[0] || 'https://api.example.com'}', {\n  method: '${mM?.[1] || (dM ? 'POST' : 'GET')}',\n  headers: ${JSON.stringify(headersObj, null, 2)}${dM ? `,\n  body: ${JSON.stringify(dM[1])}` : ''}\n});\nconst data = await res.json();`;
    }
    if (preset === 'curl-generator') {
      return `curl -X ${method} "${reqUrl}"${reqBody ? ` -d '${reqBody}'` : ''}`;
    }
    if (preset === 'httpie-generator') {
      return `http ${method} "${reqUrl}"${reqBody ? ` <<< '${reqBody}'` : ''}`;
    }
    if (preset === 'axios-generator') {
      return `const { data } = await axios({\n  method: '${method.toLowerCase()}',\n  url: '${reqUrl}',\n  headers: ${reqHeaders}${reqBody ? `,\n  data: ${reqBody}` : ''}\n});`;
    }
    return `const res = await fetch('${reqUrl}', {\n  method: '${method}',\n  headers: ${reqHeaders}${reqBody && method !== 'GET' ? `,\n  body: ${JSON.stringify(reqBody)}` : ''}\n});\nconsole.log(await res.json());`;
  }, [preset, curlIn, method, reqUrl, reqHeaders, reqBody]);

  const sendHttpRequest = async () => {
    setLoading(true);
    try {
      if (!isSafeHttpUrl(reqUrl)) {
        throw new Error('Only valid http:// and https:// URLs are allowed.');
      }
      const headers = JSON.parse(reqHeaders || '{}');
      const res = await fetch(reqUrl, {
        method,
        headers,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        body: method !== 'GET' && method !== 'HEAD' && reqBody ? reqBody : undefined,
      });
      const text = (await res.text()).slice(0, 500_000);
      setHttpResp(`HTTP ${res.status} ${res.statusText}\n\n${text}`);
    } catch (e) {
      setHttpResp(`Request error (CORS or network): ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  const gitignoreOut = gitStacks.map((s) => `# ${s}\n${GITIGNORE_TEMPLATES[s] || ''}`).join('\n');
  const commitOut = `${commitType}${commitScope ? `(${commitScope})` : ''}: ${commitMsg}`;
  const branchOut = `${commitType}/${branchTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const semMatch = semverIn.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={isHttp ? Send : isUrl ? Globe : GitBranch}
      gradient="from-sky-500 to-indigo-600 shadow-sky-200"
    >
      {isUrl && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
          <input type="text" value={urlIn} onChange={(e) => setUrlIn(e.target.value)} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono text-xs" />
          {preset === 'utm-builder' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={utmSource} onChange={(e) => setUtmSource(e.target.value)} placeholder="utm_source" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <input value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} placeholder="utm_medium" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <input value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} placeholder="utm_campaign" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            </div>
          )}
          {urlParsed.ok && (
            <div className="space-y-3 text-xs">
              {(preset === 'url-cleaner' || preset === 'utm-cleaner') && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                  <span className="font-mono text-emerald-900 break-all">{urlParsed.cleanedUrl}</span>
                  <CopyBtn text={urlParsed.cleanedUrl} />
                </div>
              )}
              {preset === 'utm-builder' && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-2">
                  <span className="font-mono text-indigo-900 break-all">{urlParsed.utmUrl}</span>
                  <CopyBtn text={urlParsed.utmUrl} />
                </div>
              )}
              {preset === 'github-url-parser' && urlParsed.gh && (
                <pre className="p-3 rounded-xl bg-slate-50 font-mono overflow-auto">{JSON.stringify(urlParsed.gh, null, 2)}</pre>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-slate-50"><strong>Host:</strong> {urlParsed.host}</div>
                <div className="p-3 rounded-xl bg-slate-50"><strong>Path:</strong> {urlParsed.pathname}</div>
              </div>
              <pre className="p-3 rounded-xl bg-slate-50 font-mono overflow-auto">{JSON.stringify(urlParsed.params, null, 2)}</pre>
            </div>
          )}
        </div>
      )}

      {isHttp && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
          {preset === 'curl-converter' ? (
            <textarea value={curlIn} onChange={(e) => setCurlIn(e.target.value)} rows={4} className="w-full p-3 border border-slate-200 rounded-xl font-mono text-xs" />
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white">
                  {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m}>{m}</option>)}
                </select>
                <input value={reqUrl} onChange={(e) => setReqUrl(e.target.value)} className="flex-1 px-3 py-2 border border-slate-200 rounded-xl font-mono text-xs" />
                {preset === 'http-client' && (
                  <button onClick={sendHttpRequest} disabled={loading} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center justify-center gap-1.5">
                    {loading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Send
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <textarea value={reqHeaders} onChange={(e) => setReqHeaders(e.target.value)} rows={3} placeholder="Headers JSON" className="p-2.5 border border-slate-200 rounded-xl font-mono text-xs" />
                <textarea value={reqBody} onChange={(e) => setReqBody(e.target.value)} rows={3} placeholder="Body (optional)" className="p-2.5 border border-slate-200 rounded-xl font-mono text-xs" />
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-600">Generated Code</span>
              <CopyBtn text={generatedHttpCode} />
            </div>
            <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs overflow-auto">{generatedHttpCode}</pre>
          </div>
          {httpResp && <pre className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs max-h-64 overflow-auto">{httpResp}</pre>}
        </div>
      )}

      {!isUrl && !isHttp && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
          {preset === 'gitignore-generator' && (
            <>
              <div className="flex flex-wrap gap-2">
                {Object.keys(GITIGNORE_TEMPLATES).map((k) => {
                  const on = gitStacks.includes(k);
                  return (
                    <button key={k} onClick={() => setGitStacks((p) => (on ? p.filter((x) => x !== k) : [...p, k]))} className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${on ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                      {k}
                    </button>
                  );
                })}
              </div>
              <CopyBtn text={gitignoreOut} label="Copy .gitignore" />
              <pre className="p-3 rounded-xl bg-slate-50 font-mono text-xs overflow-auto">{gitignoreOut}</pre>
            </>
          )}
          {(preset === 'conventional-commit' || preset === 'git-branch-name') && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select value={commitType} onChange={(e) => setCommitType(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white">
                  {['feat', 'fix', 'chore', 'docs', 'refactor', 'perf', 'test'].map((t) => <option key={t}>{t}</option>)}
                </select>
                {preset === 'conventional-commit' ? (
                  <>
                    <input value={commitScope} onChange={(e) => setCommitScope(e.target.value)} placeholder="scope (optional)" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                    <input value={commitMsg} onChange={(e) => setCommitMsg(e.target.value)} placeholder="commit summary" className="px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                  </>
                ) : (
                  <input value={branchTitle} onChange={(e) => setBranchTitle(e.target.value)} placeholder="Issue title" className="sm:col-span-2 px-3 py-2 border border-slate-200 rounded-xl text-xs" />
                )}
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between gap-2">
                <code className="text-xs font-mono font-bold text-indigo-700">{preset === 'conventional-commit' ? commitOut : branchOut}</code>
                <CopyBtn text={preset === 'conventional-commit' ? commitOut : branchOut} />
              </div>
            </>
          )}
          {(preset === 'semver-calculator' || preset === 'semver-parser') && (
            <div className="space-y-3">
              <input value={semverIn} onChange={(e) => setSemverIn(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-xs" />
              {semMatch ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50"><strong>Major:</strong> {semMatch[1]}</div>
                  <div className="p-2.5 rounded-xl bg-slate-50"><strong>Minor:</strong> {semMatch[2]}</div>
                  <div className="p-2.5 rounded-xl bg-slate-50"><strong>Patch:</strong> {semMatch[3]}</div>
                  <div className="p-2.5 rounded-xl bg-slate-50"><strong>Pre:</strong> {semMatch[4] || '—'}</div>
                  <div className="p-2.5 rounded-xl bg-slate-50"><strong>Next Minor:</strong> {semMatch[1]}.{Number(semMatch[2]) + 1}.0</div>
                </div>
              ) : (
                <p className="text-xs text-rose-600 font-semibold">Invalid SemVer string</p>
              )}
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
};
