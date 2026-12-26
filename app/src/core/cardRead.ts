// NHR - Nahid Hasan Rayan
// cardRead.ts: reads handwritten scores from a photo of a paper scorecard, on the phone, with a small network of the app's own
import { bytes as bytesOf } from "../brain/model";

// NHR: a point on the photo, in pixels
export interface Pt {
  x: number;
  y: number;
}
// NHR: the corners of the score boxes: top left, top right, bottom right, bottom left
export type Quad = [Pt, Pt, Pt, Pt];
// NHR: a grey picture, one byte for each pixel
export interface Grey {
  w: number;
  h: number;
  px: Uint8Array;
}

// NHR: what one box says. sure: read with confidence; check: a best guess the golfer must confirm; blank: nothing written; unread: something is there that is not a score from 1 to 9
export interface Box {
  state: "sure" | "check" | "blank" | "unread";
  strokes: number | null;
  p: number;
  // NHR: the box as the app saw it, to show beside the number
  seen: Float32Array;
}

// NHR: the size of one box on the flattened card, the margin around it, and the size the network looks at
export const CELL = 44;
const EDGE = 10;
const SIZE = 32;
// NHR: below this the golfer is asked to check; chosen on made-up cards, not on real ones
export const SURE = 0.9;
const BLANK = 0;
const OTHER = 10;

// NHR: colour to grey
export function toGrey(rgba: Uint8Array, w: number, h: number): Grey {
  const px = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < px.length; i++, j += 4) px[i] = (rgba[j]! * 77 + rgba[j + 1]! * 150 + rgba[j + 2]! * 29) >> 8;
  return { w, h, px };
}

// NHR: true when the four corners make a usable shape: no crossed sides, and big enough to hold readable writing
export function quadOk(q: Quad, cols: number, rows: number): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i]!, b = q[(i + 1) % 4]!, c = q[(i + 2) % 4]!;
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (z === 0 || (sign && Math.sign(z) !== sign)) return false;
    sign = Math.sign(z);
  }
  const len = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  return sign > 0 && Math.min(len(q[0], q[1]), len(q[3], q[2])) >= cols * 12 && Math.min(len(q[0], q[3]), len(q[1], q[2])) >= rows * 12;
}

// NHR: the view from the unit square onto the photo, which undoes the slant of a photo taken from the side
export function project(q: Quad): (u: number, v: number) => Pt {
  const [a, b, c, d] = q;
  const dx1 = b.x - c.x, dx2 = d.x - c.x, sx = a.x - b.x + c.x - d.x;
  const dy1 = b.y - c.y, dy2 = d.y - c.y, sy = a.y - b.y + c.y - d.y;
  const det = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (sx * dy2 - dx2 * sy) / det, h = (dx1 * sy - sx * dy1) / det;
  const m = [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y] as const;
  return (u, v) => {
    const w = g * u + h * v + 1;
    return { x: (m[0] * u + m[1] * v + m[2]) / w, y: (m[3] * u + m[4] * v + m[5]) / w };
  };
}

function at(g: Grey, x: number, y: number): number {
  const cx = Math.max(0, Math.min(g.w - 1.001, x)), cy = Math.max(0, Math.min(g.h - 1.001, y));
  const i = Math.floor(cx), j = Math.floor(cy), fx = cx - i, fy = cy - j, o = j * g.w + i;
  return (g.px[o]! * (1 - fx) + g.px[o + 1]! * fx) * (1 - fy) + (g.px[o + g.w]! * (1 - fx) + g.px[o + g.w + 1]! * fx) * fy;
}

// NHR: the marked part of the card seen straight on, with a little around it, every box CELL pixels wide
export function flatten(g: Grey, q: Quad, cols: number, rows: number): Grey {
  const w = cols * CELL + 2 * EDGE, h = rows * CELL + 2 * EDGE;
  const px = new Uint8Array(w * h);
  const p = project(q);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sum = 0;
    for (const dy of [-0.25, 0.25]) for (const dx of [-0.25, 0.25]) {
      const s = p((x + dx - EDGE) / (cols * CELL), (y + dy - EDGE) / (rows * CELL));
      sum += at(g, s.x, s.y);
    }
    px[y * w + x] = sum / 4;
  }
  return { w, h, px };
}

