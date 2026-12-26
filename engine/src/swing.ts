// NHR - Nahid Hasan Rayan
// swing.ts: from the club at impact to the ball in the air, for this golfer's own speed and spread, and what would help the most
import { AIR, fly, MPH, type Flight, type FlightWind, type Ground, type Launch } from "./flight";
import { normal, seeded, type Rng } from "./rng";

// NHR: the club as it meets the ball. Face and path in degrees to the right of the target; toe is millimetres from the middle, towards the toe;
// NHR: low is millimetres the strike is thin (+) or heavy (-); speed is a share of the golfer's normal speed
export interface Delivery {
  face: number;
  path: number;
  toe: number;
  low: number;
  speed: number;
}
// NHR: everything square and in the middle
export const PURE: Delivery = { face: 0, path: 0, toe: 0, low: 0, speed: 1 };

// NHR: how a club is delivered at one speed
export interface ClubSwing {
  club: string;
  head: number;
  smash: number;
  up: number;
  spin: number;
  attack: number;
  // NHR: share of the start line that comes from the face; the rest is the path
  faceShare: number;
}

type Two = [head: number, smash: number, up: number, spin: number, attack: number];
// NHR: the same club at two speeds, from the published LPGA and PGA Tour averages; SW continues the wedge line and is an estimate
const TOUR: Record<string, [slow: Two, fast: Two]> = {
  Driver: [[94, 1.48, 13.2, 2611, 3], [113, 1.48, 10.9, 2686, -1.3]],
  "3-wood": [[90, 1.47, 11.2, 2704, -0.9], [107, 1.48, 9.2, 3655, -2.9]],
  Hybrid: [[85, 1.45, 12.7, 4693, -3], [100, 1.46, 10.2, 4437, -3.5]],
  "5-iron": [[79, 1.42, 14.8, 5081, -1.9], [94, 1.41, 12.1, 5361, -3.7]],
  "6-iron": [[78, 1.4, 17.1, 5943, -2.3], [92, 1.38, 14.1, 6231, -4.1]],
  "7-iron": [[76, 1.37, 19, 6699, -2.3], [90, 1.33, 16.3, 7097, -4.3]],
  "8-iron": [[74, 1.35, 20.8, 7494, -3.1], [87, 1.32, 18.1, 7998, -4.5]],
  "9-iron": [[72, 1.29, 23.9, 7589, -3.1], [85, 1.28, 20.4, 8647, -4.7]],
  PW: [[70, 1.23, 25.7, 8403, -2.8], [83, 1.23, 24.2, 9304, -5]],
  SW: [[68, 1.08, 31, 8900, -3], [81, 1.08, 29.5, 9900, -5]],
};

// NHR: the club at any speed: a straight line through the two known speeds; spin fades with speed below the slower one
export function swingAt(club: string, head: number): ClubSwing {
  const [a, b] = TOUR[club] ?? TOUR["7-iron"]!;
  const f = Math.max(-0.6, Math.min(1.2, (head - a[0]) / (b[0] - a[0])));
  const mix = (i: 1 | 2 | 3 | 4) => a[i] + (b[i] - a[i]) * f;
  const slow = Math.min(1, head / a[0]);
  return { club, head, smash: mix(1), up: mix(2), spin: mix(3) * slow, attack: mix(4), faceShare: club === "Driver" ? 0.85 : club === "3-wood" || club === "Hybrid" ? 0.8 : 0.75 };
}

// NHR: how much one millimetre towards the toe tilts the spin, in degrees; big for a driver, small for an iron (rough rules, proposals)
const GEAR = (club: string) => (club === "Driver" ? 0.7 : club === "3-wood" || club === "Hybrid" ? 0.45 : 0.12);

// NHR: what the ball does as it leaves the face. right is 1 for a right-handed golfer, -1 for a left-handed one
export function launch(s: ClubSwing, d: Delivery = PURE, right: 1 | -1 = 1): Launch {
  // NHR: the loft that gives this launch, and the angle between the face and the swing, which makes the spin
  const loft = s.attack + (s.up - s.attack) / s.faceShare;
  const between = Math.max(4, loft - s.attack);
  const open = d.face - d.path;
  const off = Math.hypot(d.toe, d.low);
  // NHR: off the middle the ball leaves slower: about 1% at 5 mm and 9% at 15 mm; a heavy strike loses more, because the ground is hit first
  const lost = Math.min(0.35, (off * off) / 2500 + (d.low < 0 ? -d.low * 0.012 : 0));
  // NHR: the ball starts mostly where the face points, and spins around an axis at right angles to face and swing together
  const tilt = (Math.atan2(Math.sin(rad(open)), Math.sin(rad(between))) * 180) / Math.PI;
  const thin = Math.max(-6, Math.min(8, d.low));
  return {
    speed: s.head * d.speed * MPH * s.smash * (1 - lost),
    up: Math.max(1, s.up - thin * (thin > 0 ? 0.9 : 0.3)),
    side: d.face * s.faceShare + d.path * (1 - s.faceShare) + d.toe * right * (s.club === "Driver" ? 0.06 : 0),
    spin: Math.max(500, s.spin * d.speed * (1 + thin * 0.02)),
    axis: Math.max(-60, Math.min(60, tilt - d.toe * right * GEAR(s.club))),
  };
}
const rad = (x: number) => (x * Math.PI) / 180;

// NHR: where a shot is flown
export interface Setting {
  wind?: FlightWind | null;
  ground?: Ground;
  quick?: boolean;
  // NHR: air temperature in degrees; warm air is thinner, so the ball goes further
  temperature?: number;
  lie?: Lie;
}

