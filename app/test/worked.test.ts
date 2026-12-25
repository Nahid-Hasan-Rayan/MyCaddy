// NHR - Nahid Hasan Rayan
// worked.test.ts: small cases with answers worked out by hand, most of them for mistakes that the older tests let through
import { describe, expect, it } from "vitest";
import { fromMeters, toMeters, type LatLng } from "../src/engine";
import { whyCall } from "../src/core/callText";
import type { PackHole } from "../src/core/course";
import { FixWindow } from "../src/core/distance";
import { groupScores, playTokens, sayLeaders, standings } from "../src/core/leaders";
import type { Player } from "../src/core/round";
import { callShot, middleOf, type Call, type Lie } from "../src/core/shot";
import { clubModel, driftNotes, pickClub, type ClubModel, type Shot } from "../src/core/twin";

const O: LatLng = { lat: 3.05, lng: 101.68 };
const at = (x: number, y: number) => fromMeters(O, x, y);
const box = (x0: number, x1: number, y0: number, y1: number) => [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)];
// NHR: a straight hole going north, with a green 24 m square around the pin
const hole = (length: number, hazards: { type: Lie; polygon: LatLng[] }[] = []) =>
  ({ n: 1, par: 4, tee: at(0, 0), line: [at(0, 0), at(0, length)], green: box(-12, 12, length - 12, length + 12), hazards: hazards.map((h, i) => ({ id: `h${i}`, ...h })), source: "surveyed" }) as unknown as PackHole;
// NHR: a club with exactly the spread a case needs; zero spread lands every ball on one spot
const club = (mean: number, o: Partial<ClubModel> = {}): ClubModel => ({ club: "Test", stated: mean, mean, sd: 0, across: 0, bias: 0, count: 0, quality: "starter", ...o });
const call = (h: PackHole, models: ClubModel[], gps = 0, from = at(0, 0)) => callShot({ hole: h, from, pin: middleOf(h), gps, models, handicap: 18 })!;

// NHR: strokes to finish for an 18 handicap from d metres, off the green: 2.35 + 0.008 x 18 + (0.0058 + 0.00008 x 18) x d
const left = (d: number) => 2.494 + 0.00724 * d;
// NHR: and on the green, about the putts to come
const putts = (d: number) => 1 + 1.05 * (1 - Math.exp(-d / 3)) + 0.012 * d;
// NHR: the share of shots at each of the points a spread is stood in for by
const shares = (n: number, step: number) => {
  const z = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step);
  const all = z.reduce((a, x) => a + Math.exp((-x * x) / 2), 0);
  return z.map((x) => ({ z: x, share: Math.exp((-x * x) / 2) / all }));
};

