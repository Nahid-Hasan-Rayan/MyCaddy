// NHR - Nahid Hasan Rayan
// micEvents.ts: sorts the recogniser's events into one listening session, so a late "end" from the last one cannot stop the next
import type { Heard } from "./listen";

// NHR: how long the recogniser may take to start before the session is given up
export const START_MS = 6000;

// NHR: what one session reports
export interface Session {
  heard(h: Heard): void;
  ended(): void;
  failed(why: string): void;
  audio?(uri: string): void;
  // NHR: the microphone is really open now; anything said before this was lost
  open?(): void;
  // NHR: how loud it is, about -2 to 10
  level?(db: number): void;
}

// NHR: events of one session; nothing counts before it has started, and it ends once only
export function oneSession(on: Session, startMs = START_MS) {
  let started = false;
  let over = false;
  let last: string[] = [];
  const close = (f: () => void) => {
    if (over) return;
    over = true;
    clearTimeout(guard);
    f();
  };
  const guard = setTimeout(() => {
    if (!started) close(() => on.failed("no-start"));
  }, startMs);
  return {
    start() {
      if (started || over) return;
      started = true;
      clearTimeout(guard);
    },
    // NHR: told once the service itself says it is ready, which is later than the start
    ready() {
      if (!over) on.open?.();
    },
    level(db: number) {
      if (started && !over) on.level?.(db);
    },
    // NHR: some phones end a phrase with a blank result; the words heard just before are then the result
    heard(h: Heard) {
      if (!started || over) return;
      const words = h.alternatives.filter((a) => a.trim());
      if (words.length) last = h.final ? [] : words;
      else if (h.final && last.length) {
        const kept = last;
        last = [];
        return on.heard({ alternatives: kept, final: true });
      } else return;
      on.heard({ alternatives: words, final: h.final });
    },
    // NHR: something known by its sound alone: the name, or "stop"
    told(f?: () => void) {
      if (started && !over) f?.();
    },
    audio(uri: string) {
      if (started && !over) on.audio?.(uri);
    },
    // NHR: "aborted" is our own doing; any other fault is real even before the start
    error(why: string) {
      if (why === "aborted") {
        if (started) close(on.ended);
      } else close(() => on.failed(why));
    },
    end() {
      if (started) close(on.ended);
    },
    drop() {
      over = true;
      clearTimeout(guard);
    },
  };
}

// NHR: pick the installed speech pack for a language: the wanted region first, then any other region of it
export function packFor(lang: "en" | "ms", wanted: string, installed: string[]): string | null {
  const low = (l: string) => l.toLowerCase().replace("_", "-");
  return installed.find((l) => low(l) === low(wanted)) ?? installed.find((l) => low(l).split("-")[0] === lang) ?? null;
}
