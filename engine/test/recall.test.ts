// NHR - Nahid Hasan Rayan
// recall.test.ts: Leitner boxes move up on right answers and reset on wrong ones
import { describe, it, expect } from "vitest";
import { newCard, review, dueCards, TOP_BOX } from "../src/recall";

const DAY = 86400000;

describe("recall cards", () => {
  it("@A107 a new card is due tomorrow", () => expect(newCard("a", "q", ["x", "y"], 1, 0).dueAt).toBe(DAY));
  it("@A107 bad answer index is rejected", () => expect(() => newCard("a", "q", ["x"], 2, 0)).toThrow());
  it("@A107 right answers space the card out, wrong resets it", () => {
    let c = newCard("a", "q", ["x", "y"], 1, 0);
    c = review(c, 1, 0);
    expect(c.box).toBe(2);
    expect(c.dueAt).toBe(3 * DAY);
    for (let i = 0; i < 10; i++) c = review(c, 1, 0);
    expect(c.box).toBe(TOP_BOX);
    c = review(c, 0, 0);
    expect(c.box).toBe(1);
  });
  it("@A107 due list is short and oldest first", () => {
    const cards = [5, 1, 3, 2].map((d, i) => ({ ...newCard(String(i), "q", ["x"], 0, 0), dueAt: d }));
    expect(dueCards(cards, 10).map((c) => c.dueAt)).toEqual([1, 2, 3]);
    expect(dueCards(cards, 0)).toEqual([]);
    expect(dueCards(cards, 1).map((c) => c.dueAt)).toEqual([1]);
  });
});
