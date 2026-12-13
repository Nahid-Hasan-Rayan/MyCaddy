// NHR - Nahid Hasan Rayan
// safety.test.ts: 30/30 lightning rule, heat index bands, daylight
import { describe, it, expect } from "vitest";
import { lightning, stormKm, heatIndexC, heatBand, holesOfDaylight } from "../src/safety";

describe("safety checks", () => {
  it("@Q6 thunder within 30 s stops play for 30 minutes", () => expect(lightning(12, null, false)).toEqual({ stop: true, waitMin: 30 }));
  it("@Q6 exactly 30 s still stops play", () => expect(lightning(30, null, false).stop).toBe(true));
  it("@Q6 the siren always wins", () => expect(lightning(null, null, true).stop).toBe(true));
  it("@Q6 play resumes 30 minutes after the last thunder", () => {
    expect(lightning(null, 20, false)).toEqual({ stop: true, waitMin: 10 });
    expect(lightning(45, 31, false)).toEqual({ stop: false, waitMin: 0 });
  });
  it("@Q6 ten seconds is about 3.4 km; nonsense is refused", () => {
    expect(stormKm(10)).toBeCloseTo(3.43, 2);
    expect(() => stormKm(Number.NaN)).toThrow();
  });
  it("@A65 month numbers wrap instead of failing", () => expect(holesOfDaylight(1000, -1, 14)).toBe(holesOfDaylight(1000, 11, 14)));
  it("@A62 heat index matches the NOAA chart at 35 C and 75% (about 53 C)", () => {
    const hi = heatIndexC(35, 75);
    expect(hi).toBeGreaterThan(52);
    expect(hi).toBeLessThan(55);
    expect(heatBand(hi)).toBe("extreme_danger");
    expect(heatBand(heatIndexC(33, 70))).toBe("danger");
  });
  it("@A62 mild air stays normal and the bands are ordered", () => {
    expect(heatBand(heatIndexC(24, 50))).toBe("normal");
    expect(["caution", "extreme_caution", "extreme_danger"]).toEqual([heatBand(30), heatBand(35), heatBand(60)]);
  });
  it("@A62 adjustments apply at very low and very high humidity", () => {
    expect(heatIndexC(36, 10)).toBeLessThan(heatIndexC(36, 12.99) + 1);
    expect(heatIndexC(28, 90)).toBeGreaterThan(heatIndexC(28, 85));
  });
  it("@A65 daylight holes at the golfer's pace", () => {
    expect(holesOfDaylight(18 * 60, 11, 14)).toBe(4);
    expect(holesOfDaylight(20 * 60, 0, 14)).toBe(0);
  });
});
