// NHR - Nahid Hasan Rayan
// core.test.ts: app logic against the real Bukit Jalil pack, no phone needed
import { numbersIn } from "../src/engine";
import { PHRASES } from "../src/core/phrases";
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { loadCourse, playingHandicap, playOrder } from "../src/core/course";
import { readSettings, show, shownName } from "../src/core/settings";
import { scorecard, scoreEvent, resolveEvent, scoreName, cellKey, type Round } from "../src/core/round";
import { Outbox, type Context } from "../src/core/outbox";
import { adviceExpired, FixWindow, isOffHole, MAX_SHOT_M, OFF_HOLE_M, readHole, pinPoint, shotProblem, viaPoint } from "../src/core/distance";
import { parseScore } from "../src/core/voice";
import { clubModel, pickClub } from "../src/core/twin";
import { cardNote, clubAdvice, distancesMessage, layupMessage, teeStrategy } from "../src/core/caddy";
import { fromMeters, haversine, centroidOf } from "../src/engine";
import { PALETTES } from "../src/ui/palettes";
import type { StoredEvent } from "../src/ports";

const pack = JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8"));
const course = loadCourse(pack);
const round: Round = { id: "r1", courseId: "bukit-jalil", tee: "white", holes: 18, start: 1, format: "stroke", handicapRound: false, startedAt: 0, teeTime: "07:30", players: [{ id: "p1", name: "Nahid", me: true }, { id: "p2", name: "Ahmad", me: false }, { id: "p3", name: "Aisyah", me: false }], current: 1, ended: false };
let n = 0;
const id = () => `e${++n}`;

describe("course", () => {
  it("@A31 the pack loads with 18 cards, par 72 and three tees", () => {
    expect(course.cards).toHaveLength(18);
    expect(course.par).toBe(72);
    expect(course.tees).toEqual(["blue", "white", "red"]);
  });
  it("@A92 playing handicap uses the tee's slope and rating", () => {
    expect(playingHandicap(course, "blue", 18)).toBe(21);
    expect(playingHandicap(course, "nope", 18)).toBe(18);
  });
  it("@A18 a round can start on 10 and wrap", () => expect(playOrder(18, 10).slice(8, 10)).toEqual([18, 1]));
  it("@C7 a broken pack is rejected whole", () => expect(() => loadCourse({ ...pack, holes: [] })).toThrow());
});

describe("settings", () => {
  it("@M02 a corrupt record falls back to safe defaults", () => {
    expect(readSettings({ handicapIndex: "x" }).handicapIndex).toBe(18);
    expect(readSettings(null).consent.core).toBe(false);
    expect(show(100, "yd")).toBe(109);
  });
});

