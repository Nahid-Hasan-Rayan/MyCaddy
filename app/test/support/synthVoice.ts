// NHR - Nahid Hasan Rayan
// synthVoice.ts: synthetic voices for testing voice ID: a pulse source through vowel resonances (source-filter model)
// NHR: each test speaker has their own pitch and vocal tract length; this is a lab stand-in, not real speech

// NHR: a synthetic speaker
export interface SynthSpeaker {
  name: string;
  f0: number;
  tract: number;
  breath: number;
}

// NHR: formant frequencies of a few vowels for an average adult tract (Hz)
const VOWELS: [number, number, number][] = [
  [730, 1090, 2440],
  [270, 2290, 3010],
  [300, 870, 2240],
  [530, 1840, 2480],
  [570, 840, 2410],
  [440, 1020, 2240],
  [660, 1720, 2410],
];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// NHR: two-pole resonator, applied in place
function resonate(x: Float32Array, f: number, bw: number, rate: number) {
  const r = Math.exp((-Math.PI * bw) / rate);
  const a1 = 2 * r * Math.cos((2 * Math.PI * f) / rate);
  const a2 = -r * r;
  const g = 1 - r;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = g * x[i]! + a1 * y1 + a2 * y2;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
}

// NHR: one utterance: syllables of random vowels; style changes speed and loudness, noise is added at the given SNR
export function utter(sp: SynthSpeaker, seed: number, style: "normal" | "fast" | "slow" | "loud" | "free" = "normal", snrDb = 30, rate = 16000): Float32Array {
  const r = rng(seed);
  const syll = style === "fast" ? 0.13 : style === "slow" ? 0.3 : 0.19;
  const n = 9 + Math.floor(r() * 5);
  const gain = style === "loud" ? 0.9 : 0.35;
  const parts: Float32Array[] = [];
  for (let s = 0; s < n; s++) {
    const len = Math.floor(rate * syll * (0.8 + 0.4 * r()));
    const src = new Float32Array(len);
    let phase = 0;
    const f0 = sp.f0 * (1 + (style === "loud" ? 0.12 : 0) + 0.06 * Math.sin(s + r()));
    for (let i = 0; i < len; i++) {
      const jitter = 1 + 0.01 * (r() - 0.5);
      phase += (f0 * jitter) / rate;
      if (phase >= 1) phase -= 1;
      // NHR: a glottal-like pulse: quick rise, slower fall, plus a little breath noise
      src[i] = (phase < 0.4 ? Math.sin((Math.PI * phase) / 0.4) : 0) - 0.25 + sp.breath * (r() - 0.5);
    }
    const v = VOWELS[Math.floor(r() * VOWELS.length)]!;
    const out = new Float32Array(len);
    for (let k = 0; k < 3; k++) {
      const band = src.slice();
      resonate(band, v[k]! / sp.tract, 60 + 40 * k, rate);
      resonate(band, v[k]! / sp.tract, 60 + 40 * k, rate);
      for (let i = 0; i < len; i++) out[i] += band[i]! * (k === 0 ? 1 : k === 1 ? 0.6 : 0.3);
    }
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]!));
    const env = (i: number) => Math.min(1, i / (0.02 * rate), (len - i) / (0.03 * rate));
    for (let i = 0; i < len; i++) out[i] = (out[i]! / (peak || 1)) * gain * env(i);
    parts.push(out);
    parts.push(new Float32Array(Math.floor(rate * (style === "fast" ? 0.03 : 0.07) * r())));
  }
  const lead = new Float32Array(Math.floor(rate * 0.3));
  const total = lead.length * 2 + parts.reduce((a, p) => a + p.length, 0);
  const y = new Float32Array(total);
  let o = lead.length;
  for (const p of parts) {
    y.set(p, o);
    o += p.length;
  }
  let pow = 0;
  for (let i = 0; i < y.length; i++) pow += y[i]! * y[i]!;
  pow /= y.length;
  const noise = Math.sqrt(pow / 10 ** (snrDb / 10)) * Math.sqrt(3);
  for (let i = 0; i < y.length; i++) y[i] = Math.max(-1, Math.min(1, y[i]! + noise * (2 * r() - 1)));
  return y;
}

// NHR: test speakers spread across pitch and tract length, like a mixed group of adults
export const SPEAKERS: SynthSpeaker[] = [
  { name: "Low", f0: 105, tract: 1.12, breath: 0.05 },
  { name: "Mid", f0: 135, tract: 1.0, breath: 0.08 },
  { name: "High", f0: 205, tract: 0.86, breath: 0.1 },
  { name: "Higher", f0: 240, tract: 0.8, breath: 0.12 },
];
// NHR: a voice that is never enrolled
export const STRANGER: SynthSpeaker = { name: "Stranger", f0: 170, tract: 0.93, breath: 0.2 };
