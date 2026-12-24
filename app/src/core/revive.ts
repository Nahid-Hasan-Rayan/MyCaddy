// NHR - Nahid Hasan Rayan
// revive.ts: notices when the microphone is open but the caddy hears nothing, so it can restart its ears by itself
import { signal } from "../live";

// NHR: what is wrong: no sound at all, no message from the engine, or a voice that never becomes words
export type Sick = "silent" | "stuck" | "wordless";
// NHR: counts up each time; the reason is for the voice check
export const sick = signal<{ n: number; why: Sick }>({ n: 0, why: "silent" });

// NHR: limits (proposals): a real room is never perfectly silent, and a voice this loud should have given a word
const NOTHING = -8;
const VOICE = 3.5;
const SILENT_MS = 15_000;
const STUCK_MS = 10_000;
const WORDLESS_MS = 12_000;
// NHR: a restart that did not help is not tried over and over; another app, or a phone call, may have the microphone
const WAIT_MS = [0, 60_000, 300_000];
let tries = 0;
let lastTry = 0;

// NHR: after a restart the name is let through more easily for this long
const KEEN_MS = 60_000;
let keenUntil = 0;
export const beKeen = (now = Date.now()): void => void (keenUntil = now + KEEN_MS);
export const isKeen = (now = Date.now()): boolean => now < keenUntil;

// NHR: words came through, so the ears are well again
export const heardWell = (): void => void (tries = 0);

// NHR: one listening session; words says whether everything said should turn into words, or only what follows the name
export class EarWatch {
  private opened = 0;
  private last = 0;
  private quietSince = 0;
  private voice = 0;
  constructor(private readonly words: boolean) {}

  open(now: number): void {
    this.opened = this.last = now;
  }

  level(x: number, now: number): void {
    if (x > NOTHING) this.quietSince = 0;
    else this.quietSince ||= now;
    // NHR: only the time since the last message counts, and never more than half a second of it
    if (x >= VOICE) this.voice += Math.min(500, now - this.last);
    this.last = now;
  }

  // NHR: the name or a word was made out
  word(): void {
    this.voice = 0;
    heardWell();
  }

  check(now: number): Sick | null {
    if (!this.opened) return null;
    if (now - this.last > STUCK_MS) return "stuck";
    if (this.quietSince && now - this.quietSince > SILENT_MS) return "silent";
    return this.words && this.voice > WORDLESS_MS ? "wordless" : null;
  }
}

// NHR: tells the app to restart the ears, unless that was tried a moment ago
export function tellSick(why: Sick, now = Date.now()): boolean {
  if (tries && now - lastTry < WAIT_MS[Math.min(tries, WAIT_MS.length - 1)]!) return false;
  tries++;
  lastTry = now;
  sick.set({ n: sick.get().n + 1, why });
  return true;
}
