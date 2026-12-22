// NHR - Nahid Hasan Rayan
// assistant.test.ts: spoken and typed requests in English and Malay, and scores that are always read back
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { helpText, readBack, understand } from "../src/core/assistant";
import { hazardsMessage } from "../src/core/caddy";
import { loadCourse } from "../src/core/course";
import { FixWindow, readHole } from "../src/core/distance";
import { readSettings } from "../src/core/settings";
import { Outbox, type Context } from "../src/core/outbox";
import { silentSpeaker } from "../src/adapters/fake";
import type { Player } from "../src/core/round";
import type { LatLng } from "../src/engine";

const players: Player[] = [
  { id: "p1", name: "Nahid", me: true },
  { id: "p2", name: "Ayham", me: false },
];
const kind = (t: string) => understand(t, players).kind;

describe("voice assistant", () => {
  it("@S02 understands the common requests in English", () => {
    expect(kind("How far to the pin?")).toBe("distance");
    expect(kind("what club should I hit")).toBe("club");
    expect(kind("why")).toBe("why");
    expect(kind("any hazards")).toBe("hazards");
    expect(kind("should I lay up")).toBe("layup");
    expect(kind("be quiet")).toBe("quiet");
    expect(kind("start talking")).toBe("resume");
    expect(kind("next hole")).toBe("next");
    expect(kind("previous hole")).toBe("previous");
    expect(kind("help")).toBe("help");
  });

  it("@S05 understands the same requests in Malay", () => {
    expect(kind("berapa jauh")).toBe("distance");
    expect(kind("kayu apa")).toBe("club");
    expect(kind("kenapa")).toBe("why");
    expect(kind("ada bahaya")).toBe("hazards");
    expect(kind("diam")).toBe("quiet");
  });

  it("@S02 a score is recognised but only read back, never saved here", () => {
    const it = understand("Ayham four", players);
    expect(it).toMatchObject({ kind: "score", parsed: { playerId: "p2", strokes: 4 } });
    expect(understand("saya lima", players)).toMatchObject({ kind: "score", parsed: { playerId: "p1", strokes: 5 } });
    expect(readBack("Ayham", 4, 7, "en")).toBe("Ayham, 4 on hole 7. Save it?");
    expect(readBack("Ayham", 4, 7, "ms")).toBe("Ayham, 4 untuk lubang 7. Simpan?");
  });

  it("@S02 a request with a number in it is never taken as a score", () => {
    expect(kind("what club for 7 iron")).toBe("club");
    expect(kind("how far is 150")).toBe("distance");
  });

  it("@S02 unknown names and nonsense are not saved and say why", () => {
    expect(understand("Zul three", players)).toMatchObject({ kind: "unknown", scoreProblem: "no_player" });
    expect(understand("banana", players)).toMatchObject({ kind: "unknown", scoreProblem: undefined });
    expect(helpText("en")).toMatch(/how far/);
    expect(helpText("ms")).toMatch(/berapa jauh/);
  });

  it("@C6 hazard distances are raw numbers that pass the guard, and Competition still allows them", () => {
    const course = loadCourse(JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8")));
    const hole = course.pack.holes.find((h) => h.hazards.length > 0)!;
    const tee = (hole.line as LatLng[])[0]!;
    const w = new FixWindow();
    for (let i = 0; i < 3; i++) w.push({ ...tee, radius68: 4, ts: i * 1000 });
    const rd = readHole(hole, w, "middle", { mean: 200, sd: 20, across: 15 })!;
    const s = readSettings({});
    const m = hazardsMessage(rd, s);
    expect(m).not.toBeNull();
    if (!m) return;
    expect(m.text).not.toMatch(/%|risk|club/i);
    const ctx = (mode: Context["mode"], distanceAllowed = true): Context => ({ mode, handicapRound: false, organiserLock: false, distanceAllowed, quiet: false, talk: "full", insights: true, paceAlerts: true, speak: false, lang: "en" });
    const out = new Outbox(silentSpeaker, { now: () => 0 });
    expect(out.send(m, ctx("play"))).toBe("sent");
    expect(out.send(m, ctx("competition"))).toBe("sent");
    expect(out.send(m, ctx("competition", false))).toBe("blocked");
  });
});
