// NHR - Nahid Hasan Rayan
// spoken.test.ts: what the caddy says most during a round is said aloud in full, never "the answer is on your screen"
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { Keeper, pulse } from "../src/core/keeper";
import { emptyMemory } from "../src/core/memory";
import { savedLine } from "../src/core/golfAsk";
import { planVoice, type VoiceIndex } from "../src/core/voicePack";

const pack = (f: string): VoiceIndex => JSON.parse(readFileSync(new URL(`../src/voice/${f}.json`, import.meta.url), "utf8")) as VoiceIndex;
const en = pack("calm"), my = pack("calm-ms");

describe("replies that were only written on 31 December 2026", () => {
  it("[S02] every score from 1 to 12 on every par is read back aloud", () => {
    for (const par of [3, 4, 5]) for (let n = 1; n <= 12; n++) for (const hole of [1, 9, 18]) {
      const t = savedLine("You", n, hole, par, "en");
      expect(planVoice(t, en), t).not.toBeNull();
      const m = savedLine("Anda", n, hole, par, "ms");
      expect(planVoice(m, my, "ms"), m).not.toBeNull();
    }
  });

  it("[S02] a change, one hole's score, the pages and the modes are said aloud", () => {
    const pages = ["Play", "Improve", "Caddy", "Settings", "Shot Lab", "The hole", "Scorecard", "Your rounds", "Your bag", "Practice", "Best club off each tee", "Recall questions", "Rehearse a hole"].map((x) => `${x}.`);
    const modes = ["Play", "Learn", "Relax", "Practice", "Competition"].map((x) => (x === "Competition" ? "Competition mode. Distances only, no advice." : `${x} mode.`));
    for (const t of [...pages, ...modes, "You have 5 on hole 1. Change it to 4?", "You have 5 on hole 1.", "No score on hole 1 yet.", "Taken off. Hole 1 is empty again.", "18 holes, from the white tees. Play well.", "Which screen? Play, Improve, Caddy or Me.", "End this round?"]) expect(planVoice(t, en), t).not.toBeNull();
    for (const t of ["Mod play.", "Kad skor.", "Belum ada skor untuk lubang 1.", "Anda ada 5 di lubang 1.", "Baik, saya cakap Bahasa Melayu."]) expect(planVoice(t, my, "ms"), t).not.toBeNull();
  });
});

const at = (inRound = true): DialogContext => ({ players: [{ id: "p1", name: "You", me: true }], clubs: ["Driver", "7-iron"], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound, now: 1.78e12, memory: emptyMemory() }) as unknown as DialogContext;
const ask = (x: string) => turn(fresh(), x, at()).command;

describe("sentences exactly as the phone wrote them on 31 December 2026", () => {
  it("[S02] the dark screen comes back however the engine spelled it, and goes dark when asked", () => {
    for (const x of ["Darn on the screen", "Diarn on the", "Mango, down on the screen", "Dine on the screen", "turn", "Hey Mango, turn on the screen"]) expect(ask(x), x).toEqual({ do: "screen", on: true });
    for (const x of ["turn off the screen", "Hey Mango, Mango turn of the screen"]) expect(ask(x), x).toEqual({ do: "screen", on: false });
  });

  it("[S05] Bahasa Melayu asked for with English ears is the language, never a hazard", () => {
    for (const x of ["Hey Mango, Bahasa Malai", "tukar ke bahasa melayu", "Speak, Malay"]) expect(ask(x)?.do, x).toBe("set");
  });

  it("[M07] a half heard call for help still opens Safety, and another call does not", () => {
    for (const x of ["Call triple nine", "Call triple marina", "Mango called triple me", "Mango called people now"]) expect(ask(x), x).toEqual({ do: "safety", event: "emergency" });
    expect(ask("call my wife")?.do).not.toBe("safety");
  });

  it("[S02] one hole's score, and what the golfer asked to be remembered", () => {
    expect(ask("What is my score on hole one?")).toEqual({ do: "tally", hole: 1 });
    expect(ask("What did I tell you to remember?")).toEqual({ do: "aboutMe" });
  });

  it("[M10] the story goes on after a sentence nobody followed, and one word for birdie and bogey gets both", () => {
    const a = turn(fresh(), "Introduce yourself", at(false));
    const b = turn(a.state, "What rubbish thing is that", at(false));
    expect(turn(b.state, "Oh yes", at(false)).say).toMatch(/^MyCaddy is a golf caddy/);
    expect(turn(a.state, "Continue.", at(false)).say).toMatch(/^MyCaddy is a golf caddy/);
    expect(turn(fresh(), "What is a body", at(false)).say).toMatch(/birdie is one under.*bogey is one over/);
    expect(turn(fresh(), "What is a bogey", at(false)).say).not.toMatch(/birdie is/);
  });
});

describe("ears that cannot fall asleep", () => {
  it("[S02] sound for the thunder listener alone does not pass for listening", () => {
    const did: string[] = [];
    const k = new Keeper({ reopen: () => did.push("reopen"), restart: () => did.push("restart"), free: () => did.push("free") });
    const now = { should: true, talking: false, busy: false, ready: true };
    for (let t = 1000; t <= 12_000; t += 1000) { pulse(3, t); k.look(t, { ...now, open: true }); }
    expect(did).toEqual([]);
    for (let t = 13_000; t <= 18_000; t += 1000) { pulse(3, t); k.look(t, { ...now, open: false }); }
    expect(did).toEqual(["reopen"]);
  });

  it("[M05] Android is asked for a permission only when it has not been given", () => {
    for (const f of ["recognizer", "real", "compass", "steps"]) {
      const src = readFileSync(new URL(`../src/adapters/${f}.ts`, import.meta.url), "utf8");
      const ask1 = src.search(/request(?:Microphone|Foreground)?Permissions?Async/), look = src.search(/get(?:Microphone|Foreground)?Permissions?Async/);
      expect(look, f).toBeGreaterThan(-1);
      expect(look, f).toBeLessThan(ask1);
    }
  });
});
