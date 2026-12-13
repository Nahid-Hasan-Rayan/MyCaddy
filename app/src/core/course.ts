// NHR - Nahid Hasan Rayan
// course.ts: load and check a course pack, and the scorecard view of it
import { CoursePack, courseHandicap, type HoleCard } from "../engine";

// NHR: pack type
export type Pack = ReturnType<typeof CoursePack.parse>;
// NHR: pack hole type
export type PackHole = Pack["holes"][number];

// NHR: course type
export interface Course {
  pack: Pack;
  cards: HoleCard[];
  tees: string[];
  par: number;
}

// NHR: a bad pack is rejected whole; the caller keeps the old one
export function loadCourse(raw: unknown): Course {
  const pack = CoursePack.parse(raw);
  const cards = pack.holes.map((h) => ({ hole: h.n, par: h.par, strokeIndex: h.strokeIndex ?? h.n }));
  const tees = Object.keys(pack.holes[0]?.lengths ?? {});
  return { pack, cards, tees, par: cards.reduce((a, c) => a + c.par, 0) };
}

// NHR: course handicap for the chosen tees; without ratings the index is used as is
export function playingHandicap(c: Course, tee: string, index: number): number {
  const t = c.pack.teeSets?.find((x) => x.name === tee);
  return t ? courseHandicap(index, t.slope, t.rating, c.par) : Math.round(index);
}

// NHR: hole length
export function holeLength(h: PackHole, tee: string): number | null {
  return h.lengths?.[tee] ?? null;
}

// NHR: holes in playing order, so a round can start on 10 and wrap
export function playOrder(holes: number, start: number, total = 18): number[] {
  return Array.from({ length: holes }, (_, i) => ((start - 1 + i) % total) + 1);
}
