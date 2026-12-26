// NHR - Nahid Hasan Rayan
// echo.test.ts: the caddy never answers its own voice, never goes deaf without noticing, and really goes quiet when it is stopped
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aloud, ECHO_MS, notMine, numberSaid, slips } from "../src/core/echo";
import { deafNow, DEAD_MS, Keeper, pulse, STUCK_MS } from "../src/core/keeper";
import { hearSpeaker, HOLD_MS } from "../src/core/oneVoice";
import { cameBack, CUT, HEAR, selfTest } from "../src/core/selfTest";
import { planVoice, type VoiceIndex } from "../src/core/voicePack";
import type { Recognizer } from "../src/core/listen";
import { LEAST, teachName, WAYS } from "../src/core/teachName";

const majors = "Jack Nicklaus won eighteen majors, and Tiger Woods fifteen. People will argue about the best for ever, and that's half the fun.";
const note = "Got it. I'll remember that.";
const soon = 400;

describe("the caddy's own words", () => {
  it("@S02 the two answers it gave itself on the phone on 25 December are dropped", () => {
    expect(notMine("people will argue about the best forever, and that's half the fun.", [{ text: majors, until: 0 }], soon)).toBe("");
    expect(notMine("remember that", [{ text: note, until: 0 }], soon)).toBe("");
  });

  it("@S02 any tail of any line it can say is dropped, also with letters misheard", () => {
    const index = JSON.parse(readFileSync(new URL("../src/voice/calm.json", import.meta.url), "utf8")) as VoiceIndex;
    const lines = Object.keys(index).filter((k) => k.split(" ").length >= 6).slice(0, 1500);
    expect(lines.length).toBeGreaterThan(500);
    let seed = 3;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    let kept = 0, tried = 0;
    for (const l of lines) {
      const w = l.split(" ");
      const tail = w.slice(w.length - 3 - rnd(Math.min(5, w.length - 3))).join(" ");
      const i = rnd(tail.length);
      const slip = tail.length > 12 ? tail.slice(0, i) + "e" + tail.slice(i + 1) : tail;
      tried++;
      if (notMine(slip, [{ text: l, until: 0 }], soon)) kept++;
    }
    expect(kept / tried).toBeLessThan(0.02);
  });

  it("@S02 what the golfer says straight after the echo is kept", () => {
    expect(notMine("that's half the fun how far is it", [{ text: majors, until: 0 }], soon)).toBe("how far is it");
    expect(notMine("remember that what club should I hit", [{ text: note, until: 0 }], soon)).toBe("what club should I hit");
  });

  it("@S02 the golfer's own words are never dropped: other words, later words, and answers", () => {
    for (const q of ["how far is it", "what club", "I got a four", "next hole", "five", "tell me a joke"]) expect(notMine(q, [{ text: majors, until: 0 }], soon), q).toBe(q);
    expect(notMine("remember that", [{ text: note, until: 0 }], ECHO_MS + 1)).toBe("remember that");
    for (const q of ["yes", "no", "stop", "wait", "repeat"]) expect(notMine(q, [{ text: `Say ${q}`, until: 0 }], soon), q).toBe(q);
    expect(notMine("how far is it", [{ text: "Did you say, how far is it?", until: 0 }], 900)).toBe("how far is it");
    expect(notMine("", [{ text: note, until: 0 }], soon)).toBe("");
  });

  it("@S02 a line is compared as it is said, not as it is written: the two answers of 26 December are dropped", () => {
    const far = [{ text: "Front 322, middle 339, back 358 m.", until: 0 }];
    expect(aloud(far[0]!.text)).toBe("front three hundred and twenty two middle three hundred and thirty nine back three hundred and fifty eight meters");
    expect(notMine("meters", far, soon)).toBe("");
    expect(notMine("three", far, -900)).toBe("");
    expect(notMine("three hundred fifty eight metres", far, soon)).toBe("");
    expect(notMine("fifty eight meters what club", far, soon)).toBe("what club");
    expect(notMine("eight iron", [{ text: "142 m, an 8-iron.", until: 0 }], soon)).toBe("");
    expect([0, 7, 13, 20, 58, 100, 322, 1500].map(numberSaid)).toEqual(["zero", "seven", "thirteen", "twenty", "fifty eight", "one hundred", "three hundred and twenty two", "one thousand five hundred"]);
  });

  it("@S02 a short answer after a breath is the golfer's, also when the caddy used the same word", () => {
    const ask = [{ text: "Driver or 3-wood off this tee?", until: 0 }];
    expect(notMine("driver", ask, 600)).toBe("driver");
    expect(notMine("driver", ask, 100)).toBe("");
    expect(notMine("yes", ask, 100)).toBe("yes");
    expect(notMine("three", [{ text: "Front 322, middle 339, back 358 m.", until: 0 }], 700)).toBe("three");
  });

  it("@S02 slips counts the fewest wrong letters anywhere in the line", () => {
    expect([slips("bestforever", "aboutthebestforeverand"), slips("kitten", "xxsittenxx"), slips("abc", "")]).toEqual([0, 1, 3]);
  });
});

