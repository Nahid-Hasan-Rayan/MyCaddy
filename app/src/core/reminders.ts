// NHR - Nahid Hasan Rayan
// reminders.ts: reminders, timers and alarms from plain words: when, about what, and what the caddy says; pure, so every sentence is tested without a phone
import { z } from "zod";
import { figures } from "./general";
import { tidy } from "./assistant";
import { clock } from "./dates";

// NHR: one reminder: at a time, or on arriving at a hole
export const Reminder = z.object({
  id: z.string().max(40),
  kind: z.enum(["remind", "timer", "alarm"]),
  what: z.string().max(120),
  at: z.number().nullable(),
  hole: z.number().int().min(1).max(18).nullable(),
});
// NHR: reminder type
export type Reminder = z.infer<typeof Reminder>;
export type ReminderKind = Reminder["kind"];

// NHR: at most this many at once, and none further away than a month
export const MOST = 20;
const FAR_MS = 31 * 86_400_000;
const MIN = 60_000, HOUR = 60 * MIN;

// NHR: when it should come: a moment, or a hole
export type When = { at: number; hole: null } | { at: null; hole: number };
// NHR: what was asked for
export type RemindAsk =
  | { act: "set"; kind: ReminderKind; what: string; when: When }
  // NHR: the time is still missing, so the caddy asks for it
  | { act: "when"; kind: ReminderKind; what: string }
  | { act: "list" }
  | { act: "cancel"; which: "all" | "last"; kind: ReminderKind | null };

const MALAY_NUM: Record<string, number> = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, lapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11 };
// NHR: Malay number words and time words, turned into the English ones the rest of this file knows
const fromMalay = (t: string): string => {
  let x = t.replace(/\b(satu|dua|tiga|empat|lima|enam|tujuh|lapan|sembilan) puluh(?: (satu|dua|tiga|empat|lima|enam|tujuh|lapan|sembilan))?\b/g, (_, a: string, b?: string) => String(MALAY_NUM[a]! * 10 + (b ? MALAY_NUM[b]! : 0)))
    .replace(/\b(dua|tiga|empat|lima|enam|tujuh|lapan|sembilan) belas\b/g, (_, a: string) => String(MALAY_NUM[a]! + 10))
    .replace(/\b(satu|dua|tiga|empat|lima|enam|tujuh|lapan|sembilan|sepuluh|sebelas)\b/g, (a) => String(MALAY_NUM[a]));
  x = x.replace(/\bsetengah jam\b/g, "half an hour").replace(/\bsejam\b/g, "1 hour").replace(/\bseminit\b/g, "1 minute").replace(/\bminit\b/g, "minutes").replace(/\bsaat\b/g, "seconds").replace(/\b(\d+) jam\b/g, "$1 hours")
    .replace(/\besok pagi\b/g, "tomorrow morning").replace(/\besok\b/g, "tomorrow").replace(/\bmalam ini\b/g, "tonight").replace(/\b(?:pada )?pukul\b/g, "at").replace(/\b(\d+(?: \d+)?) pagi\b/g, "$1 am").replace(/\b(\d+(?: \d+)?) (?:petang|malam|tengah hari)\b/g, "$1 pm")
    .replace(/\b(?:dalam|selepas|lagi)(?= (?:\d|half))/g, "in").replace(/\bdi lubang (\d+)\b/g, "on hole $1").replace(/\blubang (?:seterusnya|depan)\b/g, "the next hole");
  return x;
};

