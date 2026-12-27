// NHR - Nahid Hasan Rayan
// ahead.test.ts: weather warnings, a position that follows a walking golfer, precise readings, a doubtful "stop", and the drawn trees
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AGAIN_MS, headline, hours, outlook, sampleForecast, warnNow } from "../src/core/skies";
import type { Forecast } from "../src/core/online";
import { FixWindow } from "../src/core/distance";
import { ENOUGH, goneQuiet, LONGEST_MS, pinState, QUIET_MS } from "../src/core/pinpoint";
import { CONFIRM_MS, CutJudge, TWICE_MS } from "../src/core/cutting";
import { mix, treesFor, TREE_CLEAR_M } from "../src/core/scenery";
import { planVoice, type VoiceIndex } from "../src/core/voicePack";
import { plainAsk } from "../src/core/plainAsk";
import { fromMeters, guard, toMeters } from "../src/engine";

const index = (f: string) => JSON.parse(readFileSync(new URL(`../src/voice/${f}.json`, import.meta.url), "utf8")) as VoiceIndex;
const at = new Date(2026, 11, 27, 13).getTime();
const sky = (codes: number[], rain: number[], wind = 5): Forecast => {
  const f = sampleForecast(at);
  return { ...f, current: { ...f.current, weather_code: codes[0]!, wind_speed_10m: wind }, hourly: { ...f.hourly, weather_code: codes, precipitation_probability: rain } };
};

describe("weather ahead", () => {
  it("@M07 warns of the storm first, then of rain, then of wind, and says each once", () => {
    const o = outlook(sky([2, 3, 95, 95, 3, 3], [0, 30, 80, 80, 0, 0], 40));
    const a = warnNow(o, {}, at, "en")!;
    expect([a.kind, a.facts]).toEqual(["storm", [2]]);
    // NHR: a storm brings its own rain, so rain is not announced as well
    const b = warnNow(o, a.told, at + 60_000, "en")!;
    expect([b.kind, b.facts]).toEqual(["wind", [40]]);
    expect(warnNow(o, b.told, at + 120_000, "en")).toBeNull();
    expect(warnNow(o, b.told, at + AGAIN_MS, "en")?.kind).toBe("storm");
  });

  it("@M07 rain needs a good chance, and must be within three hours", () => {
    expect(outlook(sky([2, 61, 61, 61, 61, 61], [0, 59, 59, 59, 90, 90])).rainIn).toBeNull();
    expect(outlook(sky([2, 61, 61, 61, 61, 61], [0, 0, 0, 60, 0, 0])).rainIn).toBe(3);
    expect(outlook(sky([61, 2, 2, 2, 2, 2], [0, 0, 0, 0, 0, 0])).rainIn).toBe(0);
    expect(outlook(sky([2, 95, 2, 2, 2, 2], [0, 39, 0, 0, 0, 0])).stormIn).toBeNull();
    expect(warnNow(outlook(sky([0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], 29)), {}, at, "en")).toBeNull();
  });

  it("@A53 every warning has only its own numbers, and was recorded in both languages", () => {
    for (const lang of ["en", "ms"] as const) for (const n of [0, 1, 2, 3]) for (const code of [61, 95]) {
      const codes = [2, 2, 2, 2, 2, 2], rain = [0, 0, 0, 0, 0, 0];
      codes[n] = code;
      rain[n] = 90;
      const w = warnNow(outlook(sky(codes, rain)), {}, at, lang)!;
      expect(guard(w.text, w.facts, 0.5).ok, w.text).toBe(true);
      expect(planVoice(w.text, index(lang === "ms" ? "calm-ms" : "calm"), lang), w.text).not.toBeNull();
    }
    const wind = warnNow(outlook(sky([0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], 35)), {}, at, "en")!;
    expect(planVoice(wind.text, index("calm"))).not.toBeNull();
  });

  it("@M07 the strip starts with this hour, and the headline names the worst thing", () => {
    expect(hours(sampleForecast(at)).map((x) => x.h)).toEqual([13, 14, 15, 16, 17, 18]);
    expect(headline(outlook(sampleForecast(at)), "en")).toBe("Storms in about 3 hours");
  });
});

