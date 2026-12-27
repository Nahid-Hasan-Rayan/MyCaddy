// NHR - Nahid Hasan Rayan
// ownEars.ts: turns what the app's own speech engine tells into the same events every other recogniser gives
import type { Recognizer } from "./listen";
import { oneSession } from "./micEvents";
import { EarWatch, isKeen, tellSick } from "./revive";
import { newListen } from "./voiceLog";
import { pulse } from "./keeper";
import { bothWays } from "./bothWays";
import { CADDY_NAME } from "./settings";

// NHR: one message from the engine; id says which session it belongs to, so a late one from an old session is dropped
export interface EarEvent {
  id: number;
  kind: "open" | "name" | "stop" | "alone" | "level" | "best" | "aside" | "asideEnd" | "also" | "partial" | "final" | "audio" | "ended";
  text: string;
  level: number;
}

// NHR: the engine's side; the phone's part lives in modules/nhr-ears
export interface Ears {
  start(id: number, once: boolean, record: boolean, how: string): void;
  stop(): void;
  on(f: (e: EarEvent) => void): { remove(): void };
}

// NHR: loading the model for the first time may take a few seconds on an older phone
export const OPEN_MS = 20_000;
// NHR: the engine sometimes writes the breath before a sentence as a mark
const clean = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, "").trim();
let count = 0;

// NHR: listen with the app's own ears; the returned function closes the microphone
export function ownListen(ears: Ears, on: Parameters<Recognizer["listen"]>[2], opts?: Parameters<Recognizer["listen"]>[3]): () => void {
  const id = ++count;
  const began = Date.now();
  const log = newListen(opts?.how ?? (opts?.record ? "recorded" : opts?.continuous ? "long" : "phrase"), began);
  const one = oneSession(on, OPEN_MS);
  const how = opts?.how ?? "talk";
  const watch = new EarWatch(how === "talk");
  const look = setInterval(() => {
    const why = watch.check();
    if (why && tellSick(why)) log.error ??= `restarted: ${why}`;
  }, 2000);
  // NHR: the same sentence as the second stream wrote it
  let also = "";
  const sub = ears.on((e) => {
    if (e.id !== id) return;
    if (e.kind === "also") return void (also = e.text);
    if (e.kind === "open") watch.open(Date.now());
    else if (e.kind === "level") {
      pulse(e.level);
      watch.level(e.level, Date.now());
    }
    else if (e.kind === "ended") clearInterval(look);
    else if (e.kind !== "alone" && e.kind !== "best" && (e.text.trim() || e.kind === "name" || e.kind === "stop")) watch.word();
    if (e.kind === "open") {
      log.openMs = Date.now() - began;
      one.start();
      one.ready();
    } else if (e.kind === "level") {
      log.loudest = Math.max(log.loudest ?? -9, e.level);
      one.level(e.level);
    } else if (e.kind === "best") {
      if (e.text === "name") log.name = e.level;
      else log.stop = e.level;
    } else if (e.kind === "aside" || e.kind === "asideEnd") {
      const text = clean(e.text);
      if (e.kind === "asideEnd") log.asides = (log.asides ?? 0) + 1;
      if (text) one.told(() => on.aside?.({ alternatives: [text], final: e.kind === "asideEnd" }));
    } else if (e.kind === "name") {
      log.names = (log.names ?? 0) + 1;
      one.told(() => on.name?.(e.level || undefined));
    } else if (e.kind === "stop") one.told(() => on.stop?.(e.level || undefined));
    else if (e.kind === "alone") {
      // NHR: the first stream wrote nothing; if the second did, there may have been a request after all
      const ways = bothWays("", also, CADDY_NAME);
      also = "";
      one.told(() => on.alone?.(ways));
    }
    else if (e.kind === "audio") one.audio(e.text);
    else if (e.kind === "ended") {
      if (e.text) log.error = e.text;
      sub.remove();
      if (e.text) one.error(e.text);
      else one.end();
    } else {
      const text = clean(e.text);
      if (text) log.results++;
      const final = e.kind === "final";
      one.heard({ alternatives: final && also ? bothWays(text, also, CADDY_NAME) : [text], final });
      if (final) also = "";
    }
  });
  ears.start(id, !opts?.continuous, !!opts?.record, [how, ...(opts?.deafTo ?? []), ...(opts?.call ? ["call"] : []), ...(opts?.own ? [`s${opts.own[0]}`, `n${opts.own[1]}`] : []), ...(isKeen() && how !== "guard" ? ["keen"] : [])].join("-"));
  return () => {
    one.drop();
    clearInterval(look);
    sub.remove();
    ears.stop();
  };
}