describe("scorecard", () => {
  it("@M03 a correction keeps history and not recorded is never zero", () => {
    const ev: StoredEvent[] = [];
    ev.push(scoreEvent({ round, playerId: "p1", hole: 1, strokes: 5, source: "tap" }, undefined, id(), 1));
    let card = scorecard(ev);
    ev.push(scoreEvent({ round, playerId: "p1", hole: 1, strokes: 4, source: "tap", putts: 2 }, card.get(cellKey("p1", 1)), id(), 2));
    ev.push(scoreEvent({ round, playerId: "p1", hole: 2, strokes: null, source: "tap" }, undefined, id(), 3));
    card = scorecard(ev);
    expect(card.get(cellKey("p1", 1))).toMatchObject({ strokes: 4, putts: 2 });
    expect(card.get(cellKey("p1", 1))!.history).toHaveLength(2);
    expect(card.get(cellKey("p1", 2))!.strokes).toBeNull();
  });
  it("@A97 the same events in any order give the same card", () => {
    const ev = Array.from({ length: 30 }, (_, i) => scoreEvent({ round, playerId: i % 2 ? "p1" : "p2", hole: 1 + (i % 5), strokes: 3 + (i % 4), source: "tap" }, undefined, `x${i}`, i));
    const a = JSON.stringify([...scorecard(ev)].map(([k, c]) => [k, c.strokes]).sort());
    for (let k = 0; k < 20; k++) {
      const shuffled = [...ev].sort(() => Math.random() - 0.5);
      expect(JSON.stringify([...scorecard(shuffled)].map(([k2, c]) => [k2, c.strokes]).sort())).toBe(a);
    }
  });
  it("@F9 two phones disagree: both kept until the group chooses", () => {
    const ev: StoredEvent[] = [
      { ...scoreEvent({ round, playerId: "p2", hole: 3, strokes: 5, source: "relay" }, undefined, "a", 10), editor: "phone A" },
      { ...scoreEvent({ round, playerId: "p2", hole: 3, strokes: 6, source: "relay" }, undefined, "b", 11), editor: "phone B" },
    ];
    const cell = scorecard(ev).get(cellKey("p2", 3))!;
    expect(cell.conflict?.sort()).toEqual(["a", "b"]);
    ev.push(resolveEvent(round, cell, "a", "c", 12));
    const after = scorecard(ev).get(cellKey("p2", 3))!;
    expect(after).toMatchObject({ strokes: 5, conflict: null });
  });
  it("@F5 impossible scores are refused", () => expect(() => scoreEvent({ round, playerId: "p1", hole: 1, strokes: 0, source: "tap" }, undefined, "z", 1)).toThrow());
});

describe("outbox", () => {
  const ctx: Context = { mode: "play", handicapRound: false, organiserLock: false, distanceAllowed: true, quiet: false, talk: "full", insights: true, paceAlerts: true, speak: true, lang: "en" };
  const speaker = { said: [] as string[], say(t: string) { this.said.push(t); }, stop() {} };
  it("@C6 competition blocks advice, safety always gets through quiet", () => {
    const o = new Outbox(speaker, { now: () => 1 });
    expect(o.send({ type: "club_advice", text: "7-iron. 140 m", facts: [140], names: ["7-iron"], asked: true }, { ...ctx, handicapRound: true })).toBe("blocked");
    expect(o.send({ type: "safety_alert", text: "Lightning risk.", facts: [] }, { ...ctx, quiet: true })).toBe("sent");
    expect(o.send({ type: "tee_insight", text: "You miss left.", facts: [] }, { ...ctx, quiet: true })).toBe("held");
  });
  it("@A53 an invented number never reaches the golfer", () => {
    const o = new Outbox(speaker, { now: () => 1 });
    expect(o.send({ type: "club_advice", text: "7-iron. 152 m to the pin", facts: [140], names: ["7-iron"], asked: true }, ctx)).toBe("guarded");
    expect(o.transcript).toHaveLength(0);
  });
  it("@C6 devices banned blocks distances even when asked", () => {
    const o = new Outbox(speaker, { now: () => 1 });
    expect(o.send({ type: "distance", text: "Front 100", facts: [100], asked: true }, { ...ctx, mode: "competition", distanceAllowed: false })).toBe("blocked");
  });
});

