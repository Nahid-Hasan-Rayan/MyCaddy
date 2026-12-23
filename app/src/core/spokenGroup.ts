// NHR - Nahid Hasan Rayan
// spokenGroup.ts: group rounds by voice: starting, joining with a spoken code, letting people in, locking and leaving
import { parseInvite } from "./lobby";

// NHR: what can be asked of a group by voice
export type GroupAct =
  | { act: "start" | "invite" | "leave" | "lock" | "unlock" | "who" | "code" }
  | { act: "join"; code: string | null }
  | { act: "let" | "deny"; name: string };

const SAY: Record<string, string> = {
  two: "2", to: "2", too: "2", three: "3", four: "4", for: "4", five: "5", six: "6", seven: "7", eight: "8", ate: "8", nine: "9", dua: "2", tiga: "3", empat: "4", lima: "5", enam: "6", tujuh: "7", lapan: "8", sembilan: "9",
  alpha: "A", alfa: "A", bravo: "B", charlie: "C", delta: "D", echo: "E", foxtrot: "F", golf: "G", hotel: "H", juliet: "J", kilo: "K", mike: "M", november: "N", papa: "P", quebec: "Q", romeo: "R", sierra: "S", tango: "T", uniform: "U", victor: "V", whiskey: "W", xray: "X", yankee: "Y", zulu: "Z",
  bee: "B", be: "B", see: "C", sea: "C", dee: "D", gee: "G", jay: "J", kay: "K", em: "M", en: "N", pee: "P", queue: "Q", cue: "Q", are: "R", tea: "T", tee: "T", you: "U", vee: "V", why: "Y", zed: "Z", zee: "Z",
};

// NHR: a spoken code: letters, digits, spelling words, or the code run together
export function spokenCode(t: string): string | null {
  const raw = t.split(" ").filter(Boolean).map((w) => SAY[w] ?? w).join("");
  return parseInvite(raw);
}

// NHR: read a code out one character at a time
export const spellCode = (code: string): string => code.split("").join(" ");

// NHR: the request, or null; t is already tidy
export function groupAct(t: string): GroupAct | null {
  let m = t.match(/^(?:please )?(?:let|allow|approve|accept|admit|add|benarkan|terima)(?: (.+?))?(?: (?:in|join|to join|into the group|request|s request|masuk))+(?: (?:please|now))?$/) ?? t.match(/^(?:please )?(?:approve|accept|admit|benarkan|terima)(?: (.+))?$/);
  const who = (x?: string) => (x ?? "").replace(/\b(the|join|request|requests|group|him|her|them|it|that|this|player|person|everyone|dia|permintaan)\b/g, " ").replace(/\s+/g, " ").trim();
  if (m && !/\b(terms|privacy|score|voice)\b/.test(t)) return { act: "let", name: who(m[1]) };
  m = t.match(/^(?:please )?(?:(?:do not|don t|dont) let|reject|decline|deny|refuse|turn away|tolak)(?: (.+?))?(?: (?:in|join|request|s request|away|masuk))*$/);
  if (m) return { act: "deny", name: who(m[1]) };
  m = t.match(/^(?:join|sertai)(?: (?:the|a|my friend s|this))? ?(?:group|kumpulan|round|game)?(?: (?:with )?(?:code|kod))? ?(.*)$/);
  if (m && /\b(group|kumpulan|code|kod)\b/.test(t)) return { act: "join", code: m[1] ? spokenCode(m[1]) : null };
  if (/\b(start|create|make|mula|buat) (a |an |the |my )?(new )?(group|kumpulan)\b/.test(t)) return { act: "start" };
  if (/\b(leave|quit|exit|keluar)\b.*\b(group|kumpulan)\b/.test(t)) return { act: "leave" };
  if (/\b(unlock|buka kunci)\b.*\b(group|everyone|competition|kumpulan|pertandingan)\b/.test(t)) return { act: "unlock" };
  if (/\b(lock|kunci)\b.*\b(group|everyone|competition|kumpulan|pertandingan)\b/.test(t)) return { act: "lock" };
  if (/\b(what is|what s|read|say|tell me|apa)\b.*\b(group|invite|join|kumpulan) (code|kod)\b|\bkod kumpulan\b/.test(t)) return { act: "code" };
  if (/\b(who|siapa)\b.*\b(group|kumpulan|joined|waiting|asking to join)\b|\bany(one| join)?\b.*\b(asking to join|join requests?|waiting to join)\b/.test(t)) return { act: "who" };
  if (/\b(invite|jemput)\b/.test(t)) return { act: "invite" };
  return null;
}
