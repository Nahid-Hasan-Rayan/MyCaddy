// NHR - Nahid Hasan Rayan
// control.test.ts: stop, wait, repeat and the like steer the talk, in the middle of anything, and nothing else is taken for them
import { describe, expect, it } from "vitest";
import { controlIn, inShort, type Control } from "../src/core/control";
import { fresh, turn, type DialogContext, type DialogState } from "../src/core/dialog";
import { ownWords } from "../src/core/session";

const c: DialogContext = { players: [{ id: "p1", name: "You", me: true }], clubs: ["Driver", "7-iron"], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: true, speaker: null, memory: null, online: false, now: 0, pars: {}, requests: [], shares: false };
const LAST = "About 150 to the pin, give or take 6. The 7 iron fits. Aim left.";
const after = (over: Partial<DialogState> = {}): DialogState => ({ ...fresh(), turns: 2, lastSaid: LAST, ...over });
const say = (t: string, s = after(), lang: "en" | "ms" = "en") => turn(s, t, { ...c, lang });

describe("steering the talk", () => {
  it("@S02 is understood in many ways of saying it", () => {
    const all: Record<Control, string[]> = {
      stop: ["stop", "Stop!", "stop it", "stop stop stop", "please stop", "okay stop", "stop talking now", "that's enough", "enough", "never mind", "shut up", "you can stop now", "cancel that", "forget it", "I got it", "berhenti", "cukup"],
      wait: ["wait", "hold on", "hang on", "one moment please", "just a second", "give me a minute", "tunggu sekejap"],
      again: ["repeat", "repeat that", "repeat please", "can you repeat that", "say that again", "say it one more time", "once more", "what did you say", "what did you just say", "come again", "sorry I didn't hear that", "I didn't catch that", "pardon", "tell me again", "ulang", "sekali lagi", "saya tak dengar"],
      more: ["go on", "continue", "carry on", "keep going", "teruskan"],
      shorter: ["shorter", "make it short", "too long", "summarise that", "in short"],
      slower: ["say that again slower", "repeat that slowly", "too fast", "that was too fast"],
      louder: ["louder", "speak up", "a bit louder"],
    };
    for (const [k, xs] of Object.entries(all)) for (const x of xs) expect(controlIn(x, false), x).toBe(k);
  });
  it("@S02 one-word questions count only while a talk is going on", () => {
    for (const x of ["what", "sorry", "huh"]) expect([controlIn(x, false), controlIn(x, true)], x).toEqual([null, "again"]);
  });
  it("@S02 golf talk that only holds such a word is left alone", () => {
    for (const x of ["how do I stop slicing", "will the ball stop on the green", "I want to play again tomorrow", "what club", "wait for the green to clear before you hit", "the pin is a bit short", "stop listening", "stop walking", "how do I stop a three putt", "is it a short hole", "I got a four"]) expect(controlIn(x, true), x).toBeNull();
  });
  it("@S02 repeat gives the last answer, again and again, also after stop", () => {
    const a = say("repeat that");
    expect(a.say).toBe(LAST);
    const b = turn(a.state, "stop", c);
    expect([b.say, b.end, b.micOff]).toEqual(["Okay.", undefined, undefined]);
    expect(turn(b.state, "Hey Mango, what did you say?", c).say).toBe(LAST);
    expect(turn(b.state, "go on", c).say).toBe(LAST);
    expect(say("repeat", fresh()).say).toBe("Nothing to repeat yet.");
  });
  it("@S02 shorter gives the first sentence, slower says it again at a slower speed", () => {
    expect(say("too long").say).toBe("About 150 to the pin, give or take 6.");
    expect(inShort("It is 4.5 metres. Good.")).toBe("It is 4.5 metres.");
    expect(say("say that again slower").command).toEqual({ do: "speech", rate: "slower", again: LAST });
  });
  it("@M03 stop during a question saves nothing, repeat and wait keep the question open", () => {
    const asked = say("I got a four");
    expect(asked.state.pending?.kind).toBe("confirm_score");
    const no = turn(asked.state, "stop", c);
    expect([no.command, no.state.pending, no.say]).toEqual([undefined, null, "Cancelled. Nothing saved."]);
    const again = turn(asked.state, "what did you say", c);
    expect([again.say, again.state.pending?.kind]).toEqual([asked.say, "confirm_score"]);
    const wait = turn(again.state, "hold on", c);
    expect(wait.state.pending?.kind).toBe("confirm_score");
    expect(turn(wait.state, "yes", c).command).toMatchObject({ do: "score", strokes: 4 });
  });
  it("@S05 the same in Malay", () => {
    expect(say("ulang lagi", after(), "ms").say).toBe(LAST);
    expect(say("berhenti", after(), "ms").say).toBe("Baik.");
  });
  it("@S02 the caddy's own words never count as the golfer's", () => {
    expect(ownWords("I'm Mango, your caddy.", "Mango")).toEqual(["name"]);
    expect(ownWords("Stop when you hear the siren.", "Mango")).toEqual(["stop"]);
    expect(ownWords(LAST, "Mango")).toEqual([]);
  });
});
