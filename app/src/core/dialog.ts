// NHR - Nahid Hasan Rayan
// dialog.ts: a short spoken conversation with the caddy; turns words into one command and remembers context
import { understand, tidy } from "./assistant";
import type { Player } from "./round";

// NHR: the four tabs and the views inside them that voice can open
export type Tab = "play" | "improve" | "caddy" | "me";
// NHR: views inside the tabs
export type View = "hole" | "scorecard" | "bag" | "practice" | "tees" | "recall" | "plan";
// NHR: play modes voice can switch to
export type PlayMode = "play" | "learn" | "relax" | "practice" | "competition";

// NHR: everything voice can ask the app to do; screens carry each one out, and advice still passes the rules gate
export type Command =
  | { do: "club"; club?: string }
  | { do: "distance" }
  | { do: "hazards" }
  | { do: "layup" }
  | { do: "why" }
  | { do: "score"; playerId: string; name: string; strokes: number }
  | { do: "go"; tab: Tab; view?: View }
  | { do: "open"; what: "safety" | "group" | "guide" | "voice" }
  | { do: "hole"; step: 1 | -1 }
  | { do: "holeN"; n: number }
  | { do: "quiet" }
  | { do: "resume" }
  | { do: "mode"; mode: PlayMode }
  | { do: "talk"; level: "auto" | "full" | "brief" | "silent" }
  | { do: "pin"; spot: "front" | "middle" | "back" }
  | { do: "logShot"; club?: string }
  | { do: "ballHere" }
  | { do: "walk"; action: "start" | "step" | "back" | "auto_on" | "auto_off" | "trees_on" | "trees_off" | "left" | "right" | "face" }
  | { do: "safety"; event: "flash" | "thunder" | "siren" | "unwell" | "clear" | "emergency" }
  | { do: "speech"; rate: "slower" | "faster" | "normal" }
  | { do: "repeat" }
  | { do: "whoami" }
  | { do: "help" }
  | { do: "endRound" };

// NHR: who the voice belongs to, when voice ID is on; confidence is 0 to 1
export interface SpeakerGuess {
  playerId: string;
  name: string;
  confidence: number;
}

// NHR: what the dialog knows about the moment it is answering in
export interface DialogContext {
  players: Player[];
  clubs: string[];
  par: number;
  hole: number;
  lang: "en" | "ms";
  caddyName: string;
  inRound: boolean;
  speaker?: SpeakerGuess | null;
}

// NHR: open questions the caddy is waiting on an answer for
export type Pending =
  | { kind: "confirm_score"; playerId: string; name: string; strokes: number; low: boolean }
  | { kind: "who_for"; strokes: number; low: boolean }
  | { kind: "confirm_end" };

// NHR: conversation memory; small on purpose, and gone when the conversation ends
export interface DialogState {
  pending: Pending | null;
  topic: "club" | "distance" | "hazards" | "layup" | null;
  lastSaid: string;
  turns: number;
}

// NHR: the answer to one turn: something to say now, a command to carry out, and whether to keep listening
export interface Turn {
  state: DialogState;
  say?: string;
  command?: Command;
  expect: "yes_no" | "name" | "any";
  end?: boolean;
}

// NHR: a voice match counts only above this; below it the caddy asks who the score is for
export const SPEAKER_TRUST = 0.6;

// NHR: an empty conversation
export const fresh = (): DialogState => ({ pending: null, topic: null, lastSaid: "", turns: 0 });

const YES = /^(yes|yeah|yep|yup|correct|right|save( it)?|ok(ay)?|sure|confirm|ya|ye|betul|simpan|boleh)\b/;
const NO = /^(no|nope|cancel|wrong|don ?t|stop|tidak|tak|batal|bukan)\b/;
const RELATIVE: Record<string, number> = { "hole in one": -99, albatross: -3, eagle: -2, birdie: -1, par: 0, bogey: 1, "double bogey": 2, double: 2, "triple bogey": 3, triple: 3 };
const SELF = /\b(i|i ve|i got|i made|i had|i scored|me|my|mine|saya|aku)\b/;

