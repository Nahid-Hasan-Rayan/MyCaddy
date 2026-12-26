// NHR - Nahid Hasan Rayan
// dialog.test.ts: a spoken conversation with the caddy, turn by turn, including several golfers on one phone
import { describe, it, expect } from "vitest";
import { clubIn, fresh, spokenScore, turn, voiceHelp, type DialogContext, type DialogState } from "../src/core/dialog";
import { DEFAULT_STATED } from "../src/core/settings";
import type { Player } from "../src/core/round";

const players: Player[] = [
  { id: "p1", name: "Nahid", me: true },
  { id: "p2", name: "Ayham", me: false },
  { id: "p3", name: "Alfian", me: false },
];
const ctx = (over: Partial<DialogContext> = {}): DialogContext => ({ players, clubs: Object.keys(DEFAULT_STATED), par: 4, hole: 3, lang: "en", caddyName: "Bayu", inRound: true, speaker: null, ...over });

// NHR: run a whole conversation and keep each turn
function talk(lines: string[], c = ctx()) {
  let s: DialogState = fresh();
  return lines.map((l) => {
    const r = turn(s, l, c);
    s = r.state;
    return r;
  });
}

describe("voice conversation", () => {
  it("@S02 asked why it talks to itself, it says what happened instead of what it is", () => {
    for (const q of ["Why are you talking with yourself", "are you talking to yourself?", "Hey Bayu, why are you answering your own voice", "stop listening to yourself"]) expect(turn(fresh(), q, ctx()).say, q).toMatch(/my own voice/);
    expect(turn(fresh(), "are you a robot", ctx()).say).toMatch(/software/);
  });

  it("@S02 requests become commands, and the caddy's name in front is ignored", () => {
    expect(turn(fresh(), "Bayu, how far?", ctx()).command).toEqual({ do: "distance" });
    expect(turn(fresh(), "hey caddy what club", ctx()).command).toEqual({ do: "club", club: undefined });
    expect(turn(fresh(), "any hazards", ctx()).command).toEqual({ do: "hazards" });
    expect(turn(fresh(), "should I lay up", ctx()).command).toEqual({ do: "layup" });
    expect(turn(fresh(), "why", ctx()).command).toEqual({ do: "why" });
  });

  it("@S02 a follow-up about another club keeps the topic", () => {
    const [a, b, c2] = talk(["what club", "and the 3 wood?", "what about the hybrid"]);
    expect(a!.command).toEqual({ do: "club", club: undefined });
    expect(b!.command).toEqual({ do: "club", club: "3-wood" });
    expect(c2!.command).toEqual({ do: "club", club: "Hybrid" });
    expect(clubIn("seven iron please", Object.keys(DEFAULT_STATED))).toBe("7-iron");
  });

  it("@S02 a score is read back and saved only after a yes", () => {
    const [a, b] = talk(["I got a four", "yes"]);
    expect(a!.command).toBeUndefined();
    expect(a!.say).toBe("Nahid, 4 on hole 3. Save it?");
    expect(a!.expect).toBe("yes_no");
    expect(b!.command).toEqual({ do: "score", playerId: "p1", name: "Nahid", strokes: 4, hole: 3 });
  });

  it("@S02 no cancels, and a new number corrects the read-back before saving", () => {
    const [, b] = talk(["Ayham five", "no"]);
    expect(b!.command).toBeUndefined();
    expect(b!.say).toMatch(/Nothing saved/);
    const [, d, e] = talk(["Ayham five", "make it six", "yes"]);
    expect(d!.say).toBe("Ayham, 6 on hole 3. Save it?");
    expect(e!.command).toMatchObject({ playerId: "p2", strokes: 6 });
  });

  it("@S02 golf words become strokes from the hole's par", () => {
    expect(turn(fresh(), "par", ctx()).state.pending).toMatchObject({ kind: "who_for", strokes: 4 });
    const one = ctx({ players: [players[0]!] });
    expect(turn(fresh(), "par", one).state.pending).toMatchObject({ strokes: 4 });
    expect(turn(fresh(), "I made a birdie", ctx()).state.pending).toMatchObject({ playerId: "p1", strokes: 3 });
    expect(turn(fresh(), "Ayham double bogey", ctx()).state.pending).toMatchObject({ playerId: "p2", strokes: 6 });
    expect(turn(fresh(), "Alfian bogey", ctx({ par: 5 })).state.pending).toMatchObject({ playerId: "p3", strokes: 6 });
  });

  it("@S02 with several golfers and no voice match, a bare number asks who it is for", () => {
    const [a, b, c2] = talk(["five", "Ayham", "yes"]);
    expect(a!.say).toBe("5. Who is that for?");
    expect(a!.expect).toBe("name");
    expect(b!.say).toBe("Ayham, 5 on hole 3. Save it?");
    expect(c2!.command).toMatchObject({ playerId: "p2", strokes: 5 });
  });

  it("@S02 a trusted voice match decides who said the score; a weak one does not", () => {
    const strong = ctx({ speaker: { playerId: "p3", name: "Alfian", confidence: 0.9 } });
    const r = turn(fresh(), "I got a five", strong);
    expect(r.state.pending).toMatchObject({ playerId: "p3", strokes: 5 });
    expect(r.say).toMatch(/^I heard Alfian, 5 on hole 3/);
    const weak = ctx({ speaker: { playerId: "p3", name: "Alfian", confidence: 0.4 } });
    expect(turn(fresh(), "five", weak).say).toBe("5. Who is that for?");
    expect(turn(fresh(), "I got five", weak).state.pending).toMatchObject({ playerId: "p1" });
  });

  it("@S02 a name said aloud always beats the voice match", () => {
    const c2 = ctx({ speaker: { playerId: "p3", name: "Alfian", confidence: 0.95 } });
    expect(turn(fresh(), "Ayham four", c2).state.pending).toMatchObject({ playerId: "p2" });
  });

  it("@S02 unknown names are never saved", () => {
    const r = turn(fresh(), "Zul three", ctx());
    expect(r.command).toBeUndefined();
    expect(r.say).toMatch(/do not know that name/);
    expect(spokenScore("banana", ctx())).toEqual({ kind: "none" });
  });

  it("@S02 a request with a number in it is never taken as a score", () => {
    expect(turn(fresh(), "what club for 150", ctx()).command).toMatchObject({ do: "club" });
    expect(turn(fresh(), "how far is it to 100", ctx()).command).toEqual({ do: "distance" });
    expect(turn(fresh(), "what should I hit", ctx()).command).toMatchObject({ do: "club" });
  });

  it("@S02 the whole app can be driven by voice", () => {
    const cmd = (t: string) => turn(fresh(), t, ctx()).command;
    expect(cmd("show the scorecard")).toEqual({ do: "go", tab: "play", view: "scorecard" });
    expect(cmd("open my bag")).toEqual({ do: "go", tab: "improve", view: "bag" });
    expect(cmd("practice")).toEqual({ do: "go", tab: "improve", view: "practice" });
    expect(cmd("settings")).toEqual({ do: "go", tab: "me" });
    expect(cmd("go to hole 7")).toEqual({ do: "holeN", n: 7 });
    expect(cmd("next hole")).toEqual({ do: "hole", step: 1 });
    expect(cmd("pin is at the back")).toEqual({ do: "pin", spot: "back" });
    expect(cmd("log my 7 iron")).toEqual({ do: "logShot", club: "7-iron" });
    expect(cmd("my ball is here")).toEqual({ do: "ballHere" });
    expect(cmd("competition mode")).toEqual({ do: "mode", mode: "competition" });
    expect(cmd("practice mode")).toEqual({ do: "mode", mode: "practice" });
    expect(cmd("be brief")).toEqual({ do: "talk", level: "brief" });
    expect(cmd("speak slower")).toEqual({ do: "speech", rate: "slower" });
    expect(cmd("open the group")).toEqual({ do: "open", what: "group" });
    expect(cmd("learn my voice")).toEqual({ do: "open", what: "voice" });
    expect(cmd("who am I")).toEqual({ do: "whoami" });
    expect(cmd("turn left")).toEqual({ do: "walk", action: "left" });
    expect(cmd("start here")).toEqual({ do: "walk", action: "start" });
    expect(cmd("auto walk on")).toEqual({ do: "walk", action: "auto_on" });
  });

  it("@M07 safety by voice: flash, thunder, siren, feeling unwell", () => {
    const cmd = (t: string) => turn(fresh(), t, ctx()).command;
    expect(cmd("I saw a flash")).toEqual({ do: "safety", event: "flash" });
    expect(cmd("thunder")).toEqual({ do: "safety", event: "thunder" });
    expect(cmd("the club siren went")).toEqual({ do: "safety", event: "siren" });
    expect(cmd("I feel dizzy")).toEqual({ do: "safety", event: "unwell" });
    expect(cmd("emergency")).toEqual({ do: "safety", event: "emergency" });
    expect(cmd("what club is safe with the siren")).toEqual({ do: "safety", event: "siren" });
  });

  it("@S02 ending a round asks first; repeat says the last answer again", () => {
    const [a, b] = talk(["end the round", "yes"]);
    expect(a!.expect).toBe("yes_no");
    expect(b!.command).toEqual({ do: "endRound" });
    const [, d] = talk(["five", "say that again"]);
    expect(d!.say).toBe("5. Who is that for?");
  });

  it("@S02 thanks ends the conversation and clears its memory", () => {
    const [, b] = talk(["five", "thanks"]);
    expect(b!.end).toBe(true);
    expect(b!.state.pending).toBeNull();
  });

  it("@S05 the main requests work in Malay", () => {
    const ms = ctx({ lang: "ms" });
    expect(turn(fresh(), "berapa jauh", ms).command).toEqual({ do: "distance" });
    expect(turn(fresh(), "kayu apa", ms).command).toMatchObject({ do: "club" });
    expect(turn(fresh(), "saya nampak kilat", ms).command).toEqual({ do: "safety", event: "flash" });
    expect(turn(fresh(), "saya lima", ms).say).toMatch(/Nahid, 5 untuk lubang 3\. Simpan\?/);
    expect(turn(fresh(), "saya lima", ms).state.pending).toMatchObject({ low: true });
    expect(turn(fresh(), "terima kasih", ms).end).toBe(true);
  });

  it("@S02 the help list covers voice, navigation, safety and the demo", () => {
    const h = voiceHelp("en", "Bayu").join(" ");
    for (const w of ["how far", "scorecard", "flash", "Who am I", "Thanks"]) expect(h).toContain(w);
    expect(voiceHelp("ms", "Bayu").length).toBeGreaterThan(5);
  });
});
