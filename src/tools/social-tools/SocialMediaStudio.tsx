import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Share2, Download, MessageSquare } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
import { CalcHero, CalcStatCard, fmtNum } from '../shared/CalcUI';
import { canvasToBlob, downloadBlob, loadImageElement } from '../shared/download';

export type SocialPreset =
  | 'social-image-maker' | 'social-image-resizer' | 'instagram-post-image' | 'instagram-story-image'
  | 'x-post-image' | 'x-header-image' | 'linkedin-post-image' | 'linkedin-banner-image'
  | 'youtube-thumbnail-image' | 'youtube-banner-image' | 'og-image-maker' | 'profile-picture-maker'
  | 'social-character-counter' | 'caption-formatter' | 'line-break-formatter' | 'hashtag-formatter' | 'thread-splitter';

const SIZE_PRESETS: Record<string, { title: string; w: number; h: number }> = {
  'social-image-maker': { title: 'Social Image Maker', w: 1200, h: 630 },
  'social-image-resizer': { title: 'Social Image Resizer', w: 1080, h: 1080 },
  'instagram-post-image': { title: 'Instagram Post (1080×1080)', w: 1080, h: 1080 },
  'instagram-story-image': { title: 'Instagram Story / Reel (1080×1920)', w: 1080, h: 1920 },
  'x-post-image': { title: 'X / Twitter Post Image (1200×675)', w: 1200, h: 675 },
  'x-header-image': { title: 'X / Twitter Header (1500×500)', w: 1500, h: 500 },
  'linkedin-post-image': { title: 'LinkedIn Post Image (1200×627)', w: 1200, h: 627 },
  'linkedin-banner-image': { title: 'LinkedIn Banner (1584×396)', w: 1584, h: 396 },
  'youtube-thumbnail-image': { title: 'YouTube Thumbnail (1280×720)', w: 1280, h: 720 },
  'youtube-banner-image': { title: 'YouTube Channel Banner (2560×1440)', w: 2560, h: 1440 },
  'og-image-maker': { title: 'OpenGraph OG Image (1200×630)', w: 1200, h: 630 },
  'profile-picture-maker': { title: 'Profile Picture / Avatar Maker (800×800)', w: 800, h: 800 },
};

const TEXT_TITLES: Record<string, string> = {
  'social-character-counter': 'Social Character Limit Checker',
  'caption-formatter': 'Social Caption Formatter',
  'line-break-formatter': 'Instagram / LinkedIn Line Break Formatter',
  'hashtag-formatter': 'Hashtag Formatter & Cleaner',
  'thread-splitter': 'X / Threads Post Splitter',
};