describe("the caddy's call, worked by hand", () => {
  it("@M06 a ball in the middle of the fairway costs this shot and what is left, and nothing else", () => {
    expect(call(hole(400), [club(200)]).strokes).toBeCloseTo(1 + left(200), 3);
  });

  it("@M07 a ball out of bounds is played again from the same spot with one stroke added", () => {
    const c = call(hole(400, [{ type: "ob", polygon: box(-300, 300, 100, 300) }]), [club(200)]);
    expect(c.strokes).toBeCloseTo(1 + 1 + left(400), 3);
  });

  it("@M06 the fairway is 16 m each side of the middle, and beyond it the rough costs a quarter of a stroke", () => {
    // NHR: a side spread of 9 m puts the points at 0, 3.6, 7.2, 10.8, 14.4, 18 and 21.6 m, so the last two each side are in the rough
    const want = shares(13, 0.4).reduce((a, p) => a + p.share * (left(Math.hypot(9 * p.z, 200)) + (Math.abs(9 * p.z) > 16 ? 0.25 : 0)), 1);
    expect(call(hole(400), [club(200, { across: 9 })]).strokes).toBeCloseTo(want, 3);
  });

  it("@M06 more than 34 m from the middle it is trees, and they cost 0.8 of a stroke", () => {
    // NHR: a side spread of 19 m: points at 22.8 and 30.4 m are rough, 38 and 45.6 m are trees
    const lie = (x: number) => (x > 34 ? 0.8 : x > 16 ? 0.25 : 0);
    const want = shares(13, 0.4).reduce((a, p) => a + p.share * (left(Math.hypot(19 * p.z, 200)) + lie(Math.abs(19 * p.z))), 1);
    expect(call(hole(400), [club(200, { across: 19 })]).strokes).toBeCloseTo(want, 3);
  });

  it("@M07 sand costs half a stroke and water one and a quarter", () => {
    const inside = (type: Lie) => call(hole(400, [{ type, polygon: box(-300, 300, 100, 300) }]), [club(200)]).strokes;
    expect(inside("bunker")).toBeCloseTo(1 + left(200) + 0.5, 3);
    expect(inside("water")).toBeCloseTo(1 + left(200) + 1.25, 3);
  });

  it("@M06 a shot that cannot get back to the short grass pays 0.15 more, so a club that can is preferred", () => {
    // NHR: 30 m left of the middle with a 20 m club: the ball stays in the rough whatever the aim
    expect(call(hole(400), [club(20)], 0, at(-30, 0)).strokes).toBeCloseTo(1 + left(Math.hypot(30, 400) - 20) + 0.25 + 0.15, 3);
  });

  it("@Q7 GPS error counts in full along the shot and half to the side", () => {
    let want = 1;
    for (const a of shares(7, 0.7)) for (const b of shares(13, 0.4)) want += a.share * b.share * (left(Math.hypot(9 * b.z, 200 - 18 * a.z)) + (Math.abs(9 * b.z) > 16 ? 0.25 : 0));
    expect(call(hole(400), [club(200)], 18).strokes).toBeCloseTo(want, 3);
  });

  it("@M06 the next club is named only when one gets there", () => {
    const next = (second: number) => call(hole(400), [club(200, { club: "Driver" }), club(second, { club: "3-wood" })]).next;
    expect(next(150)).toBeNull();
    expect(next(192)).toBe("3-wood");
  });

  it("@M07 where sand and green are drawn over each other, it is sand", () => {
    const sand = (h: PackHole) => call(h, [club(150)]).options[0]!.sand;
    expect(sand(hole(150))).toBe(0);
    expect(sand(hole(150, [{ type: "bunker", polygon: box(-300, 300, 138, 162) }]))).toBeCloseTo(1, 9);
  });

  it("@M06 coming up short of a green that can be reached costs 0.012 a metre, and never more than 0.3", () => {
    const short = (mean: number) => call(hole(150), [club(150, { club: "There" }), club(mean, { club: "Short" })]).options.find((o) => o.club === "Short")!.strokes;
    expect(short(130)).toBeCloseTo(1 + left(20) + 15 * 0.012, 3);
    expect(short(100)).toBeCloseTo(1 + left(50) + 0.3, 3);
  });

  it("@M06 beside the green, within 22 m of the pin, is short grass", () => {
    // NHR: 4 m short of the pin, so every point is still before the end of the hole's centre line and at most 21.97 m from the pin
    const want = shares(13, 0.4).reduce((a, p) => a + p.share * (Math.abs(9 * p.z) < 12 ? putts : left)(Math.hypot(9 * p.z, 4)), 1);
    expect(call(hole(150), [club(146, { across: 9 })]).strokes).toBeCloseTo(want, 3);
  });

  it("@M06 past the green is open ground at first and trees only a long way back", () => {
    const past = (m: number) => call(hole(300), [club(300 + m)]).strokes;
    expect(past(25)).toBeCloseTo(1 + left(25), 3);
    expect(past(40)).toBeCloseTo(1 + left(40) + 0.25, 3);
    expect(past(50)).toBeCloseTo(1 + left(50) + 0.8, 3);
  });

  it("@M06 a part swing is meant to go exactly the distance, straight, with 16% and 9% of it as spread", () => {
    let want = 1;
    for (const a of shares(7, 0.7)) for (const b of shares(13, 0.4)) {
      const x = 4.5 * b.z, y = 8 * a.z;
      want += a.share * b.share * (Math.abs(x) < 12 && Math.abs(y) < 12 ? putts : left)(Math.hypot(x, y));
    }
    const c = call(hole(50), [club(100, { bias: 30 })]);
    expect([c.kind, c.right]).toEqual(["pitch", 0]);
    expect(c.strokes).toBeCloseTo(want, 3);
  });

  it("@M08 the side to miss counts the golfer's own habit", () => {
    const miss = (bias: number) => call(hole(150), [club(150, { across: 6, bias })]).miss;
    expect([miss(25), miss(0), miss(-25)]).toEqual(["left", null, "right"]);
  });

  it("@M06 a quarter of a stroke is said as one shot in four, and a hundredth as nearly the same", () => {
    const why = (gain: number) => whyCall({ options: [{ club: "A", strokes: 3, water: 0, sand: 0 }, { club: "B", strokes: 3 + gain, water: 0, sand: 0 }] } as unknown as Call, { lang: "en" });
    expect(why(0.25)).toBe("Compared with your B: it saves about one stroke in every 4 shots like this.");
    expect(why(0.01)).toBe("Compared with your B: nearly the same, so either is fine.");
  });

  it("@M07 a weak position widens the spread, so more shots reach the water", () => {
    // NHR: water ends 13 m short of a 150 m club. A 6 m spread puts one point of seven in it; with 8 m of GPS error the spread is 10 m and puts two there
    const h = hole(150, [{ type: "water", polygon: box(-300, 300, 100, 137.5) }]);
    const p = shares(7, 0.7);
    const wet = (gps: number) => call(h, [club(150, { sd: 6 })], gps).options[0]!.water;
    expect(wet(0)).toBeCloseTo(p[0]!.share, 6);
    expect(wet(8)).toBeCloseTo(p[0]!.share + p[1]!.share, 6);
  });

  it("@M08 a golfer who always finishes right is aimed left, and the other way round", () => {
    const aim = (bias: number) => call(hole(150), [club(150, { sd: 6, across: 6, bias })]).right;
    expect(aim(20)).toBeLessThan(-12);
    expect(aim(-20)).toBeGreaterThan(12);
  });

  it("@M06 an aim that saves next to nothing is not worth saying, so the pin stays the target", () => {
    expect(call(hole(150), [club(150, { sd: 6, across: 6, bias: 2 })]).right).toBe(0);
  });

  it("@M06 a club that flies far past the green is never offered", () => {
    const names = (long: number) => call(hole(150), [club(130, { club: "Short" }), club(long, { club: "Long" })]).options.map((o) => o.club).sort();
    expect(names(200)).toEqual(["Short"]);
    expect(names(165)).toEqual(["Long", "Short"]);
  });
});

