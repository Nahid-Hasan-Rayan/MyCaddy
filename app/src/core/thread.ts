// NHR - Nahid Hasan Rayan
// thread.ts: the whole conversation as one list: what is kept on the phone, and what was said just now
import { LEFT_OUT } from "./memory";

// NHR: one bubble
export interface Said {
  ts: number;
  who: "me" | "caddy";
  text: string;
  // NHR: this bubble starts a new day
  day?: boolean;
}

const NEAR_MS = 60_000;
const dayOf = (ts: number) => new Date(ts).setHours(0, 0, 0, 0);

// NHR: newest first, ready for a list that grows from the bottom; a line that is already kept is not shown twice
export function thread(journal: readonly { ts: number; me: string; caddy: string }[], live: readonly { ts: number; who: string; text: string }[]): Said[] {
  const out: Said[] = [];
  const kept = new Map<string, number[]>();
  const put = (ts: number, who: Said["who"], text: string) => {
    if (!text) return;
    out.push({ ts, who, text });
    kept.set(`${who}${text}`, [...(kept.get(`${who}${text}`) ?? []), ts]);
  };
  for (const j of journal) {
    put(j.ts, "me", j.me);
    // NHR: the answer stands after its question, even when both were written down in the same moment
    put(j.ts + 1, "caddy", j.caddy);
  }
  for (const l of live) {
    if ((l.who !== "me" && l.who !== "caddy") || !l.text) continue;
    const at = kept.get(`${l.who}${l.text}`), i = at?.findIndex((t) => Math.abs(t - l.ts) < NEAR_MS) ?? -1;
    if (i >= 0) at!.splice(i, 1);
    // NHR: what was private is shown as private, not a second time in full
    else if (!(l.who === "me" && journal.some((j) => j.me === LEFT_OUT && Math.abs(j.ts - l.ts) < NEAR_MS))) out.push({ ts: l.ts, who: l.who, text: l.text });
  }
  out.sort((a, b) => a.ts - b.ts);
  return out.map((x, i) => (i === 0 || dayOf(out[i - 1]!.ts) !== dayOf(x.ts) ? { ...x, day: true } : x)).reverse();
}
