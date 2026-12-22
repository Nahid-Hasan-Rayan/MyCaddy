// NHR - Nahid Hasan Rayan
// voiceprint.ts: on-device voice ID: sound in, a small voice model out; no audio is kept and nothing leaves the phone
// NHR: classic method: MFCC features, a diagonal Gaussian mixture per golfer, pitch as a second cue,
// NHR: and a broad background model so a voice that matches nobody is reported as unknown

// NHR: the rate the recogniser saves at on Android; other rates are accepted and handled
export const RATE = 16000;
// NHR: frame length in milliseconds
export const FRAME_MS = 25;
// NHR: frame step
export const HOP_MS = 10;
// NHR: transform size
export const N_FFT = 512;
// NHR: mel filters
export const N_MEL = 26;
// NHR: cepstral coefficients kept, after dropping the first
export const N_CEP = 12;
// NHR: gaussians per golfer; small, because enrolment gives only about 15 seconds of speech
export const MIXTURES = 8;
// NHR: weight of the pitch cue against the spectral score
export const PITCH_WEIGHT = 1;
// NHR: a clip that fits its best match this much worse than that golfer's own enrolment is treated as a stranger;
// NHR: set on synthetic voices, and to be checked on real golfers with the evaluation in the app
export const FIT_REJECT = -7;

// NHR: decoded sound: mono samples between -1 and 1
export interface Sound {
  rate: number;
  samples: Float32Array;
}

// NHR: read a WAV file: 16-bit PCM or 32-bit float, mono or stereo (mixed down)
export function parseWav(bytes: Uint8Array): Sound {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o: number) => String.fromCharCode(bytes[o]!, bytes[o + 1]!, bytes[o + 2]!, bytes[o + 3]!);
  if (bytes.length < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("not a WAV file");
  let o = 12;
  let fmt: { format: number; channels: number; rate: number; bits: number } | null = null;
  while (o + 8 <= bytes.length) {
    const id = tag(o);
    const size = v.getUint32(o + 4, true);
    const body = o + 8;
    if (id === "fmt ") fmt = { format: v.getUint16(body, true), channels: v.getUint16(body + 2, true), rate: v.getUint32(body + 4, true), bits: v.getUint16(body + 14, true) };
    if (id === "data") {
      if (!fmt) throw new Error("WAV data before format");
      const end = Math.min(bytes.length, body + size);
      const step = (fmt.bits / 8) * fmt.channels;
      const n = Math.floor((end - body) / step);
      const out = new Float32Array(n);
      const float = fmt.format === 3 || (fmt.format === 0xfffe && fmt.bits === 32);
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let c = 0; c < fmt.channels; c++) {
          const at = body + i * step + c * (fmt.bits / 8);
          sum += float ? v.getFloat32(at, true) : fmt.bits === 16 ? v.getInt16(at, true) / 32768 : (v.getUint8(at) - 128) / 128;
        }
        out[i] = sum / fmt.channels;
      }
      return { rate: fmt.rate, samples: out };
    }
    o = body + size + (size % 2);
  }
  throw new Error("WAV has no data");
}

// NHR: write 16-bit mono WAV; used by tests and the evaluation tool
export function toWav(s: Sound): Uint8Array {
  const n = s.samples.length;
  const out = new Uint8Array(44 + n * 2);
  const v = new DataView(out.buffer);
  const put = (o: number, t: string) => { for (let i = 0; i < 4; i++) out[o + i] = t.charCodeAt(i); };
  put(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); put(8, "WAVE");
  put(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, s.rate, true); v.setUint32(28, s.rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  put(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(s.samples[i]! * 32767))), true);
  return out;
}

// NHR: in-place radix-2 FFT of a real frame; returns the power spectrum up to half the frame
export function powerSpectrum(frame: Float32Array, nfft = N_FFT): Float32Array {
  const re = new Float64Array(nfft);
  const im = new Float64Array(nfft);
  re.set(frame.subarray(0, Math.min(frame.length, nfft)));
  for (let i = 1, j = 0; i < nfft; i++) {
    let bit = nfft >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let len = 2; len <= nfft; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < nfft; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b]! * cr - im[b]! * ci;
        const ti = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - tr;
        im[b] = im[a]! - ti;
        re[a] = re[a]! + tr;
        im[a] = im[a]! + ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
  const out = new Float32Array(nfft / 2 + 1);
  for (let k = 0; k <= nfft / 2; k++) out[k] = (re[k]! * re[k]! + im[k]! * im[k]!) / nfft;
  return out;
}

