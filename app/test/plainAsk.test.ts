// NHR - Nahid Hasan Rayan
// plainAsk.test.ts: every sentence that went wrong on the Galaxy M62 on 27 December 2026, as the phone wrote it, with what should happen
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { emptyMemory } from "../src/core/memory";
import { fresh, turn, type DialogContext, type DialogState, type Turn } from "../src/core/dialog";
import { isRequest, plainAsk, spanText } from "../src/core/plainAsk";
import { planVoice, type VoiceIndex } from "../src/core/voicePack";

const ctx: DialogContext = { players: [{ id: "p1", name: "You", me: true }], clubs: ["driver", "7i"], par: 5, hole: 3, lang: "en", caddyName: "Mango", inRound: true, now: 1e9, memory: emptyMemory() };
const talk = (...said: string[]): Turn => {
  let s: DialogState = fresh(), t!: Turn;
  for (const x of said) { t = turn(s, x, ctx); s = t.state; }
  return t;
};

describe("what a real phone heard", () => {
  it("@M07 a call for help opens the emergency page however it was written", () => {
    for (const x of ["Mango called triple nine", "call triple nine", "Hey Mango, call people know", "call nine nine nine", "Mango call one one two", "dial 999", "call somebody", "triple nine", "call a doctor now", "call 1 1 2"]) expect(talk(x).command, x).toEqual({ do: "safety", event: "emergency" });
    for (const x of ["I scored nine on this hole", "call me Nahid", "I got a triple", "nine", "did anyone call me"]) expect(talk(x).command, x).not.toEqual({ do: "safety", event: "emergency" });
  });

  it("@M07 feeling unwell is never a note or a joke", () => {
    for (const x of ["Hey Mango, I don't feel good", "I don't feel well", "I'm not feeling good", "I feel hot and dizzy", "my friend doesn't feel well", "I feel sick"]) expect(talk(x).command, x).toEqual({ do: "safety", event: "unwell" });
    for (const x of ["Hey Mango, I feel good", "I don't feel good about this shot", "my swing doesn't feel good", "I'm not well placed here"]) expect(talk(x).command?.do, x).not.toBe("safety");
  });

  it("@S02 a yes in the words of the question counts, and only while the question is open", () => {
    expect(talk("Turn on online answer's mango", "Turn it on").command).toEqual({ do: "online", on: true });
    expect(talk("Start a group", "start it").command).toEqual({ do: "group", act: "start", agreed: true });
    expect(talk("end the round", "end it").command).toEqual({ do: "endRound" });
    expect(talk("Turn it on").command).toBeUndefined();
    // NHR: consent is still asked for; the same request again is not a yes, only a shorter question
    const again = talk("Turn online answers on", "Turn online answers on");
    expect(again.command).toBeUndefined();
    expect(again.say).toBe('Say yes to go ahead, or no.');
    expect(talk("Turn online answers on", "Turn online answers on", "yes").command).toEqual({ do: "online", on: true });
  });

  it("@S02 how long, what score, how far and how to use it", () => {
    for (const x of ["How long has it been since I started playing", "Hey Mango, since I started playing", "how long have we been playing", "when did we start"]) expect(talk(x).command, x).toEqual({ do: "elapsed" });
    for (const x of ["What score do I need in this round?", "what should I score", "how many strokes should I aim for"]) expect(talk(x).command, x).toEqual({ do: "target" });
    for (const x of ["Hey Mango, How far do I need to heat the ball", "how far should I hit it"]) expect(talk(x).command, x).toEqual({ do: "distance" });
    expect(talk("How to use this app").command).toEqual({ do: "help" });
    expect(spanText(0.4, "en")).toEqual({ text: "less than a minute", facts: [] });
    expect(spanText(60, "en")).toEqual({ text: "1 hour", facts: [1] });
    expect(spanText(133, "en")).toEqual({ text: "2 hours and 13 minutes", facts: [2, 13] });
    expect(spanText(1, "ms").text).toBe("1 minit");
  });

  it("@S06 the simulator and the rehearsal open by voice, misheard or not", () => {
    for (const x of ["Show me in shoot left", "Show me shortland", "open the shot lab", "show me the simulation", "open shut lap"]) expect(talk(x).command, x).toEqual({ do: "go", tab: "improve", view: "lab" });
    for (const x of ["Show me the simulation of this hole", "simulate this hole", "rehearse this hole", "I want to rehearse"]) expect(talk(x).command, x).toEqual({ do: "go", tab: "improve", view: "plan" });
    expect(talk("Shift to next hole and show me in the simulation").command).toEqual({ do: "hole", step: 1 });
  });

  it("@S02 the voice changes in every wording", () => {
    for (const x of ["Hey Mango, voice", "Yes, change your voice", "Hey Mango, said change your voice", "I want you to change your voice", "another voice"]) expect(talk(x).command, x).toEqual({ do: "voice", to: "other" });
    expect(talk("Hey Mango, what is voice ID").command?.do).not.toBe("voice");
  });

  it("@S02 par, a rangefinder, the rules and the maker are answered", () => {
    for (const x of ["Explain to me what does PA mean", "what is par", "what does par mean"]) expect(talk(x).say, x).toMatch(/^Par is the number of strokes/);
    expect(talk("What is the meaning of four part").say).toMatch(/^A par 4 is a hole/);
    for (const x of ["what is par on this hole", "what par is it"]) expect(talk(x).command, x).toEqual({ do: "where" });
    expect(talk("What is a range finder").say).toMatch(/^A rangefinder measures/);
    expect(talk("Teach me the rules of golf").say).toMatch(/^Play the ball as it lies/);
    expect(talk("Who builds you").say).toMatch(/Nahid Hasan Rayan built me/);
    expect(talk("Hey Mango, Nahiba San Ryan?").say).toMatch(/Nahid Hasan Rayan made me/);
    expect(talk("my name is Nahid Hasan Rayan").command?.do).toBe("fact");
  });

  it("@S02 a request is never kept as the answer to an earlier question, and a real answer still is", () => {
    const t = talk("who designed this clubhouse", "Teach me the rules of golf");
    expect(t.say).toMatch(/^Play the ball/);
    expect(t.state.pending).toBeNull();
    expect(talk("who designed this clubhouse", "show me something nice").say ?? "").not.toMatch(/^So the answer is/);
    expect(talk("who designed this clubhouse", "Max Wexler designed it").say).toMatch(/^So the answer is: Max Wexler/);
    expect(isRequest("teach me golf")).toBe(true);
    expect(isRequest("max wexler designed it")).toBe(false);
  });

  it("@S02 what was only half heard is asked again, and never offered as a score", () => {
    expect(talk("Hey Mango, one").say).toMatch(/only caught one/);
    expect(talk("Re").say).toMatch(/only caught the start/);
    expect(talk("top").say).toBe("Okay.");
    // NHR: a misheard stop also takes back what was waiting for a yes
    expect(talk("put me down for five", "top", "yes").command).toBeUndefined();
    expect(talk("Start a group", "top", "yes").command).toBeUndefined();
    expect(talk("talk").say).toMatch(/listening/);
    expect(talk("talk").end).toBeUndefined();
    expect(talk("I got a one").state.pending).toMatchObject({ kind: "confirm_score", strokes: 1 });
    expect(talk("four").state.pending).toMatchObject({ kind: "confirm_score", strokes: 4 });
  });

  it("@S02 our conversation opens the log instead of becoming a note", () => {
    for (const x of ["Remember our conversation", "Hey Mango, conversation all of it"]) expect(talk(x).command, x).toEqual({ do: "log", how: "open" });
    expect(talk("read our conversation").command).toEqual({ do: "log", how: "read" });
    expect(talk("remember that my wedge is new").command?.do).not.toBe("log");
  });

  it("@S05 answers in Malay too, and says all of it in its own voice in English", () => {
    const c = { pending: null, inRound: true, par: 4, hole: 1 };
    const index = JSON.parse(readFileSync(new URL("../src/voice/calm.json", import.meta.url), "utf8")) as VoiceIndex;
    for (const t of ["what is par", "what is a rangefinder", "what are the rules of golf", "meaning of par five", "who built you", "nahid hasan rayan", "talk", "one", "re"]) {
      const en = plainAsk(t, { ...c, lang: "en" }), ms = plainAsk(t, { ...c, lang: "ms" });
      if (!en || !("say" in en) || !ms || !("say" in ms)) throw new Error(t);
      expect(ms.say, t).not.toBe(en.say);
      expect(planVoice(en.say, index), en.say).not.toBeNull();
    }
    for (const x of ["You've been playing for 2 hours and 13 minutes. You're on hole 3.", "Par for 18 holes is 72. With your index of 18, about 90 is a good target.", 'Say yes to go ahead, or no.', "The simulator is locked during a round, because the Rules don't allow it. It opens again when the round ends."]) expect(planVoice(x, index), x).not.toBeNull();
  });
});
