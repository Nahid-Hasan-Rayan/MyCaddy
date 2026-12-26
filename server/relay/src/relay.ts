// NHR - Nahid Hasan Rayan
// relay.ts: in-memory lobby logic for the relay, no sockets, no logging of names or scores
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { RULES, publicName, type Board, type BoardEntry, type ClientMsg, type ServerMsg, type ScoreEvent, type ErrorCode, type Listing } from "../../../contracts/src";

// NHR: conn type
export interface Conn {
  id: string;
  address: string;
  send(msg: ServerMsg): void;
}

interface Player {
  id: string;
  name: string;
  deviceId: string;
  approved: boolean;
  // NHR: gone for good; the seat is free, and the scores already sent stay on the card
  left?: boolean;
  conn: Conn | null;
  lastSeen: number;
}

interface Lobby {
  id: string;
  ref: string;
  code: string;
  course: string | null;
  listing: (Listing & { at: number }) | null;
  // NHR: devices the organiser took out, and how often each was turned away
  blocked: Set<string>;
  refused: Map<string, number>;
  mode: "play" | "competition";
  holes: 9 | 18;
  lock: "competition" | null;
  createdAt: number;
  expiresAt: number;
  nextPlayer: number;
  players: Map<string, Player>;
  events: Map<string, ScoreEvent>;
  lastState: string;
}

// NHR: relay options type
export interface RelayOptions {
  secret: string;
  publicUrl: string;
  now?: () => number;
}

const HOUR = 3_600_000;
// NHR: away ms
export const AWAY_MS = 60_000;
// NHR: max events
export const MAX_EVENTS = 2000;
// NHR: max lobbies
export const MAX_LOBBIES = 1000;
// NHR: whole-relay event cap, keeps memory far below the 512 MB free instance (about 75 MB)
export const MAX_TOTAL_EVENTS = 400_000;
// NHR: creates per minute
export const CREATES_PER_MINUTE = 5;

// NHR: a group counts as active this long after its last phone was heard
export const ACTIVE_MS = 20 * 60_000;
// NHR: a listing hides when the organiser has been out of reach this long, so nobody waits for an answer that will not come
export const HOST_GONE_MS = 15 * 60_000;
// NHR: a listing ends this long after tee-off, or after an hour when it said now
export const LATE_MS = 30 * 60_000;
const NOW_MS = 60 * 60_000;
// NHR: open groups from one address; a clubhouse shares one address, so this is not one
export const LISTED_PER_ADDRESS = 5;
// NHR: someone who asked and then vanished is forgotten after this
export const ASK_MS = 10 * 60_000;

// NHR: relay
export class Relay {
  private lobbies = new Map<string, Lobby>();
  private totalEvents = 0;
  private byCode = new Map<string, Lobby>();
  private byRef = new Map<string, Lobby>();
  private bound = new Map<string, { lobby: Lobby; player: Player }>();
  private joinLog = new Map<string, number[]>();
  private createLog = new Map<string, number[]>();
  private counters = { rateLimited: 0, badMessages: 0, capped: 0, denied: 0 };
  private now: () => number;

  constructor(private opt: RelayOptions) {
    this.now = opt.now ?? Date.now;
  }

  stats() {
    return { lobbies: this.lobbies.size, listed: [...this.lobbies.values()].filter((l) => this.spots(l) > 0).length, connections: this.bound.size, events: this.totalEvents, ...this.counters };
  }

  isBound(connId: string): boolean {
    return this.bound.has(connId);
  }

  private limited(log: Map<string, number[]>, key: string, max: number): boolean {
    const t = this.now();
    const recent = (log.get(key) ?? []).filter((x) => t - x < 60_000);
    const hit = recent.length >= max;
    if (!hit) recent.push(t);
    log.set(key, recent);
    return hit;
  }

  eventCount(code: string): number {
    return this.byCode.get(code)?.events.size ?? 0;
  }

  private token(lobbyId: string): string {
    return createHmac("sha256", this.opt.secret).update(lobbyId).digest("hex");
  }

