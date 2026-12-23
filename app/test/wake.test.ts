// NHR - Nahid Hasan Rayan
// wake.test.ts: saying the caddy's name starts the talk, however the phone spells it, and nothing else does
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callToLearn } from "../src/core/calls";
import { calledIn, knowCalls, nameHeard } from "../src/core/mishear";
import { readSettings } from "../src/core/settings";
import { FIRST_MS, PAUSE_MS, RENEW_MS, waitForName, type Waiting } from "../src/core/wake";
import { oneSession } from "../src/core/micEvents";
import { clearListens, everHeard, longIsDeaf, newListen, silentWhy, voiceReport, type Listen } from "../src/core/voiceLog";
import type { Heard } from "../src/core/listen";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  knowCalls([]);
});

// NHR: a phone in the hand: speak to it, end its session, or make it fail
function phone(ready: { ok: true } | { ok: false; why: "no_permission" } = { ok: true }) {
  let on: { heard(h: Heard): void; ended(): void; failed(w: string): void } | null = null;
  const p = { opened: 0, open: false, continuous: [] as (boolean | undefined)[], shown: [] as Waiting[], woke: [] as string[], free: true };
  const mic = {
    async ready() { return ready; },
    listen(_l: string, _h: string[], o: NonNullable<typeof on>, opts?: { continuous?: boolean }) {
      on = o;
      p.opened++;
      p.open = true;
      p.continuous.push(opts?.continuous);
      return () => { if (on === o) { on = null; p.open = false; } };
    },
  };
  const w = waitForName({ mic, lang: "en", name: "NHR", free: () => p.free, said: () => [], show: (x) => p.shown.push(x), wake: (t) => p.woke.push(t) });
  return { p, w, hear: (t: string, final = true) => on?.heard({ alternatives: [t], final }), end: () => on?.ended(), fail: (x: string) => on?.failed(x), run: (ms = 0) => vi.advanceTimersByTimeAsync(ms) };
}

describe("the name, as phones spell it", () => {
  it("@S02 is found in the usual spellings, with the talk before it dropped", () => {
    for (const x of ["NHR", "N H R", "n.h.r.", "and HR", "an h r", "en haitch are", "in age are", "NH are", "HR", "NHS"]) expect(calledIn(`${x} how far`, "NHR"), x).toBe("NHR how far");
    expect(calledIn("so I told him to ask NHR how far", "NHR")).toBe("NHR how far");
    expect(calledIn("hey caddy what club", "NHR")).toBe("NHR what club");
    expect(calledIn("Bayu berapa jauh", "Bayu")).toBe("Bayu berapa jauh");
  });
  it("@S02 is not found in everyday talk", () => {
    for (const x of ["an hour ago", "in here it is wet", "and he hit it", "nature is nice", "in our group", "eight or nine", "any age or so", "good shot", "he is in the water"]) expect(calledIn(x, "NHR"), x).toBeNull();
  });
  it("@S02 a learned spelling counts from then on, and everyday words are never learned", () => {
    expect(calledIn("an a chart how far", "NHR")).toBeNull();
    expect(callToLearn("An a chart", "NHR")).toMatchObject({ ok: true, learn: "an a chart" });
    expect(callToLearn("N H R", "NHR")).toMatchObject({ ok: true, learn: null });
    for (const x of ["how far", "yes", "in the", "five", "thanks", "can you tell me how far it is"]) expect(callToLearn(x, "NHR").ok, x).toBe(false);
    knowCalls(readSettings({ voice: { calls: ["an a chart"] } }).voice.calls);
    expect(calledIn("an a chart how far", "NHR")).toBe("NHR how far");
    expect(nameHeard("An a chart, how far", "NHR")).toBe("NHR, how far");
    expect(calledIn("an a charter boat", "NHR")).toBeNull();
  });
});

