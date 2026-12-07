import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  AudioWaveform, Download, Loader2, Play, Square, Repeat, RotateCcw,
  Scissors, ArrowUp, ArrowDown, Trash2, Image as ImageIcon, Volume2, X
} from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { ContinueToBar } from '../shared/ContinueToBar';
import { NumericInput } from '@/components/NumericInput';
import { canvasToBlob, downloadBlob, formatBytes } from '../shared/download';
import { consumeToolHandoff, stageToolHandoff } from '@/utils/toolHandoff';

export type AudioPreset =
  | 'audio-inspector' | 'audio-waveform' | 'audio-spectrogram' | 'audio-trimmer'
  | 'extract-audio' | 'audio-volume' | 'audio-fade' | 'audio-speed'
  | 'audio-tempo' | 'audio-pitch' | 'reverse-audio' | 'normalize-audio'
  | 'remove-silence' | 'stereo-to-mono' | 'audio-converter' | 'audio-joiner';

const CFG: Record<AudioPreset, { title: string; subtitle: string }> = {
  'audio-inspector': { title: 'Audio Inspector', subtitle: 'Inspect sample rate, channels, peak dBFS, duration & interactive waveform locally' },
  'audio-waveform': { title: 'Audio Waveform Viewer', subtitle: 'Visualize crisp high-DPI waveforms, scrub audio & export transparent PNG' },
  'audio-spectrogram': { title: 'Audio Spectrogram', subtitle: 'Render frequency-time energy spectrograms & export PNG directly in browser' },
  'audio-trimmer': { title: 'Audio Trimmer', subtitle: 'Drag on the waveform to trim, preview selection with fades & volume, and save WAV or MP3' },
  'extract-audio': { title: 'Extract Audio from Video', subtitle: 'Decode audio tracks from MP4/WebM/MOV files, trim on waveform & export WAV or MP3 locally' },
  'audio-volume': { title: 'Audio Volume & Gain Studio', subtitle: 'Adjust gain in dB (-24 dB to +24 dB) with live preview & peak clipping protection' },
  'audio-fade': { title: 'Audio Fade In / Fade Out', subtitle: 'Apply smooth fade-in and fade-out curves with visual waveform preview' },
  'audio-speed': { title: 'Audio Speed Changer', subtitle: 'Speed up or slow down playback rate (0.5× to 2.5×) with instant audio preview' },
  'audio-tempo': { title: 'Audio Tempo Changer', subtitle: 'Adjust audio playback tempo with live waveform scrubbing & WAV/MP3 export' },
  'audio-pitch': { title: 'Audio Pitch & Rate Shifter', subtitle: 'Shift playback pitch in semitones (-12 to +12) cleanly in Web Audio' },
  'reverse-audio': { title: 'Reverse Audio', subtitle: 'Preview and export audio clips backwards sample-by-sample' },
  'normalize-audio': { title: 'Normalize Audio', subtitle: 'Normalize peak amplitude cleanly to -1 dBFS across all channels' },
  'remove-silence': { title: 'Remove Leading / Trailing Silence', subtitle: 'Auto-detect silence threshold, visualize cut points on waveform & trim cleanly' },
  'stereo-to-mono': { title: 'Stereo to Mono Converter', subtitle: 'Downmix multi-channel stereo audio cleanly to mono WAV or MP3' },
  'audio-converter': { title: 'Audio Converter (WAV / MP3)', subtitle: 'Convert audio locally between lossless 16-bit WAV and MP3 (128 / 192 / 320 kbps)' },
  'audio-joiner': { title: 'Join / Merge Audio Files', subtitle: 'Order multiple audio clips, preview tracks & concatenate into one seamless WAV or MP3' },
};

const WAVE_THEMES = [
  { id: 'jelly', label: 'Studio Purple', bg: '#ffffff', fill: 'rgba(168, 85, 247, 0.14)', barActive: '#4b5563', barDim: 'rgba(148, 163, 184, 0.35)', handle: '#0f172a', playhead: '#7c3aed' },
  { id: 'indigo', label: 'Indigo Dark', bg: '#0f172a', fill: 'rgba(99, 102, 241, 0.22)', barActive: '#818cf8', barDim: 'rgba(148, 163, 184, 0.25)', handle: '#f8fafc', playhead: '#34d399' },
  { id: 'emerald', label: 'Mint Studio', bg: '#ffffff', fill: 'rgba(16, 185, 129, 0.14)', barActive: '#047857', barDim: 'rgba(148, 163, 184, 0.35)', handle: '#064e3b', playhead: '#059669' },
  { id: 'rose', label: 'Sunset Rose', bg: '#ffffff', fill: 'rgba(244, 63, 94, 0.13)', barActive: '#be123c', barDim: 'rgba(148, 163, 184, 0.35)', handle: '#881337', playhead: '#e11d48' },
];

