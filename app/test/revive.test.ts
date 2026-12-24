// NHR - Nahid Hasan Rayan
// revive.test.ts: "refresh" gives the caddy fresh ears, and a dead microphone is noticed without being told
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { wantsRestart } from "../src/core/control";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { emptyMemory } from "../src/core/memory";
import { ownListen, type EarEvent, type Ears } from "../src/core/ownEars";
import { beKeen, EarWatch, heardWell, isKeen, sick, tellSick } from "../src/core/revive";

const ctx: DialogContext = { players: [{ id: "p1", name: "You", me: true }], clubs: ["Driver"], par: 4, hole: 5, lang: "en", caddyName: "Mango", inRound: true, speaker: null, memory: emptyMemory(), online: false, now: 0, pars: {}, requests: [], shares: false };
const say = (q: string, state = fresh()) => turn(state, q, ctx);

describe("a fresh start by voice", () => {
  it("@S02 the restart words work after the name, as people say them and as the engine writes them", () => {
    for (const q of ["refresh", "restart", "restart yourself", "reboot", "reset", "wake up", "start again", "listen to me", "you are not listening", "we start", "you start", "be fresh", "refresher"]) expect(say(`Hey Mango, ${q}`).command, q).toEqual({ do: "restart" });
    expect(say("wake up Mango").command).toEqual({ do: "restart" });
    expect(say("refresh").command).toEqual({ do: "restart" });
  });
  it("@S02 players talking to each other, and requests with similar words, do not restart it", () => {
    for (const q of ["we start", "listen to me", "wake up"]) expect(wantsRestart(q, false), q).toBe(false);
    for (const q of ["start a round", "restart the walk", "we start at nine", "start", "stop", "repeat", "I made a four", "refresh my memory about bunkers"]) expect(say(`Mango, ${q}`).command?.do, q).not.toBe("restart");
  });
  it("@M03 an open question is dropped and its score is not saved", () => {
    const a = say("I got a six");
    expect(a.state.pending?.kind).toBe("confirm_score");
    const b = say("refresh", a.state);
    expect(b.command).toEqual({ do: "restart" });
    expect(b.state.pending).toBeNull();
    // NHR: "we start" may be a misheard answer here, so it is not taken as a restart
    expect(say("we start", a.state).command?.do).not.toBe("restart");
  });
});

describe("noticing that nothing is heard", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(10_000_000); heardWell(); });
  afterEach(() => vi.useRealTimers());

  const feed = (w: EarWatch, level: number, from: number, ms: number) => { for (let t = from; t <= from + ms; t += 160) w.level(level, t); return from + ms; };
  it("@S02 perfect silence, no messages, and a voice without words are each noticed; a quiet course is not", () => {
    const a = new EarWatch(true); a.open(1); expect(a.check(feed(a, -12, 1, 16_000))).toBe("silent");
    const b = new EarWatch(true); b.open(1); expect(b.check(11_000)).toBe("stuck");
    const c = new EarWatch(true); c.open(1); expect(c.check(feed(c, 6, 1, 13_000))).toBe("wordless");
    const d = new EarWatch(true); d.open(1); expect(d.check(feed(d, 0, 1, 600_000))).toBeNull();
    const e = new EarWatch(false); e.open(1); expect(e.check(feed(e, 6, 1, 60_000))).toBeNull();
    const f = new EarWatch(true); f.open(1); feed(f, 6, 1, 10_000); f.word(); expect(f.check(feed(f, 6, 10_000, 5_000))).toBeNull();
  });
  it("@S02 it does not restart over and over when that does not help", () => {
    let n = 0;
    for (let t = 0; t < 1_200_000; t += 2000) if (tellSick("silent", 20_000_000 + t)) n++;
    expect(n).toBeLessThanOrEqual(6);
    expect(n).toBeGreaterThanOrEqual(3);
  });
  it("@S02 a stuck engine is reported while listening, and never after the microphone was closed", () => {
    let send: (e: EarEvent) => void = () => {};
    const how: string[] = [];
    const ears: Ears = { start: (_i, _o, _r, h) => void how.push(h), stop() {}, on: (f) => ((send = f), { remove() {} }) };
    const before = sick.get().n;
    let id = 0;
    const listen = (opts = {}) => { const close = ownListen({ ...ears, start: (i, o, r, h) => { id = i; ears.start(i, o, r, h); } }, { heard() {}, ended() {}, failed() {} }, { continuous: true, ...opts }); send({ id, kind: "open", text: "", level: 0 }); return close; };
    listen()();
    vi.advanceTimersByTime(30_000);
    expect(sick.get().n).toBe(before);
    const close = listen();
    vi.advanceTimersByTime(14_000);
    expect(sick.get()).toEqual({ n: before + 1, why: "stuck" });
    close();
    beKeen();
    expect(isKeen()).toBe(true);
    listen({ how: "wait" })();
    listen({ how: "guard" })();
    vi.advanceTimersByTime(61_000);
    listen({ how: "wait" })();
    expect(how).toEqual(["talk", "talk", "wait-keen", "guard", "wait"]);
  });
});