// NHR: club names said in everyday ways: "seven iron", "7 iron", "the hybrid", "pitching wedge"
const CLUB_WORDS: [RegExp, string][] = [
  [/\bdriver\b/, "Driver"],
  [/\b(3|three) ?wood\b|\bfairway wood\b/, "3-wood"],
  [/\bhybrid|rescue\b/, "Hybrid"],
  [/\b(5|five) ?iron\b/, "5-iron"],
  [/\b(6|six) ?iron\b/, "6-iron"],
  [/\b(7|seven) ?iron\b/, "7-iron"],
  [/\b(8|eight) ?iron\b/, "8-iron"],
  [/\b(9|nine) ?iron\b/, "9-iron"],
  [/\bpitching( wedge)?\b|\bpw\b/, "PW"],
  [/\bsand( wedge)?\b|\bsw\b/, "SW"],
];

// NHR: the club named in a phrase, if it is one the golfer carries
export function clubIn(t: string, clubs: string[]): string | undefined {
  for (const [re, club] of CLUB_WORDS) if (re.test(t) && clubs.includes(club)) return club;
  return undefined;
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, lapan: 8, sembilan: 9, sepuluh: 10 };
const numberIn = (t: string): number | null => {
  for (const tok of t.split(" ")) {
    if (/^\d{1,2}$/.test(tok)) return Number(tok);
    if (tok in NUMBER_WORDS) return NUMBER_WORDS[tok]!;
  }
  return null;
};

