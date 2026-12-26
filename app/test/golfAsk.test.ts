// NHR - Nahid Hasan Rayan
// golfAsk.test.ts: golf requests in everyday and half-heard words, scores stored by voice, and what must never become a score
import { describe, expect, it } from "vitest";
import { fresh, turn, type DialogContext, type DialogState } from "../src/core/dialog";
import { golfAsk, holes, savedLine, scoreIn } from "../src/core/golfAsk";
import { DEFAULT_STATED } from "../src/core/settings";

const me = { id: "p1", name: "Nahid", me: true };
const ali = { id: "p2", name: "Ali", me: false };
const ctx = (x: Partial<DialogContext> = {}): DialogContext => ({ players: [me], clubs: Object.keys(DEFAULT_STATED), par: 4, pars: { 1: 4, 2: 3, 3: 5 }, hole: 1, lang: "en", caddyName: "Mango", inRound: true, saveAtOnce: true, now: 1_000_000, ...x });
const ask = (t: string, x: Partial<DialogContext> = {}, s: DialogState = fresh()) => turn(s, t, ctx(x));
const stored = (strokes: number, hole: number, who = me) => ({ do: "score", playerId: who.id, name: who.name, strokes, hole });

describe("sentences the phone wrote down on a real round", () => {
  it("@S02 every one is understood as it was meant", () => {
    const seen: [string, unknown, number?][] = [
      ["Hey Mango, Is there any thunderstorm?", { do: "weather", when: "now" }],
      ["Check the weather for tunda", { do: "weather", when: "now" }],
      ["Hey Mango, Each direction should I hit", { do: "club" }],
      ["Hey Mango, what are the obstacles ahead?", { do: "hazards" }],
      ["I just scored four on this", stored(4, 1)],
      ["On this whole whole one I scored four", stored(4, 1)],
      ["Hey Mango, Mango go to hold two", { do: "holeN", n: 2 }],
      ["Hey Mango, go to the next hole", { do: "hole", step: 1 }],
      ["Hey Mango, I scored six on this", stored(6, 2), 2],
      ["On hold you my point is six", stored(6, 2), 1],
    ];
    for (const [t, want, hole] of seen) expect(ask(t, { hole: hole ?? 1 }).command, t).toEqual(want);
    expect(ask("Hey Mango, Mango").say).toBe("Yes?");
    expect(ask("So repeat", {}, { ...fresh(), turns: 1, lastSaid: "About 150." }).say).toBe("About 150.");
    expect(ask("Mango change your voice").command).toMatchObject({ do: "voice" });
  });
  it("@S02 a score with its number lost is asked for, and the next word finishes it", () => {
    const q = ask("My score for this hole", { hole: 2 });
    expect([q.say, q.command]).toEqual(["What did you make on hole 2?", undefined]);
    expect(turn(q.state, "is four", ctx({ hole: 2 })).command).toEqual(stored(4, 2));
    expect(turn(q.state, "it's a birdie", ctx({ hole: 2 })).command).toEqual(stored(2, 2));
  });
});