// NHR: where the printed lines really are. Each is looked for near its even place, and must be dark along most of its length, so a tall digit is not taken for one
export function findLines(f: Grey, n: number, across: boolean): number[] {
  const long = across ? f.w : f.h, wide = across ? f.h : f.w;
  const v = (i: number, k: number) => f.px[across ? k * f.w + i : i * f.w + k]!;
  const near = Math.round(CELL * 0.2);
  const share = (i: number) => {
    if (i < 4 || i >= long - 4) return 0;
    let dark = 0;
    for (let k = EDGE; k < wide - EDGE; k++) if ((v(i - 4, k) + v(i + 4, k)) / 2 - v(i, k) > 9) dark++;
    return dark / (wide - 2 * EDGE);
  };
  return Array.from({ length: n + 1 }, (_, i) => {
    const even = EDGE + i * CELL;
    let best = even, top = 0.6;
    for (let d = -near; d <= near; d++) {
      const s = share(even + d) - Math.abs(d) * 0.01;
      if (s > top) (top = s), (best = even + d);
    }
    return best;
  });
}

// NHR: paper becomes 0 and ink up to 1, whatever the light; tools/card/cells.py does the same for training
export function clean(cell: Uint8Array): Float32Array {
  const s = Uint8Array.from(cell).sort();
  const paper = s[Math.floor(s.length * 0.8)]!, ink = s[Math.floor(s.length * 0.02)]!;
  const k = Math.max(45, paper - ink);
  return Float32Array.from(cell, (x) => Math.max(0, Math.min(1, (paper - x) / k)));
}

function cut(f: Grey, x0: number, x1: number, y0: number, y1: number): Uint8Array {
  const out = new Uint8Array(SIZE * SIZE);
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) out[j * SIZE + i] = at(f, x0 + (i * (x1 - x0)) / SIZE, y0 + (j * (y1 - y0)) / SIZE);
  return out;
}

// NHR: the trained network as stored: one byte for each weight and one scale for each layer
export interface CardModel {
  layers: { shape: number[]; scale: number; w: string; b: number[] }[];
}

// NHR: the small network: three rounds of looking for strokes, then two layers that decide
export class CardNet {
  private w: Int8Array[];
  constructor(private m: CardModel) {
    this.w = m.layers.map((l) => new Int8Array(bytesOf(l.w).buffer));
  }
  // NHR: how likely each answer is: empty, 1 to 9, or not a score
  read(cell: Float32Array): Float32Array {
    let x = cell, size = SIZE, depth = 1;
    for (let k = 0; k < 3; k++) {
      const { shape, scale, b } = this.m.layers[k]!;
      const w = this.w[k]!, outs = shape[0]!, half = size / 2;
      const y = new Float32Array(outs * half * half);
      const sheet = new Float32Array(size * size);
      for (let o = 0; o < outs; o++) {
        sheet.fill(b[o]!);
        for (let d = 0; d < depth; d++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
          const q = w[((o * depth + d) * 3 + r) * 3 + c]! * scale;
          if (!q) continue;
          for (let j = Math.max(0, 1 - r); j < Math.min(size, size + 1 - r); j++) {
            const from = d * size * size + (j + r - 1) * size - 1 + c, to = j * size;
            for (let i = Math.max(0, 1 - c), end = Math.min(size, size + 1 - c); i < end; i++) sheet[to + i]! += q * x[from + i]!;
          }
        }
        for (let j = 0; j < half; j++) for (let i = 0; i < half; i++) {
          const s = 2 * j * size + 2 * i;
          y[(o * half + j) * half + i] = Math.max(0, sheet[s]!, sheet[s + 1]!, sheet[s + size]!, sheet[s + size + 1]!);
        }
      }
      (x = y), (size = half), (depth = outs);
    }
    for (let k = 3; k < 5; k++) {
      const { shape, scale, b } = this.m.layers[k]!;
      const w = this.w[k]!, ins = shape[1]!;
      const y = Float32Array.from(b);
      for (let o = 0; o < y.length; o++) {
        let s = 0;
        for (let i = 0; i < ins; i++) s += w[o * ins + i]! * x[i]!;
        y[o] = y[o]! + s * scale;
        if (k === 3) y[o] = Math.max(0, y[o]!);
      }
      x = y;
    }
    const top = Math.max(...x);
    const e = x.map((v) => Math.exp(v - top));
    const sum = e.reduce((a, v) => a + v, 0);
    return e.map((v) => v / sum);
  }
}

