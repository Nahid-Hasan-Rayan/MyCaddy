// NHR - Nahid Hasan Rayan
// green.test.ts: green distances
import { describe, it, expect } from "vitest";
import { greenDistances } from "../src/green";
import { fromMeters, type LatLng } from "../src/hazards";

const o: LatLng = { lat: 1.56, lng: 103.64 };
const green = (n0: number, n1: number): LatLng[] => [fromMeters(o, -10, n0), fromMeters(o, 10, n0), fromMeters(o, 10, n1), fromMeters(o, -10, n1)];

describe("green distances", () => {
  it("@R3 front, middle and back along the line to the centre", () => {
    const d = greenDistances(o, green(140, 160))!;
    expect(d.front).toBeCloseTo(140, 0);
    expect(d.middle).toBeCloseTo(150, 0);
    expect(d.back).toBeCloseTo(160, 0);
  });

  it("@R3 standing on the green gives a front of zero", () => {
    const d = greenDistances(fromMeters(o, 0, 150), green(140, 160))!;
    expect(d.front).toBe(0);
    expect(d.back).toBeGreaterThan(0);
  });

  it("@R3 no green polygon gives no distances", () => {
    expect(greenDistances(o, [])).toBeNull();
  });
});

describe("green centre", () => {
  it("@Q7 area centroid ignores extra vertices bunched on one edge", async () => {
    const { centroidOf } = await import("../src/green");
    const { toMeters } = await import("../src/hazards");
    const sq = [fromMeters(o, 0, 0), fromMeters(o, 1, 0), fromMeters(o, 2, 0), fromMeters(o, 3, 0), fromMeters(o, 20, 0), fromMeters(o, 20, 20), fromMeters(o, 0, 20)];
    const c = toMeters(o, centroidOf(sq));
    expect(c.x).toBeCloseTo(10, 1);
    expect(c.y).toBeCloseTo(10, 1);
  });
  it("@Q7 degenerate polygons fall back to the vertex mean", async () => {
    const { centroidOf } = await import("../src/green");
    const line = [fromMeters(o, 0, 0), fromMeters(o, 10, 0), fromMeters(o, 20, 0)];
    expect(centroidOf(line).lng).toBeCloseTo(fromMeters(o, 10, 0).lng, 9);
    expect(centroidOf(line.slice(0, 2)).lng).toBeCloseTo(fromMeters(o, 5, 0).lng, 9);
  });
});
