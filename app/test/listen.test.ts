// NHR - Nahid Hasan Rayan
// listen.test.ts: choosing a spoken score from the recogniser's guesses
import { describe, it, expect } from "vitest";
import { barShows, bestParse, hints, whyText } from "../src/core/listen";
import type { Player } from "../src/core/round";

const players: Player[] = [
  { id: "me", name: "Nahid", me: true },
  { id: "a", name: "Ayham", me: false },
  { id: "g", name: "Ghazi", me: false },
];

describe("spoken scores", () => {
  it("@S02 the top guess is trusted when it parses", () => {
    expect(bestParse({ final: true, alternatives: ["Ayham four", "I am for"] }, players)).toMatchObject({ ok: true, playerId: "a", strokes: 4, confidence: "high" });
  });

  it("@S02 a lower guess can still be used but is always read back as unsure", () => {
    expect(bestParse({ final: true, alternatives: ["I am for", "Ayham four"] }, players)).toMatchObject({ ok: true, playerId: "a", strokes: 4, confidence: "low" });
  });

  it("@S02 Malay works and me means the phone's owner", () => {
    expect(bestParse({ final: true, alternatives: ["saya lima"] }, players)).toMatchObject({ ok: true, playerId: "me", strokes: 5 });
  });

  it("@S02 nothing usable gives the first reason and saves nothing", () => {
    expect(bestParse({ final: true, alternatives: ["hello there", "Ayham"] }, players)).toMatchObject({ ok: false, reason: "no_number" });
    expect(bestParse({ final: true, alternatives: [] }, players)).toMatchObject({ ok: false });
  });

  it("@S02 names and number words are passed to the recogniser as hints", () => {
    expect(hints(players, "en")).toEqual(expect.arrayContaining(["Ayham", "four", "me"]));
    expect(hints(players, "ms")).toEqual(expect.arrayContaining(["Ghazi", "empat", "saya"]));
  });

  it("@C5 every refusal says typing still works", () => {
    for (const w of ["no_permission", "no_offline_pack", "no_service", "network"]) expect(whyText(w)).toMatch(/type/i);
  });
});

describe("the bar in a copy without a microphone", () => {
  it("[M10] says nothing about a broken voice in the browser, and can still stop the caddy", () => {
    expect(barShows(false, false)).toBe(false);
    expect(barShows(false, true)).toBe(true);
    expect(barShows(true, false)).toBe(true);
  });
});