// NHR: phrases checked before the older assistant rules, longest and most specific first
const PHRASES: [RegExp, (t: string, c: DialogContext) => Command | null][] = [
  [/\b(siren|hon kelab)\b/, () => ({ do: "safety", event: "siren" })],
  [/\b(saw (a )?flash|lightning|kilat)\b/, () => ({ do: "safety", event: "flash" })],
  [/\b(thunder|heard thunder|guruh)\b/, () => ({ do: "safety", event: "thunder" })],
  [/\b(all clear|clear to play)\b/, () => ({ do: "safety", event: "clear" })],
  [/\b(feel (unwell|sick|dizzy|faint)|not feeling well|pening|tak sihat)\b/, () => ({ do: "safety", event: "unwell" })],
  [/\b(emergency|call (for )?help|ambulance|kecemasan)\b/, () => ({ do: "safety", event: "emergency" })],
  [/\b(safety)\b/, () => ({ do: "open", what: "safety" })],
  [/\b(speak|talk|say it)? ?(more )?slow(er|ly)?\b|\bperlahan\b/, () => ({ do: "speech", rate: "slower" })],
  [/\b(speak |talk )?(faster|quicker)\b|\bcepat\b/, () => ({ do: "speech", rate: "faster" })],
  [/\bnormal speed\b/, () => ({ do: "speech", rate: "normal" })],
  [/\b(say (that|it) again|repeat( that)?|come again|pardon|ulang)\b/, () => ({ do: "repeat" })],
  [/\b(who am i|who is (speaking|talking)|whose voice|know my voice|siapa saya)\b/, () => ({ do: "whoami" })],
  [/\b(voice id|my voice|learn my voice|enrol|enroll|voice profile)\b/, () => ({ do: "open", what: "voice" })],
  [/\b(demo guide|classroom guide|guide)\b/, () => ({ do: "open", what: "guide" })],
  [/\b(group|lobby|invite)\b/, () => ({ do: "open", what: "group" })],
  [/\b(end|finish) (the |this )?round\b/, () => ({ do: "endRound" })],
  [/\b(start here|restart (the )?walk|back to the tee)\b/, () => ({ do: "walk", action: "start" })],
  [/\bauto ?walk (on|start)|\bstart (auto ?)?walking\b/, () => ({ do: "walk", action: "auto_on" })],
  [/\bauto ?walk off|\bstop walking\b/, () => ({ do: "walk", action: "auto_off" })],
  [/\b(take a step|step forward|one step)\b/, () => ({ do: "walk", action: "step" })],
  [/\bstep back\b/, () => ({ do: "walk", action: "back" })],
  [/\bunder (the )?trees\b/, () => ({ do: "walk", action: "trees_on" })],
  [/\bout of (the )?trees\b/, () => ({ do: "walk", action: "trees_off" })],
  [/\bturn left\b/, () => ({ do: "walk", action: "left" })],
  [/\bturn right\b/, () => ({ do: "walk", action: "right" })],
  [/\bface (the )?green\b/, () => ({ do: "walk", action: "face" })],
  [/\b(ball is here|found (my )?ball|my ball is here|bola di sini)\b/, () => ({ do: "ballHere" })],
  [/^(log (a |my |the )?(shot|\w+ ?\w*)|i (just )?hit|i used)\b/, (t, c) => ({ do: "logShot", club: clubIn(t, c.clubs) })],
  [/\bpin (is )?(at the |at |in the )?front\b|\bfront pin\b/, () => ({ do: "pin", spot: "front" })],
  [/\bpin (is )?(at the |at |in the )?back\b|\bback pin\b/, () => ({ do: "pin", spot: "back" })],
  [/\bpin (is )?(at the |at |in the )?(middle|centre|center)\b|\bmiddle pin\b/, () => ({ do: "pin", spot: "middle" })],
  [/\bcompetition mode|\bswitch to competition\b|\bmod pertandingan\b/, () => ({ do: "mode", mode: "competition" })],
  [/\blearn(ing)? mode\b/, () => ({ do: "mode", mode: "learn" })],
  [/\brelax(ed)? mode\b/, () => ({ do: "mode", mode: "relax" })],
  [/\bpractice mode\b/, () => ({ do: "mode", mode: "practice" })],
  [/\b(play|normal) mode\b/, () => ({ do: "mode", mode: "play" })],
  [/\b(be brief|keep it (short|brief)|talk less|less talk)\b/, () => ({ do: "talk", level: "brief" })],
  [/\b(full answers|talk more|more detail|tell me more)\b/, () => ({ do: "talk", level: "full" })],
  [/\b(only when i ask|speak only when asked)\b/, () => ({ do: "talk", level: "silent" })],
  [/\b(automatic talk|talk automatically)\b/, () => ({ do: "talk", level: "auto" })],
  [/\b(score ?card|kad skor)\b/, () => ({ do: "go", tab: "play", view: "scorecard" })],
  [/\b(my bag|club distances|show (the )?bag|beg)\b/, () => ({ do: "go", tab: "improve", view: "bag" })],
  [/\b(practi[cs]e|drills?|latihan)\b(?! mode)/, () => ({ do: "go", tab: "improve", view: "practice" })],
  [/\b(tee clubs?|best club off|tees tab)\b/, () => ({ do: "go", tab: "improve", view: "tees" })],
  [/\b(recall|quiz)\b/, () => ({ do: "go", tab: "improve", view: "recall" })],
  [/\b(shot plan|plan (the|a|my) shot|plan tab)\b/, () => ({ do: "go", tab: "improve", view: "plan" })],
  [/\b(my game|improve)\b/, () => ({ do: "go", tab: "improve" })],
  [/\b(settings|tetapan)\b|\bopen me\b/, () => ({ do: "go", tab: "me" })],
  [/\b(caddy tab|chat|transcript)\b/, () => ({ do: "go", tab: "caddy" })],
  [/\b(hole map|show (the )?hole|back to (the )?hole|play tab)\b/, () => ({ do: "go", tab: "play", view: "hole" })],
  [/^(go to|jump to|take me to|open) hole\b|^hole (number )?\w+$/, (t) => { const n = numberIn(t.replace(/^.*\bhole\b/, "")); return n && n >= 1 && n <= 18 ? { do: "holeN", n } : null; }],
];

// NHR: a follow-up like "and the 3 wood?" or "what about the hybrid" reuses the last topic
const FOLLOW_UP = /^(and|what about|how about|with|using|dan|bagaimana dengan)\b/;

// NHR: a spoken score with golf words: "par", "birdie", "I made a bogey"
function relativeScore(t: string, par: number): number | null {
  for (const [w, d] of Object.entries(RELATIVE).sort((a, b) => b[0].length - a[0].length)) {
    if (new RegExp(`\\b${w}\\b`).test(t)) return w === "hole in one" ? 1 : Math.max(1, par + d);
  }
  return null;
}

