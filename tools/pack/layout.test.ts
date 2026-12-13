// NHR - Nahid Hasan Rayan
// layout.test.ts: Bukit Jalil pack builds, validates and agrees with the scorecard
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { buildFromLayout, parseScorecard, simplify, buffer, nearLine, type LayoutFeature } from "./layout";
import { CoursePack } from "../../contracts/src";
import { greenDistances } from "../../engine/src/green";
import { fromMeters, haversine } from "../../engine/src/hazards";
import { courseHandicap, strokesReceived } from "../../engine/src/handicap";

const dir = "tools/pack/fixtures/bukit-jalil/";
const features = JSON.parse(readFileSync(dir + "bukit_jalil_layout.geojson", "utf8")).features as LayoutFeature[];
const card = parseScorecard(readFileSync(dir + "bukit_jalil_scorecard.csv", "utf8"));
const { pack, report } = buildFromLayout(features, card, { id: "bukit-jalil", name: "Bukit Jalil" });

describe("Bukit Jalil layout import", () => {
  it("@A31 all 18 holes have a green, par and stroke index", () => {
    expect(report.holes).toBe(18);
    expect(report.greens).toBe(18);
    expect(pack.holes.reduce((a, h) => a + h.par, 0)).toBe(72);
    expect(new Set(pack.holes.map((h) => h.strokeIndex)).size).toBe(18);
  });
  it("@A31 mapped water matches the club scorecard on every hole", () => {
    expect(report.waterMismatch).toEqual([]);
    for (const n of [3, 4, 7, 15]) expect(pack.holes[n - 1]!.hazards.some((h) => h.type === "water")).toBe(false);
  });
  it("@A32 holes 14 and 17 are flagged: mapped line shorter than the card", () => {
    expect(report.mapShort).toEqual([14, 17]);
    expect(pack.holes[13]!.checks?.join(" ")).toMatch(/forward tee/);
  });
  it("@A32 the eight shared bunkers carry a check note", () => expect(report.checks).toBe(10));
  it("@C7 the built pack passes the contract", () => expect(CoursePack.safeParse(pack).success).toBe(true));
  it("@Q7 hole 1 middle-of-green distance from the mapped tee is plausible", () => {
    const h = pack.holes[0]!;
    const d = greenDistances(h.tee!, h.green)!;
    expect(d.middle).toBeGreaterThan(250);
    expect(d.middle).toBeLessThan(345);
    expect(d.front).toBeLessThan(d.back);
  });
  it("@A92 white tees course handicap for index 18 (slope 127, rating 69.3)", () => {
    expect(courseHandicap(18, 127, 69.3, 72)).toBe(18);
    expect(courseHandicap(18, 133, 72.1, 72)).toBe(21);
    expect(courseHandicap(10, 127, 69.3, 72)).toBe(9);
    expect(strokesReceived(courseHandicap(18, 127, 69.3, 72), pack.holes[0]!.strokeIndex!)).toBe(1);
  });
});

describe("scorecard cross-check", () => {
  it("@A32 a hole the card says is wet but the map shows dry is reported", () => {
    const edited = card.map((r) => (r.hole === 3 ? { ...r, waterSeen: true } : r));
    const r = buildFromLayout(features, edited, { id: "bj", name: "BJ" });
    expect(r.report.waterMismatch).toEqual([3]);
    expect(r.pack.holes[2]!.checks?.join(" ")).toMatch(/scorecard shows water/);
  });
});

describe("layout helpers", () => {
  it("@C7 scorecard needs its columns and numbers", () => {
    expect(() => parseScorecard("hole,par\n1,4")).toThrow(/stroke_index/);
    expect(() => parseScorecard("hole,par,stroke_index\n1,x,3")).toThrow(/bad number/);
    expect(() => parseScorecard("")).toThrow();
  });
  it("@C7 simplify keeps rings under the cap and short rings untouched", () => {
    const o = { lat: 3, lng: 101 };
    const ring = Array.from({ length: 500 }, (_, i) => fromMeters(o, 100 * Math.cos(i / 80), 100 * Math.sin(i / 80)));
    expect(simplify(ring, 200).length).toBeLessThanOrEqual(200);
    expect(simplify(ring.slice(0, 10))).toHaveLength(10);
  });
  it("@C7 a ditch buffer is about twice the half-width wide", () => {
    const o = { lat: 3, lng: 101 };
    const poly = buffer([o, fromMeters(o, 0, 100)], 3);
    expect(haversine(poly[0]!, poly[poly.length - 1]!)).toBeCloseTo(6, 1);
    expect(nearLine([fromMeters(o, 10, 50)], [o, fromMeters(o, 0, 100)])).toBeCloseTo(10, 1);
  });
});
