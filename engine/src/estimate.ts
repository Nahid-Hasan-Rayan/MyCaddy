// NHR - Nahid Hasan Rayan
// estimate.ts: expected score for a course, from round history and handicap

import { strokesReceived, type HoleCard } from "./handicap";

// NHR: how many rounds the handicap prediction is worth
export const HANDICAP_WEIGHT = 3;
// NHR: round-to-round spread never assumed below this
export const MIN_SD = 2.5;
// NHR: min rounds
export const MIN_ROUNDS = 3;
// NHR: average strokes over net par at a typical handicap (proposal)
export const OVER_NET_PAR = 0.3;

// NHR: estimate type
export interface Estimate {
  expected: number;
  low: number;
  high: number;
  rounds: number;
  basis: "handicap" | "history";
}

// NHR: handicap-only prediction for the course
export function fromHandicap(cards: HoleCard[], courseHandicap: number): number {
  return cards.reduce((a, c) => a + c.par + strokesReceived(courseHandicap, c.strokeIndex) + OVER_NET_PAR, 0);
}

// NHR: shrink the history mean toward the handicap prediction; 90% range
export function estimateScore(cards: HoleCard[], courseHandicap: number, recentGross: number[]): Estimate {
  const h = fromHandicap(cards, courseHandicap);
  const n = recentGross.length;
  if (n < MIN_ROUNDS) return { expected: Math.round(h), low: Math.round(h - 7), high: Math.round(h + 7), rounds: n, basis: "handicap" };
  const m = recentGross.reduce((a, b) => a + b, 0) / n;
  const sd = Math.max(MIN_SD, Math.sqrt(recentGross.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)));
  const expected = (n * m + HANDICAP_WEIGHT * h) / (n + HANDICAP_WEIGHT);
  const half = 1.645 * Math.sqrt(sd * sd + (sd * sd) / n);
  return { expected: Math.round(expected), low: Math.round(expected - half), high: Math.round(expected + half), rounds: n, basis: "history" };
}
