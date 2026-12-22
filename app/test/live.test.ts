// NHR - Nahid Hasan Rayan
// live.test.ts: signals, listening sessions, microphone health and demo controls that answer at once
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signal } from "../src/live";
import { oneSession, packFor, START_MS } from "../src/core/micEvents";
import { isEcho, isSilence, MAX_FAULTS, micFresh, micStep } from "../src/core/session";
import { FixWindow, steady, type Reading } from "../src/core/distance";
import { WalkGps } from "../src/adapters/fake";
import { driftNotes } from "../src/core/twin";
import type { Fix } from "../src/ports";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const spy = () => {
  const log: string[] = [];
  return { log, on: { heard: (h: { alternatives: string[] }) => void log.push(`heard ${h.alternatives[0]}`), ended: () => void log.push("ended"), failed: (w: string) => void log.push(`failed ${w}`) } };
};
const word = (t: string) => ({ alternatives: [t], final: true });

describe("signals", () => {
  it("[M05] tells listeners about a change once, and not when nothing changed", () => {
    const s = signal(1);
    const seen: number[] = [];
    const off = s.subscribe(() => seen.push(s.get()));
    s.set(1);
    s.set(2);
    off();
    s.set(3);
    expect(seen).toEqual([2]);
    expect(s.get()).toBe(3);
  });

  it("[M05] the fix window reports every change, also a reset", () => {
    const w = new FixWindow();
    let n = 0;
    w.onChange = () => n++;
    w.push({ lat: 3, lng: 101, radius68: 4, ts: 1 });
    w.reset();
    expect(n).toBe(2);
    expect(w.position()).toBeNull();
  });
});

describe("steady distances", () => {
  const rd = (lat: number, giveOrTake: number, poor = false) => ({ at: { lat, lng: 101 }, giveOrTake, poor, pin: 150 }) as unknown as Reading;
  it("[M05] keeps the shown reading while GPS only wanders, and changes when it means something", () => {
    const a = rd(3, 6);
    expect(steady(a, rd(3.000005, 6.2))).toBe(a);
    const walked = rd(3.00005, 6);
    expect(steady(a, walked)).toBe(walked);
    const wider = rd(3, 9);
    expect(steady(a, wider)).toBe(wider);
    const weak = rd(3, 6, true);
    expect(steady(a, weak)).toBe(weak);
    expect(steady(a, null)).toBeNull();
    expect(steady(null, a)).toBe(a);
  });
});

describe("one listening session", () => {
  it("[S02] a late end from the last session does not stop the new one", () => {
    const { log, on } = spy();
    const s = oneSession(on);
    s.end();
    s.error("aborted");
    s.heard(word("old"));
    s.start();
    s.heard(word("how far"));
    s.end();
    s.end();
    expect(log).toEqual(["heard how far", "ended"]);
  });

  it("[S02] a real fault counts even before the start, and only once", () => {
    const { log, on } = spy();
    const s = oneSession(on);
    s.error("busy");
    s.end();
    vi.advanceTimersByTime(START_MS + 1);
    expect(log).toEqual(["failed busy"]);
  });

  it("[S02] a recogniser that never starts is given up, and a dropped session stays quiet", () => {
    const a = spy();
    oneSession(a.on);
    const b = spy();
    oneSession(b.on).drop();
    vi.advanceTimersByTime(START_MS + 1);
    expect(a.log).toEqual(["failed no-start"]);
    expect(b.log).toEqual([]);
  });

  it("[S02] uses the region that is installed when the wanted one is missing", () => {
    expect(packFor("en", "en-GB", ["en-US", "en_GB"])).toBe("en_GB");
    expect(packFor("en", "en-GB", ["ms-MY", "en-US"])).toBe("en-US");
    expect(packFor("ms", "ms-MY", ["en-US"])).toBeNull();
  });
});

describe("microphone health", () => {
  it("[S02] words the caddy told the golfer to say are obeyed, while its own sentence is still ignored", () => {
    const said = [{ text: 'The forecast needs the internet. Say "turn on online answers", and I\'ll check it.', ts: 0 }];
    expect(isEcho("turn on online answers", said, 1000)).toBe(false);
    expect(isEcho("turn on online answers and I'll check it", said, 1000)).toBe(true);
  });

  it("[S02] silence never counts as a fault", () => {
    let h = micFresh();
    for (let i = 0; i < 50; i++) h = micStep(h, { error: "no-speech", heard: false, lasted: 5000 });
    expect(h).toEqual(micFresh());
    expect(isSilence(null)).toBe(true);
    expect(isSilence("busy")).toBe(false);
  });

  it("[S02] repeated faults reach the limit, and being heard clears them", () => {
    let h = micFresh();
    for (let i = 0; i < MAX_FAULTS; i++) h = micStep(h, { error: "client", heard: false, lasted: 100 });
    expect(h.hard).toBe(MAX_FAULTS);
    expect(h.single).toBe(true);
    expect(micStep(h, { error: null, heard: true, lasted: 900 })).toEqual({ hard: 0, quick: 0, single: true });
  });

  it("[S02] sessions that keep ending at once fall back to one phrase at a time", () => {
    let h = micFresh();
    for (let i = 0; i < 3; i++) h = micStep(h, { error: null, heard: false, lasted: 200 });
    expect(h.single).toBe(true);
    expect(h.hard).toBe(0);
  });
});

describe("demo controls", () => {
  it("[M10] a control gives a new position at once, not at the next second", () => {
    const g = new WalkGps();
    g.setLine([{ lat: 3, lng: 101 }, { lat: 3.003, lng: 101 }]);
    const got: Fix[] = [];
    const stop = g.watch((f) => got.push(f));
    expect(got.length).toBe(1);
    g.progress = 0.5;
    g.poke();
    expect(got.length).toBe(2);
    expect(got[1]!.lat).toBeGreaterThan(3.001);
    stop();
    g.poke();
    expect(got.length).toBe(2);
  });
});

describe("large histories", () => {
  it("[M08] drift over a full shot history stays quick", () => {
    vi.useRealTimers();
    const shots = Array.from({ length: 2000 }, (_, i) => ({ club: "7 iron", length: i < 1995 ? 140 + (i % 5) : 110, side: 0, ts: i }));
    const t = performance.now();
    const d = driftNotes(shots);
    expect(performance.now() - t).toBeLessThan(100);
    expect(d[0]?.club).toBe("7 iron");
    expect(d[0]!.delta).toBeLessThan(-20);
  });
});
