// NHR - Nahid Hasan Rayan
// smartTalk.test.ts: the always-on microphone, memory, everyday talk, voice navigation and online answers
import { describe, it, expect } from "vitest";
import { fresh, turn, voiceHelp, type DialogContext, type DialogState } from "../src/core/dialog";
import { attend, FOLLOW_UP_MS, isEcho, restMs } from "../src/core/session";
import { aboutMe, addFact, addNote, addTurn, countHabit, emptyMemory, factIn, factOf, favouriteAsk, forget, learnPair, meaningOf, readMemory, recall, refuseToKeep, shareable, teach } from "../src/core/memory";
import { askOnline, chatRequest, fetchForecast, firstSentences, forecastText, forecastUrl, lookUp } from "../src/core/online";
import { DEFAULT_STATED, readSettings } from "../src/core/settings";
import { newTally, Outbox, type Context } from "../src/core/outbox";
import { rulesReceipt } from "../src/core/receipt";
import { numbersIn } from "../src/engine";
import type { Net } from "../src/core/wording";
import type { Player } from "../src/core/round";

const NOW = new Date(2026, 11, 23, 9, 5).getTime();
const players: Player[] = [{ id: "p1", name: "Nahid", me: true }, { id: "p2", name: "Ayham", me: false }];
const ctx = (over: Partial<DialogContext> = {}): DialogContext => ({ players, clubs: Object.keys(DEFAULT_STATED), par: 4, hole: 3, lang: "en", caddyName: "Bayu", inRound: false, speaker: null, memory: emptyMemory(), tees: ["black", "blue", "white", "red"], now: NOW, ...over });
const cmd = (t: string, c = ctx()) => turn(fresh(), t, c).command;
const say = (t: string, c = ctx()) => turn(fresh(), t, c).say ?? "";
function talk(lines: string[], c = ctx()) {
  let s: DialogState = fresh();
  return lines.map((l) => {
    const r = turn(s, l, c);
    s = r.state;
    return r;
  });
}

describe("microphone that stays on", () => {
  const base = { caddyName: "Bayu", stayOn: true, understood: false, waiting: false, group: true, sinceLast: FOLLOW_UP_MS + 1 };
  it("@S02 stays on by default, also for settings saved before this version", () => {
    expect(readSettings({ voice: { conversation: true } }).voice.stayOn).toBe(true);
  });
  it("@C5 talk between players is left alone unless it is for the caddy", () => {
    expect(attend({ ...base, text: "did you see the football last night" })).toBe(false);
    expect(attend({ ...base, text: "Bayu, did you see the football" })).toBe(true);
    expect(attend({ ...base, text: "how far", understood: true })).toBe(true);
    expect(attend({ ...base, text: "yes", waiting: true })).toBe(true);
    expect(attend({ ...base, text: "and what about you", sinceLast: 3000 })).toBe(true);
    expect(attend({ ...base, text: "I told him the club was closed so we drove all the way back", understood: true })).toBe(false);
  });
  it("@S02 alone on the course, a whole question or request needs no name, however long ago the last answer was", () => {
    const solo = { ...base, group: false };
    for (const text of ["what is the capital of France", "tell me a joke", "why do I have to keep on repeating", "are you still there"]) expect(attend({ ...solo, text }), text).toBe(true);
    for (const text of ["in the", "nice", "the grass over there", "um well"]) expect(attend({ ...solo, text }), text).toBe(false);
  });
  it("@S02 silence never ends it, and its own voice is not taken as an answer", () => {
    expect([0, 3, 50].map(restMs)).toEqual([250, 700, 1500]);
    const said = [{ text: "Lightning risk. Stop play now and walk to the clubhouse.", ts: NOW }];
    expect(isEcho("stop play now and walk to the clubhouse", said, NOW + 2000)).toBe(true);
    expect(isEcho("how far is it now", said, NOW + 2000)).toBe(false);
    expect(isEcho("how is the weather", [{ text: "All good. The bag is light and so am I. How about you?", ts: NOW }], NOW + 2000)).toBe(false);
    expect(isEcho("stop play now and walk to the clubhouse", said, NOW + 60_000)).toBe(false);
  });
  it("@S02 only a clear request turns the microphone off; thanks does not", () => {
    for (const t of ["stop listening", "mic off", "turn off the mic", "matikan mikrofon"]) expect(turn(fresh(), t, ctx()).micOff, t).toBe(true);
    expect(turn(fresh(), "thanks", ctx()).micOff).toBeUndefined();
  });
});

