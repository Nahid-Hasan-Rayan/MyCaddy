// NHR - Nahid Hasan Rayan
// lobby.tsx: React hook that joins the lobby client to the round; screens use this and never the socket
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LobbyClient } from "./core/lobbyClient";
import { IDLE, STAY_MS, fromRelay, inviteText, sameRound, toRelay, type LobbyState, type Saved } from "./core/lobby";
import { dial, randomHex, vault } from "./adapters/relaySocket";
import { demoDial } from "./adapters/demoRelay";
import type { Net } from "./core/wording";
import type { Round } from "./core/round";
import type { StoredEvent, Store } from "./ports";
import { parseBoard, type Board, type Listing, type ScoreEvent } from "../../contracts/src";

const ENDPOINTS = require("../../contracts/endpoints.json") as { relay: string };
const SAVED = "lobby";

// NHR: lobby inputs type
export interface LobbyInputs {
  store: Store;
  round: Round | null;
  meLocal: string | null;
  events: StoredEvent[];
  // NHR: the app saves relay events through its normal path so the card and history stay one story
  receive(events: StoredEvent[]): Promise<void>;
  // NHR: true in the demo: the group server is then inside the phone
  demo?: () => boolean;
  url?: string;
}

// NHR: use lobby
export function useLobby(inp: LobbyInputs) {
  const [state, setState] = useState<LobbyState>(IDLE);
  const live = useRef(inp);
  live.current = inp;
  const sent = useRef(new Set<string>());
  // NHR: scores that came before this phone had a round to put them in; they go onto the card as soon as it starts
  const early = useRef(new Map<string, ScoreEvent>());
  const place = useCallback(() => {
    const { round, meLocal } = live.current;
    const s = client.current?.state;
    if (!round || !meLocal || !s?.myId || !sameRound(s, round) || !early.current.size) return;
    const batch = [...early.current.values()];
    early.current.clear();
    void live.current.receive(batch.map((e) => fromRelay(e, round.id, { meLocal, meLobby: s.myId! })));
  }, []);

  const relayable = useCallback((): ScoreEvent[] => {
    const { events, meLocal, round } = live.current;
    const s = client.current?.state;
    if (!s?.myId || !meLocal || !sameRound(s, round)) return [];
    const map = { meLocal, meLobby: s.myId };
    return events.map((e) => toRelay(e, map, s.role)).filter((e): e is ScoreEvent => e !== null);
  }, []);

  const client = useRef<LobbyClient | null>(null);
  if (!client.current) {
    client.current = new LobbyClient(
      { url: inp.url ?? ENDPOINTS.relay, dial: (url, h) => (live.current.demo?.() ? demoDial : dial)(url, h), vault, now: Date.now, random: Math.random, randomHex },
      {
        changed: (s) => {
          setState(s);
          const keep = client.current?.saved() ?? null;
          void live.current.store.set<Saved | null>(SAVED, keep).catch(() => undefined);
        },
        received: (batch) => {
          for (const e of batch) {
            sent.current.add(e.id);
            early.current.set(e.id, e);
          }
          place();
        },
        mine: () => relayable(),
        all: () => relayable(),
      }
    );
  }

  // NHR: pick up a lobby that was open when the app closed
  useEffect(() => {
    let off = false;
    void inp.store.get<Saved | null>(SAVED).then((saved) => {
      if (!off && saved) void client.current!.resume(saved);
    });
    return () => {
      off = true;
    };
  }, [inp.store]);

  // NHR: send each new local score once; a reconnect resends everything anyway
  useEffect(() => {
    if (state.phase !== "in") return;
    const fresh = relayable().filter((e) => !sent.current.has(e.id));
    if (!fresh.length) return;
    for (const e of fresh) sent.current.add(e.id);
    client.current!.push(fresh);
  }, [inp.events, state.phase, state.link, relayable]);

  useEffect(place, [inp.round?.id, inp.round?.ended, state.phase, state.myId, place]);

  // NHR: when the round has ended, the group is taken off the board at once and left a little later
  const over = !!inp.round?.ended && state.phase === "in" && sameRound(state, inp.round);
  useEffect(() => {
    if (!over) return;
    if (client.current!.state.listing) client.current!.open(null);
    if (state.link !== "online") return;
    const id = setTimeout(() => void leave(), STAY_MS);
    return () => clearTimeout(id);
  }, [over, state.link]);

  const fresh = () => {
    sent.current.clear();
    early.current.clear();
  };
  const leave = async () => {
    fresh();
    await client.current!.leave();
    await inp.store.set<Saved | null>(SAVED, null);
  };

  return useMemo(
    () => ({
      state,
      invite: inviteText(state),
      create: (name: string, mode: "play" | "competition", holes: 9 | 18, course: string, listing: Listing | null = null) => (fresh(), client.current!.create(name, mode, holes, course, listing)),
      join: (code: string, name: string) => (fresh(), client.current!.join(code, name)),
      ask: (ref: string, name: string) => (fresh(), client.current!.ask(ref, name)),
      open: (listing: Listing | null) => client.current!.open(listing),
      remove: (playerId: string) => client.current!.remove(playerId),
      approve: (playerId: string, ok: boolean) => client.current!.approve(playerId, ok),
      lock: (on: boolean) => client.current!.lock(on),
      leave,
    }),
    [state, inp.store]
  );
}

// NHR: how often an open board is read again
export const BOARD_EVERY_MS = 20_000;
// NHR: what the lobby screen shows: the board, that it is on its way, or that it could not be reached
export type BoardState = { kind: "loading"; slow: boolean } | { kind: "ready"; board: Board; sample: boolean } | { kind: "failed" };

// NHR: read the board once; the sample is used only when the caller asks for it
export async function readBoard(net: Net | undefined, course: string): Promise<Board | null> {
  if (!net?.get) return null;
  try {
    const r = parseBoard(await net.get(`${ENDPOINTS.relay.replace(/^wss:/, "https:")}/board?course=${course}`, 20_000));
    return r.ok ? r.msg : null;
  } catch {
    return null;
  }
}

// NHR: the lobby board, read again while its screen is open; nothing about this phone is sent
export function useLobbyBoard(on: boolean, read: () => Promise<Board | null>, sample: Board | null): BoardState & { again(): void } {
  const [s, setS] = useState<BoardState>({ kind: "loading", slow: false });
  const [turn, setTurn] = useState(0);
  const now = useRef(read);
  now.current = read;
  useEffect(() => {
    if (!on) return;
    if (sample) return setS({ kind: "ready", board: sample, sample: true });
    let off = false, tries = 0;
    let next: ReturnType<typeof setTimeout> | null = null;
    // NHR: the server may be asleep; say so after a few seconds instead of looking stuck
    const slow = setTimeout(() => setS((x) => (x.kind === "loading" ? { kind: "loading", slow: true } : x)), 4000);
    const go = async () => {
      const b = await now.current();
      if (off) return;
      if (b) (tries = 0), setS({ kind: "ready", board: b, sample: false });
      else if (++tries >= 4) setS({ kind: "failed" });
      next = setTimeout(() => void go(), b ? BOARD_EVERY_MS : 5000);
    };
    void go();
    return () => {
      off = true;
      clearTimeout(slow);
      if (next) clearTimeout(next);
    };
  }, [on, sample, turn]);
  return { ...s, again: () => (setS({ kind: "loading", slow: false }), setTurn((n) => n + 1)) };
}
