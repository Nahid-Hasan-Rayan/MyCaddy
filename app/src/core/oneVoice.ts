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
}

// NHR: wraps the phone's speaker; a new sentence takes over from the last, and only the newest one can say "finished"
export function hearSpeaker(inner: Speaker): HeardSpeaker {
  const turn = turns();
  const talking = signal(false);
  let settle: (() => void) | null = null;
  let line = "";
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
      line = text;
      talking.set(true);
      let over = false;
      const end = () => {
        if (over) return;
        over = true;
        clearTimeout(guard);
        if (turn.is(mine)) {
          settle = null;
          talking.set(false);
        }
        done?.();
      };
      const guard = setTimeout(end, talkLimit(text, inner.rate));
      settle = end;
      inner.say(text, lang, end);
    },
    hush: (ms) => inner.hush?.(ms),
    like: (text) => inner.like?.(text) ?? null,
    stop() {
      inner.stop();
      settle?.();
    },
  };
}
