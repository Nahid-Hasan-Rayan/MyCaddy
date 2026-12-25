// NHR - Nahid Hasan Rayan
// gps.ts: honest GPS averaging and the distance error budget

import { GEOMETRY_ERROR, RADIUS68_TO_SIGMA, type Source } from "./hazards";

// NHR: phone GPS errors stay correlated for about this many seconds
export const CORRELATION_S = 5;
// NHR: never claim more independent readings than this while standing still
export const MAX_EFFECTIVE = 4;
// NHR: never report GPS sigma below this, whatever the averaging says
export const GPS_FLOOR_M = 2;
// NHR: error left after the golfer marks today's pin on the green
export const PIN_MARKED_M = 2;
// NHR: error when the pin is guessed as the green centre
export const PIN_GUESS_M = 0;

// NHR: independent readings worth of fixes taken intervalS apart, for an error that fades as exp(-t / CORRELATION_S).
// NHR: the variance of a mean of n such fixes is (one fix's variance / n) x (1 + 2 x sum of (1 - k/n) x keep^k), and this is what divides it
export function effectiveFixes(fixes: number, intervalS: number): number {
  if (!Number.isFinite(fixes) || !Number.isFinite(intervalS) || fixes <= 1) return 1;
  const n = Math.floor(fixes);
  const keep = Math.exp(-Math.max(0, intervalS) / CORRELATION_S);
  let shared = 1;
  for (let k = 1, r = keep; k < n; k++, r *= keep) shared += 2 * (1 - k / n) * r;
  return Math.min(MAX_EFFECTIVE, Math.max(1, n / shared));
}

// NHR: GPS sigma in metres from the 68% accuracy radius the phone reports
export function averagedGpsSigma(radius68: number, fixes: number, intervalS: number): number {
  const one = radius68 * RADIUS68_TO_SIGMA;
  return Math.max(GPS_FLOOR_M, one / Math.sqrt(effectiveFixes(fixes, intervalS)));
}

// NHR: budget input type
export interface BudgetInput {
  radius68: number;
  fixes: number;
  intervalS: number;
  source: Source;
  pinMarked: boolean;
}

// NHR: budget type
export interface Budget {
  gps: number;
  map: number;
  pin: number;
  total: number;
  effective: number;
}

// NHR: combine independent error sources as a root sum of squares
export function errorBudget(i: BudgetInput): Budget | null {
  if (i.source === "missing") return null;
  const gps = averagedGpsSigma(i.radius68, i.fixes, i.intervalS);
  const map = GEOMETRY_ERROR[i.source];
  const pin = i.pinMarked ? PIN_MARKED_M : PIN_GUESS_M;
  return { gps, map, pin, total: Math.hypot(gps, map, pin), effective: effectiveFixes(i.fixes, i.intervalS) };
}

// NHR: the poor-GPS rule, say so instead of guessing
export function isPoorFix(radius68: number): boolean {
  return radius68 > 15;
}
