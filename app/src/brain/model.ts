// NHR - Nahid Hasan Rayan
// model.ts: works out what a sentence means by comparing it with every example it has learned; runs on the phone with no signal

// NHR: the trained model as saved by tools/brain/train.py: a list of numbers for each word, and the learned examples
export interface SavedModel {
  dim: number;
  words: string;
  scale: number;
  data: string;
  // NHR: how much each word tells, 0 to 255
  tell: string;
  labels: string[];
  examples: string[];
}

// NHR: one possible meaning: how alike it is (0 to 1), how much of the sentence its examples cover, both together as rank, and the closest example
export interface Guess {
  id: string;
  score: number;
  cover: number;
  rank: number;
  like: string;
}

const SHORT: Record<string, string> = { s: "is", m: "am", re: "are", ll: "will", ve: "have", d: "would" };
const SAME: Record<string, string> = { caddy: "caddie", honour: "honor", colour: "color", practise: "practice", metres: "meters", metre: "meter", cannot: "can not", gonna: "going to", wanna: "want to", gotta: "have to", whats: "what is", hows: "how is", dont: "do not", cant: "can not", im: "i am", ive: "i have", birdy: "birdie" };

// NHR: plain lower-case words with short forms written out, so "what's" and "what is" are the same
export function normal(text: string): string[] {
  const t = text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\bcan('| )?t\b/g, "can not")
    .replace(/\bwon('| )?t\b/g, "will not")
    .replace(/\b(do|does|did|is|are|was|were|has|have|had|could|should|would)n('| )?t\b/g, "$1 not")
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .replace(/'/g, " ");
  return t.split(/\s+/).filter(Boolean).flatMap((w, i) => (i > 0 && SHORT[w] ? [SHORT[w]!] : (SAME[w] ?? w).split(" "))).slice(0, 40);
}

// NHR: a word without its common endings
export const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w);

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const at = new Uint8Array(128);
for (let i = 0; i < 64; i++) at[ABC.charCodeAt(i)] = i;
const sizeOf = (b64: string) => (b64.length / 4) * 3 - (b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0);

// NHR: bytes from base64 text, written out because the phone's engine has no quick built-in for it; a part at a time, so long text never holds up the screen
function fill(out: Uint8Array, b64: string, from: number, to: number): void {
  for (let i = from, k = (from / 4) * 3; i < to; i += 4) {
    const n = (at[b64.charCodeAt(i)]! << 18) | (at[b64.charCodeAt(i + 1)]! << 12) | (at[b64.charCodeAt(i + 2)]! << 6) | at[b64.charCodeAt(i + 3)]!;
    out[k++] = n >> 16;
    if (k < out.length) out[k++] = (n >> 8) & 255;
    if (k < out.length) out[k++] = n & 255;
  }
}

// NHR: all the bytes at once, for short text
export function bytes(b64: string): Uint8Array {
  const out = new Uint8Array(sizeOf(b64));
  fill(out, b64, 0, b64.length);
  return out;
}

// NHR: true when two words differ by one letter added, dropped, changed or swapped
export function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

const TELLS = 90;
const COVER_WEIGHT = 0.25;

// NHR: the understanding model
export class Understanding {
  private index = new Map<string, number>();
  private raw: Uint8Array;
  private v: Int8Array;
  private tell: Uint8Array;
  private own = new Set<string>();
  private label: number[] = [];
  private text: string[] = [];
  private bank = new Float32Array(0);
  private seen: Set<string>[] = [];
  private lately = new Map<string, Guess[]>();
  private steps: Generator<void, void> | null;

  // NHR: nothing heavy happens here; the work is done in short steps by build
  constructor(private m: SavedModel) {
    this.raw = new Uint8Array(sizeOf(m.data));
    this.v = new Int8Array(this.raw.buffer);
    this.tell = bytes(m.tell);
    this.steps = this.work();
  }

  // NHR: each pause is a place where the screen may go first: the word list, the numbers, then the examples
  private *work(): Generator<void, void> {
    const { m } = this;
    const words = m.words.split(" ");
    for (let i = 0; i < words.length; i++) {
      this.index.set(words[i]!, i);
      if (i % 400 === 399) yield;
    }
    for (let i = 0; i < m.data.length; i += 16_000) {
      fill(this.raw, m.data, i, Math.min(m.data.length, i + 16_000));
      yield;
    }
    m.labels.forEach(() => this.seen.push(new Set()));
    m.examples.forEach((l, c) => l.split(";").forEach((t) => (this.text.push(t), this.label.push(c))));
    this.bank = new Float32Array(this.text.length * m.dim);
    for (let i = 0; i < this.text.length; i++) {
      const ws = this.text[i]!.split(" ");
      this.bank.set(this.vector(ws), i * m.dim);
      for (const w of ws) if (this.tells(w)) {
        this.seen[this.label[i]!]!.add(stem(w));
        if (m.labels[this.label[i]!] !== "none" && !m.labels[this.label[i]!]!.startsWith("b:")) this.own.add(w);
      }
      if (i % 40 === 39) yield;
    }
  }

  // NHR: get ready for at most so many milliseconds; true when everything is ready
  build(ms = Infinity): boolean {
    const end = Date.now() + ms;
    while (this.steps) {
      if (this.steps.next().done) this.steps = null;
      else if (Date.now() >= end) return false;
    }
    return true;
  }

  // NHR: whether a word carries meaning, unlike "the" or "is"
  private tells(w: string): boolean {
    const i = this.index.get(w);
    return i === undefined || this.tell[i]! >= TELLS;
  }

  // NHR: known words only; a word one slip away from a golf word is taken as that word
  words(text: string): string[] {
    return normal(text).map((w) => {
      if (this.index.has(w) || w.length < 5) return w;
      for (const o of this.own) if (o.length >= 4 && o[0] === w[0] && oneSlip(w, o)) return o;
      return w;
    });
  }

  // NHR: a sentence as one list of numbers with length 1; sentences that mean the same point the same way
  vector(words: string[]): Float32Array {
    const { dim } = this.m;
    const x = new Float32Array(dim);
    for (const w of words) {
      const i = this.index.get(w);
      if (i !== undefined) for (let d = 0, o = i * dim; d < dim; d++) x[d]! += this.v[o + d]!;
    }
    let n = 0;
    for (let d = 0; d < dim; d++) n += x[d]! * x[d]!;
    n = Math.sqrt(n) || 1;
    for (let d = 0; d < dim; d++) x[d]! /= n;
    return x;
  }

  // NHR: the likeliest meanings, best first; each meaning is as good as its closest example
  guess(text: string, top = 3): Guess[] {
    this.build();
    const ws = this.words(text);
    if (!ws.length) return [];
    const key = ws.join(" ");
    const known = this.lately.get(key);
    if (known) return known.slice(0, top);
    const all = this.search(ws);
    if (this.lately.size > 24) this.lately.delete(this.lately.keys().next().value!);
    this.lately.set(key, all);
    return all.slice(0, top);
  }

  private search(ws: string[]): Guess[] {
    const { dim, labels } = this.m;
    const q = this.vector(ws);
    const best = new Float32Array(labels.length).fill(-1);
    const at = new Int32Array(labels.length);
    for (let i = 0, o = 0; i < this.text.length; i++, o += dim) {
      let s = 0;
      for (let d = 0; d < dim; d++) s += q[d]! * this.bank[o + d]!;
      const c = this.label[i]!;
      if (s > best[c]!) (best[c] = s), (at[c] = i);
    }
    return labels
      .map((id, c) => ({ id, c, score: best[c]! }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 30)
      .map(({ id, c, score }) => {
        const cover = this.cover(ws, this.seen[c]!);
        return { id, score, cover, rank: score + COVER_WEIGHT * cover, like: this.text[at[c]!]! };
      })
      .sort((a, b) => b.rank - a.rank)
      .slice(0, 6);
  }

  private cover(ws: string[], seen: Set<string>): number {
    const t = [...new Set(ws)].filter((w) => this.tells(w));
    return t.length ? t.filter((w) => seen.has(stem(w))).length / t.length : 0.5;
  }

  // NHR: how alike two sentences are, 0 to 1; used for what the golfer has taught. Telling words must match too
  alike(one: string, two: string): number {
    this.build();
    const a = this.words(one), b = this.words(two);
    const x = this.vector(a), y = this.vector(b);
    let dot = 0;
    for (let d = 0; d < x.length; d++) dot += x[d]! * y[d]!;
    const ta = new Set(a.filter((w) => this.tells(w)).map(stem)), tb = new Set(b.filter((w) => this.tells(w)).map(stem));
    const both = [...ta].filter((w) => tb.has(w)).length;
    const all = new Set([...ta, ...tb]).size;
    return Math.max(0, dot) * 0.5 + (all ? both / all : dot > 0.95 ? 1 : 0) * 0.5;
  }
}
