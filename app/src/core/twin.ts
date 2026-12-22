// NHR - Nahid Hasan Rayan
// twin.ts: the golfer's club twin from logged shots; practice shots count half
import { drift, missTendency, twinClub, type Quality, type Visit } from "../engine";

// NHR: shot type
export interface Shot {
  club: string;
  length: number;
  side: number;
  ts: number;
  practice?: boolean;
  hole?: number;
  tee?: boolean;
}

// NHR: club model type
export interface ClubModel {
  club: string;
  stated: number;
  mean: number;
  sd: number;
  across: number;
  bias: number;
  count: number;
  quality: Quality;
}

// NHR: prior strength 5 shots, prior spread 18% of the stated distance (proposals)
export const PRIOR_STRENGTH = 5;
// NHR: prior sd
export const PRIOR_SD = 0.18;
// NHR: prior side
export const PRIOR_SIDE = 0.09;

// NHR: practice shots are repeated in the sample at half weight by thinning
function weighted(shots: Shot[]): Shot[] {
  let half = 0;
  return shots.filter((s) => !s.practice || ++half % 2 === 0);
}

// NHR: club model
export function clubModel(club: string, stated: number, all: Shot[]): ClubModel {
  const shots = weighted(all.filter((s) => s.club === club));
  const len = twinClub(shots.map((s) => s.length), { mean: stated, sd: stated * PRIOR_SD, strength: PRIOR_STRENGTH });
  const side = twinClub(shots.map((s) => s.side), { mean: 0, sd: stated * PRIOR_SIDE, strength: PRIOR_STRENGTH });
  return { club, stated, mean: len.mean, sd: len.sd, across: side.sd, bias: side.mean, count: len.count, quality: len.quality };
}

// NHR: the club whose mean is closest to the distance, leaning longer (short is the common miss)
export function pickClub(models: ClubModel[], distance: number): ClubModel | null {
  let best: ClubModel | null = null;
  let score = Infinity;
  for (const m of models) {
    const s = Math.abs(m.mean - distance) + (m.mean < distance ? 4 : 0);
    if (s < score) (score = s), (best = m);
  }
  return best;
}

// NHR: tendency
export function tendency(visits: Visit[]) {
  return missTendency(visits);
}

// NHR: clubs whose last five full shots moved away from the earlier ones; needs 20 earlier shots first
export function driftNotes(shots: Shot[]): { club: string; delta: number }[] {
  const by = new Map<string, number[]>();
  for (const s of [...shots].filter((x) => !x.practice).sort((a, b) => a.ts - b.ts)) {
    const l = by.get(s.club);
    if (l) l.push(s.length);
    else by.set(s.club, [s.length]);
  }
  const out: { club: string; delta: number }[] = [];
  for (const [club, lengths] of by) {
    const d = drift(lengths);
    if (d.flag) out.push({ club, delta: d.delta });
  }
  return out;
}