const N = "(\\d+(?:\\.\\d+)?)";
const UNIT = "(seconds?|secs?|minutes?|mins?|minute s|min s|hours?|hrs?)";
const size = (u: string): number => (/^s/.test(u) ? 1000 : /^m/.test(u) ? MIN : HOUR);
// NHR: how long from now, wherever it stands in the sentence; the words that said it are cut out
const SPANS: [RegExp, (m: RegExpExecArray) => number][] = [
  [new RegExp(`${N} hours? (?:and )?${N} (?:minutes?|mins?)`), (m) => Number(m[1]) * HOUR + Number(m[2]) * MIN],
  [/(?:an|1|one) hour and (?:a|1) half|(?:1|one) and (?:a|1) half hours?/, () => 1.5 * HOUR],
  [new RegExp(`${N} (?:hours? and (?:a |1 )?half|and (?:a |1 )?half hours?)`), (m) => (Number(m[1]) + 0.5) * HOUR],
  [/half (?:an? |1 )?hour|(?:a|1) half hour/, () => 30 * MIN],
  [/(?:a |1 )?quarter (?:of )?(?:an? |1 )?hour/, () => 15 * MIN],
  [/(?:a )?couple (?:of )?(minutes?|mins?|hours?)/, (m) => 2 * size(m[1]!)],
  [/(?:a )?few (minutes?|mins?)/, () => 5 * MIN],
  [new RegExp(`${N} ?${UNIT}`), (m) => Number(m[1]) * size(m[2]!)],
  [/(?:an|a) (hour|minute)/, (m) => size(m[1]!)],
];
const PART: [RegExp, number][] = [[/\b(?:in the |this |tomorrow |at )?(?:early )?morning\b/, 8], [/\b(?:in the |this |tomorrow |at )?(?:noon|midday|lunch ?time)\b/, 12], [/\b(?:in the |this |tomorrow )?afternoon\b/, 14], [/\b(?:in the |this |tomorrow )?evening\b/, 18], [/\b(?:tonight|at night)\b/, 20], [/\bat midnight\b/, 24]];

// NHR: finds the time or the hole in the words; rest is what is left of the sentence. bare also takes "ten minutes" without "in", as an answer to "when?"
export function whenIn(t: string, now: number, hole: number | null, bare = false): { when: When; rest: string } | null {
  const cut = (m: RegExpExecArray, x = t) => `${x.slice(0, m.index)} ${x.slice(m.index + m[0].length)}`.replace(/\s+/g, " ").trim();
  const on = /\b(?:when (?:i|we) (?:get|come|are|reach|arrive)(?: (?:to|at|on))?|on|at|for|before)(?: (?:the|this))? (?:hole (?:number )?(\d+)|(next) hole|(\d+)(?:th|st|nd|rd) hole)\b/.exec(t);
  if (on) {
    const n = on[2] ? (hole === null ? 0 : (hole % 18) + 1) : Number(on[1] ?? on[3]);
    if (n >= 1 && n <= 18) return { when: { at: null, hole: n }, rest: cut(on) };
  }
  for (const [re, ms] of SPANS) {
    const m = new RegExp(`\\b(?:in|after|for|within|of)(?: (?:about|around|like|the next|another|maybe))? (?:${re.source})(?: (?:time|from now))?\\b`).exec(t) ?? (bare || /\bfrom now\b/.test(t) ? new RegExp(`\\b(?:${re.source})(?: from now)?\\b`).exec(t) : null) ?? new RegExp(`\\b(?:${re.source}) (?:timer|alarm)\\b`).exec(t);
    if (!m) continue;
    const span = ms(re.exec(m[0])!);
    if (span >= 1000 && span <= FAR_MS) return { when: { at: now + span, hole: null }, rest: cut(m) };
  }
  const tomorrow = /\btomorrow\b/.test(t);
  const day = new Date(now);
  const at = (h: number, m: number, plus = 0) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + plus, h, m).getTime();
  let c = /\b(?:at |for |by |around )?(half past|quarter past|quarter to) (\d{1,2})\b(?: ?(a ?m|p ?m)\b)?/.exec(t);
  let h = -1, m = 0, half = "";
  if (c) {
    h = Number(c[2]);
    if (c[1] === "quarter to") h -= 1;
    m = c[1] === "half past" ? 30 : c[1] === "quarter past" ? 15 : 45;
    half = c[3] ?? "";
  } else {
    c = /\b(?:at |for |by |around )(\d{1,2})(?: (?:o clock|(\d{2})))?(?: ?(a ?m|p ?m))?\b(?! (?:minutes?|mins?|hours?|seconds?|holes?|strokes?|shots?|metres?|meters?))/.exec(t) ?? /\b(\d{1,2})(?: (\d{2}))? ?(a ?m|p ?m)\b/.exec(t) ?? /\b(\d{1,2}) (?:o clock)\b/.exec(t) ?? (bare ? /^(\d{1,2})(?: (\d{2}))?$/.exec(t) : null);
    if (c) {
      h = Number(c[1]);
      m = Number(c[2] ?? 0);
      half = c[3] ?? "";
    }
  }
  if (c && h >= 0 && h < 24 && m < 60) {
    let rest = cut(c);
    if (!half) half = /\bmorning\b/.test(rest) ? "am" : /\b(?:afternoon|evening|tonight|night)\b/.test(rest) ? "pm" : "";
    rest = rest.replace(/\b(?:in the |this |tomorrow )?(?:morning|afternoon|evening|tonight|at night|night)\b/g, " ").replace(/\b(?:tomorrow|today)\b/g, " ").replace(/\s+/g, " ").trim();
    const p = half.replace(" ", "");
    if (p === "pm" && h < 12) h += 12;
    if (p === "am" && h === 12) h = 0;
    let ts = at(h, m, tomorrow ? 1 : 0);
    // NHR: "at five" with no am or pm is the next five o'clock there is
    if (!p && !tomorrow && h <= 12 && ts <= now) ts = at(h + 12 > 23 ? 0 : h + 12, m, h + 12 > 23 ? 1 : 0);
    if (ts <= now) ts = at(h, m, 1);
    return { when: { at: ts, hole: null }, rest };
  }
  for (const [re, hour] of PART) {
    const p = re.exec(t);
    if (!p) continue;
    let ts = at(hour, 0, tomorrow ? 1 : 0);
    if (ts <= now) ts = at(hour, 0, 1);
    return { when: { at: ts, hole: null }, rest: cut(p).replace(/\btomorrow\b/g, " ").replace(/\s+/g, " ").trim() };
  }
  if (tomorrow) return { when: { at: at(8, 0, 1), hole: null }, rest: t.replace(/\btomorrow\b/, " ").replace(/\s+/g, " ").trim() };
  return null;
}

