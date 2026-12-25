// NHR - Nahid Hasan Rayan
// history.ts: past rounds as they were played, and statistics that say how much data is behind them; a missing value is never counted as zero
import { MIN_ROUNDS, strokesReceived, type HoleCard, type RoundStats } from "../engine";
import type { Cell, Player, Round } from "./round";
import { cellKey } from "./round";

// NHR: one finished or stopped round, small enough to keep a hundred of them; null means no score
export interface PastRound {
  id: string;
  ts: number;
  course: string;
  tee: string;
  order: number[];
  players: { id: string; name: string; me: boolean }[];
  strokes: Record<string, (number | null)[]>;
  putts: (number | null)[];
  // NHR: tee shots logged on holes longer than a par 3: on target or not
  fairways: (boolean | null)[];
}
// NHR: past kept
export const PAST_KEPT = 100;

// NHR: the round as it stands, ready to keep
export function toPast(r: Round, course: string, order: number[], cards: Map<string, Cell>, tee: Map<number, boolean>, now: number): PastRound {
  const of = (p: Player) => order.map((h) => cards.get(cellKey(p.id, h))?.strokes ?? null);
  const me = r.players.find((p) => p.me)?.id ?? "p1";
  return {
    id: r.id, ts: now, course, tee: r.tee, order, players: r.players.map((p) => ({ id: p.id, name: p.name, me: p.me })),
    strokes: Object.fromEntries(r.players.map((p) => [p.id, of(p)])),
    putts: order.map((h) => cards.get(cellKey(me, h))?.putts ?? null),
    fairways: order.map((h) => tee.get(h) ?? null),
  };
}

// NHR: put a corrected score into a kept round; the same round is fixed in the list of full rounds behind the estimate
export function amend<R extends { ts: number; gross: number; holes: number }>(past: PastRound[], full: R[], id: string, playerId: string, hole: number, strokes: number | null): { past: PastRound[]; full: R[] } {
  const r = past.find((x) => x.id === id);
  const i = r ? r.order.indexOf(hole) : -1;
  if (!r || i < 0 || !r.strokes[playerId]) return { past, full };
  const line = r.strokes[playerId]!.map((x, k) => (k === i ? strokes : x));
  const me = r.players.find((p) => p.me)?.id === playerId;
  // NHR: putts that no longer fit under the new score are dropped, not guessed
  const putts = me && r.putts[i] != null && (strokes === null || r.putts[i]! >= strokes) ? r.putts.map((x, k) => (k === i ? null : x)) : r.putts;
  const next = past.map((x) => (x === r ? { ...r, strokes: { ...r.strokes, [playerId]: line }, putts } : x));
  if (!me) return { past: next, full };
  const others = full.filter((x) => Math.abs(x.ts - r.ts) > 5000);
  if (line.some((x) => x == null)) return { past: next, full: others };
  const was = full.find((x) => Math.abs(x.ts - r.ts) <= 5000);
  const row = { ...(was ?? {}), ts: was?.ts ?? r.ts, gross: line.reduce<number>((a, b) => a + b!, 0), holes: r.order.length } as R;
  return { past: next, full: [...others, row].sort((a, b) => a.ts - b.ts) };
}

const mine = (r: PastRound) => r.strokes[r.players.find((p) => p.me)?.id ?? "p1"] ?? [];

// NHR: a statistic with the count behind it, or null when nothing was recorded
export interface Stat {
  value: number;
  of: number;
}
// NHR: golf stats type
export interface GolfStats {
  rounds: number;
  complete: number;
  average: Stat | null;
  spread: number | null;
  putts: Stat | null;
  greens: Stat | null;
  fairways: Stat | null;
}

// NHR: averages from complete 18-hole rounds; putts, greens and fairways only from the holes where they were recorded
export function golfStats(past: PastRound[], par: (hole: number) => number): GolfStats {
  const full = past.filter((r) => r.order.length === 18 && mine(r).length === 18 && mine(r).every((x) => x != null)).map((r) => mine(r).reduce<number>((a, b) => a + b!, 0));
  const mean = full.reduce((a, b) => a + b, 0) / (full.length || 1);
  let putts = 0, puttHoles = 0, greens = 0, hit = 0, tees = 0;
  for (const r of past) r.order.forEach((h, i) => {
    const s = mine(r)[i], p = r.putts[i], f = r.fairways[i];
    if (s != null && p != null) {
      putts += p;
      puttHoles++;
      // NHR: on the green with two strokes left for par: known from the score and the putts, so it need not be asked
      if (s - p <= par(h) - 2) greens++;
    }
    if (f != null && par(h) > 3) (tees++, (hit += f ? 1 : 0));
  });
  return {
    rounds: past.length, complete: full.length,
    average: full.length ? { value: mean, of: full.length } : null,
    spread: full.length >= 2 ? Math.sqrt(full.reduce((a, b) => a + (b - mean) ** 2, 0) / (full.length - 1)) : null,
    putts: puttHoles ? { value: (putts / puttHoles) * 18, of: puttHoles } : null,
    greens: puttHoles ? { value: greens / puttHoles, of: puttHoles } : null,
    fairways: tees ? { value: hit / tees, of: tees } : null,
  };
}

// NHR: holes with putts recorded before practice is chosen from them
export const OWN_AT = 18;
// NHR: numbers for the practice plan: the golfer's own where there are enough, typical ones for the rest
export function practiceStats(g: GolfStats, typical: RoundStats): { stats: RoundStats; own: string[] } {
  const own: string[] = [];
  const stats = { ...typical };
  if (g.putts && g.putts.of >= OWN_AT) (stats.putts = Math.round(g.putts.value)), own.push("putts");
  if (g.greens && g.greens.of >= OWN_AT) (stats.greens = [Math.round(g.greens.value * 18), 18]), own.push("greens");
  if (g.fairways && g.fairways.of >= 14) (stats.fairways = [Math.round(g.fairways.value * 14), 14]), own.push("fairways");
  return { stats, own };
}

// NHR: how much the handicap's guess for one hole is worth, in rounds
export const HOLE_WEIGHT = 3;
// NHR: expected strokes on each hole: the handicap's guess, moved towards the golfer's own scores there as rounds are added
export function holeForecast(cards: HoleCard[], handicap: number, past: PastRound[], course: string): { hole: number; par: number; expected: number; rounds: number }[] {
  return cards.map((c) => {
    const own = past.filter((r) => r.course === course).map((r) => mine(r)[r.order.indexOf(c.hole)]).filter((x): x is number => x != null);
    const base = c.par + strokesReceived(handicap, c.strokeIndex) + 0.3;
    return { hole: c.hole, par: c.par, rounds: own.length, expected: (base * HOLE_WEIGHT + own.reduce((a, b) => a + b, 0)) / (HOLE_WEIGHT + own.length) };
  });
}

// NHR: enough history for a personal estimate
export const personal = (g: GolfStats): boolean => g.complete >= MIN_ROUNDS;