describe("the keeper", () => {
  let t = 0;
  const did: string[] = [];
  const keeper = () => new Keeper({ reopen: () => did.push("reopen"), restart: () => did.push("restart"), free: () => did.push("free") });
  const on = { should: true, talking: false, busy: false, ready: true };
  beforeEach(() => { t += 10_000_000; did.length = 0; });
  const run = (k: Keeper, secs: number, s = on, sound = false) => { for (let i = 0; i < secs; i++) { t += 1000; if (sound) pulse(-3, t); k.look(t, s); } };

  it("@S02 while sound comes in, however quiet the room, nothing is touched", () => {
    run(keeper(), 3600, on, true);
    expect(did).toEqual([]);
  });
  it("@S02 a dead microphone is opened again within five seconds, then the engine is restarted, and it never gives up", () => {
    const k = keeper();
    run(k, DEAD_MS / 1000 + 1);
    expect(did).toEqual(["reopen"]);
    run(k, 9);
    expect(did.slice(0, 3)).toEqual(["reopen", "reopen", "restart"]);
    expect(deafNow.get()).toBe(true);
    run(k, 600);
    const before = did.length;
    run(k, 60);
    expect(did.length).toBeGreaterThan(before + 2);
    run(k, 2, on, true);
    expect(deafNow.get()).toBe(false);
    did.length = 0;
    run(k, 5);
    expect(did).toEqual(["reopen"]);
  });
  it("@S02 perfect silence is a dead microphone, not a quiet room", () => {
    const k = keeper();
    for (let i = 0; i < 6; i++) { t += 1000; pulse(-12, t); k.look(t, on); }
    expect(did).toEqual(["reopen"]);
  });
  it("@S02 it leaves the microphone alone while the caddy talks, thinks, or is not meant to listen", () => {
    run(keeper(), 120, { ...on, talking: true });
    run(keeper(), 120, { ...on, should: false });
    run(keeper(), STUCK_MS / 1000 - 1, { ...on, busy: true });
    expect(did).toEqual([]);
  });
  it("@S02 an answer that never comes is given up, and a slow engine gets time to load", () => {
    run(keeper(), STUCK_MS / 1000 + 2, { ...on, busy: true });
    expect(did).toEqual(["free"]);
    did.length = 0;
    run(keeper(), 20, { ...on, ready: false });
    expect(did).toEqual([]);
  });
});

describe("holding a sentence", () => {
  afterEach(() => void vi.useRealTimers());
  const speaker = (can = true) => {
    const l: string[] = [];
    let end: (() => void) | undefined;
    const v = hearSpeaker({ say: (t, _l, d) => { l.push(`say ${t}`); end = d; }, stop: () => void l.push("stop"), ...(can ? { pause: () => (l.push("pause"), true), resume: () => void l.push("resume") } : {}) });
    return { v, l, end: () => end?.() };
  };
  it("@S02 a false alarm goes on from the same place and finishes once", () => {
    const { v, l, end } = speaker();
    let done = 0;
    v.say("hello", "en", () => done++);
    expect([v.hold(), v.hold(), v.talking.get()]).toEqual([true, true, true]);
    v.carryOn();
    v.carryOn();
    end();
    expect([l, done, v.talking.get()]).toEqual([["say hello", "pause", "resume"], 1, false]);
    expect(v.hold()).toBe(false);
  });
  it("@S02 a held sentence that nobody comes back to is given up, and a voice that cannot be held says so", () => {
    vi.useFakeTimers();
    const { v } = speaker();
    v.say("hello", "en");
    v.hold();
    vi.advanceTimersByTime(HOLD_MS - 100);
    expect(v.talking.get()).toBe(true);
    vi.advanceTimersByTime(200);
    expect(v.talking.get()).toBe(false);
    const other = speaker(false).v;
    other.say("hello", "en");
    expect(other.hold()).toBe(false);
  });
  it("@S02 the player is paused before it is let go, because letting go alone does not stop the sound", () => {
    const src = readFileSync(new URL("../src/adapters/calmVoice.ts", import.meta.url), "utf8");
    expect(src.match(/\.remove\(\)/g)).toHaveLength(1);
    expect(src).toMatch(/p\.pause\(\);\s*\} finally \{\s*p\.remove\(\);/);
    expect(src).not.toMatch(/this\.player\?\.remove\(\)/);
  });
});