describe("distances on the real course", () => {
  const h = course.pack.holes[0]!;
  const tee = h.tee!;
  const feed = (w: FixWindow, at: { lat: number; lng: number }, k: number, r = 4) => {
    for (let i = 0; i < k; i++) w.push({ ...fromMeters(at, Math.sin(i) * 2, Math.cos(i) * 2), radius68: r, ts: i * 1000 });
  };
  it("@M05 hole 1 from the tee reads front < middle < back, near the card", () => {
    const w = new FixWindow();
    feed(w, tee, 10);
    const rd = readHole(h, w, "middle", { mean: 200, sd: 15, across: 12 })!;
    expect(rd.front).toBeLessThan(rd.middle);
    expect(rd.middle).toBeLessThan(rd.back);
    expect(rd.middle).toBeGreaterThan(250);
    expect(rd.giveOrTake).toBeGreaterThanOrEqual(8);
    expect(rd.hazards.length).toBeGreaterThan(0);
  });
  it("@F7 a weak fix is flagged and widens the give or take", () => {
    const a = new FixWindow();
    const b = new FixWindow();
    feed(a, tee, 3, 4);
    feed(b, tee, 3, 25);
    expect(readHole(h, b, "middle", null)!.poor).toBe(true);
    expect(readHole(h, b, "middle", null)!.giveOrTake).toBeGreaterThan(readHole(h, a, "middle", null)!.giveOrTake);
  });
  it("@Q7 walking away resets the averaging window", () => {
    const w = new FixWindow();
    feed(w, tee, 8);
    w.push({ ...fromMeters(tee, 0, 60), radius68: 4, ts: 9000 });
    expect(w.count).toBe(1);
  });
  it("@A28 pin front and back sit either side of the middle; a marked pin is used exactly", () => {
    const w = new FixWindow();
    feed(w, tee, 5);
    const mid = readHole(h, w, "middle", null)!;
    expect(readHole(h, w, "front", null)!.pin).toBeLessThan(mid.pin);
    expect(readHole(h, w, "back", null)!.pin).toBeGreaterThan(mid.pin);
    const c = centroidOf(h.green);
    const marked = readHole(h, w, c, null)!;
    expect(marked.pinErr).toBe(2);
    expect(Math.abs(haversine(pinPoint(h, tee, "front"), tee) - readHole(h, w, "front", null)!.pin)).toBeLessThan(3);
    expect(viaPoint(tee, fromMeters(tee, 0, 100), c).toPoint).toBeCloseTo(100, 0);
  });
  it("@A32 a hole with no map gives no distances", () => {
    const w = new FixWindow();
    feed(w, tee, 3);
    expect(readHole({ ...h, source: "missing" }, w, "middle", null)).toBeNull();
    expect(readHole(h, new FixWindow(), "middle", null)).toBeNull();
  });
});

describe("off the hole", () => {
  const h = course.pack.holes[0]!;
  const c = centroidOf(h.green);
  const at = (m: number) => {
    const w = new FixWindow();
    for (let i = 0; i < 10; i++) w.push({ ...fromMeters(c, 0, m), radius68: 25, ts: i * 1000 });
    return w;
  };
  it("@M05 10 km from the hole gives no reading, so no distance or club advice", () => {
    expect(isOffHole(h, at(10474))).toBe(true);
    expect(readHole(h, at(10474), "middle", null)).toBeNull();
    expect(readHole(h, at(OFF_HOLE_M + 20), "middle", null)).toBeNull();
  });
  it("@M05 every tee is on its own hole, and no GPS is not the same as off the hole", () => {
    expect(readHole(h, at(OFF_HOLE_M - 20), "middle", null)).not.toBeNull();
    expect(isOffHole(h, new FixWindow())).toBe(false);
    for (const x of course.pack.holes) expect(haversine(x.tee ?? x.line![0]!, centroidOf(x.green))).toBeLessThan(OFF_HOLE_M);
  });
  it("@M08 an impossible shot length is refused", () => {
    expect(shotProblem(5)).toBe("short");
    expect(shotProblem(10)).toBeNull();
    expect(shotProblem(205)).toBeNull();
    expect(shotProblem(MAX_SHOT_M)).toBeNull();
    expect(shotProblem(5000)).toBe("long");
    expect(shotProblem(NaN)).toBe("long");
  });
  it("@M08 the caddie card never calls an estimate a logged shot", () => {
    const none = [clubModel("Driver", 205, []), clubModel("PW", 104, [])];
    const some = [clubModel("Driver", 205, [{ club: "Driver", length: 210, side: 0, ts: 1 }]), none[1]!];
    expect(cardNote(none, "en")).toContain("No shots logged");
    expect(cardNote(some, "en")).toContain("*");
    expect(cardNote([some[0]!], "en")).toContain("from logged shots");
    expect(cardNote(none, "ms")).toContain("Belum ada");
  });
});

