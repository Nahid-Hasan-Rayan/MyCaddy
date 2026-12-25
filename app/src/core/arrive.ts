// NHR - Nahid Hasan Rayan
// arrive.ts: knows when the golfer has finished a hole and is standing on the next tee, so the caddy can turn the page
import { centroidOf, haversine, type LatLng } from "../engine";
import type { PackHole } from "./course";

// NHR: proposals: this near the green counts as having been there, this near the next tee for this long counts as arriving
export const GREEN_M = 30;
// NHR: tee m
export const TEE_NEAR_M = 20;
// NHR: stay ms
export const STAY_MS = 8000;

// NHR: watches one hole at a time; walking past a tee on the way does not count
export class NextTee {
  private hole = 0;
  private reached = false;
  private since: number | null = null;

  // NHR: true once, when the golfer has been to this green (or has a score here) and now waits at the next tee
  see(at: LatLng, hole: PackHole, tees: (LatLng | null | undefined)[], scored: boolean, now: number): boolean {
    if (hole.n !== this.hole) (this.hole = hole.n), (this.reached = false), (this.since = null);
    const green = haversine(at, centroidOf(hole.green));
    if (green <= GREEN_M) this.reached = true;
    if (!(this.reached || scored) || !tees.some((t) => t && haversine(at, t) <= TEE_NEAR_M) || green <= TEE_NEAR_M) {
      this.since = null;
      return false;
    }
    this.since ??= now;
    if (now - this.since < STAY_MS) return false;
    this.since = null;
    return true;
  }
}
