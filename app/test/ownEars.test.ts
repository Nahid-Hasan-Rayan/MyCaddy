// NHR - Nahid Hasan Rayan
// ownEars.test.ts: the app's own speech engine gives the same events as any recogniser, and old sessions stay silent
import { afterEach, describe, expect, it } from "vitest";
import { cutIn } from "../src/core/control";
import type { Heard } from "../src/core/listen";
import { calledIn, unmishear } from "../src/core/mishear";
import { topOf } from "../src/core/oneTop";
import { ownListen, type EarEvent, type Ears } from "../src/core/ownEars";
import { clearListens, lastListen } from "../src/core/voiceLog";

afterEach(clearListens);

function engine() {
  const fs = new Set<(e: EarEvent) => void>();
  const e = { id: 0, stops: 0, args: [] as unknown[], tell: (kind: EarEvent["kind"], text = "", level = 0, id = e.id) => [...fs].forEach((f) => f({ id, kind, text, level })) };
  const ears: Ears = { start: (id, once, record, how) => void ((e.id = id), e.args.push([once, record, how])), stop: () => void e.stops++, on: (f) => (fs.add(f), { remove: () => void fs.delete(f) }) };
  return { e, ears, listeners: () => fs.size };
}
const hear = () => {
  const l: string[] = [];
  return { l, on: { heard: (h: Heard) => l.push(`${h.final ? "final" : "part"}:${h.alternatives[0]}`), ended: () => l.push("ended"), failed: (w: string) => l.push(`failed:${w}`), open: () => l.push("open"), audio: (u: string) => l.push(`audio:${u}`) } };
};

describe("the app's own ears", () => {
  it("@S02 passes on what was heard, without the marks the engine puts before a sentence", () => {
    const { e, ears } = engine();
    const { l, on } = hear();
    ownListen(ears, on, { continuous: true });
    e.tell("partial", "too early");
    e.tell("open");
    e.tell("level", "", 7);
    e.tell("partial", "Mango");
    e.tell("final", ". Mango how far");
    e.tell("final", "?");
    expect(l).toEqual(["open", "part:Mango", "final:Mango how far"]);
    expect(e.args).toEqual([[false, false, "talk"]]);
    expect(lastListen()).toMatchObject({ mode: "long", loudest: 7, results: 3 });
  });
  it("@S02 a late word from an old session is dropped, and closing is final", () => {
    const { e, ears, listeners } = engine();
    const a = hear();
    const b = hear();
    const stop = ownListen(ears, a.on, { continuous: true });
    const old = e.id;
    stop();
    ownListen(ears, b.on, { continuous: true });
    e.tell("open");
    e.tell("final", "old words", 0, old);
    expect([a.l, b.l, e.stops, listeners()]).toEqual([[], ["open"], 1, 1]);
  });
  it("@S02 while the caddy speaks, stop and the name are told by their sound, except words the caddy is saying itself", () => {
    const { e, ears } = engine();
    const l: string[] = [];
    ownListen(ears, { ...hear().on, name: () => l.push("name"), stop: () => l.push("stop"), alone: () => l.push("alone") }, { continuous: true, how: "guard", deafTo: ["name"] });
    e.tell("stop");
    e.tell("open");
    e.tell("stop");
    e.tell("name");
    e.tell("alone");
    expect([l, e.args]).toEqual([["stop", "name", "alone"], [[false, false, "guard-name"]]]);
    expect(lastListen()!.names).toBe(1);
  });
  it("@S02 says why it ended, and gives the sound for voice ID before the words", () => {
    const { e, ears } = engine();
    const a = hear();
    ownListen(ears, a.on, { record: true });
    e.tell("open");
    e.tell("audio", "file:///x.wav");
    e.tell("final", "me five");
    e.tell("ended");
    const b = hear();
    ownListen(ears, b.on);
    e.tell("ended", "audio-capture");
    expect([a.l, b.l]).toEqual([["open", "audio:file:///x.wav", "final:me five", "ended"], ["failed:audio-capture"]]);
    expect(lastListen()!.error).toBe("audio-capture");
  });
  it("@S02 the name is found in every spelling the engine gave for real spoken clips, and not in talk", () => {
    for (const x of ["Hey mango", "Hey Mingo, how far is it?", "Hey, mang", "He mango how far is it", "He mangle how far is it", "Amen Go", "Hey Mengeo, how far is it", "He men go how far is it"]) expect(calledIn(x, "Mango"), x).toMatch(/^Mango/);
    for (const x of ["there is a mangrove by the lake", "the men got home", "he made up his mind", "now I go it was raining", "He is in the water again"]) expect(calledIn(x, "Mango"), x).toBeNull();
  });
  it("@S02 golf words the engine half caught are put right, and whole sentences are left alone", () => {
    for (const [a, b] of [["Mango have", "Mango how far"], ["Mango witchclub", "Mango which club"], ["Mango opened my back", "Mango open my bag"], ["What is a buddy", "What is a birdie"], ["How do I hit Adro", "How do I hit a draw"], ["I made a double body", "I made a double bogey"], ["open the school card", "open the scorecard"], ["Mango started round", "Mango start a round"], ["Mango is a going to reign", "Mango is it going to rain"], ["what culture should I hit", "what club should I hit"], ["Mango I got day five", "Mango I got a five"]]) expect(unmishear(a!)).toBe(b);
    for (const x of ["my body hurts", "they have a car", "the school is next to the course", "is it going to rain tomorrow"]) expect(unmishear(x)).toBe(x);
  });
  it("@M07 on an iPhone the newest sheet is on top, and a safety alert is above every sheet", () => {
    expect(topOf([])).toBeNull();
    expect(topOf([{ id: 1, alert: false }, { id: 2, alert: false }])).toBe(2);
    expect(topOf([{ id: 1, alert: false }, { id: 9, alert: true }, { id: 2, alert: false }])).toBe(9);
  });
  it("@S02 words written down before the name was known by its sound are told apart from words for the caddy", () => {
    const { e, ears } = engine();
    const l: string[] = [];
    ownListen(ears, { ...hear().on, heard: (h) => l.push(`heard:${h.alternatives[0]}`), aside: (h) => l.push(`${h.final ? "end" : "part"}:${h.alternatives[0]}`), maybe: () => l.push("maybe") }, { continuous: true, how: "guard" });
    e.tell("open");
    e.tell("best", "stop", 0.31);
    e.tell("maybe");
    e.tell("aside", "one hundred and");
    e.tell("asideEnd", "one hundred and fifty stop");
    e.tell("final", "how far");
    expect(l).toEqual(["maybe", "part:one hundred and", "end:one hundred and fifty stop", "heard:how far"]);
    expect(lastListen()).toMatchObject({ mode: "guard", stop: 0.31, asides: 1 });
  });
  it("@S02 what the golfer cuts in with is told apart from the caddy's own words", () => {
    expect(cutIn("one hundred and fifty stop", "One hundred and fifty to the middle.")).toBe("stop");
    expect(cutIn("pause", "One hundred and fifty.")).toBe("wait");
    expect(cutIn("say it again okay enough", "Say it again.")).toBe("stop");
    for (const [h, own] of [["play stops when lightning is near", "Play stops when lightning is near."], ["wait for the group", "Wait for the group in front."], ["one hundred and fifty", "One hundred and fifty."], ["don't stop", "Keep going."]] as const) expect(cutIn(h, own), h).toBeNull();
  });
});
