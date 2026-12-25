// NHR - Nahid Hasan Rayan
// lobby.ts: lobby state, invite codes and the mapping between phone events and relay events; no sockets here
import { RULES, publicName, type BoardEntry, type Listing, type Tag, type ScoreEvent, type ServerMsg, type ErrorCode, type Snapshot } from "../../../contracts/src";
import type { StoredEvent } from "../ports";

// NHR: role type
export type Role = "organiser" | "player";
// NHR: link type, the connection as the golfer sees it
export type Link = "offline" | "connecting" | "online";
// NHR: phase type, where this phone stands in the lobby
export type Phase = "idle" | "waiting" | "in" | "denied" | "expired" | "failed";

// NHR: member type
export interface Member {
  id: string;
  name: string;
  state: "online" | "offline" | "away";
}
// NHR: join request waiting for the organiser
export interface Request {
  playerId: string;
  name: string;
  deviceId: string;
}

// NHR: lobby state type; holds nothing secret, so it can be saved and shown
export interface LobbyState {
  phase: Phase;
  role: Role;
  link: Link;
  lobbyId: string | null;
  code: string | null;
  inviteUrl: string | null;
  expiresAt: number | null;
  createdAt: number | null;
  myId: string | null;
  myName: string;
  mode: "play" | "competition";
  holes: 9 | 18;
  lock: "competition" | null;
  members: Member[];
  requests: Request[];
  devices: Record<string, string>;
  names: Record<string, string>;
  error: ErrorCode | null;
  // NHR: when this phone started or joined the group, to tell this round's group from the last one's
  since: number | null;
  course: string | null;
  // NHR: the group's name on the lobby board, for a golfer who asked from there
  ref: string | null;
  // NHR: what the organiser put on the board, and how many places the relay says are left
  listing: Listing | null;
  spots: number | null;
  // NHR: true when the organiser took this player out after letting them in
  removed: boolean;
}

// NHR: empty lobby
export const IDLE: LobbyState = {
  phase: "idle", role: "player", link: "offline", lobbyId: null, code: null, inviteUrl: null, expiresAt: null, createdAt: null,
  myId: null, myName: "", mode: "play", holes: 18, lock: null, members: [], requests: [], devices: {}, names: {}, error: null, since: null, course: null, ref: null, listing: null, spots: null, removed: false,
};

// NHR: a group was started or asked for, and the server has not answered yet; it sleeps when nobody plays, so this can take a minute
export const reaching = (s: LobbyState): boolean => s.phase === "idle" && s.since !== null && s.error === null;

const CODE = new RegExp(`^[${RULES.codeAlphabet}]{${RULES.codeLength}}$`);

