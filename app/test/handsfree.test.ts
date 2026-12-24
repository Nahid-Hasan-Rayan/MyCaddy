// NHR - Nahid Hasan Rayan
// handsfree.test.ts: the caddy's name, the written log, group rounds, calls and scores, all by voice
import { describe, expect, it } from "vitest";
import { fresh, turn, type DialogContext, type DialogState } from "../src/core/dialog";
import { addArrivals, cleanName, sayMissed } from "../src/core/missed";
import { addTurn, emptyMemory, JOURNAL_MAX, LEFT_OUT, searchLog } from "../src/core/memory";
import { nameHeard } from "../src/core/mishear";
import { attend, calledFirst, named } from "../src/core/session";
import { readSettings } from "../src/core/settings";
import { spellCode, spokenCode } from "../src/core/spokenGroup";

const ctx = (over: Partial<DialogContext> = {}): DialogContext => ({ players: [{ id: "p1", name: "Nhr", me: true }], clubs: ["Driver", "3-wood", "7-iron"], par: 4, hole: 5, lang: "en", caddyName: "Mango", inRound: true, speaker: null, memory: emptyMemory(), online: false, now: 1000, pars: { 2: 4, 3: 5 }, requests: [], shares: false, ...over });
const say = (text: string, over: Partial<DialogContext> = {}, st: DialogState = fresh()) => turn(st, text, ctx(over));

describe("the caddy's name", () => {
  it("@M02 is Mango for everyone, also where an older version kept another name", () => {
    expect(readSettings({}).caddyName).toBe("Mango");
    for (const old of ["NHR", "Bayu", "", 7]) expect(readSettings({ caddyName: old, units: "yd" })).toMatchObject({ caddyName: "Mango", units: "yd" });
  });

  it("@S02 is recognised in the spellings a phone gives it", () => {
    for (const x of ["Mango how far", "Hey Mango, how far", "hey mango how far", "He mango how far", "Hey, mangle how far", "Hey Mingo, how far", "okay man go how far", "Hello mango. how far", "Hi mangoes how far"]) {
      expect(nameHeard(x, "Mango"), x).toMatch(/^((hey|hi|hello|okay),? )?Mango\b/i);
      expect(calledFirst(x, "Mango"), x).toBe(true);
      expect(say(x).command, x).toEqual({ do: "distance" });
    }
    for (const x of ["many balls in here", "the man goes home", "managing the course", "he made a par"]) expect(nameHeard(x, "Mango"), x).toBe(x);
    expect(named("what do you think of the wind", "Mango")).toBe(false);
  });

  it("@S02 a sentence that starts with Mango is always for the caddy, however long", () => {
    const o = { caddyName: "Mango", stayOn: true, understood: false, waiting: false, sinceLast: 9e9 };
    const long = "the greens are very slow today and the wind keeps moving around on this side of the course";
    expect(attend({ ...o, text: long })).toBe(false);
    expect(attend({ ...o, text: `Mango ${long}` })).toBe(true);
  });

  it("@S02 a remark to Mango is written down, a question is answered, and a secret is refused", () => {
    expect(say("Mango we are playing with Ali and Ben today").command).toEqual({ do: "note", text: "we are playing with Ali and Ben today" });
    expect(say("Mango what club").command).toMatchObject({ do: "club" });
    expect(say("Mango").say).toBe("Yes?");
    expect(say("Mango my locker password is tiger nine").command).toBeUndefined();
  });
});

describe("the written log", () => {
  it("@S02 keeps every exchange, marks the ones that began with the name, and leaves private words out", () => {
    let m = addTurn(emptyMemory(), "Mango how far", "150 to the pin.", 1, true);
    m = addTurn(m, "nice day", "It is.", 2);
    m = addTurn(m, "my card number is 4111 1111 1111 1111", "I won't keep 4111 1111 1111 1111", 3);
    expect(m.journal).toHaveLength(3);
    expect(JSON.stringify(m)).not.toMatch(/4111/);
    expect(m.journal[2]!.me).toBe(LEFT_OUT);
    expect(searchLog(m, { called: true })).toHaveLength(1);
    expect(searchLog(m, { words: "pin" })[0]!.me).toBe("Mango how far");
    for (let i = 0; i < JOURNAL_MAX + 5; i++) m = addTurn(m, `line ${i}`, "", i);
    expect(m.journal).toHaveLength(JOURNAL_MAX);
  });

  it("@S02 opens or reads back by voice", () => {
    expect(say("show my log").command).toEqual({ do: "log", how: "open" });
    expect(say("what did I say today").command).toEqual({ do: "log", how: "read" });
    expect(say("what did I say about parking").command).toMatchObject({ do: "recall" });
    expect(say("log my 7 iron").command).toMatchObject({ do: "logShot" });
  });
});

