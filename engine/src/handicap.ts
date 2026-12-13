// NHR - Nahid Hasan Rayan
// handicap.ts: strokes received, net double bogey, Stableford and net totals

// NHR: hole card type
export interface HoleCard {
  hole: number;
  par: number;
  strokeIndex: number;
}

// NHR: WHS course handicap from index, slope, course rating and par
export function courseHandicap(index: number, slope: number, rating: number, par: number): number {
  if (![index, slope, rating, par].every(Number.isFinite) || index < -10 || index > 54) throw new RangeError("bad handicap input");
  return Math.round((index * slope) / 113 + (rating - par));
}

// NHR: strokes a player receives on one hole from a course handicap
// plus handicaps give strokes back, starting on the easiest hole (stroke index 18)
export function strokesReceived(courseHandicap: number, strokeIndex: number): number {
  if (!Number.isFinite(courseHandicap) || !Number.isInteger(strokeIndex) || strokeIndex < 1 || strokeIndex > 18) throw new RangeError("bad handicap or stroke index");
  const h = Math.round(courseHandicap);
  if (h < 0) return 0 - (Math.floor(-h / 18) + (strokeIndex > 18 - (-h % 18) ? 1 : 0)) || 0;
  return Math.floor(h / 18) + (strokeIndex <= h % 18 ? 1 : 0);
}

// NHR: WHS maximum hole score for handicap purposes
export function netDoubleBogey(card: HoleCard, courseHandicap: number): number {
  return card.par + 2 + strokesReceived(courseHandicap, card.strokeIndex);
}

// NHR: Stableford points, never below zero
export function stablefordPoints(card: HoleCard, courseHandicap: number, strokes: number): number {
  return Math.max(0, 2 + card.par + strokesReceived(courseHandicap, card.strokeIndex) - strokes);
}

// NHR: round summary type
export interface RoundSummary {
  holes: number;
  gross: number;
  adjustedGross: number;
  net: number;
  points: number;
  toPar: number;
}

// NHR: totals over the holes that have a score; missing holes are left out, never zero
export function summarise(cards: HoleCard[], scores: Map<number, number | null>, courseHandicap: number): RoundSummary {
  let holes = 0;
  let gross = 0;
  let adjustedGross = 0;
  let net = 0;
  let points = 0;
  let par = 0;
  for (const c of cards) {
    const s = scores.get(c.hole);
    if (s == null) continue;
    holes++;
    gross += s;
    par += c.par;
    adjustedGross += Math.min(s, netDoubleBogey(c, courseHandicap));
    net += s - strokesReceived(courseHandicap, c.strokeIndex);
    points += stablefordPoints(c, courseHandicap, s);
  }
  return { holes, gross, adjustedGross, net, points, toPar: gross - par };
}

// NHR: match play state from net scores, positive means player A is up
export function matchState(cards: HoleCard[], a: Map<number, number | null>, b: Map<number, number | null>, hcpA: number, hcpB: number): { up: number; played: number } {
  let up = 0;
  let played = 0;
  for (const c of cards) {
    const x = a.get(c.hole);
    const y = b.get(c.hole);
    if (x == null || y == null) continue;
    played++;
    const nx = x - strokesReceived(hcpA, c.strokeIndex);
    const ny = y - strokesReceived(hcpB, c.strokeIndex);
    if (nx < ny) up++;
    else if (ny < nx) up--;
  }
  return { up, played };
}
