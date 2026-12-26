// NHR - Nahid Hasan Rayan
// lobby.e2e.test.ts: four simulated phones against the real relay, including a dropped phone and a relay restart
import { describe, it, expect, afterEach } from "vitest";
import { randomBytes } from "node:crypto";
import WebSocket from "ws";
import { startRelay } from "../../server/relay/src/server";
import { LobbyClient, type Dial, type Vault } from "../src/core/lobbyClient";
import { explain, fromRelay, toRelay, type LobbyState } from "../src/core/lobby";
import type { StoredEvent } from "../src/ports";
import type { Board, ScoreEvent } from "../../contracts/src";

const SECRET = "e2e-secret";
type Relay = Awaited<ReturnType<typeof startRelay>>;
const open: Relay[] = [];
const phones: Phone[] = [];

afterEach(async () => {
  for (const p of phones.splice(0)) await p.client.leave();
  for (const r of open.splice(0)) await r.close();
});

function memVault(): Vault {
  const m = new Map<string, string>();
  return { get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v), del: async (k) => void m.delete(k) };
}

// NHR: lets a test cut one phone's link as if it walked out of coverage
class Wire {
  sockets = new Set<WebSocket>();
  down = false;
  dial: Dial = (url, h) => {
    if (this.down) {
      const t = setTimeout(() => h.closed(), 5);
      return { send: () => undefined, close: () => clearTimeout(t) };
    }
    const ws = new WebSocket(url);
    this.sockets.add(ws);
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      this.sockets.delete(ws);
      h.closed();
    };
    ws.on("open", () => h.open());
    ws.on("message", (d) => h.message(d.toString()));
    ws.on("close", end);
    ws.on("error", end);
    return { send: (t) => ws.readyState === ws.OPEN && ws.send(t), close: () => ws.close() };
  };
  cut() {
    this.down = true;
    for (const ws of this.sockets) ws.terminate();
  }
}

// NHR: a phone with its own event store, as the app keeps it
class Phone {
  events = new Map<string, StoredEvent>();
  state!: LobbyState;
  wire = new Wire();
  client: LobbyClient;
  n = 0;
  drops = 0;
  constructor(public name: string, url: () => string) {
    this.client = new LobbyClient(
      { get url() { return url(); }, dial: (u, h) => this.wire.dial(u, h), vault: memVault(), now: Date.now, random: Math.random, randomHex: (b) => randomBytes(b).toString("hex"), backoffMs: { first: 30, max: 200 }, pingMs: 1000 },
      {
        changed: (s) => {
          if (this.state?.link === "online" && s.link === "offline") this.drops++;
          this.state = s;
        },
        received: (batch) => {
          for (const e of batch) {
            const local = fromRelay(e, "r", this.map());
            if (!this.events.has(local.id)) this.events.set(local.id, local);
          }
        },
        mine: () => this.relayable(),
        all: () => this.relayable(),
      }
    );
    this.state = this.client.state;
  }
  map() {
    return { meLocal: "me", meLobby: this.state.myId ?? "p0" };
  }
  relayable(): ScoreEvent[] {
    return [...this.events.values()].map((e) => toRelay(e, this.map(), this.state.role)).filter((e): e is ScoreEvent => e !== null);
  }
  score(hole: number, strokes: number) {
    const e: StoredEvent = { id: `${this.name}-${++this.n}`, roundId: "r", playerId: "me", hole, strokes, ts: Date.now(), kind: "score", source: "tap", editor: "me" };
    this.events.set(e.id, e);
    const out = toRelay(e, this.map(), this.state.role);
    if (out) this.client.push([out]);
  }
  ids() {
    return [...this.events.keys()].sort();
  }
}

