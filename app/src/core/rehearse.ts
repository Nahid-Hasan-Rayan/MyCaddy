// NHR - Nahid Hasan Rayan
// rehearse.ts: plays a hole before the round with the golfer's own twin: ways to play each shot, any other choice, and what every shot cost
import { fromMeters, hit, normal, PURE, shotTwin, toMeters, type Delivery, type Flight, type LatLng, type Rng, type Lie as Under } from "../engine";
import { CALM, type Day, type Hand } from "./lab";
import type { PackHole } from "./course";
import { callShot, lookAt, strokesLeft, type Lie, type Spot } from "./shot";
import type { ClubModel } from "./twin";

// NHR: the twin as the golfer wants to try it: longer or shorter, steadier or wilder, a usual miss, and a shape to play. All zero is the twin as it was logged
export interface Setup {
  longer: number;
  wider: number;
  miss: number;
  shape: "straight" | "draw" | "fade";
}
// NHR: the twin as logged
export const AS_LOGGED: Setup = { longer: 0, wider: 0, miss: 0, shape: "straight" };
// NHR: true when something was changed
export const isChanged = (s: Setup): boolean => s.longer !== 0 || s.wider !== 0 || s.miss !== 0 || s.shape !== "straight";

// NHR: the bag of a changed twin; miss is metres to the right on a 150 m shot, and grows with distance
export function tuned(models: ClubModel[], s: Setup): ClubModel[] {
  if (!s.longer && !s.wider && !s.miss) return models;
  const far = 1 + s.longer / 100, wide = 1 + s.wider / 100;
  return models.map((m) => ({ ...m, mean: m.mean * far, sd: m.sd * far * wide, across: m.across * far * wide, bias: m.bias + (s.miss * m.mean * far) / 150 }));
}

// NHR: what the ball sits on, for the flight
const UNDER: Record<Lie, Under> = { green: "clean", fairway: "clean", rough: "rough", trees: "rough", bunker: "sand", water: "clean", ob: "clean" };
// NHR: finding the golfer's speed takes some work, so it is done once for each club of a twin
const swings = new WeakMap<ClubModel, ReturnType<typeof shotTwin>>();
const twinOf = (m: ClubModel) => { let t = swings.get(m); if (!t) swings.set(m, (t = shotTwin(m.club, m))); return t; };

// NHR: from trees and sand a full shot is not always there: the longest clubs stay in the bag (proposals)
const LONGEST: Partial<Record<Lie, number>> = { rough: 175, trees: 110, bunker: 130 };

// NHR: a shaped shot: the face points between the path and the target, so it starts to one side and comes back
export const shaped = (s: Setup["shape"], hand: Hand): Partial<Delivery> => (s === "straight" ? {} : s === "draw" ? { face: 1 * hand, path: 2.6 * hand } : { face: -1 * hand, path: -2.6 * hand });

// NHR: the same bag on this day and from this lie: what wind, warmth, ground and grass take or give, worked out by the ball flight
export function onTheDay(models: ClubModel[], day: Day, lie: Lie): ClubModel[] {
  const under = UNDER[lie], longest = LONGEST[lie] ?? Infinity;
  const calm = day.along === 0 && day.across === 0 && day.temperature === 20 && day.ground === "normal" && under === "clean";
  const bag = models.filter((m) => m.mean <= longest);
  const use = bag.length ? bag : models.slice(-1);
  if (calm) return use;
  return use.map((m) => {
    const s = twinOf(m).swing;
    const a = hit(s, PURE, { quick: true }), b = hit(s, PURE, { quick: true, wind: { along: day.along, across: day.across }, temperature: day.temperature, ground: day.ground, lie: under });
    return { ...m, mean: Math.max(10, m.mean + b.total - a.total), bias: m.bias + b.side - a.side };
  });
}

// NHR: where the golfer stands in the rehearsal
export interface Stand {
  at: LatLng;
  lie: Lie;
  strokes: number;
  done: boolean;
}

// NHR: what is left from a place, learned by playing: 1,080 holes were rehearsed for three handicaps, and what golfers really needed from each distance was fitted to a line.
// NHR: strokesLeft, the first guess, was up to half a stroke too hopeful near the green (tools/evidence/rehearse-eval.ts)
export const strokesLearned: typeof strokesLeft = (d, onGreen, handicap) => {
  if (onGreen) return strokesLeft(d, true, handicap);
  const h = Math.max(0, Math.min(40, handicap));
  return 2.55 + 0.02 * h + (0.0058 + 0.00004 * h) * d;
};

