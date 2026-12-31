// NHR - Nahid Hasan Rayan
// reminders.test.ts: reminders, timers and alarms from plain words, and the clock, the date and the weather said aloud
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fresh, turn, type DialogContext, type DialogState } from "../src/core/dialog";
import { emptyMemory } from "../src/core/memory";
import { forecastText } from "../src/core/online";
import { COMMON, dueLine, dueNow, listLine, remindAsk, setLine, type Reminder } from "../src/core/reminders";
import { readSettings } from "../src/core/settings";
import { planVoice, spokenText, type VoiceIndex } from "../src/core/voicePack";

const pack = (f: string): VoiceIndex => JSON.parse(readFileSync(new URL(`../src/voice/${f}.json`, import.meta.url), "utf8")) as VoiceIndex;
const en = pack("calm"), my = pack("calm-ms");
const now = new Date(2026, 11, 31, 16, 20).getTime();
const at = (d: number, h: number, m = 0) => new Date(2026, 11, 31 + d, h, m).getTime();
const ctx = (over: Partial<DialogContext> = {}): DialogContext => ({ players: [{ id: "p1", name: "You", me: true }], clubs: ["Driver"], par: 4, hole: 3, lang: "en", caddyName: "Mango", inRound: true, now, memory: emptyMemory(), ...over }) as unknown as DialogContext;
const ask = (x: string, s: DialogState = fresh()) => turn(s, x, ctx());
const set = (x: string, about = "") => { const r = remindAsk(x, now, 3, about); return r?.act === "set" ? [r.kind, r.when.at ?? `hole ${r.when.hole}`, r.what] : r?.act ?? null; };

describe("reminders", () => {
  it("[R01] a length, a clock time, a day and a hole are all understood", () => {
    const want: [string, unknown[]][] = [
      ["Remind me in 30 mins to drink water", ["remind", now + 1_800_000, "drink water"]],
      ["Remind me to call Ali in one hour", ["remind", now + 3_600_000, "call ali"]],
      ["remind me in an hour and a half to stretch", ["remind", now + 5_400_000, "stretch"]],
      ["remind me in two hours and fifteen minutes", ["remind", now + 8_100_000, ""]],
      ["remind me at 5 pm to leave", ["remind", at(0, 17), "leave"]],
      ["remind me at five thirty to call my mother", ["remind", at(0, 17, 30), "call my mother"]],
      ["remind me to submit my assignment tomorrow at nine am", ["remind", at(1, 9), "submit my assignment"]],
      ["remind me tomorrow to bring my glove", ["remind", at(1, 8), "bring my glove"]],
      ["remind me on hole five to check the scorecard", ["remind", "hole 5", "check the scorecard"]],
      ["remind me on the next hole to drink water", ["remind", "hole 4", "drink water"]],
      ["Set a timer for 10 minutes", ["timer", now + 600_000, ""]],
      ["set a ten minute timer", ["timer", now + 600_000, ""]],
      ["Set an alarm for 6 am", ["alarm", at(1, 6), ""]],
      ["wake me up at quarter to seven", ["alarm", at(1, 6, 45), ""]],
      ["ingatkan saya dalam tiga puluh minit untuk minum air", ["remind", now + 1_800_000, "minum air"]],
      ["ingatkan saya pukul 5 petang", ["remind", at(0, 17), ""]],
    ];
    for (const [x, r] of want) expect(set(x), x).toEqual(r);
  });

  it("[R01] 'about this' is the last thing that was asked, in the conversation itself", () => {
    const a = ask("What is the penalty for a lost ball?");
    const b = ask("Hey Mango, remind me in 30 minutes about this", a.state);
    expect(b.command).toMatchObject({ do: "remind", ask: { act: "set", what: "what is the penalty for a lost ball", when: { at: now + 1_800_000 } }, span: true });
  });

  it("[R01] a missing time is asked for, and the answer may be only the time", () => {
    const a = ask("remind me to buy milk");
    expect(a.say).toMatch(/^When\?/);
    expect(ask("ten minutes", a.state).command).toMatchObject({ ask: { what: "buy milk", when: { at: now + 600_000 } } });
    expect(ask("at five thirty", a.state).command).toMatchObject({ ask: { when: { at: at(0, 17, 30) } }, span: false });
    expect(ask("never mind", a.state).say).toBe("Okay, no reminder.");
  });

  it("[R01] what only looks like a reminder keeps its old meaning", () => {
    for (const x of ["what time is it", "Remind me what a stableford is", "remind me to drink", "remember that my seven iron goes 140", "tell me a joke", "I got a five", "how far", "what club", "end the round", "next hole"]) expect(remindAsk(x, now, 3, ""), x).toBeNull();
    expect(ask("remember that my seven iron goes 140").command?.do).toBe("note");
  });

  it("[R01] the list and taking back", () => {
    expect(ask("What are my reminders").command).toEqual({ do: "remind", ask: { act: "list" } });
    expect(ask("cancel all my reminders").command).toMatchObject({ ask: { act: "cancel", which: "all" } });
    expect(ask("stop the timer").command).toMatchObject({ ask: { act: "cancel", kind: "timer" } });
    const l: Reminder[] = [{ id: "a", kind: "remind", what: "drink water", at: now + 720_000, hole: null }, { id: "b", kind: "remind", what: "", at: null, hole: 5 }];
    expect(listLine(l, now, "en")).toBe("You have 2 reminders. The next one is in 12 minutes. Drink water.");
    expect(dueNow(l, now, 4)).toEqual([]);
    expect(dueNow(l, now, 5).map((x) => x.id)).toEqual(["b"]);
    expect(dueNow(l, now + 720_000, 4).map((x) => x.id)).toEqual(["a"]);
  });

  it("[R01] they survive a restart, and a broken record costs the list and nothing else", () => {
    const x: Reminder = { id: "a", kind: "timer", what: "", at: now, hole: null };
    expect(readSettings({ onboarded: true, reminders: [x] })).toMatchObject({ onboarded: true, reminders: [x] });
    expect(readSettings({ onboarded: true, reminders: [{ id: 5 }] })).toMatchObject({ onboarded: true, reminders: [] });
  });

  it("[R01] everything the caddy says about them is said aloud", () => {
    const say = (t: string, l: "en" | "ms") => expect(planVoice(t, l === "en" ? en : my, l), t).not.toBeNull();
    for (const l of ["en", "ms"] as const) for (const kind of ["remind", "timer", "alarm"] as const) {
      for (const min of [0.5, 1, 2, 10, 30, 45, 60, 61, 90, 135, 600, 1500]) for (const how of ["span", "clock"] as const) say(setLine({ kind, at: now + min * 60_000, hole: null }, now, l, how), l);
      for (const late of [false, true]) say(dueLine({ id: "", kind, what: "", at: now, hole: null }, l, late), l);
      say(setLine({ kind, at: null, hole: 7 }, now, l, "span"), l);
    }
    for (const what of [...COMMON, "call Ali", "buy milk and eggs", "pay the electricity bill", "give my supervisor the report", "wash the car"]) say(dueLine({ id: "", kind: "remind", what, at: now, hole: null }, "en"), "en");
    for (const t of ["You have no reminders.", "You have one reminder. The next one is in 12 minutes.", "You have 2 reminders. The next one is on hole 5.", "Okay. It's cancelled.", "Okay. All of them are cancelled.", "There's nothing to cancel.", "Okay, no reminder.", ask("remind me to buy milk").say!]) say(t, "en");
  });
});

