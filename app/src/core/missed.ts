// NHR - Nahid Hasan Rayan
// missed.ts: calls and messages that came during a round: cleaned, joined up, and told only when asked; what a message says is never known here
import { z } from "zod";

// NHR: names come from other people's phones, so they are data to show or say, never words to act on
const plain = (s: string) => s.normalize("NFKC").replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/gu, " ").replace(/https?:\/\/\S+|www\.\S+/gi, " ").replace(/\s+/g, " ").trim();
const NUMBER = /^[+()\d][\d\s()+-]{5,}$/;

// NHR: the name to keep: no counters such as "(3 messages)", and only the last four digits of an unknown number
export function cleanName(raw: string): string {
  const t = plain(raw).replace(/\s*\(\d+ (?:new )?(?:messages?|mesej)\)\s*:?/gi, "").replace(/^(?:missed (?:voice |video )?call(?: from)?|panggilan tidak dijawab(?: daripada)?)\s*:?\s*/i, "").trim();
  if (NUMBER.test(t)) return `number ending ${t.replace(/\D/g, "").slice(-4)}`;
  return t.replace(/\d(?:[\s-]?\d){6,}/g, (n) => `number ending ${n.replace(/\D/g, "").slice(-4)}`).slice(0, 40);
}

// NHR: what the phone hands over; anything else in it is dropped
const Raw = z.object({ id: z.string().max(400), kind: z.enum(["call", "missed", "message"]), who: z.string().max(200), app: z.string().max(80), at: z.number().finite().min(0) });
// NHR: one person's calls or messages in one app, counted
export const Missed = z.object({ kind: z.enum(["call", "message"]), who: z.string().max(60), app: z.string().max(40), first: z.number(), last: z.number(), n: z.number().int().min(1) });
// NHR: missed type
export type Missed = z.infer<typeof Missed>;
// NHR: the record of the latest round
export const MissedLog = z.object({ roundId: z.string(), items: z.array(Missed).max(200) });
// NHR: missed log type
export type MissedLog = z.infer<typeof MissedLog>;

// NHR: a ringing call and the "missed call" notice after it are one call
export const SAME_CALL_MS = 3 * 60_000;

// NHR: add what arrived; the same person again is counted, not listed twice
export function addArrivals(items: Missed[], raw: unknown[]): Missed[] {
  const out = items.map((x) => ({ ...x }));
  const seen = raw.map((r) => Raw.safeParse(r)).flatMap((r) => (r.success ? [r.data] : [])).sort((a, b) => a.at - b.at);
  for (const a of seen) {
    const kind = a.kind === "message" ? "message" : "call";
    const who = cleanName(a.who) || "someone";
    const app = plain(a.app).slice(0, 40);
    const old = out.find((x) => x.kind === kind && x.who.toLowerCase() === who.toLowerCase() && (x.app === app || kind === "call"));
    if (!old) out.push({ kind, who, app, first: a.at, last: a.at, n: 1 });
    else {
      if (!(kind === "call" && a.at - old.last < SAME_CALL_MS)) old.n++;
      old.last = Math.max(old.last, a.at);
    }
  }
  return out.sort((a, b) => a.last - b.last).slice(-200);
}

// NHR: which ones a question is about
export type MissedKind = "call" | "message" | "all";

const time = (ts: number) => new Date(ts).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const list = (l: string[], and: string) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} ${and} ${l[l.length - 1]}`);

// NHR: the answer to "any calls or messages?": who, how many and when; never what was written
export function sayMissed(items: Missed[], kind: MissedKind, ms: boolean): string {
  const part = (k: "call" | "message") => {
    const mine = items.filter((x) => x.kind === k).sort((a, b) => b.last - a.last);
    const n = mine.reduce((a, x) => a + x.n, 0);
    const word = k === "call" ? (ms ? "panggilan" : n === 1 ? "call" : "calls") : ms ? "mesej" : n === 1 ? "message" : "messages";
    if (!n) return ms ? `Tiada ${word}.` : `No ${k === "call" ? "calls" : "messages"}.`;
    const who = mine.slice(0, 4).map((x) => `${x.who}${x.n > 1 ? (ms ? `, ${x.n} kali` : `, ${x.n} times`) : ""} ${ms ? "pada" : "at"} ${time(x.last)}`);
    const more = mine.length > 4 ? (ms ? ` Dan ${mine.length - 4} lagi.` : ` And ${mine.length - 4} more.`) : "";
    return `${n} ${word}: ${list(who, ms ? "dan" : "and")}.${more}`;
  };
  if (!items.length) return ms ? "Tiada panggilan atau mesej semasa anda bermain." : "No calls or messages while you played.";
  return kind === "all" ? `${part("call")} ${part("message")}` : part(kind);
}
