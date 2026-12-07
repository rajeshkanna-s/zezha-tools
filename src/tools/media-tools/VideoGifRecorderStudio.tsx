import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Video, Download, Loader2, Circle, Square, Camera, Play, Pause,
  Repeat, Volume2, VolumeX, RotateCcw, Scissors, Crop, X, ChevronLeft, ChevronRight
} from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { ContinueToBar } from '../shared/ContinueToBar';
import { NumericInput } from '@/components/NumericInput';
import { canvasToBlob, downloadBlob, formatBytes, loadImageElement } from '../shared/download';
import { encodeGifInWorker, zipFilesInWorker } from '@/workers/workerHelpers';
import { consumeToolHandoff, stageToolHandoff } from '@/utils/toolHandoff';

export type VideoMediaPreset =
  | 'video-inspector' | 'video-frames' | 'video-thumbnails' | 'video-to-gif' | 'gif-frames'
  | 'video-trim' | 'video-crop' | 'video-compress' | 'video-resize' | 'mute-video'
  | 'video-rotate' | 'video-speed' | 'video-converter' | 'gif-maker-media'
  | 'screen-recorder' | 'webcam-recorder' | 'voice-recorder' | 'webcam-photo';

const CFG: Record<VideoMediaPreset, { title: string; subtitle: string }> = {
  'video-inspector': { title: 'Video Inspector', subtitle: 'Inspect video resolution, aspect ratio, duration, bitrate & filmstrip frames locally' },
  'video-frames': { title: 'Extract Video Frames', subtitle: 'Select a timeline range, capture PNG frames at custom FPS & download as ZIP' },
  'video-thumbnails': { title: 'Video Thumbnail Grid', subtitle: 'Generate crisp storyboard thumbnail contact sheets from any video clip' },
  'video-to-gif': { title: 'Video to GIF Converter', subtitle: 'Trim exact start/end on filmstrip timeline and convert into smooth GIFs in a Web Worker' },
  'gif-maker-media': { title: 'Images to GIF Maker', subtitle: 'Combine multiple images or a trimmed video clip into an animated GIF locally' },
  'gif-frames': { title: 'GIF Frame Extractor', subtitle: 'Split animated GIF frames into individual PNGs and download individually or as ZIP' },
  'video-trim': { title: 'Video Trimmer', subtitle: 'Drag on the filmstrip timeline to trim start/end, preview with audio & export fast MP4 or WebM' },
  'video-crop': { title: 'Crop Video', subtitle: 'Drag visual crop handles directly over the video preview and export MP4 or WebM' },
  'video-compress': { title: 'Compress Video', subtitle: 'Trim & re-encode video at lower bitrate and resolution to MP4/WebM with live size comparison' },
  'video-resize': { title: 'Resize Video', subtitle: 'Scale video dimensions to 1080p, 720p, 480p, or custom width while preserving audio' },
  'mute-video': { title: 'Mute Video', subtitle: 'Strip all audio tracks cleanly and export silent MP4 or WebM video' },
  'video-rotate': { title: 'Rotate Video', subtitle: 'Rotate video clips by 90°, 180°, or 270° with live preview & audio preservation' },
  'video-speed': { title: 'Video Speed Changer', subtitle: 'Adjust video playback speed (0.25× to 3×) with instant preview & MP4/WebM export' },
  'video-converter': { title: 'Video Converter (MP4 / WebM)', subtitle: 'Convert browser-playable videos locally between MP4 (H.264) and WebM (VP9)' },
  'screen-recorder': { title: 'Screen Recorder', subtitle: 'Record screen or tab + mic audio with live timer, Pause/Resume & instant download' },
  'webcam-recorder': { title: 'Webcam Recorder', subtitle: 'Record webcam video + audio with live VU audio meter & instant preview' },
  'voice-recorder': { title: 'Voice & Audio Recorder', subtitle: 'Record microphone voice notes with live animated waveform meter & instant playback' },
  'webcam-photo': { title: 'Webcam Photo Booth', subtitle: 'Capture crisp snapshots from your webcam into a downloadable gallery strip' },
};

