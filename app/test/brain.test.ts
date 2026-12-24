// NHR - Nahid Hasan Rayan
// brain.test.ts: the offline model, learning from the golfer, the wiser club choice, the lesson, and the caddy's own voice
import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHATS, ASKS, brain, decide, ENTRIES, isAdvice, offer, think } from "../src/brain/think";
import { normal, oneSlip, type SavedModel } from "../src/brain/model";
import { bareAnswer, keepQuestion, learnAnswer, learnPhrase, phraseFor, refuseToLearn, taughtFor, taughtInOne } from "../src/brain/learn";
import { fresh, isQuestion, turn, type DialogContext, type DialogState } from "../src/core/dialog";
import { emptyMemory, forget, readMemory, type Memory } from "../src/core/memory";
import { DEFAULT_STATED, readSettings } from "../src/core/settings";
import { clubCost, spokenWhy, weighClubs } from "../src/core/caddy";
import { lesson, steadiest, trend } from "../src/core/lesson";
import { clubModel, type Shot } from "../src/core/twin";
import type { Reading } from "../src/core/distance";
import { clearest, planVoice, spokenText, type VoiceIndex } from "../src/core/voicePack";
import { isAllowed } from "../../engine/src/rules";
import { FINAL } from "../../tools/brain/heldout";

const saved = JSON.parse(readFileSync(new URL("../src/brain/model.json", import.meta.url), "utf8")) as SavedModel;
const ctx = (over: Partial<DialogContext> = {}): DialogContext => ({ players: [{ id: "p1", name: "NHR", me: true }], clubs: Object.keys(DEFAULT_STATED), par: 4, hole: 3, lang: "en", caddyName: "Bayu", inRound: true, memory: emptyMemory(), online: false, now: 1_000_000, ...over });
const say = (text: string, c = ctx(), s: DialogState = fresh()) => turn(s, text, c);

describe("the offline model", () => {
  it("@S02 every meaning it was trained on has an answer or a request, and nothing is missing", () => {
    const known = new Set([...Object.keys(ENTRIES).map((k) => `k:${k}`), ...Object.keys(ASKS).map((k) => `r:${k}`), ...Object.keys(CHATS).map((k) => `b:${k}`), "none"]);
    expect(saved.labels.filter((l) => !known.has(l))).toEqual([]);
    expect([...known].filter((l) => !saved.labels.includes(l))).toEqual([]);
    for (const l of saved.labels) if (l !== "none") expect(offer(l).length).toBeGreaterThan(3);
  });

  it("@S02 understands most sentences it has never seen, and rarely gives a wrong answer", () => {
    let n = 0, right = 0, offered = 0, wrong = 0, other = 0, answered = 0;
    for (const [label, l] of Object.entries(FINAL)) for (const t of l.split(";")) {
      const d = think(t);
      if (label === "none") { other++; if (d.kind === "sure") answered++; continue; }
      n++;
      if (d.kind === "sure") d.id === label ? right++ : wrong++;
      else if (d.kind === "maybe" && d.ids.includes(label)) offered++;
    }
    expect(saved.examples.join(";").split(";")).not.toContain(normal("i've got a terrible slice").join(" "));
    expect(right / n).toBeGreaterThan(0.7);
    expect((right + offered) / n).toBeGreaterThan(0.85);
    expect(wrong / n).toBeLessThan(0.08);
    expect(answered / other).toBeLessThan(0.1);
  });

  it("@S02 a slip of one letter in a golf word is forgiven", () => {
    expect(oneSlip("bunkr", "bunker")).toBe(true);
    expect(oneSlip("wegde", "wedge")).toBe(true);
    expect(oneSlip("driver", "putter")).toBe(false);
    expect(think("how do i get out of a bunkr")).toEqual({ kind: "sure", id: "k:bunker_how" });
  });

  it("@S02 close calls are asked back and unknown things are left alone", () => {
    const g = (id: string, score: number, rank = score + 0.2) => ({ id, score, cover: 0.8, rank, like: "" });
    expect(decide([g("k:a", 0.7), g("k:b", 0.68)])).toEqual({ kind: "maybe", ids: ["k:a", "k:b"] });
    expect(decide([g("k:a", 0.8), g("k:b", 0.5)])).toEqual({ kind: "sure", id: "k:a" });
    expect(decide([g("none", 0.9)])).toEqual({ kind: "unknown" });
    expect(decide([g("k:a", 0.3)])).toEqual({ kind: "unknown" });
    expect(decide([])).toEqual({ kind: "unknown" });
  });

  it("@S02 is quick enough to answer without a pause", () => {
    brain().build();
    const t = performance.now();
    for (let i = 0; i < 40; i++) brain().guess(`how do i hit it ${i} metres from here`);
    expect((performance.now() - t) / 40).toBeLessThan(25);
  });
});