describe("the whole app by voice", () => {
  it("@S02 starts rounds, scrolls, closes and opens every screen", () => {
    expect(cmd("start a 9 hole round with Ali and Ben")).toEqual({ do: "startRound", holes: 9, start: 1, handicapRound: false, others: ["Ali", "Ben"] });
    expect(cmd("play the back nine holes")).toMatchObject({ do: "startRound", holes: 9, start: 10 });
    expect(cmd("start a handicap round")).toMatchObject({ handicapRound: true });
    expect(turn(fresh(), "start a round", ctx({ inRound: true })).command).toBeUndefined();
    expect(cmd("scroll down")).toEqual({ do: "scroll", to: "down" });
    expect(cmd("scroll to the top")).toEqual({ do: "scroll", to: "top" });
    expect(cmd("go back")).toEqual({ do: "close" });
    for (const w of ["terms", "privacy", "memory", "debrief"] as const) expect(cmd(`open ${w}`), w).toEqual({ do: "open", what: w });
    expect(cmd("how am I doing")).toEqual({ do: "tally" });
    expect(cmd("which hole is this")).toEqual({ do: "where" });
  });
  it("@S02 changes settings from everyday words", () => {
    const s0 = readSettings({});
    const after = (t: string) => {
      const c = cmd(t);
      if (c?.do !== "set") throw new Error(`${t}: ${JSON.stringify(c)}`);
      return readSettings({ ...s0, ...c.change.patch(s0) });
    };
    expect(after("use yards").units).toBe("yd");
    expect(after("speak in Malay").lang).toBe("ms");
    expect(after("bigger text").textScale).toBe(1.3);
    expect(after("set my handicap to twenty two").handicapIndex).toBe(22);
    expect(after("use the monsoon theme").theme).toBe("monsoon");
    expect(after("change the look").theme).not.toBe(s0.theme);
    expect(after("turn off the pace reminders").alerts.pace).toBe(false);
    expect(after("turn on hands free").voice).toMatchObject({ handsFree: true, stayOn: true });
    expect(after("play from the blue tees").tee).toBe("blue");
  });
  it("@C5 deleting everything is never done by voice alone, and forgetting asks first", () => {
    expect(cmd("delete everything")).toEqual({ do: "wipe" });
    const [a, b] = talk(["forget everything", "yes"]);
    expect(a!.command).toBeUndefined();
    expect(b!.command).toEqual({ do: "forget", what: "all", q: "" });
    expect(talk(["forget everything", "no"])[1]!.command).toBeUndefined();
  });
  it("@M07 safety words still win over everything new", () => {
    expect(cmd("I heard thunder")).toEqual({ do: "safety", event: "thunder" });
    expect(cmd("remember I saw lightning")).toEqual({ do: "safety", event: "flash" });
    expect(cmd("will there be thunder this afternoon")).toEqual({ do: "weather", when: "now" });
  });
  it("@S02 ordinary sentences with a number are not taken as scores", () => {
    for (const t of ["I had two coffees this morning", "my wife made me three sandwiches"]) {
      const r = turn(fresh(), t, ctx());
      expect(r.state.pending, t).toBeNull();
      expect(r.open, t).toBe(t);
    }
  });
});

