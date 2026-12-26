// NHR - Nahid Hasan Rayan
// spokenGroup.ts: group rounds by voice: starting, joining with a spoken code, letting people in, locking and leaving
import { parseInvite } from "./lobby";

// NHR: what can be asked of a group by voice
export type GroupAct =
  | { act: "start" | "invite" | "leave" | "lock" | "unlock" | "who" | "code" | "find" | "open" | "close" }
  | { act: "ask"; name: string }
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
  // NHR: the lobby board: who is out, who has room, and putting this group on it
  const ask = t.match(/^(?:please )?(?:ask to join|can i join|i want to join|let me join|join) (?!(?:the |a )?(?:code|group code)\b)(.+?)(?: s)? (?:group|round|game)(?: please)?$/);
  const host = ask ? who(ask[1]).replace(/^(a|my)\b ?/, "") : "";
  if (host && !/\b(friend|new|code)\b/.test(host) && !spokenCode(host)) return { act: "ask", name: host };
  if (/\b(how many|what|which|any|are there|is there|find|show|look for|berapa|ada|cari)\b.*\b(groups?|games?|kumpulan)\b.*\b(playing|out|looking|room|space|open|join|need|nearby|bermain|mencari|kosong)\b/.test(t) || /^(?:please )?(?:open|show|go to|buka) (?:me )?(?:the )?(?:lobby|lobi)(?: board)?$/.test(t) || /^(?:please )?(?:find|look for|cari) (?:me )?(?:a |an )?(?:open )?(?:group|game|kumpulan)(?: to (?:join|play with))?$/.test(t) || /\bany(one|body)\b.*\blooking for (?:a )?(players?|partners?|group)\b/.test(t)) return { act: "find" };
  if (/\b(close|hide|take)\b.*\b(group|us|me|kumpulan)\b.*\b(lobby|board|others|everyone|new players)\b|\bstop looking for (more )?players?\b/.test(t)) return { act: "close" };
  if (/\bopen\b.*\b(my|our|the|this) group\b.*\b(lobby|board|others|other|everyone|anyone|players|golfers)\b|\b(put|list)\b.*\b(us|group|me)\b.*\b(lobby|board)\b|\bwe (need|want|have room for|are looking for|re looking for) (one|two|three|1|2|3|a|some|more|another)\b.*\bplayers?\b|\b(find|get) us (a|another|one more|two more|more) players?\b/.test(t)) return { act: "open" };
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