const hz2mel = (f: number) => 2595 * Math.log10(1 + f / 700);
const mel2hz = (m: number) => 700 * (10 ** (m / 2595) - 1);

// NHR: triangular mel filters, the usual 26 between 100 Hz and just under half the sample rate
export function melFilters(rate: number, nfft = N_FFT, nmel = N_MEL, lo = 100, hi = Math.min(7600, rate / 2 - 100)): Float32Array[] {
  const pts = Array.from({ length: nmel + 2 }, (_, i) => mel2hz(hz2mel(lo) + ((hz2mel(hi) - hz2mel(lo)) * i) / (nmel + 1)));
  const bin = pts.map((f) => Math.floor(((nfft + 1) * f) / rate));
  return Array.from({ length: nmel }, (_, m) => {
    const f = new Float32Array(nfft / 2 + 1);
    for (let k = bin[m]!; k < bin[m + 1]!; k++) f[k] = (k - bin[m]!) / Math.max(1, bin[m + 1]! - bin[m]!);
    for (let k = bin[m + 1]!; k < bin[m + 2]!; k++) f[k] = (bin[m + 2]! - k) / Math.max(1, bin[m + 2]! - bin[m + 1]!);
    return f;
  });
}

// NHR: orthonormal DCT-II of the log mel energies; coefficient 0 is dropped later, it is mostly loudness
export function dct(x: Float64Array, n: number): Float64Array {
  const N = x.length;
  const out = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    let s = 0;
    for (let i = 0; i < N; i++) s += x[i]! * Math.cos((Math.PI * k * (2 * i + 1)) / (2 * N));
    out[k] = s * Math.sqrt((k === 0 ? 1 : 2) / N);
  }
  return out;
}

// NHR: features of one recording, plus the quality numbers used to accept or redo an enrolment take
export interface VoiceFeatures {
  frames: number[][];
  f0: number[];
  voicedSeconds: number;
  snrDb: number;
  clipped: number;
  levelDb: number;
}

// NHR: pitch of one frame by normalised autocorrelation, 60 to 400 Hz; null when unvoiced
// NHR: centre clipping removes most of the vowel resonance first, and an octave check stops half-pitch answers
export function framePitch(x: Float32Array, rate: number): number | null {
  const minLag = Math.floor(rate / 400);
  const maxLag = Math.min(x.length - 2, Math.floor(rate / 60));
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]!));
  if (peak < 1e-3) return null;
  const cl = 0.3 * peak;
  const y = Float32Array.from(x, (v) => (v > cl ? v - cl : v < -cl ? v + cl : 0));
  const r = new Float64Array(maxLag + 2);
  let best = 0;
  let lag = 0;
  for (let L = minLag; L <= maxLag; L++) {
    let s = 0;
    let e1 = 0;
    let e2 = 0;
    for (let i = 0; i + L < y.length; i++) {
      s += y[i]! * y[i + L]!;
      e1 += y[i]! * y[i]!;
      e2 += y[i + L]! * y[i + L]!;
    }
    r[L] = s / Math.sqrt(e1 * e2 + 1e-12);
    if (r[L]! > best) {
      best = r[L]!;
      lag = L;
    }
  }
  if (best < 0.45 || !lag) return null;
  for (;;) {
    const half = Math.round(lag / 2);
    if (half < minLag) break;
    let hb = 0;
    let hl = half;
    for (let L = Math.max(minLag, half - 2); L <= Math.min(maxLag, half + 2); L++) if (r[L]! > hb) (hb = r[L]!), (hl = L);
    if (hb >= 0.85 * best) lag = hl;
    else break;
  }
  return rate / lag;
}

