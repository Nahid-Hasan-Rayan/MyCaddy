// NHR - Nahid Hasan Rayan
// distance.ts: GPS fixes in, honest distances and hazard risk out
import { assessHazards, averagedGpsSigma, centroidOf, effectiveFixes, errorBudget, fromMeters, greenDistances, haversine, isPoorFix, rayHits, type HazardResult, type LatLng } from "../engine";
import type { Fix } from "../ports";
import type { PackHole } from "./course";

// NHR: moving more than this resets the averaging window
export const STILL_M = 4;
// NHR: window
export const WINDOW = 60;

// NHR: farther than this from the green means the golfer is not playing this hole (proposal)
export const OFF_HOLE_M = 1000;
// NHR: shortest and longest walk accepted as one logged shot (proposals)
export const MIN_SHOT_M = 10;
// NHR: longest logged shot
export const MAX_SHOT_M = 400;

// NHR: why a measured shot cannot be saved, or null when it can
export function shotProblem(d: number): "short" | "long" | null {
  if (!Number.isFinite(d) || d > MAX_SHOT_M) return "long";
  return d < MIN_SHOT_M ? "short" : null;
}

// NHR: advice belongs to the spot it was asked from; it expires once the golfer has walked on
export function adviceExpired(asked: LatLng, now: LatLng, giveOrTake: number): boolean {
  return haversine(asked, now) > Math.max(10, giveOrTake);
}

// NHR: keeps fixes taken while the golfer stands still and averages them
export class FixWindow {
  private fixes: Fix[] = [];
  // NHR: told whenever the window changes, so distances redraw at once after a reset too
  onChange: (() => void) | null = null;
  push(f: Fix): void {
    const last = this.fixes[this.fixes.length - 1];
    if (last && haversine(last, f) > STILL_M + Math.max(last.radius68, f.radius68)) this.fixes = [];
    // NHR: a walk moves a metre or two at a time, which no single step gives away, so it is judged against the average: two positions in a row well away from it, and the old ones are dropped
    else if (last && this.fixes.length > 2) {
      const mean = this.position()!.at, far = STILL_M + f.radius68;
      if (haversine(mean, last) > far && haversine(mean, f) > far) this.fixes = [last];
    }
    this.fixes.push(f);
    if (this.fixes.length > WINDOW) this.fixes.shift();
    this.onChange?.();
  }
  reset(): void {
    this.fixes = [];
    this.onChange?.();
  }
  // NHR: when the newest position came, or null; an old one means that the phone has gone quiet
  get newest(): number | null {
    return this.fixes[this.fixes.length - 1]?.ts ?? null;
  }
  get count(): number {
    return this.fixes.length;
  }
  // NHR: accuracy-weighted mean position and the median radius
  position(): { at: LatLng; radius68: number; intervalS: number } | null {
    const n = this.fixes.length;
    if (!n) return null;
    let w = 0;
    let lat = 0;
    let lng = 0;
    for (const f of this.fixes) {
      const k = 1 / Math.max(1, f.radius68) ** 2;
      w += k;
      lat += f.lat * k;
      lng += f.lng * k;
    }
    const radii = this.fixes.map((f) => f.radius68).sort((a, b) => a - b);
    const span = n > 1 ? (this.fixes[n - 1]!.ts - this.fixes[0]!.ts) / 1000 / (n - 1) : 1;
    return { at: { lat: lat / w, lng: lng / w }, radius68: radii[Math.floor(n / 2)]!, intervalS: span };
  }
}

// NHR: pin spot type
export type PinSpot = "front" | "middle" | "back" | { lat: number; lng: number };

// NHR: reading type
export interface Reading {
  front: number;
  middle: number;
  back: number;
  pin: number;
  giveOrTake: number;
  gps: number;
  map: number;
  pinErr: number;
  effective: number;
  fixes: number;
  poor: boolean;
  hazards: HazardResult[];
  at: LatLng;
}

// NHR: club shape type
export interface ClubShape {
  mean: number;
  sd: number;
  across: number;
}

// NHR: true when a position is known and it is too far away to be on this hole
export function isOffHole(hole: PackHole, win: FixWindow): boolean {
  const p = win.position();
  return !!p && hole.green.length >= 3 && haversine(p.at, centroidOf(hole.green)) > OFF_HOLE_M;
}

// NHR: the full reading for one hole; null with no map or when off the hole (never guess)
export function readHole(hole: PackHole, win: FixWindow, pin: PinSpot, club: ClubShape | null): Reading | null {
  const p = win.position();
  if (!p || hole.source === "missing" || hole.green.length < 3 || isOffHole(hole, win)) return null;
  const d = greenDistances(p.at, hole.green);
  if (!d) return null;
  const marked = typeof pin === "object";
  let pinD = d.middle;
  if (marked) pinD = haversine(p.at, pin);
  else if (pin !== "middle") pinD = d.front + (d.back - d.front) * (pin === "front" ? 0.25 : 0.75);
  const b = errorBudget({ radius68: p.radius68, fixes: win.count, intervalS: p.intervalS, source: hole.source, pinMarked: marked })!;
  const centre = centroidOf(hole.green);
  const hazards = club ? assessHazards({ player: p.at, aim: centre, club, gpsAccuracy: averagedGpsSigma(p.radius68, win.count, p.intervalS), source: hole.source, hazards: hole.hazards }) : [];
  return { front: d.front, middle: d.middle, back: d.back, pin: pinD, giveOrTake: b.total, gps: b.gps, map: b.map, pinErr: b.pin, effective: effectiveFixes(win.count, p.intervalS), fixes: win.count, poor: isPoorFix(p.radius68), hazards, at: p.at };
}

// NHR: standing still, GPS wanders by a metre or so; a new reading replaces the shown one only when it says something new
export function steady(old: Reading | null, next: Reading | null): Reading | null {
  if (!old || !next) return next;
  const same = old.poor === next.poor && Math.round(old.giveOrTake) === Math.round(next.giveOrTake) && haversine(old.at, next.at) <= Math.max(1, next.giveOrTake * 0.2);
  return same ? old : next;
}

// NHR: tap-to-measure: distance to a point and from it on to the pin
export function viaPoint(from: LatLng, point: LatLng, pin: LatLng): { toPoint: number; onward: number } {
  return { toPoint: haversine(from, point), onward: haversine(point, pin) };
}

// NHR: the pin position used for the onward leg when the golfer has not marked one
export function pinPoint(hole: PackHole, from: LatLng, pin: PinSpot): LatLng {
  if (typeof pin === "object") return pin;
  const c = centroidOf(hole.green);
  if (pin === "middle") return c;
  const hit = rayHits(from, c, hole.green);
  const mid = haversine(from, c);
  if (!hit || mid < 1) return c;
  const dist = hit.near + (hit.far - hit.near) * (pin === "front" ? 0.25 : 0.75);
  const k = dist / mid;
  const o = from;
  const east = (c.lng - o.lng) * 111320 * Math.cos((o.lat * Math.PI) / 180);
  const north = (c.lat - o.lat) * 110574;
  return fromMeters(o, east * k, north * k);
}
