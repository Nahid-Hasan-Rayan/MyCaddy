// NHR - Nahid Hasan Rayan
// practice.test.ts: weakest areas lead the plan and drills are interleaved
import { describe, it, expect } from "vitest";
import { weakest, practicePlan, drillMet, ratios, type RoundStats } from "../src/practice";

const stats: RoundStats = { fairways: [6, 14], greens: [4, 18], upDowns: [3, 12], putts: 34 };

describe("practice planner", () => {
  it("@A107 short game and approach are the biggest gaps here", () => expect(weakest(stats).slice(0, 2)).toEqual(["short_game", "approach"]));
  it("@A107 fewer putts than the target is better than on target", () => expect(ratios({ ...stats, putts: 30 }).putting).toBeGreaterThan(1));
  it("@A107 no attempts counts as zero, not a crash", () => expect(ratios({ fairways: [0, 0], greens: [0, 0], upDowns: [0, 0], putts: 0 }).driving).toBe(0));
  it("@A107 the sequence never repeats a drill twice in a row while others remain", () => {
    const p = practicePlan(stats);
    expect(p.drills).toHaveLength(3);
    expect(p.sequence.slice(0, 6)).toEqual([...p.drills, ...p.drills]);
    expect(p.sessionsInDays).toEqual([1, 3, 7]);
  });
  it("@A107 targets are checked and bad input is rejected", () => {
    expect(drillMet("ladder", 6)).toBe(true);
    expect(drillMet("ladder", 5)).toBe(false);
    expect(() => drillMet("ladder", 10)).toThrow();
    expect(() => drillMet("nope", 1)).toThrow();
  });
});
