// NHR - Nahid Hasan Rayan
// learn.ts: how the caddy learns from this golfer: new answers, new wordings and the questions it still cannot answer
import { refuseToKeep, topicOf, type Memory } from "../core/memory";
import { tidy } from "../core/assistant";
import type { Understanding } from "./model";

// NHR: a taught question must be this close, since the answer is the golfer's own and cannot be checked
export const TAUGHT_AT = 0.72;
// NHR: close, but not close enough to be sure: the caddy says which question it is thinking of
export const NEAR_AT = 0.6;
// NHR: a confirmed wording must be nearly the same sentence
export const PHRASE_AT = 0.8;
const KEEP = { asked: 40, taught: 200, phrases: 300 };

// NHR: safety advice comes from published guidance and is never replaced by something overheard
const FIXED = /\b(lightning|thunder\w*|storm|siren|snake|bite|bitten|heat ?stroke|chest|collapse\w*|ambulance|emergency|999|112|safe to (play|drink|shelter)|kilat|guruh|ribut)\b/;

// NHR: why something cannot be taught, or null when it can
export function refuseToLearn(q: string, a: string): "safety" | "secret" | "health" | "private" | null {
  return FIXED.test(tidy(`${q} ${a}`)) ? "safety" : refuseToKeep(q) ?? refuseToKeep(a);
}

const same = (a: string, b: string) => tidy(a) === tidy(b);

// NHR: keep a question the caddy could not answer, newest last
export function keepQuestion(m: Memory, q: string, now: number): Memory {
  const text = q.trim().slice(0, 240);
  if (!text || refuseToKeep(text)) return m;
  return { ...m, asked: [...m.asked.filter((x) => !same(x.q, text)), { ts: now, q: text }].slice(-KEEP.asked) };
}

// NHR: learn an answer; the question leaves the "not learned" list, and a new answer replaces the old one
export function learnAnswer(m: Memory, q: string, a: string, now: number): Memory {
  const question = q.trim().replace(/[?.!]+$/, "").slice(0, 240);
  const answer = a.trim().replace(/\s+/g, " ").slice(0, 240);
  if (!question || !answer || refuseToLearn(question, answer)) return m;
  const topic = topicOf(`${question} ${answer}`);
  return { ...m, asked: m.asked.filter((x) => !same(x.q, question)), taught: [...m.taught.filter((x) => !same(x.q, question)), { ts: now, q: question, a: answer, topic }].slice(-KEEP.taught) };
}

// NHR: the taught answer closest to a question, when it is close enough
export function taughtFor(m: Memory, text: string, brain: Understanding, at = TAUGHT_AT): Memory["taught"][number] | null {
  let best: Memory["taught"][number] | null = null;
  let score = at;
  for (const x of m.taught) {
    const s = same(x.q, text) ? 1 : brain.alike(x.q, text);
    if (s >= score) (best = x), (score = s);
  }
  return best;
}

// NHR: a wording the golfer confirmed becomes one more example of its meaning
export function learnPhrase(m: Memory, text: string, id: string): Memory {
  const t = text.trim().slice(0, 240);
  if (!t || refuseToKeep(t)) return m;
  return { ...m, phrases: [...m.phrases.filter((x) => !same(x.text, t)), { text: t, id }].slice(-KEEP.phrases) };
}
// NHR: undo a wording that turned out wrong
export const unlearnPhrase = (m: Memory, text: string): Memory => ({ ...m, phrases: m.phrases.filter((x) => !same(x.text, text)) });

// NHR: the meaning this golfer has given to a wording, or null
export function phraseFor(m: Memory, text: string, brain: Understanding): string | null {
  let best: string | null = null;
  let score = PHRASE_AT;
  for (const x of m.phrases) {
    const s = same(x.text, text) ? 1 : brain.alike(x.text, text);
    if (s >= score) (best = x.id), (score = s);
  }
  return best;
}

// NHR: "the answer to X is Y" and "when I ask X, say Y", said in one go
export function taughtInOne(said: string): { q: string; a: string } | null {
  const m = said.match(/^(?:the answer (?:to|for)|jawapan (?:untuk|kepada))\s+(.{4,}?)\s*(?:,|:|\bis\b|\bialah\b)\s+(?!the\b.*\bis\b)(.{1,200})$/i) ?? said.match(/^(?:when|if) i ask (?:you )?(.{4,}?),?\s+(?:say|answer|tell me)\s+(.{1,200})$/i);
  return m ? { q: m[1]!.replace(/^["']|["']$/g, ""), a: m[2]! } : null;
}

// NHR: the answer without the words around it: "I think it's Bermuda" becomes "Bermuda"
export function bareAnswer(said: string): string {
  const t = said.trim().replace(/^(?:(?:ok(?:ay)?|well|so|oh|yes|yeah)[, ]+)*/i, "").replace(/^(?:i (?:found out|think|believe|heard)(?: that)?[, ]+)?(?:(?:the answer is|it'?s|it is|that'?s|that is|jawapannya(?: ialah)?|ialah)\s+)?/i, "").replace(/[.!]+$/, "").trim();
  return t ? t[0]!.toUpperCase() + t.slice(1) : "";
}