describe("the clock, the date and the weather", () => {
  it("[S02] a time and a date are said the way people say them", () => {
    expect(spokenText("It's 16:05.")).toBe("It's 4 oh 5 p m.");
    expect(spokenText("It's 00:30.")).toBe("It's 12 30 a m.");
    expect(spokenText("It's 12:00.")).toBe("It's noon.");
    expect(spokenText("Today is Thursday 31 December.")).toBe("Today is Thursday the thirty-first of December.");
    expect(spokenText("Pukul 16:05.", "ms")).toBe("Pukul 4 5 minit petang.");
  });

  it("[S02] every minute of the day, every day of the year and every kind of forecast is said aloud", () => {
    const missing = new Set<string>();
    const say = (t: string, l: "en" | "ms" = "en") => { if (!planVoice(t, l === "en" ? en : my, l)) missing.add(t); };
    for (let m = 0; m < 1440; m++) {
      const t = new Date(2027, 0, 5, 0, m).getTime();
      say(turn(fresh(), "What time is it", ctx({ now: t })).say!);
      say(turn(fresh(), "pukul berapa sekarang", ctx({ now: t, lang: "ms" })).say!, "ms");
    }
    for (let d = 0; d < 366; d++) {
      const t = new Date(2027, 0, 1 + d, 9).getTime();
      for (const q of ["What is the date today", "What is the date tomorrow", "What month is it", "What year is it", "How many days until new year"]) say(turn(fresh(), q, ctx({ now: t })).say!);
      say(turn(fresh(), "hari ini hari apa", ctx({ now: t, lang: "ms" })).say!, "ms");
    }
    for (const x of ["tokyo", "dhaka", "london", "kuala lumpur", "new york", "uk"]) say(turn(fresh(), `what time is it in ${x}`, ctx()).say!);
    for (const code of [0, 2, 3, 45, 51, 61, 63, 65, 80, 95]) for (let t = 20; t <= 38; t += 3) {
      const f = { current: { temperature_2m: t, apparent_temperature: t + 5, wind_speed_10m: t - 19, wind_direction_10m: t * 37 % 360, weather_code: code, relative_humidity_2m: 70 }, hourly: { precipitation_probability: [t, 5, 5, 5], weather_code: [code, code, code, code], time: [] }, daily: { sunset: [`2027-01-01T19:${t}`], temperature_2m_max: [t, t + 1], temperature_2m_min: [t - 6, t - 5], precipitation_probability_max: [20, t], weather_code: [code, code] } } as unknown as Parameters<typeof forecastText>[0];
      for (const l of ["en", "ms"] as const) {
        for (const w of ["now", "tomorrow", "sunset"] as const) say(forecastText(f, w, l).text, l);
        for (const a of ["heat", "wind", "rain"] as const) say(forecastText(f, "now", l, a).text, l);
      }
    }
    expect([...missing].slice(0, 12)).toEqual([]);
  });

  it("[S05] the reminder cards follow the app's language, not the language of the caddie card", () => {
    const src = readFileSync(new URL("../src/screens/Caddy.tsx", import.meta.url), "utf8");
    const from = src.indexOf("{app.settings.reminders.map"), cards = src.slice(from, src.indexOf("</Card>", from));
    expect(cards).toContain('ms0 ? "Batal" : "Cancel"');
    expect(cards).not.toMatch(/\bms\b/);
  });
});
