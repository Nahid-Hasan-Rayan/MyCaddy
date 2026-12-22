// NHR - Nahid Hasan Rayan
// fieldWalk.test.ts: a walk in a room or on a field moves the golfer along the real hole
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { loadCourse } from "../src/core/course";
import { FieldWalk, LOCK_AFTER, STRIDE, lineLength, pointAlong, scaleFor } from "../src/core/fieldWalk";
import { FixWindow, isOffHole, readHole } from "../src/core/distance";
import { centroidOf, fromMeters, haversine, type LatLng } from "../src/engine";

const course = loadCourse(JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8")));
const hole = course.pack.holes.find((h) => h.n === 1)!;
const line = hole.line as LatLng[];
const green = centroidOf(hole.green);
const toPin = (p: LatLng) => haversine(p, green);
const room: LatLng = { lat: 3.1717, lng: 101.7202 };

function reading(at: LatLng) {
  const w = new FixWindow();
  for (let i = 0; i < 3; i++) w.push({ ...at, radius68: 4, ts: i * 1000 });
  return { off: isOffHole(hole, w), rd: readHole(hole, w, "middle", null) };
}

describe("field demo walk", () => {
  it("@M10 the walk starts on the tee of the real hole", () => {
    const w = new FieldWalk();
    w.setHole(line);
    const at = w.position("steps");
    expect(haversine(at, line[0]!)).toBeLessThan(1);
    expect(reading(at).off).toBe(false);
  });

  it("@M10 walking forward in a room brings the pin closer, step by step", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.setSpace(12);
    w.onSteps(500);
    const seen: number[] = [];
    for (let s = 500; s <= 517; s += 3) {
      w.onSteps(s);
      seen.push(toPin(w.position("steps")));
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]!).toBeLessThan(seen[i - 1]!);
  });

  it("@M10 the room is scaled so about 17 steps reach the green", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.setSpace(12);
    w.onSteps(0);
    w.onSteps(Math.ceil(12 / STRIDE));
    const at = w.position("steps");
    expect(toPin(at)).toBeLessThan(30);
    expect(w.status("steps").toGo).toBeLessThan(5);
    expect(scaleFor(lineLength(line), 12)).toBeCloseTo(lineLength(line) / 12, 6);
  });

  it("@M05 the distance shown matches the hole, with no guessing off the hole", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.setSpace(12);
    w.nudge(5);
    const { off, rd } = reading(w.position("steps"));
    expect(off).toBe(false);
    expect(rd).not.toBeNull();
    expect(Math.abs(rd!.pin - w.status("steps").toGo)).toBeLessThan(25);
  });

  it("@M10 you cannot walk behind the tee or far past the green", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.nudge(-50);
    expect(haversine(w.position("steps"), line[0]!)).toBeLessThan(1);
    w.nudge(5000);
    expect(w.status("steps").courseMetres).toBeLessThanOrEqual(lineLength(line) + 20);
  });

  it("@M10 GPS: the first fix is the start and jitter under 4 m does not set a direction", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.setSpace(0);
    w.onFix(room);
    w.onFix(fromMeters(room, 1.5, -2));
    expect(w.status("gps").locked).toBe(false);
    expect(haversine(w.position("gps"), line[0]!)).toBeLessThan(1);
  });

  it("@M10 GPS: walking any way across a field moves along the hole, and sideways moves off the line", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.setSpace(80);
    w.onFix(room);
    w.onFix(fromMeters(room, -LOCK_AFTER - 1, 0));
    w.onFix(fromMeters(room, -40, 0));
    const ahead = w.position("gps");
    expect(toPin(ahead)).toBeLessThan(toPin(line[0]!) * 0.6);
    w.onFix(fromMeters(room, -40, 3));
    const side = w.position("gps");
    expect(haversine(side, ahead)).toBeGreaterThan(5);
  });

  it("@M10 real size keeps one metre as one metre", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.setSpace(0);
    w.nudge(10);
    expect(w.status("steps").courseMetres).toBeCloseTo(10 * STRIDE, 6);
  });

  it("@M10 start here sends you back to the tee of the same hole", () => {
    const w = new FieldWalk();
    w.setHole(line);
    w.nudge(8);
    w.restart();
    expect(w.status("steps").courseMetres).toBe(0);
  });

  it("@M10 on every hole of the course the walk gives a reading from tee to green", () => {
    for (const h of course.pack.holes) {
      const L = h.line as LatLng[] | undefined;
      expect(L && L.length >= 2, `hole ${h.n} has a centre line`).toBe(true);
      const w = new FieldWalk();
      w.setHole(L!);
      w.setSpace(12);
      let last = Infinity;
      for (const k of [0, 4, 8, 12, 16]) {
        w.restart();
        w.nudge(k);
        const w8 = new FixWindow();
        const at = w.position("steps");
        for (let i = 0; i < 3; i++) w8.push({ ...at, radius68: 4, ts: i * 1000 });
        const rd = readHole(h, w8, "middle", null);
        expect(rd, `hole ${h.n}, ${k} steps`).not.toBeNull();
        expect(rd!.pin).toBeLessThan(last + 1);
        last = rd!.pin;
      }
    }
  });

  it("@M10 points along the line follow the hole's own bends", () => {
    const end = pointAlong(line, lineLength(line));
    expect(haversine(end.at, line[line.length - 1]!)).toBeLessThan(1);
    expect(Math.hypot(end.east, end.north)).toBeCloseTo(1, 6);
  });
});
