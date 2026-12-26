// NHR - Nahid Hasan Rayan
// board.test.ts: open groups: the lobby board, asking to join, seats that become free, and what strangers must not be able to do
import { describe, expect, it } from "vitest";
import { Relay, ASK_MS, HOST_GONE_MS, LATE_MS, LISTED_PER_ADDRESS } from "../src/relay";
import { BOARD_PER_MINUTE, startRelay } from "../src/server";
import { publicName, RULES, type Listing, type ServerMsg } from "../../../contracts/src";

type C = ReturnType<typeof conn>;
let made = 0;
function conn(from?: string) {
  made++;
  const address = from ?? `10.0.${made >> 8}.${made & 255}`;
  const out: ServerMsg[] = [];
  return { id: `c${made}`, address, out, send: (m: ServerMsg) => void out.push(m), last: (t: string) => [...out].reverse().find((m) => m.t === t) as any };
}
const setup = () => {
  const t = { v: 50_000_000 };
  const relay = new Relay({ secret: "s", publicUrl: "http://x", now: () => t.v });
  return { relay, t };
};
const listing = (o: Partial<Listing> = {}): Listing => ({ course: "bukit-jalil", teeOff: null, size: 4, guests: 0, tag: "relaxed", ...o });
const group = (relay: Relay, name = "Nahid", l: Listing | null = listing(), address?: string) => {
  const org = conn(address);
  relay.handle(org, { t: "create", name, mode: "play", holes: 18, course: "bukit-jalil" });
  if (l) relay.handle(org, { t: "open", listing: l });
  return org;
};
const ask = (relay: Relay, ref: string, name: string, deviceId = name) => {
  const c = conn();
  relay.handle(c, { t: "ask", ref, name, deviceId });
  return c;
};
const letIn = (relay: Relay, org: C, c: C) => relay.handle(org, { t: "approve", playerId: c.last("pending").playerId, ok: true });
const ev = (id: string, playerId = "p1") => ({ id, playerId, hole: 1, strokes: 4, ts: 1, kind: "score" as const });

describe("the lobby board", () => {
  it("@S01 a rude name or an advert is never shown to strangers", () => {
    const { relay } = setup();
    group(relay, "WhatsApp 0123456");
    group(relay, "Sh1t shit");
    group(relay, "Aina 0123456789");
    expect(relay.board().open.map((e) => e.host).sort()).toEqual(["Aina", "Golfer", "Golfer"]);
  });

  it("@S01 a private group is counted but never named; an open one is shown with its places", () => {
    const { relay } = setup();
    group(relay, "Secret", null);
    group(relay, "Farid", listing({ guests: 1 }));
    const b = relay.board("bukit-jalil");
    expect([b.playing, b.ready, b.open.length]).toEqual([0, 2, 1]);
    expect(b.open[0]).toMatchObject({ host: "Farid", players: 2, spots: 2, here: true, tag: "relaxed" });
    expect(JSON.stringify(b)).not.toContain("Secret");
  });

  it("@S01 a group is playing once it has a score, and gone from the count when nobody was heard for a while", () => {
    const { relay, t } = setup();
    const org = group(relay);
    relay.handle(org, { t: "events", batch: [ev("e1")] });
    expect(relay.board()).toMatchObject({ playing: 1, ready: 0 });
    relay.close(org);
    t.v += 21 * 60_000;
    expect(relay.board()).toMatchObject({ playing: 0, ready: 0, open: [] });
  });

  it("@S01 the board gives no invite code, lobby id, token or device id", () => {
    const { relay } = setup();
    const org = group(relay);
    const a = ask(relay, relay.board().open[0]!.ref, "Ali", "device-of-ali");
    const text = JSON.stringify(relay.board());
    const c = org.last("created");
    for (const secret of [c.code, c.lobbyId, c.organiserToken, "device-of-ali", "Ali"]) expect(text).not.toContain(secret);
    expect(JSON.stringify(a.last("pending"))).not.toContain(c.code);
  });

  it("@S01 it shows soonest first, one course at a time, and never more than its limit", () => {
    const { relay, t } = setup();
    group(relay, "Later", listing({ teeOff: t.v + 3_600_000 }));
    group(relay, "Sooner", listing({ teeOff: t.v + 600_000 }));
    group(relay, "Elsewhere", listing({ course: "other" }));
    expect(relay.board("bukit-jalil").open.map((e) => e.host)).toEqual(["Sooner", "Later"]);
    for (let i = 0; i < RULES.maxListed + 5; i++) group(relay, `G${i}`);
    expect(relay.board().open).toHaveLength(RULES.maxListed);
  });

  it("@S01 a listing ends by itself: late, organiser gone, or taken off; and comes back with the organiser", () => {
    const { relay, t } = setup();
    const org = group(relay, "Nahid", listing({ teeOff: t.v + 600_000 }));
    relay.close(org);
    t.v += HOST_GONE_MS - 1000;
    expect(relay.board().open[0]).toMatchObject({ here: false });
    t.v += 2000;
    expect(relay.board().open).toHaveLength(0);
    const c = org.last("created");
    const back = conn();
    relay.handle(back, { t: "resume", lobbyId: c.lobbyId, code: c.code, organiserToken: c.organiserToken, snapshot: { mode: "play", holes: 18, lock: null, createdAt: t.v, expiresAt: c.expiresAt, players: [], events: [] } });
    expect(relay.board().open).toHaveLength(1);
    relay.handle(back, { t: "open", listing: null });
    expect([relay.board().open.length, back.last("listed").spots]).toEqual([0, 0]);
    relay.handle(back, { t: "open", listing: listing({ teeOff: t.v }) });
    t.v += LATE_MS + 1;
    relay.handle(back, { t: "ping" });
    expect(relay.board().open).toHaveLength(0);
    relay.sweep();
    expect(back.last("listed").spots).toBe(0);
  });
});