describe("memory", () => {
  it("@S04 keeps notes and finds them again by meaning words", () => {
    expect(cmd("Remember that I parked at B2 near the lift")).toEqual({ do: "note", text: "I parked at B2 near the lift" });
    let m = addNote(emptyMemory(), "I parked at B2 near the lift", NOW);
    m = addNote(m, "my putts are breaking left today", NOW + 1, 4);
    expect(recall(m, "parking")[0]!.text).toContain("B2");
    expect(recall(m, "putting")[0]).toMatchObject({ topic: "golf", hole: 4 });
    expect(recall(m, "")[0]!.text).toContain("putts");
    expect(recall(m, "bananas")).toEqual([]);
    expect(turn(fresh(), "where did I park", ctx({ memory: m })).command).toMatchObject({ do: "recall" });
  });
  it("@S04 learns facts, and a new one replaces the old", () => {
    expect(factIn("I want to break 90")).toEqual({ kind: "goal", subject: "goal", value: "break 90" });
    expect(factIn("do I like it?")).toBeNull();
    let m = addFact(emptyMemory(), factIn("I like badminton")!, NOW);
    m = addFact(m, factIn("my name is Rayan")!, NOW);
    m = addFact(m, factIn("I don't like badminton")!, NOW + 1);
    m = addFact(m, factIn("my goal is to break 90")!, NOW);
    expect(m.facts.filter((f) => f.subject === "badminton").map((f) => f.kind)).toEqual(["dislike"]);
    expect(factOf(m, "name")).toBe("Rayan");
    expect(aboutMe(m, "en")).toMatch(/your goal is to break 90/);
    expect(shareable(m).join(" ")).not.toContain("Rayan");
  });
  it("@S04 greets by name and offers what this golfer asks for most", () => {
    let m = addFact(emptyMemory(), { kind: "name", subject: "name", value: "Rayan" }, NOW);
    for (let i = 0; i < 6; i++) m = countHabit(m, "club");
    expect(favouriteAsk(m)).toBe("club");
    expect(say("hello", ctx({ memory: m }))).toMatch(/^Good morning, Rayan\..*club/);
  });
  it("@S04 learns the golfer's own words, taught at once or after the same pair twice", () => {
    const m = teach(emptyMemory(), "Rocket time", "what club");
    expect(turn(fresh(), "rocket time", ctx({ memory: m })).command).toMatchObject({ do: "club" });
    let n = learnPair(emptyMemory(), "gimme the number", "how far");
    expect(meaningOf(n, "gimme the number")).toBeNull();
    n = learnPair(n, "gimme the number", "how far");
    expect(turn(fresh(), "gimme the number", ctx({ memory: n })).command).toEqual({ do: "distance" });
    const loop = teach(emptyMemory(), "aa bb", "aa bb");
    expect(turn(fresh(), "aa bb", ctx({ memory: loop })).open).toBe("aa bb");
    expect(turn(fresh(), "I heard thunder", ctx({ memory: teach(emptyMemory(), "I heard thunder", "what club") })).command).toMatchObject({ do: "safety" });
  });
  it("@C5 secrets, health and beliefs are never kept and never offered to the internet", () => {
    for (const t of ["my card number is 4111", "call 0123456789", "I have diabetes", "I take insulin", "my password is birdie", "I am a muslim"]) {
      expect(refuseToKeep(t), t).not.toBeNull();
      expect(addNote(emptyMemory(), t, NOW).notes).toEqual([]);
      expect(JSON.stringify(addTurn(emptyMemory(), t, "ok", NOW).journal)).not.toContain(t);
      expect(turn(fresh(), t, ctx()).open, t).toBeUndefined();
    }
  });
  it("@M09 forgetting removes notes, facts and past conversation, and a broken record starts clean", () => {
    let m = addNote(emptyMemory(), "parked at B2", NOW);
    m = addTurn(m, "remember I parked at B2", "Got it", NOW);
    m = addFact(m, { kind: "like", subject: "durian", value: "durian" }, NOW);
    const r = forget(m, "match", "parked");
    expect(r.gone).toBe(1);
    expect(JSON.stringify(r.memory)).not.toContain("B2");
    expect(r.memory.facts).toHaveLength(1);
    expect(forget(m, "all").memory).toEqual(emptyMemory());
    expect(readMemory({ notes: "broken" })).toEqual(emptyMemory());
    let big = emptyMemory();
    for (let i = 0; i < 600; i++) big = addTurn(addNote(big, `note ${i}`, i), `line ${i}`, "ok", i);
    expect([big.notes.length, big.journal.length]).toEqual([500, 600]);
  });
});

