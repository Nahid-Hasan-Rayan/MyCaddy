// NHR - Nahid Hasan Rayan
// fieldWalk.ts: maps a real walk (steps, compass or GPS, in a classroom or on a field) onto the current hole
import { fromMeters, haversine, toMeters, type LatLng } from "../engine";

// NHR: where demo movement comes from
export type WalkSource = "slider" | "steps" | "gps";

// NHR: average adult step length in metres; good enough because the scale is chosen per hole
export const STRIDE = 0.7;
// NHR: real metres moved before the walking direction is fixed, when the phone has no compass
export const LOCK_AFTER = 4;
// NHR: how far either side of the centre line the demo lets you wander, in course metres
export const SIDE_LIMIT = 60;
// NHR: share of each new compass reading kept; lower is smoother but slower to turn
export const TURN_SMOOTHING = 0.35;

const RAD = Math.PI / 180;
const wrap = (deg: number) => ((deg % 360) + 540) % 360 - 180;

// NHR: hole length along its centre line
export function lineLength(line: LatLng[]): number {
  let d = 0;
  for (let i = 1; i < line.length; i++) d += haversine(line[i - 1]!, line[i]!);
  return d;
}

// NHR: the point a given distance along the centre line, and the direction of play there
export function pointAlong(line: LatLng[], metres: number): { at: LatLng; east: number; north: number } {
  if (line.length === 0) return { at: { lat: 0, lng: 0 }, east: 0, north: 1 };
  if (line.length === 1) return { at: line[0]!, east: 0, north: 1 };
  let left = Math.max(0, metres);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!;
    const b = line[i]!;
    const seg = haversine(a, b);
    const last = i === line.length - 1;
    if (left <= seg || last) {
      const v = toMeters(a, b);
      const n = Math.hypot(v.x, v.y) || 1;
      const k = seg ? Math.min(left, seg + 30) / seg : 0;
      return { at: fromMeters(a, v.x * k, v.y * k), east: v.x / n, north: v.y / n };
    }
    left -= seg;
  }
  return { at: line[line.length - 1]!, east: 0, north: 1 };
}

// NHR: course metres for each real metre; space 0 means real size
export function scaleFor(holeMetres: number, space: number): number {
  if (space <= 0 || holeMetres <= 0) return 1;
  return holeMetres / space;
}

// NHR: smooth compass readings without the jump at north, where 359 and 1 degree meet
export function smoothHeading(prev: number | null, next: number, keep = TURN_SMOOTHING): number {
  if (prev === null) return ((next % 360) + 360) % 360;
  return (((prev + wrap(next - prev) * keep) % 360) + 360) % 360;
}

// NHR: what the golfer sees about the walk, in plain numbers
export interface WalkStatus {
  realMetres: number;
  courseMetres: number;
  toGo: number;
  scale: number;
  locked: boolean;
  offLine: number;
  turn: number;
}

// NHR: field walk; one instance per round, reset at each new hole
// NHR: position is kept in a hole frame, x to the right of play and y towards the green, in real metres
export class FieldWalk {
  private line: LatLng[] = [];
  private len = 0;
  private space = 12;
  private x = 0;
  private y = 0;
  private walked = 0;
  private stepBase: number | null = null;
  private stepsSeen = 0;
  private heading: number | null = null;
  private ref: number | null = null;
  private manual = 0;
  private anchor: LatLng | null = null;
  private gpsRef: number | null = null;
  private dir: { east: number; north: number } | null = null;
  private gx = 0;
  private gy = 0;

  // NHR: a new hole starts at its tee, and the next step or fix becomes the new starting point
  setHole(line: LatLng[]) {
    this.line = line;
    this.len = lineLength(line);
    this.restart();
  }

  // NHR: real metres the golfer has to cover to reach the green; 0 means real size
  setSpace(space: number) {
    this.space = Math.max(0, space);
  }

  // NHR: "start here": back to the tee, and the way the phone faces now becomes the way to the green
  restart() {
    this.x = 0;
    this.y = 0;
    this.walked = 0;
    this.stepBase = null;
    this.stepsSeen = 0;
    this.ref = this.heading;
    this.manual = 0;
    this.anchor = null;
    this.gpsRef = null;
    this.dir = null;
    this.gx = 0;
    this.gy = 0;
  }

  get scale() {
    return scaleFor(this.len, this.space);
  }

  // NHR: compass reading in degrees from north, clockwise; the first one after a restart sets the line of play
  onHeading(deg: number) {
    if (!Number.isFinite(deg)) return;
    this.heading = smoothHeading(this.heading, deg);
    if (this.ref === null) this.ref = this.heading;
  }