describe("a position that keeps up", () => {
  const o = { lat: 3.05, lng: 101.68 };
  it("@Q7 follows a walking golfer to within a few metres, where averaging alone fell behind by about forty", () => {
    const w = new FixWindow();
    let worst = 0;
    for (let t = 0; t < 120; t++) {
      w.push({ ...fromMeters(o, 0, 1.4 * t), radius68: 5, ts: t * 1000 });
      if (t > 10) worst = Math.max(worst, 1.4 * t - toMeters(o, w.position()!.at).y);
    }
    expect(worst).toBeLessThan(10);
  });

  it("@Q7 one stray reading does not throw the average away, and two in a row do", () => {
    const w = new FixWindow(), put = (x: number, y: number, t: number) => w.push({ ...fromMeters(o, x, y), radius68: 5, ts: t * 1000 });
    for (let t = 0; t < 10; t++) put(0, 0, t);
    // NHR: from half way, the next step lands well away from the average; the old ones go only when the one after agrees
    put(5, 0, 10);
    put(12, 0, 11);
    expect(w.count).toBe(12);
    put(12, 0, 12);
    expect(w.count).toBe(2);
    expect(w.newest).toBe(12_000);
  });

  it("@M05 a precise position is ready after enough readings, or after a while with some, and gives up with none", () => {
    expect(pinState(ENOUGH, 4, 0.5, 1000).state).toBe("done");
    expect(pinState(ENOUGH - 1, 4, 0.5, 1000).state).toBe("looking");
    expect(pinState(2, 4, 1, LONGEST_MS).state).toBe("done");
    expect(pinState(0, null, 1, LONGEST_MS)).toEqual({ n: 0, within: null, state: "looking" });
    expect(pinState(0, null, 1, 25_000).state).toBe("none");
  });

  it("@M05 a quiet phone is asked again, each time after a longer wait", () => {
    expect([goneQuiet(QUIET_MS, 0), goneQuiet(QUIET_MS + 1, 0), goneQuiet(QUIET_MS + 1, 1), goneQuiet(QUIET_MS * 8 + 1, 9)]).toEqual([false, true, false, true]);
  });

  it("@S02 a fresh position can be asked for in many ways, and a score or a pin position is never taken for it", () => {
    const c = { lang: "en" as const, pending: null, inRound: true, par: 4, hole: 1 };
    for (const t of ["refresh the gps", "refresh gps", "pinpoint me", "pin point my location", "get my exact location", "update my position", "the gps is stuck", "gps is wrong", "precise location please", "segar semula gps", "can you fix the gps"]) expect(plainAsk(t, c), t).toEqual({ command: { do: "pinpoint" } });
    for (const t of ["pin position", "the pin is at the back", "what is my position in the group", "find a group", "refresh", "i got a five"]) expect(plainAsk(t, c), t).not.toEqual({ command: { do: "pinpoint" } });
  });
});

describe("a doubtful stop", () => {
  const line = "Your driver averages 193 metres, from 26 shots.";
  it("@S02 a clear stop is taken at once, a doubtful one only holds the sentence", () => {
    expect(new CutJudge(line).sound(0.95, 0)).toBe("stop");
    const j = new CutJudge(line);
    expect([j.sound(0.6, 1000), j.sound(0.45, 1000 + TWICE_MS - 1)]).toEqual(["hold", "stop"]);
    expect(new CutJudge(line, 1000).sound(0.5, 1000 + TWICE_MS)).toBe("hold");
  });

  it("@S02 the written words settle it, also when they are only nearly right", () => {
    const j = new CutJudge(line);
    expect(j.words("stuff", 500)).toBeNull();
    j.sound(0.6, 1000);
    expect(j.words("metres stubby", 1000 + CONFIRM_MS)).toBe("stop");
    expect(j.words("and the weather in the city", 1400)).toBeNull();
  });

  it("@S02 people talking in the room do not end the sentence, the request alone does", () => {
    const j = new CutJudge(line);
    expect(j.words("we had to wait there for the bus and then", 0)).toBeNull();
    expect(j.words("pause please", 0)).toBe("wait");
    expect(new CutJudge("Say stop to end it.").words("say stop", 0)).toBeNull();
  });
});

describe("the drawn course", () => {
  it("@S08 trees keep clear of the hole, of water, sand and the green, and are the same every time", () => {
    const line = [{ x: 0, y: 0 }, { x: 10, y: 320 }], pond = [{ x: 60, y: 100 }, { x: 120, y: 100 }, { x: 120, y: 160 }, { x: 60, y: 160 }], box = { x0: -200, x1: 200, y0: -50, y1: 380 };
    const t = treesFor(line, [pond], box);
    expect(t.length).toBeGreaterThan(40);
    for (const q of t.filter((x) => x.y > 0 && x.y < 320)) {
      expect(Math.abs(q.x - (q.y / 320) * 10)).toBeGreaterThan(TREE_CLEAR_M - 1);
      expect(q.x > 60 - q.r && q.x < 120 + q.r && q.y > 100 - q.r && q.y < 160 + q.r).toBe(false);
    }
    expect(treesFor(line, [pond], box)).toEqual(t);
  });

  it("@A01 colours mix evenly", () => expect([mix("#000000", "#ffffff", 0.5), mix("#102030", "#102030", 0.7), mix("#ff0000", "#0000ff", 1)]).toEqual(["#808080", "#102030", "#0000ff"]));
});
