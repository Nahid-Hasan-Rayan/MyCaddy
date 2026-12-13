// NHR - Nahid Hasan Rayan
// estimate.test.ts: history blends with the handicap and the range is honest
import { describe, it, expect } from "vitest";
import { estimateScore, fromHandicap } from "../src/estimate";
import type { HoleCard } from "../src/handicap";

const cards: HoleCard[] = Array.from({ length: 18 }, (_, i) => ({ hole: i + 1, par: 4, strokeIndex: i + 1 }));

describe("score estimate", () => {
  it("@A102 under three rounds it uses the handicap only", () => {
    const e = estimateScore(cards, 18, [90]);
    expect(e.basis).toBe("handicap");
    expect(e.expected).toBe(Math.round(fromHandicap(cards, 18)));
  });
  it("@A102 history pulls the estimate toward recent rounds", () => {
    const e = estimateScore(cards, 18, [100, 101, 99, 100, 100]);
    expect(e.basis).toBe("history");
    expect(e.expected).toBeGreaterThan(Math.round(fromHandicap(cards, 18)));
    expect(e.expected).toBeLessThan(100);
  });
  it("@A102 the range never pretends to be tighter than the minimum spread", () => {
    const e = estimateScore(cards, 18, [95, 95, 95, 95]);
    expect(e.high - e.low).toBeGreaterThanOrEqual(8);
  });
});
