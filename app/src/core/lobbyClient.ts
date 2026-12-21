// NHR - Nahid Hasan Rayan
// lobbyClient.ts: talks to the relay, reconnects on its own, and resends this phone's scores after every reconnect
import { parseServer, type ClientMsg, type ScoreEvent } from "../../../contracts/src";
import { IDLE, approveLocal, reduce, restore, save, snapshot, type LobbyState, type Saved } from "./lobby";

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

type Intent = { kind: "none" } | { kind: "create" } | { kind: "join"; code: string } | { kind: "resume" };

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

  // NHR: one random device id per install, so a dropped phone gets its own place back
  private async deviceId(): Promise<string> {
    const have = await this.d.vault.get(DEVICE);
    if (have) return have;
    const id = this.d.randomHex(16);
    await this.d.vault.set(DEVICE, id);
    return id;
  }

  // NHR: organiser opens a lobby
  async create(name: string, mode: "play" | "competition", holes: 9 | 18) {
    this.stop();
    this.set({ ...IDLE, role: "organiser", myName: name, mode, holes, createdAt: this.d.now() });
    this.intent = { kind: "create" };
    this.dialNow();
  }

  // NHR: player asks to join with a code
  async join(code: string, name: string) {
    this.stop();
    this.set({ ...IDLE, role: "player", myName: name, code });
    this.intent = { kind: "join", code };
    this.dialNow();
  }

  // NHR: carry on after the app was closed
  async resume(saved: Saved) {
    this.stop();
    const s = restore(saved);
    if (s.expiresAt !== null && this.d.now() >= s.expiresAt) return this.set({ ...s, phase: "expired" });
    this.set(s);
    if (s.role === "organiser" && s.lobbyId && (await this.d.vault.get(TOKEN))) this.intent = { kind: "resume" };
    else if (s.role === "player" && s.code) this.intent = { kind: "join", code: s.code };
    else return;
    this.dialNow();
  }

  saved(): Saved | null {
    return this.s.phase === "in" || this.s.phase === "waiting" ? save(this.s) : null;
  }

  // NHR: organiser lets a player in or turns them away
  approve(playerId: string, ok: boolean) {
    if (this.s.role !== "organiser") return;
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
    if (i.kind === "create") return this.out({ t: "create", name: this.s.myName, mode: this.s.mode, holes: this.s.holes });
    if (i.kind === "join") return this.out({ t: "join", code: i.code, name: this.s.myName, deviceId: await this.deviceId() });
    if (i.kind === "resume") {
      const token = await this.d.vault.get(TOKEN);
      const snap = snapshot(this.s, this.h.all());
      if (!token || !snap || !this.s.lobbyId || !this.s.code) return this.set({ ...this.s, phase: "failed", error: "DENIED" });
      this.out({ t: "resume", lobbyId: this.s.lobbyId, code: this.s.code, organiserToken: token, snapshot: snap });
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
    this.set(reduce(this.s, m));
    const now = this.s.phase;
    // NHR: once inside, send everything this phone holds; the relay drops repeats by id
    if (m.t === "created" || (m.t === "approved" && m.playerId === this.s.myId && before !== "denied")) this.resend();
    // NHR: these end the lobby for this phone, so stop dialling
    if (now === "denied" || now === "expired" || now === "failed") {
      const s = this.s;
      this.stop();
      this.set({ ...s, link: "offline" });
    }
    // NHR: a relay that has not been rebuilt yet; drop the link and try again after a pause
    if (m.t === "error" && m.code === "UNKNOWN_LOBBY" && this.s.role === "player" && this.intent.kind === "join") this.sock?.close();
  }
}
