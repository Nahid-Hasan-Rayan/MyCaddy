// NHR - Nahid Hasan Rayan
// chat.test.ts: open answers never carry golf numbers, clubs or storm reassurance, and questions leave without personal details
import { describe, it, expect } from "vitest";
import { chatProblem, redact } from "../src/chat";

describe("open answers", () => {
  it("@A53 a distance, club, slope or storm reassurance is refused", () => {
    for (const t of ["It is about 150 metres.", "You have 142m left", "Take the 7-iron here.", "I would hit your driver", "Try a smooth seven iron", "One more club should do it", "It plays like more, it is uphill", "It is safe to play in lightning", "A little thunder is fine", "see https://x.test", ""]) expect(chatProblem(t), t).not.toBeNull();
    expect(chatProblem("a".repeat(500))).toBe("long");
  });
  it("@S09 ordinary conversation passes", () => {
    for (const t of ["Badminton is a great way to stay sharp between rounds.", "The first Open was played at Prestwick in 1860.", "Nasi lemak before a morning round sounds perfect.", "He won 15 majors."]) expect(chatProblem(t), t).toBeNull();
  });
  it("@C5 contact details, long numbers, positions and players' names are removed", () => {
    const r = redact("Tell Ayham at ayham@x.com or 012-345 6789 we are at 3.05379, 101.68127", ["Ayham", "You"]);
    expect(r).not.toMatch(/Ayham|ayham@|6789|101\.6/);
    expect(r).toContain("a friend");
    expect(redact("who won in 1997", ["Al"])).toBe("who won in 1997");
    expect(redact("IC 990101-14-5678")).not.toContain("5678");
  });
});
