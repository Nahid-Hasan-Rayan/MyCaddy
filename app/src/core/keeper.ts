// NHR - Nahid Hasan Rayan
// keeper.ts: makes sure the caddy really is listening whenever it should be, by watching for sound itself and not for what the app believes
import { signal } from "../live";

// NHR: the last time real sound came from the microphone; a working microphone is never perfectly silent, not even in a quiet room
let heardAt = 0;
export const pulse = (level: number, now = Date.now()): void => {
  if (level > -8) heardAt = now;
};
export const lastPulse = (): number => heardAt;

// NHR: no sound for this long means the microphone is dead, or was never opened
export const DEAD_MS = 4000;
// NHR: a fresh engine may need this long before the first sound
const LOADING_MS = 25_000;
// NHR: an answer still being worked out after this long is given up
export const STUCK_MS = 25_000;
// NHR: every third try loads the speech engine again; after six, tries come further apart, but they never stop
const HEAVY = 3;
const MANY = 6;
const REST_MS = 15_000;

// NHR: what the keeper is told each second
export interface Now {
  // NHR: the golfer expects to be heard: a talk is going or the name is waited for, and nothing else holds the microphone
  should: boolean;
  talking: boolean;
  busy: boolean;
  ready: boolean;
  // NHR: a listener for words is really open; the sound alone does not prove it, because thunder is listened for in the same sound
  open?: boolean;
}
// NHR: what it does about it
export interface Acts {
  reopen(): void;
  restart(): void;
  free(): void;
}

// NHR: true while the microphone gives nothing in spite of several tries, so the screen can say so plainly
export const deafNow = signal(false);

// NHR: keeper; one look a second
export class Keeper {
  private from = 0;
  private busyFrom = 0;
  private tries = 0;
  constructor(private readonly act: Acts) {}

  look(now: number, s: Now): "ok" | "reopen" | "restart" | "free" {
    if (s.busy) {
      this.busyFrom ||= now;
      if (now - this.busyFrom > STUCK_MS) {
        this.busyFrom = 0;
        this.act.free();
        return "free";
      }
    } else this.busyFrom = 0;
    if (!s.should || s.talking || s.busy) {
      this.from = 0;
      return "ok";
    }
    this.from ||= now;
    if (heardAt > this.from && s.open !== false) {
      this.from = heardAt;
      this.tries = 0;
      deafNow.set(false);
    }
    const wait = !s.ready ? LOADING_MS : this.tries >= MANY ? REST_MS : DEAD_MS;
    if (now - this.from < wait) return "ok";
    this.from = now;
    this.tries++;
    if (this.tries >= 2) deafNow.set(true);
    if (this.tries % HEAVY === 0 || !s.ready) {
      this.act.restart();
      return "restart";
    }
    this.act.reopen();
    return "reopen";
  }
}
