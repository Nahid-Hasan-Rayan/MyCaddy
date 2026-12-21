// NHR - Nahid Hasan Rayan
// lobby.tsx: React hook that joins the lobby client to the round; screens use this and never the socket
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LobbyClient } from "./core/lobbyClient";
import { IDLE, fromRelay, inviteText, toRelay, type LobbyState, type Saved } from "./core/lobby";
import { dial, randomHex, vault } from "./adapters/relaySocket";
import type { StoredEvent, Store } from "./ports";
import type { ScoreEvent } from "../../contracts/src";

const ENDPOINTS = require("../../contracts/endpoints.json") as { relay: string };
const SAVED = "lobby";

// NHR: lobby inputs type
export interface LobbyInputs {
  store: Store;
  roundId: string | null;
  meLocal: string | null;
  events: StoredEvent[];
  // NHR: the app saves relay events through its normal path so the card and history stay one story
  receive(events: StoredEvent[]): Promise<void>;
  url?: string;
}

// NHR: use lobby
export function useLobby(inp: LobbyInputs) {
  const [state, setState] = useState<LobbyState>(IDLE);
  const live = useRef(inp);
  live.current = inp;
  const sent = useRef(new Set<string>());

  const relayable = useCallback((): ScoreEvent[] => {
    const { events, meLocal } = live.current;
    const s = client.current?.state;
    if (!s?.myId || !meLocal) return [];
    const map = { meLocal, meLobby: s.myId };
    return events.map((e) => toRelay(e, map, s.role)).filter((e): e is ScoreEvent => e !== null);
  }, []);

  const client = useRef<LobbyClient | null>(null);
  if (!client.current) {
    client.current = new LobbyClient(
      { url: inp.url ?? ENDPOINTS.relay, dial, vault, now: Date.now, random: Math.random, randomHex },
      {
        changed: (s) => {
          setState(s);
          const keep = client.current?.saved() ?? null;
          void live.current.store.set<Saved | null>(SAVED, keep).catch(() => undefined);
        },
        received: (batch) => {
          const { roundId, meLocal } = live.current;
          const myId = client.current?.state.myId;
          if (!roundId || !meLocal || !myId) return;
          for (const e of batch) sent.current.add(e.id);
          void live.current.receive(batch.map((e) => fromRelay(e, roundId, { meLocal, meLobby: myId })));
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

  return useMemo(
    () => ({
      state,
      invite: inviteText(state),
      create: (name: string, mode: "play" | "competition", holes: 9 | 18) => client.current!.create(name, mode, holes),
      join: (code: string, name: string) => client.current!.join(code, name),
      approve: (playerId: string, ok: boolean) => client.current!.approve(playerId, ok),
      lock: (on: boolean) => client.current!.lock(on),
      leave: async () => {
        sent.current.clear();
        await client.current!.leave();
        await inp.store.set<Saved | null>(SAVED, null);
      },
    }),
    [state, inp.store]
  );
}
