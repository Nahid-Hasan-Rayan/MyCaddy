// NHR - Nahid Hasan Rayan
// flight.test.ts: the ball flight against published launch monitor averages, the golfer's shot twin, and the tutor that picks the next question
import { describe, expect, it } from "vitest";
import { airAt, CAUSES, fly, hit, hitMany, launch, learn, mastery, missOf, MPH, nextCause, PURE, rollOut, seeded, shapeOf, shotTwin, sizeFor, speedFor, swingAt, whatHelps, type Skills } from "../src";
import { CURVES, LPGA, PGA } from "../../tools/flight/tour";
import { misses } from "../../tools/flight/fit";

const DAY = 86_400_000;
const straight = (ball: number, up: number, spin: number) => ({ speed: ball * MPH, up, side: 0, spin, axis: 0 });

describe("ball flight", () => {
  it("@M08 carries like the tour averages: the ones it was fitted to, and the ones it never saw", () => {
    const seen = misses(PGA), fresh = misses(LPGA);
    expect(seen.percent).toBeLessThan(2.5);
    expect(fresh.percent).toBeLessThan(2);
    expect(fresh.worst).toBeLessThan(8);
    expect(fresh.height).toBeLessThan(2);
    expect(fresh.land).toBeLessThan(5);
  });
  it("@M08 bends like the published examples, which were not used to set any number", () => {
    for (const c of CURVES) {
      const row = (c.tour === "PGA" ? PGA : LPGA).find((r) => r[0] === c.club)!;
      const f = hit(swingAt(c.club, row[7]), { ...PURE, face: c.faceToPath });
      expect(Math.abs(f.curve / 0.9144 - c.yards), `${c.tour} ${c.club} ${c.faceToPath}`).toBeLessThan(4);
    }
  });
  it("@M08 without air it is a plain throw, worked out by hand", () => {
    // 40 m/s at 30 degrees: 40 * 40 * sin 60 / 9.81 = 141.2 m, and 20 * 20 / 19.62 = 20.4 m high
    const f = fly({ speed: 40, up: 30, side: 0, spin: 0, axis: 0 }, { air: 0 });
    expect(f.carry).toBeCloseTo(141.2, 0);
    expect(f.height).toBeCloseTo(20.4, 0);
    expect(f.land).toBeCloseTo(30, 0);
    expect(f.time).toBeCloseTo(4.08, 1);
  });
  it("@M08 left and right mirror each other, and a square hit is straight", () => {
    const s = swingAt("Driver", 95);
    const a = hit(s, { ...PURE, face: 3, path: -2 }), b = hit(s, { ...PURE, face: -3, path: 2 });
    expect(a.side).toBeCloseTo(-b.side, 6);
    expect(a.carry).toBeCloseTo(b.carry, 6);
    expect(Math.abs(hit(s).side)).toBeLessThan(1e-6);
  });
  it("@M08 wind does what wind does", () => {
    const l = straight(140, 13, 2600);
    const calm = fly(l), into = fly(l, { wind: { along: -5, across: 0 } }), down = fly(l, { wind: { along: 5, across: 0 } }), cross = fly(l, { wind: { along: 0, across: 5 } });
    expect(into.carry).toBeLessThan(calm.carry - 10);
    expect(down.carry).toBeGreaterThan(calm.carry + 5);
    expect(calm.carry - into.carry).toBeGreaterThan(down.carry - calm.carry);
    expect(cross.side).toBeGreaterThan(8);
  });
  it("@M08 the quick way lands within half a metre of the careful way", () => {
    for (const r of [...PGA, ...LPGA]) expect(Math.abs(fly(straight(r[1], r[2], r[3]), { quick: true }).carry - fly(straight(r[1], r[2], r[3])).carry), r[0]).toBeLessThan(0.5);
  });
  it("@M08 a drive rolls out, a wedge stops, and firm ground rolls further", () => {
    const drive = hit(swingAt("Driver", 113)), wedge = hit(swingAt("PW", 83));
    expect(drive.total - drive.carry).toBeGreaterThan(8);
    expect(wedge.total - wedge.carry).toBeLessThan(4);
    expect(rollOut(30, 40, 2600, "firm")).toBeGreaterThan(rollOut(30, 40, 2600, "soft") * 2);
    expect(drive.points.at(-1)!.x).toBeCloseTo(drive.total, 6);
    for (let i = 1; i < drive.points.length; i++) expect(drive.points[i]!.t).toBeGreaterThan(drive.points[i - 1]!.t);
  });
});

