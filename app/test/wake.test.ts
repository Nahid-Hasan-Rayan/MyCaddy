// NHR - Nahid Hasan Rayan
// wake.test.ts: saying the caddy's name starts the talk, however the phone spells it, and nothing else does
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callToLearn } from "../src/core/calls";
import { calledIn, knowCalls, nameHeard } from "../src/core/mishear";
import { readSettings } from "../src/core/settings";
import { FIRST_MS, PAUSE_MS, RENEW_MS, waitForName, type Waiting } from "../src/core/wake";
import { oneSession } from "../src/core/micEvents";
import { clearListens, everHeard, longIsDeaf, newListen, silentWhy, voiceReport, type Listen } from "../src/core/voiceLog";
import type { Heard, Recognizer } from "../src/core/listen";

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
  const w = waitForName({ mic, lang: "en", name: "Mango", free: () => p.free, said: () => [], show: (x) => p.shown.push(x), wake: (t) => p.woke.push(t) });
  return { p, w, hear: (t: string, final = true) => on?.heard({ alternatives: [t], final }), end: () => on?.ended(), fail: (x: string) => on?.failed(x), run: (ms = 0) => vi.advanceTimersByTimeAsync(ms) };
}

describe("the name, as phones spell it", () => {
  it("@S02 is found in the usual spellings, with the talk before it dropped", () => {
    for (const x of ["Mango", "hey mango", "Hey Mingo", "hello mangle", "okay man go", "Amen go"]) expect(calledIn(`${x} how far`, "Mango"), x).toBe("Mango how far");
    expect(calledIn("so I told him to ask Mango how far", "Mango")).toBe("Mango how far");
    expect(calledIn("nice one, hey mango what club", "Mango")).toBe("Mango what club");
    expect(calledIn("hey caddy what club", "Mango")).toBe("Mango what club");
  });
  it("@S02 is not found in everyday talk", () => {
    for (const x of ["let the man go first", "so the men go home", "hey man good shot", "many go there", "hello Marco", "he is in the water"]) expect(calledIn(x, "Mango"), x).toBeNull();
  });
  it("@S02 a learned spelling counts from then on, and everyday words are never learned", () => {
    expect(calledIn("hey minkoo how far", "Mango")).toBeNull();
    expect(callToLearn("Hey minkoo", "Mango")).toMatchObject({ ok: true, learn: "hey minkoo" });
    expect(callToLearn("Hey Mango", "Mango")).toMatchObject({ ok: true, learn: null });
    for (const x of ["how far", "yes", "in the", "five", "thanks", "can you tell me how far it is"]) expect(callToLearn(x, "Mango").ok, x).toBe(false);
    knowCalls(readSettings({ voice: { heardAs: ["hey minkoo"] } }).voice.heardAs);
    expect(calledIn("hey minkoo how far", "Mango")).toBe("Mango how far");
    expect(nameHeard("Hey minkoo, how far", "Mango")).toBe("Mango, how far");
  });
});

