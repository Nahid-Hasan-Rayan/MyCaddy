// NHR - Nahid Hasan Rayan
// leaders.test.ts: four golfers on one phone: scores in one breath, the running board, tokens, and the result to share
import { describe, expect, it } from "vitest";
import { groupScores, parText, playTokens, resultText, sayLeaders, standings } from "../src/core/leaders";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { caddyLabel, readSettings } from "../src/core/settings";
import type { Player } from "../src/core/round";

const P: Player[] = [{ id: "p1", name: "Nhr", me: true }, { id: "p2", name: "Ali", me: false }, { id: "p3", name: "Mei Ling", me: false }, { id: "p4", name: "Ben", me: false }];
const card = (rows: Record<string, (number | null)[]>) => (id: string, h: number) => rows[id]?.[h - 1] ?? null;
const order = [1, 2, 3, 4, 5, 6];
const par = () => 4;

describe("tokens", () => {
  it("@M03 the lowest score alone takes the hole, a tie carries over, worked out by hand", () => {
    const s = card({ p1: [4, 4, 5, 3], p2: [5, 4, 4, 5], p3: [5, 5, 4, 5], p4: [6, 6, 6, 6] });
    // NHR: hole 1 to Nhr (1), hole 2 tied, hole 3 tied, hole 4 to Nhr with the two before it (3)
    expect(playTokens(P, order, s)).toEqual({ won: { p1: 4, p2: 0, p3: 0, p4: 0 }, carried: 0, holes: [{ hole: 1, winner: "p1", worth: 1 }, { hole: 2, winner: null, worth: 1 }, { hole: 3, winner: null, worth: 2 }, { hole: 4, winner: "p1", worth: 3 }] });
  });
  it("@M03 a hole counts only when everyone has a score, and no token is ever lost or made up", () => {
    expect(playTokens(P, order, card({ p1: [3, 3], p2: [4, 4], p3: [5, 5], p4: [5, null] })).holes).toHaveLength(1);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) {
      const rows = Object.fromEntries(P.map((p) => [p.id, order.map(() => 3 + Math.floor(rnd() * 4))]));
      const t = playTokens(P, order, card(rows));
      expect(Object.values(t.won).reduce((a, b) => a + b, 0) + t.carried).toBe(order.length);
    }
    expect(playTokens([P[0]!], order, card({ p1: [4] })).holes).toEqual([]);
  });
});

describe("the board", () => {
  const s = card({ p1: [5, 5], p2: [4, 4, 4], p3: [4, 4], p4: [] });
  const rows = standings(P, order, par, s);
  it("@M03 ranks by score against par, shares a place on a tie, and puts players with no score last", () => {
    expect(rows.map((r) => [r.name, r.place, r.tied, r.toPar, r.holes])).toEqual([["Ali", 1, true, 0, 3], ["Mei Ling", 1, true, 0, 2], ["Nhr", 3, false, 2, 2], ["Ben", null, false, 0, 0]]);
    expect([parText(0), parText(3), parText(-2)]).toEqual(["E", "+3", "−2"]);
  });
  it("@M03 is said in one breath, and the shared text holds names and scores only", () => {
    const t = playTokens(P, order, s);
    expect(sayLeaders(rows, t, "en")).toBe("Ali and Mei Ling are tied for the lead at level par. You're 2 back.");
    expect(sayLeaders(rows, t, "ms")).toMatch(/seri di hadapan/);
    const text = resultText("Bukit Jalil", rows, t);
    expect(text).toContain("T1  Ali: 12 (E) after 3, 0 tokens");
    expect(text).toContain("-  Ben: no scores");
    expect(text).not.toMatch(/\d\.\d{3}/);
  });
});

describe("the whole group in one breath", () => {
  it("@S02 each name takes the number after it", () => {
    expect(groupScores("ali five ben six me four", P, 4)!.map((x) => [x.id, x.strokes])).toEqual([["p2", 5], ["p4", 6], ["p1", 4]]);
    expect(groupScores("mei ling got a bogey and i made par", P, 4)!.map((x) => [x.id, x.strokes])).toEqual([["p3", 5], ["p1", 4]]);
    for (const t of ["ali five", "ali and ben are late", "ali five ali six", "ali five ben", "how far is ali from the five", "ali fifty ben six"]) expect(groupScores(t, P, 4), t).toBeNull();
  });
  const c = { players: P, clubs: [], par: 4, hole: 7, lang: "en", caddyName: "Mango", inRound: true, pars: { 6: 3 }, now: 1 } as unknown as DialogContext;
  it("@S02 it is read back once, saved on a yes, and goes to the hole that was asked about", () => {
    const t = turn(fresh(), "Ali five, Ben six, me four", c);
    expect(t.say).toBe("Ali 5, Ben 6, You 4, on hole 7. Save it?");
    expect(turn(t.state, "yes", c).command).toEqual({ do: "scores", hole: 7, list: [{ playerId: "p2", name: "Ali", strokes: 5 }, { playerId: "p4", name: "Ben", strokes: 6 }, { playerId: "p1", name: "You", strokes: 4 }] });
    expect(turn(t.state, "no", c)).toMatchObject({ say: "Cancelled. Nothing saved." });
    expect(turn({ ...fresh(), pending: { kind: "hole_score", hole: 6 } }, "Ali par, me four", c).say).toBe("Ali 3, You 4, on hole 6. Save it?");
    for (const q of ["who's winning", "who is leading", "show me the leaderboard", "how many tokens do I have"]) expect(turn(fresh(), q, c).command, q).toEqual({ do: "leaders" });
  });
  it("@A53 asked about the slope, it says the data is missing and never guesses", () => {
    for (const q of ["is it uphill", "is this hole uphill or downhill", "which way does it slope", "which way does this green break", "what's the elevation", "how steep is it"]) expect(turn(fresh(), q, c).say, q).toMatch(/no slope for this course, so I won't guess/);
    for (const q of ["how do I hit from an uphill lie", "what is slope rating"]) expect(turn(fresh(), q, c).say ?? "", q).not.toMatch(/won't guess/);
  });
  it("@M02 the golfer may call it anything on screen, and the word that wakes it stays", () => {
    const s = readSettings({ caddyAlias: " Pak Din " });
    expect([caddyLabel(s), s.caddyName, caddyLabel(readSettings({}))]).toEqual(["Pak Din", "Mango", "Mango"]);
  });
});
