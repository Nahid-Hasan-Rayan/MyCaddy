// NHR - Nahid Hasan Rayan
// ownEars.ts: turns what the app's own speech engine tells into the same events every other recogniser gives
import type { Recognizer } from "./listen";
import { oneSession } from "./micEvents";
import { newListen } from "./voiceLog";

// NHR: one message from the engine; id says which session it belongs to, so a late one from an old session is dropped
export interface EarEvent {
  id: number;
  kind: "open" | "level" | "partial" | "final" | "audio" | "ended";
  text: string;
  level: number;
}

// NHR: the engine's side; the phone's part lives in modules/nhr-ears
export interface Ears {
  start(id: number, once: boolean, record: boolean): void;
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
  const log = newListen(opts?.record ? "recorded" : opts?.continuous ? "long" : "phrase", began);
  const one = oneSession(on, OPEN_MS);
  const sub = ears.on((e) => {
    if (e.id !== id) return;
    if (e.kind === "open") {
      log.openMs = Date.now() - began;
      one.start();
      one.ready();
    } else if (e.kind === "level") {
      log.loudest = Math.max(log.loudest ?? -9, e.level);
      one.level(e.level);
    } else if (e.kind === "audio") one.audio(e.text);
    else if (e.kind === "ended") {
      if (e.text) log.error = e.text;
      sub.remove();
      if (e.text) one.error(e.text);
      else one.end();
    } else {
      const text = clean(e.text);
      if (text) log.results++;
      one.heard({ alternatives: [text], final: e.kind === "final" });
    }
  });
  ears.start(id, !opts?.continuous, !!opts?.record);
  return () => {
    one.drop();
    sub.remove();
    ears.stop();
  };
}
