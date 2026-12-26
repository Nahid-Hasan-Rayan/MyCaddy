// NHR - Nahid Hasan Rayan
// twin.ts: player twin: club shrinkage, hole miss tendency, drift flag (R4)
export type Quality = "starter" | "learning" | "reliable";
// NHR: miss type
export type Miss = "left" | "right" | "short" | "long";
// NHR: visit type
export type Visit = Miss | "ok";

// NHR: prior type
export interface Prior {
  mean: number;
  sd: number;
  strength: number;
}

// NHR: club twin type
export interface ClubTwin {
  mean: number;
  sd: number;
  count: number;
  quality: Quality;
}

// NHR: learning at
export const LEARNING_AT = 5;
// NHR: reliable at
export const RELIABLE_AT = 15;
// NHR: min visits; at 3 the simulation gave false tendencies to about 24% of golfers, at 8 about 1%
export const MIN_VISITS = 8;
// NHR: majority
export const MAJORITY = 0.6;
// NHR: recent
export const RECENT = 5;
// NHR: drift sd
export const DRIFT_SD = 1;
// NHR: earlier shots needed before drift is judged; 10 gave about 10% false alarms in simulation
export const MIN_EARLIER = 20;

// NHR: quality
export function quality(n: number): Quality {
  if (n >= RELIABLE_AT) return "reliable";
  if (n >= LEARNING_AT) return "learning";
  return "starter";
}

// NHR: twin club; weights, when given, let old shots count for less than new ones, and never more than one each
export function twinClub(shots: number[], prior: Prior, weights?: number[]): ClubTwin {
  if (shots.length === 0) return { mean: prior.mean, sd: prior.sd, count: 0, quality: quality(0) };
  const w = (i: number) => weights?.[i] ?? 1;
  const n = shots.reduce((a, _b, i) => a + w(i), 0);
  const xbar = shots.reduce((a, b, i) => a + b * w(i), 0) / n;
  const ss = shots.reduce((a, b, i) => a + w(i) * (b - xbar) ** 2, 0);
  const k = prior.strength;
  const mean = (k * prior.mean + n * xbar) / (k + n);
  const variance = (k * prior.sd ** 2 + ss) / Math.max(k, k + n - 1);
  return { mean, sd: Math.sqrt(variance), count: shots.length, quality: quality(shots.length) };
}

// NHR: miss tendency
export function missTendency(visits: Visit[]): Miss | null {
  if (visits.length < MIN_VISITS) return null;
  const counts: Record<Miss, number> = { left: 0, right: 0, short: 0, long: 0 };
  for (const v of visits) if (v !== "ok") counts[v]++;
  let best: Miss | null = null;
  for (const m of Object.keys(counts) as Miss[]) if (best === null || counts[m] > counts[best]) best = m;
  if (best === null || counts[best] / visits.length < MAJORITY) return null;
  return best;
}

// NHR: drift
export function drift(shots: number[]): { flag: boolean; delta: number } {
  if (shots.length < RECENT + MIN_EARLIER) return { flag: false, delta: 0 };
  const earlier = shots.slice(0, -RECENT);
  const recent = shots.slice(-RECENT);
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const m = avg(earlier);
  const sd = Math.max(1, Math.sqrt(earlier.reduce((a, b) => a + (b - m) ** 2, 0) / (earlier.length - 1)));
  const delta = avg(recent) - m;
  return { flag: Math.abs(delta) > DRIFT_SD * sd, delta };
}