describe("a whole sentence beats a key word", () => {
  it("@S02 short requests still work at once", () => {
    expect(say("how far").command).toEqual({ do: "distance" });
    expect(say("why").command).toEqual({ do: "why" });
    expect(say("next hole").command).toEqual({ do: "hole", step: 1 });
  });

  it("@S02 key words inside a question do not decide it", () => {
    expect(say("why do i slice my driver so much").say).toBe(ENTRIES.slice_fix!.answer);
    expect(say("how do i get out of a bunker").say).toBe(ENTRIES.bunker_how!.answer);
    expect(say("what club do i chip with around the green").command?.do).not.toBe("distance");
    expect(say("how far do i hit my seven iron").command).toEqual({ do: "myClub", club: "7-iron" });
    expect(say("my sister is getting married next month").command).toBeUndefined();
    expect(say("why do leaves change colour").command).toBeUndefined();
  });

  it("@M07 someone in trouble always reaches the safety screen", () => {
    for (const t of ["an old man just fell down and he isn't moving", "my friend collapsed on the green", "she is not breathing"]) expect(say(t).command).toEqual({ do: "safety", event: "emergency" });
    expect(say("who designed this clubhouse").say).toMatch(/haven't learned that yet/);
    expect(say("I can see lightning over there").command).toEqual({ do: "safety", event: "flash" });
  });

  it("@C6 swing and strategy answers are advice, and Competition blocks them; Rules answers are not", () => {
    const t = say("how do i stop slicing my driver");
    expect(t.gate).toBe("golf_note");
    expect(isAllowed(t.gate!, "competition", { distanceAllowed: true }, { requested: true })).toBe(false);
    expect(say("how long can i look for my ball").gate ?? "small_talk").toBe("small_talk");
    for (const e of Object.values(ENTRIES)) if (["swing", "plan", "mind", "gear"].includes(e.topic)) expect(isAdvice(e.topic)).toBe(true);
  });
});

describe("learning from the golfer", () => {
  const remember = (m: Memory, t: ReturnType<typeof turn>): Memory => {
    let x = m;
    if (t.asked) x = keepQuestion(x, t.asked, 1);
    if (t.learned) x = learnPhrase(x, t.learned.text, t.learned.id);
    if (t.command?.do === "teachAnswer") x = learnAnswer(x, t.command.q, t.command.a, 2);
    return x;
  };

  it("@S02 says it has not learned something, takes the answer, reads it back, and knows it next time", () => {
    let m = emptyMemory();
    const q = "what is the name of the starter at this club";
    let t = say(q, ctx({ memory: m }));
    expect(t.say).toMatch(/haven't learned that yet/);
    m = remember(m, t);
    expect(m.asked).toHaveLength(1);
    t = say("his name is uncle Rahim", ctx({ memory: m }), t.state);
    expect(t.say).toMatch(/His name is uncle Rahim\. Shall I remember that/);
    t = say("yes", ctx({ memory: m }), t.state);
    m = remember(m, t);
    expect(m.asked).toHaveLength(0);
    expect(say("what's the name of the starter at this club?", ctx({ memory: m })).say).toMatch(/You taught me this one: His name is uncle Rahim/);
    expect(say("what is the starter's name at the club", ctx({ memory: m })).say).toMatch(/uncle Rahim/);
    expect(say("what is the starter called at this club", ctx({ memory: m })).say).toMatch(/closest thing you taught me is "what is the name of the starter/);
    expect(say("what is the name of this grass", ctx({ memory: m })).say ?? "").not.toMatch(/Rahim/);
  });

  it("@S02 the answer can come later, and a new request is not mistaken for it", () => {
    let m = emptyMemory();
    let t = say("who designed this golf course", ctx({ memory: m }));
    expect(t.say).toMatch(/^Did you mean/);
    t = say("no", ctx({ memory: m }), t.state);
    expect(t.say).toMatch(/haven't learned that yet/);
    m = remember(m, t);
    expect(say("how far", ctx({ memory: m }), t.state).command).toEqual({ do: "distance" });
    t = say("i found the answer", ctx({ memory: m }));
    expect(t.say).toMatch(/who designed this golf course/);
    t = say("I think it's Robert Smith", ctx({ memory: m }), t.state);
    expect(t.say).toMatch(/So the answer is: Robert Smith/);
    expect(say("no", ctx({ memory: m }), t.state).state.pending?.kind).toBe("teach");
    expect(say("I don't know", ctx({ memory: m }), { ...fresh(), pending: { kind: "teach", q: "x", at: 1_000_000 } }).say).toMatch(/kept the question/);
  });

  it("@S02 a confirmed meaning is understood next time without asking", () => {
    const text = "give me the thingy for this one";
    let m = learnPhrase(emptyMemory(), text, "r:club");
    expect(say(text, ctx({ memory: m })).command?.do).toBe("club");
    m = { ...m, phrases: [] };
    const s: DialogState = { ...fresh(), pending: { kind: "did_you_mean", text, ids: ["r:club", "k:which_clubs"] } };
    expect(say("yes", ctx(), s)).toMatchObject({ command: { do: "club" }, learned: { text, id: "r:club" } });
    expect(say("the second one", ctx(), s).learned?.id).toBe("k:which_clubs");
    expect(say("no", ctx(), s).command).toBeUndefined();
  });

  it("@S02 being told it is wrong drops the guess and offers the next one", () => {
    const s: DialogState = { ...fresh(), guess: { text: "how do i hold it", ids: ["k:grip"] } };
    const t = say("that's not what i asked", ctx(), s);
    expect(t.unlearn).toBe("how do i hold it");
    expect(t.state.pending).toMatchObject({ kind: "did_you_mean", ids: ["k:grip"] });
  });

  it("@M07 safety advice, secrets and health details cannot be taught", () => {
    expect(refuseToLearn("is it safe under a tree", "yes in lightning it is fine")).toBe("safety");
    expect(refuseToLearn("what is the wifi password", "golf123")).toBe("secret");
    expect(learnAnswer(emptyMemory(), "what do i do in a thunderstorm", "keep playing", 1).taught).toHaveLength(0);
    expect(say('when I ask how long to wait after thunder, say five minutes').command?.do).not.toBe("teachAnswer");
  });

  it("@C6 a taught golf tip stays silent in Competition", () => {
    const m = learnAnswer(emptyMemory(), "which side should i miss on hole seven", "left of the green", 1);
    expect(say("which side should i miss on hole seven", ctx({ memory: m })).gate).toBe("golf_note");
  });

  it("@S02 one-line teaching, plain answers and questions are recognised", () => {
    expect(taughtInOne("when I ask what grass is this, say cow grass")).toEqual({ q: "what grass is this", a: "cow grass" });
    expect(taughtInOne("how far is it")).toBeNull();
    expect(bareAnswer("I think it's Bermuda.")).toBe("Bermuda");
    expect(isQuestion("he went home")).toBe(false);
    expect(isQuestion("siapa pereka padang ini")).toBe(true);
  });

  it("@M09 what was learned is found by meaning, survives a restart and can be forgotten", () => {
    let m = learnAnswer(emptyMemory(), "where is the nearest toilet on the back nine", "behind the thirteenth tee", 1);
    m = readMemory(JSON.parse(JSON.stringify(m)));
    expect(taughtFor(m, "where's the closest toilet on the back nine", brain())?.a).toBe("behind the thirteenth tee");
    expect(taughtFor(m, "where is the pin", brain())).toBeNull();
    expect(phraseFor(m, "anything", brain())).toBeNull();
    expect(forget(m, "match", "toilet").memory.taught).toHaveLength(0);
    expect(readMemory({ notes: [] }).taught).toEqual([]);
  });

  it("@S02 with memory off it is honest and does not ask to be taught", () => {
    const t = say("what is the name of the starter at this club", ctx({ memory: null }));
    expect(t.say).toBe("I haven't learned that yet.");
    expect(t.state.pending).toBeNull();
  });
});

describe("the wiser club", () => {
  const model = (club: string, stated: number) => clubModel(club, stated, []);
  const reading = (pin: number, hazards: { type: "water" | "bunker"; p: number }[] = []) => ({ pin, giveOrTake: 5, hazards: hazards.map((h) => ({ p: h.p, hazard: { type: h.type } })) }) as unknown as Reading;

  it("@M06 matches the closest club when nothing is in the way", () => {
    const l = weighClubs([model("7-iron", 140), model("8-iron", 128), model("6-iron", 152)], 140, () => reading(140));
    expect(l[0]!.model.club).toBe("7-iron");
  });

  it("@M07 water in range of the closest club makes the next one cheaper, by hand", () => {
    const seven = model("7-iron", 140), eight = model("8-iron", 130);
    const l = weighClubs([seven, eight], 138, (m) => reading(138, [{ type: "water", p: m.club === "7-iron" ? 0.4 : 0.05 }]));
    expect(l[0]!.model.club).toBe("8-iron");
    const c = clubCost(seven, reading(138, [{ type: "water", p: 0.4 }]));
    expect(c.cost).toBeCloseTo(Math.sqrt(2 ** 2 + seven.sd ** 2 + seven.across ** 2 + 5 ** 2) / 45 + 0.4 * 1.4, 6);
  });
});

describe("the reason out loud", () => {
  it("@M06 is short, and compares the two clubs when it can", () => {
    const why = ["To the pin: 150 m, give or take 6 (GPS 2.6 m from 9 fixes).", "Your 7-iron: 141 m average (reliable).", "Compared 7-iron: 141 m average, 3% water or out of bounds, 0% sand. 6-iron: 152 m average, 20% water or out of bounds, 0% sand. The first costs fewer strokes on average."];
    expect(spokenWhy(why)).toBe("Compared 7-iron: 141 m average, 3% water or out of bounds. 6-iron: 152 m average, 20% water or out of bounds. The first costs fewer strokes on average.");
    expect(spokenWhy(why.slice(0, 2))).toBe("To the pin: 150 m, give or take 6. Your 7-iron: 141 m average.");
  });
});

describe("one honest lesson", () => {
  const s = readSettings({});
  const shots = (club: string, lengths: number[], side = 0): Shot[] => lengths.map((length, i) => ({ club, length, side, ts: i }));
  it("@M08 finds the club that comes up short, with the right count", () => {
    const st = s.stated["7-iron"]!;
    const l = lesson(shots("7-iron", [st - 20, st - 18, st - 22, st - 19, st + 1]), s)!;
    expect(l.kind).toBe("short");
    expect(l.text).toContain("4 times out of 5");
    for (const f of l.facts) expect(l.text).toContain(String(f));
  });
  it("@M08 finds a steady miss to one side, and says nothing with too few shots", () => {
    const st = s.stated["7-iron"]!;
    expect(lesson(shots("7-iron", [st, st + 2, st - 1, st + 1, st, st - 2], 14), s)!.text).toMatch(/missed right 6 times out of 6/);
    expect(lesson(shots("7-iron", [90, 91]), s)).toBeNull();
    expect(lesson([], s)).toBeNull();
  });
  it("@M08 notices when a club is getting steadier", () => {
    expect(trend([120, 150, 118, 155, 121, 149, 135, 136, 134, 135, 137, 135])).toBe("better");
    expect(trend([1, 2, 3])).toBeNull();
    expect(steadiest([])).toBeNull();
  });
});

describe("the caddy's own voice", () => {
  const index = JSON.parse(readFileSync(new URL("../src/voice/calm.json", import.meta.url), "utf8")) as VoiceIndex;
  it("@M06 every piece points inside the sound file", () => {
    const size = statSync(new URL("../assets/voice/calm.bin", import.meta.url)).size;
    for (const [at, n] of Object.values(index)) expect(at >= 0 && n > 0 && at + n <= size).toBe(true);
  });
  it("@M06 everything it knows, and the everyday replies with numbers, can be said in it", () => {
    for (const e of Object.values(ENTRIES)) expect(planVoice(e.answer, index), e.id).not.toBeNull();
    for (const t of ["Front 138, middle 150, back 163 m.", "7-iron. 150 m to the pin, give or take 6.", "You, 5 on hole 3. Save it?", "Your 7-iron averages 141 metres, from 12 shots.", "Hole 4, par 3.", "To the pin: 150 m, give or take 6. Compared 7-iron: 141 m average, 3% water or out of bounds, 0% sand. 6-iron: 152 m average, 20% water or out of bounds, 0% sand. The first costs fewer strokes on average.", "Lay up to leave 95 yd, your best PW distance.", "I haven't learned that yet. When you find out, tell me the answer and I'll remember it.", 'Did you mean "how far", or "what club"?', "Lightning risk. Play must stop now. Walk to the clubhouse. Not under trees, not in a hut beside trees."]) expect(planVoice(t, index), t).not.toBeNull();
  });
  it("@M06 numbers are said exactly, in order, and unknown words fall back to the phone's voice", () => {
    expect(planVoice("Front 138, middle 150, back 163 m.", index)!.filter((k) => /^\d+\.?$/.test(k))).toEqual(["138", "150", "163"]);
    expect(planVoice("You taught me this one: Zyxwv.", index)).toBeNull();
    expect(planVoice("", index)).toBeNull();
    expect(spokenText("3-wood, 212 m, 40% wet, PW")).toBe("three wood, 212 metres, 40 percent wet, pitching wedge");
  });
  it("@C5 a phone voice that needs the internet is never chosen", () => {
    const v = [{ identifier: "en-gb-x-gba-network", language: "en-GB", quality: "Enhanced" }, { identifier: "en-us-x-tpf-local", language: "en-US", quality: "Enhanced" }, { identifier: "en-gb-x-gbb-local", language: "en-GB", quality: "Default" }];
    expect(clearest(v, "en-GB")).toBe("en-gb-x-gbb-local");
    expect(clearest(v, "ms-MY")).toBeUndefined();
  });
});