function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${mins}:${rem.toFixed(2).padStart(5, '0')}`;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function createCrossBrowserAudioContext(): AudioContext {
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new Ctor();
}

function pickRecorderMime(kind: 'video-mp4' | 'video-webm' | 'audio'): { mimeType?: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') return { ext: kind === 'audio' ? 'webm' : 'mp4' };
  const candidates =
    kind === 'audio'
      ? [
          { mime: 'audio/webm;codecs=opus', ext: 'webm' },
          { mime: 'audio/mp4', ext: 'm4a' },
          { mime: 'audio/webm', ext: 'webm' },
        ]
      : kind === 'video-mp4'
      ? [
          { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
          { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
          { mime: 'video/mp4', ext: 'mp4' },
          { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
          { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
          { mime: 'video/webm', ext: 'webm' },
        ]
      : [
          { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
          { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
          { mime: 'video/webm', ext: 'webm' },
          { mime: 'video/mp4', ext: 'mp4' },
        ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mime)) return { mimeType: c.mime, ext: c.ext };
  }
  return { ext: kind === 'video-mp4' ? 'mp4' : 'webm' };
}

// Keep one AudioContext/MediaElementAudioSourceNode per HTMLVideoElement across multiple exports
const videoAudioGraph = new WeakMap<
  HTMLVideoElement,
  { ctx: AudioContext; src: MediaElementAudioSourceNode; dest: MediaStreamAudioDestinationNode }
>();

export const VideoGifRecorderStudio: React.FC<{ preset?: VideoMediaPreset }> = ({ preset = 'video-trim' }) => {
  const cfg = CFG[preset];
  const isRecorder = ['screen-recorder', 'webcam-recorder', 'voice-recorder', 'webcam-photo'].includes(preset);

  const [file, setFile] = useState<File | null>(null);
  const exportedVideoFileRef = useRef<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [meta, setMeta] = useState<{ w: number; h: number; dur: number } | null>(null);
  const [filmstrip, setFilmstrip] = useState<string[]>([]);

  // Timeline & playback state
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [isPlayingSel, setIsPlayingSel] = useState(false);
  const [loopSel, setLoopSel] = useState(true);
  const [muteAudio, setMuteAudio] = useState(preset === 'mute-video');

  // Transform / GIF controls
  const [fps, setFps] = useState(10);
  const [targetW, setTargetW] = useState(preset === 'video-to-gif' ? 480 : 720);
  const [bitrateKbps, setBitrateKbps] = useState(preset === 'video-compress' ? 900 : 2500);
  const [rotDeg, setRotDeg] = useState(preset === 'video-rotate' ? 90 : 0);
  const [speed, setSpeed] = useState(preset === 'video-speed' ? 1.5 : 1);
  const [cropBox, setCropBox] = useState({ x: 10, y: 10, w: 80, h: 80 });

  // Export & preview outputs
  const [loading, setLoading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [errMsg, setErrMsg] = useState('');
  const [framesOut, setFramesOut] = useState<{ name: string; url: string; blob: Blob }[]>([]);
  const [gifResultUrl, setGifResultUrl] = useState('');
  const [gifSize, setGifSize] = useState(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState('');
  const [exportedVideoSize, setExportedVideoSize] = useState(0);
  const [exportFormat, setExportFormat] = useState<'mp4' | 'webm'>(preset === 'video-converter' ? 'webm' : 'mp4');
  const [exportedExt, setExportedExt] = useState<'mp4' | 'webm'>('mp4');
  const [exportEngineLabel, setExportEngineLabel] = useState('');

  // Recorder state
  const [recording, setRecording] = useState(false);
  const [pausedRec, setPausedRec] = useState(false);
  const [recElapsed, setRecElapsed] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState('');
  const [recordedSize, setRecordedSize] = useState(0);
  const [recordedExt, setRecordedExt] = useState('webm');
  const [snapshots, setSnapshots] = useState<{ url: string; blob: Blob }[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const cropStageRef = useRef<HTMLDivElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const meterCanvasRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const timelineDragRef = useRef<null | 'start' | 'end' | 'new' | 'move'>(null);
  const timelineAnchorRef = useRef(0);
  const timelineInitRef = useRef<[number, number]>([0, 0]);
  const cropDragRef = useRef<null | { mode: 'move' | 'nw' | 'ne' | 'sw' | 'se'; startX: number; startY: number; box: { x: number; y: number; w: number; h: number } }>(null);

  useEffect(() => {
    setMuteAudio(preset === 'mute-video');
    setRotDeg(preset === 'video-rotate' ? 90 : 0);
    setSpeed(preset === 'video-speed' ? 1.5 : 1);
    setTargetW(preset === 'video-to-gif' ? 480 : 720);
    setBitrateKbps(preset === 'video-compress' ? 900 : 2500);
  }, [preset]);

  // Cleanup recorder streams & timers on unmount
  useEffect(() => {
    return () => {
      if (recTimerRef.current !== null) clearInterval(recTimerRef.current);
      if (meterRafRef.current !== null) cancelAnimationFrame(meterRafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Generate 10 crisp filmstrip thumbnails in the background using an offscreen video element
  const generateFilmstrip = useCallback(async (url: string, duration: number) => {
    if (!duration || duration <= 0) return;
    const offVid = document.createElement('video');
    offVid.src = url;
    offVid.muted = true;
    offVid.playsInline = true;
    offVid.preload = 'auto';
    await new Promise<void>((res) => {
      offVid.onloadeddata = () => res();
      offVid.onerror = () => res();
    });
    if (!offVid.videoWidth) return;

    const count = 10;
    const tw = 140;
    const th = Math.max(48, Math.round((offVid.videoHeight / offVid.videoWidth) * tw));
    const cv = document.createElement('canvas');
    cv.width = tw;
    cv.height = th;
    const ctx = cv.getContext('2d')!;
    const thumbs: string[] = [];

    for (let i = 0; i < count; i++) {
      const t = Math.min(duration - 0.05, (i + 0.5) * (duration / count));
      offVid.currentTime = Math.max(0, t);
      await new Promise<void>((res) => {
        const done = () => { offVid.removeEventListener('seeked', done); res(); };
        offVid.addEventListener('seeked', done);
        setTimeout(done, 450);
      });
      ctx.drawImage(offVid, 0, 0, tw, th);
      thumbs.push(cv.toDataURL('image/jpeg', 0.65));
    }
    setFilmstrip(thumbs);
  }, []);

  const onFile = (files: File[]) => {
    setErrMsg('');
    if (gifResultUrl) URL.revokeObjectURL(gifResultUrl);
    if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
    setGifResultUrl('');
    setExportedVideoUrl('');
    setFramesOut([]);
    setFilmstrip([]);
    setIsPlayingSel(false);

    if (files.every((x) => x.type.startsWith('image/')) && preset === 'gif-maker-media') {
      setImageFiles(files);
      setFile(null);
      return;
    }
    const f = files[0];
    if (!f) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const nextUrl = URL.createObjectURL(f);
    exportedVideoFileRef.current = null;
    setImageFiles([]);
    setFile(f);
    setVideoUrl(nextUrl);
    setMeta(null);
  };

  useEffect(() => {
    const handoff = consumeToolHandoff(preset);
    if (handoff?.file) {
      onFile([handoff.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  // Sync video playback cleanly with [startSec, endSec] selection and speed
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = preset === 'video-speed' ? speed : 1;
    v.muted = muteAudio;
  }, [speed, muteAudio, preset]);

  const togglePlaySelection = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !meta) return;
    if (!v.paused) {
      v.pause();
      setIsPlayingSel(false);
      return;
    }
    const stopAt = Math.min(meta.dur, Math.max(startSec + 0.1, endSec || meta.dur));
    if (v.currentTime < startSec || v.currentTime >= stopAt - 0.05) {
      v.currentTime = startSec;
    }
    v.muted = muteAudio;
    v.playbackRate = preset === 'video-speed' ? speed : 1;
    try {
      await v.play();
      setIsPlayingSel(true);
    } catch {
      setIsPlayingSel(false);
    }
  }, [meta, startSec, endSec, muteAudio, preset, speed]);

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !meta || loading) return;
    const t = v.currentTime;
    setCurrentSec(t);
    const stopAt = Math.min(meta.dur, Math.max(startSec + 0.1, endSec || meta.dur));
    if (!v.paused && t >= stopAt) {
      if (loopSel) {
        v.currentTime = startSec;
      } else {
        v.pause();
        v.currentTime = startSec;
        setIsPlayingSel(false);
      }
    }
  };

  // Filmstrip drag handlers
  const clientXToSec = (clientX: number): number => {
    const el = timelineRef.current;
    if (!el || !meta) return 0;
    const r = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
    return Number((frac * meta.dur).toFixed(2));
  };

  const seekVideoTo = (sec: number) => {
    const v = videoRef.current;
    if (v && meta) {
      const clamped = Math.max(0, Math.min(meta.dur, sec));
      v.currentTime = clamped;
      setCurrentSec(clamped);
    }
  };

  const onTimelineDown = (e: React.PointerEvent<HTMLDivElement>, forcedMode?: 'start' | 'end' | 'move') => {
    if (!meta) return;
    e.stopPropagation();
    const el = timelineRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    const sec = clientXToSec(e.clientX);
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlayingSel(false);
    }

    if (forcedMode) {
      timelineDragRef.current = forcedMode;
      timelineAnchorRef.current = sec;
      timelineInitRef.current = [startSec, endSec];
      if (forcedMode === 'start') seekVideoTo(startSec);
      if (forcedMode === 'end') seekVideoTo(endSec);
    } else {
      timelineDragRef.current = 'new';
      timelineAnchorRef.current = sec;
      setStartSec(sec);
      setEndSec(Math.min(meta.dur, Number((sec + 0.1).toFixed(2))));
      seekVideoTo(sec);
    }
  };

  const onTimelineMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const mode = timelineDragRef.current;
    if (!mode || !meta) return;
    const sec = clientXToSec(e.clientX);
    if (mode === 'start') {
      const next = Math.max(0, Math.min(endSec - 0.1, sec));
      setStartSec(Number(next.toFixed(2)));
      seekVideoTo(next);
    } else if (mode === 'end') {
      const next = Math.min(meta.dur, Math.max(startSec + 0.1, sec));
      setEndSec(Number(next.toFixed(2)));
      seekVideoTo(next);
    } else if (mode === 'new') {
      const a = Math.min(timelineAnchorRef.current, sec);
      const b = Math.max(timelineAnchorRef.current, sec);
      setStartSec(Number(a.toFixed(2)));
      setEndSec(Number(Math.min(meta.dur, Math.max(a + 0.1, b)).toFixed(2)));
      seekVideoTo(sec);
    } else if (mode === 'move') {
      const delta = sec - timelineAnchorRef.current;
      const [initS, initE] = timelineInitRef.current;
      const span = initE - initS;
      const nextS = Math.max(0, Math.min(meta.dur - span, initS + delta));
      setStartSec(Number(nextS.toFixed(2)));
      setEndSec(Number((nextS + span).toFixed(2)));
      seekVideoTo(nextS);
    }
  };

  const onTimelineUp = () => {
    timelineDragRef.current = null;
  };

  // Interactive visual drag-and-drop crop box over the video
  const startCropDrag = (e: React.PointerEvent, mode: 'move' | 'nw' | 'ne' | 'sw' | 'se') => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    cropDragRef.current = { mode, startX: e.clientX, startY: e.clientY, box: { ...cropBox } };
  };

  const moveCropDrag = (e: React.PointerEvent) => {
    const d = cropDragRef.current;
    const stage = cropStageRef.current;
    if (!d || !stage) return;
    const r = stage.getBoundingClientRect();
    const dxPct = ((e.clientX - d.startX) / Math.max(1, r.width)) * 100;
    const dyPct = ((e.clientY - d.startY) / Math.max(1, r.height)) * 100;
    const b = { ...d.box };
    const minSize = 10;

    if (d.mode === 'move') {
      b.x = Math.max(0, Math.min(100 - b.w, b.x + dxPct));
      b.y = Math.max(0, Math.min(100 - b.h, b.y + dyPct));
    } else {
      if (d.mode.includes('w')) {
        const nx = Math.max(0, Math.min(d.box.x + d.box.w - minSize, d.box.x + dxPct));
        b.w = d.box.w + (d.box.x - nx);
        b.x = nx;
      }
      if (d.mode.includes('e')) {
        b.w = Math.max(minSize, Math.min(100 - d.box.x, d.box.w + dxPct));
      }
      if (d.mode.includes('n')) {
        const ny = Math.max(0, Math.min(d.box.y + d.box.h - minSize, d.box.y + dyPct));
        b.h = d.box.h + (d.box.y - ny);
        b.y = ny;
      }
      if (d.mode.includes('s')) {
        b.h = Math.max(minSize, Math.min(100 - d.box.y, d.box.h + dyPct));
      }
    }
    setCropBox({
      x: Math.round(b.x * 10) / 10,
      y: Math.round(b.y * 10) / 10,
      w: Math.round(b.w * 10) / 10,
      h: Math.round(b.h * 10) / 10,
    });
  };

  const endCropDrag = () => {
    cropDragRef.current = null;
  };

  const applyVideoCropAspect = (rw: number, rh: number) => {
    if (!meta) return;
    let pxW = meta.w;
    let pxH = Math.round((pxW * rh) / rw);
    if (pxH > meta.h) {
      pxH = meta.h;
      pxW = Math.round((pxH * rw) / rh);
    }
    const wPct = Math.round((pxW / meta.w) * 1000) / 10;
    const hPct = Math.round((pxH / meta.h) * 1000) / 10;
    setCropBox({ x: Math.round(((100 - wPct) / 2) * 10) / 10, y: Math.round(((100 - hPct) / 2) * 10) / 10, w: wPct, h: hPct });
  };

  // GIF from images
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
      setGifSize(blob.size);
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
    const tw = 240;
    const th = Math.round((imgs[0].naturalHeight / imgs[0].naturalWidth) * tw);
    const cv = document.createElement('canvas');
    cv.width = cols * tw + (cols + 1) * 8;
    cv.height = rows * th + (rows + 1) * 8;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, cv.width, cv.height);
    imgs.forEach((im, idx) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      ctx.drawImage(im, 8 + c * (tw + 8), 8 + r * (th + 8), tw, th);
    });
    downloadBlob(await canvasToBlob(cv, 'image/png'), 'video-storyboard.png');
  };

  const extractGifOrFrames = async (makeGif: boolean) => {
    if (!file) return;
    setLoading(true);
    setProgressPct(5);
    setErrMsg('');
    try {
      if (preset === 'gif-frames' && 'ImageDecoder' in window) {
        const Decoder = (window as unknown as { ImageDecoder: any }).ImageDecoder;
        const dec = new Decoder({ data: await file.arrayBuffer(), type: file.type || 'image/gif' });
        await dec.tracks.ready;
        const count = Math.min(dec.tracks.selectedTrack.frameCount || 1, 120);
        const out: { name: string; url: string; blob: Blob }[] = [];
        for (let i = 0; i < count; i++) {
          const { image } = await dec.decode({ frameIndex: i });
          const cv = document.createElement('canvas');
          cv.width = image.displayWidth;
          cv.height = image.displayHeight;
          cv.getContext('2d')!.drawImage(image, 0, 0);
          image.close();
          const blob = await canvasToBlob(cv, 'image/png');
          out.push({ name: `frame-${String(i + 1).padStart(3, '0')}.png`, url: URL.createObjectURL(blob), blob });
          setProgressPct(Math.round(((i + 1) / count) * 100));
        }
        setFramesOut(out);
        return;
      }

      const v = videoRef.current;
      if (!v) return;
      v.pause();
      setIsPlayingSel(false);
      const s = Math.max(0, startSec);
      const e = Math.min(v.duration || 4, Math.max(s + 0.2, endSec || v.duration));
      const step = 1 / Math.max(1, fps);
      const totalSteps = Math.min(90, Math.max(1, Math.ceil((e - s) / step)));
      const w = Math.min(targetW, v.videoWidth || 480);
      const h = Math.max(1, Math.round(((v.videoHeight || 270) / (v.videoWidth || 480)) * w));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d')!;
      const captured: { delayMs: number; imageData: ImageData }[] = [];
      const pngs: { name: string; url: string; blob: Blob }[] = [];

      for (let idx = 0; idx < totalSteps; idx++) {
        const t = Math.min(e, s + idx * step);
        v.currentTime = t;
        await new Promise<void>((res) => {
          const onSeek = () => { v.removeEventListener('seeked', onSeek); res(); };
          v.addEventListener('seeked', onSeek);
          setTimeout(onSeek, 500);
        });
        ctx.drawImage(v, 0, 0, w, h);
        if (makeGif) {
          captured.push({ delayMs: Math.round(step * 1000), imageData: ctx.getImageData(0, 0, w, h) });
        } else {
          const blob = await canvasToBlob(cv, 'image/png');
          pngs.push({ name: `frame-${String(idx + 1).padStart(3, '0')}.png`, url: URL.createObjectURL(blob), blob });
        }
        setProgressPct(Math.round(((idx + 1) / totalSteps) * 90));
      }

      if (makeGif && captured.length > 0) {
        const blob = await encodeGifInWorker(w, h, captured, 0, 256);
        if (gifResultUrl) URL.revokeObjectURL(gifResultUrl);
        setGifSize(blob.size);
        setGifResultUrl(URL.createObjectURL(blob));
        setProgressPct(100);
      } else {
        setFramesOut(pngs);
        setProgressPct(100);
      }
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Frame/GIF extraction failed.');
    } finally {
      setLoading(false);
    }
  };

  // Fast WebCodecs (mediabunny) export with automatic audio-preserving MediaRecorder fallback
  const reencodeVideo = async () => {
    const v = videoRef.current;
    if (!v || !file || !meta) return;
    setLoading(true);
    setProgressPct(2);
    setErrMsg('');
    setExportEngineLabel('');
    v.pause();
    setIsPlayingSel(false);

    const stopAt = Math.min(meta.dur, Math.max(startSec + 0.15, endSec || meta.dur));
    const shouldKeepAudio = !muteAudio && preset !== 'mute-video';
    const isNormalSpeed = preset !== 'video-speed' || Math.abs(speed - 1) < 0.01;

    try {
      // 1) Fast hardware-accelerated WebCodecs path via lazy `mediabunny` (faster than realtime!)
      if (isNormalSpeed && typeof window !== 'undefined' && 'VideoEncoder' in window) {
        try {
          const mb = await import('mediabunny');
          const input = new mb.Input({
            formats: mb.ALL_FORMATS,
            source: new mb.BlobSource(file),
          });
          const target = new mb.BufferTarget();
          const output = new mb.Output({
            format: exportFormat === 'mp4'
              ? new mb.Mp4OutputFormat({ fastStart: 'in-memory' })
              : new mb.WebMOutputFormat(),
            target,
          });

          const videoOpts: {
            crop?: { left: number; top: number; width: number; height: number };
            width?: number;
            rotate?: 0 | 90 | 180 | 270;
            bitrate?: number;
            allowTransformationMetadata?: boolean;
          } = {};

          if (preset === 'video-crop') {
            const left = Math.max(0, Math.floor(((cropBox.x / 100) * meta.w) / 2) * 2);
            const top = Math.max(0, Math.floor(((cropBox.y / 100) * meta.h) / 2) * 2);
            const cw = Math.max(16, Math.floor(((cropBox.w / 100) * meta.w) / 2) * 2);
            const ch = Math.max(16, Math.floor(((cropBox.h / 100) * meta.h) / 2) * 2);
            videoOpts.crop = {
              left,
              top,
              width: Math.min(meta.w - left, cw),
              height: Math.min(meta.h - top, ch),
            };
          }
          if (preset === 'video-resize' || preset === 'video-compress') {
            const evenW = Math.max(64, Math.floor(Math.min(targetW, meta.w) / 2) * 2);
            videoOpts.width = evenW;
          }
          if (preset === 'video-compress') {
            videoOpts.bitrate = bitrateKbps * 1000;
          }
          if (rotDeg === 90 || rotDeg === 180 || rotDeg === 270) {
            videoOpts.rotate = rotDeg;
            videoOpts.allowTransformationMetadata = false;
          }

          const hasTrim = startSec > 0.02 || stopAt < meta.dur - 0.05;
          const conv = await mb.Conversion.init({
            input,
            output,
            trim: hasTrim ? { start: startSec, end: stopAt } : undefined,
            video: Object.keys(videoOpts).length > 0 ? videoOpts : undefined,
            audio: shouldKeepAudio ? undefined : { discard: true },
            showWarnings: false,
          });

          if (conv.isValid) {
            conv.onProgress = (p: number) => setProgressPct(Math.min(99, Math.max(4, Math.round(p * 100))));
            await conv.execute();
            if (target.buffer && target.buffer.byteLength > 0) {
              const mime = exportFormat === 'mp4' ? 'video/mp4' : 'video/webm';
              const blob = new Blob([target.buffer], { type: mime });
              const outFileName = `${file.name.replace(/\.[^.]+$/, '')}-${preset}.${exportFormat}`;
              exportedVideoFileRef.current = new File([blob], outFileName, { type: mime });
              setProgressPct(100);
              if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
              setExportedVideoUrl(URL.createObjectURL(blob));
              setExportedVideoSize(blob.size);
              setExportedExt(exportFormat);
              setExportEngineLabel(`Fast WebCodecs ${exportFormat.toUpperCase()}`);
              downloadBlob(blob, outFileName);
              input.dispose();
              return;
            }
          }
          input.dispose();
        } catch {
          // Gracefully fall through to universal MediaRecorder path
        }
      }

      // 2) Universal MediaRecorder fallback (handles speed changes, iOS Safari, Firefox & legacy codecs)
      const sx = preset === 'video-crop' ? (cropBox.x / 100) * v.videoWidth : 0;
      const sy = preset === 'video-crop' ? (cropBox.y / 100) * v.videoHeight : 0;
      const sw = preset === 'video-crop' ? Math.max(16, (cropBox.w / 100) * v.videoWidth) : v.videoWidth;
      const sh = preset === 'video-crop' ? Math.max(16, (cropBox.h / 100) * v.videoHeight) : v.videoHeight;
      const w = preset === 'video-resize' || preset === 'video-compress' ? Math.min(targetW, sw) : sw;
      const h = Math.max(16, Math.round((sh / sw) * w));
      const rotated = rotDeg % 180 !== 0;

      const cv = document.createElement('canvas');
      cv.width = Math.max(16, Math.floor((rotated ? h : w) / 2) * 2);
      cv.height = Math.max(16, Math.floor((rotated ? w : h) / 2) * 2);
      const ctx = cv.getContext('2d')!;
      const canvasStream = cv.captureStream(30);

      // Preserve original video audio track via Web Audio MediaStreamAudioDestinationNode unless muted
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
      if (shouldKeepAudio) {
        try {
          let graph = videoAudioGraph.get(v);
          if (!graph) {
            const actx = createCrossBrowserAudioContext();
            const src = actx.createMediaElementSource(v);
            const dest = actx.createMediaStreamDestination();
            src.connect(dest);
            src.connect(actx.destination);
            graph = { ctx: actx, src, dest };
            videoAudioGraph.set(v, graph);
          }
          if (graph.ctx.state === 'suspended') await graph.ctx.resume();
          graph.dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
        } catch {
          // Fallback silently to video-only if browser blocks audio capture
        }
      }

      const combinedStream = new MediaStream(tracks);
      const picked = pickRecorderMime(exportFormat === 'mp4' ? 'video-mp4' : 'video-webm');
      const recOpts: MediaRecorderOptions = { videoBitsPerSecond: bitrateKbps * 1000 };
      if (picked.mimeType) recOpts.mimeType = picked.mimeType;

      const rec = new MediaRecorder(combinedStream, recOpts);
      const outExt: 'mp4' | 'webm' = picked.ext === 'mp4' ? 'mp4' : 'webm';
      const outMime = outExt === 'mp4' ? 'video/mp4' : 'video/webm';

      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
      const done = new Promise<Blob>((res) => {
        rec.onstop = () => res(new Blob(chunks, { type: outMime }));
      });

      const totalSpan = Math.max(0.15, stopAt - startSec);

      v.currentTime = startSec;
      await new Promise<void>((res) => {
        const onSeek = () => { v.removeEventListener('seeked', onSeek); res(); };
        v.addEventListener('seeked', onSeek);
        setTimeout(onSeek, 300);
      });

      v.muted = !shouldKeepAudio;
      v.playbackRate = preset === 'video-speed' ? speed : 1;
      await v.play();
      rec.start(100);

      const drawLoop = () => {
        const elapsed = Math.max(0, v.currentTime - startSec);
        setProgressPct(Math.min(99, Math.round((elapsed / totalSpan) * 100)));
        if (v.paused || v.ended || v.currentTime >= stopAt) {
          v.pause();
          if (rec.state !== 'inactive') rec.stop();
          return;
        }
        ctx.save();
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (rotDeg !== 0) {
          ctx.translate(cv.width / 2, cv.height / 2);
          ctx.rotate((rotDeg * Math.PI) / 180);
          ctx.drawImage(v, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
        } else {
          ctx.drawImage(v, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
        }
        ctx.restore();
        requestAnimationFrame(drawLoop);
      };
      requestAnimationFrame(drawLoop);

      const blob = await done;
      const outFileName = `${file.name.replace(/\.[^.]+$/, '')}-${preset}.${outExt}`;
      exportedVideoFileRef.current = new File([blob], outFileName, { type: outMime });
      setProgressPct(100);
      if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
      setExportedVideoUrl(URL.createObjectURL(blob));
      setExportedVideoSize(blob.size);
      setExportedExt(outExt);
      setExportEngineLabel(`Live Recorder ${outExt.toUpperCase()}`);
      downloadBlob(blob, outFileName);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Video export failed in this browser.');
    } finally {
      setLoading(false);
    }
  };

  // Live audio VU meter for Screen / Webcam / Voice recorders
  const startAudioMeter = (stream: MediaStream) => {
    const cv = meterCanvasRef.current;
    if (!cv || stream.getAudioTracks().length === 0) return;
    try {
      const ctx = createCrossBrowserAudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        if (!meterCanvasRef.current || !streamRef.current) {
          void ctx.close().catch(() => {});
          return;
        }
        analyser.getByteFrequencyData(data);
        const c = meterCanvasRef.current.getContext('2d')!;
        const w = (meterCanvasRef.current.width = 480);
        const h = (meterCanvasRef.current.height = 68);
        c.fillStyle = '#0f172a';
        c.fillRect(0, 0, w, h);
        const bars = 36;
        const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const val = data[i] / 255;
          const bh = Math.max(4, val * (h - 12));
          c.fillStyle = val > 0.75 ? '#f43f5e' : val > 0.45 ? '#818cf8' : '#34d399';
          c.fillRect(i * bw + 2, (h - bh) / 2, bw - 4, bh);
        }
        meterRafRef.current = requestAnimationFrame(draw);
      };
      meterRafRef.current = requestAnimationFrame(draw);
    } catch { /* ignore */ }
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
      startAudioMeter(stream);
      if (preset === 'webcam-photo') return;

      const picked = pickRecorderMime(preset === 'voice-recorder' ? 'audio' : 'video-webm');
      const rec = new MediaRecorder(stream, picked.mimeType ? { mimeType: picked.mimeType } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: picked.mimeType || (preset === 'voice-recorder' ? 'audio/webm' : 'video/webm') });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        setRecordedSize(blob.size);
        setRecordedExt(picked.ext);
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (recTimerRef.current !== null) clearInterval(recTimerRef.current);
        if (meterRafRef.current !== null) cancelAnimationFrame(meterRafRef.current);
        setRecording(false);
        setPausedRec(false);
      };
      rec.start(200);
      recorderRef.current = rec;
      setRecElapsed(0);
      setRecording(true);
      setPausedRec(false);
      const t0 = Date.now();
      recTimerRef.current = window.setInterval(() => {
        if (recorderRef.current?.state === 'recording') {
          setRecElapsed((Date.now() - t0) / 1000);
        }
      }, 100);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Camera/microphone/screen capture permission denied or unavailable.');
    }
  };

  const togglePauseRec = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') { rec.pause(); setPausedRec(true); }
    else if (rec.state === 'paused') { rec.resume(); setPausedRec(false); }
  };

  const takeWebcamSnapshot = async () => {
    const v = liveVideoRef.current;
    if (!v || !v.videoWidth) return;
    const cv = document.createElement('canvas');
    cv.width = v.videoWidth;
    cv.height = v.videoHeight;
    cv.getContext('2d')!.drawImage(v, 0, 0);
    const blob = await canvasToBlob(cv, 'image/png');
    const url = URL.createObjectURL(blob);
    setSnapshots((prev) => [{ url, blob }, ...prev]);
    downloadBlob(blob, `webcam-photo-${Date.now()}.png`);
  };

  const selDur = meta ? Math.max(0.1, (endSec || meta.dur) - startSec) : 0;
  const aspectDiv = meta ? gcd(meta.w, meta.h) : 1;

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Video}
      gradient="from-pink-500 to-indigo-600 shadow-pink-200"
      maxWidth="max-w-5xl"
      actions={
        file && !isRecorder && preset !== 'gif-frames' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => { setFile(null); setMeta(null); setFilmstrip([]); setExportedVideoUrl(''); setGifResultUrl(''); }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <X size={13} /> Close
            </button>
            {preset === 'video-to-gif' || preset === 'gif-maker-media' ? (
              <button
                type="button"
                onClick={() => void extractGifOrFrames(true)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md disabled:opacity-50 cursor-pointer"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                Generate GIF
              </button>
            ) : preset === 'video-frames' || preset === 'video-thumbnails' ? (
              <button
                type="button"
                onClick={() => void extractGifOrFrames(false)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md disabled:opacity-50 cursor-pointer"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                Extract Frames
              </button>
            ) : (
              <>
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setExportFormat('mp4')}
                    className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-all ${exportFormat === 'mp4' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    MP4
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFormat('webm')}
                    className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-all ${exportFormat === 'webm' ? 'bg-white text-violet-700 shadow-xs' : 'text-slate-500'}`}
                  >
                    WebM
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void reencodeVideo()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  Save {exportFormat.toUpperCase()}
                </button>
              </>
            )}
          </div>
        )
      }
    >
      {errMsg && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{errMsg}</div>}

      {isRecorder ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          {preset !== 'voice-recorder' && (
            <div className="relative rounded-xl overflow-hidden bg-slate-950">
              <video ref={liveVideoRef} muted playsInline className="w-full max-h-[50vh] object-contain" />
              {recording && (
                <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-mono font-bold shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  {pausedRec ? 'PAUSED' : 'REC'} {fmtTime(recElapsed)}
                </div>
              )}
            </div>
          )}

          {(preset === 'voice-recorder' || recording) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Live Audio Input Level</span>
                <span className="font-mono text-rose-600">{fmtTime(recElapsed)}</span>
              </div>
              <canvas ref={meterCanvasRef} className="w-full h-[68px] rounded-xl bg-slate-900 block" />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {!recording && !streamRef.current && (
              <button type="button" onClick={() => void startRecording()} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md cursor-pointer">
                <Circle size={12} className="fill-white" /> {preset === 'webcam-photo' ? 'Start Camera' : 'Start Recording'}
              </button>
            )}
            {recording && (
              <>
                <button type="button" onClick={togglePauseRec} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 cursor-pointer">
                  {pausedRec ? <Play size={13} /> : <Pause size={13} />} {pausedRec ? 'Resume' : 'Pause'}
                </button>
                <button type="button" onClick={() => recorderRef.current?.stop()} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer">
                  <Square size={12} className="fill-white" /> Stop &amp; Save
                </button>
              </>
            )}
            {preset === 'webcam-photo' && streamRef.current && (
              <>
                <button type="button" onClick={() => void takeWebcamSnapshot()} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer">
                  <Camera size={14} /> Capture Photo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    streamRef.current?.getTracks().forEach((t) => t.stop());
                    streamRef.current = null;
                    if (liveVideoRef.current) liveVideoRef.current.srcObject = null;
                    setRecElapsed(0);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Stop Camera
                </button>
              </>
            )}
          </div>

          {snapshots.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {snapshots.map((s, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <img src={s.url} alt={`Photo ${idx + 1}`} className="w-full h-28 object-cover" />
                  <button type="button" onClick={() => downloadBlob(s.blob, `webcam-${idx + 1}.png`)} className="w-full py-1.5 text-[11px] font-bold text-indigo-600 hover:bg-indigo-50 cursor-pointer">
                    Download PNG
                  </button>
                </div>
              ))}
            </div>
          )}

          {recordedUrl && (
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Recorded Preview ({formatBytes(recordedSize)})</span>
                <a href={recordedUrl} download={`${preset}-${Date.now()}.${recordedExt}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold no-underline">
                  <Download size={13} /> Download {recordedExt.toUpperCase()}
                </a>
              </div>
              {preset === 'voice-recorder' ? (
                <audio src={recordedUrl} controls className="w-full" />
              ) : (
                <video src={recordedUrl} controls playsInline className="w-full max-h-[42vh] rounded-xl bg-black" />
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          {!file && imageFiles.length === 0 && (
            <FileDropArea
              accept={preset === 'gif-frames' ? 'image/gif' : preset === 'gif-maker-media' ? 'image/*,video/*' : 'video/*'}
              multiple={preset === 'gif-maker-media'}
              onFiles={onFile}
              title={preset === 'gif-frames' ? 'Drop an animated GIF file' : preset === 'gif-maker-media' ? 'Drop multiple images or a video clip' : 'Drop a video file here to open the timeline studio'}
              hint="MP4, WebM, MOV, OGG — interactive filmstrip trimming & audio-preserving export locally"
              badges={preset === 'gif-frames' ? ['GIF'] : ['MP4', 'WEBM', 'MOV']}
            />
          )}

          {imageFiles.length > 0 && preset === 'gif-maker-media' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">{imageFiles.length} image(s) queued for animated GIF</p>
                <button type="button" onClick={() => setImageFiles([])} className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer">Clear</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-bold text-slate-700">Frame Rate ({fps} FPS)
                  <input type="range" min={1} max={24} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="mt-1.5 w-full accent-indigo-600" />
                </label>
                <label className="text-xs font-bold text-slate-700">Max Width ({targetW}px)
                  <input type="range" min={200} max={960} step={40} value={targetW} onChange={(e) => setTargetW(Number(e.target.value))} className="mt-1.5 w-full accent-indigo-600" />
                </label>
              </div>
              <button type="button" onClick={() => void makeGifFromImages()} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-md cursor-pointer">
                {loading && <Loader2 size={14} className="animate-spin" />} Build Animated GIF
              </button>
            </div>
          )}

          {file && preset !== 'gif-frames' && (
            <div className="space-y-4">
              {/* Video Preview Stage + Interactive Drag Crop Overlay */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void togglePlaySelection()}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-sm cursor-pointer ${
                        isPlayingSel ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
                      }`}
                    >
                      {isPlayingSel ? <Pause size={13} className="fill-white" /> : <Play size={13} className="fill-white" />}
                      {isPlayingSel ? 'Pause' : 'Play selection'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setLoopSel((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        loopSel ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <Repeat size={13} /> Loop
                    </button>

                    <button
                      type="button"
                      onClick={() => setMuteAudio((m) => !m)}
                      className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        muteAudio ? 'bg-rose-50 border-rose-200 text-rose-700' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {muteAudio ? <VolumeX size={13} /> : <Volume2 size={13} />}
                      {muteAudio ? 'Muted' : 'Audio On'}
                    </button>

                    <span className="text-xs font-bold text-slate-700 truncate max-w-[220px] ml-1">{file.name}</span>
                  </div>

                  {meta && (
                    <div className="flex items-center gap-2 text-xs font-mono font-bold">
                      <span className="px-2 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200/80">{fmtTime(currentSec)}</span>
                      <span className="text-slate-400">/</span>
                      <span className="text-slate-700">{fmtTime(meta.dur)}</span>
                    </div>
                  )}
                </div>

                {/* Video Frame + Optional Visual Crop Box */}
                <div className="flex justify-center bg-slate-950 rounded-xl overflow-hidden p-2">
                  <div ref={cropStageRef} className="relative inline-block max-w-full">
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      playsInline
                      onTimeUpdate={handleTimeUpdate}
                      onPause={() => setIsPlayingSel(false)}
                      onPlay={() => setIsPlayingSel(true)}
                      onLoadedMetadata={(e) => {
                        const v = e.currentTarget;
                        const d = v.duration || 10;
                        setMeta({ w: v.videoWidth, h: v.videoHeight, dur: d });
                        setStartSec(0);
                        setEndSec(preset === 'video-to-gif' ? Number(Math.min(6, d).toFixed(2)) : Number(d.toFixed(2)));
                        setCurrentSec(0);
                        void generateFilmstrip(videoUrl, d);
                      }}
                      style={{
                        transform: rotDeg ? `rotate(${rotDeg}deg)` : undefined,
                      }}
                      className="max-h-[46vh] max-w-full block rounded-lg transition-transform"
                    />

                    {/* Interactive Visual Drag-and-Drop Crop Box */}
                    {preset === 'video-crop' && meta && (
                      <div
                        className="absolute inset-0 select-none touch-none"
                        onPointerMove={moveCropDrag}
                        onPointerUp={endCropDrag}
                        onPointerCancel={endCropDrag}
                      >
                        <div
                          onPointerDown={(e) => startCropDrag(e, 'move')}
                          style={{
                            left: `${cropBox.x}%`,
                            top: `${cropBox.y}%`,
                            width: `${cropBox.w}%`,
                            height: `${cropBox.h}%`,
                            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)',
                          }}
                          className="absolute border-2 border-white cursor-move"
                        >
                          {/* Rule of thirds lines */}
                          <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                            {Array.from({ length: 9 }).map((_, idx) => (
                              <div key={idx} className="border border-white/25" />
                            ))}
                          </div>
                          {/* Live pixel size pill */}
                          <div className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-slate-900/90 text-white text-[10px] font-mono font-bold whitespace-nowrap pointer-events-none">
                            {Math.round((cropBox.w / 100) * meta.w)} × {Math.round((cropBox.h / 100) * meta.h)} px
                          </div>
                          {/* 4 draggable corner handles */}
                          {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                            <div
                              key={corner}
                              onPointerDown={(e) => startCropDrag(e, corner)}
                              className={`absolute w-3.5 h-3.5 bg-white border-2 border-violet-600 rounded-sm ${
                                corner === 'nw' ? '-top-1.5 -left-1.5 cursor-nwse-resize' :
                                corner === 'ne' ? '-top-1.5 -right-1.5 cursor-nesw-resize' :
                                corner === 'sw' ? '-bottom-1.5 -left-1.5 cursor-nesw-resize' :
                                '-bottom-1.5 -right-1.5 cursor-nwse-resize'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Interactive Filmstrip Timeline Trimmer */}
                {meta && (
                  <div className="space-y-2">
                    <div
                      ref={timelineRef}
                      onPointerDown={(e) => onTimelineDown(e)}
                      onPointerMove={onTimelineMove}
                      onPointerUp={onTimelineUp}
                      onPointerCancel={onTimelineUp}
                      className="relative h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 select-none touch-none cursor-crosshair"
                    >
                      {/* Thumbnail filmstrip */}
                      <div className="absolute inset-0 flex">
                        {filmstrip.length > 0 ? (
                          filmstrip.map((src, i) => (
                            <img key={i} src={src} alt="" draggable={false} className="h-full flex-1 object-cover pointer-events-none opacity-90" />
                          ))
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-400">
                            Generating video filmstrip...
                          </div>
                        )}
                      </div>

                      {/* Dimmed regions outside [startSec, endSec] */}
                      <div
                        style={{ width: `${(startSec / meta.dur) * 100}%` }}
                        className="absolute left-0 top-0 bottom-0 bg-slate-950/65 pointer-events-none"
                      />
                      <div
                        style={{ left: `${((endSec || meta.dur) / meta.dur) * 100}%`, right: 0 }}
                        className="absolute top-0 bottom-0 bg-slate-950/65 pointer-events-none"
                      />

                      {/* Active selection window with draggable borders & slide bar */}
                      <div
                        style={{
                          left: `${(startSec / meta.dur) * 100}%`,
                          width: `${Math.max(0.5, (((endSec || meta.dur) - startSec) / meta.dur) * 100)}%`,
                        }}
                        onPointerDown={(e) => { if (e.shiftKey) onTimelineDown(e, 'move'); }}
                        className="absolute top-0 bottom-0 border-y-2 border-violet-500 bg-violet-500/15"
                      >
                        {/* Left (Start) handle */}
                        <div
                          onPointerDown={(e) => onTimelineDown(e, 'start')}
                          className="absolute -left-1.5 top-0 bottom-0 w-3.5 bg-violet-600 hover:bg-violet-500 rounded-l-md cursor-ew-resize flex items-center justify-center shadow"
                          title="Drag to adjust start time"
                        >
                          <div className="w-0.5 h-5 bg-white/90 rounded-full" />
                        </div>
                        {/* Right (End) handle */}
                        <div
                          onPointerDown={(e) => onTimelineDown(e, 'end')}
                          className="absolute -right-1.5 top-0 bottom-0 w-3.5 bg-violet-600 hover:bg-violet-500 rounded-r-md cursor-ew-resize flex items-center justify-center shadow"
                          title="Drag to adjust end time"
                        >
                          <div className="w-0.5 h-5 bg-white/90 rounded-full" />
                        </div>
                      </div>

                      {/* Live playhead */}
                      <div
                        style={{ left: `${(currentSec / meta.dur) * 100}%` }}
                        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.9)] pointer-events-none"
                      />
                    </div>

                    {/* Quick Timeline Action Row (Set In/Out, Frame Nudge, Selection Readout) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const s = Math.min(endSec - 0.1, Number(currentSec.toFixed(2)));
                            setStartSec(Math.max(0, s));
                          }}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-violet-50 text-slate-700 font-bold cursor-pointer"
                        >
                          <Scissors size={11} className="inline mr-1" /> Set In
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const en = Math.max(startSec + 0.1, Number(currentSec.toFixed(2)));
                            setEndSec(Math.min(meta.dur, en));
                          }}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-violet-50 text-slate-700 font-bold cursor-pointer"
                        >
                          Set Out
                        </button>
                        <button type="button" onClick={() => seekVideoTo(currentSec - 0.1)} className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-mono font-bold cursor-pointer"><ChevronLeft size={11} className="inline" />0.1s</button>
                        <button type="button" onClick={() => seekVideoTo(currentSec + 0.1)} className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-mono font-bold cursor-pointer">0.1s<ChevronRight size={11} className="inline" /></button>
                        <button
                          type="button"
                          onClick={() => { setStartSec(0); setEndSec(Number(meta.dur.toFixed(2))); seekVideoTo(0); }}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold cursor-pointer"
                        >
                          <RotateCcw size={11} className="inline mr-1" /> Full clip
                        </button>
                      </div>
                      <span className="font-bold text-violet-700 bg-violet-50 px-2.5 py-0.5 rounded-full">
                        Trim Selection: {selDur.toFixed(2)}s ({fmtTime(startSec)} → {fmtTime(endSec)})
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Precision Controls Card */}
              {meta && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                    <label className="text-xs font-bold text-slate-700">
                      Start (s)
                      <NumericInput
                        min={0}
                        max={Math.max(0, Number((endSec - 0.1).toFixed(2)))}
                        fallbackValue={0}
                        allowDecimal={true}
                        maxDecimals={2}
                        value={startSec}
                        onChange={(v) => {
                          const rounded = Number(v.toFixed(2));
                          setStartSec(rounded);
                          seekVideoTo(rounded);
                        }}
                        className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                      />
                    </label>
                    <label className="text-xs font-bold text-slate-700">
                      End (s)
                      <NumericInput
                        min={Number((startSec + 0.1).toFixed(2))}
                        max={Number(meta.dur.toFixed(2))}
                        fallbackValue={Number(meta.dur.toFixed(2))}
                        allowDecimal={true}
                        maxDecimals={2}
                        value={endSec}
                        onChange={(v) => {
                          const rounded = Number(v.toFixed(2));
                          setEndSec(rounded);
                          seekVideoTo(rounded);
                        }}
                        className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                      />
                    </label>

                    {(preset === 'video-to-gif' || preset === 'video-frames' || preset === 'video-thumbnails') ? (
                      <>
                        <label className="text-xs font-bold text-slate-700">
                          FPS ({fps})
                          <input type="range" min={1} max={20} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="mt-2.5 w-full accent-violet-600" />
                        </label>
                        <label className="text-xs font-bold text-slate-700">
                          Output Width ({targetW}px)
                          <input type="range" min={240} max={1280} step={40} value={targetW} onChange={(e) => setTargetW(Number(e.target.value))} className="mt-2.5 w-full accent-violet-600" />
                        </label>
                      </>
                    ) : (
                      <>
                        <label className="text-xs font-bold text-slate-700">
                          Bitrate ({(bitrateKbps / 1000).toFixed(1)} Mbps)
                          <input type="range" min={400} max={6000} step={100} value={bitrateKbps} onChange={(e) => setBitrateKbps(Number(e.target.value))} className="mt-2.5 w-full accent-violet-600" />
                        </label>
                        <label className="text-xs font-bold text-slate-700">
                          Playback Speed ({speed.toFixed(2)}×)
                          <input type="range" min={0.25} max={3} step={0.25} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="mt-2.5 w-full accent-violet-600" />
                        </label>
                      </>
                    )}
                  </div>

                  {/* Preset-specific secondary row */}
                  {preset === 'video-crop' && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <span className="text-xs font-bold text-slate-600 inline-flex items-center gap-1"><Crop size={13} /> Aspect Presets:</span>
                      {[
                        { label: 'Full Frame', fn: () => setCropBox({ x: 0, y: 0, w: 100, h: 100 }) },
                        { label: '16:9', fn: () => applyVideoCropAspect(16, 9) },
                        { label: '9:16 Vertical', fn: () => applyVideoCropAspect(9, 16) },
                        { label: '1:1 Square', fn: () => applyVideoCropAspect(1, 1) },
                        { label: '4:5 Portrait', fn: () => applyVideoCropAspect(4, 5) },
                      ].map((p) => (
                        <button key={p.label} type="button" onClick={p.fn} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-violet-50 text-xs font-bold text-slate-700 cursor-pointer">
                          {p.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {(preset === 'video-resize' || preset === 'video-compress') && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <span className="text-xs font-bold text-slate-600">Resolution Preset:</span>
                      {[
                        { label: '1080p', w: 1920 },
                        { label: '720p', w: 1280 },
                        { label: '480p', w: 854 },
                        { label: '360p', w: 640 },
                      ].map((r) => (
                        <button key={r.label} type="button" onClick={() => setTargetW(r.w)} className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer ${targetW === r.w ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'}`}>
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {preset === 'video-rotate' && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <span className="text-xs font-bold text-slate-600">Rotation Angle:</span>
                      {[0, 90, 180, 270].map((d) => (
                        <button key={d} type="button" onClick={() => setRotDeg(d)} className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${rotDeg === d ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'}`}>
                          {d}°
                        </button>
                      ))}
                    </div>
                  )}

                  {loading && (
                    <div className="space-y-1.5 pt-2">
                      <div className="flex justify-between text-xs font-bold text-violet-700">
                        <span>Encoding in browser...</span>
                        <span>{progressPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 transition-all duration-150" style={{ width: `${progressPct}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Video Metadata Bar */}
              {meta && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Resolution</span>
                    <p className="font-extrabold text-slate-900 mt-0.5">{meta.w} × {meta.h} px</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Aspect Ratio</span>
                    <p className="font-extrabold text-slate-900 mt-0.5">{Math.round(meta.w / aspectDiv)}:{Math.round(meta.h / aspectDiv)}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Duration</span>
                    <p className="font-extrabold text-slate-900 mt-0.5">{fmtTime(meta.dur)}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Original Size</span>
                    <p className="font-extrabold text-slate-900 mt-0.5">{formatBytes(file.size)}</p>
                  </div>
                </div>
              )}

              {/* Exported Video Result Preview */}
              {exportedVideoUrl && (
                <div className="bg-white rounded-2xl border border-emerald-200 p-4 sm:p-5 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-emerald-800 flex items-center gap-2">
                        Exported Video Ready
                        {exportEngineLabel && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            {exportEngineLabel}
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {formatBytes(file.size)} → <strong className="text-slate-800">{formatBytes(exportedVideoSize)}</strong>
                        {exportedVideoSize < file.size && (
                          <span className="ml-1.5 text-emerald-600 font-bold">
                            (-{Math.round(((file.size - exportedVideoSize) / Math.max(1, file.size)) * 100)}%)
                          </span>
                        )}
                      </p>
                    </div>
                    <a href={exportedVideoUrl} download={`${file.name.replace(/\.[^.]+$/, '')}-${preset}.${exportedExt}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold no-underline">
                      <Download size={14} /> Download {exportedExt.toUpperCase()}
                    </a>
                  </div>
                  <video src={exportedVideoUrl} controls playsInline className="w-full max-h-[38vh] rounded-xl bg-black" />
                </div>
              )}
            </div>
          )}

          {file && preset === 'gif-frames' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-700">{file.name} ({formatBytes(file.size)})</span>
              <button type="button" onClick={() => void extractGifOrFrames(false)} disabled={loading} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                {loading && <Loader2 size={14} className="animate-spin" />} Extract GIF Frames
              </button>
            </div>
          )}

          {gifResultUrl && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3 text-center">
              <img src={gifResultUrl} alt="Animated GIF preview" className="mx-auto max-h-80 rounded-xl border border-slate-200" />
              <div className="flex items-center justify-center gap-3">
                <span className="text-xs font-bold text-slate-500">GIF Size: {formatBytes(gifSize)}</span>
                <a href={gifResultUrl} download="animated.gif" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold no-underline">
                  <Download size={14} /> Download Animated GIF
                </a>
              </div>
            </div>
          )}

          {framesOut.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">{framesOut.length} frames extracted</span>
                <div className="flex flex-wrap gap-2">
                  {preset === 'video-thumbnails' && (
                    <button type="button" onClick={() => void downloadStoryboard()} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer">
                      <Download size={13} /> Download Storyboard PNG
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const zip = await zipFilesInWorker(framesOut.map((f) => ({ name: f.name, blob: f.blob })));
                      downloadBlob(zip, 'video-frames.zip');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    <Download size={13} /> Download All as ZIP
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-80 overflow-y-auto custom-scrollbar">
                {framesOut.map((f) => (
                  <button key={f.name} type="button" onClick={() => downloadBlob(f.blob, f.name)} className="group text-left cursor-pointer">
                    <img src={f.url} alt={f.name} className="w-full h-20 object-cover rounded-lg border border-slate-200 group-hover:border-violet-400" />
                    <span className="text-[10px] text-slate-500 block truncate mt-0.5">{f.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {file && (
            <ContinueToBar
              label={exportedVideoFileRef.current ? 'Continue with exported video' : 'Continue with this video'}
              targets={[
                {
                  id: 'video-to-gif',
                  label: 'Convert to GIF',
                  onClick: () => stageToolHandoff('video-to-gif', exportedVideoFileRef.current || file, cfg.title),
                },
                {
                  id: 'extract-audio',
                  label: 'Extract Audio',
                  onClick: () => stageToolHandoff('extract-audio', exportedVideoFileRef.current || file, cfg.title),
                },
                {
                  id: 'video-compress',
                  label: 'Compress Video',
                  onClick: () => stageToolHandoff('video-compress', exportedVideoFileRef.current || file, cfg.title),
                },
                {
                  id: 'video-trim',
                  label: 'Video Trimmer',
                  onClick: () => stageToolHandoff('video-trim', exportedVideoFileRef.current || file, cfg.title),
                },
              ].filter((t) => t.id !== preset)}
            />
          )}
        </>
      )}
    </ToolShell>
  );
};
