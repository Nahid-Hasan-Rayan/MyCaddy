// NHR - Nahid Hasan Rayan
// session.ts: how an always-on microphone behaves: who it answers, when it rests, and how it ignores its own voice
import { tidy } from "./assistant";

// NHR: after the caddy speaks, anything said within this time is taken as part of the conversation
export const FOLLOW_UP_MS = 12_000;

// NHR: what is known about something just heard
export interface Overheard {
  text: string;
  caddyName: string;
  stayOn: boolean;
  understood: boolean;
  waiting: boolean;
  sinceLast: number;
}

// NHR: true when the caddy's name was said
export function named(text: string, caddyName: string): boolean {
  const t = ` ${tidy(text)} `;
  return [tidy(caddyName), "caddy", "kedi"].some((w) => w && t.includes(` ${w} `));
}

// NHR: with the microphone always on, talk between players must be left alone: it is not answered, kept or sent
export function attend(o: Overheard): boolean {
  if (!o.stayOn || o.waiting || o.sinceLast <= FOLLOW_UP_MS || named(o.text, o.caddyName)) return true;
  return o.understood && tidy(o.text).split(" ").length <= 9;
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
    // NHR: words in the same order, two at a time; single shared words such as "how" and "the" prove nothing
    const said1 = ` ${tidy(x.text)} `;
    const pairs = h.slice(1).map((k, i) => ` ${h[i]} ${k} `);
    return pairs.filter((k) => said1.includes(k)).length / pairs.length >= 0.7;
  });
}