// NHR: the same sound with steady background noise added, for enrolment that copes with a windy course
export function withNoise(s: Sound, snrDb: number, seed = 1): Sound {
  let pow = 0;
  for (let i = 0; i < s.samples.length; i++) pow += s.samples[i]! * s.samples[i]!;
  pow /= Math.max(1, s.samples.length);
  const amp = Math.sqrt((pow / 10 ** (snrDb / 10)) * 3);
  let a = seed >>> 0;
  const out = new Float32Array(s.samples.length);
  for (let i = 0; i < out.length; i++) {
    a = (a * 1664525 + 1013904223) >>> 0;
    out[i] = Math.max(-1, Math.min(1, s.samples[i]! + amp * (2 * (a / 4294967296) - 1)));
  }
  return { rate: s.rate, samples: out };
}

// NHR: cepstra and loudness of every frame, before any speech gating
function analyse(s: Sound): { c: Float64Array; db: number; f0: number | null }[] {
  const rate = s.rate;
  const win = Math.round((rate * FRAME_MS) / 1000);
  const hop = Math.round((rate * HOP_MS) / 1000);
  const nfft = win <= 512 ? 512 : 1024;
  const fb = melFilters(rate, nfft);
  const ham = Float32Array.from({ length: win }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (win - 1)));
  const x = s.samples;
  const raw: { c: Float64Array; db: number; f0: number | null }[] = [];
  const buf = new Float32Array(win);
  for (let start = 0; start + win <= x.length; start += hop) {
    let e = 0;
    for (let i = 0; i < win; i++) {
      const pre = x[start + i]! - (start + i > 0 ? 0.97 * x[start + i - 1]! : 0);
      buf[i] = pre * ham[i]!;
      e += x[start + i]! * x[start + i]!;
    }
    const db = 10 * Math.log10(e / win + 1e-12);
    const ps = powerSpectrum(buf, nfft);
    const mel = new Float64Array(fb.length);
    for (let m = 0; m < fb.length; m++) {
      let acc = 0;
      const f = fb[m]!;
      for (let k = 0; k < f.length; k++) acc += f[k]! * ps[k]!;
      mel[m] = Math.log(acc + 1e-10);
    }
    raw.push({ c: dct(mel, N_CEP + 1), db, f0: null });
  }
  return raw;
}

// NHR: plain MFCCs, coefficients 0 to 12, one row per frame; the tests check these against a reference library
export function rawCepstra(s: Sound): number[][] {
  return analyse(s).map((r) => Array.from(r.c));
}

// NHR: MFCC frames of the voiced parts, with deltas, mean-normalised per recording to cancel the microphone
export function features(s: Sound): VoiceFeatures {
  const rate = s.rate;
  const win = Math.round((rate * FRAME_MS) / 1000);
  const hop = Math.round((rate * HOP_MS) / 1000);
  const x = s.samples;
  let clip = 0;
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]!) > 0.985) clip++;
  const raw = analyse(s);
  if (!raw.length) return { frames: [], f0: [], voicedSeconds: 0, snrDb: 0, clipped: 0, levelDb: -120 };
  const dbs = raw.map((r) => r.db).sort((a, b) => a - b);
  const floor = dbs[Math.floor(dbs.length * 0.1)]!;
  const peak = dbs[Math.floor(dbs.length * 0.98)]!;
  // NHR: keep the louder half of the range in a noisy clip, everything above the floor in a clean one
  const gate = Math.max(peak - 30, floor + 6, floor + 0.45 * (peak - floor));
  const keep = raw.map((r) => r.db >= gate);
  // NHR: pitch only on kept frames, on the plain signal
  const f0: number[] = [];
  raw.forEach((r, i) => {
    if (!keep[i]) return;
    const p = framePitch(x.subarray(i * hop, i * hop + win), rate);
    r.f0 = p;
    if (p) f0.push(p);
  });
  const ceps = raw.map((r) => Array.from(r.c.subarray(1, N_CEP + 1)));
  const d = (i: number) => {
    const a = ceps[Math.max(0, i - 2)]!;
    const b = ceps[Math.max(0, i - 1)]!;
    const c = ceps[Math.min(ceps.length - 1, i + 1)]!;
    const e = ceps[Math.min(ceps.length - 1, i + 2)]!;
    return a.map((_, k) => (2 * (e[k]! - a[k]!) + (c[k]! - b[k]!)) / 10);
  };
  const kept = ceps.map((c, i) => (keep[i] ? [...c, ...d(i)] : null)).filter((z): z is number[] => !!z);
  if (kept.length) {
    const mean = kept[0]!.map((_, k) => kept.reduce((s2, f) => s2 + f[k]!, 0) / kept.length);
    for (const f of kept) for (let k = 0; k < N_CEP; k++) f[k] = f[k]! - mean[k]!;
  }
  return { frames: kept, f0, voicedSeconds: (kept.length * HOP_MS) / 1000, snrDb: peak - floor, clipped: clip / x.length, levelDb: peak };
}

