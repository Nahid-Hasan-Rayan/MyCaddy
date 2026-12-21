// NHR - Nahid Hasan Rayan
// lobby.ts: lobby state, invite codes and the mapping between phone events and relay events; no sockets here
import { RULES, type ScoreEvent, type ServerMsg, type ErrorCode, type Snapshot } from "../../../contracts/src";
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
}

// NHR: empty lobby
export const IDLE: LobbyState = {
  phase: "idle", role: "player", link: "offline", lobbyId: null, code: null, inviteUrl: null, expiresAt: null, createdAt: null,
  myId: null, myName: "", mode: "play", holes: 18, lock: null, members: [], requests: [], devices: {}, names: {}, error: null,
};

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
      if (m.playerId === s.myId && s.role === "player") return { ...s, phase: "in", error: null };
      return s;
    case "denied":
      if (m.playerId === s.myId && s.role === "player") return { ...s, phase: "denied" };
      return { ...s, requests: s.requests.filter((r) => r.playerId !== m.playerId) };
    case "state": {
      const names = { ...s.names };
      for (const p of m.players) names[p.id] = p.name;
      const ids = new Set(m.players.map((p) => p.id));
      return { ...s, members: m.players, lock: m.lock, names, requests: s.requests.filter((r) => !ids.has(r.playerId)) };
    }
    case "events":
      return s;
    case "error":
      return onError(s, m.code);
  }
}

function onError(s: LobbyState, code: ErrorCode): LobbyState {
  if (code === "EXPIRED") return { ...s, phase: "expired", error: code };
  if (code === "DENIED" && s.phase === "waiting") return { ...s, phase: "denied", error: code };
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
  if (s.phase === "denied") return "The organiser did not let you in.";
  if (s.phase === "expired") return "This lobby has expired. Your scores are still on this phone.";
  if (s.phase === "failed" && s.error === "CAP") return "This lobby already has four players.";
  if (s.phase === "failed") return "No lobby has that code. Check it and try again.";
  if (s.error === "RATE") return "Too many tries. Wait a minute and try again.";
  if (s.phase === "in" && s.link !== "online") return "Reconnecting. Scores are saved here and will be sent when the link is back.";
  if (s.error === "UNKNOWN_LOBBY") return "Waiting for the organiser to reconnect the lobby.";
  return null;
}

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
  return { mode: s.mode, holes: s.holes, lock: s.lock, createdAt: s.createdAt, expiresAt: s.expiresAt, players: players.slice(0, RULES.maxPlayers), events: sorted.slice(-RULES.maxBatch) };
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