// NHR: the hole, the day and the twin of one rehearsal
export interface Rehearsal {
  hole: PackHole;
  pin: LatLng;
  models: ClubModel[];
  handicap: number;
  day: Day;
  shape: Setup["shape"];
  hand: Hand;
}

const spot = (r: Rehearsal, s: Stand, models: ClubModel[]): Spot => ({ hole: r.hole, from: s.at, pin: r.pin, gps: 0, models, handicap: r.handicap, tee: s.strokes === 0, finish: strokesLearned });

// NHR: one way to play the shot, with its name, its cost and its risks
export interface Way {
  name: string;
  kind: "full" | "pitch" | "chip";
  club: string;
  angle: number;
  // NHR: metres right of the straight line to the pin, where the club lands
  right: number;
  strokes: number;
  risk: { water: number; ob: number; bunker: number; trees: number; green: number };
  length: number;
}

const trouble = (w: Way) => w.risk.water + w.risk.ob + w.risk.bunker * 0.5 + w.risk.trees * 0.7;

// NHR: any club at any aim: what it should cost from here, this shot and all that follow
export function judge(r: Rehearsal, s: Stand, club: string, angle: number, name = "Your choice"): Way {
  const bag = onTheDay(r.models, r.day, s.lie);
  const m = bag.find((x) => x.club === club) ?? onTheDay(r.models, r.day, "fairway").find((x) => x.club === club) ?? bag[0]!;
  const g = lookAt(spot(r, s, bag));
  const w = g.worth(m, angle);
  return { name, kind: "full", club: m.club, angle, right: Math.tan(angle - g.angleToPin) * Math.min(m.mean, g.toPin), strokes: w.strokes, risk: w.risk, length: m.mean };
}

// NHR: up to three ways to play from here, the best first: the fewest strokes, then the safest and the longest when they are really different
export function waysToPlay(r: Rehearsal, s: Stand): Way[] {
  const bag = onTheDay(r.models, r.day, s.lie);
  const o = spot(r, s, bag);
  const call = callShot({ ...o, every: true });
  if (!call || call.kind === "putt") return [];
  const g = lookAt(o);
  if (call.kind === "chip" || call.kind === "pitch") return [{ name: call.kind === "chip" ? "Chip it close" : "A part swing", kind: call.kind, club: call.club, angle: g.angleToPin, right: 0, strokes: worth(r, s), risk: { water: 0, ob: 0, bunker: 0, trees: 0, green: 1 }, length: g.toPin }];
  const all: Way[] = (call.every ?? []).map((x) => ({ name: "", kind: "full", club: x.club.club, angle: x.angle, right: Math.tan(x.angle - g.angleToPin) * Math.min(x.club.mean, g.toPin), strokes: x.strokes, risk: x.risk, length: x.club.mean }));
  const best = all[0];
  if (!best) return [];
  const out: Way[] = [{ ...best, name: "Lowest score" }];
  const safe = [...all].sort((a, b) => trouble(a) - trouble(b) || a.strokes - b.strokes)[0];
  if (safe && safe.club !== best.club && trouble(safe) < trouble(best) - 0.03) out.push({ ...safe, name: "Least trouble" });
  const long = [...all].sort((a, b) => b.length - a.length)[0];
  if (long && !out.some((w) => w.club === long.club)) out.push({ ...long, name: "Longest" });
  const next = [...all].sort((a, b) => a.strokes - b.strokes).find((w) => !out.some((x) => x.club === w.club));
  if (out.length < 3 && next) out.push({ ...next, name: "Close second" });
  return out;
}

