// NHR - Nahid Hasan Rayan
// gaps.test.ts: app cases that a random change to the code once slipped past
import { describe, expect, it } from "vitest";
import { clubAdvice } from "../src/core/caddy";
import { FORECAST_MS } from "../src/core/online";
import { readSettings } from "../src/core/settings";
import { skyText, skyTitle } from "../src/core/sky";

describe("cases found by chance", () => {
  it("[M07] the chance of water under Why is the chance that was worked out", () => {
    type A = Parameters<typeof clubAdvice>;
    const reading = { pin: 200, giveOrTake: 8, gps: 2.6, fixes: 1, effective: 1, map: 8, hazards: [{ hazard: { type: "water" }, p: 0.234 }] } as unknown as A[0];
    const models = [{ club: "Driver", mean: 205, sd: 37, across: 18, count: 0, quality: "starter", stated: 205 }] as unknown as A[1];
    const why = clubAdvice(reading, models, readSettings({}), "Driver")!.why!.join(" ");
    expect(why).toContain("Water: 23% chance with this club (tight).");
  });

  it("[C5] the forecast is asked for once in a quarter of an hour, not at every look", () => {
    expect(FORECAST_MS).toBe(900_000);
  });

  it("[M07] a siren is never called thunder, nor thunder a siren, in both languages", () => {
    for (const act of ["ask", "sure"] as const) for (const [lang, siren, thunder] of [["en", /siren/i, /thunder/i], ["ms", /siren/i, /guruh/i]] as const) {
      for (const say of [skyTitle("siren", act, lang), skyText("siren", act, false, lang)]) expect(say).toMatch(siren), expect(say).not.toMatch(thunder);
      for (const say of [skyTitle("thunder", act, lang), skyText("thunder", act, false, lang)]) expect(say).toMatch(thunder), expect(say).not.toMatch(siren);
    }
  });
});
