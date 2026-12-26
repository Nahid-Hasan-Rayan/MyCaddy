// NHR - Nahid Hasan Rayan
// demoData.ts: a seeded sample golfer, so every feature has something to show in a classroom demo
import { newCard, recordTee, type Card as RecallCard, type HoleArms, type Visit } from "../engine";
import type { Shot } from "./twin";
import type { PastRound } from "./history";
import type { CheckIn } from "./checkin";
import type { Board } from "../../../contracts/src";

// NHR: the same shape the app stores for a real golfer; kept under its own key so the two never mix
export interface DemoHistory {
  shots: Shot[];
  visits: Record<string, Visit[]>;
  arms: Record<string, HoleArms>;
  practice: { ts: number; drill: string; hits: number }[];
  recall: RecallCard[];
  rounds: { ts: number; gross: number; holes: number }[];
  past: PastRound[];
  checkins: CheckIn[];
}

const PARS = [4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 5, 4, 3, 4, 4, 3, 5, 4];
// NHR: a card that adds up to the round's score exactly: bogeys and doubles are put on the holes in a mixed order
function cardFor(gross: number, r: () => number): number[] {
  const out = [...PARS];
  for (let left = gross - PARS.reduce((a, b) => a + b, 0); left > 0; left--) {
    let i = Math.floor(r() * 18);
    while (out[i]! >= PARS[i]! + 3) i = (i + 1) % 18;
    out[i]!++;
  }
  return out;
}

// NHR: names for the simulated playing partners in a demo group round
export const DEMO_PLAYERS = ["Aina", "Ben", "Chen"] as const;

// NHR: the club whose recent shots are made shorter, so the drift note has something to show
export const DRIFT_CLUB = "7-iron";

const DAY = 86_400_000;