describe("the club at impact", () => {
  it("@M08 the ball starts mostly where the face points and bends away from the path", () => {
    const l = launch(swingAt("Driver", 95), { ...PURE, face: 2, path: -4 });
    expect(l.side).toBeCloseTo(2 * 0.85 - 4 * 0.15, 6);
    expect(l.axis).toBeGreaterThan(0);
  });
  it("@M08 shots get the names golfers use, for right and left-handed golfers", () => {
    const s = swingAt("Driver", 95);
    const name = (face: number, path: number, right: 1 | -1 = 1) => { const d = { ...PURE, face, path }; return shapeOf(hit(s, d, { right }), launch(s, d, right).side, right); };
    expect([name(0, 0), name(2, -4), name(-2, 4), name(1, -1), name(-1, 1), name(3, 3), name(-3, -3)]).toEqual(["straight", "slice", "hook", "fade", "draw", "push", "pull"]);
    expect([name(2, -4, -1), name(3, 3, -1)]).toEqual(["hook", "pull"]);
  });
  it("@M08 off the middle costs distance, and the toe of a driver bends the ball back", () => {
    const s = swingAt("Driver", 95);
    const mid = hit(s).carry;
    expect(hit(s, { ...PURE, toe: 15 }).carry).toBeLessThan(mid - 8);
    expect(launch(s, { ...PURE, toe: 12 }).axis).toBeLessThan(0);
    expect(launch(s, { ...PURE, toe: 12 }, -1).axis).toBeGreaterThan(0);
    expect(hit(s, { ...PURE, low: -15 }).carry).toBeLessThan(hit(s, { ...PURE, low: 15 }).carry);
  });
});

describe("lies, weather and odd cases", () => {
  it("@M08 rough takes spin and speed, sand takes speed, and thin warm air lets the ball go", () => {
    const s = swingAt("7-iron", 80), clean = hit(s);
    expect(hit(s, PURE, { lie: "rough" }).land).toBeLessThan(clean.land);
    expect(hit(s, PURE, { lie: "sand" }).carry).toBeLessThan(clean.carry - 5);
    expect(airAt(20)).toBeCloseTo(1.204, 3);
    expect(airAt(35)).toBeLessThan(airAt(5));
    expect(hit(s, PURE, { temperature: 35 }).carry).toBeGreaterThan(hit(s, PURE, { temperature: 5 }).carry + 2);
  });
  it("@M08 a landing place below the tee is reached later and further on", () => {
    const l = straight(120, 16, 7000), flat = fly(l), low = fly(l, { fall: 10 });
    expect(low.carry).toBeGreaterThan(flat.carry + 3);
    expect(low.time).toBeGreaterThan(flat.time);
  });
  it("@M08 every club has a swing, an unknown one flies like a 7-iron, and no speed breaks it", () => {
    for (const c of ["Driver", "3-wood", "Hybrid", "5-iron", "6-iron", "7-iron", "8-iron", "9-iron", "PW", "SW"]) for (const head of [40, 70, 130]) {
      const f = hit(swingAt(c, head), { ...PURE, toe: -8, low: 5 });
      expect(Number.isFinite(f.total) && f.total > 0, `${c} ${head}`).toBe(true);
    }
    expect(hit(swingAt("Chipper", 80)).carry).toBeCloseTo(hit(swingAt("7-iron", 80)).carry, 6);
  });
  it("@S04 the tutor still chooses when old answers have almost faded away", () => {
    let s: Skills = {};
    for (const c of CAUSES) s = learn(s, c, c !== "heel", 0);
    const seen = new Set(Array.from({ length: 60 }, (_, i) => nextCause(s, 400 * DAY, seeded(i))));
    expect(seen.size).toBeGreaterThan(5);
  });
});