  // NHR: make the way the phone faces now point at the green, without moving the golfer
  faceGreen() {
    this.ref = this.heading;
    this.manual = 0;
  }

  // NHR: turn buttons, for a phone with no compass or a room full of steel that confuses it
  turnBy(deg: number) {
    this.manual = wrap(this.manual + deg);
  }

  // NHR: whether a compass is steering the walk
  get hasCompass() {
    return this.heading !== null;
  }

  // NHR: turn from the line of play in degrees, right positive: compass turn plus any button turns
  turn(): number {
    const c = this.heading === null || this.ref === null ? 0 : this.heading - this.ref;
    return wrap(c + this.manual);
  }

  private stepBy(realSteps: number) {
    const t = this.turn() * RAD;
    const d = realSteps * STRIDE;
    this.x += Math.sin(t) * d;
    this.y += Math.cos(t) * d;
    this.walked += Math.abs(d);
    this.clamp();
  }

  // NHR: keep the golfer between the tee and just past the green, and near the hole sideways
  private clamp() {
    const k = this.scale;
    this.y = Math.min((this.len + 20) / k, Math.max(0, this.y));
    this.x = Math.min(SIDE_LIMIT / k, Math.max(-SIDE_LIMIT / k, this.x));
  }

  // NHR: step counter total since the sensor started; each new step goes the way the phone faces
  onSteps(total: number) {
    if (this.stepBase === null || total < this.stepBase) {
      this.stepBase = total;
      this.stepsSeen = 0;
      return;
    }
    const now = total - this.stepBase;
    if (now > this.stepsSeen) this.stepBy(now - this.stepsSeen);
    this.stepsSeen = now;
  }

  // NHR: a tap on the step buttons, in real steps; negative walks backwards
  nudge(realSteps: number) {
    this.stepBy(realSteps);
  }

  // NHR: a real GPS fix; the first is the start; with a compass the start heading sets the line of play,
  // NHR: without one the walking direction locks after a few metres so jitter cannot choose it
  onFix(real: LatLng) {
    if (!this.anchor) {
      this.anchor = real;
      this.gpsRef = this.ref;
      return;
    }
    const v = toMeters(this.anchor, real);
    if (this.gpsRef !== null) {
      const r = this.gpsRef * RAD;
      this.gy = v.x * Math.sin(r) + v.y * Math.cos(r);
      this.gx = v.x * Math.cos(r) - v.y * Math.sin(r);
      return;
    }
    const moved = Math.hypot(v.x, v.y);
    if (!this.dir) {
      if (moved < LOCK_AFTER) return;
      this.dir = { east: v.x / moved, north: v.y / moved };
    }
    this.gy = v.x * this.dir.east + v.y * this.dir.north;
    this.gx = v.x * this.dir.north - v.y * this.dir.east;
  }

  private frame(source: WalkSource): { x: number; y: number } {
    if (source === "gps") return { x: this.gx, y: this.gy };
    if (source === "steps") return { x: this.x, y: this.y };
    return { x: 0, y: 0 };
  }

  private course(source: WalkSource) {
    const f = this.frame(source);
    const k = this.scale;
    return { along: Math.min(this.len + 20, Math.max(0, f.y * k)), side: Math.max(-SIDE_LIMIT, Math.min(SIDE_LIMIT, f.x * k)) };
  }

  // NHR: the virtual position on the hole; along follows the hole's bends, side is off the centre line
  position(source: WalkSource): LatLng {
    const c = this.course(source);
    const p = pointAlong(this.line, c.along);
    // NHR: right of the line is positive, so the offset turns the direction of play a quarter clockwise
    return fromMeters(p.at, p.north * c.side, -p.east * c.side);
  }

  // NHR: a point a few metres ahead of the golfer, the way the phone faces, for the arrow on the map
  facing(source: WalkSource, metres = 25): LatLng | null {
    if (source === "slider" || (source === "gps" && this.gpsRef === null)) return null;
    const t = this.turn();
    const c = this.course(source);
    const p = pointAlong(this.line, c.along);
    const at = this.position(source);
    const play = Math.atan2(p.east, p.north) + t * RAD;
    return fromMeters(at, Math.sin(play) * metres, Math.cos(play) * metres);
  }

  status(source: WalkSource): WalkStatus {
    const c = this.course(source);
    const f = this.frame(source);
    const real = source === "steps" ? this.walked : Math.hypot(f.x, f.y);
    return {
      realMetres: real,
      courseMetres: c.along,
      toGo: Math.max(0, this.len - c.along),
      scale: this.scale,
      locked: source !== "gps" || this.gpsRef !== null || !!this.dir,
      offLine: c.side,
      turn: source === "steps" ? this.turn() : 0,
    };
  }
}
