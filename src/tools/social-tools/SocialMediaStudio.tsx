import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Share2, Download, MessageSquare } from 'lucide-react';
import { ToolShell, FileDropArea, CopyBtn } from '../shared/ToolShell';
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
      {isText ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <textarea value={postText} onChange={(e) => setPostText(e.target.value)} rows={6} className="w-full p-3 border border-slate-200 rounded-xl text-xs" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              ['X / Twitter', 280], ['Threads', 500], ['Instagram', 2200], ['LinkedIn', 3000],
            ].map(([name, limit]) => (
              <div key={String(name)} className={`p-3 rounded-xl border ${postText.length > Number(limit) ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-slate-50 border-slate-100 text-slate-700'}`}>
                <strong>{name}:</strong> {postText.length} / {limit}
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-600">Formatted Output</span>
              <CopyBtn text={formattedText} />
            </div>
            <pre className="p-3 rounded-xl bg-slate-50 text-xs whitespace-pre-wrap">{formattedText}</pre>
          </div>
        </div>
      ) : (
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
