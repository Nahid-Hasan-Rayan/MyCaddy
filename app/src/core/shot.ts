// NHR - Nahid Hasan Rayan
// shot.ts: the caddy's call: tries each club at each sensible aim on the hole map and picks the one that should finish the hole in the fewest strokes
import { centroidOf, fromMeters, haversine, toMeters, type LatLng } from "../engine";
import type { PackHole } from "./course";
import type { ClubModel } from "./twin";

type XY = { x: number; y: number };
// NHR: what the ball may finish on
export type Lie = "green" | "fairway" | "rough" | "trees" | "bunker" | "water" | "ob";

// NHR: proposals, not measured values: strokes a lie adds, and how wide the short grass and the playable ground are, in metres from the hole's centre line
export const LIE_COST: Record<Exclude<Lie, "green">, number> = { fairway: 0, rough: 0.25, trees: 0.8, bunker: 0.5, water: 1.25, ob: 2 };
// NHR: half the width of the fairway
export const FAIRWAY_M = 16;
// NHR: beyond this from the centre line, trees or worse
export const ROUGH_M = 34;
// NHR: short is the most common miss, so a club that comes up shorter than this pays a little for each metre (proposal)
const SHORT_M = 5;
const SHORT_COST = 0.012;
const SHORT_MOST = 0.3;
// NHR: aiming at anything but short grass must be worth it
const OFF_GRASS = 0.15;
// NHR: a tee shot is one from beside the front tee or further back; from the ground the driver stays in the bag
export const TEE_M = 15;
// NHR: near enough to chip
export const CHIP_M = 35;

// NHR: strokes a golfer of this handicap needs to finish from here (proposal); on the green it is about putts
export function strokesLeft(d: number, onGreen: boolean, handicap: number): number {
  const h = Math.max(0, Math.min(40, handicap));
  if (onGreen) return 1 + 1.05 * (1 - Math.exp(-d / 3)) + 0.012 * d;
  return 2.35 + 0.008 * h + (0.0058 + 0.00008 * h) * d;
}

// NHR: the map marks the front tee only; the golfer's own tee is found by walking the card's length back along the centre line
export function teeSpot(hole: PackHole, length: number | null): LatLng | null {
  const l = hole.line ?? [];
  if (l.length < 2 || !length) return l[0] ?? hole.tee ?? null;
  let left = length;
  for (let i = l.length - 1; i > 0; i--) {
    const a = l[i]!, b = l[i - 1]!, d = haversine(a, b);
    if (left <= d) {
      const v = toMeters(a, b);
      return fromMeters(a, (v.x * left) / d, (v.y * left) / d);
    }
    left -= d;
  }
  return l[0]!;
}

// NHR: true when no tee of this hole is further from the green than the ball by more than a few steps
export function isTeeShot(hole: PackHole, from: LatLng): boolean {
  if (!hole.tee) return true;
  const c = centroidOf(hole.green);
  return haversine(from, c) >= haversine(hole.tee, c) - TEE_M;
}

interface Shape { box: [number, number, number, number]; poly: XY[]; type: Lie }
const shape = (poly: XY[], type: Lie): Shape => ({ poly, type, box: [Math.min(...poly.map((p) => p.x)), Math.max(...poly.map((p) => p.x)), Math.min(...poly.map((p) => p.y)), Math.max(...poly.map((p) => p.y))] });
function inside(x: number, y: number, s: Shape): boolean {
  if (x < s.box[0] || x > s.box[1] || y < s.box[2] || y > s.box[3]) return false;
  let c = false;
  for (let i = 0, j = s.poly.length - 1; i < s.poly.length; j = i++) {
    const a = s.poly[i]!, b = s.poly[j]!;
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
// NHR: how far a point is from the centre line, and on which side: right is above zero
function offLine(p: XY, line: XY[]): number {
  let best = Infinity, side = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!;
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    const ex = p.x - a.x - t * dx, ey = p.y - a.y - t * dy;
    const d = Math.hypot(ex, ey);
    if (d < best) (best = d), (side = dy * ex - dx * ey >= 0 ? 1 : -1);
  }
  return best === Infinity ? 0 : best * side;
}

// NHR: how a normal spread is stood in for by a few points: how many spreads away, and how much each counts
const points = (n: number, step: number): [number, number][] => {
  const z = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step);
  const w = z.map((x) => Math.exp((-x * x) / 2));
  const all = w.reduce((a, b) => a + b, 0);
  return z.map((x, i) => [x, w[i]! / all]);
};
const LONG = points(7, 0.7);
// NHR: the side needs a finer look, because an aim is a matter of a few metres
const WIDE = points(13, 0.4);
// NHR: aiming off the straight line must save at least this many strokes; less is noise, not advice (proposal)
const AIM_OFF = 0.02;