// NHR: what the ball sits on
export type Lie = "clean" | "rough" | "sand";
// NHR: how much speed and spin are left, and how much higher or lower it starts, from each lie (rough rules, proposals)
const LIES: Record<Lie, [speed: number, spin: number, up: number]> = { clean: [1, 1, 0], rough: [0.93, 0.65, 1], sand: [0.9, 0.85, -1] };
// NHR: air density at a temperature, near sea level
export const airAt = (celsius: number): number => (AIR * 293.15) / (celsius + 273.15);

// NHR: one shot from swing to rest
export const hit = (s: ClubSwing, d: Delivery = PURE, o: Setting & { right?: 1 | -1 } = {}): Flight => {
  const l = launch(s, d, o.right ?? 1), [speed, spin, up] = LIES[o.lie ?? "clean"];
  return fly({ ...l, speed: l.speed * speed, spin: l.spin * spin, up: Math.max(1, l.up + up) }, { ...o, air: airAt(o.temperature ?? 20) });
};

// NHR: the golfer's speed with a club, found from how far that club really goes; a digital twin starts here
export function speedFor(club: string, total: number, ground: Ground = "normal"): ClubSwing {
  let lo = 25, hi = 140;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (hit(swingAt(club, mid), PURE, { ground, quick: true }).total < total) lo = mid;
    else hi = mid;
  }
  return swingAt(club, (lo + hi) / 2);
}

// NHR: the golfer's pattern with one club, from the shots that were logged
export interface Pattern {
  mean: number;
  sd: number;
  across: number;
  bias: number;
}

// NHR: one golfer and one club: the usual delivery, and how much it varies from swing to swing
export interface ShotTwin {
  swing: ClubSwing;
  usual: Delivery;
  faceSd: number;
  speedSd: number;
}

// NHR: turns "how far it goes and how wide it lands" into "how the club arrives": the variation that would leave exactly that pattern.
// NHR: many swings leave the same pattern; the simplest one is taken, in which the face varies and the path stays
export function shotTwin(club: string, m: Pattern): ShotTwin {
  const swing = speedFor(club, m.mean);
  const step = 1;
  const perFace = Math.max(0.5, (hit(swing, { ...PURE, face: step }).side - hit(swing, { ...PURE, face: -step }).side) / (2 * step));
  const perSpeed = Math.max(20, (hit(swing, { ...PURE, speed: 1.05 }).total - hit(swing, { ...PURE, speed: 0.95 }).total) / 0.1);
  return { swing, usual: { ...PURE, face: m.bias / perFace }, faceSd: m.across / perFace, speedSd: Math.min(0.3, m.sd / perSpeed) };
}

// NHR: where one ball of many came to rest
export interface Rest {
  total: number;
  side: number;
}

// NHR: hits many balls with the twin; the same seed gives the same balls
export function hitMany(t: ShotTwin, n: number, o: Setting = {}, rng: Rng = seeded(11), change: { face?: number; speed?: number; aim?: number } = {}): Rest[] {
  return Array.from({ length: n }, () => {
    const face = normal(rng), speed = normal(rng);
    const f = hit(t.swing, { ...t.usual, face: (change.aim ?? t.usual.face) + face * t.faceSd * (change.face ?? 1), speed: Math.max(0.4, 1 + speed * t.speedSd * (change.speed ?? 1)) }, { ...o, quick: true });
    return { total: f.total, side: f.side };
  });
}

// NHR: average distance from the target, the number that every change is judged by
export const missOf = (shots: Rest[], target: number): number => shots.reduce((a, s) => a + Math.hypot(s.total - target, s.side), 0) / Math.max(1, shots.length);

// NHR: the three things a golfer can work on with a full shot
export type Fix = "aim" | "face" | "speed";
// NHR: how much closer the average ball would finish if one thing improved, all else the same
export interface Gain {
  fix: Fix;
  miss: number;
  gain: number;
}

// NHR: asks the twin what would help most: the usual miss straightened out, a face that varies a quarter less, or a speed that varies a quarter less
export function whatHelps(t: ShotTwin, target: number, n = 200): { now: number; gains: Gain[] } {
  // NHR: the same random swings for every question, so only the change makes the difference
  const run = (change: Parameters<typeof hitMany>[4]) => missOf(hitMany(t, n, {}, seeded(23), change), target);
  const now = run({});
  const gains = ([["aim", { aim: 0 }], ["face", { face: 0.75 }], ["speed", { speed: 0.75 }]] as const).map(([fix, c]) => {
    const miss = run(c);
    return { fix, miss, gain: now - miss };
  });
  return { now, gains: gains.sort((a, b) => b.gain - a.gain) };
}

// NHR: the name golfers give a shot, from where it started and how it bent
export type Shape = "straight" | "draw" | "fade" | "hook" | "slice" | "push" | "pull";
// NHR: shape of a flight; start and bend are judged as a share of the distance, so a wedge and a driver are treated alike
export function shapeOf(f: Flight, side: number, right: 1 | -1 = 1): Shape {
  const bend = ((f.curve * right) / Math.max(1, f.carry)) * 100;
  if (Math.abs(bend) < 1.5) return Math.abs(side) < 1.6 ? "straight" : side * right > 0 ? "push" : "pull";
  if (bend > 0) return bend > 7 ? "slice" : "fade";
  return bend < -7 ? "hook" : "draw";
}