describe("asking to join", () => {
  it("@S01 the organiser decides, the code comes only with the yes, and places count down until the group is off the board", () => {
    const { relay } = setup();
    const org = group(relay, "Nahid", listing({ size: 3 }));
    const ref = relay.board().open[0]!.ref;
    const a = ask(relay, ref, "Ali"), b = ask(relay, ref, "Ben");
    expect(org.out.filter((m) => m.t === "pending")).toHaveLength(2);
    expect(relay.board().open[0]!.spots).toBe(2);
    letIn(relay, org, a);
    expect(a.last("approved").code).toBe(org.last("created").code);
    expect([relay.board().open[0]!.spots, org.last("listed").spots]).toEqual([1, 1]);
    letIn(relay, org, b);
    expect([relay.board().open.length, org.last("listed").spots]).toEqual([0, 0]);
    expect(ask(relay, ref, "Late").last("error").code).toBe("UNKNOWN_LOBBY");
  });

  it("@S01 a reference works only while the group is open, so an old one cannot be used to get in", () => {
    const { relay } = setup();
    const org = group(relay);
    const ref = relay.board().open[0]!.ref;
    relay.handle(org, { t: "open", listing: null });
    expect(ask(relay, ref, "Ali").last("error").code).toBe("UNKNOWN_LOBBY");
    expect(ask(relay, "ffffffffffff", "Ali").last("error").code).toBe("UNKNOWN_LOBBY");
  });

  it("@S01 people who only ask take no seat, so strangers cannot block a friend with the code", () => {
    const { relay } = setup();
    const org = group(relay);
    const ref = relay.board().open[0]!.ref;
    const crowd = Array.from({ length: RULES.maxPending + 2 }, (_, i) => ask(relay, ref, `X${i}`));
    expect(crowd.map((c) => c.last("error")?.code).filter(Boolean)).toEqual(["CAP", "CAP"]);
    for (const c of crowd.slice(0, 3)) relay.handle(org, { t: "approve", playerId: c.last("pending").playerId, ok: false });
    const friend = conn();
    relay.handle(friend, { t: "join", code: org.last("created").code, name: "Friend", deviceId: "f" });
    letIn(relay, org, friend);
    expect(friend.last("approved")).toBeTruthy();
  });

  it("@S01 four players is the most, also when the organiser says yes to a fifth", () => {
    const { relay } = setup();
    const org = group(relay);
    const ref = relay.board().open[0]!.ref;
    const l = ["A", "B", "C", "D"].map((n) => ask(relay, ref, n));
    l.forEach((c) => letIn(relay, org, c));
    expect([org.last("state").players.length, l[3]!.last("approved"), org.last("error").code]).toEqual([4, undefined, "CAP"]);
  });

  it("@S01 someone who asked and vanished is forgotten, and the organiser is told", () => {
    const { relay, t } = setup();
    const org = group(relay);
    const a = ask(relay, relay.board().open[0]!.ref, "Ali");
    relay.close(a);
    t.v += ASK_MS + 1;
    relay.sweep();
    expect(org.last("denied").playerId).toBe(a.last("pending").playerId);
  });

  it("@F3 an organiser who comes back is told again who is waiting, and gets the scores sent meanwhile", () => {
    const { relay, t } = setup();
    const org = group(relay);
    const ref = relay.board().open[0]!.ref;
    const a = ask(relay, ref, "Ali");
    letIn(relay, org, a);
    relay.close(org);
    ask(relay, ref, "Ben");
    relay.handle(a, { t: "events", batch: [ev("away", a.last("pending").playerId)] });
    const c = org.last("created"), back = conn();
    relay.handle(back, { t: "resume", lobbyId: c.lobbyId, code: c.code, organiserToken: c.organiserToken, snapshot: { mode: "play", holes: 18, lock: null, createdAt: t.v, expiresAt: c.expiresAt, players: [], events: [] } });
    expect([back.last("pending").name, back.last("events").batch.map((e: any) => e.id)]).toEqual(["Ben", ["away"]]);
  });
});

