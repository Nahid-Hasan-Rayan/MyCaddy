// NHR - Nahid Hasan Rayan
// oneVoice.ts: one question, one answer, one voice: turns are numbered so late work is dropped, and the microphone can tell when the caddy talks
import type { Speaker } from "../ports";
import { signal, type Signal } from "../live";

// NHR: numbered turns; only the newest one counts, so a late or doubled one can do nothing
export function turns() {
  let n = 0;
  return { next: () => ++n, is: (k: number) => k === n };
}

// NHR: how long a reply may take at most, for a phone that never says it has finished
export const talkLimit = (text: string, rate = 1): number => 4000 + (text.length * 130) / Math.max(0.5, rate);

// NHR: a speaker that shows when it is talking, whoever asked it to, so the microphone can close its ears
export interface HeardSpeaker extends Speaker {
  talking: Signal<boolean>;
  // NHR: the words being spoken now, so the ears do not take the caddy's own words for the golfer's
  line(): string;
  // NHR: hold the sentence while the golfer may be talking; carryOn finishes it. hold gives false when it cannot be held
  hold(): boolean;
  carryOn(): void;
}

// NHR: a held sentence is given up after this long
export const HOLD_MS = 20_000;

// NHR: wraps the phone's speaker; a new sentence takes over from the last, and only the newest one can say "finished"
export function hearSpeaker(inner: Speaker): HeardSpeaker {
  const turn = turns();
  const talking = signal(false);
  let settle: (() => void) | null = null;
  let line = "";
  let held = false;
  let arm: ((ms: number) => void) | null = null;
  return {
    talking,
    line: () => line,
    get rate() { return inner.rate; },
    set rate(v) { inner.rate = v; },
    get calm() { return inner.calm; },
    set calm(v) { inner.calm = v; },
    prepare: () => inner.prepare?.(),
    say(text, lang, done) {
      const mine = turn.next();
      settle?.();
      held = false;
      line = text;
      talking.set(true);
      let over = false;
      const end = () => {
        if (over) return;
        over = true;
        clearTimeout(guard);
        if (turn.is(mine)) {
          held = false;
          arm = null;
          settle = null;
          talking.set(false);
        }
        done?.();
      };
      let guard = setTimeout(end, talkLimit(text, inner.rate));
      arm = (ms) => {
        clearTimeout(guard);
        guard = setTimeout(end, ms);
      };
      settle = end;
      inner.say(text, lang, end);
    },
    hold() {
      if (held) return true;
      if (!settle || !inner.pause?.()) return false;
      held = true;
      arm?.(HOLD_MS);
      return true;
    },
    carryOn() {
      if (!held) return;
      held = false;
      arm?.(talkLimit(line, inner.rate));
      inner.resume?.();
    },
    hush: (ms) => inner.hush?.(ms),
    like: (text) => inner.like?.(text) ?? null,
    stop() {
      inner.stop();
      settle?.();
    },
  };
}
