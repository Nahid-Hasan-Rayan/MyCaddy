// NHR - Nahid Hasan Rayan
// shot.test.ts: the caddy's call: the right club and aim on the real course, in checked words, and a score asked for after every hole
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fromMeters, haversine, toMeters, type LatLng } from "../src/engine";
import { loadCourse, type PackHole } from "../src/core/course";
import { callShot, isTeeShot, middleOf, strokesLeft, teeSpot } from "../src/core/shot";
import { aimText, callMessage, holeStart, whyCall } from "../src/core/callText";
import { NextTee } from "../src/core/arrive";
import { clubModel } from "../src/core/twin";
import { DEFAULT_STATED, readSettings } from "../src/core/settings";
import { Outbox, type Context } from "../src/core/outbox";
import { caddieAsk, fresh, turn, type DialogContext } from "../src/core/dialog";
import { afterName, bestWay, bothWays } from "../src/core/bothWays";
import { nearest } from "../src/core/soundalike";
import type { Reading } from "../src/core/distance";

const course = loadCourse(JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8")));
const models = Object.entries(DEFAULT_STATED).map(([c, d]) => clubModel(c, d, []));
const s = readSettings({});
const O: LatLng = { lat: 3.05, lng: 101.68 };
const at = (x: number, y: number) => fromMeters(O, x, y);
const box = (x0: number, x1: number, y0: number, y1: number) => [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)];
// NHR: a straight hole going north from the tee, with a round-numbered green and whatever hazards a test needs
const straight = (length: number, hazards: { type: "water" | "bunker" | "ob"; polygon: LatLng[] }[] = []) =>
  ({ n: 1, par: length > 220 ? 4 : 3, tee: at(0, 0), line: [at(0, 0), at(0, length)], green: box(-12, 12, length - 12, length + 12), hazards: hazards.map((h, i) => ({ id: `h${i}`, ...h })), source: "surveyed" }) as unknown as PackHole;
const call = (hole: PackHole, from = at(0, 0), only?: string) => callShot({ hole, from, pin: middleOf(hole), gps: 3, models, handicap: 18, only })!;
const reading = (hole: PackHole, from: LatLng): Reading => {
  const d = haversine(from, middleOf(hole));
  return { front: d - 12, middle: d, back: d + 12, pin: d, giveOrTake: 6, gps: 3, map: 3, pinErr: 3, effective: 4, fixes: 9, poor: false, hazards: [], at: from };
};
const open: Context = { mode: "play", handicapRound: false, organiserLock: false, distanceAllowed: true, quiet: false, talk: "full", insights: true, paceAlerts: true, speak: false, lang: "en" };
const box1 = () => new Outbox({ say: () => {}, stop: () => {} } as never, { now: () => 1 } as never);