export const SocialMediaStudio: React.FC<{ preset?: SocialPreset }> = ({ preset = 'social-image-maker' }) => {
  const isText = preset in TEXT_TITLES;
  const spec = SIZE_PRESETS[preset] || SIZE_PRESETS['social-image-maker'];

  const [headline, setHeadline] = useState('Build Faster with Zezha Tools');
  const [subline, setSubline] = useState('550+ free client-side tools — zero uploads');
  const [bg1, setBg1] = useState('#4f46e5');
  const [bg2, setBg2] = useState('#7c3aed');
  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [postText, setPostText] = useState('Zezha Tools runs 550+ browser utilities locally.\n\nNo uploads. Works offline as a PWA. Built for speed and privacy across images, PDFs, audio, video, code, and business docs.\n\n#webdev #productivity #privacy');

  const drawSocial = useCallback(() => {
    if (isText || !canvasRef.current) return;
    const cv = canvasRef.current;
    cv.width = spec.w;
    cv.height = spec.h;
    const ctx = cv.getContext('2d')!;

    if (preset === 'profile-picture-maker') {
      ctx.clearRect(0, 0, spec.w, spec.h);
      ctx.save();
      ctx.beginPath();
      ctx.arc(spec.w / 2, spec.h / 2, spec.w / 2, 0, Math.PI * 2);
      ctx.clip();
    }

    const g = ctx.createLinearGradient(0, 0, spec.w, spec.h);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, spec.w, spec.h);

    if (uploadedImg) {
      const ratio = Math.max(spec.w / uploadedImg.naturalWidth, spec.h / uploadedImg.naturalHeight);
      const dw = uploadedImg.naturalWidth * ratio;
      const dh = uploadedImg.naturalHeight * ratio;
      ctx.drawImage(uploadedImg, (spec.w - dw) / 2, (spec.h - dh) / 2, dw, dh);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(0, 0, spec.w, spec.h);
    }

    if (preset !== 'profile-picture-maker' || !uploadedImg) {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(Math.min(spec.w, spec.h) * 0.085)}px Inter, sans-serif`;
      ctx.fillText(headline, spec.w / 2, spec.h / 2 - 12, spec.w * 0.85);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `600 ${Math.round(Math.min(spec.w, spec.h) * 0.04)}px Inter, sans-serif`;
      ctx.fillText(subline, spec.w / 2, spec.h / 2 + Math.round(Math.min(spec.w, spec.h) * 0.08), spec.w * 0.82);
    }

    if (preset === 'profile-picture-maker') ctx.restore();
  }, [isText, spec.w, spec.h, preset, bg1, bg2, uploadedImg, headline, subline]);

  useEffect(() => {
    drawSocial();
  }, [drawSocial]);

  const threadPosts = useMemo(() => {
    const words = postText.trim().split(/\s+/);
    const chunks: string[] = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > 265) {
        chunks.push(cur.trim());
        cur = w;
      } else {
        cur = (cur + ' ' + w).trim();
      }
    }
    if (cur) chunks.push(cur);
    return chunks.map((c, i) => `${c} (${i + 1}/${chunks.length})`);
  }, [postText]);

  const formattedText = useMemo(() => {
    if (preset === 'line-break-formatter') return postText.replace(/\n\n/g, '\n\u2800\n');
    if (preset === 'caption-formatter') {
      return postText
        .split('\n')
        .map((line) => line.replace(/[ \t]+$/g, '').replace(/ {2,}/g, ' '))
        .join('\n')
        .replace(/\n{3,}/g, '\n\u2800\n')
        .trim();
    }
    if (preset === 'hashtag-formatter') {
      const words = postText.replace(/#/g, '').split(/[\s,]+/).filter(Boolean);
      return [...new Set(words.map((w) => `#${w.replace(/[^a-zA-Z0-9_]/g, '')}`))].join(' ');
    }
    if (preset === 'thread-splitter') return threadPosts.join('\n\n---\n\n');
    return postText;
  }, [preset, postText, threadPosts]);

  return (
    <ToolShell
      title={isText ? TEXT_TITLES[preset] : spec.title}
      subtitle={isText ? 'Optimize social posts, threads, line breaks & hashtags locally' : `Exact ${spec.w} × ${spec.h} px export ready for upload`}
      icon={isText ? MessageSquare : Share2}
      gradient="from-pink-500 to-violet-600 shadow-pink-200"
    >
      {isText ? (() => {
        const chars = postText.length;
        const words = postText.trim() ? postText.trim().split(/\s+/).length : 0;
        const hashtags = (postText.match(/#[a-zA-Z0-9_]+/g) || []).length;
        const mentions = (postText.match(/@[a-zA-Z0-9_]+/g) || []).length;
        const platforms = [
          { name: 'X / Twitter', limit: 280 },
          { name: 'Bluesky', limit: 300 },
          { name: 'Threads', limit: 500 },
          { name: 'Instagram Caption', limit: 2200 },
          { name: 'LinkedIn Post', limit: 3000 },
          { name: 'YouTube Title', limit: 100 },
          { name: 'SMS Segment', limit: 160 },
          { name: 'SEO Meta Desc', limit: 160 },
        ];
        const fitsCount = platforms.filter((p) => chars <= p.limit).length;

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Post / Caption Text</label>
                <button type="button" onClick={() => setPostText('')} className="text-xs font-semibold text-slate-400 hover:text-rose-500 cursor-pointer">
                  Clear
                </button>
              </div>
              <textarea
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                rows={5}
                placeholder="Write or paste your social media post..."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <CalcHero
              label={preset === 'thread-splitter' ? 'Thread Split Summary' : 'Live Character & Word Count'}
              value={preset === 'thread-splitter' ? `${threadPosts.length} Thread ${threadPosts.length === 1 ? 'Post' : 'Posts'}` : `${fmtNum(chars, 0)} characters`}
              badge={`${fitsCount} / ${platforms.length} Platforms Fit`}
              sublabel={`${fmtNum(words, 0)} words · ${hashtags} hashtags · ${mentions} mentions · ~${Math.max(1, Math.ceil(words / 200))} min read`}
              tone={chars > 280 && preset === 'social-character-counter' ? 'amber' : 'indigo'}
              copyText={formattedText}
              secondary={[
                { label: 'Words', value: fmtNum(words, 0) },
                { label: 'Hashtags', value: String(hashtags) },
                { label: 'Mentions', value: String(mentions) },
              ]}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {platforms.map((p) => {
                const pct = Math.min(100, (chars / p.limit) * 100);
                const over = chars > p.limit;
                const warn = !over && pct >= 85;
                return (
                  <div key={p.name} className={`rounded-xl border p-3.5 space-y-2 ${over ? 'bg-rose-50/70 border-rose-200' : 'bg-white border-slate-200/80'}`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800 truncate">{p.name}</span>
                      <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${over ? 'bg-rose-100 text-rose-700' : warn ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {over ? `+${chars - p.limit} over` : `${p.limit - chars} left`}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div style={{ width: `${pct}%` }} className={`h-full rounded-full transition-all ${over ? 'bg-rose-500' : warn ? 'bg-amber-400' : 'bg-emerald-500'}`} />
                    </div>
                    <div className="text-[11px] font-mono font-semibold text-slate-500 tabular-nums">
                      {chars} / {p.limit}
                    </div>
                  </div>
                );
              })}
            </div>

            {preset === 'thread-splitter' ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Individual Thread Posts ({threadPosts.length})</span>
                  <CopyBtn text={formattedText} label="Copy All" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {threadPosts.map((chunk, i) => (
                    <div key={i} className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600">Post {i + 1} · {chunk.length}/280</span>
                        <CopyBtn text={chunk} label="Copy" />
                      </div>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">{chunk}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : preset !== 'social-character-counter' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">Formatted Output</span>
                  <CopyBtn text={formattedText} label="Copy Output" />
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{formattedText}</pre>
              </div>
            )}

            {preset === 'social-character-counter' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <CalcStatCard label="Chars (No Spaces)" value={fmtNum(postText.replace(/\s/g, '').length, 0)} tone="indigo" />
                <CalcStatCard label="Lines" value={String(postText ? postText.split(/\r?\n/).length : 0)} tone="sky" />
                <CalcStatCard label="Est. Reading Time" value={`${Math.max(1, Math.ceil(words / 200))} min`} hint="At 200 WPM" tone="emerald" />
                <CalcStatCard label="Est. Speaking Time" value={`${Math.max(1, Math.ceil(words / 130))} min`} hint="At 130 WPM" tone="violet" />
              </div>
            )}
          </div>
        );
      })() : (
        <div className="space-y-4">
          <FileDropArea
            compact
            accept="image/*"
            onFiles={async (fs) => {
              if (!fs[0]) return;
              const u = URL.createObjectURL(fs[0]);
              setUploadedImg(await loadImageElement(u));
              URL.revokeObjectURL(u);
            }}
            title="Optional: Drop background/avatar photo"
            badges={[`${spec.w}×${spec.h}`]}
          />
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Headline" className="px-3 py-2 border border-slate-200 rounded-xl" />
              <input value={subline} onChange={(e) => setSubline(e.target.value)} placeholder="Subtitle" className="px-3 py-2 border border-slate-200 rounded-xl" />
              <input type="color" value={bg1} onChange={(e) => setBg1(e.target.value)} className="w-full h-9 rounded-xl border border-slate-200" />
              <input type="color" value={bg2} onChange={(e) => setBg2(e.target.value)} className="w-full h-9 rounded-xl border border-slate-200" />
            </div>
            <div className="rounded-xl bg-slate-100 p-3 flex justify-center">
              <canvas ref={canvasRef} className="max-w-full max-h-[48vh] rounded-lg shadow-sm" />
            </div>
            <button
              onClick={async () => canvasRef.current && downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), `${preset}.png`)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md"
            >
              <Download size={14} /> Download {spec.w}×{spec.h} PNG
            </button>
          </div>
        </div>
      )}
    </ToolShell>
  );
};
