// NHR - Nahid Hasan Rayan
// lobbyClient.ts: talks to the relay, reconnects on its own, and resends this phone's scores after every reconnect
import { parseServer, type ClientMsg, type Listing, type ScoreEvent } from "../../../contracts/src";
import { IDLE, approveLocal, isFull, reduce, restore, save, snapshot, type LobbyState, type Saved } from "./lobby";

// NHR: one websocket, as small as the client needs
export interface Socket {
  send(text: string): void;
  close(): void;
}
// NHR: socket events the client listens to
export interface SocketHandlers {
  open(): void;
  message(text: string): void;
  closed(): void;
}
// NHR: a keystore that fails (it happens after a restore or an update) must not stop a group: the value then lives until the app closes
export function sturdy(v: Vault): Vault {
  const kept = new Map<string, string>();
  return {
    async get(k) {
      if (kept.has(k)) return kept.get(k)!;
      try { return await v.get(k); } catch { return null; }
    },
    async set(k, value) {
      try { await v.set(k, value); kept.delete(k); } catch { kept.set(k, value); }
    },
    async del(k) {
      kept.delete(k);
      try { await v.del(k); } catch {}
    },
  };
}

// NHR: dial type; the real one wraps the phone's WebSocket, tests use the ws package
export type Dial = (url: string, h: SocketHandlers) => Socket;

// NHR: secrets kept in the keystore: the organiser token and this phone's device id
export interface Vault {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  del(key: string): Promise<void>;
}

// NHR: timers type, so tests can run fast
export interface Timers {
  set(fn: () => void, ms: number): unknown;
  clear(id: unknown): void;
}

// NHR: lobby deps type
export interface LobbyDeps {
  url: string;
  dial: Dial;
  vault: Vault;
  now(): number;
  random(): number;
  randomHex(bytes: number): string;
  timers?: Timers;
  backoffMs?: { first: number; max: number };
  pingMs?: number;
}

// NHR: what the app gives the client and gets back
export interface LobbyHooks {
  changed(s: LobbyState): void;
  received(batch: ScoreEvent[]): void;
  // NHR: every event this phone may send, read fresh at each reconnect
  mine(): ScoreEvent[];
  // NHR: every relayable event of the round, for the organiser's rebuild snapshot
  all(): ScoreEvent[];
}

const TOKEN = "mycaddy-lobby-token";
const DEVICE = "mycaddy-device-id";
const BATCH = 200;

type Intent = { kind: "none" } | { kind: "create" } | { kind: "join"; code: string } | { kind: "ask"; ref: string } | { kind: "resume" };

// NHR: lobby client
export class LobbyClient {
  private s: LobbyState = IDLE;
  private sock: Socket | null = null;
  private intent: Intent = { kind: "none" };
  private tries = 0;
  private retry: unknown = null;
  private ping: unknown = null;
  private timers: Timers;