describe("group rounds by voice", () => {
  const ali = { playerId: "p2", name: "Ali" }, ben = { playerId: "p3", name: "Ben" };

  it("@S01 lets in the player asked for, and never guesses between two", () => {
    for (const x of ["let him in", "approve", "accept the request", "let Ali in", "Mango approve the join request"]) expect(say(x, { requests: [ali] }).command, x).toEqual({ do: "group", act: "let", ...ali });
    expect(say("let Ben in", { requests: [ali, ben] }).command).toEqual({ do: "group", act: "let", ...ben });
    expect(say("let him in", { requests: [ali, ben] }).command).toEqual({ do: "group", act: "who" });
    expect(say("let Carl in", { requests: [ali, ben] }).command).toEqual({ do: "group", act: "who" });
    expect(say("reject Ali", { requests: [ali] }).command).toEqual({ do: "group", act: "deny", ...ali });
    expect(say("approve the join request").say).toMatch(/Nobody/);
  });

  it("@S01 a plain yes or no answers the announcement, and other words do not let anyone in", () => {
    const st: DialogState = { ...fresh(), pending: { kind: "let_in", ...ali } };
    expect(say("yes", {}, st).command).toEqual({ do: "group", act: "let", ...ali });
    expect(say("no", {}, st).command).toEqual({ do: "group", act: "deny", ...ali });
    expect(say("how far", {}, st).command).toEqual({ do: "distance" });
  });

  it("@S01 joins with a spoken code, read back first, and asks before sharing a name", () => {
    expect(spokenCode("a b c two three four")).toBe("ABC234");
    expect(spokenCode("alpha bravo charlie 2 3 4")).toBe("ABC234");
    expect(spokenCode("hello there")).toBeNull();
    expect(spellCode("ABC234")).toBe("A B C 2 3 4");
    const t = say("join group a b c two three four");
    expect(t.command).toBeUndefined();
    expect(t.say).toBe("Join group A B C 2 3 4? Your name and scores will be shared with the group.");
    expect(say("yes", {}, t.state).command).toEqual({ do: "group", act: "join", code: "ABC234", agreed: true });
    const asked = say("join a group");
    expect(say("a b c 2 3 4", { shares: true }, asked.state).say).toBe("Join group A B C 2 3 4?");
  });

  it("@S01 starting shares nothing without a yes, and leaving is confirmed", () => {
    const t = say("start a group");
    expect(t.command).toBeUndefined();
    expect(say("no", {}, t.state).command).toBeUndefined();
    expect(say("yes", {}, t.state).command).toEqual({ do: "group", act: "start", agreed: true });
    expect(say("start a group", { shares: true }).command).toEqual({ do: "group", act: "start" });
    expect(say("leave the group").command).toBeUndefined();
    expect(say("lock the group to competition").command).toEqual({ do: "group", act: "lock" });
    expect(say("unlock the group").command).toEqual({ do: "group", act: "unlock" });
    expect(say("what is the group code").command).toEqual({ do: "group", act: "code" });
  });
});

describe("scores by voice", () => {
  it("@M03 puts right a score on another hole, with that hole's par, after a read-back", () => {
    for (const [x, hole, strokes] of [["change hole 3 to six", 3, 6], ["hole three was a bogey", 3, 6], ["I got a five on hole 2", 2, 5], ["Mango change my score on hole 2 to four", 2, 4]] as const) {
      const t = say(x);
      expect(t.command, x).toBeUndefined();
      expect(t.say, x).toBe(`You, ${strokes} on hole ${hole}. Save it?`);
      expect(say("yes", {}, t.state).command, x).toMatchObject({ do: "score", playerId: "p1", strokes, hole });
    }
    expect(say("I got a four").say).toMatch(/hole 5/);
    expect(say("two putts").command).toEqual({ do: "putts", n: 2 });
  });
});

describe("calls and messages", () => {
  const at = new Date(2026, 11, 23, 9, 30).getTime();
  const raw = (kind: string, who: string, ms = 0, app = "WhatsApp") => ({ id: `${kind}${who}${ms}`, kind, who, app, at: at + ms });

  it("@S02 one ringing call and its missed-call notice are one call; the same person again is counted", () => {
    const l = addArrivals([], [raw("call", "Mum", 0, "Phone"), raw("missed", "Mum", 40_000, "Phone"), raw("call", "Mum", 600_000, "Phone"), raw("message", "Ali (3 messages)"), raw("message", "Ali", 5000)]);
    expect(l.map((x) => [x.kind, x.who, x.n])).toEqual([["message", "Ali", 2], ["call", "Mum", 2]]);
    expect(sayMissed(l, "call", false)).toBe("2 calls: Mum, 2 times at 09:40.");
    expect(sayMissed(l, "all", false)).toContain("2 messages: Ali");
    expect(sayMissed([], "all", false)).toBe("No calls or messages while you played.");
    expect(sayMissed(l.slice(0, 1), "call", false)).toBe("No calls.");
  });

  it("@S02 is told only when asked, in many wordings, and not for other uses of the words", () => {
    for (const [x, kind] of [["any calls", "call"], ["did anyone call me", "call"], ["who called", "call"], ["any messages", "message"], ["did anyone text me", "message"], ["what did I miss", "all"], ["any calls or messages", "all"], ["check my notifications", "all"], ["Mango any missed calls", "call"], ["who messaged me while I was playing", "message"]] as const) expect(say(x).command, x).toEqual({ do: "missed", kind });
    for (const x of ["what is it called when I hit two under", "what do you call a two under par", "did I miss the green", "call for help", "call yourself Budi"]) expect(say(x).command?.do, x).not.toBe("missed");
    expect(say("clear my calls").command).toEqual({ do: "clearMissed" });
    expect(say("turn on call notes").command).toMatchObject({ do: "set" });
  });

  it("@M09 names are cleaned: no hidden characters, links or full numbers", () => {
    expect(cleanName("+60 12-345 6789")).toBe("number ending 6789");
    expect(cleanName("Mum\u202e\u0000")).toBe("Mum");
    expect(cleanName("Win now https://bad.example/x")).toBe("Win now");
    expect(cleanName("Missed voice call from Ali")).toBe("Ali");
    expect(addArrivals([], [{ id: 1 }, null, "x", { ...raw("steal", "A") }, { ...raw("message", "B"), text: "hello" }])).toEqual([{ kind: "message", who: "B", app: "WhatsApp", first: at, last: at, n: 1 }]);
  });
});
