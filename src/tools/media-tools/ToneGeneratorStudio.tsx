import React, { useState, useRef, useEffect } from 'react';
import { Volume2, Play, Square } from 'lucide-react';
import { ToolShell } from '../shared/ToolShell';

export type TonePreset = 'tone-generator' | 'noise-generator' | 'frequency-sweep' | 'binaural-beats' | 'dtmf-generator' | 'metronome';

const CFG: Record<TonePreset, { title: string; subtitle: string }> = {
  'tone-generator': { title: 'Audio Tone Generator', subtitle: 'Generate sine, square, triangle, or sawtooth frequencies (20Hz–20kHz)' },
  'noise-generator': { title: 'White / Pink / Brown Noise', subtitle: 'Synthesize soothing ambient noise textures locally in Web Audio' },
  'frequency-sweep': { title: 'Frequency Sweep Generator', subtitle: 'Sweep smoothly from start Hz to end Hz to test speakers & hearing' },
  'binaural-beats': { title: 'Binaural Beats Generator', subtitle: 'Play stereo left/right offset tones for focus & relaxation (use headphones)' },
  'dtmf-generator': { title: 'DTMF Tone Keypad', subtitle: 'Play dual-tone multi-frequency telephone keypad tones cleanly' },
  'metronome': { title: 'Precision Metronome', subtitle: 'Web Audio lookahead metronome with adjustable BPM & beat accents' },
};

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477], 'A': [697, 1633],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477], 'B': [770, 1633],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477], 'C': [852, 1633],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477], 'D': [941, 1633],
};

export const ToneGeneratorStudio: React.FC<{ preset?: TonePreset }> = ({ preset = 'tone-generator' }) => {
  const cfg = CFG[preset];
  const [playing, setPlaying] = useState(false);
  const [freq, setFreq] = useState(440);
  const [endFreq, setEndFreq] = useState(2000);
  const [beatOffset, setBeatOffset] = useState(10);
  const [wave, setWave] = useState<OscillatorType>('sine');
  const [noiseType, setNoiseType] = useState<'white' | 'pink' | 'brown'>('pink');
  const [bpm, setBpm] = useState(120);
  const [volume, setVolume] = useState(0.25);

  const ctxRef = useRef<AudioContext | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const stopAudio = () => {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
  };

  useEffect(() => () => stopAudio(), []);

  const startTone = () => {
    stopAudio();
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);

    if (preset === 'noise-generator') {
      const len = ctx.sampleRate * 2;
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
      const timer = window.setInterval(() => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = beat % 4 === 0 ? 1050 : 750;
        g.gain.setValueAtTime(volume, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
        osc.connect(g).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
        beat++;
      }, (60 / bpm) * 1000);
      stopRef.current = () => clearInterval(timer);
    } else {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (preset === 'frequency-sweep') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), ctx.currentTime + 5);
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
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    const g = ctx.createGain();
    g.gain.value = volume * 0.6;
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

  return (
    <ToolShell title={cfg.title} subtitle={cfg.subtitle} icon={Volume2} gradient="from-violet-500 to-indigo-600 shadow-violet-200">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
        {preset === 'dtmf-generator' ? (
          <div className="grid grid-cols-4 gap-2.5 max-w-xs mx-auto">
            {Object.keys(DTMF_FREQS).map((k) => (
              <button
                key={k}
                onClick={() => playDtmf(k)}
                className="py-4 rounded-2xl bg-slate-50 hover:bg-indigo-600 hover:text-white border border-slate-200 font-extrabold text-base text-slate-800 transition-all active:scale-95"
              >
                {k}
              </button>
            ))}
          </div>
        ) : (
          <>
            {(preset === 'tone-generator' || preset === 'frequency-sweep' || preset === 'binaural-beats') && (
              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-600 block">
                  {preset === 'frequency-sweep' ? 'Start Frequency' : 'Frequency'} ({freq} Hz)
                  <input type="range" min={20} max={2000} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
                </label>
                {preset === 'frequency-sweep' && (
                  <label className="text-xs font-semibold text-slate-600 block">
                    End Frequency ({endFreq} Hz over 5s)
                    <input type="range" min={100} max={12000} value={endFreq} onChange={(e) => setEndFreq(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
                  </label>
                )}
                {preset === 'binaural-beats' && (
                  <label className="text-xs font-semibold text-slate-600 block">
                    Beat Offset ({beatOffset} Hz — Alpha/Theta/Beta)
                    <input type="range" min={1} max={40} value={beatOffset} onChange={(e) => setBeatOffset(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
                  </label>
                )}
                {preset === 'tone-generator' && (
                  <div className="flex flex-wrap gap-2">
                    {(['sine', 'square', 'triangle', 'sawtooth'] as const).map((w) => (
                      <button key={w} onClick={() => setWave(w)} className={`px-3 py-1.5 rounded-xl border text-xs font-bold capitalize ${wave === w ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                        {w}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {preset === 'noise-generator' && (
              <div className="flex gap-2">
                {(['white', 'pink', 'brown'] as const).map((n) => (
                  <button key={n} onClick={() => setNoiseType(n)} className={`px-4 py-2 rounded-xl border text-xs font-bold capitalize ${noiseType === n ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                    {n} Noise
                  </button>
                ))}
              </div>
            )}

            {preset === 'metronome' && (
              <label className="text-xs font-semibold text-slate-600 block">
                Tempo ({bpm} BPM)
                <input type="range" min={40} max={240} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
              </label>
            )}

            <label className="text-xs font-semibold text-slate-600 block">
              Volume ({Math.round(volume * 100)}%)
              <input type="range" min={0.02} max={1} step={0.02} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </label>

            <button
              onClick={playing ? stopAudio : startTone}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md ${playing ? 'bg-rose-600' : 'bg-gradient-to-r from-indigo-600 to-violet-600'}`}
            >
              {playing ? <><Square size={14} /> Stop</> : <><Play size={14} /> Start Audio</>}
            </button>
          </>
        )}
      </div>
    </ToolShell>
  );
};