describe("the ten second test", () => {
  // NHR: a phone in a test: what is played comes back as words and as loudness, unless something is broken
  const phone = (o: { deaf?: boolean; stuck?: boolean; words?: string }) => {
    let on: Parameters<Recognizer["listen"]>[2];
    let playing = false;
    let finish: (() => void) | null = null;
    return {
      mic: { listen: (_l: "en" | "ms", _h: string[], x: Parameters<Recognizer["listen"]>[2]) => { on = x; x.open?.(); return () => {}; } },
      speak: (text: string, done: () => void) => {
        playing = true;
        finish = done;
        if (text === HEAR) { on.heard({ alternatives: [o.words ?? HEAR], final: true }); playing = false; done(); }
      },
      stop: () => { if (!o.stuck) playing = false; finish?.(); },
      wait: async (ms: number) => { for (let i = 0; i < ms / 160; i++) on.level?.(o.deaf ? -12 : playing ? 6 : 0); },
    };
  };
  it("@S02 a good phone passes, and each fault is named", async () => {
    const oks = async (o: Parameters<typeof phone>[0]) => (await selfTest(phone(o))).map((c) => `${c.name} ${c.ok}`);
    expect(await oks({})).toEqual(["Microphone true", "Hearing true", "Stopping true"]);
    expect(await oks({ stuck: true })).toEqual(["Microphone true", "Hearing true", "Stopping false"]);
    expect(await oks({ words: "something else entirely" })).toEqual(["Microphone true", "Hearing false", "Stopping true"]);
    expect(await oks({ deaf: true })).toEqual(["Microphone false"]);
  });
  it("@S02 both test lines are in the caddy's own recordings", () => {
    const index = JSON.parse(readFileSync(new URL("../src/voice/calm.json", import.meta.url), "utf8")) as VoiceIndex;
    for (const x of [HEAR, CUT]) expect(planVoice(x, index), x).not.toBeNull();
    expect(cameBack("one two three four", "two and four")).toBe(0.5);
  });
});

describe("teaching the caddy the golfer's voice", () => {
  // NHR: a pretend phone: each session gives the next answer, a file or nobody
  const phone = (answers: (string | null)[], fits: number[] | Error) => {
    const gone: string[] = [], asked: string[] = [], taught: string[][] = [];
    const run = () => teachName({
      mic: {
        listen: (_l, _h, on, opts) => {
          expect(opts?.how).toBe("teach");
          const a = answers.shift() ?? null;
          setTimeout(() => (on.open?.(), a && on.audio?.(a), on.ended()), 0);
          return () => {};
        },
        teach: async (u) => (taught.push(u), fits instanceof Error ? Promise.reject(fits) : fits),
      },
      ask: (n, open) => asked.push(`${n}${open ? "!" : ""}`), learning: () => asked.push("learning"), remove: (u) => gone.push(u), wait: async () => {}, gone: () => false,
    });
    return { run, gone, asked, taught };
  };
  const six = ["a", "b", "c", "d", "e", "f"];
  it("@S02 six recordings are learned from, and every one is deleted", async () => {
    const p = phone([...six], [0.9, 0.9, 0.8, 0.1, 0.9, 0.7]);
    expect(await p.run()).toEqual({ ok: true, fits: 5 });
    expect(p.taught).toEqual([six]);
    expect(p.gone).toEqual(six);
    expect(p.asked.at(-1)).toBe("learning");
  });
  it("@S02 a silent turn is asked again, and too many end it with nothing learned", async () => {
    expect(await phone(["a", null, ...six.slice(1)], [1, 1, 1, 1, 1, 1]).run()).toEqual({ ok: true, fits: 6 });
    const p = phone(["a", null, null, null, null], []);
    expect(await p.run()).toEqual({ ok: false, why: "silent" });
    expect([p.taught, p.gone]).toEqual([[], ["a"]]);
  });
  it("@S02 words that do not fit together, or a failure, change nothing and still leave no recording", async () => {
    for (const fits of [[], [0.9, 0.9, 0.9, 0, 0, 0], new Error("no room")] as (number[] | Error)[]) {
      const p = phone([...six], fits);
      expect(await p.run()).toEqual({ ok: false, why: "different" });
      expect(p.gone).toEqual(six);
    }
    expect([WAYS.length, LEAST]).toEqual([6, 4]);
  });
});
