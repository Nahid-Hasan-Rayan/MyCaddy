// NHR - Nahid Hasan Rayan
// live.ts: a tiny signal for things that change often, so a GPS fix or a toast redraws one small part and not the whole app
import { useRef, useSyncExternalStore } from "react";

// NHR: signal type; bump tells only the parts that listen
export interface Signal<V> {
  get(): V;
  set(v: V): void;
  subscribe(f: () => void): () => void;
}

// NHR: make a signal
export function signal<V>(first: V): Signal<V> {
  let v = first;
  const fs = new Set<() => void>();
  return {
    get: () => v,
    set(next) {
      if (Object.is(next, v)) return;
      v = next;
      for (const f of [...fs]) f();
    },
    subscribe(f) {
      fs.add(f);
      return () => void fs.delete(f);
    },
  };
}

// NHR: redraw when the signal changes
export const useSignal = <V,>(s: Signal<V>): V => useSyncExternalStore(s.subscribe, s.get, s.get);

// NHR: work out a value on each change, but redraw only when what is shown would differ; key says what is shown
export function useShown<R>(s: Signal<number>, deps: unknown[], work: () => R, key: (r: R) => string): R {
  const c = useRef<{ v: number; deps: unknown[]; r: R; k: string } | null>(null);
  const read = () => {
    const v = s.get();
    const o = c.current;
    if (!o || o.v !== v || o.deps.length !== deps.length || o.deps.some((d, i) => !Object.is(d, deps[i]))) {
      const r = work();
      c.current = { v, deps, r, k: key(r) };
    }
    return c.current!.k;
  };
  useSyncExternalStore(s.subscribe, read, read);
  read();
  return c.current!.r;
}