// NHR: one club at one aim: the strokes it should take to finish, this shot included, and what may go wrong
export interface Option {
  club: ClubModel;
  // NHR: where to point: metres right of the straight line to the pin, at the distance the club goes
  aim: LatLng;
  right: number;
  strokes: number;
  risk: { water: number; ob: number; bunker: number; trees: number; green: number };
}

// NHR: the call for one shot
export interface Call {
  kind: "putt" | "chip" | "pitch" | "approach" | "position";
  club: string;
  aim: LatLng;
  // NHR: approach: metres right of the pin; position: metres right of the middle of the fairway where the ball should finish
  right: number;
  strokes: number;
  leave: number;
  next: string | null;
  // NHR: the side a miss costs least on, when one side is clearly worse
  miss: "left" | "right" | null;
  danger: "water" | "ob" | "bunker" | null;
  options: { club: string; strokes: number; water: number; sand: number }[];
  // NHR: every club that was tried, at its best aim, when that was asked for
  every?: { club: ClubModel; angle: number; strokes: number; risk: Option["risk"] }[];
}

// NHR: everything the caddy looks at for one shot; nothing about slope, height or measured wind (Rule 4.3a)
export interface Spot {
  hole: PackHole;
  from: LatLng;
  pin: LatLng;
  gps: number;
  models: ClubModel[];
  handicap: number;
  // NHR: only this club, when the golfer named one
  only?: string;
  // NHR: known to be a tee shot, wherever the map has its tee
  tee?: boolean;
  // NHR: what is left from a place, when it is known better than strokesLeft
  finish?: typeof strokesLeft;
  // NHR: also hand back every club, not only the best three
  every?: boolean;
}

function ground(o: Spot) {
  const finish = o.finish ?? strokesLeft;
  const xy = (p: LatLng): XY => toMeters(o.from, p);
  const green = shape(o.hole.green.map(xy), "green");
  const hazards = o.hole.hazards.map((h) => shape(h.polygon.map(xy), h.type));
  const line = (o.hole.line ?? []).map(xy);
  const pin = xy(o.pin);
  const far = finish(Math.hypot(pin.x, pin.y), false, o.handicap);
  // NHR: water and sand are looked at first, because a bunker may be drawn into the edge of a green
  const lie = (x: number, y: number): Lie => {
    for (const h of hazards) if (inside(x, y, h)) return h.type;
    if (inside(x, y, green)) return "green";
    if (line.length < 2) return "fairway";
    const last = line[line.length - 1]!, before = line[line.length - 2]!;
    // NHR: past the green the centre line has ended; long is rough ground, not trees
    const past = ((x - last.x) * (last.x - before.x) + (y - last.y) * (last.y - before.y)) / (Math.hypot(last.x - before.x, last.y - before.y) || 1);
    const off = past > 0 ? Math.max(0, Math.hypot(x - last.x, y - last.y) - 10) : Math.abs(offLine({ x, y }, line));
    const near = Math.hypot(x - pin.x, y - pin.y);
    return off <= FAIRWAY_M || near < 22 ? "fairway" : off <= ROUGH_M ? "rough" : "trees";
  };
  const cost = (x: number, y: number, l: Lie): number => {
    const d = Math.hypot(x - pin.x, y - pin.y);
    if (l === "ob") return 1 + far;
    return finish(d, l === "green", o.handicap) + (l === "green" ? 0 : LIE_COST[l]);
  };
  return { green, line, pin, lie, cost };
}

