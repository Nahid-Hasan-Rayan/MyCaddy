// NHR - Nahid Hasan Rayan
// lab.test.ts: the Shot Lab's words and questions, the swing it plays, what the twin learns from use, and the pace of the GPS
import { describe, expect, it } from "vitest";
import { CAUSES, hit, launch, learn, PURE, seeded, speedFor, type Cause, type Skills } from "../src/engine";
import { BEATS, CALM, clues, dayText, forHand, howTo, labShot, nextQuestion, PRESETS, pricePerDegree, readShot, SWING, type Hand } from "../src/core/lab";
import { bagModels, clubModel, learnedSoFar, type Shot } from "../src/core/twin";
import { GpsPace } from "../src/core/gpsPace";
import { golfAsk } from "../src/core/golfAsk";
import { DEFAULT_STATED } from "../src/core/settings";
import { evaluate } from "../../tools/evidence/learn-eval";

const swing = speedFor("Driver", 205);
const read = (id: string, hand: Hand = 1) => { const d = forHand(PRESETS.find((x) => x.id === id)!.d, hand); return readShot(swing, d, labShot(swing, d, hand), labShot(swing, PURE, hand), hand); };
const m = (x: number) => Math.round(x);

describe("the Shot Lab", () => {
  it("@M08 every shot to try is the shot it says, for both hands", () => {
    for (const hand of [1, -1] as const) for (const [id, name] of [["pure", "Straight"], ["slice", "Slice"], ["hook", "Hook"], ["fade", "Fade"], ["draw", "Draw"], ["push", "Push"], ["pull", "Pull"], ["thin", "Thin"], ["heavy", "Heavy"], ["toe", "Off the toe"]] as const) expect(read(id, hand).name, `${id} ${hand}`).toBe(name);
  });
  it("@M08 it says which way the ball went, and gives one thing to change", () => {
    const a = read("slice"), b = read("slice", -1);
    expect(a.why).toContain("bent right");
    expect(b.why).toContain("bent left");
    for (const x of [a, b]) expect(x.why).toContain("open to the path");
    expect(a.fix).toContain("from in to out");
    expect(read("pure").fix).toContain("Nothing to fix");
    expect(read("heavy").lost).toBeLessThan(-15);
  });
  it("@M08 a driver is hit on the way up and an iron down, at an ordinary golfer's speed", () => {
    expect(howTo(speedFor("Driver", 205)).find((x) => x.step === "Strike")!.text).toContain("on the way up");
    expect(howTo(speedFor("7-iron", 138)).find((x) => x.step === "Strike")!.text).toMatch(/^Hit down about \d degrees?: ball first/);
  });
  it("@M08 wind, warm air, firm ground and a bad lie change the shot the way they should", () => {
    const calm = labShot(swing, PURE, 1), on = (x: Partial<typeof CALM>) => labShot(swing, PURE, 1, { ...CALM, ...x });
    expect(on({ along: -6 }).total).toBeLessThan(calm.total - 10);
    expect(on({ across: 6 }).side).toBeGreaterThan(8);
    expect(on({ temperature: 34 }).carry).toBeGreaterThan(calm.carry);
    expect(on({ temperature: 10 }).carry).toBeLessThan(calm.carry);
    expect(on({ ground: "firm" }).total).toBeGreaterThan(calm.total + 4);
    expect(on({ lie: "rough" }).carry).toBeLessThan(calm.carry);
    expect(dayText(on({ along: -6 }), calm, m, "m")).toMatch(/^Today makes this swing \d+ m shorter\.$/);
    expect(dayText(calm, calm, m, "m")).toBe("Today changes this swing very little.");
  });
  it("@M08 a degree of face moves the ball the face's way, a degree of path the other way", () => {
    const p = pricePerDegree(swing, PURE, 1);
    expect(p.face).toBeGreaterThan(3);
    expect(p.path).toBeLessThan(0);
    expect(Math.abs(p.face)).toBeGreaterThan(Math.abs(p.path));
  });
  it("@S04 each question holds its answer, four different causes, and a flight that fits", () => {
    let last: Cause | null = null;
    const rng = seeded(3);
    let skills: Skills = {};
    for (let i = 0; i < 80; i++) {
      const q = nextQuestion(skills, i, rng, last, i % 2 ? 1 : -1);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.cause);
      expect(q.cause).not.toBe(last);
      skills = learn(skills, q.cause, rng() > 0.4, i);
      last = q.cause;
    }
    expect(Object.keys(skills).sort()).toEqual([...CAUSES].sort());
  });
  it("@S04 the clues give what can be seen and never the cause", () => {
    const d = forHand({ face: 4 }, 1), f = labShot(swing, d, 1);
    const t = clues(f, launch(swing, d).side, labShot(swing, PURE, 1), m, "m");
    expect(t).toMatch(/^Started 3\.4° right, bent \d+ m right, /);
    expect(t).not.toMatch(/face|path|toe|heel/i);
  });
  it("@M08 the swing keeps tour tempo and meets the ball with arms and club in line", () => {
    expect((BEATS.top - BEATS.back) / (BEATS.impact - BEATS.top)).toBeCloseTo(3, 1);
    const strike = SWING.find((s) => s.t === BEATS.impact)!;
    expect([strike.wrists, Math.abs(strike.arms) < 6]).toEqual([0, true]);
    for (let i = 1; i < SWING.length; i++) expect(SWING[i]!.t).toBeGreaterThan(SWING[i - 1]!.t);
  });
  it("@S02 it opens by voice, and a lobby is not a lab", () => {
    const go = (t: string) => golfAsk(t, "Mango", { players: [], par: 4, hole: 1, inRound: false });
    for (const t of ["open the shot lab", "go to the shot lab", "open the simulator", "show my digital twin"]) expect(go(t), t).toEqual({ kind: "do", command: { do: "go", tab: "improve", view: "lab" } });
    expect(go("show me the lobby")).toBeNull();
  });
  it("@M08 the animation never goes back in time and ends where the ball ends", () => {
    for (const id of PRESETS) { const f = hit(swing, forHand(id.d, 1)); for (let i = 1; i < f.points.length; i++) expect(f.points[i]!.t).toBeGreaterThan(f.points[i - 1]!.t); expect(f.points.at(-1)!.x).toBeCloseTo(f.total, 6); }
  });
});