describe("screens", () => {
  it("@M06 advice disappears once the golfer has walked on", () => {
    const a = course.pack.holes[0]!.tee!;
    expect(adviceExpired(a, fromMeters(a, 0, 6), 8)).toBe(false);
    expect(adviceExpired(a, fromMeters(a, 0, 11), 8)).toBe(true);
    expect(adviceExpired(a, fromMeters(a, 0, 12), 14)).toBe(false);
  });
  it("@M03 score buttons use the golf name for the hole's par", () => {
    expect([2, 3, 4, 5, 6].map((x) => scoreName(x, 4))).toEqual(["Eagle", "Birdie", "Par", "Bogey", "Double"]);
    expect(scoreName(1, 3)).toBe("Ace");
    expect(scoreName(9, 4)).toBe("+5");
  });
  it("@M02 the chosen name is the one shown, and a missing one is never swapped for the other", () => {
    const as = (useAlias: boolean, real: string, alias: string) => shownName(readSettings({ identity: { useAlias, real, alias, team: "" } }));
    expect(as(false, "Nahid", "Ace")).toBe("Nahid");
    expect(as(true, "Nahid", "Ace")).toBe("Ace");
    expect(as(true, "Nahid", "")).toBe("You");
  });
  it("text contrast is 4.5:1 or better in every look", () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    for (const [name, p] of Object.entries(PALETTES)) {
      const pairs: [string, string, string, number][] = [["ink on page", p.ink, p.bg, 4.5], ["ink on map", p.ink, p.rough, 4.5], ["ink on button", p.ink, p.surface2, 4.5], ["muted on page", p.muted, p.bg, 4.5], ["muted on card", p.muted, p.surface, 4.5], ["muted on switch", p.muted, p.surface2, 4.5], ["main button", p.onAccent, p.accent, 4.5], ["danger on card", p.danger, p.surface, 4.5], ["gold badge", p.gold, p.surface2, 4.5], ["large give or take on map", p.pin, p.rough, 3]];
      for (const [what, a, b, min] of pairs) expect(ratio(a, b), `${name}: ${what}`).toBeGreaterThanOrEqual(min);
    }
  });
});

describe("voice scoring", () => {
  it("@S02 Malay and English numbers, self words and names", () => {
    expect(parseScore("Ahmad lima", round.players)).toMatchObject({ ok: true, playerId: "p2", strokes: 5, confidence: "low" });
    expect(parseScore("me four", round.players)).toMatchObject({ ok: true, playerId: "p1", strokes: 4, confidence: "high" });
    expect(parseScore("saya 6", round.players)).toMatchObject({ ok: true, playerId: "p1", strokes: 6 });
    expect(parseScore("Aisyah dua belas", round.players)).toMatchObject({ ok: true, strokes: 12 });
  });
  it("@S02 unclear speech is never saved", () => {
    expect(parseScore("Ahmad", round.players)).toMatchObject({ ok: false, reason: "no_number" });
    expect(parseScore("Zul five", round.players)).toMatchObject({ ok: false, reason: "no_player" });
    expect(parseScore("A five", round.players)).toMatchObject({ ok: false, reason: "ambiguous" });
    expect(parseScore("me 40", round.players)).toMatchObject({ ok: false, reason: "out_of_range" });
  });
});