function tryOut(m: ClubModel, angle: number, g: ReturnType<typeof ground>, gps: number): Omit<Option, "aim" | "right"> {
  const long = Math.hypot(m.sd, gps), wide = Math.hypot(m.across, gps * 0.5);
  const dx = Math.sin(angle), dy = Math.cos(angle);
  const risk = { water: 0, ob: 0, bunker: 0, trees: 0, green: 0 };
  let strokes = 1;
  for (const [a, wa] of LONG) for (const [b, wb] of WIDE) {
    const along = m.mean + a * long, side = m.bias + b * wide;
    const x = dx * along + dy * side, y = dy * along - dx * side;
    const l = g.lie(x, y);
    strokes += wa * wb * g.cost(x, y, l);
    if (l in risk) risk[l as keyof typeof risk] += wa * wb;
  }
  return { club: m, strokes, risk };
}

const DEG = Math.PI / 180;

// NHR: the ground as seen from one spot, for rehearsing: what lies where, and what any club at any aim is worth. Angles are radians clockwise from north
export function lookAt(o: Spot): { toPin: number; angleToPin: number; lie(x: number, y: number): Lie; worth(m: ClubModel, angle: number): Omit<Option, "aim" | "right"> } {
  const g = ground(o);
  return { toPin: Math.hypot(g.pin.x, g.pin.y), angleToPin: Math.atan2(g.pin.x, g.pin.y), lie: g.lie, worth: (m, angle) => tryOut(m, angle, g, o.gps) };
}

// NHR: which way to turn from the pin so that a ball of this length finishes on the centre line
function middleAngle(length: number, line: XY[], base: number): number {
  let best = 0, off = Infinity;
  for (let d = -40; d <= 40; d += 1) {
    const a = base + d * DEG;
    const x = Math.abs(offLine({ x: Math.sin(a) * length, y: Math.cos(a) * length }, line));
    if (x < off - 0.01) (off = x), (best = d);
  }
  return best * DEG;
}

