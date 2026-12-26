// NHR - Nahid Hasan Rayan
// rehearse.test.ts: playing a hole before the round: the ways to play it, a changed twin, the weather, penalties, and whether the advice scores lower
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { centroidOf, seeded, toMeters } from "../src/engine";
import { loadCourse } from "../src/core/course";
import { CALM } from "../src/core/lab";
import { AS_LOGGED, isChanged, judge, lesson, onTheDay, placeFor, plainRehearsal, playHole, playShot, puttOut, shaped, tuned, waysToPlay, worth, type Played, type Stand } from "../src/core/rehearse";
import { teeSpot } from "../src/core/shot";
import { bagModels } from "../src/core/twin";
import { DEFAULT_STATED } from "../src/core/settings";
import { rounds } from "../../tools/evidence/rehearse-eval";

const course = loadCourse(JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8")));
const bag = bagModels(DEFAULT_STATED, []);
const setUp = (n: number) => { const h = course.pack.holes.find((x) => x.n === n)!, pin = centroidOf(h.green); return { r: plainRehearsal(h, pin, bag, 18), tee: { at: teeSpot(h, h.lengths?.white ?? null)!, lie: "fairway", strokes: 0, done: false } as Stand }; };

describe("ways to play a hole", () => {
  it("@S06 every hole offers one to three different clubs, the lowest score first", () => {
    for (const h of course.pack.holes) {
      const { r, tee } = setUp(h.n), w = waysToPlay(r, tee);
      expect(w.length, `hole ${h.n}`).toBeGreaterThan(0);
      expect(new Set(w.map((x) => x.club)).size).toBe(w.length);
      expect(w[0]!.name).toBe("Lowest score");
      for (const x of w) expect(x.strokes, `${h.n} ${x.club}`).toBeGreaterThanOrEqual(w[0]!.strokes - 0.03);
    }
  });
  it("@S06 a golfer's own idea is judged by the same rule, and a silly one costs more", () => {
    const { r, tee } = setUp(1), w = waysToPlay(r, tee)[0]!;
    expect(judge(r, tee, w.club, w.angle).strokes).toBeCloseTo(w.strokes, 1);
    expect(judge(r, tee, w.club, w.angle + 0.5).strokes).toBeGreaterThan(w.strokes + 0.4);
    expect(judge(r, tee, "SW", w.angle).strokes).toBeGreaterThan(w.strokes + 0.3);
  });
  it("@S06 following the suggestion scores lower than aiming at every flag", () => {
    expect(rounds(8, 18, "suggested", 3)).toBeLessThan(rounds(8, 18, "pin", 3) - 0.5);
  }, 60_000);
});

describe("a twin of the golfer's own making", () => {
  it("@M08 distance, spread and miss change the bag, and nothing changes the logged one", () => {
    const seven = (s: Partial<typeof AS_LOGGED>) => tuned(bag, { ...AS_LOGGED, ...s }).find((m) => m.club === "7-iron")!, was = bag.find((m) => m.club === "7-iron")!;
    expect(tuned(bag, AS_LOGGED)).toBe(bag);
    expect(seven({ longer: 10 }).mean).toBeCloseTo(was.mean * 1.1, 6);
    expect(seven({ wider: -50 }).across).toBeCloseTo(was.across / 2, 6);
    expect(seven({ miss: 15 }).bias).toBeCloseTo(13.8, 6);
    expect([isChanged(AS_LOGGED), isChanged({ ...AS_LOGGED, shape: "draw" })]).toEqual([false, true]);
    expect(bag.find((m) => m.club === "7-iron")!.bias).toBe(0);
  });
  it("@M08 a golfer who misses right is told to aim further left", () => {
    const { r, tee } = setUp(1);
    const plain = waysToPlay(r, tee)[0]!, right = waysToPlay({ ...r, models: tuned(bag, { ...AS_LOGGED, miss: 20 }) }, tee).find((w) => w.club === plain.club)!;
    expect(right.right).toBeLessThan(plain.right - 8);
  });
  it("@M08 a steadier twin needs fewer strokes, a wilder one more", () => {
    const { r, tee } = setUp(10), best = (wider: number) => waysToPlay({ ...r, models: tuned(bag, { ...AS_LOGGED, wider }) }, tee)[0]!.strokes;
    expect(best(-40)).toBeLessThan(best(0));
    expect(best(40)).toBeGreaterThan(best(0));
  });
  it("@M08 wind and lie reach the advice, and the driver stays away from the trees", () => {
    const mean = (l: ReturnType<typeof onTheDay>, c: string) => l.find((m) => m.club === c)!.mean;
    expect(mean(onTheDay(bag, { ...CALM, along: -6 }, "fairway"), "7-iron")).toBeLessThan(mean(bag, "7-iron") - 6);
    expect(onTheDay(bag, { ...CALM, across: 6 }, "fairway").find((m) => m.club === "Driver")!.bias).toBeGreaterThan(5);
    expect(onTheDay(bag, CALM, "fairway")).toEqual(bag);
    expect(onTheDay(bag, CALM, "trees").some((m) => m.club === "Driver")).toBe(false);
    expect(shaped("draw", 1)).toEqual({ face: 1, path: 2.6 });
    expect(shaped("draw", -1)).toEqual({ face: -1, path: -2.6 });
  });
});

describe("playing it", () => {
  it("@S06 every hole can be finished, strokes add up, and costs explain the score", () => {
    for (const h of course.pack.holes) for (const seed of [1, 2]) {
      const { r, tee } = setUp(h.n), p = playHole(r, tee.at, seeded(seed * 50 + h.n), (w) => w[0]!);
      expect(p.at(-1)!.to.done, `hole ${h.n}`).toBe(true);
      const from = judge(r, tee, p[0]!.club, p[0]!.angle).strokes;
      expect(p.reduce((a, x) => a + x.cost, 0) + from, `hole ${h.n}`).toBeCloseTo(p.at(-1)!.to.strokes, 6);
    }
  });
  it("@S06 water costs a stroke and a drop on dry ground, out of bounds a stroke and the same place again", () => {
    const { r, tee } = setUp(1);
    const wall = (type: "water" | "ob") => { const m = 0.0009, o = tee.at; return { ...r, hole: { ...r.hole, hazards: [{ id: "x", type, polygon: [{ lat: o.lat + m, lng: o.lng - 0.05 }, { lat: o.lat + m, lng: o.lng + 0.05 }, { lat: o.lat + 0.05, lng: o.lng + 0.05 }, { lat: o.lat + 0.05, lng: o.lng - 0.05 }] }] } }; };
    const north = { kind: "full" as const, club: "Driver", angle: 0 };
    const wet = playShot(wall("water"), tee, north, () => 0.5);
    expect([wet.lie, wet.to.strokes]).toEqual(["water", 2]);
    const v = toMeters(tee.at, wet.to.at);
    expect(v.y).toBeGreaterThan(80);
    expect(v.y).toBeLessThan(101);
    const out = playShot(wall("ob"), tee, north, () => 0.5);
    expect([out.lie, out.to.strokes, out.to.at]).toEqual(["ob", 2, tee.at]);
  });
  it("@S06 putts are at least one, and the lesson names the shot that cost most", () => {
    const { r } = setUp(1), on: Stand = { at: r.pin, lie: "green", strokes: 3, done: false };
    for (let i = 0; i < 20; i++) expect(puttOut(r, on, seeded(i)).to.strokes).toBeGreaterThanOrEqual(4);
    const shot = (cost: number, strokes: number, club: string): Played => ({ club, angle: 0, flight: null, from: on, to: { ...on, strokes, done: strokes === 5 }, lie: "rough", cost, text: "", left: 0 });
    const l = lesson([shot(0.1, 1, "Driver"), shot(0.8, 2, "7-iron"), shot(0.2, 5, "Putter")], 4, 4.6);
    expect(l).toEqual({ total: 5, worst: 1, text: "5 strokes, a bogey. From the tee this hole is worth 4.6 to you. Shot 2, the 7-iron, cost the most: 0.8 strokes." });
    expect(worth(r, { ...on, done: true })).toBe(0);
  });
  it("@S06 the picture turns the real hole so that the shot goes straight ahead", () => {
    const { r, tee } = setUp(1), v = toMeters(tee.at, r.pin), p = placeFor(r.hole, r.pin, tee.at, Math.atan2(v.x, v.y));
    expect(p.pin[0]).toBeCloseTo(Math.hypot(v.x, v.y), 6);
    expect(p.pin[1]).toBeCloseTo(0, 6);
    expect(p.hazards).toHaveLength(r.hole.hazards.length);
  });
});
