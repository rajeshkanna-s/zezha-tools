import React, { useState, useRef } from 'react';
import { Video, Download, Loader2, Circle, Square, Camera } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { encodeGifInWorker, zipFilesInWorker } from '@/workers/workerHelpers';

export type VideoMediaPreset =
  | 'video-inspector' | 'video-frames' | 'video-thumbnails' | 'video-to-gif' | 'gif-frames'
  | 'video-trim' | 'video-crop' | 'video-compress' | 'video-resize' | 'mute-video'
  | 'video-rotate' | 'video-speed' | 'video-converter' | 'gif-maker-media'
  | 'screen-recorder' | 'webcam-recorder' | 'voice-recorder' | 'webcam-photo';

const CFG: Record<VideoMediaPreset, { title: string; subtitle: string }> = {
  'video-inspector': { title: 'Video Inspector', subtitle: 'Inspect video resolution, duration, aspect ratio & file size locally' },
  'video-frames': { title: 'Extract Video Frames', subtitle: 'Capture frames at intervals from any video and download as ZIP' },
  'video-thumbnails': { title: 'Video Thumbnail Grid', subtitle: 'Generate storyboard thumbnail previews from video clips' },
  'video-to-gif': { title: 'Video to GIF Converter', subtitle: 'Convert short video clips into smooth animated GIFs using gifenc' },
  'gif-maker-media': { title: 'Images to GIF Maker', subtitle: 'Combine multiple images (or a video clip) into an animated GIF in a Web Worker' },
  'gif-frames': { title: 'GIF Frame Extractor', subtitle: 'Split animated GIF frames into individual PNGs using ImageDecoder' },
  'video-trim': { title: 'Trim Video', subtitle: 'Trim start and end timestamps and re-encode via MediaRecorder' },
  'video-crop': { title: 'Crop Video', subtitle: 'Crop video viewport area locally and export WebM' },
  'video-compress': { title: 'Compress Video', subtitle: 'Re-encode video at lower bitrate and resolution in-browser' },
  'video-resize': { title: 'Resize Video', subtitle: 'Scale video dimensions to 720p, 480p, or custom width' },
  'mute-video': { title: 'Mute Video', subtitle: 'Strip audio tracks from video files and export silent WebM' },
  'video-rotate': { title: 'Rotate Video', subtitle: 'Rotate video clips by 90°, 180°, or 270° client-side' },
  'video-speed': { title: 'Video Speed Changer', subtitle: 'Adjust video playback speed (0.5× to 2×) and export' },
  'video-converter': { title: 'Video to WebM Converter', subtitle: 'Transcode browser-playable videos into WebM locally' },
  'screen-recorder': { title: 'Screen Recorder', subtitle: 'Record your screen or browser tab + mic audio without extensions' },
  'webcam-recorder': { title: 'Webcam Recorder', subtitle: 'Record webcam video + audio locally and download immediately' },
  'voice-recorder': { title: 'Voice & Audio Recorder', subtitle: 'Record crisp microphone voice notes and download WebM/audio' },
  'webcam-photo': { title: 'Webcam Photo Booth', subtitle: 'Take instant photos with your webcam and download PNG' },
};

