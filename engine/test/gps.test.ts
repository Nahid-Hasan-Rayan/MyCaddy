// NHR - Nahid Hasan Rayan
// gps.test.ts: averaging is capped and the budget adds up
import { describe, it, expect } from "vitest";
import { effectiveFixes, averagedGpsSigma, errorBudget, isPoorFix, CORRELATION_S, MAX_EFFECTIVE, GPS_FLOOR_M } from "../src/gps";
import { normal, seeded } from "../src/rng";

describe("gps averaging", () => {
  it("@Q7 one fix is one reading; nonsense counts as one", () => {
    expect(effectiveFixes(1, 1)).toBe(1);
    expect(effectiveFixes(Number.NaN, 1)).toBe(1);
    expect(effectiveFixes(10, -3)).toBe(1);
  });
  it("@Q7 two and three fixes match the sum done by hand", () => {
    // NHR: 5 s apart, neighbours share exp(-1) = 0.367879 of their error and the next ones exp(-2) = 0.135335
    expect(effectiveFixes(2, 5)).toBeCloseTo(2 / (1 + 0.367879), 5);
    expect(effectiveFixes(3, 5)).toBeCloseTo(3 / (1 + 2 * ((2 / 3) * 0.367879 + (1 / 3) * 0.135335)), 5);
  });
  it("@Q7 fixes inside the correlation window add little, and the same instant twice adds nothing", () => {
    expect(effectiveFixes(5, 1)).toBeLessThan(1.4);
    expect(effectiveFixes(5, 0)).toBeCloseTo(1, 9);
  });
  it("@Q7 fixes far apart count in full, and never for more than there are", () => {
    expect(effectiveFixes(2, 600)).toBeCloseTo(2, 9);
    for (let n = 2; n < 40; n++) for (const gap of [0.5, 1, 5, 60]) {
      expect(effectiveFixes(n, gap)).toBeLessThanOrEqual(n);
      expect(effectiveFixes(n + 1, gap)).toBeGreaterThanOrEqual(effectiveFixes(n, gap));
    }
  });
  it("@Q7 the claimed margin is the one a wandering error really has, at every wait up to the cap", () => {
    // NHR: 20,000 golfers, each standing still while the error wanders the way the engine assumes
    const rnd = seeded(5);
    const keep = Math.exp(-1 / CORRELATION_S);
    const waits = [2, 4, 6, 9, 11, 16, 21];
    const sums = waits.map(() => 0);
    const people = 20_000;
    for (let p = 0; p < people; p++) {
      let e = normal(rnd), total = 0;
      for (let n = 1; n <= 21; n++) {
        total += e;
        const at = waits.indexOf(n);
        if (at >= 0) sums[at]! += (total / n) ** 2;
        e = e * keep + Math.sqrt(1 - keep * keep) * normal(rnd);
      }
    }
    waits.forEach((n, i) => {
      const real = Math.sqrt(sums[i]! / people);
      const claimed = 1 / Math.sqrt(effectiveFixes(n, 1));
      expect(Math.abs(claimed / real - 1), `${n} fixes`).toBeLessThan(0.02);
    });
  });
  it("@Q7 effective readings never exceed the cap", () => expect(effectiveFixes(600, 1)).toBe(MAX_EFFECTIVE));
  it("@Q7 sigma shrinks with time but never below the floor", () => {
    expect(averagedGpsSigma(4, 1, 1)).toBeGreaterThan(averagedGpsSigma(4, 30, 1));
    expect(averagedGpsSigma(1, 60, 1)).toBe(GPS_FLOOR_M);
  });
  it("@Q7 budget is a root sum of squares", () => {
    const b = errorBudget({ radius68: 4, fixes: 1, intervalS: 1, source: "community", pinMarked: true })!;
    expect(b.total).toBeCloseTo(Math.hypot(b.gps, 8, 2), 6);
  });
  it("@A32 missing map gives no budget", () => expect(errorBudget({ radius68: 4, fixes: 1, intervalS: 1, source: "missing", pinMarked: false })).toBeNull());
  it("@F7 a weak fix is flagged", () => {
    expect(isPoorFix(20)).toBe(true);
    expect(isPoorFix(5)).toBe(false);
  });
});
