// NHR - Nahid Hasan Rayan
// smooth.test.ts: the work behind each tap stays small, and slow moments are noticed
import { describe, expect, it } from "vitest";
import { BEAT_MS, FELT_MS, Smooth } from "../src/core/smooth";
import { clock, longDay, shortDay } from "../src/core/dates";
import { sameWay } from "../src/core/shape";
import { Outbox } from "../src/core/outbox";
import { Understanding, type SavedModel } from "../src/brain/model";
import { addTurn, emptyMemory, searchLog } from "../src/core/memory";
import model from "../src/brain/model.json";

describe("the speed check", () => {
  it("@M10 notes a pause the golfer can feel, with the page and the last tap, and ignores small ones", () => {
    const s = new Smooth();
    s.page = "Play";
    s.note("What club?");
    s.beat(1000);
    s.beat(1000 + BEAT_MS + FELT_MS - 1);
    expect(s.pauses).toHaveLength(0);
    s.beat(1000 + 2 * BEAT_MS + 2 * FELT_MS + 200);
    expect(s.pauses).toEqual([{ at: 1000 + 2 * BEAT_MS + 2 * FELT_MS + 200, ms: FELT_MS + 201, page: "Play", doing: "What club?" }]);
    expect(s.report("1", "Android 33")).toContain("0.5 s on Play, after What club?");
  });
  it("@M10 time in the background is not a pause", () => {
    const s = new Smooth();
    s.beat(0 + 1);
    s.rest();
    s.beat(60_000);
    expect(s.pauses).toHaveLength(0);
    expect(s.report("1", "x")).toContain("No pauses you would feel");
  });
  it("@M10 keeps only the newest pauses", () => {
    const s = new Smooth();
    for (let i = 1; i < 60; i++) s.beat(i * 2000);
    expect(s.pauses).toHaveLength(30);
  });
});

describe("getting ready in steps", () => {
  it("@S02 the understanding built in short steps is the same as the one built at once", () => {
    const a = new Understanding(model as SavedModel);
    const b = new Understanding(model as SavedModel);
    let steps = 1;
    while (!a.build(0)) steps++;
    b.build();
    expect(steps).toBeGreaterThan(40);
    for (const q of ["how do i stop slicing", "is it going to rain", "what is a birdie"]) expect(a.guess(q)).toEqual(b.guess(q));
  });
  it("@S02 a question asked before it is ready still gets its answer", () => {
    const a = new Understanding(model as SavedModel);
    a.build(0);
    expect(a.guess("how do i stop slicing", 1)[0]!.score).toBeGreaterThan(0.9);
  });
});

describe("small things done often", () => {
  it("@M06 the outbox tells what shows it after every line and every decision", () => {
    const o = new Outbox({ say() {}, stop() {} }, { now: () => 1 });
    let n = 0;
    o.onChange = () => n++;
    o.say("me", "how far", "request");
    expect(n).toBe(1);
  });
  it("@S02 days and times are written without the phone's slow date words", () => {
    const t = new Date(2026, 11, 23, 7, 5).getTime();
    expect([shortDay(t, false), longDay(t, false), longDay(t, true), clock(t)]).toEqual(["23 December", "Wednesday, 23 December", "Rabu, 23 Disember", "07:05"]);
  });
  it("@S02 the log finds today by the edges of the day", () => {
    const day = new Date(2026, 11, 23, 12).getTime();
    let m = emptyMemory();
    for (const h of [-13, -11, 0, 11, 13]) m = addTurn(m, `turn ${h}`, "ok", day + h * 3_600_000);
    expect(searchLog(m, { day }).map((j) => j.me)).toEqual(["turn 11", "turn 0", "turn -11"]);
  });
  it("@M07 overlapping ponds drawn as one shape stay filled", () => {
    const sq = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }];
    expect(sameWay([...sq].reverse())).toEqual(sq);
    expect(sameWay(sq)).toBe(sq);
  });
});
