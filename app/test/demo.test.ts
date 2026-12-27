// NHR - Nahid Hasan Rayan
// demo.test.ts: the guided demo: its scenes, the group server inside the phone, and the simulations that stay open in a demo round only
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoDial } from "../src/adapters/demoRelay";
import { LobbyClient, type Vault } from "../src/core/lobbyClient";
import type { LobbyState } from "../src/core/lobby";
import { simLocked } from "../src/core/round";
import { SCENES, stepTo } from "../src/core/tour";
import type { ScoreEvent } from "../../contracts/src";
import { sampleBoard } from "../src/core/demoData";

const vault = (): Vault => {
  const m = new Map<string, string>();
  return { get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v), del: async (k) => void m.delete(k) };
};
const phone = () => {
  const mine: ScoreEvent[] = [], got: ScoreEvent[] = [];
  let s: LobbyState | null = null;
  const c = new LobbyClient({ url: "", dial: demoDial, vault: vault(), now: Date.now, random: () => 0.5, randomHex: () => "ab12" }, { changed: (x) => (s = x), received: (b) => got.push(...b), mine: () => mine, all: () => mine });
  return { c, mine, got, state: () => s! };
};
const score = (hole: number, playerId: string): ScoreEvent => ({ id: `me-${hole}`, playerId, hole, strokes: 4, ts: 1, kind: "score" });

describe("the demo", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("@S01 a group opened in the demo is asked for, fills up and scores, with nothing sent anywhere", async () => {
    const a = phone();
    a.mine.push(score(10, "p1"));
    await a.c.create("Alex", "play", 18, "bukit-jalil", { course: "bukit-jalil", teeOff: null, size: 4, guests: 1, tag: "relaxed" });
    await vi.advanceTimersByTimeAsync(3000);
    expect(a.state().phase).toBe("in");
    expect(a.state().requests.map((r) => r.name)).toEqual(["Farid"]);
    a.c.approve(a.state().requests[0]!.playerId, true);
    await vi.advanceTimersByTimeAsync(8000);
    expect(a.state().members.map((m) => m.name)).toEqual(["Alex", "Farid"]);
    expect(a.got.map((e) => [e.playerId, e.hole])).toEqual([["d-farid", 10]]);
    a.c.approve(a.state().requests[0]!.playerId, true);
    a.c.push([score(11, "p1")]);
    await vi.advanceTimersByTimeAsync(4000);
    // NHR: a hole is scored once by each player, however often the scores go round
    expect(a.got.filter((e) => e.hole === 10).map((e) => e.playerId).sort()).toEqual(["d-farid", "d-meiling"]);
    expect(a.got.filter((e) => e.hole === 11).map((e) => e.playerId).sort()).toEqual(["d-farid", "d-meiling"]);
  });

  it("@S01 asking to join a sample group lets the golfer in", async () => {
    const a = phone();
    await a.c.ask(sampleBoard(Date.now()).open[1]!.ref, "Alex");
    await vi.advanceTimersByTimeAsync(1000);
    expect(a.state().phase).toBe("waiting");
    await vi.advanceTimersByTimeAsync(6000);
    expect(a.state().phase).toBe("in");
    expect(a.state().members.map((m) => m.name)).toEqual(["Mei Ling", "Alex", "Suri"]);
  });

  it("@C6 simulations open only in a demo round, and never in Competition", () => {
    expect([simLocked(null, "learn"), simLocked({ ended: true }, "play"), simLocked({ ended: false }, "learn"), simLocked({ ended: false, demo: true }, "learn"), simLocked({ ended: false, demo: true }, "competition")]).toEqual([false, false, true, false, true]);
  });

  it("@M10 every scene says what it shows, and the steps stay inside the list", () => {
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    for (const s of SCENES) {
      expect(s.show.length, s.id).toBeLessThanOrEqual(125);
      expect(!s.command || !!s.button, s.id).toBe(true);
    }
    expect([stepTo(0, -1), stepTo(3, 1), stepTo(SCENES.length - 1, 1)]).toEqual([0, 4, SCENES.length - 1]);
  });
});
