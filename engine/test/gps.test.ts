// NHR - Nahid Hasan Rayan
// gps.test.ts: averaging is capped and the budget adds up
import { describe, it, expect } from "vitest";
import { effectiveFixes, averagedGpsSigma, errorBudget, isPoorFix, MAX_EFFECTIVE, GPS_FLOOR_M } from "../src/gps";

describe("gps averaging", () => {
  it("@Q7 one fix is one reading; nonsense counts as one", () => {
    expect(effectiveFixes(1, 1)).toBe(1);
    expect(effectiveFixes(Number.NaN, 1)).toBe(1);
    expect(effectiveFixes(10, -3)).toBe(1);
  });
  it("@Q7 fixes inside the correlation window add little", () => expect(effectiveFixes(5, 1)).toBeCloseTo(1.8, 5));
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