// NHR: who a score belongs to: a name said aloud first, then a trusted voice match, then "I" means the phone owner
function scoreOwner(t: string, c: DialogContext, explicit: string | null): { player: Player | null; ask: boolean } {
  if (explicit) return { player: c.players.find((p) => p.id === explicit) ?? null, ask: false };
  const sp = c.speaker && c.speaker.confidence >= SPEAKER_TRUST ? c.players.find((p) => p.id === c.speaker!.playerId) ?? null : null;
  if (sp) return { player: sp, ask: false };
  if (SELF.test(t) || c.players.length <= 1) return { player: c.players.find((p) => p.me) ?? null, ask: false };
  return { player: null, ask: true };
}

const label = (p: Player, lang: "en" | "ms") => (p.me ? (lang === "ms" ? "Anda" : "You") : p.name);

function readBack(name: string, strokes: number, hole: number, lang: "en" | "ms", low: boolean): string {
  const base = lang === "ms" ? `${name}, ${strokes} untuk lubang ${hole}. Simpan?` : `${name}, ${strokes} on hole ${hole}. Save it?`;
  return low ? `${base} ${lang === "ms" ? "Nombor itu mudah tersalah dengar." : "That number is easy to mishear."}` : base;
}

// NHR: one turn of the conversation; pure, so every path is tested without a microphone
export function turn(state: DialogState, raw: string, c: DialogContext): Turn {
  const t = tidy(raw).replace(new RegExp(`^(hey |ok |okay )?${tidy(c.caddyName)}\\b ?`), "").replace(/^(hey |ok |okay )?(caddy|kedi)\b ?/, "").trim();
  const s: DialogState = { ...state, turns: state.turns + 1 };
  const ms = c.lang === "ms";
  const done = (say: string, patch: Partial<DialogState> = {}): Turn => ({ state: { ...s, ...patch, lastSaid: say }, say, expect: "any" });

  if (!t) return done(ms ? "Ya?" : "Yes?");

  // NHR: answers to an open question come first
  const p = state.pending;
  if (p?.kind === "confirm_score") {
    if (YES.test(t)) return { state: { ...s, pending: null }, command: { do: "score", playerId: p.playerId, name: p.name, strokes: p.strokes }, expect: "any" };
    if (NO.test(t) && numberIn(t) === null) return done(ms ? "Dibatalkan. Tiada yang disimpan." : "Cancelled. Nothing saved.", { pending: null });
    const n = numberIn(t) ?? relativeScore(t, c.par);
    if (n !== null && n >= 1 && n <= 20 && !understandsAsCommand(t, c)) {
      const q = readBack(p.name, n, c.hole, c.lang, false);
      return { state: { ...s, pending: { ...p, strokes: n, low: false }, lastSaid: q }, say: q, expect: "yes_no" };
    }
  }
  if (p?.kind === "who_for") {
    const who = c.players.find((x) => t === x.name.toLowerCase() || t.startsWith(x.name.toLowerCase()) || (x.me && SELF.test(t)));
    if (who) {
      const q = readBack(label(who, c.lang), p.strokes, c.hole, c.lang, p.low);
      return { state: { ...s, pending: { kind: "confirm_score", playerId: who.id, name: label(who, c.lang), strokes: p.strokes, low: p.low }, lastSaid: q }, say: q, expect: "yes_no" };
    }
    if (NO.test(t)) return done(ms ? "Dibatalkan." : "Cancelled.", { pending: null });
  }
  if (p?.kind === "confirm_end") {
    if (YES.test(t)) return { state: { ...s, pending: null }, command: { do: "endRound" }, expect: "any" };
    if (NO.test(t)) return done(ms ? "Baik, teruskan bermain." : "Okay, carry on.", { pending: null });
  }

  // NHR: closing and greeting
  if (/^(thanks?( you)?|thank you|cheers|that s all|that is all|goodbye|bye|stop listening|terima kasih|ok thanks)\b/.test(t)) {
    const say = ms ? "Sama-sama. Panggil saya bila perlu." : `You're welcome. Say "${c.caddyName}" when you need me.`;
    return { state: { ...fresh(), lastSaid: say }, say, expect: "any", end: true };
  }
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|hai|helo|selamat)\b/.test(t) && t.split(" ").length <= 4) {
    const who = c.speaker && c.speaker.confidence >= SPEAKER_TRUST ? `, ${c.speaker.name}` : "";
    return done(ms ? `Hai${who}. Tanya "berapa jauh", "kayu apa", atau beritahu skor anda.` : `Hi${who}. Ask "how far", "what club", or tell me your score.`, { pending: null });
  }

  // NHR: specific phrases, then the older request rules
  for (const [re, make] of PHRASES) {
    if (!re.test(t)) continue;
    const cmd = make(t, c);
    if (!cmd) continue;
    if (cmd.do === "endRound") {
      if (!c.inRound) return done(ms ? "Tiada pusingan dimulakan." : "There is no round going.");
      const q = ms ? "Tamatkan pusingan ini?" : "End this round?";
      return { state: { ...s, pending: { kind: "confirm_end" }, lastSaid: q }, say: q, expect: "yes_no" };
    }
    if (cmd.do === "repeat") return { state: s, say: state.lastSaid || (ms ? "Belum ada apa-apa untuk diulang." : "Nothing to repeat yet."), expect: "any" };
    return { state: { ...s, pending: null }, command: cmd, expect: "any" };
  }

  // NHR: follow-ups about a club keep the topic
  const club = clubIn(t, c.clubs);
  if (club && (FOLLOW_UP.test(t) || state.topic === "club" || /\b(club|hit|use)\b/.test(t))) {
    return { state: { ...s, pending: null, topic: "club" }, command: { do: "club", club }, expect: "any" };
  }

  // NHR: requests win over scores, so "what club for 7 iron" is never saved as a 7
  const it = understand(t, c.players);
  if (!REQUESTS.includes(it.kind)) {
    const sc = spokenScore(t, c, it.kind === "score" ? it.parsed.confidence === "low" : false);
    if (sc.kind === "unknown_name") return done(ms ? "Saya tidak kenal nama itu. Siapa?" : "I do not know that name. Who was it?", { pending: { kind: "who_for", strokes: sc.strokes, low: sc.low } });
    if (sc.kind === "ask") {
      const q = ms ? `${sc.strokes}. Untuk siapa?` : `${sc.strokes}. Who is that for?`;
      return { state: { ...s, pending: { kind: "who_for", strokes: sc.strokes, low: sc.low }, lastSaid: q }, say: q, expect: "name" };
    }
    if (sc.kind === "score") {
      const name = label(sc.player, c.lang);
      const q = `${sc.byVoice && !sc.player.me ? (ms ? "Saya dengar " : "I heard ") : ""}${readBack(name, sc.strokes, c.hole, c.lang, sc.low)}`;
      return { state: { ...s, pending: { kind: "confirm_score", playerId: sc.player.id, name, strokes: sc.strokes, low: sc.low }, lastSaid: q }, say: q, expect: "yes_no" };
    }
  }

  switch (it.kind) {
    case "club": return { state: { ...s, pending: null, topic: "club" }, command: { do: "club", club }, expect: "any" };
    case "distance": return { state: { ...s, pending: null, topic: "distance" }, command: { do: "distance" }, expect: "any" };
    case "hazards": return { state: { ...s, pending: null, topic: "hazards" }, command: { do: "hazards" }, expect: "any" };
    case "layup": return { state: { ...s, pending: null, topic: "layup" }, command: { do: "layup" }, expect: "any" };
    case "why": return { state: { ...s, pending: null }, command: { do: "why" }, expect: "any" };
    case "quiet": return { state: { ...s, pending: null }, command: { do: "quiet" }, expect: "any", end: true };
    case "resume": return { state: { ...s, pending: null }, command: { do: "resume" }, expect: "any" };
    case "next": return { state: { ...s, pending: null }, command: { do: "hole", step: 1 }, expect: "any" };
    case "previous": return { state: { ...s, pending: null }, command: { do: "hole", step: -1 }, expect: "any" };
    case "help": return { state: { ...s, pending: null }, command: { do: "help" }, expect: "any" };
    default: {
      const why = it.kind === "unknown" && it.scoreProblem === "no_player" ? (ms ? "Saya tidak kenal nama itu. " : "I do not know that name. ") : "";
      return done(`${why}${ms ? 'Maaf, saya tidak faham. Cuba "berapa jauh", "kayu apa" atau "tolong".' : 'Sorry, I did not catch that. Try "how far", "what club", or "help".'}`);
    }
  }
}

