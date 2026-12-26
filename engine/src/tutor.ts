// NHR - Nahid Hasan Rayan
// tutor.ts: a small reinforcement learner that chooses the next question: it learns from every answer which cause this golfer still misreads
import type { Rng } from "./rng";

// NHR: the causes a golfer learns to read from a ball's flight
export const CAUSES = ["face_open", "face_closed", "path_right", "path_left", "toe", "heel", "thin", "heavy"] as const;
// NHR: cause type
export type Cause = (typeof CAUSES)[number];

// NHR: what is known about one cause: right and wrong answers, each counting less as days go by, and when it was last asked
export interface Skill {
  right: number;
  wrong: number;
  at: number;
}
// NHR: skills by cause
export type Skills = Partial<Record<Cause, Skill>>;

// NHR: half of what an answer showed is forgotten in this many days (a proposal, after the forgetting curve)
export const HALF_LIFE_DAYS = 6;
const DAY = 86_400_000;
const fade = (s: Skill, now: number) => Math.pow(0.5, Math.max(0, now - s.at) / (HALF_LIFE_DAYS * DAY));

// NHR: a draw from a Beta distribution with whole or part counts, by way of two Gamma draws
function gamma(k: number, rng: Rng): number {
  if (k < 1) return gamma(k + 1, rng) * Math.pow(Math.max(1e-12, rng()), 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (let i = 0; i < 200; i++) {
    const u = Math.max(1e-12, rng()), x = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
    const v = Math.pow(1 + c * x, 3);
    if (v > 0 && Math.log(Math.max(1e-12, rng())) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
  return d;
}
const beta = (a: number, b: number, rng: Rng) => { const x = gamma(a, rng), y = gamma(b, rng); return x / (x + y); };

// NHR: how well a cause is read now, 0 to 1; one right and one wrong are assumed at the start
export function mastery(s: Skill | undefined, now: number): number {
  if (!s) return 0.5;
  const f = fade(s, now);
  return (1 + s.right * f) / (2 + (s.right + s.wrong) * f);
}

// NHR: the next cause to ask: a guess is drawn for each, and the lowest wins, so weak and forgotten ones come often and none is left out.
// NHR: never the same cause twice in a row, because mixed practice is remembered longer
export function nextCause(skills: Skills, now: number, rng: Rng, last: Cause | null = null): Cause {
  let best: Cause = CAUSES[0], low = Infinity;
  for (const c of CAUSES) {
    if (c === last) continue;
    const s = skills[c], f = s ? fade(s, now) : 0;
    const x = beta(1 + (s?.right ?? 0) * f, 1 + (s?.wrong ?? 0) * f, rng);
    if (x < low) (low = x), (best = c);
  }
  return best;
}

// NHR: learns from one answer
export function learn(skills: Skills, c: Cause, right: boolean, now: number): Skills {
  const s = skills[c], f = s ? fade(s, now) : 0;
  return { ...skills, [c]: { right: (s?.right ?? 0) * f + (right ? 1 : 0), wrong: (s?.wrong ?? 0) * f + (right ? 0 : 1), at: now } };
}

// NHR: how big the fault is in the next question: large and plain at first, smaller as it is read well
export const sizeFor = (s: Skill | undefined, now: number): number => 1.5 - 0.9 * mastery(s, now);
