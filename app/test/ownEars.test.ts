// NHR - Nahid Hasan Rayan
// ownEars.test.ts: the app's own speech engine gives the same events as any recogniser, and old sessions stay silent
import { afterEach, describe, expect, it } from "vitest";
import type { Heard } from "../src/core/listen";
import { calledIn, unmishear } from "../src/core/mishear";
import { topOf } from "../src/core/oneTop";
import { ownListen, type EarEvent, type Ears } from "../src/core/ownEars";
import { clearListens, lastListen } from "../src/core/voiceLog";

afterEach(clearListens);

function engine() {
  const fs = new Set<(e: EarEvent) => void>();
  const e = { id: 0, stops: 0, args: [] as unknown[], tell: (kind: EarEvent["kind"], text = "", level = 0, id = e.id) => [...fs].forEach((f) => f({ id, kind, text, level })) };
  const ears: Ears = { start: (id, once, record) => void ((e.id = id), e.args.push([once, record])), stop: () => void e.stops++, on: (f) => (fs.add(f), { remove: () => void fs.delete(f) }) };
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
    e.tell("partial", "NHR");
    e.tell("final", ". NHR how far");
    e.tell("final", "?");
    expect(l).toEqual(["open", "part:NHR", "final:NHR how far"]);
    expect(e.args).toEqual([[false, false]]);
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
    for (const x of ["ANHR, open the scorecard", "MHR I got a five", "INHR", "ADHR", "and nature", "PNHR open the scorecard", "inhar next hole", "In each of I got a five", "an HR start a round"]) expect(calledIn(x, "NHR"), x).toMatch(/^NHR/);
    for (const x of ["in each of us there is hope", "in each of the holes", "in harmony", "the nature here is lovely", "now I go it was raining", "He is in the water again"]) expect(calledIn(x, "NHR"), x).toBeNull();
  });
  it("@S02 golf words the engine half caught are put right, and whole sentences are left alone", () => {
    for (const [a, b] of [["NHR have", "NHR how far"], ["NHR witchclub", "NHR which club"], ["NHR opened my back", "NHR open my bag"], ["What is a buddy", "What is a birdie"], ["How do I hit Adro", "How do I hit a draw"], ["I made a double body", "I made a double bogey"], ["open the school card", "open the scorecard"], ["NHR started round", "NHR start a round"], ["NHR is a going to reign", "NHR is it going to rain"], ["what culture should I hit", "what club should I hit"], ["NHR I got day five", "NHR I got a five"]]) expect(unmishear(a!)).toBe(b);
    for (const x of ["my body hurts", "they have a car", "the school is next to the course", "is it going to rain tomorrow"]) expect(unmishear(x)).toBe(x);
  });
  it("@M07 on an iPhone the newest sheet is on top, and a safety alert is above every sheet", () => {
    expect(topOf([])).toBeNull();
    expect(topOf([{ id: 1, alert: false }, { id: 2, alert: false }])).toBe(2);
    expect(topOf([{ id: 1, alert: false }, { id: 9, alert: true }, { id: 2, alert: false }])).toBe(9);
  });
});
