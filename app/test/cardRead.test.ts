// NHR - Nahid Hasan Rayan
// cardRead.test.ts: a photo of a paper card becomes scores, and a box the reader is not sure of is always shown to the golfer
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { measure, type MadeCard } from "../../tools/card/measure";
import { CELL, clean, findLines, flatten, picture, project, quadOk, toFound, unlikely, type Box, type Grey, type Quad } from "../src/core/cardRead";

const folder = "app/test/fixtures/cards";
const cards = JSON.parse(readFileSync(`${folder}/cards.json`, "utf8")) as MadeCard[];
const square: Quad = [{ x: 10, y: 20 }, { x: 410, y: 20 }, { x: 410, y: 120 }, { x: 10, y: 120 }];
const box = (state: Box["state"], strokes: number | null): Box => ({ state, strokes, p: 1, seen: new Float32Array(1024) });

describe("reading a paper card", () => {
  it("@S03 whole photos, slanted and shaded, by writers it never saw: most boxes are read, and none is wrong without asking", () => {
    const r = measure(folder, cards);
    expect(r.list).toEqual([]);
    expect(r.right / r.boxes).toBeGreaterThan(0.75);
    expect(r.asked + r.right).toBe(r.boxes);
  }, 60_000);

  it("@S03 the view is straightened: corners go to corners, and the middle of a slanted card is found", () => {
    const f = project([{ x: 0, y: 0 }, { x: 100, y: 10 }, { x: 90, y: 60 }, { x: 5, y: 50 }]);
    const near = (a: { x: number; y: number }, x: number, y: number) => (expect(a.x).toBeCloseTo(x, 6), expect(a.y).toBeCloseTo(y, 6));
    near(f(0, 0), 0, 0); near(f(1, 0), 100, 10); near(f(1, 1), 90, 60); near(f(0, 1), 5, 50);
    near(project(square)(0.5, 0.5), 210, 70);
  });

  it("@S03 crossed corners, corners in the wrong order and boxes too small to read are refused", () => {
    const [a, b, c, d] = square;
    expect(quadOk(square, 9, 2)).toBe(true);
    expect(quadOk([a, c, b, d], 9, 2)).toBe(false);
    expect(quadOk([b, a, d, c], 9, 2)).toBe(false);
    expect(quadOk(square, 9, 9)).toBe(false);
  });

  it("@S03 a printed line a little off its place is found, and a tall one is not taken for it", () => {
    const g: Grey = { w: 420, h: 140, px: new Uint8Array(420 * 140).fill(220) };
    const col = (x: number, y0: number, y1: number) => { for (let y = y0; y < y1; y++) for (let k = 0; k < 3; k++) g.px[y * 420 + x + k] = 60; };
    // NHR: two boxes of 200 pixels: the middle line is printed 10 pixels to the right, and a "1" stands beside it
    col(219, 0, 140);
    col(195, 40, 80);
    const xs = findLines(flatten(g, square, 2, 1), 2, true);
    expect(xs[1]! - (xs[0]! + CELL)).toBeGreaterThanOrEqual(1);
    expect(xs[1]! - (xs[0]! + CELL)).toBeLessThanOrEqual(3);
  });

  it("@S03 paper of any shade is clean, and faint marks on an empty box are not blown up into ink", () => {
    expect(Math.max(...clean(new Uint8Array(1024).fill(90)))).toBe(0);
    const noise = Uint8Array.from({ length: 1024 }, (_, i) => 200 + (i % 7));
    expect(Math.max(...clean(noise))).toBeLessThan(0.2);
  });

  it("@S03 a guess, an unreadable box and an unlikely score must be looked at; a blank and a sure one need not", () => {
    const f = toFound([[box("sure", 5), box("check", 4), box("unread", null), box("blank", null), box("sure", 1), box("sure", 9)]], [4, 4, 4, 4, 4, 4].map((par, i) => ({ n: i + 1, par })), ["p1"], false);
    expect(f.map((x) => [x.hole, x.strokes, x.look])).toEqual([[1, 5, false], [2, 4, true], [3, null, true], [4, null, false], [5, 1, true], [6, 9, true]]);
    expect([unlikely(2, 5), unlikely(3, 5), unlikely(8, 4), unlikely(2, 3)]).toEqual([true, false, false, false]);
  });

  it("@S03 a card printed downwards gives the same scores to the same players", () => {
    const holes = [{ n: 1, par: 4 }, { n: 2, par: 4 }], who = ["a", "b"];
    const across = toFound([[box("sure", 4), box("sure", 5)], [box("sure", 6), box("sure", 7)]], holes, who, false);
    const down = toFound([[box("sure", 4), box("sure", 6)], [box("sure", 5), box("sure", 7)]], holes, who, true);
    expect(down.map((x) => [x.playerId, x.hole, x.strokes])).toEqual(across.map((x) => [x.playerId, x.hole, x.strokes]));
  });

  it("@S03 the little pictures are real PNG files with the same ink", () => {
    const seen = Float32Array.from({ length: 1024 }, (_, i) => (i === 33 ? 1 : 0));
    const b = Buffer.from(picture(seen).split(",")[1]!, "base64");
    expect(b.subarray(1, 4).toString()).toBe("PNG");
    const at = b.indexOf("IDAT");
    const raw = inflateSync(b.subarray(at + 4, at + 4 + b.readUInt32BE(at - 4)));
    expect([raw.length, raw[33 + 1 + 1], raw[1]]).toEqual([33 * 32, 30, 255]);
  });
});