describe("the caddy's call", () => {
  it("@M06 with nothing in the way it takes enough club and aims at the pin", () => {
    for (const [d, clubs] of [[158, ["5-iron", "6-iron"]], [138, ["7-iron", "6-iron"]], [104, ["PW", "9-iron"]]] as const) {
      const c = call(straight(d));
      expect(clubs, `${d}`).toContain(c.club);
      expect([c.kind, Math.abs(c.right) < 3, c.miss]).toEqual(["approach", true, null]);
    }
  });

  it("@M07 water beside the green moves the aim to the other side and says which side to miss", () => {
    const left = call(straight(150, [{ type: "water", polygon: box(-60, -13, 110, 200) }]));
    const right = call(straight(150, [{ type: "water", polygon: box(13, 60, 110, 200) }]));
    expect([left.right > 2, left.miss, left.danger]).toEqual([true, "right", "water"]);
    expect([right.right < -2, right.miss, right.danger]).toEqual([true, "left", "water"]);
  });

  it("@M07 a pond where the driver lands makes a shorter club cheaper, and only then", () => {
    expect(call(straight(400)).club).toBe("Driver");
    const wet = call(straight(400, [{ type: "water", polygon: box(-80, 80, 190, 290) }]));
    expect(wet.club).not.toBe("Driver");
    expect(wet.options[0]!.water).toBeLessThan(call(straight(400, [{ type: "water", polygon: box(-80, 80, 190, 290) }]), at(0, 0), "Driver").options[0]!.water);
  });

  it("@M06 knows a putt, a chip and a part swing, and keeps the driver for the tee", () => {
    const h = straight(400);
    expect(call(h, at(0, 396)).kind).toBe("putt");
    expect(call(h, at(0, 370)).kind).toBe("chip");
    expect([call(h, at(0, 345)).kind, call(h, at(0, 345)).club]).toEqual(["pitch", "SW"]);
    expect(call(h, at(0, 180)).options.map((o) => o.club)).not.toContain("Driver");
    expect([isTeeShot(h, at(0, 5)), isTeeShot(h, at(0, 60))]).toEqual([true, false]);
  });

  it("@M06 the closer to the hole, the fewer strokes, and sand and water always cost more", () => {
    for (let d = 5; d < 400; d += 5) expect(strokesLeft(d + 5, false, 18)).toBeGreaterThan(strokesLeft(d, false, 18));
    expect(strokesLeft(8, true, 18)).toBeLessThan(strokesLeft(8, false, 18));
    expect(strokesLeft(150, false, 30)).toBeGreaterThan(strokesLeft(150, false, 5));
  });

  it("@A53 on every hole of the real course, from every part of it, each number spoken is a checked one", () => {
    let n = 0;
    for (const units of ["m", "yd"] as const) for (const lang of ["en", "ms"] as const) for (const h of course.pack.holes) {
      const from0 = teeSpot(h, h.lengths?.white ?? null)!;
      const v = toMeters(from0, middleOf(h));
      for (let k = 0; k <= 1; k += 0.1) for (const side of [-15, 12]) {
        const from = fromMeters(from0, v.x * k + side, v.y * k);
        const c = callShot({ hole: h, from, pin: middleOf(h), gps: 4, models, handicap: 18 })!;
        const set = { ...s, units, lang };
        for (const brief of [false, true]) {
          const m = callMessage(c, reading(h, from), models, set, { brief });
          expect(box1().send(m, { ...open, lang }), `hole ${h.n} ${m.text}`).toBe("sent");
          expect(m.text).not.toMatch(/undefined|NaN|\. \./);
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(2500);
  }, 60_000);

  it("@C6 none of it gets out in Competition or in a handicap round", () => {
    const h = course.pack.holes[0]!;
    const m = callMessage(call(h, teeSpot(h, 318)!), reading(h, h.tee!), models, s);
    expect(box1().send(m, { ...open, mode: "competition" })).toBe("blocked");
    expect(box1().send(m, { ...open, handicapRound: true })).toBe("blocked");
    expect(box1().send({ ...m, asked: false }, { ...open, mode: "relax" })).toBe("blocked");
  });

  it("@M06 says it the way a caddie would, in either language", () => {
    const h = straight(150, [{ type: "water", polygon: box(-60, -13, 110, 200) }]);
    const c = call(h);
    const m = callMessage(c, reading(h, at(0, 0)), models, s);
    expect(m.text).toMatch(/^(5|6|7)-iron\. 150 m to the pin, give or take 6\. Aim \d+ metres right of the pin\. If you miss, miss right\. There's water on the left\.$/);
    expect(callMessage(c, reading(h, at(0, 0)), models, { ...s, lang: "ms" }).text).toMatch(/kanan bendera.*air di kiri/);
    expect(callMessage(c, reading(h, at(0, 0)), models, s, { better: "Hybrid" }).text).toMatch(/I like the Hybrid better here\.$/);
    expect(whyCall(c, s)).toMatch(/^Compared with your /);
    expect(aimText({ ...c, right: 1 }, s).text).toBe("Aim at the pin.");
    expect(holeStart(5, 4, 351, s)).toEqual({ text: "Hole 5, par 4, 351 metres.", facts: [5, 4, 351] });
  });
});

describe("turning the page", () => {
  const hole = straight(300);
  const next = at(60, 330);
  it("@M03 waits until the green was reached and the golfer stands on the next tee", () => {
    const w = new NextTee();
    expect(w.see(next, hole, [next], false, 0)).toBe(false);
    expect(w.see(next, hole, [next], false, 20_000)).toBe(false);
    w.see(at(0, 300), hole, [next], false, 30_000);
    expect(w.see(next, hole, [next], false, 40_000)).toBe(false);
    expect(w.see(next, hole, [next], false, 45_000)).toBe(false);
    expect(w.see(next, hole, [next], false, 48_500)).toBe(true);
  });
  it("@M03 walking past does not count, and a saved score is as good as having seen the green", () => {
    const w = new NextTee();
    w.see(next, hole, [next], true, 0);
    w.see(at(200, 200), hole, [next], true, 4000);
    expect(w.see(next, hole, [next], true, 9000)).toBe(false);
    expect(w.see(next, hole, [next], true, 17_500)).toBe(true);
  });
});

describe("what golfers ask a caddie", () => {
  const c = { players: [{ id: "p1", name: "You", me: true }], clubs: Object.keys(DEFAULT_STATED), par: 4, hole: 5, lang: "en", caddyName: "Mango", inRound: true, pars: { 4: 3 }, now: 1 } as unknown as DialogContext;
  it("@S02 the plan and the shot are understood in many wordings, only during a round", () => {
    for (const q of ["how do I play this hole", "what's the plan", "how should we play it", "walk me through this hole", "what is the plan for this one"]) expect(turn(fresh(), q, c).command, q).toEqual({ do: "holePlan" });
    for (const q of ["where should I aim", "what's my best shot", "what's the shot here", "what do I do now", "how do I get this in the hole", "which side is safe", "where should I miss", "I'm on the green", "how do I putt this", "what now"]) expect(turn(fresh(), q, c).command?.do, q).toBe("club");
    expect(caddieAsk("what s the plan", { ...c, inRound: false })).toBeNull();
    for (const q of ["what should I do with my life", "what's the plan for dinner tonight", "how do I play this song"]) expect(caddieAsk(q, c), q).toBeNull();
  });
  it("@M03 after a hole with no score, a bare number is the score for that hole, and it is read back", () => {
    const asked = { ...fresh(), turns: 1, pending: { kind: "hole_score" as const, hole: 4 } };
    for (const [w, n] of [["five", 5], ["a six", 6], ["for", 4], ["fire", 5], ["par", 3], ["double bogey", 5], ["I got a four", 4]] as const) {
      const t = turn(asked, w, c);
      expect(t.say, w).toBe(`You, ${n} on hole 4. Save it?`);
      expect(turn(t.state, "yes", c).command, w).toEqual({ do: "score", playerId: "p1", name: "You", strokes: n, hole: 4 });
    }
    expect(turn(asked, "skip", c)).toMatchObject({ say: "Okay. Hole 4 stays empty for now.", state: { pending: null } });
    expect(turn(asked, "how far is it", c).command).toEqual({ do: "distance" });
  });
});

describe("one sentence, written down twice", () => {
  it("@S02 finds the request behind a badly written name", () => {
    expect(afterName("Mango, what is the capital of France?", "Mango")).toEqual(["what is the capital of France?"]);
    expect(afterName("He mainly. I got a five", "Mango")[0]).toBe("I got a five");
    expect(afterName("Hey Mindle how far is it", "Mango")).toContain("how far is it");
    expect(bothWays("", "", "Mango")).toEqual([]);
  });
  it("@S02 takes the way that means something, and the nearest one when neither does", () => {
    const sure = (t: string) => /capital/.test(t);
    expect(bestWay(["What does that captaurants", "what is the capital of France"], sure, () => true)).toBe("what is the capital of France");
    expect(bestWay(["zzz", "show me as copper"], () => false, () => false)).toBe("show me as copper");
    expect(bestWay([], () => true, () => true)).toBe("");
  });
  it("@S02 a half-heard request after the name is asked back, never carried out", () => {
    const c = { players: [{ id: "p1", name: "You", me: true }], clubs: [], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: true, now: 1 } as unknown as DialogContext;
    const t = turn(fresh(), "Hey Mango, show me as copper", c);
    expect([t.command, t.say, t.expect]).toEqual([undefined, "Did you say, show me the scorecard?", "yes_no"]);
    expect(turn(t.state, "yes", c).command).toEqual({ do: "go", tab: "play", view: "scorecard" });
    expect(nearest("my sister is getting married next month in the spring")).toBeNull();
  });
});

describe("which side of the middle", () => {
  it("@M06 an aim beside the centre line is named on the side it really lies", () => {
    let seen = 0;
    for (const h of course.pack.holes) {
      const from = teeSpot(h, null);
      if (!from || !h.line || h.line.length < 2) continue;
      const c = callShot({ hole: h, from, pin: middleOf(h), gps: 3, models, handicap: 18 });
      if (!c || c.kind !== "position" || Math.abs(c.right) < 4) continue;
      seen++;
      // NHR: worked out another way: walk along the line in short steps, find the nearest point, and see whether the aim is clockwise from the way ahead
      let near = Infinity, side = 0;
      for (let i = 1; i < h.line.length; i++) for (let k = 0; k <= 200; k++) {
        const v = toMeters(h.line[i - 1]!, h.line[i]!), at = fromMeters(h.line[i - 1]!, (v.x * k) / 200, (v.y * k) / 200), to = toMeters(at, c.aim), d = Math.hypot(to.x, to.y);
        if (d < near) (near = d), (side = Math.sign(Math.sin(Math.atan2(to.x, to.y) - Math.atan2(v.x, v.y))));
      }
      expect(Math.sign(c.right), `hole ${h.n}`).toBe(side);
    }
    expect(seen).toBeGreaterThan(2);
  });
});
