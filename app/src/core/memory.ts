// NHR - Nahid Hasan Rayan
// memory.ts: what the golfer tells the caddy, kept encrypted on the phone; simple rules that can be read, searched and deleted
import { z } from "zod";
import { tidy } from "./assistant";

const NOTES_MAX = 500;
// NHR: enough for many rounds; the oldest go first
export const JOURNAL_MAX = 2000;
const TEXT_MAX = 240;

// NHR: one thing the golfer asked to be remembered; golf notes stay silent in Competition
export const Note = z.object({ id: z.string(), ts: z.number(), text: z.string().max(TEXT_MAX), topic: z.enum(["golf", "life"]), hole: z.number().optional() });
// NHR: note type
export type Note = z.infer<typeof Note>;
// NHR: a short fact about the golfer, one per kind and subject, so a newer one replaces the older
export const Fact = z.object({ kind: z.enum(["name", "goal", "like", "dislike", "favourite", "home"]), subject: z.string().max(60), value: z.string().max(120), ts: z.number() });
// NHR: fact type
export type Fact = z.infer<typeof Fact>;

// NHR: the whole memory record
export const Memory = z.object({
  notes: z.array(Note).default([]),
  facts: z.array(Fact).default([]),
  journal: z.array(z.object({ ts: z.number(), me: z.string().max(TEXT_MAX), caddy: z.string().max(500), called: z.boolean().optional() })).default([]),
  habits: z.record(z.string(), z.number()).default({}),
  // NHR: the golfer's own words for a request; n counts how often the pair was seen, taught pairs count at once
  words: z.record(z.string(), z.object({ means: z.string().max(80), n: z.number() })).default({}),
  // NHR: questions the caddy could not answer, answers the golfer taught, and wordings the golfer confirmed
  asked: z.array(z.object({ ts: z.number(), q: z.string().max(TEXT_MAX) })).default([]),
  taught: z.array(z.object({ ts: z.number(), q: z.string().max(TEXT_MAX), a: z.string().max(TEXT_MAX), topic: z.enum(["golf", "life"]) })).default([]),
  phrases: z.array(z.object({ text: z.string().max(TEXT_MAX), id: z.string().max(40) })).default([]),
});
// NHR: memory type
export type Memory = z.infer<typeof Memory>;

// NHR: an empty memory, also used when a stored record cannot be read
export const emptyMemory = (): Memory => ({ notes: [], facts: [], journal: [], habits: {}, words: {}, asked: [], taught: [], phrases: [] });
// NHR: read memory from the store
export function readMemory(raw: unknown): Memory {
  const r = Memory.safeParse(raw ?? {});
  return r.success ? r.data : emptyMemory();
}

const GOLF = /\b(club|driver|iron|woods?|hybrid|wedge|putt\w*|holes?|greens?|fairway|aim|swing|grip|stance|slice|hook|fade|draw|bunkers?|tee|chip\w*|pitch\w*|ball|shots?|par|birdie|bogey|kayu|lubang|pukulan|bola|padang)\b/;
const SECRET = /\b(password|passcode|pin (number|code)|card number|ic number|passport|bank account|cvv|kata laluan|nombor kad|kad pengenalan)\b/;
const HEALTH = /\b(diabet\w*|asthma|cancer|hiv|depress\w*|anxiety|medication|medicine|pills?|tablets?|insulin|surgery|diagnos\w*|blood pressure|heart (condition|disease|attack)|pregnan\w*|allerg\w*|epilep\w*|injur\w*|arthritis|bad (knee|back|hip|shoulder)|sakit|ubat|penyakit|kencing manis)\b/;
const PRIVATE = /\b(religion|muslim|christian|hindu|buddhist|atheist|vote[ds]?|political|gay|lesbian|agama)\b/;

// NHR: why something is not kept: secrets, health and beliefs are sensitive and a golf caddy does not need them
export function refuseToKeep(text: string): "secret" | "health" | "private" | null {
  const t = tidy(text);
  if (SECRET.test(t) || /\d(?:[\s-]?\d){7,}/.test(text)) return "secret";
  if (HEALTH.test(t)) return "health";
  return PRIVATE.test(t) ? "private" : null;
}

// NHR: golf or life, decided from the words used
export const topicOf = (text: string): Note["topic"] => (GOLF.test(tidy(text)) ? "golf" : "life");

// NHR: keep a note; the oldest go first when full
export function addNote(m: Memory, text: string, now: number, hole?: number): Memory {
  const clean = text.trim().replace(/\s+/g, " ").slice(0, TEXT_MAX);
  if (!clean || refuseToKeep(clean)) return m;
  const n: Note = { id: `${now}-${m.notes.length}`, ts: now, text: clean, topic: topicOf(clean), ...(hole ? { hole } : {}) };
  return { ...m, notes: [...m.notes.filter((x) => tidy(x.text) !== tidy(clean)), n].slice(-NOTES_MAX) };
}

