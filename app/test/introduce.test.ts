// NHR - Nahid Hasan Rayan
// introduce.test.ts: the caddy presents itself and the app, golf questions get the right answer, and what a real phone wrote on 27 December 2026 is understood
import { describe, expect, it } from "vitest";
import { STORY } from "../src/core/about";
import { fresh, turn, type DialogContext, type DialogState } from "../src/core/dialog";
import { KNOWN, proAnswer } from "../src/core/golfPro";
import { emptyMemory } from "../src/core/memory";
import { pieceKey, spokenText } from "../src/core/voicePack";
import CALM from "../src/voice/calm.json";

const ctx = (inRound = true, lang: "en" | "ms" = "en"): DialogContext => ({ players: inRound ? [{ id: "p1", name: "You", me: true }] : [], clubs: ["Driver", "3-wood", "Hybrid", "5-iron", "7-iron", "9-iron"], par: 4, hole: 1, lang, caddyName: "Mango", inRound, now: 1.78e12, memory: emptyMemory() });
const ask = (x: string, inRound = true) => turn(fresh(), x, ctx(inRound));
const part = (id: string) => STORY.find((s) => s.id === id)!.en;

describe("the caddy presents itself", () => {
  it("@S02 it introduces itself, and explains the app, in many wordings", () => {
    for (const x of ["Introduce yourself", "Mango, introduce yourself to the class", "can you introduce yourself to the professor", "tell us about yourself", "who are you"]) for (const r of [true, false]) expect(ask(x, r).say, x).toBe(part("intro"));
    for (const x of ["Tell me about the app.", "explain the app", "explain this app to the class", "what does this app do", "give me a summary of the app", "explain how this app works", "what is MyCaddy"]) expect(ask(x).say, x).toBe(part("app"));
    for (const x of ["what makes this app unique", "how is it innovative", "what is so innovative about this app", "what makes you different from other apps", "why should I use this app"]) expect(ask(x).say, x).toBe(part("different"));
    for (const x of ["why is this app reliable", "how reliable is it", "why should I trust you", "is the app accurate", "can I trust your numbers"]) expect(ask(x).say, x).toBe(part("trust"));
    for (const x of ["who is Hamido Fujita", "who is your supervisor", "who is professor Fujita"]) expect(ask(x).say, x).toBe(part("supervisor"));
  });

  it("@S02 'tell me more' and 'yes' go on with the story, and only right after it", () => {
    let s: DialogState = fresh();
    const say = (x: string) => { const t = turn(s, x, ctx()); s = t.state; return t.say; };
    expect(say("introduce yourself")).toBe(part("intro"));
    expect(say("tell me more")).toBe(part("app"));
    expect(say("yes")).toBe(part("different"));
    expect(say("yes please")).toBe(part("trust"));
    say("what is a birdie");
    expect(say("yes")).not.toBe(part("inside"));
  });

  it("@S02 it speaks Malay too", () => {
    expect(turn(fresh(), "perkenalkan diri", ctx(false, "ms")).say).toContain("Mango");
    expect(turn(fresh(), "terangkan aplikasi ini", ctx(false, "ms")).say).toContain("MyCaddy");
  });

  it("@S02 it says plainly what is not proven yet", () => {
    expect(part("trust")).toContain("have to be measured on a real course");
    expect(part("limits")).toContain("one phone");
  });
});

describe("golf questions", () => {
  const right: [string, RegExp][] = [
    ["what is golf", /as few strokes/], ["teach me how to play golf", /^Start small/], ["how do I break 90", /^Breaking ninety/], ["how to shoot under 100", /^Breaking a hundred/],
    ["what is the Masters", /Augusta/], ["what is the Ryder Cup", /1927/], ["what is LIV Golf", /2022/], ["what is strokes gained", /benchmark/], ["what is attack angle", /down or up/],
    ["how do I hit a draw", /curls back left/], ["how do you hit a draw shot", /curls back left/], ["how do I hit a fade", /falls back right/], ["why does my ball go left", /pointing left/], ["what is an albatross", /three under/],
    ["how far does a pro hit a driver", /men's tour/], ["what clubs do I need as a beginner", /^Seven clubs/], ["when should I use a 7 iron", /middle of the bag/], ["can I ask what club you hit", /Rule 10\.2/],
    ["how do I calculate my handicap", /one hundred and thirteen/], ["what is a scratch golfer", /zero/], ["how do I put backspin on the ball", /^Spin comes from/], ["what should I wear", /collared shirt/],
    ["whats a bunker", /filled with sand/], ["how do I play a par 3", /middle of the green/], ["what does a caddy do", /carries the bag/], ["what is dispersion", /pattern/], ["I'm slicing the ball", /^A slice comes/],
  ];
  it("@S02 each gets its own answer, in a round and outside", () => {
    for (const [q, a] of right) for (const r of [true, false]) expect(ask(q, r).say, q).toMatch(a);
  });

  it("@C6 advice among them stays behind the Rules gate, and facts do not", () => {
    for (const [q] of [["how do I break 90"], ["how do I hit a draw"], ["what clubs do I need as a beginner"]]) expect(ask(q!).gate, q).toBe("golf_note");
    for (const [q] of [["what is the Masters"], ["what is a birdie"], ["can I ask what club you hit"]]) expect(ask(q!).gate, q).toBe("small_talk");
  });

  it("@S02 requests are still requests", () => {
    for (const [x, d] of [["what club", "club"], ["how far", "distance"], ["how far do I hit my 7 iron", "myClub"], ["any hazards", "hazards"], ["when should I lay up", "layup"], ["who is winning", "leaders"], ["what is my score", "tally"]] as const) expect(ask(x).command?.do, x).toBe(d);
    for (const x of ["what club", "how far", "I made a five", "next hole", "end the round", "what is the weather"]) expect(proAnswer(x), x).toBeNull();
  });

  it("@S02 every answer has been recorded, is short enough to hear, and is written once", () => {
    const said = [...KNOWN.map((k) => k[2]), ...STORY.map((s) => s.en)];
    for (const a of said) {
      expect(a.split(" ").length, a).toBeLessThanOrEqual(80);
      expect(pieceKey(spokenText(a)) in CALM, a).toBe(true);
    }
    expect(new Set(said).size).toBe(said.length);
  });
});

describe("what the phone wrote on 27 December", () => {
  it("@S02 the time, the lab, the screen and the rest are understood", () => {
    for (const x of ["Tell me the time", "say the time", "Check the time", "what is the time"]) expect(ask(x).say, x).toMatch(/^It's \d/);
    for (const x of ["Show me lap shot", "or two short lab", "Take me to lap shot", "Show me the triad option", "open the short lab"]) expect(ask(x).command, x).toEqual({ do: "go", tab: "improve", view: "lab" });
    expect(ask("Go turn on the screen").command).toEqual({ do: "screen", on: true });
    for (const x of ["Whydriver", "Y driver", "club and why"]) expect(ask(x).command, x).toEqual({ do: "why" });
    expect(ask("go clothes").command).toEqual({ do: "close" });
    expect(ask("I am not playing now", false).say).toMatch(/^No problem/);
    expect(ask("eight meters").say).toMatch(/^That sounds like a distance/);
    // NHR: a number in a request is not a distance by itself
    expect(ask("use yards").command?.do).toBe("set");
  });
});
