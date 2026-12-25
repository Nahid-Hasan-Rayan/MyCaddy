// NHR - Nahid Hasan Rayan
// history.test.ts: past rounds, statistics that never count a missing value, the estimate for each hole, and optional check-ins
import { describe, expect, it } from "vitest";
import { golfStats, holeForecast, practiceStats, toPast, type PastRound } from "../src/core/history";
import { attach, idea, isEmpty, link, patterns, trial, type CheckIn } from "../src/core/checkin";
import { demoHistory } from "../src/core/demoData";
import { DEFAULT_STATED, readSettings } from "../src/core/settings";
import { cellKey, type Cell, type Round } from "../src/core/round";
import { fresh, turn, type DialogContext } from "../src/core/dialog";

const order = Array.from({ length: 18 }, (_, i) => i + 1);
const par = (h: number) => (h % 3 === 0 ? 3 : 4);
const round = (id: string, ts: number, s: (number | null)[], putts: (number | null)[] = order.map(() => null), fairways: (boolean | null)[] = order.map(() => null)): PastRound => ({ id, ts, course: "C", tee: "white", order, players: [{ id: "p1", name: "You", me: true }], strokes: { p1: s }, putts, fairways });
const flat = (n: number) => order.map(() => n);

describe("past rounds", () => {
  it("@M03 keeps every player's card as it was played, with gaps left as gaps", () => {
    const r = { id: "r", tee: "white", holes: 18, start: 1, startedAt: 0, players: [{ id: "p1", name: "You", me: true }, { id: "p2", name: "Ali", me: false }] } as unknown as Round;
    const cell = (strokes: number | null, putts: number | null = null) => ({ strokes, putts }) as unknown as Cell;
    const p = toPast(r, "C", [1, 2, 3], new Map([[cellKey("p1", 1), cell(5, 2)], [cellKey("p1", 3), cell(null)], [cellKey("p2", 2), cell(4)]]), new Map([[1, true]]), 9);
    expect([p.strokes, p.putts, p.fairways, p.ts]).toEqual([{ p1: [5, null, null], p2: [null, 4, null] }, [2, null, null], [true, null, null], 9]);
  });

  it("@M08 averages use complete rounds only, and a missing value is never a zero", () => {
    const half = order.map((h) => (h <= 9 ? 5 : null));
    const g = golfStats([round("a", 1, flat(5)), round("b", 2, flat(4)), round("c", 3, half)], par);
    expect([g.rounds, g.complete, g.average, g.putts, g.greens, g.fairways]).toEqual([3, 2, { value: 81, of: 2 }, null, null, null]);
    expect(g.spread).toBeCloseTo(Math.sqrt(2 * 9 ** 2), 9);
  });

  it("@M08 greens are worked out from the score and the putts, by hand", () => {
    // NHR: a par 4 in four with two putts was on the green in two; in four with one putt it was not
    const g = golfStats([round("a", 1, flat(4), order.map((h) => (h === 1 ? 2 : h === 2 ? 1 : null)), order.map((h) => (h === 1 ? true : h === 2 ? false : h === 3 ? true : null)))], par);
    expect([g.putts, g.greens]).toEqual([{ value: 27, of: 2 }, { value: 0.5, of: 2 }]);
    expect(g.fairways).toEqual({ value: 0.5, of: 2 });
  });

  it("@M08 practice uses the golfer's own numbers only once there are enough", () => {
    const typical = { fairways: [6, 14], greens: [4, 18], upDowns: [3, 12], putts: 34 } as Parameters<typeof practiceStats>[1];
    expect(practiceStats(golfStats([round("a", 1, flat(5), order.map((h) => (h < 5 ? 2 : null)))], par), typical).own).toEqual([]);
    const own = practiceStats(golfStats([round("a", 1, flat(5), flat(3))], par), typical);
    expect([own.own, own.stats.putts, own.stats.greens, own.stats.upDowns]).toEqual([["putts", "greens"], 54, [12, 18], [3, 12]]);
  });

  it("@M08 the estimate for a hole starts at the handicap and moves towards the golfer's own scores", () => {
    const cards = order.map((h) => ({ hole: h, par: 4, strokeIndex: h }));
    const none = holeForecast(cards, 18, [], "C"), some = holeForecast(cards, 18, [1, 2, 3].map((k) => round(`${k}`, k, flat(8))), "C");
    expect([none[0]!.expected, none[0]!.rounds]).toEqual([5.3, 0]);
    expect([some[0]!.expected, some[0]!.rounds]).toEqual([(5.3 * 3 + 24) / 6, 3]);
    expect(holeForecast(cards, 18, [round("x", 1, flat(8))], "another course")[0]!.rounds).toBe(0);
  });

  it("@M10 the sample golfer's cards add up to the scores shown", () => {
    const d = demoHistory(DEFAULT_STATED, 1_800_000_000_000);
    d.past.forEach((p, i) => expect(p.strokes.p1!.reduce<number>((a, b) => a + b!, 0)).toBe(d.rounds[i]!.gross));
    for (const p of d.past) p.putts.forEach((x, k) => expect(x!).toBeLessThan(p.strokes.p1![k]!));
  });
});