describe("the golfer's shot twin", () => {
  const m = { mean: 205, sd: 20, across: 18, bias: 6 };
  it("@M08 leaves the same pattern as the logged shots", () => {
    for (const [club, p] of [["Driver", m], ["7-iron", { mean: 138, sd: 11, across: 9, bias: -4 }], ["PW", { mean: 104, sd: 8, across: 6, bias: 0 }]] as const) {
      const r = hitMany(shotTwin(club, p), 2000);
      const avg = (g: (x: (typeof r)[number]) => number) => r.reduce((a, x) => a + g(x), 0) / r.length;
      const total = avg((x) => x.total), side = avg((x) => x.side);
      expect(Math.abs(total - p.mean) / p.mean, club).toBeLessThan(0.04);
      expect(Math.sqrt(avg((x) => (x.total - total) ** 2)) / p.sd, club).toBeCloseTo(1, 0);
      expect(Math.abs(Math.sqrt(avg((x) => (x.side - side) ** 2)) / p.across - 1), club).toBeLessThan(0.1);
      expect(Math.abs(side - p.bias), club).toBeLessThan(1.5);
    }
  });
  it("@M08 finds the speed for the distance", () => {
    expect(hit(speedFor("7-iron", 138)).total).toBeCloseTo(138, 0);
    expect(speedFor("Driver", 230).head).toBeGreaterThan(speedFor("Driver", 200).head);
  });
  it("@M08 says what helps most, and it is the thing that is really wrong", () => {
    const wide = whatHelps(shotTwin("Driver", { ...m, across: 34, sd: 8, bias: 0 }), 205);
    const crooked = whatHelps(shotTwin("Driver", { ...m, across: 8, sd: 8, bias: 30 }), 205);
    const uneven = whatHelps(shotTwin("Driver", { ...m, across: 6, sd: 30, bias: 0 }), 205);
    expect([wide.gains[0]!.fix, crooked.gains[0]!.fix, uneven.gains[0]!.fix]).toEqual(["face", "aim", "speed"]);
    expect(wide.gains[0]!.miss).toBeLessThan(wide.now);
    expect(missOf([{ total: 203, side: 4 }, { total: 208, side: 0 }], 205)).toBeCloseTo((Math.hypot(2, 4) + 3) / 2, 6);
  });
});

describe("the tutor", () => {
  it("@S04 asks most about what is read worst, never the same twice in a row, and leaves nothing out", () => {
    const rng = seeded(5), real: Record<string, number> = Object.fromEntries(CAUSES.map((c) => [c, c === "toe" || c === "path_left" ? 0.2 : 0.95]));
    let skills: Skills = {}, last = null as (typeof CAUSES)[number] | null;
    const asked: Record<string, number> = Object.fromEntries(CAUSES.map((c) => [c, 0]));
    for (let i = 0; i < 200; i++) {
      const c = nextCause(skills, i * 1000, rng, last);
      expect(c).not.toBe(last);
      asked[c]!++;
      skills = learn(skills, c, rng() < real[c]!, i * 1000);
      last = c;
    }
    const weak = (asked.toe! + asked.path_left!) / 200;
    expect(weak).toBeGreaterThan(0.5);
    for (const c of CAUSES) expect(asked[c], c).toBeGreaterThan(0);
  });
  it("@S04 what was learned fades with the days, and questions get finer as it is learned", () => {
    let s: Skills = {};
    for (let i = 0; i < 6; i++) s = learn(s, "thin", true, 0);
    expect(mastery(s.thin, 0)).toBeCloseTo(7 / 8, 6);
    expect(mastery(s.thin, 6 * DAY)).toBeCloseTo(4 / 5, 6);
    expect(mastery(undefined, 0)).toBe(0.5);
    expect(sizeFor(s.thin, 0)).toBeLessThan(sizeFor(undefined, 0));
  });
});