// NHR: the best call from here; null when the hole has no map or no club fits
export function callShot(o: Spot): Call | null {
  if (o.hole.green.length < 3 || !o.models.length) return null;
  const g = ground(o);
  const D = Math.hypot(g.pin.x, g.pin.y);
  const base = Math.atan2(g.pin.x, g.pin.y);
  const quiet = { miss: null, danger: null, next: null, options: [] };
  const onTee = o.tee ?? isTeeShot(o.hole, o.from);
  const longest = Math.max(...o.models.map((m) => m.mean));
  if (!o.only && inside(0, 0, g.green)) return { kind: "putt", club: "Putter", aim: o.pin, right: 0, strokes: strokesLeft(D, true, o.handicap), leave: 0, ...quiet };
  const short = [...o.models].sort((a, b) => a.mean - b.mean)[0]!;
  if (!o.only && D <= CHIP_M) return { kind: "chip", club: short.club, aim: o.pin, right: 0, strokes: strokesLeft(D, false, o.handicap), leave: 0, ...quiet };

  // NHR: too long for a chip and too short for a full wedge: a part swing, so the ball is meant to go exactly this far
  if (!o.only && D < short.mean * 0.8) {
    const part = { ...short, mean: D, sd: Math.max(4, D * 0.16), across: Math.max(3, D * 0.09), bias: 0 };
    return { kind: "pitch", club: short.club, aim: o.pin, right: 0, strokes: tryOut(part, base, g, o.gps).strokes, leave: 0, ...quiet };
  }

  // NHR: clubs that would fly far past the green are left out; a full wedge too long for the shot is still allowed when nothing is shorter
  const fit = o.models.filter((m) => (o.only ? m.club === o.only : m.mean <= D + 18 && (onTee || m.club !== "Driver")));
  const bag = fit.length ? fit : o.only ? [] : [short];
  if (!bag.length) return null;
  // NHR: far out, clubs that leave a very long way are not worth the time
  const tryable = o.only ? bag : bag.filter((m) => m.mean >= Math.min(D, longest) * 0.45);
  // NHR: when a club in the bag gets there, stopping short must save real strokes
  const reachable = bag.some((m) => m.mean >= D - 10);
  const extra = (m: ClubModel, angle: number): number => {
    if (reachable) return Math.min(SHORT_MOST, Math.max(0, D - SHORT_M - m.mean) * SHORT_COST);
    return g.line.length > 1 && Math.abs(offLine({ x: Math.sin(angle) * m.mean, y: Math.cos(angle) * m.mean }, g.line)) > FAIRWAY_M ? OFF_GRASS : 0;
  };
  let options: { angle: number; r: ReturnType<typeof tryOut> }[] = [];
  for (const m of tryable.length ? tryable : bag) {
    const wide = m.mean > D - 25 ? 12 : 32;
    const step = wide / 8;
    let best: (typeof options)[number] | null = null;
    const look = (deg: number) => {
      const angle = base + deg * DEG;
      const tried = tryOut(m, angle, g, o.gps);
      const r = { ...tried, strokes: tried.strokes + extra(m, angle) };
      // NHR: of two aims that are equal, the one nearer the straight line is easier to pick out
      const s = r.strokes + Math.abs(deg) * 0.0004;
      if (!best || s < best.r.strokes + Math.abs((best.angle - base) / DEG) * 0.0004) best = { angle, r };
    };
    for (let d = -wide; d <= wide + 0.01; d += step) look(d);
    const mid = (best!.angle - base) / DEG;
    look(mid - step / 2);
    look(mid + step / 2);
    // NHR: the straight line to the pin, or down the middle, is kept unless another aim is clearly better
    const calm = m.mean > D - 25 || g.line.length < 2 ? 0 : middleAngle(m.mean, g.line, base);
    const plain = { angle: base + calm, r: { ...tryOut(m, base + calm, g, o.gps) } };
    plain.r.strokes += extra(m, plain.angle);
    options.push(plain.r.strokes - best!.r.strokes < AIM_OFF ? plain : best!);
  }
  options = options.sort((a, b) => a.r.strokes - b.r.strokes);
  const top = options[0]!;
  const m = top.r.club;
  const approach = m.mean + m.sd >= D - 12;
  const reach = approach ? D : m.mean;
  const at: XY = { x: Math.sin(top.angle) * reach, y: Math.cos(top.angle) * reach };
  // NHR: which side of the straight line is the cheap one to miss on; the aim already leans that way
  const straight = approach || g.line.length < 2 ? base : base + middleAngle(m.mean, g.line, base);
  const cheap = (sign: number) => {
    let c = 0, w = 0, wet = { water: 0, ob: 0, bunker: 0 };
    for (const [a, wa] of LONG) for (const b of [0.5, 0.9, 1.3, 1.7]) {
      const along = m.mean + a * m.sd, side = m.bias + sign * b * m.across;
      const x = Math.sin(straight) * along + Math.cos(straight) * side, y = Math.cos(straight) * along - Math.sin(straight) * side;
      const l = g.lie(x, y);
      c += wa * g.cost(x, y, l);
      w += wa;
      if (l === "water" || l === "ob" || l === "bunker") wet = { ...wet, [l]: wet[l] + wa / 4 };
    }
    return { cost: c / w, wet };
  };
  const L = cheap(-1), R = cheap(1);
  const miss = Math.abs(L.cost - R.cost) < 0.12 ? null : L.cost < R.cost ? "left" : "right";
  const bad = miss === "left" ? R.wet : L.wet;
  const danger = !miss ? null : (["ob", "water", "bunker"] as const).find((k) => bad[k] >= 0.12) ?? null;
  const landing: XY = { x: Math.sin(top.angle) * m.mean, y: Math.cos(top.angle) * m.mean };
  const leave = approach ? 0 : Math.hypot(landing.x - g.pin.x, landing.y - g.pin.y);
  const right = approach ? Math.tan(top.angle - base) * D : g.line.length > 1 ? offLine(landing, g.line) : 0;
  // NHR: what is left is named only when one club gets there, and never as a driver from the grass
  const after = o.models.filter((x) => x.club !== "Driver").sort((a, b) => Math.abs(a.mean - leave) - Math.abs(b.mean - leave))[0];
  const next = approach || !after || after.mean < leave - 12 ? null : after.club;
  return {
    kind: approach ? "approach" : "position", club: m.club, aim: fromMeters(o.from, at.x, at.y), right, strokes: top.r.strokes, leave, next, miss, danger,
    options: options.slice(0, 3).map((x) => ({ club: x.r.club.club, strokes: x.r.strokes, water: x.r.risk.water + x.r.risk.ob, sand: x.r.risk.bunker })),
    ...(o.every ? { every: options.map((x) => ({ club: x.r.club, angle: x.angle, strokes: x.r.strokes, risk: x.r.risk })) } : {}),
  };
}

// NHR: the middle of the green, for a pin that was not marked
export const middleOf = (hole: PackHole): LatLng => centroidOf(hole.green);
