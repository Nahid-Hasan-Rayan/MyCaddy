// NHR - Nahid Hasan Rayan
// voiceLog.ts: what the phone's speech service did, step by step, so a silent microphone can be explained; no words and no sound are kept
export interface Listen {
  at: number;
  mode: "long" | "phrase" | "recorded" | "wait" | "guard" | "teach";
  // NHR: milliseconds until the microphone was really open, or null when it never was
  openMs: number | null;
  loudest: number | null;
  results: number;
  blanks: number;
  error: string | null;
  // NHR: how often the caddy's name was known by its sound
  names?: number;
  // NHR: how sure the best moment was for the name and for "stop", from 0 to 1, and how many other sentences were written down
  name?: number;
  stop?: number;
  asides?: number;
}

// NHR: louder than this is a voice or a clap close by, not a quiet room (proposal; Android's scale runs from about -2 to 10)
export const SOUND = 3;

const KEEP = 24;
let list: Listen[] = [];

// NHR: a new listen; the adapter fills it in as events arrive
export function newListen(mode: Listen["mode"], now: number): Listen {
  const l: Listen = { at: now, mode, openMs: null, loudest: null, results: 0, blanks: 0, error: null };
  list = [...list, l].slice(-KEEP);
  return l;
}
// NHR: the latest listen, if any
export const lastListen = (): Listen | null => list[list.length - 1] ?? null;
// NHR: true once this phone has turned any speech into words since the app was opened
export const everHeard = (): boolean => list.some((l) => l.results > 0);
// NHR: a phone whose long sessions hear sound but never give a word is asked for one phrase at a time instead
export function longIsDeaf(): boolean {
  const l = list.filter((x) => x.mode === "long");
  return l.filter((x) => (x.loudest ?? -9) >= SOUND || x.blanks > 0).length >= 2 && !l.some((x) => x.results > 0);
}
// NHR: for tests
export const clearListens = () => void (list = []);

// NHR: why nothing was understood, in words the golfer can act on
export function silentWhy(l: Listen | null, name: string): string {
  if (!l || l.openMs === null) return l?.error && l.error !== "no-start" ? codeWhy(l.error) : "The phone did not open its microphone. Close other apps that use it, such as a call or a recorder, then try again.";
  if (l.error && !["no-speech", "speech-timeout", "nomatch"].includes(l.error)) return codeWhy(l.error);
  if (l.loudest !== null && l.loudest < SOUND) return "The microphone is open, but no sound reached it. Swipe down from the top of the phone and check that Mic access is on, and that no Bluetooth earphones are connected.";
  return `I heard a sound, but the phone could not turn it into words. Say it in a sentence: "${name}, how far?" You can also always say "Caddy".`;
}

function codeWhy(code: string): string {
  if (code === "audio-capture") return "Another app is using the microphone. Close it, then try again.";
  if (code === "busy" || code === "too-many-requests" || code === "client") return "The phone's speech service is busy. Wait a few seconds, then try again.";
  if (code === "service-not-allowed" || code === "not-allowed") return "The microphone is not allowed. Open the phone's settings, Apps, MyCaddy, Permissions, and allow it.";
  if (code === "engine" || code === "no-start") return "The speech engine did not start. Close the app fully and open it again.";
  if (code === "language-not-supported") return "Offline English speech is not installed on this phone.";
  if (code === "network") return "The phone's speech service stopped answering. Restart the phone, then try again.";
  return `The phone's speech service gave an error (${code}). Try again, and share the voice check if it stays.`;
}

// NHR: the voice check as text, for the golfer to share by hand
export function voiceReport(head: string[]): string {
  return [...head, ...list.map((l, i) => `${i + 1}. ${l.mode}: ${l.openMs === null ? "never opened" : `open after ${l.openMs} ms`}, loudest ${l.loudest === null ? "not told" : l.loudest.toFixed(1)}, ${l.results} results, ${l.blanks} blank${l.names ? `, ${l.names} name` : ""}${l.name ? `, name ${l.name.toFixed(2)}` : ""}${l.stop ? `, stop ${l.stop.toFixed(2)}` : ""}${l.asides ? `, ${l.asides} aside` : ""}${l.error ? `, ${l.error}` : ""}`)].join("\n");
}
