// NHR - Nahid Hasan Rayan
// smart.test.ts: live attention, drift notes, the proven-club wording and the before-round shot plan
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { attention } from "../src/core/attention";
import { driftNotes, type Shot } from "../src/core/twin";
import { untestedTee } from "../src/core/caddy";
import { planShot } from "../src/core/plan";
import { loadCourse } from "../src/core/course";
import { centroidOf, simulate, seeded, type LatLng } from "../src/engine";
import type { StoredEvent } from "../src/ports";

const NOW = 10_000_000;
const ev = (hole: number, minsAgo: number): StoredEvent => ({ id: `e${hole}-${minsAgo}`, roundId: "r", playerId: "p1", hole, strokes: 4, ts: NOW - minsAgo * 60_000, kind: "score", source: "tap", editor: "p1" });
const base = { now: NOW, ignoredAt: [] as number[], quietRequests: 0, events: [] as StoredEvent[], shotTimes: [] as number[], gateBlocks: false };

describe("live attention", () => {
  it("@S04 a calm golfer gets full answers, and says so", () => {
    const a = attention(base);
    expect(a.level).toBe("full");
    expect(a.reasons[0]).toMatch(/talks in full/);
  });

  it("@S04 closed answers, quiet requests, quick pace and a fresh shot make it brief or silent", () => {
    const busy = attention({ ...base, ignoredAt: [NOW - 60_000, NOW - 120_000], quietRequests: 1, events: [1, 2, 3, 4, 5].map((h) => ev(h, h * 2)), shotTimes: [NOW - 20_000] });
    expect(busy.score!).toBeGreaterThan(60);
    expect(busy.level).toBe("silent");
    expect(busy.reasons.length).toBeGreaterThanOrEqual(3);
    const some = attention({ ...base, ignoredAt: [NOW - 60_000, NOW - 90_000], quietRequests: 1 });
    expect(some.level).toBe("brief");
  });

  it("@S04 old signals fade: answers closed an hour ago do not count", () => {
    expect(attention({ ...base, ignoredAt: [NOW - 3_000_000, NOW - 3_100_000, NOW - 3_200_000] }).input.ignoredRecent).toBe(0);
  });

  it("@C6 in Competition the load score is inactive because the gate already blocks advice", () => {
    const a = attention({ ...base, gateBlocks: true, quietRequests: 3 });
    expect(a.score).toBeNull();
    expect(a.level).toBe("inactive");
  });
});

describe("drift notes", () => {
  const shots = (lengths: number[], club = "7-iron"): Shot[] => lengths.map((length, i) => ({ club, length, side: 0, ts: i }));
  const steady = Array.from({ length: 20 }, (_, i) => [138, 140, 136, 139, 137][i % 5]!);

  it("@R4 a clear change after 20 earlier shots is flagged with its size", () => {
    const notes = driftNotes(shots([...steady, 126, 125, 127, 124, 126]));
    expect(notes).toHaveLength(1);
    expect(notes[0]!.club).toBe("7-iron");
    expect(notes[0]!.delta).toBeLessThan(-8);
  });

  it("@R4 too few shots or practice shots alone flag nothing", () => {
    expect(driftNotes(shots([138, 139, 126, 125, 124, 126, 125]))).toEqual([]);
    expect(driftNotes([...shots(steady), ...shots([126, 125, 127, 124, 126]).map((s) => ({ ...s, practice: true }))])).toEqual([]);
  });
});

describe("tee learner wording", () => {
  it("@A108 Play mode shows which tee clubs have never been tried on a hole", () => {
    expect(untestedTee({ Driver: { wins: 5, losses: 4 } }, ["Driver", "3-wood", "Hybrid", "7-iron"])).toEqual(["3-wood", "Hybrid"]);
    expect(untestedTee(undefined, ["Driver"])).toEqual(["Driver"]);
  });
});

describe("before-round shot plan", () => {
  const course = loadCourse(JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8")));
  const hole = course.pack.holes.find((h) => h.hazards.some((z) => z.type === "water"))!;
  const from = (hole.line as LatLng[])[0]!;
  const aim = (hole.line as LatLng[])[1] ?? centroidOf(hole.green);
  const club = { mean: 200, sd: 18, across: 16, bias: 0 };

  it("@M07 every simulated ball is counted once and the shares add up to one", () => {
    const r = planShot(hole, from, aim, club, 1000, 3);
    const total = Object.values(r.share).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 9);
    expect(r.dots.length).toBe(250);
    expect(r.carry).toBe(200);
  });

  it("@M07 the same seed gives the same plan, so the demo is repeatable", () => {
    expect(planShot(hole, from, aim, club, 500, 9).share).toEqual(planShot(hole, from, aim, club, 500, 9).share);
  });

  it("@M07 a wider club sprays more balls away from the clear landing area", () => {
    const tight = planShot(hole, from, aim, { ...club, sd: 5, across: 4 }, 1000, 1);
    const wide = planShot(hole, from, aim, { ...club, sd: 35, across: 40 }, 1000, 1);
    expect(Math.abs(wide.share.clear - tight.share.clear) + Math.abs(wide.share.water - tight.share.water)).toBeGreaterThan(0.05);
  });

  it("@C6 the engine refuses to simulate during a round", () => {
    expect(() => simulate({ bearingDeg: 0, mean: 150, sdLength: 10, sdSide: 10, sideBias: 0, aimOffset: 0, wind: null, shots: 10, duringRound: true }, seeded(1))).toThrow(/before the round/);
  });
});