function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${mins}:${rem.toFixed(2).padStart(5, '0')}`;
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const sr = buffer.sampleRate;
  const len = buffer.length;
  const bytesPerSample = 2;
  const dataSize = len * numCh * bytesPerSample;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * numCh * bytesPerSample, true);
  view.setUint16(32, numCh * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function createCrossBrowserAudioContext(): AudioContext {
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new Ctor();
}

async function encodeMp3(buffer: AudioBuffer, kbps: number): Promise<Blob> {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const numCh = Math.min(2, buffer.numberOfChannels);
  const encoder = new Mp3Encoder(numCh, buffer.sampleRate, kbps);

  const floatToInt16 = (f32: Float32Array): Int16Array => {
    const out = new Int16Array(f32.length);
    for (let i = 0; i < f32.length; i++) {
      const s = Math.max(-1, Math.min(1, f32[i]));
      out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
    }
    return out;
  };

  const left = floatToInt16(buffer.getChannelData(0));
  const right = numCh > 1 ? floatToInt16(buffer.getChannelData(1)) : undefined;
  const blockSize = 1152;
  const chunks: Uint8Array[] = [];

  for (let i = 0; i < left.length; i += blockSize) {
    const lChunk = left.subarray(i, i + blockSize);
    const rChunk = right ? right.subarray(i, i + blockSize) : undefined;
    const mp3buf = encoder.encodeBuffer(lChunk, rChunk);
    if (mp3buf.length > 0) chunks.push(new Uint8Array(mp3buf));
    // Yield periodically on long tracks so UI spinner stays smooth
    if ((i / blockSize) % 450 === 0 && i > 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  const endBuf = encoder.flush();
  if (endBuf.length > 0) chunks.push(new Uint8Array(endBuf));

  return new Blob(chunks.map((u) => new Uint8Array(u).buffer), { type: 'audio/mpeg' });
}

interface JoinedTrack {
  id: string;
  file: File;
  buffer: AudioBuffer;
}

export const AudioToolsStudio: React.FC<{ preset?: AudioPreset }> = ({ preset = 'audio-trimmer' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [joinedTracks, setJoinedTracks] = useState<JoinedTrack[]>([]);
  const [audioBuf, setAudioBuf] = useState<AudioBuffer | null>(null);

  // Interactive trim & processing controls
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(preset === 'audio-fade' ? 1.5 : 0);
  const [fadeOutSec, setFadeOutSec] = useState(preset === 'audio-fade' ? 1.5 : 0);
  const [volumeDb, setVolumeDb] = useState(preset === 'audio-volume' ? 6 : 0);
  const [mixMono, setMixMono] = useState(preset === 'stereo-to-mono');
  const [normalizeOn, setNormalizeOn] = useState(preset === 'normalize-audio');
  const [reverseOn, setReverseOn] = useState(preset === 'reverse-audio');
  const [rate, setRate] = useState(preset === 'audio-speed' || preset === 'audio-tempo' ? 1.25 : 1);
  const [semitones, setSemitones] = useState(preset === 'audio-pitch' ? 2 : 0);
  const [silenceDb, setSilenceDb] = useState(-36);
  const [loopPlay, setLoopPlay] = useState(false);
  const [themeId, setThemeId] = useState('jelly');
  const [exportFormat, setExportFormat] = useState<'wav' | 'mp3'>(preset === 'audio-converter' ? 'mp3' : 'wav');
  const [mp3Bitrate, setMp3Bitrate] = useState<128 | 192 | 320>(192);

  // Playback & UI state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [cursorStyle, setCursorStyle] = useState<'crosshair' | 'ew-resize' | 'grab' | 'grabbing'>('crosshair');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastSavedInfo, setLastSavedInfo] = useState('');

  const waveRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragModeRef = useRef<null | 'start' | 'end' | 'new' | 'move'>(null);
  const dragAnchorSecRef = useRef(0);
  const dragInitRangeRef = useRef<[number, number]>([0, 0]);

  const activeTheme = WAVE_THEMES.find((t) => t.id === themeId) || WAVE_THEMES[0];

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.onended = null;
        sourceRef.current.stop();
        sourceRef.current.disconnect();
      } catch { /* already stopped */ }
      sourceRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => () => stopPlayback(), [stopPlayback]);

  // Reset preset-specific defaults when switching tools
  useEffect(() => {
    stopPlayback();
    setFadeInSec(preset === 'audio-fade' ? 1.5 : 0);
    setFadeOutSec(preset === 'audio-fade' ? 1.5 : 0);
    setVolumeDb(preset === 'audio-volume' ? 6 : 0);
    setMixMono(preset === 'stereo-to-mono');
    setNormalizeOn(preset === 'normalize-audio');
    setReverseOn(preset === 'reverse-audio');
    setRate(preset === 'audio-speed' || preset === 'audio-tempo' ? 1.25 : 1);
    setSemitones(preset === 'audio-pitch' ? 2 : 0);
  }, [preset, stopPlayback]);

  // Precompute mirrored waveform peaks (500 crisp bars) once per decoded buffer
  const peaks = useMemo(() => {
    if (!audioBuf) return [] as { min: number; max: number }[];
    const barCount = 460;
    const ch0 = audioBuf.getChannelData(0);
    const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : null;
    const step = Math.max(1, Math.floor(ch0.length / barCount));
    const out: { min: number; max: number }[] = [];
    for (let i = 0; i < barCount; i++) {
      let min = 1;
      let max = -1;
      const base = i * step;
      const sampleStride = Math.max(1, Math.floor(step / 64));
      for (let j = 0; j < step && base + j < ch0.length; j += sampleStride) {
        const v = ch1 ? (ch0[base + j] + ch1[base + j]) * 0.5 : ch0[base + j];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      if (min > max) { min = 0; max = 0; }
      out.push({ min, max });
    }
    return out;
  }, [audioBuf]);

  // Signal metrics (Peak dBFS & RMS) for Inspector & Normalize
  const signalStats = useMemo(() => {
    if (!audioBuf) return { peak: 0, peakDb: -Infinity, rmsDb: -Infinity };
    let peak = 0;
    let sumSq = 0;
    let count = 0;
    for (let c = 0; c < audioBuf.numberOfChannels; c++) {
      const d = audioBuf.getChannelData(c);
      const stride = Math.max(1, Math.floor(d.length / 40000));
      for (let i = 0; i < d.length; i += stride) {
        const a = Math.abs(d[i]);
        if (a > peak) peak = a;
        sumSq += d[i] * d[i];
        count++;
      }
    }
    const rms = Math.sqrt(sumSq / Math.max(1, count));
    return {
      peak,
      peakDb: peak > 0 ? 20 * Math.log10(peak) : -96,
      rmsDb: rms > 0 ? 20 * Math.log10(rms) : -96,
    };
  }, [audioBuf]);

  const detectSilenceBounds = useCallback((buf: AudioBuffer, threshDb: number): [number, number] => {
    const lin = Math.pow(10, threshDb / 20);
    const d0 = buf.getChannelData(0);
    let a = 0;
    let b = d0.length - 1;
    while (a < b && Math.abs(d0[a]) < lin) a++;
    while (b > a && Math.abs(d0[b]) < lin) b--;
    const s = Number((a / buf.sampleRate).toFixed(2));
    const e = Number(Math.max(s + 0.05, b / buf.sampleRate).toFixed(2));
    return [s, Math.min(buf.duration, e)];
  }, []);

  const loadFiles = async (incoming: File[]) => {
    stopPlayback();
    setErrorMsg('');
    setLastSavedInfo('');
    if (!incoming.length) return;
    setLoading(true);
    try {
      const ctx = ctxRef.current || createCrossBrowserAudioContext();
      ctxRef.current = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      if (preset === 'audio-joiner') {
        const decodedList: JoinedTrack[] = [];
        for (const f of incoming) {
          const buf = await ctx.decodeAudioData((await f.arrayBuffer()).slice(0));
          decodedList.push({ id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, file: f, buffer: buf });
        }
        const merged = [...joinedTracks, ...decodedList];
        setJoinedTracks(merged);
        setFiles(merged.map((t) => t.file));
        if (!audioBuf && merged[0]) {
          setAudioBuf(merged[0].buffer);
          setTrimStart(0);
          setTrimEnd(Number(merged[0].buffer.duration.toFixed(2)));
          setPlayheadSec(0);
        }
      } else {
        const f = incoming[0];
        const decoded = await ctx.decodeAudioData((await f.arrayBuffer()).slice(0));
        setFiles([f]);
        setJoinedTracks([]);
        setAudioBuf(decoded);
        if (preset === 'remove-silence') {
          const [s, e] = detectSilenceBounds(decoded, silenceDb);
          setTrimStart(s);
          setTrimEnd(e);
          setPlayheadSec(s);
        } else {
          setTrimStart(0);
          setTrimEnd(Number(decoded.duration.toFixed(2)));
          setPlayheadSec(0);
        }
      }
    } catch (e) {
      setAudioBuf(null);
      setErrorMsg(e instanceof Error ? `Could not decode audio: ${e.message}` : 'Unsupported audio/video codec in this browser.');
    } finally {
      setLoading(false);
    }
  };

  // Effective speed multiplier combining speed/tempo & pitch semitones
  const effectiveSpeed = useMemo(() => {
    if (preset === 'audio-pitch') return Math.pow(2, semitones / 12);
    return rate;
  }, [preset, rate, semitones]);

  // Build processed AudioBuffer for BOTH real-time preview AND WAV export
  const buildProcessedBuffer = useCallback(async (sourceBuf: AudioBuffer): Promise<AudioBuffer> => {
    const sr = sourceBuf.sampleRate;
    const sIdx = Math.max(0, Math.min(sourceBuf.length - 1, Math.floor(trimStart * sr)));
    const eIdx = Math.min(sourceBuf.length, Math.max(sIdx + 1, Math.floor((trimEnd || sourceBuf.duration) * sr)));
    const sliceLen = Math.max(1, eIdx - sIdx);
    const outCh = mixMono ? 1 : sourceBuf.numberOfChannels;
    const offLen = Math.max(1, Math.floor(sliceLen / effectiveSpeed));
    const offline = new OfflineAudioContext(outCh, offLen, sr);
    const workBuf = offline.createBuffer(outCh, sliceLen, sr);

    const dbGain = Math.pow(10, volumeDb / 20);
    let normGain = 1;
    if (normalizeOn) {
      let peak = 0;
      for (let c = 0; c < sourceBuf.numberOfChannels; c++) {
        const src = sourceBuf.getChannelData(c);
        for (let i = sIdx; i < eIdx; i++) {
          const a = Math.abs(src[i]);
          if (a > peak) peak = a;
        }
      }
      normGain = peak > 0 ? 0.891 / peak : 1; // -1 dBFS target
    }
    const totalGain = dbGain * normGain;

    const fadeInSamples = Math.min(Math.floor(fadeInSec * sr), sliceLen);
    const fadeOutSamples = Math.min(Math.floor(fadeOutSec * sr), sliceLen);

    for (let c = 0; c < outCh; c++) {
      const dst = workBuf.getChannelData(c);
      const src0 = sourceBuf.getChannelData(0);
      const srcC = sourceBuf.getChannelData(Math.min(c, sourceBuf.numberOfChannels - 1));
      const nCh = sourceBuf.numberOfChannels;
      for (let i = 0; i < sliceLen; i++) {
        let sample: number;
        if (mixMono && nCh > 1) {
          let sum = 0;
          for (let ch = 0; ch < nCh; ch++) sum += sourceBuf.getChannelData(ch)[sIdx + i];
          sample = sum / nCh;
        } else {
          sample = srcC[sIdx + i] ?? src0[sIdx + i];
        }
        dst[i] = sample;
      }

      if (reverseOn) dst.reverse();

      for (let i = 0; i < sliceLen; i++) {
        let env = 1;
        if (fadeInSamples > 0 && i < fadeInSamples) {
          env *= i / fadeInSamples;
        }
        if (fadeOutSamples > 0 && i >= sliceLen - fadeOutSamples) {
          env *= (sliceLen - 1 - i) / fadeOutSamples;
        }
        dst[i] = Math.max(-1, Math.min(1, dst[i] * totalGain * env));
      }
    }

    const node = offline.createBufferSource();
    node.buffer = workBuf;
    node.playbackRate.value = effectiveSpeed;
    node.connect(offline.destination);
    node.start(0);
    return offline.startRendering();
  }, [trimStart, trimEnd, mixMono, effectiveSpeed, volumeDb, normalizeOn, fadeInSec, fadeOutSec, reverseOn]);

  // Play exact selected region with real-time Fade In, Fade Out, Volume (dB), Speed/Pitch, Reverse & Mono
  const togglePlaySelection = useCallback(async () => {
    if (!audioBuf) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const ctx = ctxRef.current || createCrossBrowserAudioContext();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') await ctx.resume();

    const processed = await buildProcessedBuffer(audioBuf);
    const src = ctx.createBufferSource();
    src.buffer = processed;
    src.loop = loopPlay;
    src.connect(ctx.destination);

    const startedAtCtx = ctx.currentTime;
    const selStart = trimStart;
    const selSpan = Math.max(0.01, (trimEnd || audioBuf.duration) - trimStart);
    const playDur = processed.duration;

    src.onended = () => {
      if (sourceRef.current === src) {
        sourceRef.current = null;
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        setIsPlaying(false);
        setPlayheadSec(selStart);
      }
    };

    sourceRef.current = src;
    setIsPlaying(true);
    src.start(0);

    const tick = () => {
      if (!sourceRef.current || sourceRef.current !== src) return;
      const elapsed = ctx.currentTime - startedAtCtx;
      const frac = loopPlay ? (elapsed % Math.max(0.01, playDur)) / Math.max(0.01, playDur) : Math.min(1, elapsed / Math.max(0.01, playDur));
      const mappedPos = reverseOn ? selStart + (1 - frac) * selSpan : selStart + frac * selSpan;
      setPlayheadSec(mappedPos);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [audioBuf, isPlaying, stopPlayback, buildProcessedBuffer, loopPlay, trimStart, trimEnd, reverseOn]);

  // Spacebar shortcut for instant Play / Stop selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!audioBuf) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlaySelection();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audioBuf, togglePlaySelection]);

  // Draw crisp high-DPI waveform or spectrogram + selection + fade ramps + handles + playhead
  useEffect(() => {
    const cv = waveRef.current;
    if (!audioBuf || !cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = cv.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width || 900));
    const cssH = 190;
    cv.width = cssW * dpr;
    cv.height = cssH * dpr;
    const ctx = cv.getContext('2d')!;
    ctx.scale(dpr, dpr);

    const dur = Math.max(0.01, audioBuf.duration);
    const xStart = (trimStart / dur) * cssW;
    const xEnd = ((trimEnd || dur) / dur) * cssW;

    // Background
    ctx.fillStyle = preset === 'audio-spectrogram' ? '#0f172a' : activeTheme.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    if (preset === 'audio-spectrogram') {
      const data = audioBuf.getChannelData(0);
      const bins = 48;
      const cols = Math.min(cssW, 360);
      const colW = cssW / cols;
      const step = Math.max(1, Math.floor(data.length / cols));
      for (let x = 0; x < cols; x++) {
        const base = x * step;
        const seg = Math.max(4, Math.floor(step / bins));
        for (let b = 0; b < bins; b++) {
          let energy = 0;
          for (let k = 0; k < seg && base + b * seg + k < data.length; k += Math.max(1, Math.floor(seg / 8))) {
            energy += Math.abs(data[base + b * seg + k]);
          }
          const v = Math.min(1, (energy / Math.min(8, seg)) * 4.5);
          ctx.fillStyle = `hsl(${265 - v * 215}, 90%, ${14 + v * 56}%)`;
          ctx.fillRect(x * colW, cssH - ((b + 1) * cssH) / bins, colW + 0.6, cssH / bins + 0.6);
        }
      }
    } else {
      // Selected region tint (JellyKit lavender/purple wash)
      ctx.fillStyle = activeTheme.fill;
      ctx.fillRect(xStart, 0, Math.max(0, xEnd - xStart), cssH);

      // Subtle centerline
      ctx.strokeStyle = activeTheme.bg === '#ffffff' ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cssH / 2);
      ctx.lineTo(cssW, cssH / 2);
      ctx.stroke();

      // Mirrored waveform bars
      const barW = cssW / Math.max(1, peaks.length);
      const midY = cssH / 2;
      const maxAmp = cssH * 0.42;

      for (let i = 0; i < peaks.length; i++) {
        const x = i * barW;
        const inSel = x >= xStart && x <= xEnd;
        const topH = Math.max(1.5, Math.abs(peaks[i].max) * maxAmp);
        const botH = Math.max(1.5, Math.abs(peaks[i].min) * maxAmp);
        ctx.fillStyle = inSel ? activeTheme.barActive : activeTheme.barDim;
        ctx.fillRect(x, midY - topH, Math.max(1, barW - 0.55), topH + botH);
      }
    }

    // Visual Fade-In & Fade-Out shaded ramps
    if (fadeInSec > 0 && xEnd > xStart) {
      const fiW = Math.min(xEnd - xStart, (fadeInSec / dur) * cssW);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xStart, 0);
      ctx.lineTo(xStart + fiW, 0);
      ctx.lineTo(xStart, cssH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(124, 58, 237, 0.12)';
      ctx.fill();
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xStart, cssH - 6);
      ctx.lineTo(xStart + fiW, 10);
      ctx.stroke();
      ctx.restore();
    }
    if (fadeOutSec > 0 && xEnd > xStart) {
      const foW = Math.min(xEnd - xStart, (fadeOutSec / dur) * cssW);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xEnd, 0);
      ctx.lineTo(xEnd - foW, 0);
      ctx.lineTo(xEnd, cssH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(124, 58, 237, 0.12)';
      ctx.fill();
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xEnd - foW, 10);
      ctx.lineTo(xEnd, cssH - 6);
      ctx.stroke();
      ctx.restore();
    }

    // Start & End draggable trim handles with top grab tabs
    const drawHandle = (x: number, align: 'left' | 'right') => {
      const clampedX = Math.max(1.5, Math.min(cssW - 1.5, x));
      ctx.fillStyle = activeTheme.handle;
      ctx.fillRect(clampedX - 1.25, 0, 2.5, cssH);
      const tabW = 12;
      const tabH = 12;
      const tabX = align === 'left' ? clampedX - tabW / 2 : clampedX - tabW / 2;
      ctx.fillRect(Math.max(0, Math.min(cssW - tabW, tabX)), 0, tabW, tabH);
    };
    drawHandle(xStart, 'left');
    drawHandle(xEnd, 'right');

    // Live animated playhead
    const px = (playheadSec / dur) * cssW;
    if (px >= 0 && px <= cssW) {
      ctx.strokeStyle = activeTheme.playhead;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, cssH);
      ctx.stroke();
      ctx.fillStyle = activeTheme.playhead;
      ctx.beginPath();
      ctx.arc(px, 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [audioBuf, peaks, trimStart, trimEnd, fadeInSec, fadeOutSec, playheadSec, preset, activeTheme]);

  // Pointer drag interaction on the waveform canvas
  const clientXToSec = (clientX: number): number => {
    const cv = waveRef.current;
    if (!cv || !audioBuf) return 0;
    const rect = cv.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((frac * audioBuf.duration).toFixed(2));
  };

  const hitTest = (clientX: number): 'start' | 'end' | 'inside' | 'outside' => {
    const cv = waveRef.current;
    if (!cv || !audioBuf) return 'outside';
    const rect = cv.getBoundingClientRect();
    const x = clientX - rect.left;
    const dur = Math.max(0.01, audioBuf.duration);
    const xStart = (trimStart / dur) * rect.width;
    const xEnd = ((trimEnd || dur) / dur) * rect.width;
    if (Math.abs(x - xStart) <= 12) return 'start';
    if (Math.abs(x - xEnd) <= 12) return 'end';
    if (x > xStart && x < xEnd) return 'inside';
    return 'outside';
  };

  const onWavePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!audioBuf) return;
    stopPlayback();
    e.currentTarget.setPointerCapture(e.pointerId);
    const sec = clientXToSec(e.clientX);
    const zone = hitTest(e.clientX);

    if (zone === 'start') {
      dragModeRef.current = 'start';
      setCursorStyle('ew-resize');
    } else if (zone === 'end') {
      dragModeRef.current = 'end';
      setCursorStyle('ew-resize');
    } else if (zone === 'inside' && e.shiftKey) {
      dragModeRef.current = 'move';
      dragAnchorSecRef.current = sec;
      dragInitRangeRef.current = [trimStart, trimEnd];
      setCursorStyle('grabbing');
    } else {
      dragModeRef.current = 'new';
      dragAnchorSecRef.current = sec;
      setTrimStart(sec);
      setTrimEnd(Math.min(audioBuf.duration, Number((sec + 0.05).toFixed(2))));
      setPlayheadSec(sec);
      setCursorStyle('crosshair');
    }
  };

  const onWavePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!audioBuf) return;
    const mode = dragModeRef.current;
    if (!mode) {
      const z = hitTest(e.clientX);
      setCursorStyle(z === 'start' || z === 'end' ? 'ew-resize' : e.shiftKey && z === 'inside' ? 'grab' : 'crosshair');
      return;
    }

    const sec = clientXToSec(e.clientX);
    const dur = audioBuf.duration;
    if (mode === 'start') {
      const next = Math.max(0, Math.min(trimEnd - 0.05, sec));
      setTrimStart(Number(next.toFixed(2)));
      setPlayheadSec(next);
    } else if (mode === 'end') {
      const next = Math.min(dur, Math.max(trimStart + 0.05, sec));
      setTrimEnd(Number(next.toFixed(2)));
    } else if (mode === 'new') {
      const a = Math.min(dragAnchorSecRef.current, sec);
      const b = Math.max(dragAnchorSecRef.current, sec);
      setTrimStart(Number(a.toFixed(2)));
      setTrimEnd(Number(Math.min(dur, Math.max(a + 0.05, b)).toFixed(2)));
      setPlayheadSec(a);
    } else if (mode === 'move') {
      const delta = sec - dragAnchorSecRef.current;
      const [initS, initE] = dragInitRangeRef.current;
      const span = initE - initS;
      const nextS = Math.max(0, Math.min(dur - span, initS + delta));
      setTrimStart(Number(nextS.toFixed(2)));
      setTrimEnd(Number((nextS + span).toFixed(2)));
      setPlayheadSec(nextS);
    }
  };

  const onWavePointerUp = () => {
    dragModeRef.current = null;
    setCursorStyle('crosshair');
  };

  const resetSelection = () => {
    if (!audioBuf) return;
    stopPlayback();
    setTrimStart(0);
    setTrimEnd(Number(audioBuf.duration.toFixed(2)));
    setPlayheadSec(0);
    setFadeInSec(0);
    setFadeOutSec(0);
    setVolumeDb(0);
    setMixMono(false);
    setNormalizeOn(false);
    setReverseOn(false);
    setRate(1);
    setSemitones(0);
  };

  const exportAudio = async (forcedFmt?: 'wav' | 'mp3') => {
    if (!audioBuf && joinedTracks.length === 0) return;
    stopPlayback();
    setLoading(true);
    setErrorMsg('');
    const fmt = forcedFmt || exportFormat;
    try {
      let outBuf: AudioBuffer;
      if (preset === 'audio-joiner' && joinedTracks.length > 1) {
        const sr = joinedTracks[0].buffer.sampleRate;
        const ch = mixMono ? 1 : Math.max(...joinedTracks.map((t) => t.buffer.numberOfChannels));
        const totalLen = joinedTracks.reduce((s, t) => s + t.buffer.length, 0);
        outBuf = new AudioBuffer({ length: totalLen, numberOfChannels: ch, sampleRate: sr });
        let offset = 0;
        for (const t of joinedTracks) {
          for (let c = 0; c < ch; c++) {
            const src = t.buffer.getChannelData(Math.min(c, t.buffer.numberOfChannels - 1));
            outBuf.getChannelData(c).set(src, offset);
          }
          offset += t.buffer.length;
        }
      } else {
        outBuf = await buildProcessedBuffer(audioBuf!);
      }

      const baseName = (files[0]?.name || 'audio').replace(/\.[^.]+$/, '');
      if (fmt === 'mp3') {
        const mp3 = await encodeMp3(outBuf, mp3Bitrate);
        downloadBlob(mp3, `${baseName}-${preset}.mp3`);
        setLastSavedInfo(`Saved ${formatBytes(mp3.size)} MP3 @ ${mp3Bitrate} kbps (${outBuf.duration.toFixed(2)}s)`);
      } else {
        const wav = encodeWav(outBuf);
        downloadBlob(wav, `${baseName}-${preset}.wav`);
        setLastSavedInfo(`Saved ${formatBytes(wav.size)} lossless 16-bit WAV (${outBuf.duration.toFixed(2)}s)`);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? `Export failed: ${e.message}` : 'Audio encoding failed.');
    } finally {
      setLoading(false);
    }
  };

  const handoffAudio = async (targetToolId: string) => {
    if (!audioBuf) return;
    stopPlayback();
    setLoading(true);
    setErrorMsg('');
    try {
      const outBuf = await buildProcessedBuffer(audioBuf);
      const wav = encodeWav(outBuf);
      const baseName = (files[0]?.name || 'audio').replace(/\.[^.]+$/, '');
      const outFile = new File([wav], `${baseName}-${preset}.wav`, { type: 'audio/wav' });
      stageToolHandoff(targetToolId, outFile, cfg.title);
    } catch (e) {
      setErrorMsg(e instanceof Error ? `Handoff failed: ${e.message}` : 'Could not prepare audio handoff.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handoff = consumeToolHandoff(preset);
    if (handoff?.file) {
      void loadFiles([handoff.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  const exportWaveformPng = async () => {
    if (!waveRef.current) return;
    const blob = await canvasToBlob(waveRef.current, 'image/png');
    const baseName = (files[0]?.name || 'waveform').replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${baseName}-${preset}.png`);
  };

  const moveTrack = (idx: number, dir: -1 | 1) => {
    const next = [...joinedTracks];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setJoinedTracks(next);
    setFiles(next.map((t) => t.file));
  };

  const removeTrack = (id: string) => {
    const next = joinedTracks.filter((t) => t.id !== id);
    setJoinedTracks(next);
    setFiles(next.map((t) => t.file));
    if (next[0]) {
      setAudioBuf(next[0].buffer);
      setTrimStart(0);
      setTrimEnd(Number(next[0].buffer.duration.toFixed(2)));
    } else {
      setAudioBuf(null);
    }
  };

  const selectedDur = audioBuf ? Math.max(0.01, (trimEnd || audioBuf.duration) - trimStart) : 0;
  const outputDur = selectedDur / Math.max(0.1, effectiveSpeed);
  const outChannels = audioBuf ? (mixMono ? 1 : audioBuf.numberOfChannels) : 2;
  const estimatedWavBytes = audioBuf ? Math.round(outputDur * audioBuf.sampleRate * outChannels * 2 + 44) : 0;
  const estimatedMp3Bytes = audioBuf ? Math.round((outputDur * mp3Bitrate * 1000) / 8) : 0;
  const estimatedOutBytes = exportFormat === 'mp3' ? estimatedMp3Bytes : estimatedWavBytes;

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={AudioWaveform}
      gradient="from-violet-600 to-indigo-600 shadow-violet-200"
      maxWidth="max-w-5xl"
      actions={
        audioBuf && (
          <div className="flex flex-wrap items-center gap-2">
            {(preset === 'audio-waveform' || preset === 'audio-spectrogram') && (
              <button
                type="button"
                onClick={exportWaveformPng}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ImageIcon size={14} /> Save PNG
              </button>
            )}
            <button
              type="button"
              onClick={() => { stopPlayback(); setAudioBuf(null); setFiles([]); setJoinedTracks([]); setLastSavedInfo(''); }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <X size={13} /> Close
            </button>
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setExportFormat('wav')}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-all ${exportFormat === 'wav' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
              >
                WAV
              </button>
              <button
                type="button"
                onClick={() => setExportFormat('mp3')}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-all ${exportFormat === 'mp3' ? 'bg-white text-violet-700 shadow-xs' : 'text-slate-500'}`}
              >
                MP3
              </button>
            </div>
            {exportFormat === 'mp3' && (
              <select
                value={mp3Bitrate}
                onChange={(e) => setMp3Bitrate(Number(e.target.value) as 128 | 192 | 320)}
                aria-label="MP3 bitrate"
                className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
              >
                <option value={128}>128 kbps</option>
                <option value={192}>192 kbps</option>
                <option value={320}>320 kbps</option>
              </select>
            )}
            <button
              type="button"
              onClick={() => void exportAudio()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {exportFormat === 'mp3' ? 'Save MP3' : 'Save WAV'}
            </button>
          </div>
        )
      }
    >
      {!audioBuf && (
        <FileDropArea
          accept="audio/*,video/*"
          multiple={preset === 'audio-joiner'}
          onFiles={loadFiles}
          title={preset === 'audio-joiner' ? 'Drop multiple audio clips to join' : preset === 'extract-audio' ? 'Drop a video or audio file to extract audio' : 'Drop an audio file here to open the waveform studio'}
          hint="MP3, WAV, M4A, OGG, FLAC, WebM, MP4 — 100% browser-native Web Audio processing"
          badges={['MP3', 'WAV', 'M4A', 'OGG', 'FLAC', 'MP4']}
        />
      )}

      {loading && !audioBuf && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 flex items-center justify-center gap-3 text-sm font-semibold text-slate-600">
          <Loader2 size={18} className="animate-spin text-indigo-600" />
          Decoding audio waveform locally...
        </div>
      )}

      {errorMsg && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{errorMsg}</div>}

      {audioBuf && (
        <div className="space-y-4">
          {/* Audio Joiner Track Queue */}
          {preset === 'audio-joiner' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Audio Track Queue ({joinedTracks.length} clips)</h3>
                  <p className="text-[11px] text-slate-500">Total merged duration: {fmtTime(joinedTracks.reduce((s, t) => s + t.buffer.duration, 0))}</p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold cursor-pointer hover:bg-indigo-100">
                  + Add More Clips
                  <input type="file" accept="audio/*,video/*" multiple className="hidden" onChange={(e) => e.target.files && void loadFiles(Array.from(e.target.files))} />
                </label>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                {joinedTracks.map((t, idx) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50/60 hover:bg-slate-50 text-xs">
                    <button
                      type="button"
                      onClick={() => { stopPlayback(); setAudioBuf(t.buffer); setTrimStart(0); setTrimEnd(Number(t.buffer.duration.toFixed(2))); }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-700 font-bold text-[10px] flex items-center justify-center shrink-0">{idx + 1}</span>
                      <span className="font-semibold text-slate-800 truncate">{t.file.name}</span>
                      <span className="text-[11px] text-slate-400 shrink-0">{fmtTime(t.buffer.duration)}</span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => moveTrack(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"><ArrowUp size={13} /></button>
                      <button type="button" onClick={() => moveTrack(idx, 1)} disabled={idx === joinedTracks.length - 1} className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"><ArrowDown size={13} /></button>
                      <button type="button" onClick={() => removeTrack(t.id)} className="p-1 rounded hover:bg-rose-100 text-rose-500 cursor-pointer"><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main Interactive Waveform Card (JellyKit-inspired Studio UX) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-3">
            {/* Top Playback & Filename Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => void togglePlaySelection()}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-sm transition-all cursor-pointer ${
                    isPlaying ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  {isPlaying ? <Square size={13} className="fill-white" /> : <Play size={13} className="fill-white" />}
                  {isPlaying ? 'Stop' : 'Play selection'}
                </button>

                <button
                  type="button"
                  onClick={() => setLoopPlay((v) => !v)}
                  title="Loop selected audio region"
                  className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    loopPlay ? 'bg-violet-50 border-violet-300 text-violet-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Repeat size={13} /> Loop
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const [s, e] = detectSilenceBounds(audioBuf, silenceDb);
                    stopPlayback();
                    setTrimStart(s);
                    setTrimEnd(e);
                    setPlayheadSec(s);
                  }}
                  title="Auto-detect and trim leading & trailing silence"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Scissors size={13} /> Auto-trim silence
                </button>

                <button
                  type="button"
                  onClick={resetSelection}
                  title="Reset selection and audio controls"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw size={13} /> Reset
                </button>

                <span className="text-xs font-bold text-slate-700 truncate max-w-[200px] sm:max-w-[280px] ml-1">
                  {files[0]?.name}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <span className="px-2 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200/80">
                  {fmtTime(playheadSec)}
                </span>
                <span className="text-slate-400">/</span>
                <span className="text-slate-700">{fmtTime(audioBuf.duration)}</span>
              </div>
            </div>

            {/* Interactive High-DPI Mirrored Waveform Canvas */}
            <div className="rounded-xl border border-slate-200/80 overflow-hidden bg-white select-none">
              <canvas
                ref={waveRef}
                onPointerDown={onWavePointerDown}
                onPointerMove={onWavePointerMove}
                onPointerUp={onWavePointerUp}
                onPointerCancel={onWavePointerUp}
                onDoubleClick={resetSelection}
                style={{ cursor: cursorStyle }}
                className="w-full h-[190px] block touch-none"
              />
            </div>

            {/* Hint + Selection Badge + Waveform Theme Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                Drag on the waveform to select, or drag the edges to adjust. Hold <kbd className="px-1 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px]">Shift</kbd> to slide window · <kbd className="px-1 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px]">Space</kbd> to play/stop.
              </span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full">
                  Selected: {selectedDur.toFixed(2)}s ({fmtTime(trimStart)} → {fmtTime(trimEnd)})
                </span>
                {(preset === 'audio-waveform' || preset === 'audio-inspector') && (
                  <div className="flex items-center gap-1">
                    {WAVE_THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setThemeId(t.id)}
                        title={t.label}
                        className={`w-4 h-4 rounded-full border-2 cursor-pointer ${themeId === t.id ? 'border-slate-900 scale-110' : 'border-slate-300'}`}
                        style={{ backgroundColor: t.playhead }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Dedicated Precision Controls Card (Start/End, Fade In, Fade Out, Volume dB, Mono, Speed/Pitch/Normalize/Reverse) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 items-end">
              <label className="text-xs font-bold text-slate-700 block">
                Start (s)
                <NumericInput
                  min={0}
                  max={Math.max(0, Number((trimEnd - 0.05).toFixed(2)))}
                  fallbackValue={0}
                  allowDecimal={true}
                  maxDecimals={2}
                  value={trimStart}
                  onChange={(v) => {
                    const rounded = Number(v.toFixed(2));
                    setTrimStart(rounded);
                    setPlayheadSec(rounded);
                  }}
                  className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:border-violet-500 focus:outline-none"
                />
              </label>

              <label className="text-xs font-bold text-slate-700 block">
                End (s)
                <NumericInput
                  min={Number((trimStart + 0.05).toFixed(2))}
                  max={Number(audioBuf.duration.toFixed(2))}
                  fallbackValue={Number(audioBuf.duration.toFixed(2))}
                  allowDecimal={true}
                  maxDecimals={2}
                  value={trimEnd}
                  onChange={(v) => setTrimEnd(Number(v.toFixed(2)))}
                  className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:border-violet-500 focus:outline-none"
                />
              </label>

              <div className="col-span-2 sm:col-span-2">
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span>Fade in</span>
                  <span className="font-mono text-violet-700">{fadeInSec.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.min(10, Math.max(0.5, Number((selectedDur / 2).toFixed(1))))}
                  step={0.1}
                  value={fadeInSec}
                  onChange={(e) => setFadeInSec(Number(e.target.value))}
                  className="w-full accent-violet-600 cursor-pointer"
                />
              </div>

              <div className="col-span-2 sm:col-span-2">
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span>Fade out</span>
                  <span className="font-mono text-violet-700">{fadeOutSec.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.min(10, Math.max(0.5, Number((selectedDur / 2).toFixed(1))))}
                  step={0.1}
                  value={fadeOutSec}
                  onChange={(e) => setFadeOutSec(Number(e.target.value))}
                  className="w-full accent-violet-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 items-center">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1"><Volume2 size={13} className="text-violet-600" /> Volume</span>
                  <span className="font-mono text-violet-700">{volumeDb > 0 ? `+${volumeDb}` : volumeDb} dB</span>
                </div>
                <input
                  type="range"
                  min={-24}
                  max={24}
                  step={1}
                  value={volumeDb}
                  onChange={(e) => setVolumeDb(Number(e.target.value))}
                  className="w-full accent-violet-600 cursor-pointer"
                />
              </div>

              {(preset === 'audio-speed' || preset === 'audio-tempo' || preset === 'audio-pitch' || preset === 'remove-silence') ? (
                preset === 'audio-pitch' ? (
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                      <span>Pitch Shift</span>
                      <span className="font-mono text-violet-700">{semitones > 0 ? `+${semitones}` : semitones} semitones</span>
                    </div>
                    <input type="range" min={-12} max={12} step={1} value={semitones} onChange={(e) => setSemitones(Number(e.target.value))} className="w-full accent-violet-600 cursor-pointer" />
                  </div>
                ) : preset === 'remove-silence' ? (
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                      <span>Silence Threshold</span>
                      <span className="font-mono text-violet-700">{silenceDb} dBFS</span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={-15}
                      step={1}
                      value={silenceDb}
                      onChange={(e) => {
                        const db = Number(e.target.value);
                        setSilenceDb(db);
                        const [s, en] = detectSilenceBounds(audioBuf, db);
                        setTrimStart(s);
                        setTrimEnd(en);
                      }}
                      className="w-full accent-violet-600 cursor-pointer"
                    />
                  </div>
                ) : (
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                      <span>Playback Speed</span>
                      <span className="font-mono text-violet-700">{rate.toFixed(2)}×</span>
                    </div>
                    <input type="range" min={0.5} max={2.5} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-violet-600 cursor-pointer" />
                  </div>
                )
              ) : (
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                    <span>Playback Speed</span>
                    <span className="font-mono text-violet-700">{rate.toFixed(2)}×</span>
                  </div>
                  <input type="range" min={0.5} max={2.0} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-violet-600 cursor-pointer" />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" checked={mixMono} onChange={(e) => setMixMono(e.target.checked)} className="w-4 h-4 rounded accent-violet-600" />
                  Mix down to mono
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" checked={normalizeOn} onChange={(e) => setNormalizeOn(e.target.checked)} className="w-4 h-4 rounded accent-violet-600" />
                  Normalize (-1 dB)
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" checked={reverseOn} onChange={(e) => setReverseOn(e.target.checked)} className="w-4 h-4 rounded accent-violet-600" />
                  Reverse
                </label>
              </div>
            </div>
          </div>

          {/* Inspector / Signal Diagnostics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">Sample Rate</span>
              <p className="font-extrabold text-slate-900 mt-0.5">{(audioBuf.sampleRate / 1000).toFixed(1)} kHz</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">Channels</span>
              <p className="font-extrabold text-slate-900 mt-0.5">{outChannels === 1 ? 'Mono (1 ch)' : `Stereo (${outChannels} ch)`}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">Peak Level</span>
              <p className="font-extrabold text-slate-900 mt-0.5">{signalStats.peakDb.toFixed(1)} dBFS</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">Input Size</span>
              <p className="font-extrabold text-slate-900 mt-0.5">{formatBytes(files[0]?.size || 0)}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase text-slate-400">Est. Output {exportFormat.toUpperCase()}</span>
              <p className="font-extrabold text-violet-700 mt-0.5">~{formatBytes(estimatedOutBytes)}</p>
            </div>
          </div>

          {/* Output Info & Status Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
            <p>
              Output:{' '}
              <strong className="text-slate-700">
                {exportFormat === 'mp3'
                  ? `MP3 (${mp3Bitrate} kbps), ${(audioBuf.sampleRate / 1000).toFixed(1)} kHz, ${outChannels === 1 ? 'Mono' : 'Stereo'}, about ${formatBytes(estimatedMp3Bytes)}`
                  : `16-bit WAV (lossless), ${(audioBuf.sampleRate / 1000).toFixed(1)} kHz, ${outChannels === 1 ? 'Mono' : 'Stereo'}, about ${formatBytes(estimatedWavBytes)}`}
              </strong>{' '}
              ({outputDur.toFixed(2)}s). Switch between lossless WAV and compact MP3 anytime — encoded 100% locally.
            </p>
            {lastSavedInfo && (
              <span className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                {lastSavedInfo}
              </span>
            )}
          </div>

          <ContinueToBar
            label="Continue with audio"
            targets={[
              { id: 'normalize-audio', label: 'Normalize Audio', busy: loading, onClick: () => void handoffAudio('normalize-audio') },
              { id: 'audio-fade', label: 'Fade In / Out', busy: loading, onClick: () => void handoffAudio('audio-fade') },
              { id: 'audio-converter', label: 'Convert WAV / MP3', busy: loading, onClick: () => void handoffAudio('audio-converter') },
              { id: 'audio-trimmer', label: 'Audio Trimmer', busy: loading, onClick: () => void handoffAudio('audio-trimmer') },
            ].filter((t) => t.id !== preset)}
          />
        </div>
      )}
    </ToolShell>
  );
};
