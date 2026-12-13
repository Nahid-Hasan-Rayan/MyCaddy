// NHR - Nahid Hasan Rayan
// strategy.test.ts: the tee learner never experiments when the round counts
import { describe, it, expect } from "vitest";
import { adviseTee, recordTee, armSummary, MIN_PLAYS, type HoleArms } from "../src/strategy";
import { seeded } from "../src/rng";

const arms: HoleArms = { Driver: { wins: 4, losses: 6 }, "3-wood": { wins: 6, losses: 3 }, Hybrid: { wins: 1, losses: 1 } };

describe("strategy learner", () => {
  it("@A108 no suggestion before a club has enough plays", () => {
    const a = adviseTee({ Driver: { wins: 3, losses: 2 } }, "play", true, seeded(1));
    expect(a.kind).toBe("none");
  });
  it("@A108 play mode only ever gives the best club", () => {
    for (let s = 0; s < 200; s++) {
      const a = adviseTee(arms, "play", true, seeded(s));
      expect(a.kind).toBe("best");
      if (a.kind !== "none") expect(a.club).toBe("3-wood");
    }
  });
  it("@A108 relaxed modes may explore an uncertain club", () => {
    const kinds = new Set(Array.from({ length: 300 }, (_, s) => adviseTee(arms, "relax", true, seeded(s)).kind));
    expect(kinds.has("explore")).toBe(true);
  });
  it("@C6 competition and blocked advice give nothing", () => {
    expect(adviseTee(arms, "competition", true, seeded(1)).kind).toBe("none");
    expect(adviseTee(arms, "play", false, seeded(1)).kind).toBe("none");
  });
  it("@A108 par or better is a win, the interval holds the mean", () => {
    const next = recordTee(recordTee({}, "Driver", 4, 4), "Driver", 6, 4);
    expect(next.Driver).toEqual({ wins: 1, losses: 1 });
    const o = armSummary("Driver", { wins: MIN_PLAYS, losses: 0 });
    expect(o.low).toBeLessThanOrEqual(o.mean);
    expect(o.high).toBeLessThanOrEqual(1);
  });
});
