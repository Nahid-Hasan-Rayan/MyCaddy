// NHR - Nahid Hasan Rayan
// strategy.ts: per-hole tee-club learner (Thompson sampling), safe by mode

import { beta, type Rng } from "./rng";
import type { Mode } from "./rules";

// NHR: plays a club needs on a hole before it is suggested at all
export const MIN_PLAYS = 8;
// NHR: modes where testing an uncertain club is acceptable
export const EXPLORE_MODES: Mode[] = ["learn", "relax", "practice"];

// NHR: arm type
export interface Arm {
  wins: number;
  losses: number;
}
// NHR: hole arms type
export type HoleArms = Record<string, Arm>;

// NHR: option type
export interface Option {
  club: string;
  plays: number;
  mean: number;
  low: number;
  high: number;
}

// NHR: advice type
export type Advice =
  | { kind: "none"; reason: "blocked" | "learning"; options: Option[] }
  | { kind: "best" | "explore"; club: string; best: string; options: Option[] };

// NHR: posterior mean and a 90% interval from Beta(1 + wins, 1 + losses)
export function armSummary(club: string, arm: Arm): Option {
  const a = 1 + arm.wins;
  const b = 1 + arm.losses;
  const mean = a / (a + b);
  const sd = Math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1)));
  return { club, plays: arm.wins + arm.losses, mean, low: Math.max(0, mean - 1.645 * sd), high: Math.min(1, mean + 1.645 * sd) };
}

// NHR: record one hole result, success is par or better
export function recordTee(arms: HoleArms, club: string, strokes: number, par: number): HoleArms {
  const prev = arms[club] ?? { wins: 0, losses: 0 };
  const ok = strokes <= par;
  return { ...arms, [club]: { wins: prev.wins + (ok ? 1 : 0), losses: prev.losses + (ok ? 0 : 1) } };
}

// NHR: advice for the tee, never experiments when the round counts
export function adviseTee(arms: HoleArms, mode: Mode, adviceAllowed: boolean, rng: Rng): Advice {
  const options = Object.entries(arms).map(([c, a]) => armSummary(c, a)).sort((x, y) => y.mean - x.mean);
  if (!adviceAllowed || mode === "competition") return { kind: "none", reason: "blocked", options };
  const ready = options.filter((o) => o.plays >= MIN_PLAYS);
  const best = ready[0];
  if (!best) return { kind: "none", reason: "learning", options };
  if (!EXPLORE_MODES.includes(mode)) return { kind: "best", club: best.club, best: best.club, options };
  let pick = best.club;
  let top = -1;
  for (const [c, a] of Object.entries(arms)) {
    const draw = beta(rng, 1 + a.wins, 1 + a.losses);
    if (draw > top) {
      top = draw;
      pick = c;
    }
  }
  return { kind: pick === best.club ? "best" : "explore", club: pick, best: best.club, options };
}
