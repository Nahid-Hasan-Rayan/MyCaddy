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
    // NHR: the caddy often says: say "turn on online answers"; saying exactly that is an answer, not an echo
    if ([...x.text.matchAll(/"([^"]+)"/g)].some((q) => tidy(q[1]!) === tidy(heard))) return false;
    // NHR: words in the same order, two at a time; single shared words such as "how" and "the" prove nothing
    const said1 = ` ${tidy(x.text)} `;
    const pairs = h.slice(1).map((k, i) => ` ${h[i]} ${k} `);
    return pairs.filter((k) => said1.includes(k)).length / pairs.length >= 0.7;
  });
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