// NHR: the real hole as the camera behind the ball sees it: metres ahead and to the right of the line of play
export interface Place {
  pin: [number, number];
  line: [number, number][];
  green: [number, number][];
  hazards: { type: "water" | "bunker" | "ob"; at: [number, number][] }[];
}
// NHR: turns the hole so that the shot goes straight ahead
export function placeFor(hole: PackHole, pin: LatLng, from: LatLng, angle: number): Place {
  const s = Math.sin(angle), c = Math.cos(angle);
  const see = (q: LatLng): [number, number] => { const v = toMeters(from, q); return [v.x * s + v.y * c, v.x * c - v.y * s]; };
  return { pin: see(pin), line: (hole.line ?? []).map(see), green: hole.green.map(see), hazards: hole.hazards.map((h) => ({ type: h.type, at: h.polygon.map(see) })) };
}

// NHR: one shot that was played
export interface Played {
  club: string;
  angle: number;
  flight: Flight | null;
  from: Stand;
  to: Stand;
  lie: Lie;
  // NHR: strokes lost against what the spot was worth before; below zero is a gain
  cost: number;
  text: string;
  // NHR: metres to the pin afterwards
  left: number;
}

// NHR: what a place is worth: the strokes still needed from it
export const worth = (r: Rehearsal, s: Stand): number => {
  const v = toMeters(s.at, r.pin), d = Math.hypot(v.x, v.y);
  const add: Partial<Record<Lie, number>> = { rough: 0.25, trees: 0.8, bunker: 0.5 };
  return s.done ? 0 : strokesLearned(d, s.lie === "green", r.handicap) + (add[s.lie] ?? 0);
};

const NAMES: Record<Lie, string> = { green: "On the green", fairway: "On the fairway", rough: "In the rough", trees: "In the trees", bunker: "In the sand", water: "In the water. One penalty stroke, and a drop", ob: "Out of bounds. One penalty stroke, and again from the same place" };

// NHR: what goes wrong for ordinary golfers besides the usual spread (proposals): a poor strike now and then, more often with a higher handicap; and from bad lies, swings that are wilder or blocked
const POOR = (h: number) => 0.02 + 0.009 * Math.max(0, Math.min(36, h));
const WILD: Record<Lie, number> = { green: 1, fairway: 1, rough: 1.25, trees: 1.5, bunker: 1.4, water: 1, ob: 1 };
const BLOCKED: Partial<Record<Lie, number>> = { trees: 0.5, bunker: 0.15 };

// NHR: plays one shot with the twin. The swing is drawn at random from the golfer's own spread, so the same choice ends differently each time
export function playShot(r: Rehearsal, s: Stand, w: Pick<Way, "kind" | "club" | "angle">, rng: Rng): Played {
  const pin = toMeters(s.at, r.pin), toPin = Math.hypot(pin.x, pin.y);
  const g = lookAt(spot(r, s, r.models));
  const before = s.strokes === 0 ? null : worth(r, s);
  const m = r.models.find((x) => x.club === w.club) ?? r.models[r.models.length - 1]!;
  const dir = { x: Math.sin(w.angle), y: Math.cos(w.angle) };
  const put = (along: number, side: number) => ({ x: dir.x * along + dir.y * side, y: dir.y * along - dir.x * side });
  let flight: Flight | null = null, end: { x: number; y: number };
  if (w.kind === "full") {
    const t = twinOf(m);
    const extra = shaped(r.shape, r.hand);
    // NHR: a shape is aimed so that it finishes where the straight one would
    const flat = hit(t.swing, PURE, { quick: true }).side, bent = hit(t.swing, { ...PURE, ...extra }, { quick: true });
    const back = (Math.atan2(bent.side - flat, bent.total) * 180) / Math.PI;
    const face = (t.usual.face + normal(rng) * t.faceSd * WILD[s.lie]) + (extra.face ?? 0) - back, path = (extra.path ?? 0) - back;
    const wild = WILD[s.lie], poor = rng() < POOR(r.handicap) || rng() < (BLOCKED[s.lie] ?? 0);
    const speed = (1 + normal(rng) * t.speedSd * wild) * (poor ? 0.5 + rng() * 0.3 : 1);
    flight = hit(t.swing, { ...PURE, face, path, speed: Math.max(0.3, speed) }, { right: r.hand, wind: { along: r.day.along, across: r.day.across }, temperature: r.day.temperature, ground: r.day.ground, lie: UNDER[s.lie] });
    end = put(flight.total, flight.side);
  } else {
    // NHR: a chip or a part swing ends near the pin; how near depends on the length and the handicap (proposals)
    const wide = (w.kind === "chip" ? 1.2 + toPin * 0.13 : 3 + toPin * 0.12) * (0.6 + Math.min(36, Math.max(0, r.handicap)) / 22);
    const f = rng() < POOR(r.handicap) ? 0.35 + rng() * 0.3 : 1;
    end = { x: pin.x * f + normal(rng) * wide * 0.75, y: pin.y * f + normal(rng) * wide * 0.75 };
  }
  const lie = g.lie(end.x, end.y);
  let to: Stand = { at: fromMeters(s.at, end.x, end.y), lie, strokes: s.strokes + 1, done: false };
  if (lie === "ob") to = { ...s, strokes: s.strokes + 2 };
  if (lie === "water") {
    // NHR: dropped where the ball last crossed dry ground, a few steps back
    let dry = 0;
    for (let k = 1; k <= 60; k++) { const q = { x: (end.x * k) / 60, y: (end.y * k) / 60 }; if (g.lie(q.x, q.y) !== "water") dry = k; }
    const f = Math.max(0, dry / 60 - 4 / Math.max(20, Math.hypot(end.x, end.y)));
    to = { at: fromMeters(s.at, end.x * f, end.y * f), lie: "rough", strokes: s.strokes + 2, done: false };
  }
  const start = before ?? judge(r, s, w.club, w.angle).strokes;
  const left = toMeters(to.at, r.pin);
  const cost = worth(r, to) + (to.strokes - s.strokes) - start;
  return { club: m.club, angle: w.angle, flight, from: s, to, lie, cost, text: `${NAMES[lie]}.`, left: Math.hypot(left.x, left.y) };
}