describe("everyday talk with no signal", () => {
  it("@S02 answers small talk, the time and the Rules, in both languages", () => {
    expect(say("what time is it")).toBe("It's 09:05.");
    expect(say("I hit a bad shot")).toMatch(/gone|happens|Leave it/);
    expect(say("I lost my ball what is the rule")).toMatch(/three minutes.*18\.2/);
    expect(say("my ball is plugged")).toMatch(/16\.3/);
    expect(say("apa khabar", ctx({ lang: "ms" }))).toMatch(/baik/i);
    expect(say("bola hilang peraturan", ctx({ lang: "ms" }))).toMatch(/tiga minit/);
  });
  it("@C6 no small talk or Rules answer gives a club or a distance to the green", () => {
    for (const t of ["tell me a joke", "I'm nervous", "how are you", "great drive", "I'm bored", "my ball is unplayable"]) for (const n of [0, 1, 2]) expect(turn({ ...fresh(), turns: n }, t, ctx()).say).not.toMatch(/\d+\s*(m|metres|yards)\b|iron/i);
  });
  it("@M07 someone in danger gets help first, and nothing goes online", () => {
    const r = turn(fresh(), "I want to die", ctx());
    expect(r.say).toMatch(/999.*7627 2929/);
    expect(r.open).toBeUndefined();
    expect(r.command).toBeUndefined();
  });
});

const forecast = {
  current: { temperature_2m: 31.4, apparent_temperature: 37.2, relative_humidity_2m: 74, weather_code: 2, wind_speed_10m: 8.6, wind_direction_10m: 225 },
  hourly: { time: ["a", "b", "c", "d"], precipitation_probability: [20, 45, 60, null], weather_code: [2, 3, 95, 95] },
  daily: { weather_code: [95, 61], temperature_2m_max: [33, 32], temperature_2m_min: [24, 24], precipitation_probability_max: [80, 55], sunset: ["2026-12-23T19:12", "2026-12-24T19:12"] },
};
const net = (get: (u: string) => unknown, post: (b: unknown) => unknown = () => ({})): Net & { seen: string[]; sent: unknown[] } => {
  const seen: string[] = [];
  const sent: unknown[] = [];
  return { seen, sent, get: async (u) => (seen.push(u), get(u)), post: async (_u, b) => (sent.push(b), post(b)) };
};
const ask = (over: object = {}) => ({ url: "https://x.test/api/chat", mode: "play" as const, lang: "en" as const, text: "What should Ayham cook tonight?", history: [], about: ["you like badminton"], names: ["Ayham", "Nahid"], ...over });