describe("distances and the club twin, worked by hand", () => {
  it("@Q7 a fix with five times the error counts one part in twenty-five", () => {
    const w = new FixWindow();
    w.push({ ...at(0, 0), radius68: 2, ts: 0 });
    w.push({ ...at(8, 0), radius68: 10, ts: 1000 });
    expect(toMeters(at(0, 0), w.position()!.at).x).toBeCloseTo(8 / 26, 2);
  });

  it("@Q7 standing still keeps the average, and walking on starts a new one", () => {
    // NHR: with 4 m accuracy the limit is 4 + 4 = 8 m
    const count = (step: number) => {
      const w = new FixWindow();
      w.push({ ...at(0, 0), radius68: 4, ts: 0 });
      w.push({ ...at(step, 0), radius68: 4, ts: 1000 });
      return w.count;
    };
    expect([count(7), count(9)]).toEqual([2, 1]);
  });

  it("@Q7 the accuracy claimed is the middle one, not the best", () => {
    const w = new FixWindow();
    [3, 12, 5].forEach((radius68, i) => w.push({ ...at(0, 0), radius68, ts: i * 1000 }));
    expect(w.position()!.radius68).toBe(5);
  });

  it("@M08 only shots on the course can say that a club has changed", () => {
    const list = (practice: boolean): Shot[] => Array.from({ length: 25 }, (_, i) => ({ club: "7-iron", length: i < 20 ? 119 + (i % 3) : 90, side: 0, ts: i, practice: practice && i >= 20 }));
    expect(driftNotes(list(false)).map((n) => n.club)).toEqual(["7-iron"]);
    expect(driftNotes(list(true))).toEqual([]);
  });

  it("@M08 with no shots yet the spread is 18% of the stated distance, and half that to the side", () => {
    const m = clubModel("7-iron", 100, []);
    expect([m.mean, m.sd, m.across]).toEqual([100, 18, 9]);
  });
  it("@M06 between two clubs it leans 4 m towards the longer, because short is the common miss", () => {
    // NHR: 140 and 160 m clubs change over at 148 m
    expect(pickClub([club(140), club(160)], 149)!.mean).toBe(160);
    expect(pickClub([club(140), club(160)], 147)!.mean).toBe(140);
  });

  const shots = (n: number, practice: boolean): Shot[] => Array.from({ length: n }, (_, i) => ({ club: "7-iron", length: 120, side: 0, ts: i, practice }));
  it("@M08 five shots of 120 m against a stated 100 m meet halfway, at 110 m", () => {
    const m = clubModel("7-iron", 100, shots(5, false));
    expect([m.count, m.mean]).toEqual([5, 110]);
  });
  it("@M08 ten practice shots weigh as much as five on the course", () => {
    const m = clubModel("7-iron", 100, shots(10, true));
    expect([m.count, m.mean]).toEqual([5, 110]);
  });
});

describe("the group on one phone, worked by hand", () => {
  const P: Player[] = [{ id: "a", name: "Ali", me: false }, { id: "b", name: "Ben", me: false }];
  it("@M03 the board waits at a hole that is not finished, even when a later one is", () => {
    const card: Record<string, (number | null)[]> = { a: [4, null, 3], b: [5, 4, 5] };
    const t = playTokens(P, [1, 2, 3], (id, h) => card[id]![h - 1]!);
    expect(t.holes).toEqual([{ hole: 1, winner: "a", worth: 1 }]);
    expect(t.won).toEqual({ a: 1, b: 0 });
  });
  it("@M03 strokes behind are counted from the leader, not from par", () => {
    const three: Player[] = [{ id: "me", name: "Nhr", me: true }, ...P];
    const card: Record<string, number> = { me: 5, a: 3, b: 6 };
    const strokes = (id: string) => card[id]!;
    expect(sayLeaders(standings(three, [1], () => 4, strokes), playTokens(three, [1], strokes), "en")).toMatch(/^Ali leads at 1 under\. You're 2 back\./);
  });
  it("@S02 a score of nought or above twenty is not taken for a score", () => {
    expect(groupScores("ali 20 ben 1", P, 4)!.map((x) => x.strokes)).toEqual([20, 1]);
    for (const t of ["ali 21 ben 5", "ali 5 ben 0", "ali 55 ben 4"]) expect(groupScores(t, P, 4), t).toBeNull();
  });
});
