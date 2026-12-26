// NHR - Nahid Hasan Rayan
// together.test.ts: open groups on the phone's side, asked for by voice or by hand, and scores that must not slip into the wrong round
import { describe, expect, it } from "vitest";
import { IDLE, about, boardLines, explain, reaching, reduce, restore, sameRound, save, sayBoard, teeOffAt, type LobbyState } from "../src/core/lobby";
import { sturdy } from "../src/core/lobbyClient";
import { sampleBoard } from "../src/core/demoData";
import { fresh, turn, type DialogContext } from "../src/core/dialog";
import { amend, golfStats, type PastRound } from "../src/core/history";
import { Board } from "../../contracts/src";

const c = { players: [{ id: "p1", name: "You", me: true }], clubs: [], par: 4, hole: 5, lang: "en", caddyName: "Mango", inRound: true, now: 1, requests: [], shares: true } as unknown as DialogContext;
const say = (q: string, s = fresh()) => turn(s, q, c);
const org: LobbyState = { ...IDLE, phase: "in", role: "organiser", myId: "p1", listing: { course: "bukit-jalil", teeOff: null, size: 3, guests: 0, tag: null } };
const people = (...ids: string[]) => ({ t: "state" as const, lock: null, players: ids.map((id) => ({ id, name: id, state: "online" as const })) });

describe("open groups by voice", () => {
  it("@S01 who is playing and who has room is asked in many ways", () => {
    for (const q of ["how many groups are playing", "is any group looking for a player", "are there any groups looking for players", "show me the lobby", "find a group", "find me a game", "which groups have room", "is anyone looking for a partner"]) expect(say(q).command, q).toEqual({ do: "group", act: "find" });
  });
  it("@S01 a group is shown to strangers, or a stranger is asked, only after a yes", () => {
    for (const q of ["open my group to everyone", "open the group to other players", "we need one more player", "we are looking for a player", "put us on the board", "find us another player"]) {
      const t = say(q);
      expect([t.command, t.state.pending], q).toEqual([undefined, { kind: "confirm_group", act: "open" }]);
      expect(say("yes", t.state).command).toEqual({ do: "group", act: "open", agreed: true });
      expect(say("no", t.state).command).toBeUndefined();
    }
    const t = say("ask to join Farid's group");
    expect(t.say).toMatch(/group of farid\?/i);
    expect(say("yes", t.state).command).toEqual({ do: "group", act: "ask", name: "farid", agreed: true });
    expect(say("take us off the board").command).toEqual({ do: "group", act: "close" });
  });
  it("@S01 what worked before still does", () => {
    expect(say("join group A B C two three four").state.pending).toMatchObject({ kind: "confirm_group", act: "join", code: "ABC234" });
    expect(say("start a group").command).toEqual({ do: "group", act: "start" });
    expect(say("leave the group").state.pending).toMatchObject({ act: "leave" });
    expect(say("who is in the group").command).toEqual({ do: "group", act: "who" });
    for (const q of ["how far is it", "I need a six iron", "is it open to the left", "find my ball"]) expect(say(q).command?.do, q).not.toBe("group");
  });
  it("@S01 the board is read out in one breath", () => {
    expect(sayBoard(sampleBoard(0), false)).toBe("5 groups are playing now. 3 groups are looking for players. Farid has room for 1.");
    expect(sayBoard({ playing: 0, open: [] }, false)).toBe("No groups are playing right now. No group is looking for players.");
    expect(sayBoard({ playing: 1, open: [] }, false)).toMatch(/^1 group is playing now/);
  });
});

describe("the board on the screen", () => {
  it("@S01 the sample is a valid board, and lines read well for none, one and many", () => {
    expect(Board.safeParse(sampleBoard(Date.now())).success).toBe(true);
    expect(boardLines(0, 0, 0)).toEqual({ now: "No groups out right now", looking: "No group is looking for players" });
    expect(boardLines(1, 2, 1)).toEqual({ now: "1 group playing now, 2 groups getting ready", looking: "1 group is looking for players" });
    const e = sampleBoard(0).open[2]!;
    expect(about(e, 1000)).toBe("Ready now, 18 holes, Competition");
  });
  it("@S01 tee-off is now, or a later time on a round five minutes", () => {
    expect(teeOffAt(0, 123)).toBeNull();
    expect(teeOffAt(30, 1_000_001)! % 300_000).toBe(0);
    expect(teeOffAt(30, 1_000_001)!).toBeGreaterThanOrEqual(1_000_001 + 1_800_000);
  });
});