// NHR: one golfer's voice model: a small diagonal Gaussian mixture and their typical pitch
export interface VoiceModel {
  version: 1;
  weights: number[];
  means: number[][];
  vars: number[][];
  logF0: number;
  logF0Sd: number;
  frames: number;
  // NHR: how well the model fits its own enrolment speech; a new clip far below this is someone else
  selfScore?: number;
}

const LOG2PI = Math.log(2 * Math.PI);
const VAR_FLOOR = 1e-3;

function logGauss(x: number[], mean: number[], vars: number[]): number {
  let s = 0;
  for (let k = 0; k < x.length; k++) {
    const d = x[k]! - mean[k]!;
    s += (d * d) / vars[k]! + Math.log(vars[k]!);
  }
  return -0.5 * (s + x.length * LOG2PI);
}

function logSumExp(a: number[]): number {
  const m = Math.max(...a);
  if (!Number.isFinite(m)) return m;
  return m + Math.log(a.reduce((s, v) => s + Math.exp(v - m), 0));
}

// NHR: pseudo-random but repeatable, so the same takes always give the same model
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

// NHR: fit the mixture by k-means++ start and a few EM rounds; variances are floored so few frames cannot collapse it
export function fitMixture(frames: number[][], k = MIXTURES, iters = 12, seed = 1): Pick<VoiceModel, "weights" | "means" | "vars"> {
  const D = frames[0]!.length;
  const r = rng(seed);
  const K = Math.max(1, Math.min(k, Math.floor(frames.length / 20)));
  const gmean = Array.from({ length: D }, (_, j) => frames.reduce((s, f) => s + f[j]!, 0) / frames.length);
  const gvar = Array.from({ length: D }, (_, j) => Math.max(VAR_FLOOR, frames.reduce((s, f) => s + (f[j]! - gmean[j]!) ** 2, 0) / frames.length));
  const means: number[][] = [frames[Math.floor(r() * frames.length)]!.slice()];
  while (means.length < K) {
    const d2 = frames.map((f) => Math.min(...means.map((m) => f.reduce((s, v, j) => s + (v - m[j]!) ** 2 / gvar[j]!, 0))));
    const tot = d2.reduce((a, b) => a + b, 0);
    let pick = r() * tot;
    let i = 0;
    while (i < d2.length - 1 && pick > d2[i]!) pick -= d2[i++]!;
    means.push(frames[i]!.slice());
  }
  let vars = means.map(() => gvar.slice());
  let weights = means.map(() => 1 / K);
  for (let it = 0; it < iters; it++) {
    const Nk = new Array(K).fill(0);
    const S1 = means.map(() => new Array(D).fill(0));
    const S2 = means.map(() => new Array(D).fill(0));
    for (const f of frames) {
      const lp = means.map((m, c) => Math.log(weights[c]!) + logGauss(f, m, vars[c]!));
      const z = logSumExp(lp);
      for (let c = 0; c < K; c++) {
        const g = Math.exp(lp[c]! - z);
        if (g < 1e-8) continue;
        Nk[c] += g;
        for (let j = 0; j < D; j++) {
          S1[c]![j] += g * f[j]!;
          S2[c]![j] += g * f[j]! * f[j]!;
        }
      }
    }
    for (let c = 0; c < K; c++) {
      if (Nk[c] < 2) {
        means[c] = frames[Math.floor(r() * frames.length)]!.slice();
        vars[c] = gvar.slice();
        Nk[c] = 1;
        continue;
      }
      means[c] = S1[c]!.map((s) => s / Nk[c]);
      vars[c] = S2[c]!.map((s, j) => Math.max(VAR_FLOOR, 0.1 * gvar[j]!, s / Nk[c] - means[c]![j]! ** 2));
    }
    const tot = Nk.reduce((a, b) => a + b, 0);
    weights = Nk.map((n) => n / tot);
  }
  vars = vars.map((v) => v.map((x) => Math.max(VAR_FLOOR, x)));
  return { weights, means, vars };
}

