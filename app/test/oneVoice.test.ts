// NHR - Nahid Hasan Rayan
// oneVoice.test.ts: one question gets one answer, the microphone never hears the caddy, and scraps are left alone
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hearSpeaker, talkLimit, turns } from "../src/core/oneVoice";
import { unmishear } from "../src/core/mishear";
import { attend, isEcho, isRepeat, isScrap } from "../src/core/session";
import { forecastText, onTopic, type Forecast } from "../src/core/online";
import { shownRisk } from "../src/core/caddy";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { planVoice, type VoiceIndex } from "../src/core/voicePack";
import { band } from "../src/engine";

const c: DialogContext = { players: [{ id: "p1", name: "Nhr", me: true }], clubs: ["Driver", "7-iron"], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: true, speaker: null, memory: null, now: 1000 } as DialogContext;
const o = { caddyName: "Mango", stayOn: true, understood: false, waiting: false, sinceLast: 1000 };
const index = JSON.parse(readFileSync(new URL("../src/voice/calm.json", import.meta.url), "utf8")) as VoiceIndex;
const f = { at: 0, current: { temperature_2m: 25.2, apparent_temperature: 31.8, wind_speed_10m: 1.1, wind_direction_10m: 180, weather_code: 82 }, hourly: { precipitation_probability: [100, 90, 80, 70], weather_code: [82, 82, 61, 61] }, daily: {} } as unknown as Forecast;

describe("one voice", () => {
  afterEach(() => void vi.useRealTimers());

  it("@S02 only the newest of two questions may answer", () => {
    const t = turns();
    const a = t.next(), b = t.next();
    expect([t.is(a), t.is(b)]).toEqual([false, true]);
  });

  it("@S02 the caddy counts as talking until the newest sentence ends, even when it cuts off an older one", () => {
    const ends: (() => void)[] = [];
    let stopped = 0;
    const v = hearSpeaker({ say: (_t, _l, done) => { ends.at(-1)?.(); ends.push(done!); }, stop: () => void stopped++ });
    const done: string[] = [];
    v.say("first", "en", () => done.push("first"));
    v.say("second", "en", () => done.push("second"));
    expect(done).toEqual(["first"]);
    expect(v.talking.get()).toBe(true);
    ends[1]!();
    ends[1]!();
    expect(done).toEqual(["first", "second"]);
    expect(v.talking.get()).toBe(false);
    v.say("third", "en");
    v.stop();
    expect([stopped, v.talking.get()]).toEqual([1, false]);
  });

  it("@S02 a phone that never says it finished cannot keep the microphone closed", () => {
    vi.useFakeTimers();
    const v = hearSpeaker({ say: () => undefined, stop: () => undefined });
    v.say("hello", "en");
    vi.advanceTimersByTime(talkLimit("hello") + 1);
    expect(v.talking.get()).toBe(false);
  });

  it("@S02 scraps heard on the phone are left alone, and real short words still work", () => {
    for (const x of ["in", "now", "and the", "um"]) { expect(isScrap(x)).toBe(true); expect(attend({ ...o, text: x })).toBe(false); expect(attend({ ...o, text: x, waiting: true })).toBe(false); }
    expect(attend({ ...o, text: "attitude" })).toBe(false);
    expect(attend({ ...o, text: "attitude", teaching: true })).toBe(true);
    expect(attend({ ...o, text: "Mango" })).toBe(true);
    for (const x of ["yes", "no", "four", "why"]) expect(attend({ ...o, text: x, waiting: true }), x).toBe(true);
    expect(attend({ ...o, text: "bogey", understood: true })).toBe(true);
  });

  it("@S02 one sentence reported twice is one question; the same words later are a new one", () => {
    expect(isRepeat("Next hole", { text: "next hole", ts: 1000 }, 1900)).toBe(true);
    expect(isRepeat("next hole", { text: "next hole", ts: 1000 }, 4000)).toBe(false);
    expect(isRepeat("next hole", null, 1900)).toBe(false);
  });

  it("@S02 its own forecast coming back through the microphone is an echo", () => {
    const said = [{ text: "Wind 12 kilometres an hour from the south. 100 percent chance of rain in the next few hours.", ts: 0 }];
    expect(isEcho("Kimi an hour from the South 100", said, 1000)).toBe(true);
    expect(isEcho("how far is it", said, 1000)).toBe(false);
    expect(isEcho("change your voice", [{ text: 'Say "change your voice" to go back.', ts: 0 }], 1000)).toBe(false);
  });

  it("@S02 misheard golf words are put right, and ordinary sentences are not touched", () => {
    expect(unmishear("no I asked should I heat the ball not or soft")).toBe("should I hit the ball hard or soft");
    expect(unmishear("what clap should I use")).toBe("what club should I use");
    for (const x of ["no", "the heat is killing me", "I said no", "I want to eat", "how far is it"]) expect(unmishear(x)).toBe(x);
    for (const q of ["no I asked should I heat the ball not or soft", "should I hit the ball hard or soft"]) expect(turn(fresh(), q, c).say).toMatch(/smooth eighty percent/i);
  });

  it("@S02 change your voice changes the voice", () => {
    for (const q of ["change your voice", "vo attitude change your voice", "could you change your voice please"]) expect(turn(fresh(), q, c).command, q).toEqual({ do: "voice", to: "other" });
    expect(turn(fresh(), "use the phone's voice", c).command).toEqual({ do: "voice", to: "phone" });
    expect(turn(fresh(), "use your calm voice", c).command).toEqual({ do: "voice", to: "calm" });
  });

  it("@M07 a weather question gets the part it asked about, in the caddy's own voice", () => {
    expect(turn(fresh(), "what is the temperature now", c).command).toEqual({ do: "weather", when: "now", about: "heat" });
    expect(turn(fresh(), "how is the weather", c).command).toEqual({ do: "weather", when: "now" });
    expect(turn(fresh(), "will it rain", c).command).toMatchObject({ about: "rain" });
    expect(forecastText(f, "now", "en", "heat")).toEqual({ text: "The forecast says 25 degrees, feels like 32.", facts: [25, 32] });
    expect(forecastText(f, "now", "en").text).toContain("Almost no wind.");
    const storm = { ...f, current: { ...f.current, weather_code: 95, wind_speed_10m: 14 } } as Forecast;
    for (const part of ["heat", "wind", "rain", undefined] as const) {
      expect(forecastText(storm, "now", "en", part).text).toContain("follow the club siren");
      for (const x of [f, storm]) expect(planVoice(forecastText(x, "now", "en", part).text, index), forecastText(x, "now", "en", part).text).not.toBeNull();
    }
    for (const x of ["This is my own calm voice.", "I have one voice, so it never changes on you. I can speak slower or faster, or in Malay."]) expect(planVoice(x, index), x).not.toBeNull();
  });

  it("@S09 a page that is not about the question is not read out", () => {
    const eggs = "Easter egg The American technology company Google has added Easter eggs into many of its products and services, such as Google Search, YouTube, and Android.";
    expect(onTopic("what do you think about my swing google", eggs)).toBe(false);
    expect(onTopic("who is Tiger Woods", "Tiger Woods is an American professional golfer.")).toBe(true);
    expect(onTopic("what is it", eggs)).toBe(false);
  });

  it("@M07 the word beside a risk agrees with the percent shown", () => {
    expect(band(shownRisk(0.097))).toBe("tight");
    expect(band(shownRisk(0.094))).toBe("low");
    expect(band(shownRisk(0.304))).toBe("tight");
  });
});