// NHR: small seeded random source, so the demo is the same on every phone and in every test
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(r: () => number): number {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

// NHR: a list of tee results with exactly the counts asked for, in a mixed order
function visitsOf(counts: Partial<Record<Visit, number>>, r: () => number): Visit[] {
  const out: Visit[] = [];
  for (const [k, n] of Object.entries(counts) as [Visit, number][]) for (let i = 0; i < n; i++) out.push(k);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

// NHR: tee plays as wins and losses against par, through the engine's own recorder
function armsOf(plays: [club: string, wins: number, losses: number][], par: number): HoleArms {
  let arms: HoleArms = {};
  for (const [club, w, l] of plays) {
    for (let i = 0; i < w; i++) arms = recordTee(arms, club, par, par);
    for (let i = 0; i < l; i++) arms = recordTee(arms, club, par + 1, par);
  }
  return arms;
}

// NHR: build the sample golfer from the clubs the golfer stated, ending at now
export function demoHistory(stated: Record<string, number>, now: number, seed = 7): DemoHistory {
  const r = seeded(seed);
  const shots: Shot[] = [];
  // NHR: like most golfers, this one thinks every club goes a little further than it does, so the twin has something to learn
  for (const [club, thought] of Object.entries(stated)) {
    const mean = thought * 0.93;
    const sd = Math.max(4, mean * 0.065);
    const n = 26;
    for (let i = 0; i < n; i++) {
      const ts = now - (60 - (i * 58) / n) * DAY - Math.floor(r() * 3_600_000);
      const recent = i >= n - 5;
      const shift = club === DRIFT_CLUB && recent ? -mean * 0.1 : 0;
      shots.push({ club, length: Math.round(mean + shift + normal(r) * sd), side: Math.round(normal(r) * Math.max(3, mean * 0.04)), ts });
    }
  }
  shots.sort((a, b) => a.ts - b.ts);

  const visits: Record<string, Visit[]> = {
    "1": visitsOf({ right: 7, ok: 2, left: 1 }, r),
    "5": visitsOf({ left: 6, ok: 3 }, r),
    "3": visitsOf({ ok: 2, left: 1, right: 1 }, r),
    "7": visitsOf({ ok: 3, short: 1 }, r),
  };

  const arms: Record<string, HoleArms> = {
    "1": armsOf([["Driver", 6, 4], ["3-wood", 6, 3], ["Hybrid", 3, 5]], 4),
    "3": armsOf([["Driver", 5, 4], ["3-wood", 6, 2]], 5),
    "5": armsOf([["Driver", 3, 6], ["Hybrid", 6, 2]], 4),
  };

  const drills: [string, number][] = [["ladder", 5], ["scatter", 4], ["updown", 3], ["ladder", 6], ["clock", 12], ["scatter", 6], ["updown", 4], ["lag", 7], ["ladder", 7]];
  const practice = drills.map(([drill, hits], i) => ({ ts: now - (drills.length - i) * DAY - 5 * 3_600_000, drill, hits })).reverse();

  const recall = [
    newCard("storm", "Thunder follows a flash within 30 seconds. What do you do?", ["Finish the hole", "Stop and go to the clubhouse", "Shelter under a tree"], 1, now - 2 * DAY),
    newCard("nr", "A hole you did not finish is recorded as:", ["Zero", "Not recorded", "Par"], 1, now - 2 * DAY),
    newCard("hole1", "On hole 1 your tee shots tend to finish:", ["Left", "Right", "Short"], 1, now - DAY),
    newCard("comp", "In a competition, which can a device show?", ["Club advice", "Distance to the green", "Slope"], 1, now - DAY),
  ];

  const rounds = [97, 94, 95, 91, 92, 89].map((gross, i) => ({ ts: now - (56 - i * 9) * DAY, gross, holes: 18 }));

  const order = PARS.map((_, i) => i + 1);
  const past: PastRound[] = rounds.map((x, i) => {
    const mine = cardFor(x.gross, r);
    return { id: `demo-${i}`, ts: x.ts, course: "Bukit Jalil Golf & Country Resort", tee: "white", order, players: [{ id: "p1", name: "You", me: true }, { id: "p2", name: DEMO_PLAYERS[i % 3]!, me: false }], strokes: { p1: mine, p2: cardFor(90 + Math.floor(r() * 14), r) }, putts: mine.map((s) => { const x = r(); return Math.max(1, Math.min(s - 1, x < 0.2 ? 1 : x > 0.9 ? 3 : 2)); }), fairways: PARS.map((p) => (p > 3 ? r() < 0.45 : null)) };
  });
  const checkins: CheckIn[] = past.map((p, i) => ({ id: `demo-c${i}`, ts: p.ts - 5 * 3_600_000, when: "before", round: p.id, ratings: { focus: 2 + Math.floor(r() * 4), confidence: 2 + Math.floor(r() * 3), stress: 1 + Math.floor(r() * 4) } }));
  return { shots, visits, arms, practice, recall, rounds, past, checkins };
}

// NHR: a believable score for a simulated partner on a hole, from the hole's par
export function partnerScore(par: number, player: number, hole: number, seed = 11): number {
  const r = seeded(seed * 1000 + player * 31 + hole);
  const x = r();
  const over = x < 0.12 ? -1 : x < 0.5 ? 0 : x < 0.85 ? 1 : 2;
  return Math.max(2, par + over);
}

// NHR: a lobby board to show in class, where nobody else is out playing; always labelled as a sample on the screen
export const sampleBoard = (now: number): Board => ({
  playing: 5, ready: 2,
  open: [
    { ref: "00000000000a", host: "Farid", course: "bukit-jalil", teeOff: Math.ceil((now + 25 * 60_000) / 300_000) * 300_000, holes: 18, mode: "play", tag: "relaxed", players: 3, spots: 1, here: true },
    { ref: "00000000000b", host: "Mei Ling", course: "bukit-jalil", teeOff: Math.ceil((now + 55 * 60_000) / 300_000) * 300_000, holes: 9, mode: "play", tag: "learning", players: 2, spots: 2, here: true },
    { ref: "00000000000c", host: "Suresh", course: "bukit-jalil", teeOff: null, holes: 18, mode: "competition", tag: null, players: 3, spots: 1, here: false },
  ],
});
