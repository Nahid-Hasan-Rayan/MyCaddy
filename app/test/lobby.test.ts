// NHR - Nahid Hasan Rayan
// lobby.test.ts: lobby state, invite codes and event mapping, without a network
import { describe, it, expect } from "vitest";
import { IDLE, approveLocal, explain, fromRelay, inviteText, lockedMode, parseInvite, reduce, restore, save, snapshot, toRelay, type LobbyState } from "../src/core/lobby";
import type { StoredEvent } from "../src/ports";

const map = { meLocal: "me", meLobby: "p2" };
const ev = (o: Partial<StoredEvent> = {}): StoredEvent => ({ id: "e1", roundId: "r", playerId: "me", hole: 3, strokes: 5, ts: 10, kind: "score", source: "tap", editor: "me", ...o });

describe("invite codes", () => {
  it("@S01 reads a bare code, a spaced code and an invite link", () => {
    expect(parseInvite("abc234")).toBe("ABC234");
    expect(parseInvite(" ABC 234 ")).toBe("ABC234");
    expect(parseInvite("Join my round https://mycaddy-relay.onrender.com/join/ABC234")).toBe("ABC234");
  });

  it("@S01 refuses codes with confusable letters or the wrong length", () => {
    expect(parseInvite("ABC10O")).toBeNull();
    expect(parseInvite("ABC23")).toBeNull();
    expect(parseInvite("https://evil.example/join/<script>")).toBeNull();
  });

  it("@C5 the invite carries only the code and link", () => {
    const s: LobbyState = { ...IDLE, code: "ABC234", inviteUrl: "https://x/join/ABC234", myName: "Nahid" };
    expect(inviteText(s)).toBe("Join my MyCaddy round. Code ABC 234\nhttps://x/join/ABC234");
    expect(inviteText(IDLE)).toBeNull();
  });
});

describe("lobby state", () => {
  it("@S01 a player waits, then is let in", () => {
    let s: LobbyState = { ...IDLE, role: "player" };
    s = reduce(s, { t: "pending", playerId: "p2" });
    expect(s).toMatchObject({ phase: "waiting", myId: "p2" });
    s = reduce(s, { t: "approved", playerId: "p2" });
    expect(s.phase).toBe("in");
  });

  it("@S01 the organiser sees requests, approves one and keeps its device for a rebuild", () => {
    let s = reduce({ ...IDLE, role: "organiser" }, { t: "created", lobbyId: "L", code: "ABC234", inviteUrl: "https://x/join/ABC234", expiresAt: 99, organiserToken: "t" });
    s = reduce(s, { t: "pending", playerId: "p2", name: "Ayham", deviceId: "d2" });
    s = reduce(s, { t: "pending", playerId: "p3", name: "Ghazi", deviceId: "d3" });
    expect(s.requests.map((r) => r.playerId)).toEqual(["p2", "p3"]);
    s = approveLocal(s, "p2", true);
    s = approveLocal(s, "p3", false);
    expect(s.requests).toEqual([]);
    expect(s.devices).toEqual({ p2: "d2" });
  });

  it("@S01 three connection states come from the relay", () => {
    const s = reduce({ ...IDLE, phase: "in" }, { t: "state", players: [{ id: "p1", name: "A", state: "online" }, { id: "p2", name: "B", state: "away" }, { id: "p3", name: "C", state: "offline" }], lock: null });
    expect(s.members.map((m) => m.state)).toEqual(["online", "away", "offline"]);
  });

  it("@C6 the organiser's competition lock forces Competition mode", () => {
    const s = reduce({ ...IDLE, phase: "in" }, { t: "state", players: [], lock: "competition" });
    expect(lockedMode(s)).toBe("competition");
    expect(lockedMode({ ...s, lock: null })).toBeNull();
  });

  it("@S01 errors end or pause the lobby in plain words", () => {
    expect(reduce(IDLE, { t: "error", code: "CAP" })).toMatchObject({ phase: "failed" });
    expect(explain(reduce(IDLE, { t: "error", code: "CAP" }))).toMatch(/four players/);
    expect(reduce({ ...IDLE, phase: "waiting" }, { t: "error", code: "DENIED" }).phase).toBe("denied");
    expect(reduce({ ...IDLE, phase: "in" }, { t: "error", code: "EXPIRED" }).phase).toBe("expired");
    const paused = reduce({ ...IDLE, phase: "in", role: "player" }, { t: "error", code: "UNKNOWN_LOBBY" });
    expect(paused.phase).toBe("in");
    expect(explain({ ...paused, link: "online" })).toMatch(/organiser to reconnect/);
    expect(explain({ ...IDLE, phase: "in", link: "offline" })).toMatch(/saved here/);
    expect(reduce({ ...IDLE, phase: "in", role: "organiser" }, { t: "error", code: "DENIED" }).phase).toBe("failed");
  });

  it("@M09 nothing secret or live is saved", () => {
    const s: LobbyState = { ...IDLE, phase: "in", link: "online", requests: [{ playerId: "p2", name: "x", deviceId: "d" }], error: "RATE" };
    const kept = save(s);
    expect(Object.keys(kept)).not.toContain("requests");
    expect(JSON.stringify(kept)).not.toMatch(/token/i);
    expect(restore(kept).link).toBe("offline");
  });
});

