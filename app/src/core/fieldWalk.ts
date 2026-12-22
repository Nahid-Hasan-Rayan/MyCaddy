// NHR - Nahid Hasan Rayan
// fieldWalk.ts: maps a real walk (steps or GPS, in a classroom or on a field) onto the current hole
import { fromMeters, haversine, toMeters, type LatLng } from "../engine";

// NHR: where demo movement comes from
export type WalkSource = "slider" | "steps" | "gps";

// NHR: average adult step length in metres; good enough because the scale is chosen per hole
export const STRIDE = 0.7;
// NHR: real metres moved before the walking direction is fixed, so GPS jitter cannot choose it
export const LOCK_AFTER = 4;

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

// NHR: what the golfer sees about the walk, in plain numbers
export interface WalkStatus {
  realMetres: number;
  courseMetres: number;
  toGo: number;
  scale: number;
  locked: boolean;
}

// NHR: field walk; one instance per round, reset at each new hole
export class FieldWalk {
  private line: LatLng[] = [];
  private len = 0;
  private space = 12;
  private manual = 0;
  private stepBase: number | null = null;
  private steps = 0;
  private anchor: LatLng | null = null;
  private dir: { east: number; north: number } | null = null;
  private gpsAlong = 0;
  private gpsSide = 0;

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

  // NHR: "start here": back to the tee, with this spot as the new start
  restart() {
    this.manual = 0;
    this.stepBase = null;
    this.steps = 0;
    this.anchor = null;
    this.dir = null;
    this.gpsAlong = 0;
    this.gpsSide = 0;
  }

  get scale() {
    return scaleFor(this.len, this.space);
  }

  // NHR: step counter total since the sensor started; only the change since the start counts
  onSteps(total: number) {
    if (this.stepBase === null || total < this.stepBase) this.stepBase = total;
    this.steps = total - this.stepBase;
  }

  // NHR: a real GPS fix; the first is the start, and the walking direction locks after a few metres
  onFix(real: LatLng) {
    if (!this.anchor) {
      this.anchor = real;
      return;
    }
    const v = toMeters(this.anchor, real);
    const moved = Math.hypot(v.x, v.y);
    if (!this.dir) {
      if (moved < LOCK_AFTER) return;
      this.dir = { east: v.x / moved, north: v.y / moved };
    }
    this.gpsAlong = v.x * this.dir.east + v.y * this.dir.north;
    this.gpsSide = v.x * this.dir.north - v.y * this.dir.east;
  }

  // NHR: a tap on the step buttons, in real steps; negative walks back
  nudge(realSteps: number) {
    this.manual += realSteps * STRIDE;
  }

  private realAlong(source: WalkSource) {
    return this.manual + (source === "steps" ? this.steps * STRIDE : source === "gps" ? this.gpsAlong : 0);
  }

  // NHR: the virtual position on the hole; you cannot walk behind the tee or far past the green
  position(source: WalkSource): LatLng {
    const along = Math.min(this.len + 20, Math.max(0, this.realAlong(source) * this.scale));
    const p = pointAlong(this.line, along);
    const side = source === "gps" ? Math.max(-40, Math.min(40, this.gpsSide * this.scale)) : 0;
    // NHR: right of the line is positive, so the offset turns the direction of play a quarter clockwise
    return fromMeters(p.at, p.north * side, -p.east * side);
  }

  status(source: WalkSource): WalkStatus {
    const real = Math.max(0, this.realAlong(source));
    const course = Math.min(this.len + 20, real * this.scale);
    return { realMetres: real, courseMetres: course, toGo: Math.max(0, this.len - course), scale: this.scale, locked: source !== "gps" || !!this.dir };
  }
}
