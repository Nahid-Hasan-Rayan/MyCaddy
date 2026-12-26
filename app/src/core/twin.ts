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

// NHR: a shot loses half its weight in this many days, so the twin follows a golfer who changes (a proposal)
export const HALF_LIFE_DAYS = 180;
const DAY = 86_400_000;

// NHR: club model; lean is what the golfer's other clubs say about how far this one really goes, 1 when they say nothing
export function clubModel(club: string, stated: number, all: Shot[], lean = 1): ClubModel {
  const shots = weighted(all.filter((s) => s.club === club));
  const last = shots.reduce((a, s) => Math.max(a, s.ts), 0);
  const w = shots.map((s) => Math.pow(0.5, Math.floor((last - s.ts) / DAY) / HALF_LIFE_DAYS));
  const len = twinClub(shots.map((s) => s.length), { mean: stated * lean, sd: stated * PRIOR_SD, strength: PRIOR_STRENGTH }, w);
  const side = twinClub(shots.map((s) => s.side), { mean: 0, sd: stated * PRIOR_SIDE, strength: PRIOR_STRENGTH }, w);
  return { club, stated, mean: len.mean, sd: len.sd, across: side.sd, bias: side.mean, count: len.count, quality: len.quality };
}

// NHR: this much evidence is needed before the other clubs move a club half of the way (a proposal)
const LEAN_STRENGTH = 1;

// NHR: the whole bag, learned together: a golfer whose logged clubs go 8% shorter than thought is likely to be short with the rest too.
// NHR: each club is told only what the others say, so no shot counts twice
export function bagModels(stated: Record<string, number>, shots: Shot[]): ClubModel[] {
  const clubs = Object.entries(stated);
  const said = clubs.map(([c, d]) => {
    const mine = weighted(shots.filter((s) => s.club === c));
    if (!mine.length || d <= 0) return { c, w: 0, r: 0 };
    const mean = mine.reduce((a, s) => a + s.length, 0) / mine.length;
    return { c, w: mine.length / (mine.length + 3), r: Math.log(Math.max(0.5, Math.min(1.5, mean / d))) };
  });
  return clubs.map(([c, d]) => {
    const rest = said.filter((x) => x.c !== c);
    const w = rest.reduce((a, x) => a + x.w, 0);
    return clubModel(c, d, shots, Math.exp(rest.reduce((a, x) => a + x.w * x.r, 0) / (w + LEAN_STRENGTH)));
  });
}

// NHR: how good the twin's guesses were: before each logged shot it says how far the ball will go, and only then sees it
export interface Learned {
  shots: number;
  // NHR: the average miss over all of them, and what it would have been with the golfer's own distances and no learning
  taught: number;
  untaught: number;
  // NHR: how many shots stand behind each step
  block: number;
  first: number;
  last: number;
  // NHR: the average miss, from the oldest shots to the newest
  steps: number[];
}
const BLOCK = 10;
// NHR: null until there are enough shots to compare
export function learnedSoFar(stated: Record<string, number>, shots: Shot[]): Learned | null {
  const every = shots.filter((s) => !s.practice && stated[s.club]).sort((a, b) => a.ts - b.ts);
  if (every.length < 2 * BLOCK) return null;
  // NHR: only the last 300 are shown, but each guess knows every shot before it
  const from = Math.max(0, every.length - 300), all = every.slice(from), block = Math.max(BLOCK, Math.ceil(all.length / 20));
  const miss = all.map((s, i) => {
    const m = bagModels(stated, every.slice(0, from + i)).find((x) => x.club === s.club)!;
    return Math.abs(m.mean - s.length);
  });
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const steps: number[] = [];
  for (let i = 0; i + block <= miss.length; i += block) steps.push(avg(miss.slice(i, i + block)));
  return { shots: all.length, block, taught: avg(miss), untaught: avg(all.map((s) => Math.abs(stated[s.club]! - s.length))), first: steps[0]!, last: avg(miss.slice(-block)), steps };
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