describe("online answers", () => {
  it("@C5 are off by default and need a spoken yes that says what is sent", () => {
    expect(readSettings({}).online).toEqual({ answers: false, about: false, weather: false });
    const [a, b] = talk(["turn on online answers", "yes"]);
    expect(a!.say).toMatch(/without your name or location/);
    expect(a!.command).toBeUndefined();
    expect(b!.command).toEqual({ do: "online", on: true });
    expect(cmd("go offline")).toEqual({ do: "online", on: false });
  });
  it("@M07 the forecast is checked, called a forecast, and warns about storms", async () => {
    const n = net(() => forecast);
    const f = (await fetchForecast(n, { lat: 3.053788, lng: 101.681268 }, NOW))!;
    expect(n.seen[0]).toContain("latitude=3.05&longitude=101.68");
    const w = forecastText(f, "now", "en");
    expect(w.text).toBe("The forecast for the course: partly cloudy, 31 degrees, feels like 37. Wind 9 kilometres an hour from the south-west. 60 percent chance of rain in the next few hours. Storms are in the forecast. I can't detect lightning, so follow the club siren.");
    for (const when of ["now", "tomorrow", "sunset"] as const) for (const l of ["en", "ms"] as const) {
      const x = forecastText(f, when, l);
      for (const k of numbersIn(x.text)) expect(x.facts, `${when} ${l} ${k}`).toContain(k);
    }
    expect(await fetchForecast(net(() => ({ current: {} })), { lat: 3, lng: 101 }, NOW)).toBeNull();
    expect(await fetchForecast(net(() => { throw new Error("down"); }), { lat: 3, lng: 101 }, NOW)).toBeNull();
    expect(forecastUrl({ lat: 3.0537, lng: 101.6812 })).not.toContain("3.0537");
  });
  it("@S09 a look-up reads the first sentences and says nothing when unsure", async () => {
    const pages = { pages: [{ key: "St_Andrews", title: "St Andrews" }] };
    const ok = net((u) => (u.includes("/search/") ? pages : { title: "St Andrews", extract: "St Andrews (Scots: S. Aundraes) is a town in Fife, Scotland. It is known as the home of golf." }));
    expect((await lookUp(ok, "St Andrews", "en", []))!.text).toBe("St Andrews is a town in Fife, Scotland. It is known as the home of golf.");
    expect(await lookUp(net((u) => (u.includes("/search/") ? pages : { title: "x", extract: "may refer to", type: "disambiguation" })), "x y", "en", [])).toBeNull();
    const none = net(() => ({ pages: [] }));
    expect(await lookUp(none, "Ayham", "en", ["Ayham"])).toBeNull();
    expect(none.seen).toEqual([]);
    expect(firstSentences("One. ".repeat(200)).length).toBeLessThanOrEqual(303);
  });
  it("@C5 a question leaves without names, and never in Competition", async () => {
    const n = net(() => ({}), () => ({ text: "Something quick, like fried rice.", source: "model" }));
    expect(await askOnline(n, ask({ history: [{ who: "me", text: "Ayham is here" }] }))).toEqual({ ok: true, text: "Something quick, like fried rice." });
    expect(JSON.stringify(n.sent)).not.toMatch(/Ayham|Nahid/);
    expect(chatRequest(ask({ mode: "competition" }))).toBeNull();
    const c = net(() => ({}));
    expect(await askOnline(c, ask({ mode: "competition" }))).toEqual({ ok: false, why: "off" });
    expect(c.sent).toEqual([]);
  });
  it("@A53 an online answer with a distance or a club is not spoken", async () => {
    for (const text of ["You have 142 metres left.", "Take the 7-iron.", "It is safe to play through thunder."]) expect(await askOnline(net(() => ({}), () => ({ text, source: "model" })), ask())).toEqual({ ok: false, why: "refused" });
    expect(await askOnline(net(() => ({}), () => ({ text: "", source: "budget" })), ask())).toEqual({ ok: false, why: "budget" });
    expect(await askOnline(net(() => ({}), () => ({ nope: 1 })), ask())).toEqual({ ok: false, why: "failed" });
  });
});

describe("rules gate for conversation", () => {
  const c: Context = { mode: "play", handicapRound: true, organiserLock: false, distanceAllowed: true, quiet: false, talk: "full", insights: true, paceAlerts: true, speak: false, lang: "en" };
  const box = () => new Outbox({ say() {}, stop() {} }, { now: () => NOW });
  const m = (type: "golf_note" | "open_chat" | "weather" | "small_talk") => ({ type, text: "hello", facts: [], asked: true });
  it("@C6 in Competition golf notes and open answers are blocked, forecast and small talk are not", () => {
    const o = box();
    expect(o.send(m("golf_note"), c)).toBe("blocked");
    expect(o.send(m("open_chat"), c)).toBe("blocked");
    expect(o.send(m("weather"), c)).toBe("sent");
    expect(o.send(m("small_talk"), c)).toBe("sent");
  });
  it("@C6 the receipt counts a whole long round, also after the app was closed", () => {
    const o = box();
    let saved = newTally("r1");
    o.tally = saved;
    o.onTally = (t) => (saved = t);
    o.send({ type: "club_advice", text: "a", facts: [], asked: true }, { ...c, handicapRound: false });
    o.send({ type: "club_advice", text: "a", facts: [], asked: true }, c);
    for (let i = 0; i < 70; i++) o.send({ type: "scoring", text: "ok", facts: [] }, c);
    const o2 = box();
    o2.tally = JSON.parse(JSON.stringify(saved));
    const r = rulesReceipt(o2.log, { course: "BJ", startedAt: 0, mode: "competition", distanceAllowed: true, version: "0.12.0", now: NOW }, o2.tally);
    expect(r).toContain("Modes seen in the log: competition, play");
    expect(r).toContain("Messages given: 71");
    expect(r).toContain("Held back by the rules gate: 1 (club_advice)");
    expect(r).toContain("whole round");
  });
  it("@S02 the help list covers the new things to say", () => {
    for (const l of ["en", "ms"] as const) expect(voiceHelp(l, "Bayu").join(" ")).toMatch(/B2/);
  });
});