describe("waiting for the name", () => {
  it("@S02 keeps one long session open, ignores other talk, and starts on the name", async () => {
    const x = phone();
    await x.run();
    expect(x.p.continuous).toEqual([true]);
    x.hear("what a lovely day");
    expect(x.p.woke).toEqual([]);
    x.hear("Mango", false);
    expect(x.p.shown.at(-1)).toBe("called");
    x.hear("Mango what club");
    expect(x.p.woke).toEqual(["Hey Mango what club"]);
    expect(x.p.open).toBe(false);
    expect(x.p.opened).toBe(1);
  });
  it("@S02 does not wait for ever for the end of the sentence, and starts once only", async () => {
    const x = phone();
    await x.run();
    x.hear("Hey Mango", false);
    x.hear("Hey Mango how", false);
    await x.run(PAUSE_MS + 10);
    x.hear("Hey Mango how far");
    expect(x.p.woke).toEqual(["Hey Mango how"]);
  });
  it("@S02 the name still counts when the phone ends the session early", async () => {
    const x = phone();
    await x.run();
    x.hear("Mango how far", false);
    x.fail("no-match");
    expect(x.p.woke).toEqual(["Hey Mango how far"]);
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
  it("@S02 with the app's own ears the name is known by its sound, and the words after it are the sentence", async () => {
    const run = async (lang: "en" | "ms") => {
      type On = Parameters<Recognizer["listen"]>[2];
      let on: On | null = null;
      const woke: string[] = [];
      const shown: Waiting[] = [];
      let how: unknown;
      const mic: Recognizer = { ready: async () => ({ ok: true }), knowsName: () => true, listen: (_l, _h, o, opts) => ((on = o), (how = opts?.how), () => {}) };
      waitForName({ mic, lang, name: "Mango", free: () => true, said: () => [], show: (x) => shown.push(x), wake: (t) => woke.push(t) });
      await vi.advanceTimersByTimeAsync(0);
      return { woke, shown, how, on: on! as On };
    };
    const a = await run("en");
    expect(a.how).toBe("wait");
    a.on.heard({ alternatives: ["hey mango how far"], final: true });
    expect(a.woke).toEqual([]);
    a.on.name!();
    expect(a.shown.at(-1)).toBe("called");
    a.on.heard({ alternatives: ["how"], final: false });
    a.on.heard({ alternatives: ["how far is it"], final: true });
    expect(a.woke).toEqual(["Hey Mango, how far is it"]);
    const b = await run("en");
    b.on.name!();
    b.on.alone!();
    expect(b.woke).toEqual(["Hey Mango"]);
    // NHR: the name missed by its sound is still found in the written words
    const c = await run("en");
    c.on.aside!({ alternatives: ["we walked over there"], final: true });
    expect(c.woke).toEqual([]);
    c.on.aside!({ alternatives: ["hey mango what club"], final: false });
    expect(c.shown.at(-1)).toBe("called");
    c.on.aside!({ alternatives: ["hey mango what club should I use"], final: true });
    expect(c.woke).toEqual(["Hey Mango, what club should I use"]);
    // NHR: a pause after the name does not cut the question off
    const d = await run("en");
    d.on.aside!({ alternatives: ["hey mango"], final: true });
    await vi.advanceTimersByTimeAsync(1500);
    expect(d.woke).toEqual([]);
    d.on.aside!({ alternatives: ["how far is it"], final: true });
    expect(d.woke).toEqual(["Hey Mango, how far is it"]);
    const f = await run("en");
    f.on.aside!({ alternatives: ["hey mango"], final: true });
    await vi.advanceTimersByTimeAsync(2300);
    expect(f.woke).toEqual(["Hey Mango"]);
    const m = await run("ms");
    m.on.name!();
    expect(m.woke).toEqual(["Hey Mango"]);
  });
  it("@C5 is off until the golfer turns it on", () => expect(readSettings({}).voice).toMatchObject({ handsFree: false, wakeAsked: false, heardAs: [] }));
});

describe("a phone that seems deaf", () => {
  afterEach(clearListens);
  const l = (over: Partial<Listen>) => Object.assign(newListen("long", 0), over);

  it("@S02 a blank last result does not wipe the words heard just before it", () => {
    const got: Heard[] = [];
    const s = oneSession({ heard: (h) => got.push(h), ended() {}, failed() {} });
    s.start();
    s.heard({ alternatives: ["Mango how far"], final: false });
    s.heard({ alternatives: [""], final: true });
    s.heard({ alternatives: [""], final: true });
    s.heard({ alternatives: ["thanks", ""], final: true });
    expect(got).toEqual([{ alternatives: ["Mango how far"], final: false }, { alternatives: ["Mango how far"], final: true }, { alternatives: ["thanks"], final: true }]);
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
    const why = [silentWhy(null, "Mango"), silentWhy(l({ openMs: 300, loudest: 0 }), "Mango"), silentWhy(l({ openMs: 300, loudest: 7 }), "Mango"), silentWhy(l({ error: "audio-capture" }), "Mango"), silentWhy(l({ openMs: 200, error: "busy" }), "Mango"), silentWhy(l({ openMs: 200, error: "service-not-allowed" }), "Mango")];
    expect(new Set(why).size).toBe(why.length);
    expect(why[1]).toMatch(/Mic access/);
    expect(why[2]).toMatch(/Mango, how far/);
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
    expect(callToLearn("in char how far", "Mango")).toMatchObject({ ok: true, learn: "in char" });
    expect(callToLearn("Mango, how far?", "Mango")).toMatchObject({ ok: true, learn: null });
    expect(callToLearn("how far", "Mango").why).toMatch(/not the name/);
  });
  it("@M09 the voice check holds numbers, not words", () => {
    l({ openMs: 412, loudest: 6.26, results: 2, blanks: 1, error: "no-speech" });
    expect(voiceReport(["head"])).toBe("head\n1. long: open after 412 ms, loudest 6.3, 2 results, 1 blank, no-speech");
  });
});