// NHR: a score so far from par that a misread digit is likelier than the score
export const unlikely = (strokes: number, par: number): boolean => strokes === 1 || strokes <= par - 3 || strokes >= par + 5;

// NHR: every box of the marked part, row by row as they lie on the photo
export function readBoxes(g: Grey, q: Quad, cols: number, rows: number, net: CardNet): Box[][] {
  const f = flatten(g, q, cols, rows);
  const xs = findLines(f, cols, true), ys = findLines(f, rows, false);
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const seen = clean(cut(f, xs[c]!, xs[c + 1]!, ys[r]!, ys[r + 1]!));
    const p = net.read(seen);
    let best = 0;
    for (let k = 1; k < p.length; k++) if (p[k]! > p[best]!) best = k;
    const sure = p[best]! >= SURE;
    if (best === BLANK && sure) return { state: "blank", strokes: null, p: p[best]!, seen };
    if (best === OTHER || best === BLANK) return { state: "unread", strokes: null, p: p[best]!, seen };
    return { state: sure ? "sure" : "check", strokes: best, p: p[best]!, seen };
  }));
}

// NHR: one line of the review: who, which hole, and what was read; a score the golfer has not looked at cannot be saved
export interface Found {
  playerId: string;
  hole: number;
  par: number;
  strokes: number | null;
  look: boolean;
  seen: Float32Array;
}

// NHR: boxes to holes and players; cards run across the page or down it
export function toFound(boxes: Box[][], holes: { n: number; par: number }[], players: string[], down: boolean): Found[] {
  return players.flatMap((playerId, i) => holes.map(({ n, par }, k) => {
    const b = down ? boxes[k]![i]! : boxes[i]![k]!;
    const look = b.state === "check" || b.state === "unread" || (b.strokes !== null && unlikely(b.strokes, par));
    return { playerId, hole: n, par, strokes: b.strokes, look, seen: b.seen };
  }));
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n >>> 0;
});
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

// NHR: a box as a tiny picture the screen can show, written plainly and without compression
export function picture(seen: Float32Array): string {
  const raw: number[] = [];
  for (let j = 0; j < SIZE; j++) {
    raw.push(0);
    for (let i = 0; i < SIZE; i++) raw.push(255 - Math.round(seen[j * SIZE + i]! * 225));
  }
  let a = 1, b = 0;
  for (const x of raw) (a = (a + x) % 65521), (b = (b + a) % 65521);
  const be = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const part = (name: string, body: number[]) => {
    const all = [...name].map((c) => c.charCodeAt(0)).concat(body);
    let crc = 0xffffffff;
    for (const x of all) crc = CRC[(crc ^ x) & 255]! ^ (crc >>> 8);
    return [...be(body.length), ...all, ...be((crc ^ 0xffffffff) >>> 0)];
  };
  const n = raw.length;
  const bytes = [137, 80, 78, 71, 13, 10, 26, 10, ...part("IHDR", [...be(SIZE), ...be(SIZE), 8, 0, 0, 0, 0]), ...part("IDAT", [120, 1, 1, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255, ...raw, ...be(((b << 16) | a) >>> 0)]), ...part("IEND", [])];
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [x, y, z] = [bytes[i]!, bytes[i + 1], bytes[i + 2]];
    out += ABC[x >> 2]! + ABC[((x & 3) << 4) | ((y ?? 0) >> 4)]! + (y === undefined ? "=" : ABC[((y & 15) << 2) | ((z ?? 0) >> 6)]!) + (z === undefined ? "=" : ABC[z & 63]!);
  }
  return `data:image/png;base64,${out}`;
}
