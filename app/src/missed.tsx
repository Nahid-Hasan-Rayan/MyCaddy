// NHR - Nahid Hasan Rayan
// missed.tsx: React hook that collects calls and messages while a round is open and keeps them in the encrypted store
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { Calls, Store } from "./ports";
import { addArrivals, MissedLog, type Missed } from "./core/missed";

const KEY = "missed";
const EVERY_MS = 15_000;
// NHR: noting stops by itself after this long, even if the round is never ended
export const WATCH_MS = 8 * 3_600_000;

// NHR: missed inputs type
export interface MissedInputs {
  store: Store;
  calls: Calls | undefined;
  // NHR: the open round, or null when none is open
  roundId: string | null;
  on: boolean;
}

// NHR: use missed
export function useMissed({ store, calls, roundId, on }: MissedInputs) {
  const [log, setLog] = useState<MissedLog | null>(null);
  const now = useRef<MissedLog | null>(null);
  const loaded = useRef(false);
  const put = useCallback((l: MissedLog | null) => {
    now.current = l;
    setLog(l);
    void store.set(KEY, l).catch(() => undefined);
  }, [store]);

  const collect = useCallback((id: string) => {
    if (!calls) return;
    let raw: unknown[] = [];
    try {
      raw = calls.take();
    } catch {
      return;
    }
    const old: Missed[] = now.current?.roundId === id ? now.current.items : [];
    if (raw.length) put({ roundId: id, items: addArrivals(old, raw) });
  }, [calls, put]);

  useEffect(() => {
    let off = false;
    void store.get(KEY).catch(() => null).then((x) => {
      const r = MissedLog.safeParse(x);
      loaded.current = true;
      if (!off && r.success && !now.current) setLog((now.current = r.data));
    });
    return () => void (off = true);
  }, [store]);

  useEffect(() => {
    if (!calls) return;
    if (!roundId || !on) return void calls.watch(0);
    // NHR: a new round starts with an empty list; a round picked up after a restart keeps its own
    if (loaded.current && now.current && now.current.roundId !== roundId) put({ roundId, items: [] });
    calls.watch(Date.now() + WATCH_MS);
    const id = setInterval(() => collect(roundId), EVERY_MS);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") collect(roundId);
    });
    collect(roundId);
    return () => {
      clearInterval(id);
      sub.remove();
      // NHR: the last ones are collected before noting stops
      collect(roundId);
      calls.watch(0);
    };
  }, [calls, roundId, on, collect, put]);

  return {
    items: log?.items ?? [],
    available: !!calls,
    granted: () => !!calls?.granted(),
    openSettings: () => calls?.openSettings(),
    // NHR: fetch the newest before answering a question
    refresh: (): Missed[] => {
      if (roundId && on) collect(roundId);
      return now.current?.items ?? [];
    },
    clear: () => {
      if (now.current) put({ ...now.current, items: [] });
    },
    forget: () => {
      now.current = null;
      setLog(null);
      calls?.watch(0);
    },
  };
}