// NHR: train one golfer's model from their enrolment takes
export function train(takes: VoiceFeatures[], seed = 1, clean: VoiceFeatures[] = takes): VoiceModel {
  const frames = takes.flatMap((t) => t.frames);
  if (frames.length < 60) throw new Error("not enough speech to learn a voice");
  const lf = takes.flatMap((t) => t.f0).map(Math.log);
  const m = lf.length ? lf.reduce((a, b) => a + b, 0) / lf.length : Math.log(150);
  const sd = lf.length > 1 ? Math.sqrt(lf.reduce((a, b) => a + (b - m) ** 2, 0) / (lf.length - 1)) : 0.3;
  const mix = fitMixture(frames, MIXTURES, 12, seed);
  return { version: 1, ...mix, logF0: m, logF0Sd: Math.max(0.08, sd), frames: frames.length, selfScore: frameScore(mix, clean.flatMap((t) => t.frames)) };
}

// NHR: learn from each take as recorded and with two levels of added noise (multi-condition training)
export function enrolFeatures(takes: Sound[]): VoiceFeatures[] {
  return takes.flatMap((t, i) => [features(t), features(withNoise(t, 20, 11 + i)), features(withNoise(t, 12, 23 + i))]);
}

// NHR: average log likelihood per frame under a model
export function frameScore(m: Pick<VoiceModel, "weights" | "means" | "vars">, frames: number[][]): number {
  if (!frames.length) return -Infinity;
  let s = 0;
  for (const f of frames) s += logSumExp(m.means.map((mu, c) => Math.log(m.weights[c]!) + logGauss(f, mu, m.vars[c]!)));
  return s / frames.length;
}

// NHR: a broad model of "anyone", built from all enrolled golfers with wider spread; beats a golfer only for a stranger
export function background(models: VoiceModel[]): Pick<VoiceModel, "weights" | "means" | "vars"> {
  const D = models[0]!.means[0]!.length;
  const mean = new Array(D).fill(0);
  const v = new Array(D).fill(0);
  let W = 0;
  for (const m of models) m.means.forEach((mu, c) => {
    const w = m.weights[c]! / models.length;
    W += w;
    for (let j = 0; j < D; j++) mean[j] += w * mu[j]!;
  });
  for (let j = 0; j < D; j++) mean[j] /= W;
  for (const m of models) m.means.forEach((mu, c) => {
    const w = m.weights[c]! / models.length;
    for (let j = 0; j < D; j++) v[j] += w * (m.vars[c]![j]! + (mu[j]! - mean[j]!) ** 2);
  });
  return { weights: [1], means: [mean], vars: [v.map((x) => Math.max(VAR_FLOOR, (x / W) * 1.6))] };
}

// NHR: an enrolled golfer
export interface VoiceProfile {
  playerName: string;
  createdAt: number;
  takes: number;
  model: VoiceModel;
}

// NHR: who spoke: each golfer's share of belief, plus "unknown"; confidence is the best golfer's share
export interface Match {
  name: string | null;
  confidence: number;
  shares: { name: string; share: number }[];
  unknown: number;
  frames: number;
  fit?: number;
  pitchZ?: number;
}