describe("a score by voice", () => {
  it("@S02 clear words store it at once, for the hole and the golfer they name", () => {
    for (const [t, n, h] of [["I got a five", 5, 1], ["I made par", 4, 1], ["double bogey on this hole", 6, 1], ["my score for this hole is four", 4, 1], ["write down five for hole three", 5, 3], ["put me down for a six", 6, 1], ["hole two was a bogey", 4, 2], ["one over par on hole three", 6, 3], ["save my score, seven", 7, 1], ["I finished with a four", 4, 1], ["four on this hole", 4, 1]] as const) expect(ask(t).command, t).toEqual(stored(n, h));
  });
  it("@S02 the caddy says the number, the golfer and the hole", () => {
    expect(savedLine("Nahid", 4, 1, 4, "en")).toBe("Saved. 4 for Nahid on hole 1, a par.");
    expect(savedLine("You", 9, 2, 4, "en")).toBe("Saved. 9 for you on hole 2.");
    expect(savedLine("Nahid", 1, 3, 3, "en")).toBe("Saved. 1 for Nahid on hole 3, a hole in one.");
    expect(savedLine("Nahid", 4, 1, 4, "ms")).toBe("Disimpan. 4 untuk Nahid di lubang 1.");
  });
  it("@S02 anything in doubt is read back first: a number guessed from its sound, an unusual one, one that replaces another", () => {
    const guess = ask("I scored for on this hole");
    expect([guess.command, guess.say]).toEqual([undefined, "Nahid, 4 on hole 1. Save it?"]);
    expect(ask("I got a bulge").say).toBe("Nahid, 5 on hole 1. Save it?");
    expect(ask("I got a ten").command).toBeUndefined();
    expect(ask("I got a nine").command).toEqual(stored(9, 1));
    const other = ask("I got a five", { onCard: () => 4 });
    expect([other.command, other.say]).toEqual([undefined, "Nahid has 4 on hole 1. Change it to 5?"]);
    expect(turn(other.state, "yes", ctx({ onCard: () => 4 })).command).toEqual(stored(5, 1));
    expect(ask("I got a four", { onCard: () => 4 }).say).toBe("Nahid already has 4 on hole 1.");
  });
  it("@S02 a card that counts is always read back first", () => {
    const t = ask("I got a five", { saveAtOnce: false });
    expect([t.command, t.say]).toEqual([undefined, "Nahid, 5 on hole 1. Save it?"]);
    const yes = turn(t.state, "yes", ctx({ saveAtOnce: false }));
    expect(yes.command).toEqual(stored(5, 1));
    const fix = turn(yes.state, "no, four", ctx({ saveAtOnce: false, onCard: () => 5 }));
    expect([fix.command, fix.say]).toEqual([undefined, "Nahid has 5 on hole 1. Change it to 4?"]);
    expect(turn(yes.state, "undo", ctx({ saveAtOnce: false })).command).toMatchObject({ do: "unscore", back: null });
  });
  it("@S01 in a group the score goes to the golfer who is named, and a stranger's voice is asked about", () => {
    const g = { players: [me, ali] };
    for (const t of ["Ali got a five", "five for Ali on hole one", "put Ali down for five", "Ali's score is five"]) expect(ask(`Mango, ${t}`, g).command ?? ask(`Mango, ${t}`, g).state.pending, t).toMatchObject({ playerId: "p2", strokes: 5 });
    expect(ask("I got a five", g).command).toBeUndefined();
    expect(ask("Hey Mango, I got a five", g).command).toEqual(stored(5, 1));
    expect(ask("I got a five", { ...g, speaker: { playerId: "p2", name: "Ali", confidence: 0.9 } }).say).toBe("I heard Ali, 5 on hole 1. Save it?");
    expect(ask("I got a five", { ...g, speaker: { playerId: "p1", name: "Nahid", confidence: 0.9 } }).command).toEqual(stored(5, 1));
    expect(ask("five on this hole", g).say).toBe("5. Who is that for?");
  });
  it("@M03 undo takes the last one off, a new number puts it right, and both forget after a while", () => {
    const a = ask("I got a five");
    const u = turn(a.state, "undo that", ctx());
    expect(u.command).toEqual({ do: "unscore", playerId: "p1", name: "Nahid", hole: 1, strokes: 5, back: null });
    expect(turn(u.state, "undo", ctx()).command).toBeUndefined();
    expect(turn(a.state, "that's wrong", ctx()).command).toMatchObject({ do: "unscore" });
    expect(turn(a.state, "no, four", ctx({ onCard: () => 5 })).command).toEqual(stored(4, 1));
    expect(turn(a.state, "make it six", ctx({ onCard: () => 5 })).command).toEqual(stored(6, 1));
    expect(turn(a.state, "no, four", ctx({ now: 1_050_000 })).command).toBeUndefined();
    expect(turn(a.state, "undo", ctx({ now: 1_700_000 })).command).toBeUndefined();
  });
  it("@S02 clubs, distances, putts, questions, rules and stories are never a score", () => {
    for (const t of ["I hit a six iron", "I have five balls left", "what is a four ball", "how do I score five", "we played four holes", "I took two weeks off", "I am four metres away", "I have a five handicap", "what does six points mean", "is a six good", "there are four of us", "I got five friends coming", "my dad scored eighty two last year", "I had two beers", "I need a four here", "I want to make par", "how do I make birdie", "who got a five", "I got it", "I made it", "take me home", "I got lost", "tell me the score of the match"]) {
      const r = ask(t);
      expect([r.command?.do === "score", ["confirm_score", "hole_score"].includes(r.state.pending?.kind ?? "")], t).toEqual([false, false]);
    }
  });
  it("@S02 outside a round nothing is taken for a score", () => {
    expect(golfAsk("I got a five", "Mango", { players: [me], par: 4, hole: 1, inRound: false })).toBeNull();
  });
});