const DAY = 86_400_000;
const shots = (club: string, length: number, n: number, ts = 0): Shot[] => Array.from({ length: n }, (_, i) => ({ club, length, side: 0, ts: ts + i }));
describe("the twin gets better with use", () => {
  it("@M08 short shots with two clubs shorten the others a little, and never those clubs twice", () => {
    const bag = bagModels(DEFAULT_STATED, [...shots("7-iron", 124.2, 6), ...shots("PW", 93.6, 6)]);
    const of = (c: string) => bag.find((x) => x.club === c)!;
    expect(of("Driver").mean).toBeLessThan(205 * 0.96);
    expect(of("Driver").mean).toBeGreaterThan(205 * 0.9);
    const alone = bagModels(DEFAULT_STATED, shots("7-iron", 124.2, 6));
    expect(alone.find((x) => x.club === "7-iron")!.mean).toBeCloseTo(clubModel("7-iron", 138, shots("7-iron", 124.2, 6)).mean, 9);
    expect(bagModels(DEFAULT_STATED, []).map((x) => x.mean)).toEqual(Object.values(DEFAULT_STATED));
  });
  it("@M08 for simulated golfers the whole bag is closer after nine shots than when each club learns alone", () => {
    const r = evaluate(300, 3, 3, 9);
    expect(r.together).toBeLessThan(r.alone * 0.75);
  });
  it("@M08 a golfer who has changed is followed, because old shots fade", () => {
    const old = shots("7-iron", 120, 20, 0), now = shots("7-iron", 140, 20, 400 * DAY);
    const same = shots("7-iron", 120, 20, 400 * DAY - 50);
    expect(clubModel("7-iron", 130, [...old, ...now]).mean).toBeGreaterThan(clubModel("7-iron", 130, [...same, ...now]).mean + 2);
  });
  it("@M08 it can show how good its guesses were, each made before the shot was seen", () => {
    expect(learnedSoFar(DEFAULT_STATED, shots("7-iron", 110, 19))).toBeNull();
    const l = learnedSoFar(DEFAULT_STATED, shots("7-iron", 110, 40))!;
    expect(l.steps).toHaveLength(4);
    expect(l.first).toBeGreaterThan(l.last * 2);
    expect(l.untaught).toBeCloseTo(28, 6);
    expect(l.taught).toBeLessThan(l.untaught / 3);
    expect(l.steps[0]).toBeGreaterThan(5);
  });
});

describe("the pace of the GPS", () => {
  const at = (ts: number, north = 0, radius68 = 5) => ({ lat: 3 + north / 111_195, lng: 101, radius68, ts });
  it("@M05 slows down after half a minute in one place and speeds up as soon as the golfer walks", () => {
    const p = new GpsPace();
    for (let s = 0; s < 30; s++) expect(p.next(at(s * 1000, s % 2)), String(s)).toBe(false);
    expect([p.next(at(30_000)), p.slow]).toEqual([true, true]);
    expect(p.next(at(34_000, 3))).toBe(false);
    expect([p.next(at(38_000, 9)), p.slow]).toEqual([true, false]);
  });
  it("@M05 never slows down for a golfer on the move, and a wandering signal under trees is not a walk", () => {
    const p = new GpsPace();
    for (let s = 0; s < 120; s++) p.next(at(s * 1000, s * 1.3));
    expect(p.slow).toBe(false);
    const q = new GpsPace();
    for (let s = 0; s <= 31; s++) q.next(at(s * 1000, s % 2 ? 11 : 0, 18));
    expect(q.slow).toBe(true);
  });
});