export const VideoGifRecorderStudio: React.FC<{ preset?: VideoMediaPreset }> = ({ preset = 'video-to-gif' }) => {
  const cfg = CFG[preset];
  const isRecorder = ['screen-recorder', 'webcam-recorder', 'voice-recorder', 'webcam-photo'].includes(preset);
  const [file, setFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [meta, setMeta] = useState<{ w: number; h: number; dur: number } | null>(null);
  const [fps, setFps] = useState(8);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(4);
  const [targetW, setTargetW] = useState(480);
  const [rotDeg, setRotDeg] = useState(90);
  const [speed, setSpeed] = useState(1.5);
  const [cropBox, setCropBox] = useState({ x: 10, y: 10, w: 80, h: 80 });
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [framesOut, setFramesOut] = useState<{ name: string; url: string; blob: Blob }[]>([]);
  const [gifResultUrl, setGifResultUrl] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const onFile = (files: File[]) => {
    setErrMsg('');
    if (gifResultUrl) URL.revokeObjectURL(gifResultUrl);
    setGifResultUrl('');
    setFramesOut([]);
    if (files.every((x) => x.type.startsWith('image/')) && preset === 'gif-maker-media') {
      setImageFiles(files);
      setFile(null);
      return;
    }
    const f = files[0];
    if (!f) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setImageFiles([]);
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
  };

  const makeGifFromImages = async () => {
    if (imageFiles.length === 0) return;
    setLoading(true);
    setErrMsg('');
    try {
      const urls = imageFiles.map((f) => URL.createObjectURL(f));
      const imgs = await Promise.all(urls.map(loadImageElement));
      urls.forEach((u) => URL.revokeObjectURL(u));
      const w = Math.min(targetW, imgs[0].naturalWidth || 480);
      const h = Math.max(1, Math.round(((imgs[0].naturalHeight || 360) / (imgs[0].naturalWidth || 480)) * w));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d')!;
      const delayMs = Math.round(1000 / Math.max(1, fps));
      const frames = imgs.map((im) => {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(im, 0, 0, w, h);
        return { delayMs, imageData: ctx.getImageData(0, 0, w, h) };
      });
      const blob = await encodeGifInWorker(w, h, frames, 0, 256);
      setGifResultUrl(URL.createObjectURL(blob));
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Could not build GIF from images.');
    } finally {
      setLoading(false);
    }
  };

  const downloadStoryboard = async () => {
    if (framesOut.length === 0) return;
    const urls = framesOut.slice(0, 16).map((f) => f.url);
    const imgs = await Promise.all(urls.map(loadImageElement));
    const cols = Math.min(4, imgs.length);
    const rows = Math.ceil(imgs.length / cols);
    const tw = 240, th = Math.round((imgs[0].naturalHeight / imgs[0].naturalWidth) * tw);
    const cv = document.createElement('canvas');
    cv.width = cols * tw + (cols + 1) * 8;
    cv.height = rows * th + (rows + 1) * 8;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, cv.width, cv.height);
    imgs.forEach((im, idx) => {
      const c = idx % cols, r = Math.floor(idx / cols);
      ctx.drawImage(im, 8 + c * (tw + 8), 8 + r * (th + 8), tw, th);
    });
    downloadBlob(await canvasToBlob(cv, 'image/png'), 'video-storyboard.png');
  };

  const extractGifOrFrames = async (makeGif: boolean) => {
    if (!file) return;
    setLoading(true);
    try {
      if (preset === 'gif-frames' && 'ImageDecoder' in window) {
        const Decoder = (window as unknown as { ImageDecoder: any }).ImageDecoder;
        const dec = new Decoder({ data: await file.arrayBuffer(), type: file.type || 'image/gif' });
        await dec.tracks.ready;
        const count = dec.tracks.selectedTrack.frameCount || 1;
        const out: { name: string; url: string; blob: Blob }[] = [];
        for (let i = 0; i < Math.min(count, 120); i++) {
          const { image } = await dec.decode({ frameIndex: i });
          const cv = document.createElement('canvas');
          cv.width = image.displayWidth;
          cv.height = image.displayHeight;
          cv.getContext('2d')!.drawImage(image, 0, 0);
          image.close();
          const blob = await canvasToBlob(cv, 'image/png');
          out.push({ name: `frame-${i + 1}.png`, url: URL.createObjectURL(blob), blob });
        }
        setFramesOut(out);
        return;
      }

      const v = videoRef.current;
      if (!v) return;
      const s = Math.max(0, startSec);
      const e = Math.min(v.duration || 4, Math.max(s + 0.2, endSec));
      const step = 1 / Math.max(1, fps);
      const w = Math.min(targetW, v.videoWidth || 480);
      const h = Math.max(1, Math.round(((v.videoHeight || 270) / (v.videoWidth || 480)) * w));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d')!;
      const captured: { delayMs: number; imageData: ImageData }[] = [];
      const pngs: { name: string; url: string; blob: Blob }[] = [];

      for (let t = s, idx = 1; t <= e && idx <= 80; t += step, idx++) {
        v.currentTime = t;
        await new Promise<void>((res) => {
          const onSeek = () => { v.removeEventListener('seeked', onSeek); res(); };
          v.addEventListener('seeked', onSeek);
        });
        ctx.drawImage(v, 0, 0, w, h);
        if (makeGif) {
          captured.push({ delayMs: Math.round(step * 1000), imageData: ctx.getImageData(0, 0, w, h) });
        } else {
          const blob = await canvasToBlob(cv, 'image/png');
          pngs.push({ name: `frame-${idx}.png`, url: URL.createObjectURL(blob), blob });
        }
      }

      if (makeGif && captured.length > 0) {
        const blob = await encodeGifInWorker(w, h, captured, 0, 256);
        if (gifResultUrl) URL.revokeObjectURL(gifResultUrl);
        setGifResultUrl(URL.createObjectURL(blob));
      } else {
        setFramesOut(pngs);
      }
    } finally {
      setLoading(false);
    }
  };

  const reencodeVideo = async () => {
    const v = videoRef.current;
    if (!v || !file) return;
    setLoading(true);
    try {
      const sx = preset === 'video-crop' ? (cropBox.x / 100) * v.videoWidth : 0;
      const sy = preset === 'video-crop' ? (cropBox.y / 100) * v.videoHeight : 0;
      const sw = preset === 'video-crop' ? Math.max(16, (cropBox.w / 100) * v.videoWidth) : v.videoWidth;
      const sh = preset === 'video-crop' ? Math.max(16, (cropBox.h / 100) * v.videoHeight) : v.videoHeight;
      const w = preset === 'video-resize' || preset === 'video-compress' ? Math.min(targetW, sw) : sw;
      const h = Math.round((sh / sw) * w);
      const rotated = preset === 'video-rotate' && rotDeg % 180 !== 0;
      const cv = document.createElement('canvas');
      cv.width = rotated ? h : w;
      cv.height = rotated ? w : h;
      const ctx = cv.getContext('2d')!;
      const stream = cv.captureStream(30);
      const rec = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
        videoBitsPerSecond: preset === 'video-compress' ? 900_000 : 2_500_000,
      });
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };

      const done = new Promise<Blob>((res) => {
        rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' }));
      });

      v.currentTime = startSec;
      v.muted = preset === 'mute-video' || true;
      v.playbackRate = preset === 'video-speed' ? speed : 1;
      await v.play();
      rec.start();

      const stopAt = Math.min(v.duration, Math.max(startSec + 0.5, endSec || v.duration));
      const drawLoop = () => {
        if (v.paused || v.ended || v.currentTime >= stopAt) {
          v.pause();
          rec.stop();
          return;
        }
        ctx.save();
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (preset === 'video-rotate') {
          ctx.translate(cv.width / 2, cv.height / 2);
          ctx.rotate((rotDeg * Math.PI) / 180);
          ctx.drawImage(v, -w / 2, -h / 2, w, h);
        } else {
          ctx.drawImage(v, sx, sy, sw, sh, 0, 0, w, h);
        }
        ctx.restore();
        requestAnimationFrame(drawLoop);
      };
      requestAnimationFrame(drawLoop);

      const blob = await done;
      downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-${preset}.webm`);
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    setErrMsg('');
    try {
    const md = navigator.mediaDevices;
    const stream =
      preset === 'screen-recorder'
        ? await md.getDisplayMedia({ video: true, audio: true })
        : preset === 'voice-recorder'
        ? await md.getUserMedia({ audio: true })
        : await md.getUserMedia({ video: true, audio: preset === 'webcam-recorder' });

    streamRef.current = stream;
    if (liveVideoRef.current && preset !== 'voice-recorder') {
      liveVideoRef.current.srcObject = stream;
      await liveVideoRef.current.play();
    }

    if (preset === 'webcam-photo') return;

    const mime = preset === 'voice-recorder' ? 'audio/webm' : 'video/webm';
    const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported(mime) ? mime : undefined });
    const chunks: Blob[] = [];
    rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(URL.createObjectURL(blob));
      stream.getTracks().forEach((t) => t.stop());
      setRecording(false);
    };
    rec.start();
    recorderRef.current = rec;
    setRecording(true);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Camera/microphone/screen capture permission denied or unavailable.');
    }
  };

  const takeWebcamSnapshot = async () => {
    const v = liveVideoRef.current;
    if (!v || !v.videoWidth) return;
    const cv = document.createElement('canvas');
    cv.width = v.videoWidth;
    cv.height = v.videoHeight;
    cv.getContext('2d')!.drawImage(v, 0, 0);
    const blob = await canvasToBlob(cv, 'image/png');
    downloadBlob(blob, `webcam-photo-${Date.now()}.png`);
  };

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={Video} gradient="from-pink-500 to-indigo-600 shadow-pink-200">
      {errMsg && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{errMsg}</div>}
      {isRecorder ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset !== 'voice-recorder' && (
            <video ref={liveVideoRef} muted playsInline className="w-full max-h-[50vh] rounded-xl bg-slate-900" />
          )}
          <div className="flex flex-wrap gap-2">
            {!recording && !streamRef.current && (
              <button onClick={startRecording} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-md">
                <Circle size={12} className="fill-white" /> {preset === 'webcam-photo' ? 'Start Camera' : 'Start Recording'}
              </button>
            )}
            {recording && (
              <button onClick={() => recorderRef.current?.stop()} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold">
                <Square size={12} className="fill-white" /> Stop Recording
              </button>
            )}
            {preset === 'webcam-photo' && streamRef.current && (
              <button onClick={takeWebcamSnapshot} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                <Camera size={14} /> Take Photo
              </button>
            )}
          </div>
          {recordedUrl && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              {preset === 'voice-recorder' ? <audio controls src={recordedUrl} className="w-full" /> : <video controls src={recordedUrl} className="w-full max-h-72 rounded-xl" />}
              <a href={recordedUrl} download={`${preset}.webm`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold no-underline">
                <Download size={14} /> Download Recording
              </a>
            </div>
          )}
        </div>
      ) : (
        <>
          <FileDropArea
            accept={preset === 'gif-frames' ? 'image/gif' : preset === 'gif-maker-media' ? 'image/*,video/*' : 'video/*'}
            multiple={preset === 'gif-maker-media'}
            onFiles={onFile}
            title={preset === 'gif-frames' ? 'Drop an animated GIF file' : preset === 'gif-maker-media' ? 'Drop multiple images or a video clip' : 'Drop a video file (MP4, WebM, MOV)'}
            badges={preset === 'gif-frames' ? ['GIF'] : preset === 'gif-maker-media' ? ['PNG', 'JPG', 'MP4', 'WEBM'] : ['MP4', 'WEBM', 'MOV']}
          />

          {preset === 'gif-maker-media' && imageFiles.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold text-slate-600">
                <label>FPS ({fps})<input type="range" min={1} max={24} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" /></label>
                <label>Width (px)<input type="number" min={120} max={1280} value={targetW} onChange={(e) => setTargetW(Number(e.target.value) || 480)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg" /></label>
              </div>
              <button onClick={makeGifFromImages} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
                {loading && <Loader2 size={14} className="animate-spin" />} Build GIF from {imageFiles.length} Image(s)
              </button>
            </div>
          )}

          {file && videoUrl && preset !== 'gif-frames' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setMeta({ w: v.videoWidth, h: v.videoHeight, dur: v.duration });
                  setEndSec(Math.min(5, Number(v.duration.toFixed(1))));
                }}
                className="w-full max-h-[45vh] rounded-xl bg-slate-900"
              />
              {meta && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50"><span className="text-slate-400">Resolution</span><p className="font-bold text-slate-900">{meta.w} × {meta.h}</p></div>
                  <div className="p-2.5 rounded-xl bg-slate-50"><span className="text-slate-400">Duration</span><p className="font-bold text-slate-900">{meta.dur.toFixed(2)}s</p></div>
                  <div className="p-2.5 rounded-xl bg-slate-50"><span className="text-slate-400">Size</span><p className="font-bold text-slate-900">{formatBytes(file.size)}</p></div>
                  <div className="p-2.5 rounded-xl bg-slate-50"><span className="text-slate-400">Type</span><p className="font-bold text-slate-900">{file.type || 'video'}</p></div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="text-xs font-semibold text-slate-600">Start (s)<input type="number" step="0.5" min={0} value={startSec} onChange={(e) => setStartSec(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
                <label className="text-xs font-semibold text-slate-600">End (s)<input type="number" step="0.5" min={0.5} value={endSec} onChange={(e) => setEndSec(Number(e.target.value) || 4)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
                <label className="text-xs font-semibold text-slate-600">Width (px)<input type="number" min={120} max={1920} value={targetW} onChange={(e) => setTargetW(Number(e.target.value) || 480)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
                {['video-to-gif', 'gif-maker-media', 'video-frames', 'video-thumbnails'].includes(preset) ? (
                  <label className="text-xs font-semibold text-slate-600">FPS<input type="number" min={1} max={24} value={fps} onChange={(e) => setFps(Number(e.target.value) || 8)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
                ) : preset === 'video-rotate' ? (
                  <label className="text-xs font-semibold text-slate-600">Angle<select value={rotDeg} onChange={(e) => setRotDeg(Number(e.target.value))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option></select></label>
                ) : (
                  <label className="text-xs font-semibold text-slate-600">Speed ({speed}×)<input type="range" min={0.5} max={2.5} step={0.25} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="mt-2.5 w-full accent-indigo-600" /></label>
                )}
              </div>

              {preset === 'video-crop' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold text-slate-600">
                  <label>Crop X ({cropBox.x}%)<input type="range" min={0} max={80} value={cropBox.x} onChange={(e) => setCropBox((b) => ({ ...b, x: Number(e.target.value) }))} className="w-full accent-indigo-600" /></label>
                  <label>Crop Y ({cropBox.y}%)<input type="range" min={0} max={80} value={cropBox.y} onChange={(e) => setCropBox((b) => ({ ...b, y: Number(e.target.value) }))} className="w-full accent-indigo-600" /></label>
                  <label>Width ({cropBox.w}%)<input type="range" min={20} max={100} value={cropBox.w} onChange={(e) => setCropBox((b) => ({ ...b, w: Number(e.target.value) }))} className="w-full accent-indigo-600" /></label>
                  <label>Height ({cropBox.h}%)<input type="range" min={20} max={100} value={cropBox.h} onChange={(e) => setCropBox((b) => ({ ...b, h: Number(e.target.value) }))} className="w-full accent-indigo-600" /></label>
                </div>
              )}

              {preset !== 'video-inspector' && (
                <button
                  onClick={() => ['video-to-gif', 'gif-maker-media'].includes(preset) ? extractGifOrFrames(true) : ['video-frames', 'video-thumbnails'].includes(preset) ? extractGifOrFrames(false) : reencodeVideo()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md"
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  {['video-to-gif', 'gif-maker-media'].includes(preset) ? 'Create Animated GIF' : ['video-frames', 'video-thumbnails'].includes(preset) ? 'Extract Frames' : 'Process & Export WebM'}
                </button>
              )}
            </div>
          )}

          {preset === 'gif-frames' && file && (
            <button onClick={() => extractGifOrFrames(false)} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md">
              {loading && <Loader2 size={14} className="animate-spin" />} Extract GIF Frames
            </button>
          )}

          {gifResultUrl && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col items-center gap-3">
              <img src={gifResultUrl} alt="Video GIF" className="max-h-72 rounded-lg" />
              <a href={gifResultUrl} download="video.gif" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold no-underline">
                <Download size={14} /> Download GIF
              </a>
            </div>
          )}

          {framesOut.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <span className="text-xs font-bold text-slate-700">Extracted {framesOut.length} frame(s)</span>
                <div className="flex flex-wrap gap-2">
                  {preset === 'video-thumbnails' && (
                    <button onClick={downloadStoryboard} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                      <Download size={13} /> Download Grid PNG
                    </button>
                  )}
                  <button
                    onClick={async () => downloadBlob(await zipFilesInWorker(framesOut.map((f) => ({ name: f.name, blob: f.blob }))), 'frames.zip')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Download size={13} /> Download All (ZIP)
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {framesOut.slice(0, 24).map((f) => (
                  <img key={f.name} src={f.url} alt={f.name} onClick={() => downloadBlob(f.blob, f.name)} className="rounded-lg border border-slate-200 cursor-pointer hover:ring-2 hover:ring-indigo-400" />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </ToolShell>
  );
};