describe("getting around by voice", () => {
  it("@S02 every screen opens by the names golfers use, also with the word cut or blurred", () => {
    const go = (t: string) => ask(t).command;
    for (const t of ["open the scorecard", "go to the score card", "show me my scorecard", "take me to the scorecard page"]) expect(go(t), t).toEqual({ do: "go", tab: "play", view: "scorecard" });
    for (const t of ["go to the play screen", "open the map", "go to the main page"]) expect(go(t), t).toEqual({ do: "go", tab: "play", view: "hole" });
    for (const t of ["open the improve tab", "go to improve"]) expect(go(t), t).toEqual({ do: "go", tab: "improve" });
    for (const t of ["open settings", "go to my profile", "open the me tab"]) expect(go(t), t).toEqual({ do: "go", tab: "me" });
    for (const t of ["open my bag", "show my clubs"]) expect(go(t), t).toEqual({ do: "go", tab: "improve", view: "bag" });
    for (const t of ["show my past rounds", "show my past round", "open the history"]) expect(go(t), t).toEqual({ do: "go", tab: "improve", view: "rounds" });
    expect(go("open the caddy screen")).toEqual({ do: "go", tab: "caddy" });
    expect(go("open safet")).toEqual({ do: "open", what: "safety" });
    expect(go("show the leader board")).toEqual({ do: "leaders" });
    for (const t of ["close this page", "close it", "leave this screen"]) expect(go(t), t).toEqual({ do: "close" });
    expect(go("go back")).toEqual({ do: "close" });
  });
  it("@S02 any hole opens by its number, half heard too, and a lost number is asked for", () => {
    for (const [t, n] of [["show me hold four", 4], ["go to hole seven", 7], ["go to hold ten", 10], ["open whole tree", 3], ["hole nine", 9], ["take me to hall for", 4], ["jump to home too", 2], ["show me hole eighteen", 18]] as const) expect(ask(t).command, t).toEqual({ do: "holeN", n });
    const q = ask("go to hold");
    expect(q.say).toBe("Which hole?");
    expect(turn(q.state, "seven", ctx()).command).toEqual({ do: "holeN", n: 7 });
    const w = ask("open the zebra screen");
    expect(w.say).toBe("Which screen? Play, Improve, Caddy, or Me.");
    expect(turn(w.state, "improve", ctx()).command).toEqual({ do: "go", tab: "improve" });
  });
  it("@S02 putts, the total, the lead and the end of the round", () => {
    for (const t of ["two putts", "I had two putts", "I had two parts", "two but"]) expect(ask(t).command, t).toEqual({ do: "putts", n: 2 });
    for (const t of ["what is my score", "how's my score so far", "what's my total"]) expect(ask(t).command, t).toEqual({ do: "tally" });
    expect(ask("who is winn", { players: [me, ali] }).command).toEqual({ do: "leaders" });
    const e = ask("finish the round");
    expect([e.say, turn(e.state, "yes", ctx()).command]).toEqual(["End this round?", { do: "endRound" }]);
  });
  it("@M07 a storm that is seen or heard is still safety, and only a question is a forecast", () => {
    for (const t of ["I saw lightning", "I heard thunder", "the siren is going"]) expect(ask(t).command?.do, t).toBe("safety");
    expect(ask("is lightning coming").command).toEqual({ do: "weather", when: "now" });
    expect(ask("will it rain tomorrow").command).toMatchObject({ do: "weather", when: "tomorrow" });
  });
  it("@S02 the answer to a riddle is left alone", () => {
    const s: DialogState = { ...fresh(), pending: { kind: "riddle", from: "riddle", i: 0 } };
    expect(turn(s, "five on this hole", ctx()).command).toBeUndefined();
  });
  it("@S02 what the caddy can do is not a question about the shot", () => {
    expect(ask("what can you do").command).toEqual({ do: "help" });
    expect(ask("what should I do").command).toEqual({ do: "club" });
  });
  it("@S02 the words around a hole are put right only where a hole belongs", () => {
    expect(holes("on this whole")).toBe("on this hole");
    expect(holes("the whole day")).toBe("the whole day");
    expect(holes("i am going home")).toBe("i am going home");
    expect(scoreIn("i got a five on hole two", { players: [me], par: 4, hole: 1, inRound: true })).toMatchObject({ strokes: 5, hole: 2, exact: true });
  });
});