const LEAD = "(?:(?:please|can you|could you|would you|will you|hey|ok|okay|now|and|also|i want you to|i need you to|i d like you to|tolong|boleh) )*";
// NHR: "remind me" as the speech engine may write it
const REMIND = new RegExp(`^${LEAD}(?:re ?mind(?:ed|er|s|ing)?|remained|remain|rewind|remine|ingatkan|ingat kan) (?:me|be|my|may|us|mi|saya|aku)\\b`);
const TIMER = new RegExp(`^${LEAD}(?:(?:set|start|put|make|create|give me|begin|add|tetapkan|mulakan) (?:up |on )?)?(?:me )?(?:a |an |the |another |my )?(?:(.*?) )?(timer|time her|pemasa|alarm|penggera|reminder|peringatan)\\b(.*)$`);
const WAKE = new RegExp(`^${LEAD}(?:wake|alert|notify|ping|tell|call|kejutkan) (?:me|saya)(?: up)?(?= (?:in|at|after|by|tomorrow|when) )`);
const LIST = /^(?:(?:please|can you|mango) )*(?:(?:what|which|show|show me|read|list|tell me|do i have|have i got|are there|how many)(?: (?:is|are|s|my|the|all|any|me|of|other))* (?:reminders?|timers?|alarms?)(?: (?:do i have|have i got|i have|are there|are set|left|now|please|set))*|(?:my |all )?(?:reminders|timers|alarms)|(?:when|how long|how much time|how many minutes)(?: (?:is|s|are|left|until|till|for|on|to go|my|the|next))* (?:reminder|timer|alarm)(?: (?:left|now|set for|going off|due|have))*|(?:apa |tunjuk )?peringatan saya)$/;
const CANCEL = /^(?:(?:please|can you|mango|just) )*(?:cancel|delete|remove|clear|stop|forget|turn off|switch off|kill|end|drop|batalkan|padam)(?: (?:all|every|the|my|that|this|of|last|next|semua))* ?(reminders?|remainders?|timers?|alarms?|peringatan|pemasa|penggera)(?: (?:please|now|saya|semua))*$/;

const kindOf = (w: string): ReminderKind => (/^(timer|time her|pemasa)/.test(w) ? "timer" : /^(alarm|penggera)/.test(w) ? "alarm" : "remind");
const subject = (rest: string): string =>
  rest.replace(/^(?:please|also|just|again|back)\b ?/, "").replace(/^(?:(?:to|that|about|of|for|on|untuk|tentang|supaya|bahawa|pasal)(?: |$))+/, "").replace(/ (?:please|ok|okay|thanks|thank you|for|at|in|on|to|about)$/, "").trim();

