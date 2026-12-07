import React, { useState, useRef, useEffect } from 'react';
import { Volume2, Play, Square, Download } from 'lucide-react';
import { ToolShell } from '../shared/ToolShell';
import { downloadBlob } from '../shared/download';

export type TonePreset = 'tone-generator' | 'noise-generator' | 'frequency-sweep' | 'binaural-beats' | 'dtmf-generator' | 'metronome';

const CFG: Record<TonePreset, { title: string; subtitle: string }> = {
  'tone-generator': { title: 'Audio Tone Generator', subtitle: 'Synthesize sine, square, triangle, or sawtooth tones with live oscilloscope & WAV export' },
  'noise-generator': { title: 'White / Pink / Brown Noise', subtitle: 'Generate studio-grade ambient noise with live visualizer & downloadable loop WAV' },
  'frequency-sweep': { title: 'Frequency Sweep Generator', subtitle: 'Sweep smoothly from start Hz to end Hz with live oscilloscope to test speakers & headphones' },
  'binaural-beats': { title: 'Binaural Beats Generator', subtitle: 'Stereo L/R frequency offset generator with Delta, Theta, Alpha, Beta & Gamma presets' },
  'dtmf-generator': { title: 'DTMF Tone Keypad', subtitle: 'Play dual-tone multi-frequency telephone keypad tones with dialed sequence & live waveform' },
  'metronome': { title: 'Precision Metronome', subtitle: 'Visual beat-indicator metronome with Tap Tempo, time signatures (3/4, 4/4, 6/8) & BPM control' },
};

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477], 'A': [697, 1633],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477], 'B': [770, 1633],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477], 'C': [852, 1633],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477], 'D': [941, 1633],
};

const NOTE_PRESETS = [
  { label: 'C4 (261.6 Hz)', hz: 262 },
  { label: 'A4 (432 Hz)', hz: 432 },
  { label: 'A4 (440 Hz)', hz: 440 },
  { label: '528 Hz', hz: 528 },
  { label: '1 kHz Test', hz: 1000 },
];

const BINAURAL_PRESETS = [
  { label: 'Delta (2 Hz · Deep Sleep)', carrier: 180, offset: 2 },
  { label: 'Theta (6 Hz · Meditation)', carrier: 210, offset: 6 },
  { label: 'Alpha (10 Hz · Calm Focus)', carrier: 250, offset: 10 },
  { label: 'Beta (18 Hz · Active Focus)', carrier: 300, offset: 18 },
  { label: 'Gamma (40 Hz · Peak Cognition)', carrier: 320, offset: 40 },
];