  constructor(private d: LobbyDeps, private h: LobbyHooks) {
    this.timers = d.timers ?? { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>) };
  }

  get state(): LobbyState {
    return this.s;
  }

  private set(next: LobbyState) {
    this.s = next;
    this.h.changed(next);
  }

  // NHR: one random id per group, so a dropped phone gets its own place back, and two organisers cannot tell it is the same phone
  private async deviceId(group: string): Promise<string> {
    const [have, forGroup] = ((await this.d.vault.get(DEVICE)) ?? "").split("|");
    if (have && (forGroup === undefined || forGroup === group)) return have;
    const id = this.d.randomHex(16);
    await this.d.vault.set(DEVICE, `${id}|${group}`);
    return id;
  }

  // NHR: organiser opens a lobby
  async create(name: string, mode: "play" | "competition", holes: 9 | 18, course: string | null = null, listing: Listing | null = null) {
    this.stop();
    const t = this.d.now();
    this.set({ ...IDLE, role: "organiser", myName: name, mode, holes, createdAt: t, since: t, course, listing });
    this.intent = { kind: "create" };
    this.dialNow();
  }

  // NHR: player asks to join with a code
  async join(code: string, name: string) {
    this.stop();
    this.set({ ...IDLE, role: "player", myName: name, code, since: this.d.now() });
    this.intent = { kind: "join", code };
    this.dialNow();
  }

  // NHR: ask to join a group seen on the lobby board; its invite code comes only once the organiser says yes
  async ask(ref: string, name: string) {
    this.stop();
    this.set({ ...IDLE, role: "player", myName: name, ref, since: this.d.now() });
    this.intent = { kind: "ask", ref };
    this.dialNow();
  }

  // NHR: put the group on the lobby board, or take it off; sent again after every reconnect
  open(listing: Listing | null) {
    if (this.s.role !== "organiser") return;
    this.set({ ...this.s, listing, spots: listing ? this.s.spots : 0 });
    this.out({ t: "open", listing });
  }

  // NHR: take a player out of the group
  remove(playerId: string) {
    if (this.s.role !== "organiser" || playerId === this.s.myId) return;
    this.out({ t: "remove", playerId });
  }

  // NHR: carry on after the app was closed
  async resume(saved: Saved) {
    this.stop();
    const s = restore(saved);
    if (s.expiresAt !== null && this.d.now() >= s.expiresAt) return this.set({ ...s, phase: "expired" });
    this.set(s);
    if (s.role === "organiser" && s.lobbyId && (await this.d.vault.get(TOKEN))) this.intent = { kind: "resume" };
    else if (s.role === "player" && s.code) this.intent = { kind: "join", code: s.code };
    else if (s.role === "player" && s.ref) this.intent = { kind: "ask", ref: s.ref };
    else return;
    this.dialNow();
  }

  saved(): Saved | null {
    return this.s.phase === "in" || this.s.phase === "waiting" ? save(this.s) : null;
  }

  // NHR: organiser lets a player in or turns them away
  approve(playerId: string, ok: boolean) {
    if (this.s.role !== "organiser" || (ok && isFull(this.s))) return;
    this.set(approveLocal(this.s, playerId, ok));
    this.out({ t: "approve", playerId, ok });
  }

  // NHR: organiser turns the competition lock on or off
  lock(on: boolean) {
    if (this.s.role !== "organiser") return;
    this.out({ t: "lock", mode: on ? "competition" : null });
  }

  // NHR: new scores go out now if the link is up; otherwise the next reconnect sends them
  push(batch: ScoreEvent[]) {
    if (this.s.phase !== "in" || this.s.link !== "online") return;
    for (let i = 0; i < batch.length; i += BATCH) this.out({ t: "events", batch: batch.slice(i, i + BATCH) });
  }

  // NHR: leave the lobby; scores stay on the phone
  async leave() {
    // NHR: said before hanging up, so the seat is free at once
    this.out({ t: "leave" });
    this.stop();
    await this.d.vault.del(TOKEN);
    this.set(IDLE);
  }

  private stop() {
    this.intent = { kind: "none" };
    if (this.retry !== null) this.timers.clear(this.retry);
    if (this.ping !== null) this.timers.clear(this.ping);
    this.retry = this.ping = null;
    const s = this.sock;
    this.sock = null;
    s?.close();
    this.tries = 0;
  }

  private out(m: ClientMsg) {
    if (this.sock && this.s.link === "online") this.sock.send(JSON.stringify(m));
  }

  private dialNow() {
    if (this.intent.kind === "none") return;
    this.set({ ...this.s, link: "connecting" });
    let mine: Socket | null = null;
    const isMine = () => this.sock === mine && mine !== null;
    mine = this.d.dial(this.d.url, {
      open: () => {
        if (!isMine()) return;
        this.tries = 0;
        this.set({ ...this.s, link: "online" });
        void this.hello();
        this.keepAlive();
      },
      message: (text) => {
        if (isMine()) void this.onMessage(text);
      },
      closed: () => {
        if (!isMine()) return;
        this.sock = null;
        if (this.ping !== null) this.timers.clear(this.ping);
        this.ping = null;
        this.set({ ...this.s, link: "offline" });
        this.later();
      },
    });
    this.sock = mine;
  }

  // NHR: wait longer after each failed try, with jitter so four phones do not reconnect at the same moment
  private later() {
    if (this.intent.kind === "none" || this.retry !== null) return;
    const { first, max } = this.d.backoffMs ?? { first: 1000, max: 30_000 };
    const wait = Math.min(max, first * 2 ** this.tries) * (0.5 + this.d.random() / 2);
    this.tries++;
    this.retry = this.timers.set(() => {
      this.retry = null;
      this.dialNow();
    }, wait);
  }

  private keepAlive() {
    const every = this.d.pingMs ?? 25_000;
    const tick = () => {
      this.out({ t: "ping" });
      this.ping = this.timers.set(tick, every);
    };
    this.ping = this.timers.set(tick, every);
  }

  private async hello() {
    const i = this.intent;
    if (i.kind === "create") return this.out({ t: "create", name: this.s.myName, mode: this.s.mode, holes: this.s.holes, ...(this.s.course ? { course: this.s.course } : {}) });
    if (i.kind === "join") return this.out({ t: "join", code: i.code, name: this.s.myName, deviceId: await this.deviceId(i.code) });
    if (i.kind === "ask") return this.out({ t: "ask", ref: i.ref, name: this.s.myName, deviceId: await this.deviceId(i.ref) });
    if (i.kind === "resume") {
      const token = await this.d.vault.get(TOKEN);
      const snap = snapshot(this.s, this.h.all());
      if (!token || !snap || !this.s.lobbyId || !this.s.code) return this.set({ ...this.s, phase: "failed", error: "DENIED" });
      this.out({ t: "resume", lobbyId: this.s.lobbyId, code: this.s.code, organiserToken: token, snapshot: snap });
      if (this.s.listing) this.out({ t: "open", listing: this.s.listing });
      this.resend();
    }
  }

  private resend() {
    this.push(this.h.mine());
  }

  private async onMessage(text: string) {
    const r = parseServer(text);
    if (!r.ok) return;
    const m = r.msg;
    if (m.t === "events") return this.h.received(m.batch);
    const before = this.s.phase;
    if (m.t === "created") {
      await this.d.vault.set(TOKEN, m.organiserToken);
      this.intent = { kind: "resume" };
    }
    if (m.t === "approved" && m.code && this.intent.kind === "ask") {
      const [id] = ((await this.d.vault.get(DEVICE)) ?? "").split("|");
      await this.d.vault.set(DEVICE, `${id}|${m.code}`);
      this.intent = { kind: "join", code: m.code };
    }
    this.set(reduce(this.s, m));
    const now = this.s.phase;
    // NHR: once inside, send everything this phone holds; the relay drops repeats by id
    if (m.t === "created" && this.s.listing) this.out({ t: "open", listing: this.s.listing });
    if (m.t === "created" || (m.t === "approved" && m.playerId === this.s.myId && before !== "denied")) this.resend();
    // NHR: these end the lobby for this phone, so stop dialling
    if (now === "denied" || now === "expired" || now === "failed") {
      const s = this.s;
      this.stop();
      this.set({ ...s, link: "offline" });
    }
    // NHR: a relay that has not been rebuilt yet; drop the link and try again after a pause
    if (m.t === "error" && m.code === "UNKNOWN_LOBBY" && this.s.role === "player" && this.intent.kind !== "none") this.sock?.close();
  }
}
