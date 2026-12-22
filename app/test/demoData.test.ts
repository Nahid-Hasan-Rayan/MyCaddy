// NHR - Nahid Hasan Rayan
// demoData.test.ts: the sample golfer gives every feature something to show, the same way every time
import { describe, it, expect } from "vitest";
import { DEMO_PLAYERS, DRIFT_CLUB, demoHistory, partnerScore, seeded } from "../src/core/demoData";
import { DEFAULT_STATED } from "../src/core/settings";
import { clubModel, driftNotes } from "../src/core/twin";
import { MIN_PLAYS, armSummary, missTendency } from "../src/engine";

const NOW = Date.UTC(2026, 11, 22, 4, 0, 0);

describe("demo data", () => {
  it("@M10 the same seed gives the same golfer, a different seed a different one", () => {
    expect(demoHistory(DEFAULT_STATED, NOW)).toEqual(demoHistory(DEFAULT_STATED, NOW));
    expect(demoHistory(DEFAULT_STATED, NOW, 8).shots[0]).not.toEqual(demoHistory(DEFAULT_STATED, NOW).shots[0]);
    const r = seeded(1);
    const xs = Array.from({ length: 1000 }, r);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
  });

  it("@M08 every club has enough shots to count as reliable, all in the past", () => {
    const d = demoHistory(DEFAULT_STATED, NOW);
    for (const [club, stated] of Object.entries(DEFAULT_STATED)) {
      const m = clubModel(club, stated, d.shots);
      expect(m.count, club).toBeGreaterThanOrEqual(20);
      expect(Math.abs(m.mean - stated), club).toBeLessThan(stated * 0.12);
    }
    expect(d.shots.every((s) => s.ts < NOW)).toBe(true);
  });

  it("@M08 only the chosen club shows a drift note", () => {
    const notes = driftNotes(demoHistory(DEFAULT_STATED, NOW).shots);
    expect(notes.map((n) => n.club)).toEqual([DRIFT_CLUB]);
    expect(notes[0]!.delta).toBeLessThan(0);
  });

  it("@M08 tee insight speaks on holes 1 and 5 and stays silent elsewhere", () => {
    const d = demoHistory(DEFAULT_STATED, NOW);
    expect(missTendency(d.visits["1"]!)).toBe("right");
    expect(missTendency(d.visits["5"]!)).toBe("left");
    expect(missTendency(d.visits["3"]!)).toBeNull();
    expect(missTendency(d.visits["7"]!)).toBeNull();
  });

  it("@M08 the tee learner has enough plays on hole 1 to name a proven club", () => {
    const arms = demoHistory(DEFAULT_STATED, NOW).arms["1"]!;
    const ready = Object.entries(arms).map(([c, a]) => armSummary(c, a)).filter((o) => o.plays >= MIN_PLAYS);
    expect(ready.length).toBeGreaterThanOrEqual(2);
  });

  it("@M10 practice, recall and past rounds are filled in", () => {
    const d = demoHistory(DEFAULT_STATED, NOW);
    expect(d.practice.length).toBeGreaterThan(5);
    expect(d.practice[0]!.ts).toBeGreaterThan(d.practice[d.practice.length - 1]!.ts);
    expect(d.recall.length).toBeGreaterThanOrEqual(4);
    expect(d.rounds.length).toBe(6);
  });

  it("@S01 simulated partners score believably and the same way each time", () => {
    for (let hole = 1; hole <= 18; hole++) for (let p = 1; p <= DEMO_PLAYERS.length; p++) {
      const s = partnerScore(4, p, hole);
      expect(s).toBeGreaterThanOrEqual(3);
      expect(s).toBeLessThanOrEqual(6);
      expect(partnerScore(4, p, hole)).toBe(s);
    }
  });
});
