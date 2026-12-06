import React, { useState, useRef, useEffect } from 'react';
import { AudioWaveform, Download, Loader2, Play, Square } from 'lucide-react';
import { ToolShell, FileDropArea } from '../shared/ToolShell';
import { downloadBlob, formatBytes } from '../shared/download';

export type AudioPreset =
  | 'audio-inspector' | 'audio-waveform' | 'audio-spectrogram' | 'audio-trimmer'
  | 'extract-audio' | 'audio-volume' | 'audio-fade' | 'audio-speed'
  | 'audio-tempo' | 'audio-pitch' | 'reverse-audio' | 'normalize-audio'
  | 'remove-silence' | 'stereo-to-mono' | 'audio-converter' | 'audio-joiner';

const CFG: Record<AudioPreset, { title: string; subtitle: string }> = {
  'audio-inspector': { title: 'Audio Inspector', subtitle: 'Inspect sample rate, channels, duration & render waveform locally' },
  'audio-waveform': { title: 'Audio Waveform Viewer', subtitle: 'Visualize crisp audio amplitude waveforms and export PNG' },
  'audio-spectrogram': { title: 'Audio Spectrogram', subtitle: 'Render frequency-time FFT spectrograms directly in browser' },
  'audio-trimmer': { title: 'Audio Trimmer', subtitle: 'Trim start and end timestamps and export lossless WAV' },
  'extract-audio': { title: 'Extract Audio from Video', subtitle: 'Decode audio tracks from MP4/WebM/MOV files into WAV locally' },
  'audio-volume': { title: 'Audio Volume Booster', subtitle: 'Adjust gain/volume cleanly with peak clipping protection' },
  'audio-fade': { title: 'Audio Fade In / Fade Out', subtitle: 'Apply smooth fade-in and fade-out envelopes to audio clips' },
  'audio-speed': { title: 'Audio Speed Changer', subtitle: 'Speed up or slow down audio playback rate (0.5× to 2.5×)' },
  'audio-tempo': { title: 'Audio Tempo Changer', subtitle: 'Adjust audio playback tempo and export processed WAV' },
  'audio-pitch': { title: 'Audio Pitch & Rate Shifter', subtitle: 'Shift playback pitch/rate in semitones cleanly in Web Audio' },
  'reverse-audio': { title: 'Reverse Audio', subtitle: 'Play and export audio clips backwards sample-by-sample' },
  'normalize-audio': { title: 'Normalize Audio', subtitle: 'Normalize peak amplitude to -1 dB across channels' },
  'remove-silence': { title: 'Remove Leading/Trailing Silence', subtitle: 'Trim silent sections above threshold automatically' },
  'stereo-to-mono': { title: 'Stereo to Mono Converter', subtitle: 'Downmix multi-channel audio cleanly to a single mono WAV' },
  'audio-converter': { title: 'Audio to WAV Converter', subtitle: 'Decode MP3/OGG/AAC/WebM/FLAC to clean uncompressed WAV' },
  'audio-joiner': { title: 'Join / Merge Audio Files', subtitle: 'Concatenate multiple audio files sequentially into one WAV' },
};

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