const trim = (s: string) => s.trim().replace(/[.!?,]+$/, "").slice(0, 110);
// NHR: a plain statement about the golfer, such as "I like badminton" or "my goal is to break 90"
export function factIn(raw: string): Omit<Fact, "ts"> | null {
  const t = raw.trim();
  if (/\?\s*$/.test(t) || refuseToKeep(t)) return null;
  let m = t.match(/^(?:my name is|call me|nama saya|panggil saya)\s+([\p{L}][\p{L}' -]{0,22})$/iu);
  if (m) return { kind: "name", subject: "name", value: trim(m[1]!) };
  m = t.match(/^(?:my (?:goal|target|aim) is(?: to)?|i(?: want| would like|'d like|d like) to(?= (?:break|shoot|score|win|get (?:to|down)|reach|lower)\b)|sasaran saya(?: ialah| adalah)?)\s+(.{3,110})$/i);
  if (m) return { kind: "goal", subject: "goal", value: trim(m[1]!) };
  m = t.match(/^my (?:home (?:course|club)) is\s+(.{2,80})$/i);
  if (m) return { kind: "home", subject: "home", value: trim(m[1]!) };
  m = t.match(/^my fav(?:ou|o)rite\s+([\p{L} ]{2,40}?)\s+is\s+(.{2,80})$/iu);
  if (m) return { kind: "favourite", subject: tidy(m[1]!), value: trim(m[2]!) };
  m = t.match(/^i (?:really |also )?(?:don'?t like|dont like|hate|dislike)\s+(?!it\b|that\b|this\b|you\b)(.{2,80})$/i) ?? t.match(/^saya tak suka\s+(.{2,80})$/i);
  if (m) return { kind: "dislike", subject: tidy(m[1]!), value: trim(m[1]!) };
  m = t.match(/^i (?:really |also )?(?:like|love|enjoy)\s+(?!it\b|that\b|this\b|you\b|to go\b)(.{2,80})$/i) ?? t.match(/^saya suka\s+(.{2,80})$/i);
  if (m) return { kind: "like", subject: tidy(m[1]!), value: trim(m[1]!) };
  return null;
}

// NHR: keep a fact; a new value for the same subject replaces the old, and liking something cancels disliking it
export function addFact(m: Memory, f: Omit<Fact, "ts">, now: number): Memory {
  const same = (x: Fact) => (x.kind === f.kind || (["like", "dislike"].includes(x.kind) && ["like", "dislike"].includes(f.kind))) && x.subject === f.subject;
  return { ...m, facts: [...m.facts.filter((x) => !same(x)), { ...f, ts: now }].slice(-120) };
}

// NHR: the newest fact of a kind
export const factOf = (m: Memory, kind: Fact["kind"]) => [...m.facts].reverse().find((f) => f.kind === kind)?.value ?? null;

const STOP = new Set("a an the i my me you your it is was are to of in on at for and or that this what did do does say said tell told about with have has had when where remember note notes saya anda yang di ke dan apa itu ini tentang cakap".split(" "));
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w);
const tokens = (s: string) => tidy(s).split(" ").filter((w) => w && !STOP.has(w)).map(stem);

// NHR: find notes by shared words; rare words count more, newer notes win ties; no words means the latest notes
export function recall(m: Memory, query: string, limit = 3): Note[] {
  const q = [...new Set(tokens(query))];
  if (!q.length) return [...m.notes].reverse().slice(0, limit);
  const docs = m.notes.map((n) => new Set(tokens(n.text)));
  const idf = (w: string) => Math.log(1 + m.notes.length / (1 + docs.filter((d) => d.has(w)).length)) + 0.1;
  return m.notes
    .map((n, i) => ({ n, s: q.reduce((a, w) => a + (docs[i]!.has(w) ? idf(w) : 0), 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.n.ts - a.n.ts)
    .slice(0, limit)
    .map((x) => x.n);
}

// NHR: forget the last note, everything, or whatever matches some words; returns how many things went
export function forget(m: Memory, what: "last" | "all" | "match", query = ""): { memory: Memory; gone: number } {
  if (what === "all") return { memory: emptyMemory(), gone: m.notes.length + m.facts.length + m.taught.length };
  if (what === "last") return { memory: { ...m, notes: m.notes.slice(0, -1) }, gone: Math.min(1, m.notes.length) };
  const q = tokens(query);
  if (!q.length) return { memory: m, gone: 0 };
  const hit = (s: string) => {
    const d = new Set(tokens(s));
    return q.every((w) => d.has(w));
  };
  const notes = m.notes.filter((n) => !hit(n.text));
  const facts = m.facts.filter((f) => !hit(`${f.kind} ${f.subject} ${f.value}`));
  const journal = m.journal.filter((j) => !hit(j.me) && !hit(j.caddy));
  const taught = m.taught.filter((x) => !hit(`${x.q} ${x.a}`));
  return { memory: { ...m, notes, facts, journal, taught, asked: m.asked.filter((x) => !hit(x.q)) }, gone: m.notes.length - notes.length + m.facts.length - facts.length + m.taught.length - taught.length };
}

// NHR: shown in the log in place of words that hold a secret, a health detail or a belief
export const LEFT_OUT = "Private words, not written down";
// NHR: write down one exchange; called marks a sentence that began with the caddy's name
export function addTurn(m: Memory, me: string, caddy: string, now: number, called = false): Memory {
  const keep = refuseToKeep(me) ? LEFT_OUT : me.slice(0, TEXT_MAX);
  const said = refuseToKeep(me) || refuseToKeep(caddy) ? "" : caddy.slice(0, 500);
  return { ...m, journal: [...m.journal, { ts: now, me: keep, caddy: said, ...(called ? { called } : {}) }].slice(-JOURNAL_MAX) };
}

// NHR: the log of one day, or of the lines that hold some words, newest first
export function searchLog(m: Memory, q: { day?: number; words?: string; called?: boolean }): Memory["journal"] {
  // NHR: the edges of the day are worked out once, not for every line
  const from = q.day === undefined ? -Infinity : new Date(q.day).setHours(0, 0, 0, 0);
  const to = q.day === undefined ? Infinity : new Date(from).setHours(24, 0, 0, 0);
  const w = q.words ? tokens(q.words) : [];
  return m.journal.filter((j) => j.ts >= from && j.ts < to && (!q.called || j.called) && w.every((x) => tokens(`${j.me} ${j.caddy}`).includes(x))).reverse();
}

// NHR: count what the golfer asks for, so the caddy can offer it first
export const countHabit = (m: Memory, what: string): Memory => ({ ...m, habits: { ...m.habits, [what]: (m.habits[what] ?? 0) + 1 } });
// NHR: the request this golfer makes most, once there is enough to tell
export function favouriteAsk(m: Memory): string | null {
  const [a, b] = Object.entries(m.habits).sort((x, y) => y[1] - x[1]);
  return a && a[1] >= 5 && a[1] > (b?.[1] ?? 0) ? a[0] : null;
}

// NHR: requests a learned phrase may stand for; never a score, a deletion or a change of mode
export const TEACHABLE = ["club", "distance", "hazards", "layup", "why", "go", "open", "hole", "weather", "tally", "where", "startRound"];
// NHR: the golfer teaches a phrase: "when I say rocket I mean what club"
export const teach = (m: Memory, say: string, means: string): Memory => ({ ...m, words: { ...m.words, [tidy(say)]: { means: tidy(means), n: 2 } } });
// NHR: an unknown phrase followed at once by a request that worked is a likely pair; twice makes it a rule
export function learnPair(m: Memory, unknown: string, worked: string): Memory {
  const k = tidy(unknown);
  const v = tidy(worked);
  if (!k || k === v || k.split(" ").length > 6) return m;
  const old = m.words[k];
  return { ...m, words: { ...m.words, [k]: old?.means === v ? { means: v, n: old.n + 1 } : { means: v, n: 1 } } };
}
// NHR: what a phrase means to this golfer, once it is sure
export function meaningOf(m: Memory, text: string): string | null {
  const w = m.words[tidy(text)];
  return w && w.n >= 2 ? w.means : null;
}

const KIND: Record<Fact["kind"], (f: Fact, ms: boolean) => string> = {
  name: (f, ms) => (ms ? `nama anda ${f.value}` : `your name is ${f.value}`),
  goal: (f, ms) => (ms ? `sasaran anda ${f.value}` : `your goal is to ${f.value.replace(/^to /, "")}`),
  like: (f, ms) => (ms ? `anda suka ${f.value}` : `you like ${f.value}`),
  dislike: (f, ms) => (ms ? `anda tak suka ${f.value}` : `you don't like ${f.value}`),
  favourite: (f, ms) => (ms ? `${f.subject} kegemaran anda ${f.value}` : `your favourite ${f.subject} is ${f.value}`),
  home: (f, ms) => (ms ? `padang anda ${f.value}` : `your home course is ${f.value}`),
};
// NHR: a fact in words, for speech and for the list on screen
export const factText = (f: Fact, lang: "en" | "ms") => KIND[f.kind](f, lang === "ms");

// NHR: everything the caddy knows, in a few sentences
export function aboutMe(m: Memory, lang: "en" | "ms"): string {
  const ms = lang === "ms";
  const f = m.facts.slice(-6).map((x) => factText(x, lang));
  if (!f.length && !m.notes.length) return ms ? 'Belum banyak. Kata "ingat" dan apa-apa sahaja, atau "saya suka badminton".' : 'Not much yet. Say "remember" and anything you like, or "I like badminton".';
  const notes = m.notes.length ? (ms ? `Saya simpan ${m.notes.length} nota.` : `I have ${m.notes.length} ${m.notes.length === 1 ? "note" : "notes"} from you.`) : "";
  return `${f.length ? `${f.join(", ").replace(/^./, (c) => c.toUpperCase())}. ` : ""}${notes}`.trim();
}

// NHR: up to six short facts that may go with an online question, only when the golfer allowed that as well; never a name
export const shareable = (m: Memory): string[] => m.facts.filter((f) => f.kind !== "name" && f.kind !== "home").slice(-6).map((f) => factText(f, "en").slice(0, 80));