const REQUESTS = ["club", "distance", "hazards", "layup", "why", "quiet", "resume", "help", "next", "previous"];
const FILLER = new Set(["a", "an", "the", "on", "hole", "for", "got", "get", "made", "make", "had", "have", "scored", "score", "shot", "took", "i", "ve", "me", "my", "it", "was", "just", "is", "that", "saya", "dapat", "untuk", "lubang", "aku", "okay", "ok", "so", "and", "he", "she", "with", "of", "in"]);

type SpokenScore =
  | { kind: "none" }
  | { kind: "ask"; strokes: number; low: boolean }
  | { kind: "unknown_name"; strokes: number; low: boolean }
  | { kind: "score"; player: Player; strokes: number; low: boolean; byVoice: boolean };

// NHR: a score in everyday words: "I got a four", "Ayham bogey", "par", "five"; names said aloud beat voice ID
export function spokenScore(t: string, c: DialogContext, lowFromParser = false): SpokenScore {
  const n = numberIn(t);
  const rel = relativeScore(t, c.par);
  const strokes = rel ?? n;
  if (strokes === null || strokes < 1 || strokes > 20) return { kind: "none" };
  const words = t.split(" ").filter((w) => w && !FILLER.has(w) && !(w in NUMBER_WORDS) && !/^\d+$/.test(w) && !Object.keys(RELATIVE).some((r) => r.split(" ").includes(w)));
  const low = lowFromParser || ["lima", "empat", "enam", "tujuh"].some((w) => t.split(" ").includes(w));
  if (words.length) {
    const said = words.join(" ");
    const named = c.players.find((p) => said === p.name.toLowerCase() || words.some((w) => p.name.toLowerCase() === w || (w.length >= 3 && p.name.toLowerCase().startsWith(w))));
    if (!named) return { kind: "unknown_name", strokes, low };
    return { kind: "score", player: named, strokes, low, byVoice: false };
  }
  const own = scoreOwner(t, c, null);
  if (own.ask || !own.player) return { kind: "ask", strokes, low };
  const byVoice = !!(c.speaker && c.speaker.confidence >= SPEAKER_TRUST && own.player.id === c.speaker.playerId);
  return { kind: "score", player: own.player, strokes, low, byVoice };
}

