// NHR - Nahid Hasan Rayan
// watch.test.ts: thunder and sirens the caddy thinks it heard, the golfer's answer, heat in the forecast and water reminders
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { drank, freshDrinks, heatNow, onHeat, shortCourse } from "../src/core/heat";
import { stormAhead, type Forecast } from "../src/core/online";
import { FINE_MS, fineText, onSky, OPEN_MS, openSky, quietSky, realText, saidFine, skyAnswer, skyText, waitedText, type SkyHeard } from "../src/core/sky";
import { spokenSetting } from "../src/core/voiceSettings";
import { planVoice, type VoiceIndex } from "../src/core/voicePack";
import { guard } from "../src/engine";

const index = JSON.parse(readFileSync(new URL("../src/voice/calm.json", import.meta.url), "utf8")) as VoiceIndex;
const T = 1_000_000_000, MIN = 60_000;
const thunder = (sure: number): SkyHeard => ({ kind: "thunder", sure });
const siren = (sure: number): SkyHeard => ({ kind: "siren", sure });
const c = (now: number, x: { stormy?: boolean; holding?: boolean } = {}) => ({ now, stormy: false, holding: false, ...x });

describe("thunder and sirens", () => {
  it("@M07 asks at the first clear sound, and with storms in the forecast at a fainter one", () => {
    expect(onSky(quietSky(), thunder(0.35), c(T)).act).toBe("ask");
    expect(onSky(quietSky(), thunder(0.34), c(T)).act).toBeNull();
    expect(onSky(quietSky(), thunder(0.2), c(T, { stormy: true })).act).toBe("ask");
    expect(onSky(quietSky(), siren(0.2), c(T, { stormy: true })).act).toBeNull();
    expect(onSky(quietSky(), siren(0.35), c(T)).act).toBe("ask");
    expect(onSky(quietSky(), thunder(NaN), c(T)).act).toBeNull();
  });

  it("@M07 one long roll is asked about once; a second one with no answer stops play", () => {
    let r = onSky(quietSky(), thunder(0.8), c(T));
    r = onSky(r.state, thunder(0.9), c(T + 5_000));
    expect(r.act).toBeNull();
    r = onSky(r.state, thunder(0.9), c(T + 15_000));
    expect(r.act).toBeNull();
    expect(onSky(r.state, thunder(0.5), c(T + 90_000)).act).toBe("sure");
    expect(onSky(r.state, siren(0.5), c(T + 90_000)).act).toBe("ask");
    expect(onSky(r.state, thunder(0.5), c(T + 20 * MIN)).act).toBe("ask");
  });

  it("@M07 after all good a sound must be clear and come twice, and only for ten minutes", () => {
    const s = saidFine(onSky(quietSky(), thunder(0.7), c(T)).state, T + 10_000);
    expect(openSky(s, T + 11_000)).toBeNull();
    const faint = onSky(s, thunder(0.5), c(T + 2 * MIN));
    expect(faint.act).toBeNull();
    expect(onSky(faint.state, thunder(0.5), c(T + 3 * MIN)).act).toBeNull();
    const once = onSky(s, thunder(0.9), c(T + 2 * MIN));
    expect(once.act).toBeNull();
    expect(onSky(once.state, thunder(0.9), c(T + 3 * MIN)).act).toBe("ask");
    expect(onSky(s, thunder(0.4), c(T + 10_000 + FINE_MS)).act).toBe("ask");
    // NHR: saying that thunder was a lorry says nothing about a siren
    expect(onSky(s, siren(0.4), c(T + MIN)).act).toBe("ask");
  });

  it("@M07 while play is stopped nothing is said again, but the wait starts afresh", () => {
    expect(onSky(quietSky(), thunder(0.4), c(T, { holding: true })).act).toBe("more");
    expect(onSky(quietSky(), thunder(0.3), c(T, { holding: true, stormy: true })).act).toBeNull();
  });

  it("@M07 the question stays open for five minutes", () => {
    const s = onSky(quietSky(), siren(0.9), c(T)).state;
    expect(openSky(s, T + OPEN_MS - 1)).toBe("siren");
    expect(openSky(s, T + OPEN_MS)).toBeNull();
    expect(openSky(quietSky(), T)).toBeNull();
  });

  it("@M07 says that it only thinks so, where to go, and how to say it was something else", () => {
    for (const k of ["thunder", "siren"] as const) {
      expect(skyText(k, "ask", false, "en")).toMatch(/^I think I heard .*say, all good\.$/);
      expect(skyText(k, "ask", false, "ms")).toMatch(/^Saya rasa/);
      expect(skyText(k, "sure", false, "en")).toMatch(/stop now, and go in/);
    }
    expect(skyText("thunder", "ask", true, "en")).toContain("Storms are in the forecast too");
  });

  it("@M07 all good carries on, unless thunder or the siren was confirmed", () => {
    const x = { lang: "en" as const, stormy: false, siren: false };
    expect(fineText({ ...x, sinceMin: null }).carryOn).toBe(true);
    expect(fineText({ ...x, sinceMin: 30 }).carryOn).toBe(true);
    const wait = fineText({ ...x, sinceMin: 12.4 });
    expect(wait).toMatchObject({ carryOn: false, facts: [30, 18] });
    expect(guard(wait.text, wait.facts, 0.5).ok).toBe(true);
    expect(fineText({ ...x, sinceMin: null, siren: true }).text).toContain("the club decides");
    expect(fineText({ ...x, sinceMin: null, stormy: true }).text).toContain("Storms are in the forecast");
  });

  it("@M07 understands the ways golfers wave it away or agree", () => {
    for (const t of ["all good", "it s all good", "we re fine", "carry on", "keep playing", "false alarm", "that was a plane", "it was just a lorry", "no it was the wind", "all good let s continue", "semua okay"]) expect(skyAnswer(t, false), t).toBe("fine");
    for (const t of ["i heard it too", "yes i heard it", "it was thunder", "we re going in", "that s the siren"]) expect(skyAnswer(t, false), t).toBe("real");
    expect(skyAnswer("no", true)).toBe("fine");
    expect(skyAnswer("yes", true)).toBe("real");
    for (const t of ["no", "yes", "how far", "i m not okay", "it s not good", "good shot", "that was a five"]) expect(skyAnswer(t, false), t).toBeNull();
  });

  const ctx = (sky: DialogContext["sky"]): DialogContext => ({ players: [{ id: "p1", name: "Nahid", me: true }], clubs: ["7i"], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: true, sky, now: T });
  it("@M07 all good answers the question only while there is one", () => {
    expect(turn(fresh(), "Hey Mango, all good", ctx({ fresh: true })).command).toEqual({ do: "safety", event: "fine" });
    expect(turn(fresh(), "I heard it too", ctx({ fresh: false })).command).toEqual({ do: "safety", event: "real" });
    expect(turn(fresh(), "no", ctx({ fresh: true })).command).toEqual({ do: "safety", event: "fine" });
    expect(turn(fresh(), "all good", ctx(null)).command?.do).not.toBe("safety");
    // NHR: a real emergency is never taken for an answer
    expect(turn(fresh(), "somebody collapsed", ctx({ fresh: true })).command).toEqual({ do: "safety", event: "emergency" });
    expect(turn(fresh(), "how far is it", ctx({ fresh: true })).command?.do).toBe("distance");
  });
});

