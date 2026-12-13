// NHR - Nahid Hasan Rayan
// simulate.test.ts: wind direction, Rule 4.3a guards and Monte Carlo spread
import { describe, it, expect } from "vitest";
import { simulate, windComponents, windCarry, landingShare, type SimInput } from "../src/simulate";
import { seeded } from "../src/rng";

const base: SimInput = { bearingDeg: 0, mean: 200, sdLength: 12, sdSide: 10, sideBias: 0, aimOffset: 0, wind: null, shots: 500, duringRound: false };

describe("shot simulator", () => {
  it("@A106 wind from ahead is a headwind, from the right pushes left", () => {
    expect(windComponents(0, { speed: 5, fromDeg: 0, source: "forecast" }).head).toBeCloseTo(5, 6);
    expect(windComponents(0, { speed: 5, fromDeg: 90, source: "forecast" }).cross).toBeCloseTo(-5, 6);
  });
  it("@A106 headwind shortens more than tailwind lengthens", () => {
    expect(200 - windCarry(200, 5)).toBeGreaterThan(windCarry(200, -5) - 200);
    expect(windCarry(200, -5)).toBeCloseTo(211, 6);
    expect(windCarry(200, 5)).toBeCloseTo(178, 6);
  });
  it("@C6 refuses during a round and refuses measured wind", () => {
    expect(() => simulate({ ...base, duringRound: true }, seeded(1))).toThrow();
    expect(() => simulate({ ...base, wind: { speed: 3, fromDeg: 0, source: "anemometer" as "forecast" } }, seeded(1))).toThrow();
    expect(() => simulate({ ...base, shots: 0 }, seeded(1))).toThrow();
    expect(() => simulate({ ...base, sdLength: -1 }, seeded(1))).toThrow();
    expect(() => simulate({ ...base, wind: { speed: -2, fromDeg: 0, source: "forecast" } }, seeded(1))).toThrow();
  });
  it("@A106 landings centre on the carry with the club spread", () => {
    const r = simulate(base, seeded(7));
    const m = r.landings.reduce((a, l) => a + l.along, 0) / r.landings.length;
    expect(m).toBeGreaterThan(197);
    expect(m).toBeLessThan(203);
    expect(landingShare(r.landings, (l) => Math.abs(l.side) < 10)).toBeGreaterThan(0.6);
    expect(landingShare([], () => true)).toBe(0);
  });
  it("@A106 the same seed gives the same result", () => {
    expect(simulate(base, seeded(3)).landings[9]).toEqual(simulate(base, seeded(3)).landings[9]);
  });
});