// NHR: compare one utterance with every enrolled golfer; short or quiet clips give low confidence, never a guess
export function identify(profiles: VoiceProfile[], f: VoiceFeatures): Match {
  const n = f.frames.length;
  if (!profiles.length || n < 25) return { name: null, confidence: 0, shares: profiles.map((p) => ({ name: p.playerName, share: 0 })), unknown: 1, frames: n };
  const bg = background(profiles.map((p) => p.model));
  const lf = f.f0.length >= 5 ? median(f.f0.map(Math.log)) : null;
  const pitch = (m: VoiceModel) => (lf === null ? 0 : -0.5 * ((lf - m.logF0) / m.logF0Sd) ** 2 - Math.log(m.logF0Sd));
  const bgPitch = lf === null ? 0 : -0.5 * ((lf - Math.log(150)) / 0.45) ** 2 - Math.log(0.45);
  const spectral = profiles.map((p) => frameScore(p.model, f.frames));
  const scores = spectral.map((x, i) => x + PITCH_WEIGHT * pitch(profiles[i]!.model));
  const bgScore = frameScore(bg, f.frames) + PITCH_WEIGHT * bgPitch;
  // NHR: frames next to each other are not independent, so the evidence is tempered by the clip length
  const T = Math.min(6, 1 + n / 80);
  const all = [...scores, bgScore].map((x) => x * T);
  const z = logSumExp(all);
  const share = all.map((x) => Math.exp(x - z));
  const shares = profiles.map((p, i) => ({ name: p.playerName, share: share[i]! })).sort((a, b) => b.share - a.share);
  const top = shares[0]!;
  const bi = profiles.findIndex((p) => p.playerName === top.name);
  const fit = profiles[bi]!.model.selfScore === undefined ? 0 : spectral[bi]! - profiles[bi]!.model.selfScore!;
  const pz = lf === null ? 0 : Math.abs(lf - profiles[bi]!.model.logF0) / profiles[bi]!.model.logF0Sd;
  const stranger = fit < FIT_REJECT || top.share <= share[share.length - 1]!;
  return { name: stranger ? null : top.name, confidence: stranger ? Math.min(top.share, 0.3) : top.share, shares, unknown: stranger ? Math.max(share[share.length - 1]!, 0.7) : share[share.length - 1]!, frames: n, fit, pitchZ: pz };
}

function median(a: number[]): number {
  const s = [...a].sort((x, y) => x - y);
  return s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2;
}

// NHR: plain-language problems with an enrolment take, or null when it is good enough
export function takeProblem(f: VoiceFeatures, style: "normal" | "fast" | "slow" | "loud" | "free"): string | null {
  if (f.voicedSeconds < (style === "fast" ? 0.8 : 1.2)) return "Too short or too quiet. Hold the phone a hand's width away and read the whole sentence.";
  if (f.snrDb < 12) return "Too much background noise. Move somewhere quieter and try again.";
  if (f.clipped > 0.03) return "Too loud for the microphone. Speak up, but move the phone a little further away.";
  return null;
}

// NHR: the sentences read at enrolment: different sounds, golf words and the numbers used for scores
export const ENROL_TAKES: { style: "normal" | "fast" | "slow" | "loud" | "free"; how: string; text: string }[] = [
  { style: "normal", how: "In your normal voice", text: "I hit a seven iron to the middle of the green and made a four." },
  { style: "fast", how: "A little faster than usual", text: "Driver off the tee, then a wedge, two putts, that is a bogey five." },
  { style: "slow", how: "Slowly and clearly", text: "How far is it to the front of the green on hole nine?" },
  { style: "loud", how: "Louder, as if across the fairway", text: "Fore! Watch the water on the right, the wind is blowing hard." },
  { style: "free", how: "In your own words", text: "Say your name and your favourite club, then count from one to six." },
];

// NHR: how a model is kept: numbers only, rounded, so the stored record stays small
export function compact(m: VoiceModel): VoiceModel {
  const r = (x: number) => Math.round(x * 1e4) / 1e4;
  return { ...m, weights: m.weights.map(r), means: m.means.map((a) => a.map(r)), vars: m.vars.map((a) => a.map(r)), logF0: r(m.logF0), logF0Sd: r(m.logF0Sd), ...(m.selfScore === undefined ? {} : { selfScore: r(m.selfScore) }) };
}
