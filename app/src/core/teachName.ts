// NHR - Nahid Hasan Rayan
// teachName.ts: records the golfer saying the caddy's name a few times and lets the phone learn from it; every recording is deleted afterwards
import type { Recognizer } from "./listen";

// NHR: how to say it each time, so that near, quick, soft and far are all learned; the last word on what helps is a field test (proposal)
export const WAYS = ["the way you normally say it", "once more, the same way", "a bit quicker", "a bit louder", "softly", "with the phone at arm's length"] as const;
// NHR: this many must fit together before anything is kept; the same number is in Mine.kt
export const LEAST = 4;
const REST_MS = 500;
const EMPTY = 4;

export interface TeachParts {
  mic: Pick<Recognizer, "listen" | "teach">;
  // NHR: open is told when the golfer may speak, done after each recording
  ask(n: number, open: boolean): void;
  level?(db: number): void;
  learning(): void;
  remove(uri: string): void;
  wait(ms: number): Promise<void>;
  gone(): boolean;
}
export type Taught = { ok: true; fits: number } | { ok: false; why: "silent" | "different" | "gone" };

// NHR: one recording, or null when nobody spoke
const once = (o: TeachParts, n: number): Promise<string | null> => new Promise((done) => {
  let uri: string | null = null;
  const end = () => (close(), done(uri));
  const close = o.mic.listen("en", [], { open: () => o.ask(n, true), level: o.level, audio: (u) => (uri = u), heard() {}, ended: () => setTimeout(end, 0), failed: () => setTimeout(end, 0) }, { continuous: true, sure: true, how: "teach" });
});

// NHR: all six, then the learning; nothing is changed unless enough of them sound alike
export async function teachName(o: TeachParts): Promise<Taught> {
  const uris: string[] = [];
  let empty = 0;
  try {
    while (uris.length < WAYS.length) {
      if (o.gone()) return { ok: false, why: "gone" };
      o.ask(uris.length, false);
      await o.wait(REST_MS);
      const uri = await once(o, uris.length);
      if (uri) uris.push(uri);
      else if (++empty >= EMPTY) return { ok: false, why: "silent" };
    }
    if (o.gone()) return { ok: false, why: "gone" };
    o.learning();
    const fits = (await o.mic.teach!(uris).catch(() => [])).filter((x) => x > 0.3).length;
    return fits >= LEAST ? { ok: true, fits } : { ok: false, why: "different" };
  } finally {
    uris.forEach(o.remove);
  }
}