// NHR: read a code from what the golfer pasted: the code itself or an invite link ending in /join/CODE
export function parseInvite(text: string): string | null {
  const t = text.trim();
  const fromLink = /\/join\/([A-Za-z0-9]+)\/?(?:[?#].*)?$/.exec(t)?.[1];
  const raw = (fromLink ?? t).replace(/[\s-]/g, "").toUpperCase();
  return CODE.test(raw) ? raw : null;
}

// NHR: the code split in two so it is easy to read aloud
export const showCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

// NHR: invite text for the share sheet; holds only the link and code, never names or scores
export function inviteText(s: LobbyState): string | null {
  if (!s.code || !s.inviteUrl) return null;
  return `Join my MyCaddy round. Code ${showCode(s.code)}\n${s.inviteUrl}`;
}

// NHR: organiser's competition lock forces Competition mode on every phone
export const lockedMode = (s: LobbyState): "competition" | null => (s.phase === "in" && s.lock === "competition" ? "competition" : null);

// NHR: lobby full means four approved players
export const isFull = (s: LobbyState) => s.members.length >= RULES.maxPlayers;

// NHR: apply one relay message; events are handled by the caller, not here
export function reduce(s: LobbyState, m: ServerMsg): LobbyState {
  switch (m.t) {
    case "created":
      return { ...s, phase: "in", role: "organiser", myId: RULES.organiserId, lobbyId: m.lobbyId, code: m.code, inviteUrl: m.inviteUrl, expiresAt: m.expiresAt, error: null };
    case "pending": {
      if (s.role === "organiser" && m.playerId !== s.myId) {
        if (!m.name || !m.deviceId) return s;
        const req = { playerId: m.playerId, name: m.name, deviceId: m.deviceId };
        return { ...s, requests: [...s.requests.filter((r) => r.playerId !== m.playerId), req] };
      }
      return { ...s, phase: "waiting", myId: m.playerId, error: null };
    }
    case "approved":
      if (m.playerId === s.myId && s.role === "player") return { ...s, phase: "in", code: m.code ?? s.code, error: null };
      return s;
    case "denied":
      if (m.playerId === s.myId && s.role === "player") return { ...s, phase: "denied", removed: s.phase === "in" };
      return { ...s, requests: s.requests.filter((r) => r.playerId !== m.playerId) };
    case "state": {
      const names = { ...s.names };
      for (const p of m.players) names[p.id] = p.name;
      const ids = new Set(m.players.map((p) => p.id));
      // NHR: a player who was here and has gone must not be brought back when the relay is rebuilt
      const gone = new Set(s.members.map((p) => p.id).filter((id) => !ids.has(id)));
      const devices = Object.fromEntries(Object.entries(s.devices).filter(([id]) => !gone.has(id)));
      return { ...s, members: m.players, lock: m.lock, names, devices, requests: s.requests.filter((r) => !ids.has(r.playerId)) };
    }
    case "listed": {
      // NHR: no places left because the group is full keeps the listing, so it opens again when someone leaves; otherwise it has run out
      const full = !!s.listing && s.members.length + s.listing.guests >= s.listing.size;
      return { ...s, spots: m.spots, listing: m.spots || full ? s.listing : null };
    }
    case "events":
      return s;
    case "error":
      return onError(s, m.code);
  }
}

function onError(s: LobbyState, code: ErrorCode): LobbyState {
  if (code === "EXPIRED") return { ...s, phase: "expired", error: code };
  if (code === "DENIED" && s.role === "player" && (s.phase === "waiting" || s.phase === "idle")) return { ...s, phase: "denied", error: code };
  // NHR: the relay refused the organiser's token, so this lobby cannot be rebuilt
  if (code === "DENIED" && s.role === "organiser") return { ...s, phase: "failed", error: code };
  // NHR: after a relay restart a known lobby is briefly unknown until the organiser resumes it; keep trying
  if (code === "UNKNOWN_LOBBY" && (s.phase === "in" || s.phase === "waiting") && s.role === "player") return { ...s, error: code };
  if ((code === "CAP" || code === "UNKNOWN_LOBBY") && s.phase === "idle") return { ...s, phase: "failed", error: code };
  return { ...s, error: code };
}

// NHR: the organiser records a device when approving, so the lobby can be rebuilt after a relay restart
export function approveLocal(s: LobbyState, playerId: string, ok: boolean): LobbyState {
  const r = s.requests.find((x) => x.playerId === playerId);
  const requests = s.requests.filter((x) => x.playerId !== playerId);
  if (!r || !ok) return { ...s, requests };
  return { ...s, requests, devices: { ...s.devices, [playerId]: r.deviceId }, names: { ...s.names, [playerId]: r.name } };
}

// NHR: plain words for each connection problem, shown on the lobby screen
export function explain(s: LobbyState): string | null {
  if (s.phase === "denied") return s.removed ? "The organiser took you out of the group. Your scores are still on this phone." : "The organiser did not let you in.";
  if (s.phase === "expired") return "This lobby has expired. Your scores are still on this phone.";
  if (s.phase === "failed" && s.error === "CAP") return "This group already has four players.";
  if (s.phase === "failed" && s.ref) return "That group is not looking for players any more.";
  if (s.phase === "failed") return "No lobby has that code. Check it and try again.";
  if (s.error === "RATE") return "Too many tries. Wait a minute and try again.";
  if (s.phase === "in" && s.link !== "online") return "Reconnecting. Scores are saved here and will be sent when the link is back.";
  if (s.error === "UNKNOWN_LOBBY") return "Waiting for the organiser to reconnect the lobby.";
  return null;
}

// NHR: whether the group and this round belong together: a round that ended before the group began must never be sent to it
export const sameRound = (s: Pick<LobbyState, "since">, round: { ended: boolean; endedAt?: number } | null): boolean =>
  !!round && (!round.ended || (s.since !== null && round.endedAt !== undefined && s.since < round.endedAt));
// NHR: how long a phone stays in the group after its round ended, so the last scores reach everyone
export const STAY_MS = 120_000;

// NHR: which local player each lobby player is; me maps to my lobby id, others get a "lobby-" prefix
export interface IdMap {
  meLocal: string;
  meLobby: string;
}
// NHR: local id
export const localId = (map: IdMap, lobbyId: string) => (lobbyId === map.meLobby ? map.meLocal : `lobby-${lobbyId}`);
// NHR: lobby id for a local player, or null if that player is not in the lobby
export function lobbyIdOf(map: IdMap, local: string): string | null {
  if (local === map.meLocal) return map.meLobby;
  const m = /^lobby-(p\d+)$/.exec(local);
  return m ? m[1]! : null;
}

// NHR: a phone event as a relay event; "not recorded" and pick-ups stay on the phone because they carry no strokes
export function toRelay(e: StoredEvent, map: IdMap, role: Role): ScoreEvent | null {
  if (e.strokes === null || e.strokes < 1 || e.strokes > 20) return null;
  if (e.kind !== "score" && e.kind !== "correction") return null;
  const pid = lobbyIdOf(map, e.playerId);
  if (!pid) return null;
  if (role === "player" && pid !== map.meLobby) return null;
  if (e.kind === "correction" && !e.supersedes) return null;
  return {
    id: e.id, playerId: pid, hole: e.hole, strokes: e.strokes, ts: e.ts, kind: e.kind,
    ...(e.supersedes ? { supersedes: e.supersedes } : {}), ...(e.resolves ? { resolves: e.resolves } : {}),
  };
}

// NHR: a relay event as a phone event for this round
export function fromRelay(e: ScoreEvent, roundId: string, map: IdMap): StoredEvent {
  return {
    id: e.id, roundId, playerId: localId(map, e.playerId), hole: e.hole, strokes: e.strokes, ts: e.ts, kind: e.kind,
    ...(e.supersedes ? { supersedes: e.supersedes } : {}), ...(e.resolves ? { resolves: e.resolves } : {}),
    source: "relay", editor: e.playerId,
  };
}

// NHR: what the organiser sends so a restarted relay can rebuild the lobby; newest 200 events only
export function snapshot(s: LobbyState, events: ScoreEvent[]): Snapshot | null {
  if (s.role !== "organiser" || s.createdAt === null || s.expiresAt === null) return null;
  const players: Snapshot["players"] = [{ id: RULES.organiserId, name: s.myName, deviceId: "organiser", approved: true }];
  for (const [id, deviceId] of Object.entries(s.devices)) {
    if (id === RULES.organiserId) continue;
    players.push({ id, name: s.names[id] ?? id, deviceId, approved: true });
  }
  const sorted = [...events].sort((a, b) => a.ts - b.ts);
  return { mode: s.mode, holes: s.holes, lock: s.lock, createdAt: s.createdAt, expiresAt: s.expiresAt, players: players.slice(0, RULES.maxPlayers), events: sorted.slice(-RULES.maxBatch), ...(s.course ? { course: s.course } : {}) };
}

// NHR: what is kept on the phone between app launches; the organiser token is kept apart in the keystore
export type Saved = Omit<LobbyState, "link" | "requests" | "members" | "error">;
// NHR: save
export function save(s: LobbyState): Saved {
  const { link: _l, requests: _r, members: _m, error: _e, ...rest } = s;
  return rest;
}
// NHR: restore
export const restore = (v: Saved): LobbyState => ({ ...IDLE, ...v, link: "offline" });

// NHR: tee-off choices for an open group: now, or a time a little ahead, rounded to five minutes
export const TEE_IN = [0, 30, 60, 120] as const;
// NHR: tee off at
export const teeOffAt = (minutes: number, now: number): number | null => (minutes === 0 ? null : Math.ceil((now + minutes * 60_000) / 300_000) * 300_000);

const clock = (t: number) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
// NHR: tag words
export const TAG_WORDS: Record<Tag, string> = { relaxed: "Relaxed", steady: "Steady pace", learning: "Still learning", quick: "Quick round" };
// NHR: one line about an open group
export function about(e: BoardEntry, now: number): string {
  const when = e.teeOff === null || e.teeOff <= now ? "ready now" : `tee off ${clock(e.teeOff)}`;
  return [`${when[0]!.toUpperCase()}${when.slice(1)}`, `${e.holes} holes`, e.mode === "competition" ? "Competition" : e.tag ? TAG_WORDS[e.tag] : null].filter(Boolean).join(", ");
}
const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
// NHR: the board in two short lines for the screen
export function boardLines(playing: number, ready: number, open: number): { now: string; looking: string } {
  return {
    now: playing || ready ? [playing ? `${n(playing, "group", "groups")} playing now` : "", ready ? `${n(ready, "group", "groups")} getting ready` : ""].filter(Boolean).join(", ") : "No groups out right now",
    looking: open ? `${n(open, "group is", "groups are")} looking for players` : "No group is looking for players",
  };
}
// NHR: the board out loud
export function sayBoard(b: { playing: number; open: BoardEntry[] }, ms: boolean): string {
  const first = b.open[0];
  if (ms) return `${b.playing} kumpulan sedang bermain. ${first ? `${b.open.length} kumpulan mencari pemain. ${first.host} ada ${first.spots} tempat.` : "Tiada kumpulan mencari pemain."}`;
  const now = b.playing ? `${n(b.playing, "group is", "groups are")} playing now.` : "No groups are playing right now.";
  return `${now} ${first ? `${n(b.open.length, "group is", "groups are")} looking for players. ${first.host} has room for ${first.spots}.` : "No group is looking for players."}`;
}
// NHR: what strangers will see as the organiser's name
export const shownOnBoard = publicName;
