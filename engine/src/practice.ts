// NHR - Nahid Hasan Rayan
// practice.ts: find the weakest areas and build an interleaved practice plan

// NHR: area type
export type Area = "driving" | "approach" | "short_game" | "putting";

// NHR: round stats type
export interface RoundStats {
  fairways: [hit: number, of: number];
  greens: [hit: number, of: number];
  upDowns: [made: number, of: number];
  putts: number;
}

// NHR: drill type
export interface Drill {
  id: string;
  name: string;
  area: Area;
  balls: number;
  need: number;
}

// NHR: drill library; targets are proposals to be tuned with a coach
export const DRILLS: Drill[] = [
  { id: "ladder", name: "Wedge ladder", area: "approach", balls: 9, need: 6 },
  { id: "gate", name: "Start-line gate", area: "driving", balls: 10, need: 7 },
  { id: "scatter", name: "7-iron scatter", area: "approach", balls: 10, need: 6 },
  { id: "updown", name: "Up and down", area: "short_game", balls: 9, need: 4 },
  { id: "clock", name: "Clock putting", area: "putting", balls: 16, need: 14 },
  { id: "lag", name: "Lag to the circle", area: "putting", balls: 10, need: 8 },
];

// NHR: stage targets as rates; putting is putts per round, lower is better
export const TARGETS: Record<Area, number> = { driving: 0.55, approach: 0.35, short_game: 0.4, putting: 32 };

// NHR: 1 means on target, below 1 is a gap
export function ratios(s: RoundStats): Record<Area, number> {
  const rate = ([a, b]: [number, number]) => (b > 0 ? a / b : 0);
  return {
    driving: rate(s.fairways) / TARGETS.driving,
    approach: rate(s.greens) / TARGETS.approach,
    short_game: rate(s.upDowns) / TARGETS.short_game,
    putting: TARGETS.putting / Math.max(1, s.putts),
  };
}

// NHR: areas sorted from biggest gap to smallest
export function weakest(s: RoundStats): Area[] {
  const r = ratios(s);
  return (Object.keys(r) as Area[]).sort((a, b) => r[a] - r[b]);
}

// NHR: plan type
export interface Plan {
  focus: Area[];
  drills: string[];
  sequence: string[];
  sessionsInDays: number[];
}

// NHR: two focus areas, three drills, one ball each in rotation (interleaved)
export function practicePlan(s: RoundStats): Plan {
  const focus = weakest(s).slice(0, 2);
  const chosen = [...DRILLS.filter((d) => focus.includes(d.area)), ...DRILLS.filter((d) => !focus.includes(d.area))].slice(0, 3);
  const sequence: string[] = [];
  const left = chosen.map((d) => d.balls);
  while (left.some((n) => n > 0)) chosen.forEach((d, i) => { if (left[i]! > 0) { sequence.push(d.id); left[i]!--; } });
  return { focus, drills: chosen.map((d) => d.id), sequence, sessionsInDays: [1, 3, 7] };
}

// NHR: did a logged session meet the drill target
export function drillMet(drillId: string, hits: number): boolean {
  const d = DRILLS.find((x) => x.id === drillId);
  if (!d) throw new Error(`unknown drill ${drillId}`);
  if (hits < 0 || hits > d.balls) throw new Error("hits out of range");
  return hits >= d.need;
}