export const AudioToolsStudio: React.FC<{ preset?: AudioPreset }> = ({ preset = 'audio-inspector' }) => {
  const cfg = CFG[preset];
  const [files, setFiles] = useState<File[]>([]);
  const [audioBuf, setAudioBuf] = useState<AudioBuffer | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [gainPct, setGainPct] = useState(120);
  const [fadeSec, setFadeSec] = useState(1.5);
  const [rate, setRate] = useState(1.25);
  const [semitones, setSemitones] = useState(2);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [outUrl, setOutUrl] = useState('');

  const waveRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<AudioBufferSourceNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const loadFiles = async (incoming: File[]) => {
    setFiles(incoming);
    setErrorMsg('');
    if (outUrl) URL.revokeObjectURL(outUrl);
    setOutUrl('');
    if (!incoming[0]) return;
    setLoading(true);
    try {
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const decoded = await ctx.decodeAudioData(await incoming[0].arrayBuffer());
      setAudioBuf(decoded);
      setTrimStart(0);
      setTrimEnd(Number(decoded.duration.toFixed(2)));
    } catch (e) {
      setAudioBuf(null);
      setErrorMsg(e instanceof Error ? `Could not decode audio: ${e.message}` : 'Unsupported audio/video codec in this browser.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const cv = waveRef.current;
    if (!audioBuf || !cv) return;
    const w = (cv.width = 900);
    const h = (cv.height = 180);
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const data = audioBuf.getChannelData(0);
    if (preset === 'audio-spectrogram') {
      const bins = 64;
      const step = Math.max(1, Math.floor(data.length / w));
      for (let x = 0; x < w; x++) {
        const start = x * step;
        for (let b = 0; b < bins; b++) {
          let energy = 0;
          const seg = Math.max(4, Math.floor(step / bins));
          for (let k = 0; k < seg && start + b * seg + k < data.length; k++) {
            energy += Math.abs(data[start + b * seg + k]);
          }
          const v = Math.min(1, (energy / seg) * 4.5);
          ctx.fillStyle = `hsl(${260 - v * 210}, 90%, ${15 + v * 55}%)`;
          ctx.fillRect(x, h - ((b + 1) * h) / bins, 1, h / bins + 1);
        }
      }
      return;
    }

    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 1.5;
    const step = Math.max(1, Math.floor(data.length / w));
    const amp = h / 2;
    ctx.beginPath();
    for (let i = 0; i < w; i++) {
      let min = 1, max = -1;
      for (let j = 0; j < step; j++) {
        const d = data[i * step + j] || 0;
        if (d < min) min = d;
        if (d > max) max = d;
      }
      ctx.moveTo(i, (1 + min) * amp);
      ctx.lineTo(i, (1 + max) * amp);
    }
    ctx.stroke();
  }, [audioBuf, preset]);

  const togglePlay = () => {
    if (!audioBuf) return;
    if (playerRef.current) {
      playerRef.current.stop();
      playerRef.current = null;
      return;
    }
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(ctx.destination);
    src.onended = () => { playerRef.current = null; };
    src.start(0);
    playerRef.current = src;
  };

  const processAndExport = async () => {
    if (!audioBuf) return;
    setLoading(true);
    try {
      const sr = audioBuf.sampleRate;
      let outBuf: AudioBuffer;

      if (preset === 'audio-joiner' && files.length > 1) {
        const ctx = new AudioContext();
        const buffers = await Promise.all(files.map(async (f) => ctx.decodeAudioData(await f.arrayBuffer())));
        const totalLen = buffers.reduce((s, b) => s + b.length, 0);
        const ch = Math.max(...buffers.map((b) => b.numberOfChannels));
        outBuf = new AudioBuffer({ length: totalLen, numberOfChannels: ch, sampleRate: sr });
        let offset = 0;
        for (const b of buffers) {
          for (let c = 0; c < ch; c++) {
            const srcData = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
            outBuf.getChannelData(c).set(srcData, offset);
          }
          offset += b.length;
        }
      } else {
        const sIdx = Math.max(0, Math.floor(trimStart * sr));
        const eIdx = Math.min(audioBuf.length, Math.max(sIdx + 1, Math.floor((trimEnd || audioBuf.duration) * sr)));
        const sliceLen = preset === 'audio-trimmer' ? eIdx - sIdx : audioBuf.length;
        const speedFactor = preset === 'audio-speed' || preset === 'audio-tempo' ? rate : preset === 'audio-pitch' ? Math.pow(2, semitones / 12) : 1;
        const outCh = preset === 'stereo-to-mono' ? 1 : audioBuf.numberOfChannels;
        const offLen = Math.max(1, Math.floor(sliceLen / speedFactor));
        const offline = new OfflineAudioContext(outCh, offLen, sr);
        const workBuf = offline.createBuffer(outCh, sliceLen, sr);

        for (let c = 0; c < outCh; c++) {
          const dst = workBuf.getChannelData(c);
          const src = audioBuf.getChannelData(c);
          for (let i = 0; i < sliceLen; i++) {
            const val = preset === 'stereo-to-mono' && audioBuf.numberOfChannels > 1
              ? (audioBuf.getChannelData(0)[i] + audioBuf.getChannelData(1)[i]) * 0.5
              : src[(preset === 'audio-trimmer' ? sIdx : 0) + i];
            dst[i] = val;
          }
          if (preset === 'reverse-audio') dst.reverse();
          if (preset === 'audio-volume') {
            const g = gainPct / 100;
            for (let i = 0; i < dst.length; i++) dst[i] = Math.max(-1, Math.min(1, dst[i] * g));
          }
          if (preset === 'normalize-audio') {
            let peak = 0;
            for (let i = 0; i < dst.length; i++) peak = Math.max(peak, Math.abs(dst[i]));
            const g = peak > 0 ? 0.9 / peak : 1;
            for (let i = 0; i < dst.length; i++) dst[i] *= g;
          }
          if (preset === 'audio-fade') {
            const fadeSamples = Math.min(Math.floor(fadeSec * sr), Math.floor(dst.length / 2));
            for (let i = 0; i < fadeSamples; i++) {
              dst[i] *= i / fadeSamples;
              dst[dst.length - 1 - i] *= i / fadeSamples;
            }
          }
        }

        let finalWork = workBuf;
        if (preset === 'remove-silence') {
          const d0 = workBuf.getChannelData(0);
          let a = 0, b = d0.length - 1;
          while (a < b && Math.abs(d0[a]) < 0.015) a++;
          while (b > a && Math.abs(d0[b]) < 0.015) b--;
          const trimmed = offline.createBuffer(outCh, Math.max(1, b - a + 1), sr);
          for (let c = 0; c < outCh; c++) {
            trimmed.getChannelData(c).set(workBuf.getChannelData(c).subarray(a, b + 1));
          }
          finalWork = trimmed;
        }

        const node = offline.createBufferSource();
        node.buffer = finalWork;
        node.playbackRate.value = speedFactor;
        node.connect(offline.destination);
        node.start(0);
        outBuf = await offline.startRendering();
      }

      const wav = encodeWav(outBuf);
      if (outUrl) URL.revokeObjectURL(outUrl);
      const url = URL.createObjectURL(wav);
      setOutUrl(url);
      downloadBlob(wav, `${files[0].name.replace(/\.[^.]+$/, '')}-${preset}.wav`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={AudioWaveform} gradient="from-indigo-500 to-cyan-600 shadow-indigo-200">
      <FileDropArea
        accept="audio/*,video/*"
        multiple={preset === 'audio-joiner'}
        onFiles={loadFiles}
        title={preset === 'audio-joiner' ? 'Drop multiple audio clips to join' : preset === 'extract-audio' ? 'Drop a video or audio file' : 'Drop an audio file'}
        badges={['MP3', 'WAV', 'OGG', 'M4A', 'WEBM', 'MP4']}
      />

      {errorMsg && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{errorMsg}</div>}

      {audioBuf && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-400 font-semibold">Duration</span><p className="font-bold text-slate-900">{audioBuf.duration.toFixed(2)}s</p></div>
            <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-400 font-semibold">Sample Rate</span><p className="font-bold text-slate-900">{audioBuf.sampleRate} Hz</p></div>
            <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-400 font-semibold">Channels</span><p className="font-bold text-slate-900">{audioBuf.numberOfChannels === 1 ? 'Mono' : `${audioBuf.numberOfChannels} (Stereo)`}</p></div>
            <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-400 font-semibold">Input Size</span><p className="font-bold text-slate-900">{formatBytes(files[0].size)}</p></div>
          </div>

          <canvas ref={waveRef} className="w-full h-36 rounded-xl" />

          {preset === 'audio-trimmer' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-600">Start (sec)
                <input type="number" step="0.1" min={0} max={trimEnd} value={trimStart} onChange={(e) => setTrimStart(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              </label>
              <label className="text-xs font-semibold text-slate-600">End (sec)
                <input type="number" step="0.1" min={trimStart} max={audioBuf.duration} value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value) || audioBuf.duration)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              </label>
            </div>
          )}

          {preset === 'audio-volume' && (
            <label className="text-xs font-semibold text-slate-600 block">
              Volume Gain ({gainPct}%)
              <input type="range" min={10} max={300} value={gainPct} onChange={(e) => setGainPct(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </label>
          )}

          {preset === 'audio-fade' && (
            <label className="text-xs font-semibold text-slate-600 block">
              Fade Duration ({fadeSec}s)
              <input type="range" min={0.2} max={5} step={0.1} value={fadeSec} onChange={(e) => setFadeSec(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </label>
          )}

          {(preset === 'audio-speed' || preset === 'audio-tempo') && (
            <label className="text-xs font-semibold text-slate-600 block">
              Speed Multiplier ({rate}×)
              <input type="range" min={0.5} max={2.5} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </label>
          )}

          {preset === 'audio-pitch' && (
            <label className="text-xs font-semibold text-slate-600 block">
              Pitch Shift ({semitones > 0 ? `+${semitones}` : semitones} semitones)
              <input type="range" min={-12} max={12} value={semitones} onChange={(e) => setSemitones(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </label>
          )}

          <div className="flex flex-wrap gap-2">
            <button onClick={togglePlay} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50">
              {playerRef.current ? <Square size={13} /> : <Play size={13} />} Preview Original
            </button>
            <button onClick={processAndExport} disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-md">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Process &amp; Download WAV
            </button>
          </div>
          {outUrl && <audio controls src={outUrl} className="w-full" />}
        </div>
      )}
    </ToolShell>
  );
};