async function until(ok: () => boolean, what: string | (() => string), ms = 8000) {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${typeof what === "string" ? what : what()}`);
    await new Promise((r) => setTimeout(r, 20));
  }
}

async function relay(port = 0) {
  const r = await startRelay({ port, secret: SECRET, bindTimeoutMs: 5000 });
  open.push(r);
  return r;
}

async function group(url: () => string, extra: string[]) {
  const org = new Phone("org", url);
  phones.push(org);
  await org.client.create("Nahid", "play", 18);
  await until(() => org.state.phase === "in" && !!org.state.code, "lobby created");
  const others: Phone[] = [];
  for (const name of extra) {
    const p = new Phone(name, url);
    phones.push(p);
    await p.client.join(org.state.code!, name);
    await until(() => org.state.requests.some((r) => r.name === name), `${name} request`);
    org.client.approve(org.state.requests.find((r) => r.name === name)!.playerId, true);
    await until(() => p.state.phase === "in", `${name} let in`);
    others.push(p);
  }
  await until(() => org.state.members.length === extra.length + 1, "everyone listed");
  return { org, others };
}

describe("lobby against the real relay", { timeout: 30_000 }, () => {
  it("@S01 four phones share one card and a fifth is refused", async () => {
    const r = await relay();
    const { org, others } = await group(() => r.url, ["Ayham", "Alfian", "Ghazi"]);
    const all = [org, ...others];
    all.forEach((p, i) => { p.score(1, 4 + i); p.score(2, 3 + i); });
    await until(() => all.every((p) => p.events.size === 8), "all eight scores on every phone");
    expect(new Set(all.map((p) => p.ids().join()))).toHaveLength(1);
    expect(others[0]!.events.get("Alfian-1")?.playerId).toBe("lobby-p3");

    const late = new Phone("late", () => r.url);
    phones.push(late);
    await late.client.join(org.state.code!, "Late");
    await until(() => late.state.phase === "failed", "fifth refused");
    expect(late.state.error).toBe("CAP");
  });

  it("@S01 the organiser can turn a player away", async () => {
    const r = await relay();
    const { org } = await group(() => r.url, []);
    const p = new Phone("x", () => r.url);
    phones.push(p);
    await p.client.join(org.state.code!, "Stranger");
    await until(() => org.state.requests.length === 1, "request");
    org.client.approve(org.state.requests[0]!.playerId, false);
    await until(() => p.state.phase === "denied", "turned away");
    expect(p.events.size).toBe(0);
  });

  it("@F3 a phone that drops out keeps scoring and catches up when it returns", async () => {
    const r = await relay();
    const { org, others } = await group(() => r.url, ["Ayham"]);
    const [a] = others as [Phone];
    org.score(1, 4);
    await until(() => a.events.size === 1, "first score");
    a.wire.cut();
    await until(() => a.drops > 0, "link lost");
    a.score(2, 5);
    a.score(3, 6);
    org.score(2, 4);
    await new Promise((r) => setTimeout(r, 150));
    expect(org.events.size).toBe(2);
    a.wire.down = false;
    await until(() => a.state.link === "online" && org.events.size === 4 && a.events.size === 4, () => `caught up ${JSON.stringify({ link: a.state.link, phase: a.state.phase, err: a.state.error, o: org.ids(), a: a.ids() })}`);
    expect(org.ids()).toEqual(a.ids());
  });

  it("@F3 a relay restart loses nothing: the organiser rebuilds and players rejoin", async () => {
    const first = await relay();
    const port = first.port;
    let url = first.url;
    const { org, others } = await group(() => url, ["Ayham", "Ghazi"]);
    const all = [org, ...others];
    all.forEach((p) => p.score(1, 4));
    await until(() => all.every((p) => p.events.size === 3), "before restart");

    await first.close();
    open.splice(open.indexOf(first), 1);
    await until(() => all.every((p) => p.drops > 0), "all links down");
    all.forEach((p) => p.score(2, 5));
    const second = await relay(port);
    url = second.url;

    await until(() => all.every((p) => p.state.link === "online" && p.events.size === 6), "everyone back with six scores", 15000);
    expect(new Set(all.map((p) => p.ids().join()))).toHaveLength(1);
    expect(second.relay.stats().lobbies).toBe(1);
  });

  it("@C6 the organiser's competition lock reaches every phone", async () => {
    const r = await relay();
    const { org, others } = await group(() => r.url, ["Ayham"]);
    org.client.lock(true);
    await until(() => others[0]!.state.lock === "competition", "lock on");
    org.client.lock(false);
    await until(() => others[0]!.state.lock === null, "lock off");
  });

  it("@S01 a player's client never sends another player's score", async () => {
    const r = await relay();
    const { org, others } = await group(() => r.url, ["Ayham", "Ghazi"]);
    const [a, g] = others as [Phone, Phone];
    a.events.set("forged", { id: "forged", roundId: "r", playerId: "lobby-p3", hole: 9, strokes: 1, ts: 1, kind: "score", source: "tap", editor: "me" });
    a.score(1, 4);
    await until(() => org.events.has("Ayham-1") && g.events.has("Ayham-1"), "real score arrives");
    expect(org.events.has("forged")).toBe(false);
    expect(g.events.has("forged")).toBe(false);
  });

  // NHR: put the group on the board and let in everyone who asks from there
  const openGroup = async (url: () => string, names: string[]) => {
    const org = new Phone("org", url);
    phones.push(org);
    await org.client.create("Nahid", "play", 18, "bukit-jalil", { course: "bukit-jalil", teeOff: null, size: 4, guests: 0, tag: "relaxed" });
    await until(() => org.state.spots === 3, "on the board");
    const board = async () => (await (await fetch(`${url().replace("ws:", "http:")}/board?course=bukit-jalil`)).json()) as Board;
    const others: Phone[] = [];
    for (const n of names) {
      const p = new Phone(n, url);
      phones.push(p);
      await p.client.ask((await board()).open[0]!.ref, n);
      await until(() => org.state.requests.some((r) => r.name === n), `${n} asks`);
      expect(p.state).toMatchObject({ phase: "waiting", code: null });
      org.client.approve(org.state.requests.find((r) => r.name === n)!.playerId, true);
      await until(() => p.state.phase === "in", `${n} in`);
      others.push(p);
    }
    return { org, others, board };
  };

  it("@S01 strangers join from the lobby board, share one card, and one who drops out gets the same place back", async () => {
    const r = await relay();
    const { org, others, board } = await openGroup(() => r.url, ["Ali", "Ben"]);
    const [ali, ben] = others as [Phone, Phone];
    expect((await board()).open[0]).toMatchObject({ host: "Nahid", players: 3, spots: 1 });
    expect(ali.state.code).toBe(org.state.code);
    [org, ali, ben].forEach((p) => p.score(1, 4));
    await until(() => [org, ali, ben].every((p) => p.events.size === 3), "three scores everywhere");
    expect((await board()).playing).toBe(1);
    ali.wire.cut();
    await until(() => ali.drops > 0, "link lost");
    ali.score(2, 5);
    ali.wire.down = false;
    await until(() => org.events.size === 4 && ali.state.link === "online", "caught up");
    expect(ali.state.myId).toBe("p2");
    expect(org.state.requests).toHaveLength(0);
  });

  it("@S01 leaving frees the place for the next golfer, and a removed one is told why", async () => {
    const r = await relay();
    const { org, others, board } = await openGroup(() => r.url, ["Ali", "Ben", "Cik"]);
    await until(() => org.state.spots === 0 && !!org.state.listing, "full, but still listed");
    expect((await board()).open).toHaveLength(0);
    await others[0]!.client.leave();
    await until(() => org.state.members.length === 3 && org.state.spots === 1, "a place is free");
    expect((await board()).open[0]!.spots).toBe(1);
    org.client.remove(others[1]!.state.myId!);
    await until(() => others[1]!.state.phase === "denied", "removed");
    expect(explain(others[1]!.state)).toMatch(/took you out/);
    expect(Object.keys(org.state.devices)).toEqual(["p4"]);
  });

  it("@F3 after a relay restart the open group is back on the board, and the removed player is not", async () => {
    const first = await relay();
    const port = first.port;
    let url = first.url;
    const { org, others, board } = await openGroup(() => url, ["Ali", "Ben"]);
    org.client.remove(others[0]!.state.myId!);
    await until(() => org.state.members.length === 2, "removed");
    await first.close();
    open.splice(open.indexOf(first), 1);
    await until(() => org.drops > 0, "down");
    const second = await relay(port);
    url = second.url;
    await until(() => org.state.link === "online" && org.state.spots === 2, "listed again", 15000);
    expect((await board()).open[0]).toMatchObject({ host: "Nahid", spots: 2 });
    await until(() => others[1]!.state.link === "online" && org.state.members.some((m) => m.name === "Ben" && m.state === "online"), "Ben is back", 15000);
    expect(org.state.members.map((m) => m.name).sort()).toEqual(["Ben", "Nahid"]);
  });

  it("@C5 two groups cannot tell that the same phone was in both", async () => {
    const r = await relay();
    const a = await openGroup(() => r.url, []);
    const b = new Phone("org2", () => r.url);
    phones.push(b);
    await b.client.create("Other", "play", 18);
    await until(() => !!b.state.code, "second group");
    const p = new Phone("Ali", () => r.url);
    phones.push(p);
    await p.client.join(a.org.state.code!, "Ali");
    await until(() => a.org.state.requests.length === 1, "asks the first");
    const one = a.org.state.requests[0]!.deviceId;
    await p.client.leave();
    await until(() => a.org.state.requests.length === 0, "the request is gone");
    await p.client.join(b.state.code!, "Ali");
    await until(() => b.state.requests.length === 1, "asks the second");
    expect(b.state.requests[0]!.deviceId).not.toBe(one);
  });
});