const day = (temp: number, feels: number, rh: number, next: number[] = [], code = 2, from = 11): Forecast => ({
  at: T, current: { temperature_2m: temp, apparent_temperature: feels, relative_humidity_2m: rh, weather_code: code, wind_speed_10m: 5, wind_direction_10m: 180 },
  hourly: { time: next.map((_, i) => `2026-12-26T${String(from + i).padStart(2, "0")}:00`), precipitation_probability: next.map(() => 10), weather_code: next.map(() => 2), apparent_temperature: next },
  daily: { weather_code: [2], temperature_2m_max: [33], temperature_2m_min: [24], precipitation_probability_max: [40], sunset: ["2026-12-26T19:15"] },
});
const NONE = { temp: 0, rh: 0 };
const BJ = "Bukit Jalil Golf & Country Resort";

describe("heat and water", () => {
  it("@M07 reads the heat from the forecast first, then the golfer's values, then the clock", () => {
    expect(heatNow(day(33, 39, 65, [39, 40, 42, 41]), { temp: 30, rh: 70 }, 11)).toEqual({ from: "forecast", band: "danger", temp: 33, feels: 39, peak: { feels: 42, hour: 13 } });
    expect(heatNow(day(33, 39, 65, [39, 40, 40]), NONE, 11).peak).toBeUndefined();
    expect(heatNow(null, { temp: 34, rh: 75 }, 9)).toMatchObject({ from: "golfer", temp: 34, band: "danger" });
    expect(heatNow(null, NONE, 12)).toEqual({ from: "clock", band: "caution" });
    expect(heatNow(null, NONE, 9).band).toBe("normal");
    expect(heatNow(null, NONE, 17).band).toBe("normal");
  });

  it("@M07 tells the heat of the course once, with every number from the forecast, then reminds", () => {
    const h = heatNow(day(33, 39, 65, [39, 40, 42, 41]), NONE, 11);
    let r = onHeat(freshDrinks(T), h, T, BJ, "en");
    expect(r.say).toBe("The forecast for Bukit Jalil says 33 degrees, feels like 39, climbing to 42 by 1 pm. Drink often. I'll remind you every 15 minutes. Stay in the shade between shots, and stop if you feel dizzy.");
    expect(guard(r.say!, r.facts, 0.5).ok).toBe(true);
    r = onHeat(r.state, h, T + 14 * MIN, BJ, "en");
    expect(r.say).toBeNull();
    const a = onHeat(r.state, h, T + 15 * MIN, BJ, "en"), b = onHeat(a.state, h, T + 30 * MIN, BJ, "en");
    expect(a.say).toMatch(/water/i);
    expect(b.say).not.toBe(a.say);
  });

  it("@M07 speaks up when it gets hotter, and not when it gets cooler", () => {
    const at = (feels: number) => heatNow(day(31, feels, 60), NONE, 11);
    const r = onHeat(freshDrinks(T), at(35), T, BJ, "en");
    expect(onHeat(r.state, at(36), T + MIN, BJ, "en").say).toBeNull();
    expect(onHeat(r.state, at(33), T + MIN, BJ, "en").say).toBeNull();
    expect(onHeat(r.state, at(37), T + MIN, BJ, "en").say).toMatch(/^It's getting hotter\./);
  });

  it("@M07 a drink starts the time again, cool weather needs no reminder, and no number is made up without a forecast", () => {
    const h = heatNow(null, NONE, 12);
    const first = onHeat(freshDrinks(T), h, T, BJ, "en");
    expect(first.say).toBeNull();
    const d = drank(first.state, T + 20 * MIN);
    expect(onHeat(d, h, T + 40 * MIN, BJ, "en").say).toBeNull();
    const r = onHeat(d, h, T + 50 * MIN, BJ, "en");
    expect(r.say).not.toMatch(/\d/);
    expect(onHeat(freshDrinks(T), heatNow(null, NONE, 8), T + 90 * MIN, BJ, "en").say).toBeNull();
    expect(onHeat(freshDrinks(T), heatNow(day(33, 39, 65), NONE, 11), T, BJ, "ms").say).toMatch(/^Ramalan untuk Bukit Jalil/);
  });

  it("@M07 storms in the forecast, the drink by voice, and both watches by voice", () => {
    expect(stormAhead(day(30, 35, 70, [], 95))).toBe(true);
    expect(stormAhead(day(30, 35, 70))).toBe(false);
    expect(stormAhead(null)).toBe(false);
    const ctx: DialogContext = { players: [{ id: "p1", name: "Nahid", me: true }], clubs: ["7i"], par: 4, hole: 1, lang: "en", caddyName: "Mango", inRound: true, now: T };
    for (const t of ["I drank some water", "I just had some water", "I've had a drink"]) expect(turn(fresh(), t, ctx).command, t).toEqual({ do: "drank" });
    const st = { alerts: { sky: true, water: true } } as never;
    expect(spokenSetting("turn off water reminders", [], () => null)?.patch(st)).toMatchObject({ alerts: { water: false, sky: true } });
    expect(spokenSetting("stop listening for thunder", [], () => null)?.patch(st)).toMatchObject({ alerts: { sky: false } });
    expect(shortCourse("KLGCC West")).toBe("KLGCC West");
  });

  it("@M07 the caddy says all of it in its own voice", () => {
    const h = heatNow(day(33, 39, 65, [39, 40, 42, 41]), NONE, 11);
    const lines = [
      ...(["thunder", "siren"] as const).flatMap((k) => [skyText(k, "ask", false, "en"), skyText(k, "ask", true, "en"), skyText(k, "sure", false, "en"), realText(k, "en").text]), waitedText("en").text,
      ...[null, 12].flatMap((sinceMin) => [true, false].map((s) => fineText({ sinceMin, siren: s, stormy: !s, lang: "en" }).text)),
      onHeat(freshDrinks(T), h, T, BJ, "en").say!, "Good. I'll remind you again in 15 minutes.",
    ];
    for (const x of lines) expect(planVoice(x, index), x).not.toBeNull();
  });
});