describe("leaving and removing", () => {
  it("@S01 leaving frees the seat at once, keeps the scores, and opens the place on the board again", () => {
    const { relay } = setup();
    const org = group(relay, "Nahid", listing({ size: 2 }));
    const ref = relay.board().open[0]!.ref;
    const a = ask(relay, ref, "Ali");
    letIn(relay, org, a);
    relay.handle(a, { t: "events", batch: [ev("a1", "p2")] });
    expect(relay.board().open).toHaveLength(0);
    relay.handle(a, { t: "leave" });
    expect([org.last("state").players.length, relay.eventCount(org.last("created").code), relay.board().open[0]!.spots]).toEqual([1, 1, 1]);
    const b = ask(relay, ref, "Ben");
    letIn(relay, org, b);
    expect(b.last("events").batch).toHaveLength(1);
  });

  it("@S01 a removed player is told, cannot come back, and cannot send any more", () => {
    const { relay } = setup();
    const org = group(relay);
    const ref = relay.board().open[0]!.ref;
    const a = ask(relay, ref, "Ali", "phone-a");
    letIn(relay, org, a);
    relay.handle(org, { t: "remove", playerId: "p2" });
    expect(a.last("denied").playerId).toBe("p2");
    relay.handle(a, { t: "events", batch: [ev("x", "p2")] });
    expect(a.last("error").code).toBe("UNKNOWN_LOBBY");
    expect(ask(relay, ref, "Ali again", "phone-a").last("error").code).toBe("DENIED");
  });

  it("@S01 only the organiser can open, remove or take the group off the board", () => {
    const { relay } = setup();
    const org = group(relay);
    const a = ask(relay, relay.board().open[0]!.ref, "Ali");
    letIn(relay, org, a);
    for (const m of [{ t: "open", listing: null }, { t: "remove", playerId: "p1" }] as const) {
      relay.handle(a, m);
      expect(a.last("error").code).toBe("DENIED");
    }
    relay.handle(org, { t: "remove", playerId: "p1" });
    expect(org.last("state").players).toHaveLength(2);
  });

  it("@S01 turned away twice, the same phone cannot keep asking", () => {
    const { relay } = setup();
    const org = group(relay);
    const ref = relay.board().open[0]!.ref;
    for (let i = 0; i < 2; i++) {
      const c = ask(relay, ref, "Ali", "phone-a");
      relay.handle(org, { t: "approve", playerId: c.last("pending").playerId, ok: false });
    }
    expect(ask(relay, ref, "Ali", "phone-a").last("error").code).toBe("DENIED");
  });

  it("@S01 the organiser may go: the others play on, and when the last one leaves everything is deleted", () => {
    const { relay } = setup();
    const org = group(relay);
    const a = ask(relay, relay.board().open[0]!.ref, "Ali");
    letIn(relay, org, a);
    relay.handle(org, { t: "leave" });
    expect([relay.board().open.length, a.last("state").players.map((p: any) => p.name)]).toEqual([0, ["Ali"]]);
    relay.handle(a, { t: "events", batch: [ev("a1", "p2")] });
    relay.handle(a, { t: "leave" });
    expect(relay.stats()).toMatchObject({ lobbies: 0, events: 0, connections: 0 });
  });
});

describe("abuse", () => {
  it("@R1 bad listings are refused, and one address cannot fill the board", () => {
    const { relay, t } = setup();
    const org = group(relay, "A", null);
    for (const l of [listing({ size: 2, guests: 2 }), listing({ teeOff: t.v + 13 * 3_600_000 }), listing({ teeOff: t.v - 3_600_000 })]) {
      relay.handle(org, { t: "open", listing: l });
      expect(org.last("error").code).toBe("BAD");
    }
    const same = Array.from({ length: LISTED_PER_ADDRESS + 1 }, (_, i) => { t.v += 30_000; return group(relay, `B${i}`, listing(), "7.7.7.7"); });
    expect(same.at(-1)!.last("error").code).toBe("RATE");
  });

  it("@R1 the name on the board carries no number, link or rude word, and ordinary names are left alone", () => {
    for (const x of ["Call 012-345 6789", "www.scam.com", "WhatsApp me", "f u c k", "babi", "123", "😀"]) expect(publicName(x), x).toMatch(/^(Golfer|Call -)$/);
    for (const x of ["Nahid Hasan Rayan", "Siti Haramaini", "Mei Ling", "O'Brien", "Suresh a/l Kumar", "José", "Dickson", "Anne-Marie", "王小明"]) expect(publicName(x).length, x).toBeGreaterThan(2);
    expect(publicName("Siti Haramaini")).toBe("Siti Haramaini");
  });

  it("@R1 the board over HTTP: counts and open groups, a limit for each address, and nothing kept by caches", async () => {
    const s = await startRelay({ secret: "s" });
    const url = `http://localhost:${s.port}/board?course=bukit-jalil`;
    const r = await fetch(url);
    expect([r.status, r.headers.get("cache-control"), await r.json()]).toEqual([200, "no-store", { playing: 0, ready: 0, open: [] }]);
    let last = 200;
    for (let i = 0; i < BOARD_PER_MINUTE; i++) last = (await fetch(url)).status;
    expect(last).toBe(429);
    expect((await fetch(`http://localhost:${s.port}/board/../health`)).status).toBe(200);
    await s.close();
  });
});