// NHR: true when a phrase is a request rather than a correction to a score
function understandsAsCommand(t: string, c: DialogContext): boolean {
  if (PHRASES.some(([re]) => re.test(t))) return true;
  const k = understand(t, c.players).kind;
  return ["club", "distance", "hazards", "layup", "why", "quiet", "resume", "help", "next", "previous"].includes(k);
}

// NHR: a full list of what can be said, for the help answer and the help screen
export function voiceHelp(lang: "en" | "ms", caddyName: string): string[] {
  if (lang === "ms") return [`"${caddyName}, berapa jauh"`, '"kayu apa", "dan kayu 3?"', '"bahaya", "kenapa"', '"saya lima", "Ayham empat"', '"kad skor", "latihan", "tetapan"', '"lubang seterusnya", "lubang 5"', '"saya nampak kilat", "guruh"', '"diam", "cakap semula", "ulang"', '"terima kasih" untuk tamat'];
  return [`"${caddyName}, how far?"`, '"What club?", "and the 3 wood?"', '"Any hazards?", "Why?", "Lay up?"', '"I got a four", "Ayham bogey", "par"', '"Show the scorecard", "my bag", "practice", "settings"', '"Next hole", "go to hole 5", "pin is at the back"', '"Log my 7 iron", "my ball is here"', '"I saw a flash", "thunder", "I feel unwell"', '"Competition mode", "be brief", "speak slower", "say that again"', '"Start here", "turn left", "auto walk on" (demo walk)', '"Who am I?" (voice ID)', '"Thanks" to finish'];
}