describe("caddy messages", () => {
  const s = readSettings({});
  const shots = Array.from({ length: 12 }, (_, i) => ({ club: "7-iron", length: 140 + (i % 5) - 2, side: (i % 3) - 1, ts: i }));
  const models = Object.entries(s.stated).map(([c, d]) => clubModel(c, d, shots));
  it("@M06 the twin moves toward real shots and the pick follows the distance", () => {
    const seven = models.find((m) => m.club === "7-iron")!;
    expect(seven.mean).toBeGreaterThan(138);
    expect(seven.quality).toBe("learning");
    expect(pickClub(models, 200)!.club).toBe("Driver");
  });
  it("@M06 advice passes the guard and carries its why", () => {
    const w = new FixWindow();
    for (let i = 0; i < 5; i++) w.push({ ...fromMeters(course.pack.holes[3]!.tee!, 0, 0), radius68: 4, ts: i * 1000 });
    const rd = readHole(course.pack.holes[3]!, w, "middle", null)!;
    const m = clubAdvice(rd, models, s)!;
    const o = new Outbox({ say() {}, stop() {} }, { now: () => 1 });
    const ctx: Context = { mode: "learn", handicapRound: false, organiserLock: false, distanceAllowed: true, quiet: false, talk: "full", insights: true, paceAlerts: true, speak: false, lang: "en" };
    expect(o.send(m, ctx)).toBe("sent");
    expect(o.send(distancesMessage(rd, s), ctx)).toBe("sent");
    expect(m.why).toHaveLength(4);
    const ms = clubAdvice(rd, models, { ...s, lang: "ms" })!;
    expect(o.send(ms, ctx)).toBe("sent");
  });
  it("@A108 strategy is steady for a hole and day, blocked in competition", () => {
    const arms = { Driver: { wins: 6, losses: 4 }, "3-wood": { wins: 2, losses: 6 } };
    expect(teeStrategy(arms, "play", true, 1, 5)).toEqual(teeStrategy(arms, "play", true, 1, 5));
    expect(teeStrategy(arms, "competition", true, 1, 5)!.kind).toBe("none");
    expect(teeStrategy(undefined, "play", true, 1, 5)).toBeNull();
  });
  it("@M06 lay up only when the green is out of reach", () => {
    const far = { front: 240, middle: 250, back: 260, pin: 250, giveOrTake: 9, gps: 3, map: 8, pinErr: 0, effective: 2, fixes: 5, poor: false, hazards: [], at: { lat: 3, lng: 101 } };
    expect(layupMessage(far, models, s)).not.toBeNull();
    expect(layupMessage({ ...far, pin: 100 }, models, s)).toBeNull();
  });
});

describe("kill and restart", () => {
  it("@M03 20 kill-and-restart cycles lose no score", async () => {
    const { MemoryStore } = await import("../src/adapters/fake");
    const store = new MemoryStore();
    await store.open();
    for (let trial = 0; trial < 20; trial++) {
      const before = scorecard(await store.events(round.id));
      const e = scoreEvent({ round, playerId: trial % 2 ? "p1" : "p2", hole: 1 + (trial % 18), strokes: 3 + (trial % 5), source: "tap" }, before.get(cellKey(trial % 2 ? "p1" : "p2", 1 + (trial % 18))), `k${trial}`, 100 + trial);
      await store.append(e);
      await store.append(e);
      const after = scorecard(await store.events(round.id));
      expect(after.get(cellKey(e.playerId, e.hole))!.strokes).toBe(e.strokes);
    }
    expect((await store.events(round.id)).length).toBe(20);
  });
});

describe("lines that are always the same", () => {
  it("@A53 a number word in a fixed line is not taken for an invented number, so the cue after advice is really said", () => {
    const said: string[] = [];
    const o = new Outbox({ say: (t) => void said.push(t), stop() {} }, { now: () => 1 });
    const c = { mode: "play" as const, handicapRound: false, organiserLock: false, distanceAllowed: true, quiet: false, talk: "full" as const, insights: true, paceAlerts: true, speak: true };
    for (const lang of ["en", "ms"] as const) {
      expect(o.send({ type: "club_advice", text: `Driver. 150 m. ${PHRASES[lang].routine}`, facts: [150, 1] }, { ...c, lang })).toBe("sent");
      expect(o.send({ type: "club_advice", text: `Driver. 170 m. ${PHRASES[lang].routine}`, facts: [150, 1] }, { ...c, lang })).toBe("guarded");
      expect(numbersIn(PHRASES[lang].hello)).toEqual([]);
    }
    expect(said).toHaveLength(2);
  });
});