// NHR: putts until the ball is in: drawn around the average for this length
export function puttOut(r: Rehearsal, s: Stand, rng: Rng): Played {
  const v = toMeters(s.at, r.pin), mean = strokesLearned(Math.hypot(v.x, v.y), true, r.handicap);
  const low = Math.floor(mean), putts = Math.max(1, low + (rng() < mean - low ? 1 : 0) + (rng() < 0.03 ? 1 : 0));
  const to: Stand = { at: r.pin, lie: "green", strokes: s.strokes + putts, done: true };
  return { club: "Putter", angle: 0, flight: null, from: s, to, lie: "green", cost: putts - mean, text: `${putts} putt${putts === 1 ? "" : "s"}, and in.`, left: 0 };
}

// NHR: what the hole taught: the total, and the shot that cost the most
export function lesson(played: Played[], par: number, best: number): { total: number; text: string; worst: number | null } {
  const total = played[played.length - 1]?.to.strokes ?? 0;
  const at = played.reduce((a, x, i) => (x.cost > (played[a]?.cost ?? -9) ? i : a), 0), x = played[at];
  const name = total === 1 ? "a hole in one" : ({ [-2]: "an eagle", [-1]: "a birdie", 0: "a par", 1: "a bogey", 2: "a double bogey" } as Record<number, string>)[total - par] ?? `${total - par} over par`;
  const head = `${total} strokes, ${name}. From the tee this hole is worth ${best.toFixed(1)} to you.`;
  return x && x.cost > 0.35 ? { total, worst: at, text: `${head} Shot ${at + 1}, the ${x.club.toLowerCase()}, cost the most: ${x.cost.toFixed(1)} strokes.` } : { total, worst: null, text: `${head} No single shot cost you much.` };
}

// NHR: plays a whole hole by a rule; used to check that the suggestions really score lower
export function playHole(r: Rehearsal, tee: LatLng, rng: Rng, choose: (ways: Way[], s: Stand) => Pick<Way, "kind" | "club" | "angle">): Played[] {
  let s: Stand = { at: tee, lie: "fairway", strokes: 0, done: false };
  const out: Played[] = [];
  while (!s.done && s.strokes < 14) {
    const p = s.lie === "green" ? puttOut(r, s, rng) : playShot(r, s, choose(waysToPlay(r, s), s), rng);
    out.push(p);
    s = p.to;
  }
  return out;
}
// NHR: a calm day and the twin as it was logged
export const plainRehearsal = (hole: PackHole, pin: LatLng, models: ClubModel[], handicap: number): Rehearsal => ({ hole, pin, models, handicap, day: CALM, shape: "straight", hand: 1 });