describe("the group's state", () => {
  it("@S01 a full group keeps its listing for when someone leaves; one that ran out loses it", () => {
    const full = reduce(reduce(org, people("p1", "p2", "p3")), { t: "listed", spots: 0 });
    expect([full.listing !== null, full.spots]).toEqual([true, 0]);
    expect(reduce(reduce(org, people("p1", "p2")), { t: "listed", spots: 0 }).listing).toBeNull();
  });
  it("@S01 a player who has gone is not brought back by the next rebuild, and one just let in is not lost", () => {
    const s = reduce({ ...org, devices: { p2: "d2", p3: "d3" } }, people("p1", "p2"));
    expect(Object.keys(s.devices)).toEqual(["p2", "p3"]);
    expect(Object.keys(reduce(reduce(s, people("p1", "p2", "p3")), people("p1", "p3")).devices)).toEqual(["p3"]);
  });
  it("@S01 asking for a group that has filled up says so, and a waiting request survives a restart of the app", () => {
    expect(explain(reduce({ ...IDLE, ref: "0123456789ab" }, { t: "error", code: "UNKNOWN_LOBBY" }))).toMatch(/not looking/);
    const s = restore(save({ ...IDLE, phase: "waiting", ref: "0123456789ab", since: 5 }));
    expect([s.ref, s.phase, s.since]).toEqual(["0123456789ab", "waiting", 5]);
  });
  it("@M03 scores of a round that ended before the group began are never sent to the group", () => {
    expect(sameRound({ since: 100 }, { ended: false })).toBe(true);
    expect(sameRound({ since: 100 }, { ended: true, endedAt: 50 })).toBe(false);
    expect(sameRound({ since: 100 }, { ended: true, endedAt: 150 })).toBe(true);
    expect(sameRound({ since: 100 }, { ended: true })).toBe(false);
    expect(sameRound({ since: null }, null)).toBe(false);
  });
});

describe("a score corrected after the round", () => {
  const r: PastRound = { id: "a", ts: 1000, course: "X", tee: "white", order: [1, 2, 3], players: [{ id: "p1", name: "N", me: true }, { id: "p2", name: "Ali", me: false }], strokes: { p1: [4, 5, 6], p2: [5, 5, null] }, putts: [2, 2, 5], fairways: [null, null, null] };
  const full = [{ ts: 1002, gross: 15, holes: 3 }, { ts: 9_000_000, gross: 90, holes: 18 }];
  it("@M03 the card, the total behind the estimate and the statistics all follow", () => {
    const x = amend([r], full, "a", "p1", 3, 4);
    expect(x.past[0]!.strokes.p1).toEqual([4, 5, 4]);
    expect(x.full).toEqual([{ ts: 1002, gross: 13, holes: 3 }, full[1]]);
    // NHR: five putts cannot be part of a four
    expect(x.past[0]!.putts).toEqual([2, 2, null]);
    expect(golfStats(x.past, () => 4).putts?.of).toBe(2);
    expect(r.strokes.p1).toEqual([4, 5, 6]);
  });
  it("@M03 a partner's score changes only the card, a hole filled in completes the round, and nonsense changes nothing", () => {
    expect(amend([r], full, "a", "p2", 3, 7)).toMatchObject({ full, past: [{ strokes: { p2: [5, 5, 7] }, putts: [2, 2, 5] }] });
    const open = { ...r, strokes: { ...r.strokes, p1: [4, 5, null] } };
    expect(amend([open], [], "a", "p1", 3, 6).full).toEqual([{ ts: 1000, gross: 15, holes: 3 }]);
    expect(amend([r], full, "a", "p1", 3, null).full).toEqual([full[1]]);
    for (const [id, pl, h] of [["b", "p1", 1], ["a", "p1", 9], ["a", "p9", 1]] as const) expect(amend([r], full, id, pl, h, 3)).toEqual({ past: [r], full });
  });
});

describe("a keystore that fails", () => {
  it("@S01 does not stop a group from opening: the token is kept until the app closes", async () => {
    const no = () => Promise.reject(new Error("could not decrypt"));
    const v = sturdy({ get: no, set: no, del: no });
    expect(await v.get("a")).toBeNull();
    await v.set("a", "1");
    expect(await v.get("a")).toBe("1");
    await v.del("a");
    expect(await v.get("a")).toBeNull();
  });
  it("@S01 writes to the keystore whenever it works", async () => {
    const real = new Map<string, string>();
    const v = sturdy({ get: async (k) => real.get(k) ?? null, set: async (k, x) => void real.set(k, x), del: async (k) => void real.delete(k) });
    await v.set("a", "1");
    expect(real.get("a")).toBe("1");
    await v.del("a");
    expect([await v.get("a"), real.size]).toEqual([null, 0]);
  });
});

describe("while the server wakes", () => {
  it("@S01 the golfer is told a group is on its way, from the tap until the first answer", () => {
    expect(reaching(IDLE)).toBe(false);
    const tapped: LobbyState = { ...IDLE, role: "organiser", since: 5, link: "connecting" };
    expect(reaching(tapped)).toBe(true);
    expect(reaching({ ...tapped, link: "offline" })).toBe(true);
    expect(reaching({ ...tapped, phase: "in" })).toBe(false);
    expect(reaching({ ...tapped, error: "RATE" })).toBe(false);
  });
});
