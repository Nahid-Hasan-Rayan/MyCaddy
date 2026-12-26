// NHR - Nahid Hasan Rayan
// gpsPace.ts: asks the phone for a position every second while the golfer moves, and every four seconds while standing still, to save battery
import { haversine } from "../engine";
import type { Fix } from "../ports";

// NHR: seconds between positions
export const FAST_MS = 1000;
export const SLOW_MS = 4000;
// NHR: this long in one place counts as standing still (proposals)
const STILL_MS = 30_000;
const NEAR_M = 6;

// NHR: decides the pace from the positions themselves; pure, so it is tested without a phone
export class GpsPace {
  private anchor: Fix | null = null;
  slow = false;

  // NHR: takes one position and says whether the pace has to change
  next(f: Fix): boolean {
    const a = this.anchor;
    // NHR: a wandering signal under trees is not a walk, so a poor position has to move further
    if (!a || haversine(a, f) > Math.max(NEAR_M, Math.min(a.radius68, f.radius68))) {
      this.anchor = f;
      const was = this.slow;
      this.slow = false;
      return was;
    }
    if (this.slow || f.ts - a.ts < STILL_MS) return false;
    this.slow = true;
    return true;
  }
}
