// NHR - Nahid Hasan Rayan
// rng.test.ts: seeded draws are repeatable and in range
import { describe, it, expect } from "vitest";
import { seeded, normal, beta, gamma } from "../src/rng";

describe("random source", () => {
  it("@A97 same seed, same sequence", () => expect([seeded(9)(), seeded(9)()]).toEqual([seeded(9)(), seeded(9)()]));
  it("@A97 beta and gamma draws stay in range", () => {
    const r = seeded(4);
    for (let i = 0; i < 500; i++) {
      const b = beta(r, 0.5, 2);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1);
      expect(gamma(r, 0.3)).toBeGreaterThanOrEqual(0);
    }
    const xs = Array.from({ length: 4000 }, () => normal(r));
    expect(Math.abs(xs.reduce((a, b) => a + b, 0) / xs.length)).toBeLessThan(0.06);
  });
});