describe("check-ins", () => {
  const c = (i: number, focus: number, when: CheckIn["when"] = "before"): CheckIn => ({ id: `c${i}`, ts: i * 86_400_000, when, round: `r${i}`, ratings: { focus } });
  it("@C5 are off until agreed to, and an empty one is a skip", () => {
    expect(readSettings({}).checkins).toBe(false);
    expect([isEmpty({ ratings: {} }), isEmpty({ ratings: { focus: undefined } }), isEmpty({ ratings: { stress: 1 } })]).toEqual([true, true, false]);
  });
  it("@M08 one made before play goes with the round that ends the same day, and no other", () => {
    const l: CheckIn[] = [{ ...c(1, 3), round: null, ts: 0 }, { ...c(2, 3), round: null, ts: 90_000_000 }];
    expect(attach(l, "now", 100_000_000).map((x) => x.round)).toEqual([null, "now"]);
    expect(attach(l, "late", 300_000_000).map((x) => x.round)).toEqual([null, null]);
  });
  it("@A53 nothing is said about a pattern before ten rounds, and never as a cause", () => {
    const days = Array.from({ length: 14 }, (_, i) => i), f = (i: number) => 1 + (i % 5);
    const gross = new Map(days.map((i) => [`r${i}`, 100 - 3 * f(i)]));
    expect(patterns(days.slice(0, 9).map((i) => c(i, f(i))), gross)).toEqual(["Not enough data yet: 9 of 10 rounds with a check-in before play and a full score."]);
    const said = patterns(days.map((i) => c(i, f(i))), gross);
    expect(said[0]).toMatch(/tended to be lower on days you rated focus higher, over 14 rounds\. A pattern, not proof/);
    expect(patterns(days.map((i) => c(i, 3)), gross)[0]).toMatch(/No clear pattern/);
    expect(patterns(days.map((i) => c(i, f(i), "after")), gross)[0]).toMatch(/Not enough/);
  });
  it("@M08 the test of its worth looks only at later rounds: a real link helps, noise does not", () => {
    const days = Array.from({ length: 40 }, (_, i) => i), f = (i: number) => 1 + ((i * 7) % 5);
    const real = trial(days.map((i) => c(i, f(i))), new Map(days.map((i) => [`r${i}`, 100 - 3 * f(i)])), "focus")!;
    expect(real.with).toBeLessThan(real.without * 0.5);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const noise = trial(days.map((i) => c(i, f(i))), new Map(days.map((i) => [`r${i}`, 85 + 10 * rnd()])), "focus")!;
    expect(noise.with).toBeGreaterThan(noise.without * 0.9);
    expect(trial(days.slice(0, 11).map((i) => c(i, f(i))), new Map(days.map((i) => [`r${i}`, 90 + i])), "focus")).toBeNull();
    expect(link([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 9);
  });
  it("@M08 ideas are for practice, and nothing is made up without a rating", () => {
    expect(idea(undefined)).toBeNull();
    expect(idea({ ...c(1, 5) })).toBeNull();
    expect(idea({ ...c(1, 3), ratings: { stress: 5 } })).toMatch(/Next practice/);
  });
  it("@S02 past rounds open by voice", () => {
    const x = { players: [{ id: "p1", name: "You", me: true }], clubs: [], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: false, now: 1 } as unknown as DialogContext;
    for (const q of ["show my rounds", "past rounds", "my statistics"]) expect(turn(fresh(), q, x).command, q).toEqual({ do: "go", tab: "improve", view: "rounds" });
  });
});