describe("event mapping", () => {
  it("@S01 my score goes out under my lobby id and comes back as mine", () => {
    const out = toRelay(ev(), map, "player");
    expect(out).toMatchObject({ id: "e1", playerId: "p2", strokes: 5 });
    expect(fromRelay(out!, "r", map)).toMatchObject({ playerId: "me", source: "relay", editor: "p2" });
  });

  it("@S01 other players arrive under a lobby prefix", () => {
    const back = fromRelay({ id: "x", playerId: "p3", hole: 1, strokes: 4, ts: 1, kind: "score" }, "r", map);
    expect(back.playerId).toBe("lobby-p3");
    expect(toRelay({ ...back, source: "relay" }, map, "organiser")?.playerId).toBe("p3");
  });

  it("@S01 a player never sends someone else's score; the organiser may", () => {
    const theirs = ev({ playerId: "lobby-p3" });
    expect(toRelay(theirs, map, "player")).toBeNull();
    expect(toRelay(theirs, map, "organiser")).not.toBeNull();
  });

  it("@M03 not recorded, pick-ups and local guests stay on the phone", () => {
    expect(toRelay(ev({ strokes: null, kind: "not_recorded" }), map, "player")).toBeNull();
    expect(toRelay(ev({ kind: "pickup", strokes: 8 }), map, "player")).toBeNull();
    expect(toRelay(ev({ playerId: "guest-1" }), map, "organiser")).toBeNull();
  });

  it("@M03 a correction keeps what it replaces", () => {
    const c = toRelay(ev({ id: "c1", kind: "correction", supersedes: "e1", strokes: 4 }), map, "player");
    expect(c).toMatchObject({ kind: "correction", supersedes: "e1" });
  });

  it("@S01 the rebuild snapshot holds approved players and the newest 200 events", () => {
    const s: LobbyState = { ...IDLE, role: "organiser", phase: "in", myName: "Nahid", createdAt: 1, expiresAt: 2, devices: { p2: "d2" }, names: { p2: "Ayham" } };
    const many = Array.from({ length: 250 }, (_, i) => ({ id: `e${i}`, playerId: "p1", hole: 1, strokes: 4, ts: i, kind: "score" as const }));
    const snap = snapshot(s, many)!;
    expect(snap.players.map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(snap.events).toHaveLength(200);
    expect(snap.events[0]!.id).toBe("e50");
    expect(snapshot({ ...s, role: "player" }, [])).toBeNull();
  });
});
