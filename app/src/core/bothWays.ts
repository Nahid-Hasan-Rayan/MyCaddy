// NHR - Nahid Hasan Rayan
// bothWays.ts: one sentence written down twice, once from the caddy's name on and once without a break; a word lost in one is often in the other
import { calledIn } from "./mishear";
import { tidy } from "./assistant";
import { nearest } from "./soundalike";

const HI = /^(?:hey|hay|hi|he|ok|okay|yo|hello)[ ,.]+/i;
const bare = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, "").trim();

// NHR: what may have been said after the name, best first; the name itself is often written as other words, but it was heard, so it is there
export function afterName(whole: string, name: string): string[] {
  const t = bare(whole);
  if (!t) return [];
  const out: string[] = [];
  const add = (x: string) => {
    const k = bare(x);
    if (k && !out.some((o) => tidy(o) === tidy(k))) out.push(k);
  };
  const hit = calledIn(t, name);
  if (hit) {
    add(hit.slice(name.length));
    return out;
  }
  // NHR: "He mainly. I got a five": a mark after the first few words is where the name ended
  const mark = /^(?:[^\s,.!?]+ ){0,3}[^\s,.!?]+[,.!?] +(.+)$/.exec(t.replace(HI, ""));
  if (mark) add(mark[1]!);
  const words = t.replace(HI, "").split(/\s+/);
  for (const n of [1, 2]) if (words.length > n + 1) add(words.slice(n).join(" "));
  return out;
}

// NHR: every way the sentence was written, the one that starts at the name first
export function bothWays(fresh: string, whole: string, name: string): string[] {
  const first = bare(fresh);
  return [...(first ? [first] : []), ...afterName(whole, name).filter((x) => tidy(x) !== tidy(first))];
}

// NHR: the way that means something for certain, then one that may mean something, then the one nearest to a request, then simply the first
export function bestWay(ways: string[], sure: (t: string) => boolean, maybe: (t: string) => boolean): string {
  const known = ways.find(sure) ?? ways.find(maybe);
  if (known !== undefined) return known;
  const near = ways.map((w) => ({ w, d: nearest(w)?.d ?? 9 })).sort((a, b) => a.d - b.d)[0];
  return near && near.d < 9 ? near.w : ways[0] ?? "";
}