function encodeMonoWav(samples: Float32Array, sr: number): Blob {
  const dataSize = samples.length * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const v = new DataView(ab);
  const ws = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + dataSize, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  ws(36, 'data'); v.setUint32(40, dataSize, true);
  let off = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    off += 2;
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export const ToneGeneratorStudio: React.FC<{ preset?: TonePreset }> = ({ preset = 'tone-generator' }) => {
  const cfg = CFG[preset];
  const [playing, setPlaying] = useState(false);
  const [freq, setFreq] = useState(440);
  const [endFreq, setEndFreq] = useState(2000);
  const [sweepDur, setSweepDur] = useState(5);
  const [beatOffset, setBeatOffset] = useState(10);
  const [wave, setWave] = useState<OscillatorType>('sine');
  const [noiseType, setNoiseType] = useState<'white' | 'pink' | 'brown'>('pink');
  const [bpm, setBpm] = useState(120);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [activeBeat, setActiveBeat] = useState(-1);
  const [volume, setVolume] = useState(0.25);
  const [dialed, setDialed] = useState('');

  const ctxRef = useRef<AudioContext | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const scopeRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  const stopAudio = () => {
    stopRef.current?.();
    stopRef.current = null;
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    setPlaying(false);
    setActiveBeat(-1);
  };

  useEffect(() => () => stopAudio(), []);
  useEffect(() => { stopAudio(); }, [preset]);

  const startScope = (analyser: AnalyserNode) => {
    const buf = new Uint8Array(analyser.fftSize);
    const draw = () => {
      const cv = scopeRef.current;
      if (!cv) return;
      analyser.getByteTimeDomainData(buf);
      const w = (cv.width = 720);
      const h = (cv.height = 110);
      const c = cv.getContext('2d')!;
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(148,163,184,0.18)';
      c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
      c.strokeStyle = '#818cf8';
      c.lineWidth = 2;
      c.beginPath();
      const slice = w / buf.length;
      for (let i = 0; i < buf.length; i++) {
        const y = (buf[i] / 128) * (h / 2);
        if (i === 0) c.moveTo(0, y); else c.lineTo(i * slice, y);
      }
      c.stroke();
      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
  };

  const startTone = () => {
    stopAudio();
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') void ctx.resume();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(analyser);
    analyser.connect(ctx.destination);
    startScope(analyser);

    if (preset === 'noise-generator') {
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (noiseType === 'white') out[i] = w * 0.5;
        else if (noiseType === 'pink') {
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          out[i] = (b0 + b1 + b2 + w * 0.1848) * 0.14;
        } else {
          lastOut = (lastOut + 0.02 * w) / 1.02;
          out[i] = lastOut * 3.2;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(gain);
      src.start();
      stopRef.current = () => { src.stop(); gain.disconnect(); };
    } else if (preset === 'binaural-beats') {
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.value = -1;
      panR.pan.value = 1;
      oscL.frequency.value = freq;
      oscR.frequency.value = freq + beatOffset;
      oscL.connect(panL).connect(gain);
      oscR.connect(panR).connect(gain);
      oscL.start();
      oscR.start();
      stopRef.current = () => { oscL.stop(); oscR.stop(); gain.disconnect(); };
    } else if (preset === 'metronome') {
      let beat = 0;
      const fire = () => {
        const current = beat % beatsPerBar;
        setActiveBeat(current);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = current === 0 ? 1100 : 760;
        g.gain.setValueAtTime(volume, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
        osc.connect(g).connect(analyser);
        osc.start();
        osc.stop(ctx.currentTime + 0.075);
        beat++;
      };
      fire();
      const timer = window.setInterval(fire, (60 / bpm) * 1000);
      stopRef.current = () => clearInterval(timer);
    } else {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (preset === 'frequency-sweep') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), ctx.currentTime + sweepDur);
      }
      osc.connect(gain);
      osc.start();
      stopRef.current = () => { osc.stop(); gain.disconnect(); };
    }
    setPlaying(true);
  };

  const playDtmf = (key: string) => {
    const pair = DTMF_FREQS[key];
    if (!pair) return;
    setDialed((d) => (d + key).slice(-24));
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    const g = ctx.createGain();
    g.gain.value = volume * 0.55;
    g.connect(ctx.destination);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.frequency.value = pair[0];
    o2.frequency.value = pair[1];
    o1.connect(g);
    o2.connect(g);
    o1.start();
    o2.start();
    o1.stop(ctx.currentTime + 0.22);
    o2.stop(ctx.currentTime + 0.22);
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const list = [...tapTimesRef.current.filter((t) => now - t < 2500), now].slice(-6);
    tapTimesRef.current = list;
    if (list.length >= 2) {
      let sum = 0;
      for (let i = 1; i < list.length; i++) sum += list[i] - list[i - 1];
      const avgMs = sum / (list.length - 1);
      setBpm(Math.max(40, Math.min(240, Math.round(60000 / avgMs))));
    }
  };

  const exportToneWav = () => {
    const sr = 44100;
    const dur = 5;
    const out = new Float32Array(sr * dur);
    let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      if (preset === 'noise-generator') {
        const w = Math.random() * 2 - 1;
        if (noiseType === 'white') out[i] = w * 0.45 * volume;
        else if (noiseType === 'pink') {
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          out[i] = (b0 + b1 + b2 + w * 0.1848) * 0.14 * volume;
        } else {
          lastOut = (lastOut + 0.02 * w) / 1.02;
          out[i] = lastOut * 3.0 * volume;
        }
      } else {
        const phase = 2 * Math.PI * freq * t;
        const raw = wave === 'square' ? (Math.sin(phase) >= 0 ? 1 : -1)
          : wave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(phase))
          : wave === 'sawtooth' ? 2 * ((freq * t) % 1) - 1
          : Math.sin(phase);
        out[i] = raw * volume;
      }
    }
    downloadBlob(encodeMonoWav(out, sr), `${preset}-${freq}hz-5s.wav`);
  };

  return (
    <ToolShell
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon={Volume2}
      gradient="from-violet-500 to-indigo-600 shadow-violet-200"
      maxWidth="max-w-4xl"
      actions={
        (preset === 'tone-generator' || preset === 'noise-generator') && (
          <button type="button" onClick={exportToneWav} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-md cursor-pointer">
            <Download size={14} /> Export 5s WAV
          </button>
        )
      }
    >
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-5">
        {preset !== 'dtmf-generator' && (
          <canvas ref={scopeRef} className="w-full h-[110px] rounded-xl bg-slate-900 block" />
        )}

        {preset === 'dtmf-generator' ? (
          <div className="space-y-4 max-w-xs mx-auto">
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900 text-emerald-400 font-mono text-base font-bold tracking-widest min-h-[44px]">
              <span>{dialed || '---'}</span>
              {dialed && <button type="button" onClick={() => setDialed('')} className="text-[11px] text-slate-400 hover:text-white cursor-pointer">Clear</button>}
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {Object.keys(DTMF_FREQS).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => playDtmf(k)}
                  className="py-4 rounded-2xl bg-slate-50 hover:bg-indigo-600 hover:text-white border border-slate-200 font-extrabold text-base text-slate-800 transition-all active:scale-95 cursor-pointer"
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {preset === 'tone-generator' && (
              <div className="flex flex-wrap gap-1.5">
                {NOTE_PRESETS.map((n) => (
                  <button key={n.label} type="button" onClick={() => setFreq(n.hz)} className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${freq === n.hz ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'}`}>
                    {n.label}
                  </button>
                ))}
              </div>
            )}

            {preset === 'binaural-beats' && (
              <div className="flex flex-wrap gap-1.5">
                {BINAURAL_PRESETS.map((b) => (
                  <button key={b.label} type="button" onClick={() => { setFreq(b.carrier); setBeatOffset(b.offset); }} className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${beatOffset === b.offset ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'}`}>
                    {b.label}
                  </button>
                ))}
              </div>
            )}

            {(preset === 'tone-generator' || preset === 'frequency-sweep' || preset === 'binaural-beats') && (
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 block">
                  {preset === 'frequency-sweep' ? 'Start Frequency' : preset === 'binaural-beats' ? 'Carrier Frequency (Left Ear)' : 'Frequency'} ({freq} Hz)
                  <input type="range" min={20} max={2000} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="mt-1.5 w-full accent-violet-600" />
                </label>
                {preset === 'frequency-sweep' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="text-xs font-bold text-slate-700 block">
                      End Frequency ({endFreq} Hz)
                      <input type="range" min={100} max={12000} value={endFreq} onChange={(e) => setEndFreq(Number(e.target.value))} className="mt-1.5 w-full accent-violet-600" />
                    </label>
                    <label className="text-xs font-bold text-slate-700 block">
                      Sweep Duration ({sweepDur}s)
                      <input type="range" min={1} max={15} value={sweepDur} onChange={(e) => setSweepDur(Number(e.target.value))} className="mt-1.5 w-full accent-violet-600" />
                    </label>
                  </div>
                )}
                {preset === 'binaural-beats' && (
                  <label className="text-xs font-bold text-slate-700 block">
                    Beat Offset ({beatOffset} Hz · Right Ear = {freq + beatOffset} Hz)
                    <input type="range" min={1} max={45} value={beatOffset} onChange={(e) => setBeatOffset(Number(e.target.value))} className="mt-1.5 w-full accent-violet-600" />
                  </label>
                )}
                {preset === 'tone-generator' && (
                  <div className="flex flex-wrap gap-2">
                    {(['sine', 'square', 'triangle', 'sawtooth'] as const).map((w) => (
                      <button key={w} type="button" onClick={() => setWave(w)} className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold capitalize cursor-pointer ${wave === w ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'}`}>
                        {w}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {preset === 'noise-generator' && (
              <div className="flex flex-wrap gap-2">
                {(['white', 'pink', 'brown'] as const).map((n) => (
                  <button key={n} type="button" onClick={() => setNoiseType(n)} className={`px-4 py-2 rounded-xl border text-xs font-bold capitalize cursor-pointer ${noiseType === n ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'}`}>
                    {n} Noise
                  </button>
                ))}
              </div>
            )}

            {preset === 'metronome' && (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-3 py-2">
                  {Array.from({ length: beatsPerBar }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-extrabold text-sm transition-all ${
                        activeBeat === idx
                          ? idx === 0
                            ? 'bg-rose-500 border-rose-600 text-white scale-115 shadow-lg shadow-rose-200'
                            : 'bg-violet-600 border-violet-700 text-white scale-110 shadow-md shadow-violet-200'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {[3, 4, 6].map((b) => (
                      <button key={b} type="button" onClick={() => setBeatsPerBar(b)} className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${beatsPerBar === b ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-200 text-slate-600'}`}>
                        {b}/4
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={handleTapTempo} className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer">
                    Tap Tempo ({bpm} BPM)
                  </button>
                </div>
                <label className="text-xs font-bold text-slate-700 block">
                  Tempo ({bpm} BPM)
                  <input type="range" min={40} max={240} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="mt-1.5 w-full accent-violet-600" />
                </label>
              </div>
            )}

            <label className="text-xs font-bold text-slate-700 block">
              Output Volume ({Math.round(volume * 100)}%)
              <input type="range" min={0.02} max={1} step={0.02} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="mt-1.5 w-full accent-violet-600" />
            </label>

            <button
              type="button"
              onClick={playing ? stopAudio : startTone}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer ${playing ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'}`}
            >
              {playing ? <><Square size={14} className="fill-white" /> Stop Audio</> : <><Play size={14} className="fill-white" /> Start Audio</>}
            </button>
          </>
        )}
      </div>
    </ToolShell>
  );
};
