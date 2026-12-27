// NHR - Nahid Hasan Rayan
// round.ts: a round, its score events, and the resolved scorecard
import { conflicts, resolveScores, type ScoreEv } from "../engine";
import type { StoredEvent } from "../ports";

// NHR: format type
export type Format = "stroke" | "stableford" | "match";
// NHR: player type
export interface Player {
  id: string;
  name: string;
  me: boolean;
}
// NHR: round type
export interface Round {
  id: string;
  courseId: string;
  tee: string;
  holes: 9 | 18;
  start: 1 | 10;
  format: Format;
  handicapRound: boolean;
  startedAt: number;
  teeTime: string;
  players: Player[];
  current: number;
  ended: boolean;
  endedAt?: number;
  // NHR: a round played with a simulated position; it never counts, and simulations stay open in it
  demo?: true;
}

// NHR: Rule 4.3a: no shot simulation during a round. A demo round is not a round of golf, except in Competition, where the lock itself is what is shown
export const simLocked = (r: Pick<Round, "ended" | "demo"> | null, mode: string): boolean => !!r && !r.ended && (!r.demo || mode === "competition");

const NR = -1;

// NHR: stored events become engine events; "not recorded" is carried as a sentinel, never as zero
export function toEngine(e: StoredEvent): ScoreEv {
  const corr = e.kind === "correction" || !!e.supersedes || (e.resolves?.length ?? 0) > 0;
  return { id: e.id, playerId: e.playerId, hole: e.hole, strokes: e.strokes ?? NR, ts: e.ts, kind: corr ? "correction" : "score", ...(e.supersedes ? { supersedes: e.supersedes } : {}), ...(e.resolves ? { resolves: e.resolves } : {}) };
}

// NHR: cell type
export interface Cell {
  strokes: number | null;
  eventId: string;
  putts: number | null;
  penalties: number | null;
  conflict: string[] | null;
  history: StoredEvent[];
}

// NHR: resolve every player and hole; same answer whatever order the events arrived in
export function scorecard(events: StoredEvent[]): Map<string, Cell> {
  const byId = new Map(events.map((e) => [e.id, e]));
  const eng = events.map(toEngine);
  const clash = new Map(conflicts(eng).map((c) => [`${c.playerId}:${c.hole}`, c.heads.map((h) => h.id)]));
  const out = new Map<string, Cell>();
  for (const [k, r] of resolveScores(eng)) {
    const head = byId.get(r.eventId);
    out.set(k, { strokes: r.strokes === NR ? null : r.strokes, eventId: r.eventId, putts: head?.putts ?? null, penalties: head?.penalties ?? null, conflict: clash.get(k) ?? null, history: r.history.map((id) => byId.get(id)!).filter(Boolean) });
  }
  return out;
}

// NHR: the golf name for a score, used on the score buttons
export function scoreName(strokes: number, par: number): string {
  if (strokes === 1) return "Ace";
  const d = strokes - par;
  const names: Record<string, string> = { "-3": "Albatross", "-2": "Eagle", "-1": "Birdie", "0": "Par", "1": "Bogey", "2": "Double", "3": "Triple" };
  return names[String(d)] ?? `${d > 0 ? "+" : ""}${d}`;
}

// NHR: cell key
export const cellKey = (playerId: string, hole: number) => `${playerId}:${hole}`;

// NHR: new score type
export interface NewScore {
  round: Round;
  playerId: string;
  hole: number;
  strokes: number | null;
  source: StoredEvent["source"];
  putts?: number | null;
  penalties?: number | null;
  pickup?: boolean;
}

// NHR: build the next event; a change to an existing score is a correction that keeps the old one
export function scoreEvent(n: NewScore, current: Cell | undefined, id: string, ts: number): StoredEvent {
  if (n.strokes !== null && (!Number.isInteger(n.strokes) || n.strokes < 1 || n.strokes > 20)) throw new RangeError("strokes must be 1 to 20");
  const kind: StoredEvent["kind"] = n.strokes === null ? "not_recorded" : n.pickup ? "pickup" : current ? "correction" : "score";
  return { id, roundId: n.round.id, playerId: n.playerId, hole: n.hole, strokes: n.strokes, ts, kind, ...(current ? { supersedes: current.eventId } : {}), putts: n.putts ?? null, penalties: n.penalties ?? null, source: n.source, editor: "this phone" };
}

// NHR: pick one side of a conflict; both stay in history
export function resolveEvent(round: Round, cell: Cell, keepId: string, id: string, ts: number): StoredEvent {
  const keep = cell.history.find((e) => e.id === keepId);
  if (!keep || !cell.conflict) throw new Error("nothing to resolve");
  return { id, roundId: round.id, playerId: keep.playerId, hole: keep.hole, strokes: keep.strokes, ts, kind: "correction", resolves: cell.conflict, putts: keep.putts ?? null, penalties: keep.penalties ?? null, source: "tap", editor: "this phone" };
}
