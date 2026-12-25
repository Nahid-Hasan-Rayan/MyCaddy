// NHR - Nahid Hasan Rayan
// session.ts: how an always-on microphone behaves: who it answers, when it rests, and how it ignores its own voice
import { tidy } from "./assistant";
import { nameHeard } from "./mishear";

// NHR: after the caddy speaks, anything said within this time is taken as part of the conversation
export const FOLLOW_UP_MS = 20_000;

// NHR: what is known about something just heard
export interface Overheard {
  text: string;
  caddyName: string;
  stayOn: boolean;
  understood: boolean;
  waiting: boolean;
  sinceLast: number;
  // NHR: the caddy has just asked to be taught an answer, so even one word may be that answer
  teaching?: boolean;
  // NHR: the caddy has just asked for a score and these words make a number, even when they were written as "for" or "to"
  counting?: boolean;
  // NHR: other golfers are in this round, so some talk is between them
  group?: boolean;
}

// NHR: said to somebody who can answer: a question or a request
const ASKS = /^(?:(?:and|so|but|ok|okay|well|hey|hi|please|now|then) )*(?:what|who|whose|where|when|why|which|how|is|are|am|was|were|do|does|did|can|could|will|would|should|shall|may|have|has|tell|show|give|say|explain|spell|sing|play|open|close|help|set|start|take|make|let|repeat|find|check|apa|siapa|bila|mana|kenapa|berapa|boleh|tolong)\b/;

// NHR: true when the caddy's name was said
export function named(text: string, caddyName: string): boolean {
  const t = ` ${tidy(nameHeard(text, caddyName))} `;
  return [tidy(caddyName), "caddy", "kedi"].some((w) => w && t.includes(` ${w} `));
}

const SMALL = new Set("a an the and or but so as at by for from in into it is of on out to up with now then there here this that i you we me my um uh er erm ah oh hmm mm mhm like well just yeah di ke dan ini itu yang la lah tu ni".split(" "));

// NHR: a scrap such as "in" or "now": the tail of a sentence or a noise, never a question
export const isScrap = (text: string): boolean => tidy(text).split(" ").every((w) => !w || SMALL.has(w));

// NHR: the same words again within a moment are one sentence reported twice by the phone
export const SAME_MS = 2000;
// NHR: is repeat
export const isRepeat = (text: string, last: { text: string; ts: number } | null, now: number): boolean => !!last && now - last.ts < SAME_MS && tidy(text) === tidy(last.text);

// NHR: true when a sentence starts with the caddy's name, so it is meant for the caddy whatever it says
export function calledFirst(text: string, caddyName: string): boolean {
  const t = tidy(nameHeard(text, caddyName)).replace(/^(hey|hi|ok|okay|yo|hello) /, "");
  return [tidy(caddyName), "caddy", "kedi"].some((w) => w && (t === w || t.startsWith(`${w} `)));
}

// NHR: with the microphone always on, talk between players must be left alone: it is not answered, kept or sent
export function attend(o: Overheard): boolean {
  if (named(o.text, o.caddyName) || o.teaching || o.counting) return true;
  if (isScrap(o.text)) return false;
  // NHR: one word that means nothing to the caddy is a misheard scrap too
  if (!o.understood && !o.waiting && tidy(o.text).split(" ").length < 2) return false;
  if (!o.stayOn || o.waiting || o.sinceLast <= FOLLOW_UP_MS || named(o.text, o.caddyName)) return true;
  const words = tidy(o.text).split(" ").length;
  // NHR: alone on the course there is nobody else to talk to, so a whole question or request needs no name; in a group it must be something the caddy knows
  return o.group ? o.understood && words <= 9 : words <= 25 && (o.understood || (words >= 3 && ASKS.test(tidy(o.text))));
}

// NHR: silence never ends a session; the pause between tries grows a little to save battery
export function restMs(misses: number): number {
  return misses < 2 ? 250 : misses < 6 ? 700 : 1500;
}

// NHR: true when the words heard are mostly what the caddy itself just said through the speaker
export function isEcho(heard: string, said: { text: string; ts: number }[], now: number): boolean {
  const h = tidy(heard).split(" ").filter(Boolean);
  if (h.length < 4) return false;
  return said.some((x) => {
    if (now - x.ts > 20_000) return false;
    // NHR: the caddy often says: say "turn on online answers"; saying exactly that is an answer, not an echo
    if ([...x.text.matchAll(/"([^"]+)"/g)].some((q) => tidy(q[1]!) === tidy(heard))) return false;
    // NHR: words in the same order, two at a time; single shared words such as "how" and "the" prove nothing
    const said1 = ` ${tidy(x.text)} `;
    const pairs = h.slice(1).map((k, i) => ` ${h[i]} ${k} `);
    return pairs.filter((k) => said1.includes(k)).length / pairs.length >= 0.7;
  });
}

// NHR: which of the two words known by sound are in what the caddy is saying itself
export function ownWords(line: string, caddyName: string): ("name" | "stop")[] {
  const t = ` ${tidy(line)} `;
  return [...(t.includes(` ${tidy(caddyName)} `) ? (["name"] as const) : []), ...(/ (stop|stopped|stops|shop|top|wait|waits|waiting|pause|pauses|enough|quiet|hold on|shut up) /.test(t) ? (["stop"] as const) : [])];
}

// NHR: how well listening is going: faults in a row, sessions that ended at once, and whether to listen one phrase at a time
export interface MicHealth {
  hard: number;
  quick: number;
  single: boolean;
}
// NHR: start of a session
export const micFresh = (): MicHealth => ({ hard: 0, quick: 0, single: false });
// NHR: this many faults in a row and the caddy says so instead of trying silently for ever
export const MAX_FAULTS = 5;
const SILENCE = ["no-speech", "speech-timeout", "no-match", "nomatch"];

// NHR: true when an error only means that nobody spoke
export const isSilence = (error: string | null) => !error || SILENCE.includes(error);

// NHR: after each listening session: silence is normal, faults are counted, and long sessions that keep failing become single phrases
export function micStep(h: MicHealth, e: { error: string | null; heard: boolean; lasted: number }): MicHealth {
  if (e.heard) return { ...h, hard: 0, quick: 0 };
  const hard = isSilence(e.error) ? 0 : h.hard + 1;
  const quick = e.lasted < 1500 ? h.quick + 1 : 0;
  return { hard, quick, single: h.single || hard >= 2 || quick >= 3 };
}
