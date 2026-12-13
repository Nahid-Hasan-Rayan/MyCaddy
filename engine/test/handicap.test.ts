// NHR - Nahid Hasan Rayan
// handicap.test.ts: strokes received, net double bogey, Stableford, match play
import { describe, it, expect } from "vitest";
import { courseHandicap, strokesReceived, netDoubleBogey, stablefordPoints, summarise, matchState, type HoleCard } from "../src/handicap";

const card = (hole: number, par: number, si: number): HoleCard => ({ hole, par, strokeIndex: si });

describe("handicap maths", () => {
  it("@A92 handicap 18 gets one stroke on every hole", () => {
    for (let si = 1; si <= 18; si++) expect(strokesReceived(18, si)).toBe(1);
  });
  it("@A92 handicap 20 gets two strokes on SI 1 and 2 only", () => {
    expect(strokesReceived(20, 2)).toBe(2);
    expect(strokesReceived(20, 3)).toBe(1);
  });
  it("@A92 scratch gets none; plus 2 gives back on stroke index 17 and 18", () => {
    expect(strokesReceived(0, 1)).toBe(0);
    expect(strokesReceived(-2, 18)).toBe(-1);
    expect(strokesReceived(-2, 17)).toBe(-1);
    expect(strokesReceived(-2, 16)).toBe(0);
  });
  it("@A92 bad input is refused rather than turned into NaN", () => {
    expect(() => strokesReceived(Number.NaN, 3)).toThrow();
    expect(() => strokesReceived(10, 0)).toThrow();
    expect(() => courseHandicap(60, 113, 72, 72)).toThrow();
  });
  it("@A92 strokes over 18 holes always add up to the course handicap", () => {
    for (let h = -8; h <= 54; h++) expect(Array.from({ length: 18 }, (_, i) => strokesReceived(h, i + 1)).reduce((a, b) => a + b, 0)).toBe(h);
  });
  it("@A24 net double bogey on a par 4, SI 5, handicap 10", () => expect(netDoubleBogey(card(1, 4, 5), 10)).toBe(7));
  it("@A93 Stableford points never go below zero", () => {
    expect(stablefordPoints(card(1, 4, 1), 18, 5)).toBe(2);
    expect(stablefordPoints(card(1, 4, 1), 0, 9)).toBe(0);
  });
  it("@F5 missing holes are skipped, never counted as zero", () => {
    const cards = [card(1, 4, 1), card(2, 3, 2)];
    const s = summarise(cards, new Map([[1, 9], [2, null]]), 0);
    expect(s).toEqual({ holes: 1, gross: 9, adjustedGross: 6, net: 9, points: 0, toPar: 5 });
  });
  it("@A94 match play uses net scores", () => {
    const cards = [card(1, 4, 1), card(2, 4, 2), card(3, 4, 3)];
    const a = new Map([[1, 5], [2, 4], [3, 4]]);
    const b = new Map<number, number | null>([[1, 4], [2, 5], [3, null]]);
    expect(matchState(cards, a, b, 1, 0)).toEqual({ up: 1, played: 2 });
    expect(matchState(cards, b, a, 0, 1)).toEqual({ up: -1, played: 2 });
  });
});