describe("waiting for the name", () => {
  it("@S02 keeps one long session open, ignores other talk, and starts on the name", async () => {
    const x = phone();
    await x.run();
    expect(x.p.continuous).toEqual([true]);
    x.hear("what a lovely day");
    expect(x.p.woke).toEqual([]);
    x.hear("NHR", false);
    expect(x.p.shown.at(-1)).toBe("called");
    x.hear("NHR what club");
    expect(x.p.woke).toEqual(["NHR what club"]);
    expect(x.p.open).toBe(false);
    expect(x.p.opened).toBe(1);
  });
  it("@S02 does not wait for ever for the end of the sentence, and starts once only", async () => {
    const x = phone();
    await x.run();
    x.hear("N H R", false);
    x.hear("N H R how", false);
    await x.run(PAUSE_MS + 10);
    x.hear("N H R how far");
    expect(x.p.woke).toEqual(["NHR how"]);
  });
  it("@S02 the name still counts when the phone ends the session early", async () => {
    const x = phone();
    await x.run();
    x.hear("NHR how far", false);
    x.fail("no-match");
    expect(x.p.woke).toEqual(["NHR how far"]);
  });
  it("@S02 listens again after silence, and starts afresh now and then", async () => {
    const x = phone();
    await x.run();
    x.fail("no-speech");
    await x.run(300);
    expect(x.p.opened).toBe(2);
    await x.run(FIRST_MS + 200);
    expect(x.p.opened).toBe(3);
  });
  it("@S02 rests while the caddy talks, and is gone once stopped", async () => {
    const x = phone();
    await x.run();
    x.p.free = false;
    x.w.nudge();
    expect(x.p.open).toBe(false);
    x.p.free = true;
    x.w.nudge();
    await x.run(500);
    expect(x.p.open).toBe(true);
    x.w.stop();
    await x.run(RENEW_MS);
    expect([x.p.open, x.p.shown.at(-1)]).toEqual([false, "off"]);
  });
  it("@S02 says why when it cannot listen, and stops trying after repeated faults", async () => {
    const no = phone({ ok: false, why: "no_permission" });
    await no.run();
    expect(no.p.shown).toEqual(["no_permission"]);
    const x = phone();
    await x.run();
    for (let i = 0; i < 5; i++) {
      x.fail("client");
      await x.run(1600);
    }
    expect(x.p.shown.at(-1)).toBe("keeps_stopping");
    expect(x.p.open).toBe(false);
  });
  it("@C5 is off until the golfer turns it on", () => expect(readSettings({}).voice).toMatchObject({ handsFree: false, wakeAsked: false, calls: [] }));
});

describe("a phone that seems deaf", () => {
  afterEach(clearListens);
  const l = (over: Partial<Listen>) => Object.assign(newListen("long", 0), over);

  it("@S02 a blank last result does not wipe the words heard just before it", () => {
    const got: Heard[] = [];
    const s = oneSession({ heard: (h) => got.push(h), ended() {}, failed() {} });
    s.start();
    s.heard({ alternatives: ["NHR how far"], final: false });
    s.heard({ alternatives: [""], final: true });
    s.heard({ alternatives: [""], final: true });
    s.heard({ alternatives: ["thanks", ""], final: true });
    expect(got).toEqual([{ alternatives: ["NHR how far"], final: false }, { alternatives: ["NHR how far"], final: true }, { alternatives: ["thanks"], final: true }]);
  });
  it("@S02 says when the microphone is really open, not when it was asked to open", () => {
    let open = 0;
    const s = oneSession({ heard() {}, ended() {}, failed() {}, open: () => open++ });
    s.start();
    expect(open).toBe(0);
    s.ready();
    expect(open).toBe(1);
  });
  it("@S02 gives a different reason for each kind of silence", () => {
    const why = [silentWhy(null, "NHR"), silentWhy(l({ openMs: 300, loudest: 0 }), "NHR"), silentWhy(l({ openMs: 300, loudest: 7 }), "NHR"), silentWhy(l({ error: "audio-capture" }), "NHR"), silentWhy(l({ openMs: 200, error: "busy" }), "NHR"), silentWhy(l({ openMs: 200, error: "service-not-allowed" }), "NHR")];
    expect(new Set(why).size).toBe(why.length);
    expect(why[1]).toMatch(/Mic access/);
    expect(why[2]).toMatch(/NHR, how far/);
  });
  it("@S02 tries one phrase at a time when long sessions hear sound but never a word", () => {
    l({ openMs: 200, loudest: 8 });
    expect(longIsDeaf()).toBe(false);
    l({ openMs: 200, loudest: 8 });
    expect(longIsDeaf()).toBe(true);
    l({ openMs: 200, loudest: 8, results: 1 });
    expect([longIsDeaf(), everHeard()]).toEqual([false, true]);
  });
  it("@S02 learns the name out of a whole sentence", () => {
    expect(callToLearn("in char how far", "NHR")).toMatchObject({ ok: true, learn: "in char" });
    expect(callToLearn("NHR, how far?", "NHR")).toMatchObject({ ok: true, learn: null });
    expect(callToLearn("how far", "NHR").why).toMatch(/not the name/);
  });
  it("@M09 the voice check holds numbers, not words", () => {
    l({ openMs: 412, loudest: 6.26, results: 2, blanks: 1, error: "no-speech" });
    expect(voiceReport(["head"])).toBe("head\n1. long: open after 412 ms, loudest 6.3, 2 results, 1 blank, no-speech");
  });
});