// NHR: what the golfer wants about reminders, or null when these words are about something else; about is what "this" stands for
export function remindAsk(heard: string, now: number, hole: number | null, about: string): RemindAsk | null {
  const t = figures(fromMalay(tidy(heard)));
  const c = CANCEL.exec(t);
  if (c) return { act: "cancel", which: /s$/.test(c[1]!) || /\b(?:all|every|semua)\b/.test(t) ? "all" : "last", kind: /^(re|peringatan)/.test(c[1]!) ? null : kindOf(c[1]!) };
  if (LIST.test(t)) return { act: "list" };
  let kind: ReminderKind = "remind", rest: string;
  const r = REMIND.exec(t) ?? WAKE.exec(t);
  if (r) {
    rest = t.slice(r.index + r[0].length).trim();
    // NHR: "remind me what a stableford is" asks for an answer now
    if (/^(?:what|who|how|why|where|which|if|when(?! (?:i|we) (?:get|come|are|reach|arrive)))\b/.test(rest)) return null;
    if (WAKE.test(t) && /wake|kejut/.test(r[0])) kind = "alarm";
  } else {
    const m = TIMER.exec(t);
    if (!m || t.split(" ").length > 20) return null;
    const w = whenIn(t, now, hole);
    if (!w && !/^(?:(?:please|can you|could you) )*(?:set|start|put|make|create|add|give me|begin|tetapkan|mulakan)\b/.test(t)) return null;
    kind = kindOf(m[2]!);
    rest = `${m[1] ?? ""} ${m[3] ?? ""}`.trim();
    if (w) {
      const what = kind === "remind" ? subject(whenIn(rest, now, hole, true)?.rest ?? rest) : "";
      return { act: "set", kind, what: meant(what, about), when: w.when };
    }
  }
  // NHR: nobody asks to be woken at a quarter to seven in the evening without saying so
  const w = whenIn(kind === "alarm" && !/\b(?:a ?m|p ?m|morning|afternoon|evening|tonight|night|noon|in \d+|hours?|minutes?|mins?)\b/.test(rest) ? `${rest} in the morning` : rest, now, hole);
  const what = meant(subject(w?.rest ?? rest), about);
  // NHR: "remind me to drink", with no time, is the water reminder the app already has
  if (!w && kind === "remind" && /^(?:drink|water|minum)\b/.test(what)) return null;
  return w ? { act: "set", kind, what, when: w.when } : { act: "when", kind, what };
}
// NHR: the answer to "when should I remind you?", which may be only "ten minutes" or "five thirty"
export const whenAnswer = (heard: string, now: number, hole: number | null): When | null => whenIn(figures(fromMalay(tidy(heard))), now, hole, true)?.when ?? null;

// NHR: "this" and "that" are what was just being talked about
const meant = (what: string, about: string): string => (/^(?:(?:this|that|it|these|this one|that one|this thing|ini|itu)(?: (?:again|later|thing|topic|question))?|)$/.test(what) ? (what ? about : "") : what).slice(0, 120);

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
// NHR: how long until then, in words that were recorded
export function inWords(ms: number, lang: "en" | "ms"): string {
  const s = Math.max(1, Math.round(ms / 1000)), m = Math.max(1, Math.round(ms / MIN)), h = Math.floor(m / 60), r = m % 60;
  if (lang === "ms") return s < 60 ? `${s} saat` : h ? `${h} jam${r ? ` ${r} minit` : ""}` : `${m} minit`;
  const one = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return s < 60 ? one(s, "second") : h ? `${one(h, "hour")}${r ? ` and ${one(r, "minute")}` : ""}` : one(m, "minute");
}

