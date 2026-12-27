// NHR - Nahid Hasan Rayan
// voiceHub.tsx: lets each screen answer the voice commands it owns; one place decides who carries out a command
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { signal, useSignal, type Signal } from "./live";
import { wakeScreen } from "./ui/rest";
import type { Waiting } from "./core/wake";
import type { Command, Tab, View } from "./core/dialog";

// NHR: a handler carries out one command and returns what the caddy should say back, null for nothing,
// NHR: or undefined to pass the command on to the next screen that can take it
export type Reply = string | null | undefined;
// NHR: one command handler
export type Handler<K extends Command["do"]> = (c: Extract<Command, { do: K }>) => Reply | Promise<Reply>;
// NHR: the handlers a screen offers
export type Handlers = { [K in Command["do"]]?: Handler<K> };

// NHR: a request from voice for a screen to show one of its views; n changes so the same view can be asked twice
export interface ViewRequest {
  tab: Tab;
  view?: View;
  n: number;
}

// NHR: a reply that asks the conversation to try again once the play screen is on show
export const RETRY = "__retry__";

// NHR: requests that change what is on the screen
const SHOWS = new Set<Command["do"]>(["go", "open", "hole", "holeN", "leaders", "group", "scroll", "close", "scene", "shot", "startRound", "endRound", "mode", "set"]);

interface Hub {
  register(h: Handlers, priority?: number): () => void;
  run(c: Command): Promise<{ text: string | null; handled: boolean }>;
  has(kind: Command["do"]): boolean;
  view: ViewRequest | null;
  requestView(tab: Tab, view?: View): void;
  open: boolean;
  setOpen(v: boolean): void;
  // NHR: words heard hands-free that should start the conversation already answered
  seed: { text: string; n: number; typed: boolean } | null;
  // NHR: typed words come from someone holding the phone
  openWith(text: string, typed?: boolean): void;
  // NHR: the microphone session: live stays true until the golfer switches it off, whatever screen is on show
  live: boolean;
  setLive(v: boolean): void;
  wake(text: string): void;
  // NHR: hold pauses listening while another screen needs the microphone
  hold: boolean;
  setHold(v: boolean): void;
  // NHR: its own signal, so the many changes during a talk redraw only the bar and the conversation
  status: Signal<SessionStatus>;
  setStatus(s: SessionStatus): void;
  // NHR: whether the caddy waits for its name, and why not when it cannot
  waiting: Signal<Waiting>;
  // NHR: the words being said right now, shown as they arrive
  words: Signal<string>;
  // NHR: a finished hole with no score: asked about now, or added to the answer being given
  due: Signal<number | null>;
  tail: { current: number | null };
  // NHR: the one number the resting screen shows, or null when there is none
  glance: Signal<Glance | null>;
  // NHR: counts up when waiting for the name should start again
  nudge: Signal<number>;
}

// NHR: a hole and a distance at a glance
export interface Glance {
  top: string;
  big: string;
  small: string;
}
// NHR: what the caddy is doing
export type VoicePhase = "idle" | "listening" | "thinking" | "speaking" | "unavailable";
// NHR: what the microphone session is doing, for the bar at the bottom of the screen
export interface SessionStatus {
  phase: VoicePhase;
  line: string;
}

const Ctx = createContext<Hub | null>(null);

// NHR: use the hub from any screen
export const useVoiceHub = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useVoiceHub outside VoiceHubProvider");
  return v;
};

// NHR: what the microphone is doing now
export const useVoiceStatus = () => useSignal(useVoiceHub().status);

// NHR: register handlers for as long as a screen is on show; the latest values are always used
export function useVoiceHandlers(h: Handlers, priority = 1) {
  // NHR: only the register function, which never changes, so the commands are never missing for a moment while a talk starts
  const { register } = useVoiceHub();
  const ref = useRef(h);
  ref.current = h;
  useEffect(() => {
    const proxy: Handlers = {};
    for (const k of Object.keys(h) as Command["do"][]) (proxy as Record<string, unknown>)[k] = (c: Command) => (ref.current as Record<string, ((x: Command) => unknown) | undefined>)[k]?.(c);
    return register(proxy, priority);
  }, [register, priority, Object.keys(h).sort().join(",")]);
}

// NHR: the view a screen should switch to, for screens with tabs of their own
export function useViewRequest(tab: Tab, onView: (v: View) => void) {
  const { view } = useVoiceHub();
  const last = useRef(0);
  useEffect(() => {
    if (!view || view.tab !== tab || !view.view || view.n === last.current) return;
    last.current = view.n;
    onView(view.view);
  }, [view?.n]);
}

// NHR: voice hub provider; the most recently shown screen wins when two can carry out the same command
export function VoiceHubProvider({ children }: { children: ReactNode }) {
  const stack = useRef<{ h: Handlers; priority: number; at: number }[]>([]);
  const counter = useRef(0);
  const [view, setView] = useState<ViewRequest | null>(null);
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState(false);
  const [hold, setHold] = useState(false);
  const status = useRef(signal<SessionStatus>({ phase: "idle", line: "" })).current;
  const waiting = useRef(signal<Waiting>("off")).current;
  const nudge = useRef(signal(0)).current;
  const words = useRef(signal("")).current;
  const due = useRef(signal<number | null>(null)).current;
  const tail = useRef<number | null>(null);
  const glance = useRef(signal<Glance | null>(null)).current;
  const [seed, setSeed] = useState<{ text: string; n: number; typed: boolean } | null>(null);

  const register = useCallback((h: Handlers, priority = 1) => {
    const entry = { h, priority, at: ++counter.current };
    stack.current = [...stack.current, entry];
    return () => {
      stack.current = stack.current.filter((x) => x !== entry);
    };
  }, []);

  // NHR: higher priority first, then the most recently shown screen
  const ordered = () => [...stack.current].sort((a, b) => b.priority - a.priority || b.at - a.at).map((x) => x.h);
  const find = (kind: Command["do"]) => ordered().find((h) => typeof h[kind] === "function");

  const run = useCallback(async (c: Command) => {
    // NHR: a page asked for by voice is worth nothing on a dark screen
    if (SHOWS.has(c.do)) wakeScreen();
    for (const h of ordered()) {
      const f = h[c.do] as ((x: Command) => Reply | Promise<Reply>) | undefined;
      if (typeof f !== "function") continue;
      const text = await f(c);
      if (text !== undefined) return { text, handled: true };
    }
    return { text: null, handled: false };
  }, []);

  const has = useCallback((kind: Command["do"]) => !!find(kind), []);

  const requestView = useCallback((tab: Tab, v?: View) => setView((x) => ({ tab, view: v, n: (x?.n ?? 0) + 1 })), []);
  const openWith = useCallback((text: string, typed = false) => {
    setSeed((x) => ({ text, typed, n: (x?.n ?? 0) + 1 }));
    setLive(true);
    setOpen(true);
  }, []);
  const wake = useCallback((text: string) => {
    setSeed((x) => ({ text, typed: false, n: (x?.n ?? 0) + 1 }));
    setLive(true);
  }, []);

  const value = useMemo(() => ({ register, run, has, view, requestView, open, setOpen, seed, openWith, live, setLive, wake, hold, setHold, status, setStatus: status.set, waiting, nudge, words, due, tail, glance }), [register, run, has, view, requestView, open, seed, openWith, live, wake, hold]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
