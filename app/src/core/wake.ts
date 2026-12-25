// NHR - Nahid Hasan Rayan
// wake.ts: waits for the caddy's name with one long listening session, and hands over what was said from the name on
import type { Heard, Recognizer, Unavailable } from "./listen";
import { calledIn } from "./mishear";
import { everHeard } from "./voiceLog";
import { isEcho, MAX_FAULTS, micFresh, micStep } from "./session";

// NHR: what the waiting microphone is doing: off, waiting, name heard and still listening, or the reason it cannot
export type Waiting = "off" | "waiting" | "called" | Unavailable | "keeps_stopping";

// NHR: after the name, a pause this long ends the sentence even when the phone does not say so
export const PAUSE_MS = 1600;
// NHR: a quiet session is started afresh now and then, in case the phone stopped listening without telling
export const RENEW_MS = 120_000;
// NHR: until this phone has given its first word, a session is renewed sooner, so another way of listening gets its turn
export const FIRST_MS = 20_000;

// NHR: after the name alone, this long to go on before the caddy answers "Yes?"
export const GO_ON_MS = 2200;

// NHR: a sentence after the name that never seems to end is taken as it is after this long without a new word
export const LAST_MS = 4500;

export interface WakeParts {
  mic: Recognizer;
  lang: "en" | "ms";
  name: string;
  // NHR: false while the caddy talks or the app is not on screen
  free(): boolean;
  said(): { text: string; ts: number }[];
  show(w: Waiting): void;
  wake(text: string): void;
  // NHR: of two ways the same sentence was written, the one that means something
  pick?(ways: string[]): string;
  // NHR: the words so far, so the golfer sees them arrive
  hear?(text: string): void;
  // NHR: what was said, without the caddy's own words heard back; began is when the first word arrived
  notMine?(words: string, began: number): string;
  // NHR: told the moment the name is known, before the rest of the sentence
  called?(): void;
}

// NHR: starts waiting; nudge is called when the caddy stops or starts talking or the app returns, stop ends it for good
export function waitForName(o: WakeParts): { nudge(): void; stop(): void } {
  let over = false;
  // NHR: the whole call as it was said, so the golfer sees that "Hey" was heard too
  const call = `Hey ${o.name}`;
  const pick = (ways: string[]) => (ways.length > 1 && o.pick ? o.pick(ways) : ways[0] ?? "");
  let close: (() => void) | null = null;
  let turn = 0;
  let health = micFresh();
  let next: ReturnType<typeof setTimeout> | undefined;
  let pause: ReturnType<typeof setTimeout> | undefined;
  let renew: ReturnType<typeof setTimeout> | undefined;

  const rest = () => {
    turn++;
    clearTimeout(next);
    clearTimeout(pause);
    clearTimeout(renew);
    close?.();
    close = null;
  };
  const again = (ms: number) => {
    rest();
    if (!over) next = setTimeout(() => void open(), ms);
  };
  const hand = (text: string) => {
    if (over) return;
    over = true;
    rest();
    o.wake(text.startsWith(o.name) ? `Hey ${text}` : text);
  };

  const open = async () => {
    if (over || !o.free()) return;
    const mine = ++turn;
    const r = await o.mic.ready(o.lang).catch(() => ({ ok: false as const, why: "no_service" as const }));
    if (over || mine !== turn) return;
    if (!r.ok) return o.show(r.why);
    if (!o.free()) return;
    o.show("waiting");
    const began = Date.now();
    let called = "";
    let ended = false;
    const finish = (error: string | null) => {
      if (ended || over || mine !== turn) return;
      ended = true;
      if (called) return hand(called);
      health = micStep(health, { error, heard: false, lasted: Date.now() - began });
      if (error === "not-allowed") return (rest(), o.show("no_permission"));
      if (error === "language-not-supported") return (rest(), o.show("no_offline_pack"));
      if (health.hard >= MAX_FAULTS) return (rest(), o.show("keeps_stopping"));
      again(health.hard ? 1500 : 250);
    };
    // NHR: the app's own ears know the name by its sound; what comes after it is the whole sentence
    const bySound = !!o.mic.knowsName?.();
    let after = "";
    let first = 0;
    // NHR: the caddy's own last words can sound like its name; then nobody called, and the waiting goes on
    const meant = (words: string): boolean => {
      if (!words || !o.notMine) return true;
      const left = o.notMine(words, first || Date.now());
      if (!left) return (again(100), o.show("waiting"), false);
      after = left;
      called = sentence();
      return true;
    };
    const sentence = () => (after ? `${call}, ${after}` : call);
    close = o.mic.listen(o.lang, [`Hey ${o.name}`, o.name, `${o.name} how far`, `${o.name} what club`, "caddy"], {
      heard: (h: Heard) => {
        if (ended || over || mine !== turn) return;
        if (bySound) {
          if (!called) return;
          after = (h.final ? pick(h.alternatives) : h.alternatives[0]) || after;
          called = sentence();
          if (after) o.hear?.(called);
          clearTimeout(pause);
          first ||= Date.now();
          if (h.final) return void (meant(after) && hand(called));
          return void (pause = setTimeout(() => hand(called), LAST_MS));
        }
        const hit = h.alternatives.map((a) => (isEcho(a, o.said(), Date.now()) ? null : calledIn(a, o.name))).find((x) => x);
        if (hit) {
          if (!called) o.show("called");
          called = hit;
          clearTimeout(pause);
          if (h.final) return hand(hit);
          pause = setTimeout(() => hand(called), PAUSE_MS);
        } else if (h.final && called) hand(called);
      },
      // NHR: the name was not known by its sound, but it may be in the written words; both ways count
      aside: (h: Heard) => {
        if (ended || over || mine !== turn || !bySound) return;
        const text = h.alternatives[0] ?? "";
        const hit = isEcho(text, o.said(), Date.now()) ? null : calledIn(text, o.name);
        if (!hit && !called) return;
        if (!called) {
          o.show("called");
          o.called?.();
        }
        if (o.lang !== "en") return hand(o.name);
        after = hit ? hit.slice(o.name.length).replace(/^[^\p{L}\p{N}]+/u, "") : text;
        called = sentence();
        if (after) o.hear?.(called);
        clearTimeout(pause);
        if (h.final && after) return hand(called);
        pause = setTimeout(() => hand(called), h.final ? GO_ON_MS : LAST_MS);
      },
      name: () => {
        if (ended || over || mine !== turn) return;
        o.show("called");
        o.called?.();
        // NHR: the engine's words are in English; in Malay the talk opens at once and the phone's own service listens
        if (o.lang !== "en") return hand(o.name);
        called = call;
        after = "";
        clearTimeout(pause);
        pause = setTimeout(() => hand(called), 2 * LAST_MS);
      },
      // NHR: only the name, unless the second way of writing it down holds a request
      alone: (ways) => {
        if (ended || over || mine !== turn) return;
        after = ways?.length ? pick(["", ...ways]) : "";
        hand(sentence());
      },
      ended: () => finish(null),
      failed: (w) => finish(w),
    }, { continuous: bySound || !health.single, ...(bySound ? { how: "wait" as const } : {}) });
    renew = setTimeout(() => !called && again(100), bySound || everHeard() ? RENEW_MS : FIRST_MS);
  };

  void open();
  return {
    nudge() {
      if (over) return;
      if (o.free()) again(400);
      else rest();
    },
    stop() {
      over = true;
      rest();
      o.show("off");
    },
  };
}