  private tokenOk(lobbyId: string, given: string): boolean {
    const a = Buffer.from(this.token(lobbyId));
    const b = Buffer.from(given);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  // NHR: the name a lobby has on the board: made from its id, so it is the same after a restart, and says nothing about the code
  private refOf(lobbyId: string): string {
    return createHmac("sha256", this.opt.secret).update(`ref:${lobbyId}`).digest("hex").slice(0, 12);
  }

  private seated(l: Lobby): Player[] {
    return [...l.players.values()].filter((p) => p.approved && !p.left);
  }

  // NHR: places still to fill; 0 when the group is not on the board, is full, is late, or its organiser is gone
  private spots(l: Lobby): number {
    const g = l.listing;
    const org = l.players.get(RULES.organiserId);
    if (!g || !org || org.left || this.expired(l)) return 0;
    const t = this.now();
    if (t > (g.teeOff === null ? g.at + NOW_MS : g.teeOff + LATE_MS)) return 0;
    if (!org.conn && t - org.lastSeen > HOST_GONE_MS) return 0;
    return Math.max(0, g.size - g.guests - this.seated(l).length);
  }

  private tellSpots(l: Lobby) {
    if (l.listing) l.players.get(RULES.organiserId)?.conn?.send({ t: "listed", spots: this.spots(l) });
  }

  // NHR: the lobby board; counts for everyone, and names only for groups that chose to be on it
  board(course?: string): Board {
    const t = this.now();
    let playing = 0, ready = 0;
    const open: BoardEntry[] = [];
    for (const l of this.lobbies.values()) {
      if (this.expired(l) || (course && l.course && l.course !== course)) continue;
      const seated = this.seated(l);
      if (!seated.some((p) => p.conn || t - p.lastSeen < ACTIVE_MS)) continue;
      if (l.events.size) playing++;
      else ready++;
      const spots = this.spots(l);
      if (!spots || (course && l.listing!.course !== course)) continue;
      const g = l.listing!, org = l.players.get(RULES.organiserId)!;
      open.push({ ref: l.ref, host: publicName(org.name), course: g.course, teeOff: g.teeOff, holes: l.holes, mode: l.lock ?? l.mode, tag: g.tag, players: Math.min(4, seated.length + g.guests), spots, here: !!org.conn });
    }
    // NHR: soonest first, and a group whose organiser can answer before one who cannot
    open.sort((a, b) => Number(b.here) - Number(a.here) || (a.teeOff ?? 0) - (b.teeOff ?? 0));
    return { playing, ready, open: open.slice(0, RULES.maxListed) };
  }

  private fail(conn: Conn, code: ErrorCode) {
    if (code === "RATE") this.counters.rateLimited++;
    else if (code === "BAD") this.counters.badMessages++;
    else if (code === "CAP") this.counters.capped++;
    else if (code === "DENIED") this.counters.denied++;
    conn.send({ t: "error", code });
  }

  private newCode(): string {
    for (;;) {
      let c = "";
      for (let i = 0; i < RULES.codeLength; i++) c += RULES.codeAlphabet[randomInt(RULES.codeAlphabet.length)];
      if (!this.byCode.has(c)) return c;
    }
  }

  private expired(l: Lobby) {
    return this.now() >= l.expiresAt;
  }

  private attach(conn: Conn, lobby: Lobby, player: Player) {
    const prev = this.bound.get(conn.id);
    if (prev && prev.player !== player) prev.player.conn = null;
    if (player.conn && player.conn.id !== conn.id) this.bound.delete(player.conn.id);
    this.bound.set(conn.id, { lobby, player });
    player.conn = conn;
    player.lastSeen = this.now();
  }

  private pstate(p: Player): "online" | "offline" | "away" {
    if (!p.conn) return "offline";
    return this.now() - p.lastSeen > AWAY_MS ? "away" : "online";
  }

  private stateMsg(l: Lobby): ServerMsg {
    const players = [...l.players.values()].filter((p) => p.approved && !p.left).map((p) => ({ id: p.id, name: p.name, state: this.pstate(p) }));
    return { t: "state", players, lock: l.lock };
  }

  private broadcastState(l: Lobby) {
    const msg = this.stateMsg(l);
    l.lastState = JSON.stringify(msg);
    for (const p of l.players.values()) if (p.approved && !p.left && p.conn) p.conn.send(msg);
    this.tellSpots(l);
  }

  handle(conn: Conn, msg: ClientMsg) {
    switch (msg.t) {
      case "create": return this.create(conn, msg);
      case "resume": return this.resume(conn, msg);
      case "join": return this.join(conn, msg);
      case "approve": return this.approve(conn, msg);
      case "events": return this.events(conn, msg);
      case "lock": return this.lock(conn, msg);
      case "open": return this.open(conn, msg);
      case "ask": return this.ask(conn, msg);
      case "leave": return this.leave(conn);
      case "remove": return this.remove(conn, msg);
      case "ping": {
        const b = this.bound.get(conn.id);
        if (b) b.player.lastSeen = this.now();
        return;
      }
    }
  }

  private create(conn: Conn, msg: Extract<ClientMsg, { t: "create" }>) {
    if (this.limited(this.createLog, conn.address, CREATES_PER_MINUTE)) return this.fail(conn, "RATE");
    if (this.lobbies.size >= MAX_LOBBIES) return this.fail(conn, "CAP");
    const t = this.now();
    const id = randomBytes(6).toString("hex");
    const lobby: Lobby = {
      id,
      ref: this.refOf(id),
      course: msg.course ?? null,
      listing: null,
      blocked: new Set(),
      refused: new Map(),
      code: this.newCode(),
      mode: msg.mode,
      holes: msg.holes,
      lock: null,
      createdAt: t,
      expiresAt: t + RULES.expiryHours * HOUR,
      nextPlayer: 2,
      players: new Map(),
      events: new Map(),
      lastState: "",
    };
    const org: Player = { id: RULES.organiserId, name: msg.name, deviceId: `org:${randomBytes(8).toString("hex")}`, approved: true, conn: null, lastSeen: t };
    lobby.players.set(org.id, org);
    this.lobbies.set(lobby.id, lobby);
    this.byCode.set(lobby.code, lobby);
    this.byRef.set(lobby.ref, lobby);
    this.attach(conn, lobby, org);
    conn.send({
      t: "created",
      lobbyId: lobby.id,
      code: lobby.code,
      inviteUrl: `${this.opt.publicUrl}/join/${lobby.code}`,
      expiresAt: lobby.expiresAt,
      organiserToken: this.token(lobby.id),
    });
    this.broadcastState(lobby);
  }

  private resume(conn: Conn, msg: Extract<ClientMsg, { t: "resume" }>) {
    if (!this.tokenOk(msg.lobbyId, msg.organiserToken)) return this.fail(conn, "DENIED");
    const t = this.now();
    let lobby = this.lobbies.get(msg.lobbyId);
    if (!lobby) {
      const s = msg.snapshot;
      if (s.expiresAt <= t) return this.fail(conn, "EXPIRED");
      const ids = new Set(s.players.map((p) => p.id));
      const devices = new Set(s.players.map((p) => p.deviceId));
      const valid = ids.size === s.players.length && devices.size === s.players.length && s.players.every((p) => /^p\d+$/.test(p.id)) && ids.has(RULES.organiserId);
      if (this.byCode.has(msg.code) || !valid) return this.fail(conn, "BAD");
      if (this.lobbies.size >= MAX_LOBBIES) return this.fail(conn, "CAP");
      const createdAt = Math.min(s.createdAt, t);
      lobby = {
        id: msg.lobbyId,
        ref: this.refOf(msg.lobbyId),
        course: s.course ?? null,
        listing: null,
        blocked: new Set(),
        refused: new Map(),
        code: msg.code,
        mode: s.mode,
        holes: s.holes,
        lock: s.lock,
        createdAt,
        expiresAt: Math.min(s.expiresAt, createdAt + RULES.expiryHours * HOUR),
        nextPlayer: 2,
        players: new Map(),
        events: new Map(),
        lastState: "",
      };
      for (const p of s.players) {
        const device = p.id === RULES.organiserId ? `org:${randomBytes(8).toString("hex")}` : p.deviceId;
        lobby.players.set(p.id, { id: p.id, name: p.name, deviceId: device, approved: p.approved, conn: null, lastSeen: t });
        const n = /^p(\d+)$/.exec(p.id);
        if (n) lobby.nextPlayer = Math.max(lobby.nextPlayer, Number(n[1]) + 1);
      }
      this.lobbies.set(lobby.id, lobby);
      this.byCode.set(lobby.code, lobby);
      this.byRef.set(lobby.ref, lobby);
    } else if (lobby.code !== msg.code) return this.fail(conn, "BAD");
    if (this.expired(lobby)) return this.fail(conn, "EXPIRED");
    this.addEvents(lobby, msg.snapshot.events.filter((e) => lobby!.players.get(e.playerId)?.approved));
    const org = lobby.players.get(RULES.organiserId)!;
    // NHR: scores the group sent while the organiser was away
    const had = new Set(msg.snapshot.events.map((e) => e.id));
    const missed = [...lobby.events.values()].filter((e) => !had.has(e.id));
    this.attach(conn, lobby, org);
    for (let i = 0; i < missed.length; i += RULES.maxBatch) conn.send({ t: "events", batch: missed.slice(i, i + RULES.maxBatch) });
    this.broadcastState(lobby);
    // NHR: anyone still waiting is announced again; the organiser's app may have been closed since they asked
    for (const p of lobby.players.values()) if (!p.approved) conn.send({ t: "pending", playerId: p.id, name: p.name, deviceId: p.deviceId });
  }

  private join(conn: Conn, msg: Extract<ClientMsg, { t: "join" }>) {
    if (this.limited(this.joinLog, conn.address, RULES.joinAttemptsPerMinute)) return this.fail(conn, "RATE");
    this.enter(conn, this.byCode.get(msg.code), msg, false);
  }

  // NHR: asking from the board; only while the group is on it, and the organiser still decides
  private ask(conn: Conn, msg: Extract<ClientMsg, { t: "ask" }>) {
    if (this.limited(this.joinLog, conn.address, RULES.joinAttemptsPerMinute)) return this.fail(conn, "RATE");
    this.enter(conn, this.byRef.get(msg.ref), msg, true);
  }

  private sendAll(conn: Conn, lobby: Lobby) {
    const all = [...lobby.events.values()];
    for (let i = 0; i < all.length; i += RULES.maxBatch) conn.send({ t: "events", batch: all.slice(i, i + RULES.maxBatch) });
  }

  private enter(conn: Conn, lobby: Lobby | undefined, msg: { name: string; deviceId: string }, fromBoard: boolean) {
    const t = this.now();
    if (!lobby) return this.fail(conn, "UNKNOWN_LOBBY");
    if (this.expired(lobby)) return this.fail(conn, "EXPIRED");
    if (lobby.blocked.has(msg.deviceId)) return this.fail(conn, "DENIED");
    const org = lobby.players.get(RULES.organiserId)!;
    let p = [...lobby.players.values()].find((x) => x.id !== RULES.organiserId && x.deviceId === msg.deviceId);
    if (p) {
      if (p.left && this.seated(lobby).length >= RULES.maxPlayers) return this.fail(conn, "CAP");
      p.left = false;
      this.attach(conn, lobby, p);
      if (p.approved) {
        conn.send({ t: "approved", playerId: p.id, code: lobby.code });
        this.sendAll(conn, lobby);
        this.broadcastState(lobby);
      } else {
        conn.send({ t: "pending", playerId: p.id });
        org.conn?.send({ t: "pending", playerId: p.id, name: p.name, deviceId: p.deviceId });
      }
      return;
    }
    if (fromBoard && !this.spots(lobby)) return this.fail(conn, "UNKNOWN_LOBBY");
    if (this.seated(lobby).length >= RULES.maxPlayers) return this.fail(conn, "CAP");
    if ([...lobby.players.values()].filter((x) => !x.approved).length >= RULES.maxPending) return this.fail(conn, "CAP");
    p = { id: `p${lobby.nextPlayer++}`, name: msg.name, deviceId: msg.deviceId, approved: false, conn: null, lastSeen: t };
    lobby.players.set(p.id, p);
    this.attach(conn, lobby, p);
    conn.send({ t: "pending", playerId: p.id });
    org.conn?.send({ t: "pending", playerId: p.id, name: p.name, deviceId: p.deviceId });
  }

  private organiser(conn: Conn) {
    const b = this.bound.get(conn.id);
    if (!b) {
      this.fail(conn, "UNKNOWN_LOBBY");
      return null;
    }
    if (b.player.id !== RULES.organiserId) {
      this.fail(conn, "DENIED");
      return null;
    }
    return b.lobby;
  }

  private approve(conn: Conn, msg: Extract<ClientMsg, { t: "approve" }>) {
    const lobby = this.organiser(conn);
    if (!lobby) return;
    const target = lobby.players.get(msg.playerId);
    if (!target || target.approved) return;
    if (msg.ok) {
      if (this.seated(lobby).length >= RULES.maxPlayers) return this.fail(conn, "CAP");
      target.approved = true;
      if (target.conn) {
        target.conn.send({ t: "approved", playerId: target.id, code: lobby.code });
        this.sendAll(target.conn, lobby);
      }
    } else {
      // NHR: turned away twice, the same phone cannot keep asking
      const n = (lobby.refused.get(target.deviceId) ?? 0) + 1;
      lobby.refused.set(target.deviceId, n);
      if (n >= 2) lobby.blocked.add(target.deviceId);
      target.conn?.send({ t: "denied", playerId: target.id });
      if (target.conn) this.bound.delete(target.conn.id);
      lobby.players.delete(target.id);
    }
    this.broadcastState(lobby);
  }

  private addEvents(lobby: Lobby, batch: ScoreEvent[]): ScoreEvent[] | "CAP" {
    const fresh: ScoreEvent[] = [];
    for (const e of batch) {
      if (lobby.events.has(e.id)) continue;
      if (lobby.events.size >= MAX_EVENTS || this.totalEvents >= MAX_TOTAL_EVENTS) return "CAP";
      lobby.events.set(e.id, e);
      this.totalEvents++;
      fresh.push(e);
    }
    return fresh;
  }

  private events(conn: Conn, msg: Extract<ClientMsg, { t: "events" }>) {
    const b = this.bound.get(conn.id);
    if (!b) return this.fail(conn, "UNKNOWN_LOBBY");
    if (!b.player.approved) return this.fail(conn, "DENIED");
    if (this.expired(b.lobby)) return this.fail(conn, "EXPIRED");
    b.player.lastSeen = this.now();
    // NHR: a player may only send their own scores; the organiser keeps the group card and may send anyone's
    const mayWrite = (id: string) => b.player.id === RULES.organiserId || id === b.player.id;
    const known = msg.batch.filter((e) => b.lobby.players.get(e.playerId)?.approved && mayWrite(e.playerId));
    if (known.length < msg.batch.length) this.fail(conn, "BAD");
    const fresh = this.addEvents(b.lobby, known);
    if (fresh === "CAP") return this.fail(conn, "CAP");
    if (!fresh.length) return;
    for (const p of b.lobby.players.values()) if (p.approved && p.conn && p !== b.player) p.conn.send({ t: "events", batch: fresh });
  }

  private lock(conn: Conn, msg: Extract<ClientMsg, { t: "lock" }>) {
    const lobby = this.organiser(conn);
    if (!lobby) return;
    lobby.lock = msg.mode;
    this.broadcastState(lobby);
  }

  private open(conn: Conn, msg: Extract<ClientMsg, { t: "open" }>) {
    const lobby = this.organiser(conn);
    if (!lobby) return;
    if (!msg.listing) {
      lobby.listing = null;
      return conn.send({ t: "listed", spots: 0 });
    }
    const t = this.now();
    const g = msg.listing;
    if (g.guests >= g.size || (g.teeOff !== null && (g.teeOff < t - LATE_MS || g.teeOff > lobby.expiresAt))) return this.fail(conn, "BAD");
    const same = [...this.lobbies.values()].filter((l) => l !== lobby && this.spots(l) && l.players.get(RULES.organiserId)?.conn?.address === conn.address).length;
    if (same >= LISTED_PER_ADDRESS) return this.fail(conn, "RATE");
    lobby.course ??= g.course;
    lobby.listing = { ...g, at: t };
    this.tellSpots(lobby);
  }

  // NHR: leaving frees the seat at once; when the last one has gone, everything about the group is deleted
  private leave(conn: Conn) {
    const b = this.bound.get(conn.id);
    if (!b) return;
    const { lobby, player } = b;
    this.bound.delete(conn.id);
    player.conn = null;
    if (!player.approved) {
      lobby.players.delete(player.id);
      lobby.players.get(RULES.organiserId)?.conn?.send({ t: "denied", playerId: player.id });
      return;
    }
    player.left = true;
    if (player.id === RULES.organiserId) lobby.listing = null;
    if (!this.seated(lobby).length) return this.drop(lobby);
    this.broadcastState(lobby);
  }

  // NHR: the organiser takes a player out; that phone cannot come back to this group
  private remove(conn: Conn, msg: Extract<ClientMsg, { t: "remove" }>) {
    const lobby = this.organiser(conn);
    const p = lobby?.players.get(msg.playerId);
    if (!lobby || !p || p.left || p.id === RULES.organiserId) return;
    lobby.blocked.add(p.deviceId);
    p.conn?.send({ t: "denied", playerId: p.id });
    if (p.conn) this.bound.delete(p.conn.id);
    p.conn = null;
    p.left = true;
    if (!p.approved) lobby.players.delete(p.id);
    this.broadcastState(lobby);
  }

  private drop(l: Lobby) {
    for (const p of l.players.values()) if (p.conn) this.bound.delete(p.conn.id);
    this.totalEvents -= l.events.size;
    this.lobbies.delete(l.id);
    this.byCode.delete(l.code);
    this.byRef.delete(l.ref);
  }

  close(conn: Conn) {
    const b = this.bound.get(conn.id);
    if (!b) return;
    this.bound.delete(conn.id);
    if (b.player.conn?.id === conn.id) (b.player.conn = null), (b.player.lastSeen = this.now());
    this.broadcastState(b.lobby);
  }

  sweep() {
    const t = this.now();
    for (const l of [...this.lobbies.values()]) {
      if (t >= l.createdAt + RULES.deleteAfterHours * HOUR) {
        this.drop(l);
        continue;
      }
      for (const p of [...l.players.values()]) {
        if (p.approved || p.conn || t - p.lastSeen < ASK_MS) continue;
        l.players.delete(p.id);
        l.players.get(RULES.organiserId)?.conn?.send({ t: "denied", playerId: p.id });
      }
      if (JSON.stringify(this.stateMsg(l)) !== l.lastState) this.broadcastState(l);
      // NHR: a listing that has run out is taken off, and the organiser is told
      if (l.listing && !this.spots(l) && this.seated(l).length + l.listing.guests < l.listing.size) {
        l.players.get(RULES.organiserId)?.conn?.send({ t: "listed", spots: 0 });
        if (t > (l.listing.teeOff === null ? l.listing.at + NOW_MS : l.listing.teeOff + LATE_MS)) l.listing = null;
      }
    }
    for (const logs of [this.joinLog, this.createLog]) for (const [a, log] of logs) if (!log.some((x) => t - x < 60_000)) logs.delete(a);
  }
}
