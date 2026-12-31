// NHR - Nahid Hasan Rayan
// gaps.test.ts: cases that a random change to the code once slipped past
import { describe, expect, it } from "vitest";
import { pHazard2D } from "../src/hazards";
import { estimateScore } from "../src/estimate";
import { heatIndexC } from "../src/safety";

const box = (u0: number, u1: number, v0: number, v1: number) => [{ u: u0, v: v0 }, { u: u1, v: v0 }, { u: u1, v: v1 }, { u: u0, v: v1 }];

describe("cases found by chance", () => {
  it("@M07 water short of the landing spot is still a risk, and mirrors the same water beyond it", () => {
    const short = pHazard2D(box(150, 180, -40, 40), 200, 20, 10), beyond = pHazard2D(box(220, 250, -40, 40), 200, 20, 10);
    // NHR: by hand: from 2.5 to 1 spread short of the middle is 0.1587 less 0.0062
    expect(short).toBeCloseTo(0.1525, 3);
    expect(short).toBeCloseTo(beyond, 6);
    expect(pHazard2D(box(20, 60, -40, 40), 200, 20, 10)).toBe(0);
    // NHR: far to one side and just inside reach on the other
    expect(pHazard2D(box(180, 220, -30, -10), 200, 20, 10)).toBeCloseTo(pHazard2D(box(180, 220, 10, 30), 200, 20, 10), 6);
  });

  it("@M07 very humid air feels hotter, by the published correction", () => {
    // NHR: 82 F at 95 percent: the long formula gives 91.8, and the correction adds (10 / 10) x (5 / 5) = 1.0
    const f = (x: number) => ((x - 32) * 5) / 9, back = (c: number) => (c * 9) / 5 + 32;
    const T = 82, R = 95, plain = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R - 0.00683783 * T * T - 0.05481717 * R * R + 0.00122874 * T * T * R + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
    expect(back(heatIndexC(f(T), R))).toBeCloseTo(plain + 1, 3);
    // NHR: and drier air a little cooler: 95 F at 8 percent takes off (5 / 4) x 1
    const D = 95, H = 8, dry = -42.379 + 2.04901523 * D + 10.14333127 * H - 0.22475541 * D * H - 0.00683783 * D * D - 0.05481717 * H * H + 0.00122874 * D * D * H + 0.00085282 * D * H * H - 0.00000199 * D * D * H * H;
    expect(back(heatIndexC(f(D), H))).toBeCloseTo(dry - 1.25, 3);
  });

  it("@A102 uneven rounds give a wide range for the next one, worked by hand", () => {
    const cards = Array.from({ length: 18 }, (_, i) => ({ hole: i + 1, par: 4, strokeIndex: i + 1 })) as unknown as Parameters<typeof estimateScore>[0];
    // NHR: 80, 90 and 100 spread by 10, so the range is 1.645 x sqrt(100 + 100 / 3) = 19 each way
    const e = estimateScore(cards, 18, [80, 90, 100]);
    expect(e.basis).toBe("history");
    expect(Math.abs((e.high - e.low) / 2 - 19)).toBeLessThanOrEqual(0.5);
  });
});