// NHR: what the caddy says when it is set; a short wait is said as a length, a later one as a time
export function setLine(x: Pick<Reminder, "kind" | "at" | "hole">, now: number, lang: "en" | "ms", spoken: "span" | "clock"): string {
  const ms = lang === "ms";
  if (x.hole !== null) return ms ? `Baik. Saya ingatkan di lubang ${x.hole}.` : `Okay. I'll remind you on hole ${x.hole}.`;
  const at = x.at!, next = new Date(at).getDate() !== new Date(now).getDate();
  const far = at - now > 2 * 86_400_000;
  const when = spoken === "span" || far ? (ms ? `dalam ${inWords(at - now, lang)}` : `in ${inWords(at - now, lang)}`) : `${next ? (ms ? "esok " : "tomorrow ") : ""}${ms ? "pukul" : "at"} ${clock(at)}`;
  if (x.kind === "timer") return ms ? `Pemasa ditetapkan ${when}.` : spoken === "span" ? `Timer set for ${inWords(at - now, lang)}.` : `Timer set. It ends ${when}.`;
  if (x.kind === "alarm") return ms ? `Penggera ditetapkan ${when}.` : `Alarm set. I'll call you ${when}.`;
  return ms ? `Baik. Saya ingatkan ${when}.` : `Okay. I'll remind you ${when}.`;
}
// NHR: what the caddy says when the moment comes; late means the app was closed or asleep then
export function dueLine(x: Reminder, lang: "en" | "ms", late = false): string {
  const ms = lang === "ms", what = x.what ? ` ${cap(x.what)}.` : "";
  const away = late ? (ms ? "Semasa anda tiada. " : "While you were away. ") : "";
  if (x.kind === "timer") return away + (ms ? "Masa tamat." : "Time's up. Your timer is done.");
  if (x.kind === "alarm") return away + (ms ? "Ini penggera anda." : "Here's your alarm.") + what;
  return away + (ms ? "Ini peringatan anda." : "Here's your reminder.") + what;
}
// NHR: the list, said in one breath: how many, and when the next one comes
export function listLine(l: Reminder[], now: number, lang: "en" | "ms"): string {
  const ms = lang === "ms", timed = l.filter((x) => x.at !== null).sort((a, b) => a.at! - b.at!)[0];
  if (!l.length) return ms ? "Anda tiada peringatan." : "You have no reminders.";
  const first = ms ? `Anda ada ${l.length} peringatan.` : l.length === 1 ? "You have one reminder." : `You have ${l.length} reminders.`;
  const next = timed ?? l[0]!;
  const when = next.at !== null ? (ms ? `Yang seterusnya dalam ${inWords(next.at - now, lang)}.` : `The next one is in ${inWords(next.at - now, lang)}.`) : ms ? `Yang seterusnya di lubang ${next.hole}.` : `The next one is on hole ${next.hole}.`;
  return `${first} ${when}${next.what ? ` ${cap(next.what)}.` : ""}`;
}
// NHR: which are due now: the time has come, or the golfer stands on that hole
export const dueNow = (l: Reminder[], now: number, hole: number | null): Reminder[] => l.filter((x) => (x.at !== null ? x.at <= now : hole !== null && x.hole === hole));

// NHR: later than this and it is told as one that was missed
export const LATE_MS = 90_000;

// NHR: things golfers ask to be reminded of, recorded whole so they sound natural
export const COMMON = ("drink water;drink some water;have some water;stretch;stand up;take a break;take my medicine;take my medication;take a pill;eat something;eat lunch;eat dinner;eat breakfast;have a snack;put on sunscreen;apply sunscreen;put on more sunscreen;wear my hat;" +
  "check the weather;check my score;check my phone;check my email;check the scorecard;check the time;charge my phone;charge the buggy;return the buggy;pay the bill;pay for lunch;pay the caddie;tip the caddie;book a tee time;book the next round;practise putting;practice putting;practise chipping;practise my swing;warm up;hit the range;go to the range;tee off;be at the first tee;meet at the clubhouse;go home;leave;leave now;go to class;go to the meeting;join the meeting;start the meeting;submit my assignment;submit the report;finish my assignment;study;study for my exam;pray;go to the mosque;pick up my friend;pick up the kids;pick up my clubs;clean my clubs;clean my grips;change my glove;change my grips;bring my glove;bring my umbrella;bring an umbrella;bring water;buy golf balls;buy balls;buy a glove;buy water;buy milk;call home;call my mother;call my mom;call my father;call my dad;call my wife;call my husband;call my friend;call my brother;call my sister;call my boss;call my coach;call the office;call the club;call a taxi;call back;message my friend;message my mother;send the email;send the report;send the message;send the file;turn off the oven;lock the car;move the car;get some rest;sleep;go to sleep;wake up;take a photo;relax;breathe;slow down;keep my head down;swing easy;repair my pitch mark;rake the bunker;the meeting;my meeting;the class;my class;the exam;my exam;lunch;dinner;my appointment;the appointment;the game;the match;the penalty for a lost ball").split(";");
