// NHR - Nahid Hasan Rayan
// wording.test.ts: the phone keeps its own phrase unless online wording is on, allowed and honest
import { describe, it, expect } from "vitest";
import { word, type Net, type WordOptions } from "../src/core/wording";

const base: WordOptions = { enabled: true, url: "https://proxy.example/api/word", mode: "play", lang: "en", facts: { kind: "club_advice", club: "7i", distance: 142, plusMinus: 6 }, local: "142 metres, give or take 6. Try the 7i." };
const net = (reply: unknown, calls: unknown[] = []): Net => ({
  post: async (_u, body) => {
    calls.push(body);
    if (reply instanceof Error) throw reply;
    return reply;
  },
});

describe("online wording", () => {
  it("@S09 is off by default and never asked in Competition", async () => {
    const calls: unknown[] = [];
    expect((await word(net({ text: "x", source: "model" }, calls), { ...base, enabled: false })).source).toBe("local");
    expect((await word(net({ text: "x", source: "model" }, calls), { ...base, mode: "competition" })).source).toBe("local");
    expect(calls).toHaveLength(0);
  });

  it("@S09 uses honest online wording", async () => {
    expect(await word(net({ text: "About 142, give or take 6: the 7i.", source: "model" }), base)).toEqual({ text: "About 142, give or take 6: the 7i.", source: "model" });
  });

  it("@A53 the phone checks numbers again and keeps its own phrase if one was invented", async () => {
    expect((await word(net({ text: "About 150, go long.", source: "model" }), base)).source).toBe("local");
  });

  it("@S09 a bad reply, an error or plain http keep the phone's phrase", async () => {
    expect((await word(net({ nope: 1 }), base)).source).toBe("local");
    expect((await word(net(new Error("offline")), base)).source).toBe("local");
    expect((await word(net({ text: "142.", source: "model" }), { ...base, url: "http://proxy.example" })).source).toBe("local");
  });

  it("@C5 only the allowlisted facts are sent", async () => {
    const calls: unknown[] = [];
    await word(net({ text: "142.", source: "model" }, calls), base);
    expect(calls[0]).toEqual({ facts: base.facts, lang: "en", mode: "play" });
  });
});
