// NHR - Nahid Hasan Rayan
// dialog.ts: a short spoken conversation with the caddy; turns words into one command and remembers context
import { remindAsk, whenAnswer, type RemindAsk, type ReminderKind } from "./reminders";
import { EITHER, isRequest, isStopMisheard, plainerWords, sameInEnglish, plainAsk, yesInItsWords } from "./plainAsk";
import { skyAnswer } from "./sky";
import { storyFor, type Part } from "./about";
import { proAnswer } from "./golfPro";
import { hearClub, joinWhom, onlyClub } from "./hearClub";
import { sceneAsk, type SceneTo } from "./sceneAsk";
import { banter, CHANGED, DONT_KNOW, FUN, impossible, JOKES, NOT_CAUGHT, otherTongue, phoneJob, QUIZ, RIDDLES } from "./banter";
import { direct, meant } from "./direct";
import { figures, general } from "./general";
import { mayHaveChanged, worldAnswer } from "../brain/world";
import { controlIn, inShort, wantsRestart, type Control } from "./control";
import { understand, tidy } from "./assistant";
import { numbersIn } from "../engine";
import type { Player } from "./round";
import { factIn, factOf, meaningOf, recall, refuseToKeep, type Fact, type Memory } from "./memory";
import { crisisText, greeting, isCrisis, ruleAnswer, smallTalk } from "./smalltalk";
import { KNOW_MS, knowMs } from "../brain/knowledgeMs";
import { GOLFY, ASKS, brain, CHATS, ENTRIES, isAdvice, offer, SURE, think, type Decision, type Topic } from "../brain/think";
import { NEAR_AT, bareAnswer, phraseFor, refuseToLearn, taughtFor, taughtInOne } from "../brain/learn";
import { nameHeard, unmishear } from "./mishear";
import { calledFirst } from "./session";
import { oftenLike } from "./askedOften";
import { golfAsk, type Asked } from "./golfAsk";
import { groupScores } from "./leaders";
import { nearest, soundsLike } from "./soundalike";
import { groupAct, spellCode, spokenCode, type GroupAct } from "./spokenGroup";
import { askedLog, askedMissed, clearsMissed } from "./spokenPhone";
import type { MissedKind } from "./missed";
import type { WeatherPart } from "./online";
import { spokenSetting, type SpokenSetting } from "./voiceSettings";

// NHR: the four tabs and the views inside them that voice can open
export type Tab = "play" | "improve" | "caddy" | "me";
// NHR: views inside the tabs
export type View = "hole" | "scorecard" | "bag" | "practice" | "tees" | "recall" | "plan" | "rounds" | "lab";
// NHR: play modes voice can switch to
export type PlayMode = "play" | "learn" | "relax" | "practice" | "competition";

// NHR: everything voice can ask the app to do; screens carry each one out, and advice still passes the rules gate
export type Command =
  | { do: "club"; club?: string }
  | { do: "distance" }
  // NHR: fresh readings for a precise position
  | { do: "pinpoint" }
  // NHR: the guided demo by voice
  | { do: "scene"; to: SceneTo }
  // NHR: one part of the story of the app, told in the demo by a tap
  | { do: "story"; id: Part["id"] }
  // NHR: the simulated shot on the screen: hit, or watched once more
  | { do: "shot" }
  // NHR: the dark resting screen, on or off
  | { do: "screen"; on: boolean }
  | { do: "hazards" }
  | { do: "layup" }
  | { do: "why" }
  | { do: "holePlan" }
  | { do: "leaders" }
  | { do: "scores"; hole?: number; list: { playerId: string; name: string; strokes: number }[] }
  // NHR: hole is given when an earlier hole is scored or put right
  | { do: "score"; playerId: string; name: string; strokes: number; hole?: number }
  // NHR: a score just stored by voice is put back to what it was, or taken off again
  | { do: "unscore"; playerId: string; name: string; hole: number; strokes: number; back: number | null }
  | { do: "putts"; n: number }
  // NHR: calls and messages noted during the round, and the written log of what was said
  | { do: "missed"; kind: MissedKind }
  | { do: "clearMissed" }
  | { do: "log"; how: "open" | "read" }
  // NHR: group rounds; agreed means the golfer has just said yes to sharing a name and scores
  | { do: "group"; act: "start" | "invite" | "leave" | "lock" | "unlock" | "who" | "code" | "find" | "open" | "close"; agreed?: boolean }
  | { do: "group"; act: "ask"; name: string; agreed?: boolean }
  | { do: "group"; act: "join"; code: string; agreed?: boolean }
  | { do: "group"; act: "let" | "deny"; playerId: string; name: string }
  | { do: "go"; tab: Tab; view?: View }
  | { do: "open"; what: "safety" | "group" | "guide" | "voice" | "name" | "memory" | "terms" | "privacy" | "debrief" }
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
  | { do: "safety"; event: "flash" | "thunder" | "siren" | "unwell" | "clear" | "emergency" | "fine" | "real" }
  | { do: "drank" }
  // NHR: how long the round has gone on, and what score to aim for
  | { do: "elapsed" }
  | { do: "target" }
  | { do: "speech"; rate: "slower" | "faster" | "normal"; again?: string }
  | { do: "voice"; to: "calm" | "phone" | "other" }
  | { do: "repeat" }
  | { do: "whoami" }
  | { do: "help" }
  | { do: "endRound" }
  | { do: "startRound"; holes: 9 | 18; start: 1 | 10; handicapRound: boolean; others: string[] }
  | { do: "note"; text: string }
  | { do: "fact"; fact: Omit<Fact, "ts"> }
  | { do: "recall"; q: string }
  | { do: "aboutMe" }
  | { do: "forget"; what: "last" | "all" | "match"; q: string }
  | { do: "teach"; say: string; means: string }
  | { do: "weather"; when: "now" | "tomorrow" | "sunset"; about?: WeatherPart }
  | { do: "lookup"; q: string }
  | { do: "online"; on: boolean }
  | { do: "set"; change: SpokenSetting }
  | { do: "tally"; hole?: number }
  // NHR: reminders, timers and alarms; span says whether a length or a clock time was asked for
  | { do: "remind"; ask: Exclude<RemindAsk, { act: "when" }>; span?: boolean }
  | { do: "where" }
  | { do: "scroll"; to: "down" | "up" | "top" | "bottom" }
  | { do: "close" }
  | { do: "export" }
  | { do: "wipe" }
  // NHR: questions about the golfer's own game, answered from logged shots and the card
  | { do: "holesLeft" }
  | { do: "myClub"; club?: string }
  | { do: "bestClub" }
  | { do: "myHandicap" }
  | { do: "lesson" }
  // NHR: learning: keep an answer, list what is not known yet
  | { do: "teachAnswer"; q: string; a: string }
  | { do: "toLearn" }
  | { do: "foundAnswer" }
  | { do: "wrong" }
  // NHR: the caddy's ears start afresh
  | { do: "restart" };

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
  // NHR: what the golfer has told the caddy, for greetings and learned phrases; absent when memory is off
  memory?: Memory | null;
  tees?: string[];
  // NHR: false when online answers are off, so a look-up is not offered
  online?: boolean;
  now?: number;
  // NHR: par of every hole, for scores on an earlier hole
  pars?: Record<number, number>;
  // NHR: players waiting to be let into the group, and whether sharing with a group was agreed to
  requests?: { playerId: string; name: string }[];
  shares?: boolean;
  // NHR: true when a score heard clearly is stored at once and said back; otherwise it is read back first and stored after a yes
  saveAtOnce?: boolean;
  // NHR: the score already on the card, so it is never replaced without asking
  // NHR: thunder or a siren the caddy thinks it heard and asked about; fresh for the first minute
  sky?: { fresh: boolean } | null;
  // NHR: true while the guided demo is open
  tour?: boolean;
  // NHR: whose groups are on the lobby board, so "join Farid" is understood however it was written; given only in the demo, where nobody's name is really shared
  hosts?: readonly string[];
  onCard?: (playerId: string, hole: number) => number | null;
}

// NHR: open questions the caddy is waiting on an answer for
export type Pending =
  | { kind: "confirm_score"; playerId: string; name: string; strokes: number; low: boolean; hole?: number }
  // NHR: the whole group's scores for one hole, read back together
  | { kind: "confirm_scores"; hole: number; list: { playerId: string; name: string; strokes: number }[] }
  // NHR: a finished hole with no score; a plain number is the answer
  | { kind: "hole_score"; hole: number; playerId?: string }
  // NHR: "go to hole", with the number lost
  | { kind: "which_hole" }
  | { kind: "which_screen" }
  // NHR: a reminder whose time is still missing
  | { kind: "remind_when"; what: string; remind: ReminderKind }
  | { kind: "let_in"; playerId: string; name: string }
  | { kind: "join_code" }
  | { kind: "confirm_group"; act: "start" | "leave" | "join" | "open" | "ask"; code?: string; name?: string }
  | { kind: "who_for"; strokes: number; low: boolean }
  | { kind: "confirm_end" }
  | { kind: "confirm_forget" }
  | { kind: "confirm_online" }
  | { kind: "did_you_mean"; text: string; ids: string[] }
  // NHR: words that only sounded like a request; it is asked before it is done
  | { kind: "sounded_like"; text: string }
  // NHR: a riddle or quiz question waiting for its answer, and a knock-knock joke told by the golfer
  | { kind: "riddle"; from: "riddle" | "quiz"; i: number }
  | { kind: "knock"; step: 1 | 2; who: string }
  | { kind: "teach"; q: string; at: number }
  | { kind: "confirm_teach"; q: string; a: string };

// NHR: conversation memory; small on purpose, and gone when the conversation ends
export interface DialogState {
  pending: Pending | null;
  topic: "club" | "distance" | "hazards" | "layup" | null;
  lastSaid: string;
  turns: number;
  // NHR: the last words the model answered and what else they could have meant, for "that's not what I asked"
  guess?: { text: string; ids: string[] } | null;
  // NHR: the golfer's last few sentences in this talk, how many jokes and riddles were told, what was last asked for, and how often there was no answer
  asked?: string[];
  told?: { joke: number; riddle: number; quiz: number; fun: number; last: "joke" | "fun" | "riddle" | "quiz" | null };
  missed?: number;
  // NHR: the part of the story of the app that was told last, and the turn it was told in, for "tell me more"
  story?: { id: Part["id"]; at: number } | null;
  // NHR: the last answer that was not about golf, so "times two", "and Germany?" and "are you sure" can follow it
  wit?: { num?: number; capital?: boolean } | null;
  // NHR: the last score stored by voice and what was on the card before it, for "undo" and "no, five"
  saved?: { playerId: string; name: string; hole: number; strokes: number; back: number | null; at: number } | null;
}

// NHR: the answer to one turn: something to say now, a command to carry out, and whether to keep listening
export interface Turn {
  state: DialogState;
  say?: string;
  command?: Command;
  expect: "yes_no" | "name" | "any";
  end?: boolean;
  // NHR: the golfer asked for the microphone to go off, not just for the talk to end
  micOff?: boolean;
  // NHR: two questions in one breath: the answer to the part that is not golf, said before or after the golf answer
  first?: string;
  after?: string;
  // NHR: nothing on the phone could answer this; it may go online when the golfer allows that
  open?: string;
  // NHR: a ready reply found from a key word, which a better match may replace
  soft?: boolean;
  // NHR: advice from the knowledge list or from the golfer goes through the rules gate as this kind of message
  gate?: "golf_note" | "small_talk";
  // NHR: the golfer confirmed what some words mean, or said the meaning was wrong
  learned?: { text: string; id: string };
  unlearn?: string;
  // NHR: a question to keep until somebody knows the answer
  asked?: string;
  // NHR: only about the talk itself, such as stop or repeat; nothing is learned or written down from it
  control?: Control;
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
// NHR: a number up to 99 in words or digits, for settings such as a handicap
const wideNumber = (t: string): number | null => {
  const n = numbersIn(t)[0];
  return n !== undefined && Number.isInteger(n) && n >= 0 && n < 100 ? n : null;
};

const SAFETY = /\b(bleeding|broke (his|her|their|my) |chest pain|chest hurts|(is it|are we) safe to (play|go on|continue|be out)|my (back|neck|head|knee|wrist|elbow|shoulder|ankle|arm|leg|hip|foot|hand|finger|stomach|eye|heart) (is |really |so )*(hurts?|hurting|aches?|sore|broken|bleeding|killing me|swollen)|i (hurt|broke|twisted|sprained) my|can(not| t| not) breathe|siren|hon kelab|saw (a )?flash|lightning|kilat|thunder|guruh|all clear|clear to play|unwell|dizzy|faint|pening|tak sihat|emergency|ambulance|call (for )?help|kecemasan|unconscious|heart attack|seizure|choking|(not|isn t|stopped) (breathing|moving|responding)|collapsed|fainted|passed out|pengsan)\b/;
// NHR: "will there be thunder later" asks for a forecast; "I heard thunder" does not
const FORECAST = /\b(weather|forecast|cuaca|ramalan|umbrella|raining|rain|hujan|temperature|suhu|how (hot|windy|cold|humid)|windy|sunset|matahari terbenam|gelap)\b|^(will|is|are|any)\b.*\b(lightning|thunder|storms?)\b.*\b(today|later|tonight|tomorrow|coming|forecast|expected)\b|\bwill (there be|it) (a )?(storm|thunder|lightning)\b/;
// NHR: the one thing asked about the weather, so a question about the temperature is not answered with the wind
function weatherPart(t: string): { about?: WeatherPart } {
  const parts = ([["heat", /\b(temperature|suhu|how (hot|cold|warm)|panas|sejuk)\b/], ["wind", /\b(wind|windy|angin)\b/], ["rain", /\b(rain|raining|umbrella|hujan|payung)\b/]] as const).filter(([, re]) => re.test(t));
  return parts.length === 1 ? { about: parts[0]![0] } : {};
}
const SEEN = /\b(saw|heard|hear|see|flash|nampak|dengar)\b/;

const list = (t: string) => t.split(/,| and | dan |&/i).map((x) => x.trim()).filter((x) => x && x.length <= 24).slice(0, 3);

// NHR: requests beyond a shot: memory, forecast, settings, moving around; said is the golfer's own spelling, t is tidy
function widerRequest(said: string, t: string, c: DialogContext, s: DialogState): Command | null {
  if (FORECAST.test(t) && !SEEN.test(t)) return { do: "weather", when: /\b(tomorrow|esok)\b/.test(t) ? "tomorrow" : /\b(sunset|matahari terbenam|gelap)\b/.test(t) ? "sunset" : "now", ...weatherPart(t) };
  if (SAFETY.test(t)) return null;
  let m = said.match(/^(?:please )?when i say (.+?),? (?:i mean|it means|that means|do) (.+?)[.!]?$/i);
  if (m) return { do: "teach", say: m[1]!, means: m[2]! };
  if (/\b(what do you (know|remember) about me|tell me about myself|what have i told you|what (did|have) i (tell|told|ask|asked) you to (remember|keep|note)|apa (awak|anda) tahu tentang saya)\b/.test(t)) return { do: "aboutMe" };
  m = said.match(/^(?:do you remember|what did i (?:say|tell you)|what do you remember|what (?:was|is) my note|(?:read|show|check|find) (?:me )?my notes?|my notes|apa (?:yang )?saya (?:cakap|kata)|baca nota(?: saya)?)\b(?:\s*(?:about|on|for|of|tentang))?\s*(.*?)[?.!]*$/i);
  if (m) return { do: "recall", q: m[1] ?? "" };
  m = said.match(/^(?:please |can you |could you )?(?:remember|note down|note|make a note|take a note|write (?:this )?down|jot down|don'?t forget|ingatkan|ingat|catat)(?: that| this| of| bahawa)?[\s:,]+(.{3,})$/i);
  if (m) return { do: "note", text: m[1]!.replace(/[.!]+$/, "") };
  if (/^(forget everything|clear your memory|delete (all )?my notes|forget (all )?about me|lupakan semua)\b/.test(t)) return { do: "forget", what: "all", q: "" };
  if (/^(forget (the |my )?last (note|one|thing)|delete (the |my )?last note|padam nota terakhir)\b/.test(t)) return { do: "forget", what: "last", q: "" };
  m = said.match(/^(?:forget(?: about| what i said about)?|delete my notes? (?:about|on)|lupakan)\s+(?!it\b|that\b|this\b)(.{2,}?)[.!]?$/i);
  if (m) return { do: "forget", what: "match", q: m[1]! };
  if (/\b(online answers?|internet( answers?)?|go online|go offline|jawapan dalam talian|dalam talian)\b/.test(t) && /\b(on|off|go|enable|disable|stop|allow|hidupkan|matikan)\b/.test(t)) return { do: "online", on: !/\b(off|offline|disable|stop|matikan)\b/.test(t) };
  if (/^(let s |please )?(start|begin|play|mula|mulakan)\b.*\b(round|holes|pusingan|lubang)\b/.test(t) || /^(start|begin) (the )?back nine\b/.test(t)) {
    const w = said.match(/\b(?:with|dengan|bersama)\s+(.+?)[.!]?$/i);
    return { do: "startRound", holes: /\b(9|nine|sembilan)\b/.test(t) ? 9 : 18, start: /\b(back nine|from (hole )?(ten|10))\b/.test(t) ? 10 : 1, handicapRound: /\b(handicap|qualifying)\b/.test(t), others: w ? list(w[1]!) : [] };
  }
  if (/\b((what( s| is)?|how s|tell me) my score|my score so far|how am i (doing|scoring|playing)|(over|under) par (am i|so far)|am i (over|under)|what am i on|skor saya (berapa|setakat)|berapa skor saya)\b/.test(t)) return { do: "tally" };
  if (/\b(where am i|which hole|what hole|what s this hole|how long is this hole|stroke index|what par|what s the par|what screen|read (this|the) screen|lubang berapa|par berapa)\b/.test(t)) return { do: "where" };
  if (/^(scroll|go|move|page|swipe) ?(down|up)$|^scroll( to)?( the)? (top|bottom)$|^(more|skrol (bawah|atas)|ke (atas|bawah))$|^(top|bottom) of the (page|screen)$/.test(t)) return { do: "scroll", to: /top/.test(t) ? "top" : /bottom/.test(t) ? "bottom" : /\b(up|atas)\b/.test(t) ? "up" : "down" };
  if (/^(close( (this|it|that|the \w+))?|go back|back|dismiss|i understand|got it|hide (this|it)|tutup|kembali|saya faham)$/.test(t)) return { do: "close" };
  if (/^(export|back up|eksport)\b.*\b(data|everything|rounds?)\b/.test(t)) return { do: "export" };
  if (/^(delete|erase|wipe|padam) (everything|all my data|my data|semua)\b/.test(t)) return { do: "wipe" };
  if (/\b(terms( of use)?|terma)\b/.test(t) && t.split(" ").length <= 6) return { do: "open", what: "terms" };
  if (/\b(privacy( notice)?|notis privasi)\b/.test(t) && t.split(" ").length <= 6) return { do: "open", what: "privacy" };
  if (/\b(debrief|last round|round summary|ringkasan)\b/.test(t) && t.split(" ").length <= 6) return { do: "open", what: "debrief" };
  if (/^(learn|teach you) (your|my) name$|^learn how i say (your name|nhr)$/.test(t)) return { do: "open", what: "name" };
  if (/^(open|show|see) (your |my |the )?memory$|^memory$|^ingatan$/.test(t)) return { do: "open", what: "memory" };
  const change = spokenSetting(t, c.tees ?? [], wideNumber);
  if (change) return { do: "set", change };
  const fact = factIn(said);
  void s;
  return fact ? { do: "fact", fact } : null;
}

// NHR: phrases checked before the older assistant rules, longest and most specific first
const PHRASES: [RegExp, (t: string, c: DialogContext) => Command | null][] = [
  [/^(i |we )?(just |already |have |ve )*(drank|had (some|a|my) (water|drink|sip)|had a drink of water|drunk( some)? water|dah minum|sudah minum)( (some )?water)?( now| already)?$/, () => ({ do: "drank" })],
  [/\b(siren|hon kelab)\b/, () => ({ do: "safety", event: "siren" })],
  [/\b(saw (a )?flash|lightning|kilat)\b/, () => ({ do: "safety", event: "flash" })],
  [/\b(thunder|heard thunder|guruh)\b/, () => ({ do: "safety", event: "thunder" })],
  [/\b(all clear|clear to play)\b/, () => ({ do: "safety", event: "clear" })],
  [/\b(feel (unwell|sick|dizzy|faint)|not feeling well|pening|tak sihat)\b/, () => ({ do: "safety", event: "unwell" })],
  [/\bchest (pain|hurts)\b|\bmy heart (hurts|aches)\b|\bcan(not| t| not) breathe\b|\bbleeding (a lot|badly|heavily)\b/, () => ({ do: "safety", event: "emergency" })],
  [/\b(is it|are we) safe to (play|go on|continue|be out)\b/, () => ({ do: "open", what: "safety" })],
  [/\b(emergency|call (for )?help|ambulance|kecemasan|unconscious|heart attack|seizure|choking|(not|isn t|stopped) (breathing|moving|responding)|collapsed|fainted|passed out|pengsan)\b/, () => ({ do: "safety", event: "emergency" })],
  [/\b(safety)\b/, () => ({ do: "open", what: "safety" })],
  [/\b(speak|talk|say it)? ?(more )?slow(er|ly)?\b|\bperlahan\b/, () => ({ do: "speech", rate: "slower" })],
  [/\b(speak |talk )?(faster|quicker)\b|\b(speed up|talk fast|speak fast)\b|\bcepat\b/, () => ({ do: "speech", rate: "faster" })],
  [/\b(change|switch|use) (to )?(your|the|a|another|different) (other |different )?(speaking )?voice\b|\btukar suara\b/, () => ({ do: "voice", to: "other" })],
  [/\b(use|switch to|change to) (the |your )?(phone s|phones|phone) voice\b/, () => ({ do: "voice", to: "phone" })],
  [/\b(use|switch to|change to|go back to) (the |your )?(calm|own|normal|old) voice\b/, () => ({ do: "voice", to: "calm" })],
  [/\bnormal speed\b/, () => ({ do: "speech", rate: "normal" })],
  [/\b(say (that|it) again|repeat( that)?|come again|pardon|ulang)\b/, () => ({ do: "repeat" })],
  [/\b(who am i|who is (speaking|talking)|whose voice|know my voice|siapa saya)\b/, () => ({ do: "whoami" })],
  [/\b(voice id|my voice|learn my voice|enrol|enroll|voice profile)\b/, () => ({ do: "open", what: "voice" })],
  [/\b(demo guide|classroom guide|guide|demo mode|(?:start|open|show|begin|run)(?: me)?(?: the| a)? demo)\b/, () => ({ do: "open", what: "guide" })],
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
  [/\b(shot|swing|ball|golf) (lab|laboratory|simulator|simulation|twin)\b|\bdigital twin\b|\b(open|show me|go to|start) (me )?(the )?(lab|simulator|simulation)\b/, () => ({ do: "go", tab: "improve", view: "lab" })],
  [/\b(rehears(?:e|al|ing)|practi[cs]e (?:this|the|a) hole|shot plan|plan (the|a|my) shot|plan tab)\b/, () => ({ do: "go", tab: "improve", view: "plan" })],
  [/\b(my|past|old|previous|show (?:me )?(?:the )?) ?(rounds|round history|stats|statistics|averages?)\b|^(round )?(history|statistics|stats)$/, () => ({ do: "go", tab: "improve", view: "rounds" })],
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

const label = (p: Player, lang: "en" | "ms") => (p.me && /^(you|anda)?$/i.test(p.name.trim()) ? (lang === "ms" ? "Anda" : "You") : p.name);

// NHR: how long "undo" and "no, five" reach back to the last score (proposals)
const UNDO_MS = 10 * 60_000;
const FIX_MS = 45_000;
// NHR: more than this over par is asked first, because a wrong number is likelier than such a score (a proposal)
const UNUSUAL = 5;

// NHR: a score is stored at once when the number, the hole and the golfer are all clear; anything less is asked first
function keepScore(who: Player, strokes: number, hole: number, clear: boolean, s: DialogState, c: DialogContext): Turn {
  const name = label(who, c.lang);
  const before = c.onCard?.(who.id, hole) ?? null;
  const par = c.pars?.[hole] ?? c.par;
  const saved = { playerId: who.id, name, hole, strokes, back: before, at: c.now ?? 0 };
  if (before === strokes) {
    const say = c.lang === "ms" ? `${name} sudah ada ${strokes} di lubang ${hole}.` : name === "You" ? `You already have ${strokes} on hole ${hole}.` : `${name} already has ${strokes} on hole ${hole}.`;
    return { state: { ...s, pending: null, lastSaid: say }, say, expect: "any" };
  }
  if (c.saveAtOnce && clear && before === null && strokes <= par + UNUSUAL) return { state: { ...s, pending: null, saved }, command: { do: "score", playerId: who.id, name, strokes, hole }, expect: "any" };
  const q = before === null ? readBack(name, strokes, hole, c.lang, false) : c.lang === "ms" ? `${name} ada ${before} di lubang ${hole}. Tukar kepada ${strokes}?` : `${name === "You" ? "You have" : `${name} has`} ${before} on hole ${hole}. Change it to ${strokes}?`;
  const said = before === null && !who.me && c.speaker && c.speaker.confidence >= SPEAKER_TRUST && c.speaker.playerId === who.id ? `I heard ${q}` : q;
  return { state: { ...s, pending: { kind: "confirm_score", playerId: who.id, name, strokes, low: false, hole }, lastSaid: said }, say: said, expect: "yes_no" };
}

// NHR: "undo", "that's wrong" and "no, five" about the score just stored
function afterScore(t: string, s: DialogState, c: DialogContext): Turn | null {
  const last = s.saved;
  const since = (c.now ?? 0) - (last?.at ?? 0);
  if (!last || since > UNDO_MS) return null;
  const undo = /^(?:please )?(?:undo|and do|undone|on do|take|delete|remove|cancel|clear|erase|scratch|batalkan|padam)(?: (?:it|that|this|the|my|last|score|one|back|off|skor|tadi))*$/.test(t);
  if (undo || (since <= FIX_MS && /^(?:no )?(?:that s|that is|it s|it is|this is|that was)? ?(?:wrong|not right|incorrect|not correct|a mistake)(?: score| number)?$/.test(t))) return { state: { ...s, pending: null, saved: null }, command: { do: "unscore", playerId: last.playerId, name: last.name, hole: last.hole, strokes: last.strokes, back: last.back }, expect: "any" };
  if (since > FIX_MS) return null;
  const m = t.match(/^(?:(?:no|sorry|wait|actually|not \w+|wrong|it was|it s|it is|that was|i said|i meant|i mean|i got|i made|make it|make that|change it to|change that to|should be|it should be|a|an) )+(.+)$/);
  if (!m) return null;
  const n = relativeScore(m[1]!, c.pars?.[last.hole] ?? c.par) ?? (m[1]!.split(" ").length <= 2 ? numberIn(m[1]!) : null);
  if (!n || n < 1 || n > 15 || n === last.strokes) return null;
  const who = c.players.find((x) => x.id === last.playerId);
  if (!c.saveAtOnce && who) return keepScore(who, n, last.hole, true, s, c);
  return { state: { ...s, pending: null, saved: { ...last, strokes: n, at: c.now ?? 0 } }, command: { do: "score", playerId: last.playerId, name: last.name, strokes: n, hole: last.hole }, expect: "any" };
}

// NHR: open questions that take any words at all as their answer, so nothing is read into them
const OWN_WORDS = ["riddle", "knock", "join_code", "confirm_teach", "who_for"];

// NHR: golf requests in everyday or half-heard words, before anything more general has a say
function golfer(heard: string, state: DialogState, c: DialogContext): Turn | null {
  if (c.lang !== "en" || (state.pending && OWN_WORDS.includes(state.pending.kind))) return null;
  const s: DialogState = { ...state, turns: state.turns + 1, wit: null };
  const p = state.pending;
  const clean = tidy(heard).replace(new RegExp(`^(?:(?:hey|hi|ok|okay) )?${tidy(c.caddyName)} `), "");
  if (c.inRound && !p) {
    const x = afterScore(clean, s, c);
    if (x) return x;
  }
  const place = p?.kind === "which_screen" ? golfAsk(`open ${clean}`, c.caddyName, { players: c.players, par: c.par, hole: c.hole, inRound: c.inRound }) : null;
  if (place?.kind === "do") return { state: { ...s, pending: null }, command: place.command, expect: "any" };
  if (p?.kind === "which_hole") {
    const n = numberIn(clean) ?? numberIn(tidy(unmishear(`go to hole ${clean}`)));
    if (n && n >= 1 && n <= 18) return { state: { ...s, pending: null }, command: { do: "holeN", n }, expect: "any" };
  }
  const a: Asked | null = golfAsk(heard, c.caddyName, { players: c.players, par: c.par, hole: c.hole, pars: c.pars, inRound: c.inRound });
  // NHR: a storm that is asked about is a forecast; everything else with a warning word in it belongs to safety
  if (!a || (SAFETY.test(clean) && !(a.kind === "do" && a.command.do === "weather"))) return null;
  const free = { ...s, pending: null };
  if (a.kind === "do") return { state: { ...free, topic: a.command.do === "club" || a.command.do === "distance" || a.command.do === "hazards" ? a.command.do : s.topic }, command: a.command, expect: "any" };
  if (a.kind === "end") {
    const q = "End this round?";
    return { state: { ...s, pending: { kind: "confirm_end" }, lastSaid: q }, say: q, expect: "yes_no" };
  }
  if (a.kind === "need" && a.what !== "score") {
    const q = a.what === "hole" ? "Which hole?" : "Which screen? Play, Improve, Caddy, or Me.";
    return { state: { ...s, pending: { kind: a.what === "hole" ? "which_hole" : "which_screen" }, lastSaid: q }, say: q, expect: "any" };
  }
  const open = p?.kind === "hole_score" || p?.kind === "confirm_score" ? p : null;
  const hole = a.hole ?? open?.hole ?? c.hole;
  const own = scoreOwner(a.kind === "score" && a.self ? "i" : "", c, a.who ?? open?.playerId ?? null);
  if (a.kind === "need") {
    const who = own.player ?? c.players.find((x) => x.me) ?? null;
    const q = who && !who.me ? `What did ${who.name} score on hole ${hole}?` : `What did you make on hole ${hole}?`;
    return { state: { ...s, pending: { kind: "hole_score", hole, ...(who ? { playerId: who.id } : {}) }, lastSaid: q }, say: q, expect: "any" };
  }
  if (!own.player) {
    const q = `${a.strokes}. Who is that for?`;
    return { state: { ...s, pending: { kind: "who_for", strokes: a.strokes, low: false }, lastSaid: q }, say: q, expect: "name" };
  }
  // NHR: with others around, "I got a five" may be somebody else speaking, unless the caddy was called or knows the voice of its own golfer
  const mine = a.who !== null || c.players.length <= 1 || calledFirst(heard, c.caddyName) || ((c.speaker?.confidence ?? 0) >= SPEAKER_TRUST && own.player.me);
  return keepScore(own.player, a.strokes, hole, a.exact && mine, s, c);
}

function readBack(name: string, strokes: number, hole: number, lang: "en" | "ms", low: boolean): string {
  const base = lang === "ms" ? `${name}, ${strokes} untuk lubang ${hole}. Simpan?` : `${name}, ${strokes} on hole ${hole}. Save it?`;
  return low ? `${base} ${lang === "ms" ? "Nombor itu mudah tersalah dengar." : "That number is easy to mishear."}` : base;
}

const QUESTION = /^(what|whats|how|why|when|where|who|which|whose|can|could|may|should|shall|do|does|did|is|are|am|was|were|will|would|has|have|tell me|explain|describe|define|any|apa|siapa|bila|mana|kenapa|mengapa|bagaimana|macam mana|berapa|boleh|adakah)\b/;
// NHR: true when the words are a question rather than a remark
export const isQuestion = (raw: string) => /\?\s*$/.test(raw.trim()) || QUESTION.test(tidy(raw));

// NHR: read a spoken code back before joining, with what will be shared when that was not agreed to before
function askJoin(code: string, s: DialogState, c: DialogContext): Turn {
  const ms = c.lang === "ms";
  const share = c.shares ? "" : ms ? " Nama dan skor anda akan dikongsi dengan kumpulan." : " Your name and scores will be shared with the group.";
  const q = ms ? `Sertai kumpulan ${spellCode(code)}?${share}` : `Join group ${spellCode(code)}?${share}`;
  return { state: { ...s, pending: { kind: "confirm_group", act: "join", code }, lastSaid: q }, say: q, expect: "yes_no" };
}

function groupTurn(g: GroupAct, s: DialogState, c: DialogContext): Turn {
  const ms = c.lang === "ms";
  const ask = (say: string, pending: Pending): Turn => ({ state: { ...s, pending, lastSaid: say }, say, expect: "yes_no" });
  const run = (command: Command): Turn => ({ state: { ...s, pending: null }, command, expect: "any" });
  if (g.act === "join") {
    if (g.code) return askJoin(g.code, s, c);
    return { ...ask(ms ? "Sebut kod itu, satu aksara demi satu." : "Say the code, one letter or number at a time.", { kind: "join_code" }), expect: "any" };
  }
  if (g.act === "start" && !c.shares) return ask(ms ? "Untuk kumpulan, nama dan skor anda dikongsi melalui pelayan kumpulan. Lokasi tidak sekali-kali. Mulakan?" : "In a group, your name and scores are shared through the group server, never your location. Start it?", { kind: "confirm_group", act: "start" });
  if (g.act === "leave") return ask(ms ? "Keluar dari kumpulan? Skor anda kekal di telefon ini." : "Leave the group? Your scores stay on this phone.", { kind: "confirm_group", act: "leave" });
  // NHR: strangers see this, so it is always asked, even when sharing with a group was agreed to before
  if (g.act === "open") return ask(ms ? "Letakkan kumpulan anda di lobi? Pemain lain akan nampak nama anda dan tempat kosong." : "Put your group in the lobby? Other golfers will see your name and how many places are left.", { kind: "confirm_group", act: "open" });
  if (g.act === "ask") return ask(ms ? `Minta masuk kumpulan ${g.name}? Nama dan skor anda akan dikongsi dengan mereka.` : `Ask to join the group of ${g.name}? Your name and scores will be shared with them.`, { kind: "confirm_group", act: "ask", name: g.name });
  if (g.act !== "let" && g.act !== "deny") return run({ do: "group", act: g.act });
  const all = c.requests ?? [];
  if (!all.length) return { state: { ...s, pending: null }, say: ms ? "Tiada sesiapa meminta masuk." : "Nobody is asking to join.", expect: "any" };
  const hit = g.name ? all.filter((r) => tidy(r.name).startsWith(g.name) || g.name.startsWith(tidy(r.name))) : all;
  // NHR: a name that was not heard clearly is never a guess about who comes in
  if (hit.length === 1) return g.name || all.length === 1 ? run({ do: "group", act: g.act, playerId: hit[0]!.playerId, name: hit[0]!.name }) : run({ do: "group", act: "who" });
  return run({ do: "group", act: "who" });
}

// NHR: a score for a named hole: "change hole 3 to five", "hole three was a bogey", "I got a six on hole 2"
function holeScore(t: string, c: DialogContext): { hole: number; strokes: number } | null {
  const m = t.match(/^(?:please )?(?:change|make|correct|fix|set|put|tukar|betulkan) (?:my |the )?(?:score )?(?:on |for |at )?(?:hole|lubang) (\w+)(?: score)? (?:to|as|at|jadi|ke|kepada) (?:a |an )?(.+)$/) ?? t.match(/^(?:on |for )?(?:hole|lubang) (\w+) (?:was|is|i (?:got|made|had|took|scored)|saya dapat) (?:a |an )?(.+)$/);
  const back = m ? null : t.match(/^(?:no )?i (?:got|made|had|took|scored) (?:a |an )?(.+) on (?:hole )(\w+)$/);
  const [h, v] = m ? [m[1]!, m[2]!] : back ? [back[2]!, back[1]!] : ["", ""];
  const hole = numberIn(h);
  if (!hole || hole < 1 || hole > 18) return null;
  const strokes = relativeScore(v, c.pars?.[hole] ?? 4) ?? numberIn(v);
  return strokes && strokes >= 1 && strokes <= 20 ? { hole, strokes } : null;
}

// NHR: requests about the group, the phone and earlier holes
function otherRequest(t: string, s: DialogState, c: DialogContext): Turn | null {
  const run = (command: Command): Turn => ({ state: { ...s, pending: null }, command, expect: "any" });
  if (clearsMissed(t)) return run({ do: "clearMissed" });
  const missed = askedMissed(t);
  if (missed) return run({ do: "missed", kind: missed });
  const log = askedLog(t);
  if (log) return run({ do: "log", how: log });
  const g = groupAct(t);
  if (g && !((g.act === "let" || g.act === "deny") && !c.requests?.length && !/\b(group|join|request|kumpulan)\b/.test(t))) return groupTurn(g, s, c);
  const me = c.players.find((p) => p.me);
  const hs = c.inRound && me ? holeScore(t, c) : null;
  if (hs) {
    const q = readBack(label(me!, c.lang), hs.strokes, hs.hole, c.lang, false);
    return { state: { ...s, pending: { kind: "confirm_score", playerId: me!.id, name: label(me!, c.lang), strokes: hs.strokes, low: false, hole: hs.hole }, lastSaid: q }, say: q, expect: "yes_no" };
  }
  const putts = c.inRound ? t.match(/^(?:i )?(?:had |took |made |needed |with )?(\w+) putts?$/) : null;
  const n = putts ? (putts[1] === "no" || putts[1] === "zero" ? 0 : putts[1] === "a" ? 1 : numberIn(putts[1]!)) : null;
  return n !== null && n >= 0 && n <= 9 ? run({ do: "putts", n }) : null;
}

// NHR: carry out one meaning found by the model
function act(id: string, text: string, others: string[], s: DialogState, c: DialogContext): Turn {
  if (id === "b:help") return { state: { ...s, pending: null }, command: { do: "help" }, expect: "any" };
  if (id.startsWith("b:")) return answer({ ...s, turns: s.turns - 1, pending: null }, CHATS[id.slice(2)]!, CHATS[id.slice(2)]!, c);
  const guess = { text, ids: others };
  if (id.startsWith("k:")) {
    const e = ENTRIES[id.slice(2)]!;
    const mine = c.lang === "ms" ? KNOW_MS[id.slice(2)] : undefined;
    if (mine) return { state: { ...s, pending: null, guess, lastSaid: mine }, say: mine, gate: isAdvice(e.topic) ? "golf_note" : "small_talk", expect: "any" };
    const lead = c.lang === "ms" ? "Saya hanya ada ini dalam bahasa Inggeris. " : "";
    return { state: { ...s, pending: null, guess, lastSaid: lead + e.answer }, say: lead + e.answer, gate: isAdvice(e.topic) ? "golf_note" : "small_talk", expect: "any" };
  }
  const a = ASKS[id.slice(2)]!.command;
  const ms = c.lang === "ms";
  if (a.do === "endRound") {
    if (!c.inRound) return { state: { ...s, pending: null }, say: ms ? "Tiada pusingan dimulakan." : "There is no round going.", expect: "any" };
    const q = ms ? "Tamatkan pusingan ini?" : "End this round?";
    return { state: { ...s, pending: { kind: "confirm_end" }, guess, lastSaid: q }, say: q, expect: "yes_no" };
  }
  if (a.do === "startRound" && c.inRound) return { state: { ...s, pending: null }, say: ms ? 'Pusingan sedang berjalan. Kata "tamatkan pusingan" dahulu.' : 'A round is already going. Say "end the round" first.', expect: "any" };
  if (a.do === "repeat") return { state: s, say: s.lastSaid || (ms ? "Belum ada apa-apa untuk diulang." : "Nothing to repeat yet."), expect: "any" };
  if (a.do === "foundAnswer") return askAnswer(c.memory?.asked[c.memory.asked.length - 1]?.q ?? null, s, c);
  if (a.do === "wrong") return wrongAnswer(s, c);
  const command: Command = a.do === "club" || a.do === "myClub" || a.do === "logShot" ? { ...a, club: clubIn(tidy(text), c.clubs) } : a;
  const topic = a.do === "club" || a.do === "distance" || a.do === "hazards" || a.do === "layup" ? a.do : s.topic;
  return { state: { ...s, pending: null, topic, guess }, command, expect: "any", end: a.do === "quiet" };
}

const offerText = (ids: string[], ms: boolean) => {
  const [a, b] = ids.map((i) => `"${offer(i)}"`);
  return ms ? `Adakah anda maksudkan ${a}${b ? `, atau ${b}` : ""}?` : `Did you mean ${a}${b ? `, or ${b}` : ""}?`;
};

// NHR: ask for the answer to a question the caddy could not answer
function askAnswer(q: string | null, s: DialogState, c: DialogContext): Turn {
  const ms = c.lang === "ms";
  if (!c.memory) return { state: { ...s, pending: null }, say: ms ? 'Ingatan dimatikan. Kata "hidupkan ingatan" dahulu.' : 'My memory is off. Say "turn on memory" first.', expect: "any" };
  const say = q
    ? ms ? `Bagus. Soalan terakhir yang saya tak tahu: "${q}". Apa jawapannya?` : `Good. The last thing I didn't know was: "${q}". What's the answer?`
    : ms ? 'Boleh. Kata begini: "jawapan untuk" soalan itu, "ialah", kemudian jawapannya.' : 'I\'d like that. Say it like this: when I ask "what grass is this", say "cow grass".';
  return { state: { ...s, pending: q ? { kind: "teach", q, at: c.now ?? Date.now() } : null, lastSaid: say }, say, expect: "any" };
}

// NHR: "that's not what I asked": forget the guess and offer the next one
function wrongAnswer(s: DialogState, c: DialogContext): Turn {
  const ms = c.lang === "ms";
  const g = s.guess;
  const ids = g?.ids ?? [];
  const say = `${ms ? "Maaf." : "Sorry about that."} ${ids.length ? offerText(ids, ms) : ms ? "Cuba cakap dengan cara lain." : "Try asking it another way."}`;
  return { state: { ...s, guess: null, pending: ids.length ? { kind: "did_you_mean", text: g!.text, ids } : null, lastSaid: say }, say, unlearn: g?.text, expect: ids.length ? "yes_no" : "any" };
}

// NHR: keep an answer from the golfer, or say why not
function keepAnswer(q: string, a: string, s: DialogState, c: DialogContext): Turn {
  const ms = c.lang === "ms";
  const no = refuseToLearn(q, a);
  if (no) {
    const say = no === "safety" ? (ms ? "Untuk keselamatan, saya ikut panduan yang diterbitkan sahaja, jadi saya tidak ubah itu." : "For safety I stick to published advice, so I won't change that one.") : notKept(no, c.lang);
    return { state: { ...s, pending: null, lastSaid: say }, say, expect: "any" };
  }
  return { state: { ...s, pending: null }, command: { do: "teachAnswer", q, a }, expect: "any" };
}

// NHR: commands found from a single key word; in a longer sentence the word may mean something else
const WEAK = new Set<Command["do"]>(["club", "distance", "hazards", "layup", "why", "holePlan", "help", "go", "open", "where", "tally", "weather", "speech", "quiet", "logShot", "hole", "endRound"]);
const others = (said: string, id: string) => brain().guess(said, 4).filter((x) => x.id !== "none" && x.id !== id && x.score > 0.55).map((x) => x.id).slice(0, 1);

// NHR: one turn of the conversation; pure, so every path is tested without a microphone.
// Key words answer short requests at once. For a whole sentence the model has the last word, so "why do I slice" is not taken as "why"
export function turn(state: DialogState, heard: string, c: DialogContext): Turn {
  const named = nameHeard(hearClub(heard), c.caddyName);
  const bare = withoutName(named, c.caddyName);
  const plain = meant(unmishear(bare));
  // NHR: the name said twice is one call
  if (new RegExp(`^(?:(?:hey|hi|ok|okay|so) )*${tidy(c.caddyName)}(?: (?:(?:hey|hi|ok|okay) )*${tidy(c.caddyName)})+$`).test(tidy(named))) return { state: { ...state, turns: state.turns + 1, lastSaid: c.lang === "ms" ? "Ya?" : "Yes?" }, say: c.lang === "ms" ? "Ya?" : "Yes?", expect: "any" };
  const scene = state.pending?.kind === "teach" ? null : sceneAsk(tidy(bare), !!c.tour);
  if (scene !== null) return { state: { ...state, turns: state.turns + 1, pending: null }, command: { do: "scene", to: scene }, expect: "any" };
  const whom = c.hosts?.length && !state.pending ? joinWhom(tidy(bare), c.hosts) : null;
  if (whom) return { state: { ...state, turns: state.turns + 1 }, command: { do: "group", act: "ask", name: whom, agreed: true }, expect: "any" };
  const reminder = isCrisis(tidy(plain)) || ["riddle", "knock", "confirm_teach"].includes(state.pending?.kind ?? "") ? null : remind(state, bare, c);
  if (reminder) return reminder;
  if (!state.pending && onlyClub(tidy(bare))) {
    const club = clubIn(tidy(bare), c.clubs);
    if (club) return { state: { ...state, turns: state.turns + 1, topic: "club" }, command: { do: "myClub", club }, expect: "any" };
  }
  // NHR: "all good" after the caddy thought it heard thunder or a siren, before the words can mean anything else
  const sky = c.sky ? skyAnswer(tidy(plain), c.sky.fresh && !state.pending) ?? skyAnswer(tidy(bare), c.sky.fresh && !state.pending) : null;
  if (sky) return { state: { ...state, turns: state.turns + 1, pending: null }, command: { do: "safety", event: sky }, expect: "any" };
  // NHR: a yes in the words of the question, and the requests that were missed on a real phone
  if (!isCrisis(tidy(plain))) {
    if (isStopMisheard(tidy(bare)) && state.pending?.kind !== "riddle") return turn(state, "stop", c);
    const same = sameInEnglish(tidy(bare), c.lang === "ms");
    if (same) return turn(state, same, c);
    if (yesInItsWords(tidy(bare), state.pending)) return answer(state, `${c.caddyName}, yes`, "yes", c);
    const own = state.pending && ["confirm_teach", "riddle", "knock"].includes(state.pending.kind);
    // NHR: golf questions in Malay have their own answers
    const known = c.lang === "ms" && (!state.pending || state.pending.kind === "teach" || /^(?:apa|bila|macam mana|kenapa|berapa|boleh|siapa|patut)\b/.test(tidy(bare))) ? knowMs(tidy(bare)) : null;
    if (known && !own) return { state: { ...state, turns: state.turns + 1, asked: [...(state.asked ?? []), bare].slice(-6), pending: null, wit: null, lastSaid: known.answer }, say: known.answer, gate: isAdvice(known.topic as Topic) ? "golf_note" : "small_talk", expect: "any" };
    // NHR: a plainer way to say the same, then the story of the app, then golf questions known by their words
    const easier = state.pending ? null : plainerWords(tidy(bare));
    if (easier) return turn(state, easier, c);
    const free = !state.pending || !["confirm_teach", "riddle", "knock", "teach"].includes(state.pending.kind) && isQuestion(tidy(bare));
    const part = free || state.pending?.kind === "teach" ? storyFor(tidy(bare), (!state.pending || state.pending.kind === "teach") && state.story && state.story.at === state.turns ? state.story.id : null) : null;
    if (part) {
      const say = (c.lang === "ms" ? part.ms : part.en).replaceAll("Mango", c.caddyName);
      return { state: { ...state, turns: state.turns + 1, asked: [...(state.asked ?? []), bare].slice(-6), pending: null, wit: null, guess: null, lastSaid: say, story: { id: part.id, at: state.turns + 1 } }, say, gate: "small_talk", expect: "any" };
    }
    // NHR: one word for "birdie" and "bogey" in the same recording, so the golfer hears what both mean
    if (c.lang === "en" && !state.pending && EITHER.test(tidy(bare))) {
      const say = "A birdie is one under par on one hole, like a three on a par four. A bogey is one over par on one hole, like a five on a par four.";
      return { state: { ...state, turns: state.turns + 1, wit: null, lastSaid: say }, say, gate: "small_talk", expect: "any" };
    }
    const pro = c.lang === "en" && (free || state.pending?.kind === "teach") && !(c.memory?.taught.length && taughtFor(c.memory, bare, brain())) ? proAnswer(tidy(bare)) ?? proAnswer(tidy(plain)) : null;
    if (pro) return { state: { ...state, turns: state.turns + 1, asked: [...(state.asked ?? []), bare].slice(-6), pending: null, wit: null, guess: null, lastSaid: pro.answer }, say: pro.answer, gate: isAdvice(pro.topic) ? "golf_note" : "small_talk", expect: "any" };
    const x = own ? null : plainAsk(tidy(bare), { lang: c.lang, pending: state.pending, inRound: c.inRound, par: c.par, hole: c.hole }) ?? (tidy(plain) !== tidy(bare) ? plainAsk(tidy(plain), { lang: c.lang, pending: state.pending, inRound: c.inRound, par: c.par, hole: c.hole }) : null);
    if (x) {
      const st = { ...state, turns: state.turns + 1, asked: [...(state.asked ?? []), bare].slice(-6), wit: null };
      if ("command" in x) return { state: { ...st, pending: null, topic: x.command.do === "distance" ? "distance" : state.topic }, command: x.command, expect: "any" };
      if ("keep" in x) return { state: { ...st, lastSaid: x.say }, say: x.say, expect: "any" };
      return { state: { ...st, pending: null, lastSaid: x.say }, say: x.say, gate: x.gate, expect: "any" };
    }
  }
  if (!isCrisis(tidy(plain)) && !wantsRestart(plain, calledFirst(named, c.caddyName) || (state.turns > 0 && !state.pending))) {
    // NHR: the words as they were written first, then as they were put right
    const g = golfer(named, state, c) ?? (tidy(plain) !== tidy(bare) ? golfer(`${calledFirst(named, c.caddyName) ? `${c.caddyName} ` : ""}${plain}`, state, c) : null);
    if (g) return { ...g, state: { ...g.state, asked: [...(state.asked ?? []), bare].slice(-6) } };
  }
  if (c.inRound && SLOPE_ASK.test(tidy(plain))) {
    const say = c.lang === "ms" ? "Peta saya tiada data cerun untuk padang ini, jadi saya tidak akan meneka. Lihat dari tepi, dan rasa dengan kaki anda." : "My map has no slope for this course, so I won't guess. In a competition the Rules don't allow it anyway. Look at it from the side, and feel it with your feet.";
    return { state: { ...state, turns: state.turns + 1, pending: null, lastSaid: say }, say, gate: "small_talk", expect: "any" };
  }
  const caddie = caddieAsk(tidy(plain), c);
  if (caddie) return { state: { ...state, turns: state.turns + 1, pending: null, topic: "club" }, command: caddie, expect: "any" };
  const right = unmishear(bare);
  const t00 = answer(state, plain !== right ? plain : right === bare ? named : `${c.caddyName}, ${right}`, plain, c);
  // NHR: the same request again while its question is still open: the question is not read out in full a second time
  const again = !!state.pending && t00.state.pending?.kind === state.pending.kind && !!t00.say && t00.say === state.lastSaid && ["confirm_online", "confirm_group", "confirm_end"].includes(state.pending.kind);
  const t0: Turn = again ? { ...t00, say: c.lang === "ms" ? 'Kata "ya" untuk teruskan, atau "tidak".' : 'Say yes to go ahead, or no.' } : t00;
  // NHR: called by name and only half heard: a short yes or no is better than "say that again"
  const lost = t0.open && !t0.command && !t0.gate && t0.state.pending?.kind !== "teach";
  const near = lost && c.lang === "en" && c.inRound && calledFirst(named, c.caddyName) && !isRemarkable(bare) ? nearest(plain) : null;
  if (near) {
    const q = `Did you say, ${near.text}?`;
    return { state: { ...state, turns: state.turns + 1, pending: { kind: "sounded_like", text: near.text }, lastSaid: q }, say: q, expect: "yes_no" };
  }
  // NHR: a sentence nobody could follow does not break the thread of the story, so "yes" still goes on with it
  const kept = t0.open && !t0.command && !t0.gate && state.story?.at === state.turns ? { ...state.story, at: t0.state.turns } : t0.state.story;
  const t: Turn = { ...t0, state: { ...t0.state, story: kept } };
  // NHR: said to the caddy by name, not a question, and nothing to carry out: it is written down
  if (t.open && !t.command && !t.asked && c.memory && calledFirst(named, c.caddyName) && !isQuestion(bare) && isRemark(bare)) {
    const no = refuseToKeep(bare);
    const st = { ...t.state, pending: null };
    if (no) return { state: { ...st, lastSaid: notKept(no, c.lang) }, say: notKept(no, c.lang), expect: "any" };
    return { state: st, command: { do: "note", text: bare }, expect: "any" };
  }
  return t;
}

// NHR: reminders, timers and alarms; "remind me about this" is about the last thing that was asked
const spanAsked = (t: string): boolean => !/\b(?:at|pukul|tomorrow|esok|tonight|morning|evening|afternoon|noon|by)\b|\b[ap] ?m\b/.test(tidy(t));
function remind(state: DialogState, bare: string, c: DialogContext): Turn | null {
  const now = c.now ?? Date.now(), hole = c.inRound ? c.hole : null, ms = c.lang === "ms";
  const done = (command: Command): Turn => ({ state: { ...state, turns: state.turns + 1, pending: null, wit: null }, command, expect: "any" });
  const ask = remindAsk(bare, now, hole, (state.asked?.[state.asked.length - 1] ?? "").replace(/[.?!]+$/, "").toLowerCase());
  if (ask && ask.act !== "when") return done({ do: "remind", ask, ...(ask.act === "set" ? { span: spanAsked(bare) } : {}) });
  const p = state.pending;
  if (p?.kind === "remind_when" && !ask) {
    if (/^(?:no|nope|never mind|nevermind|cancel|forget it|don t|stop|tidak|tak|batal)(?: .*)?$/.test(tidy(bare))) {
      const say = ms ? "Baik, tiada peringatan." : "Okay, no reminder.";
      return { state: { ...state, turns: state.turns + 1, pending: null, lastSaid: say }, say, expect: "any" };
    }
    const when = whenAnswer(bare, now, hole);
    return when ? done({ do: "remind", ask: { act: "set", kind: p.remind, what: p.what, when }, span: spanAsked(bare) }) : null;
  }
  if (!ask) return null;
  const say = ms ? "Bila? Contohnya, dalam tiga puluh minit, atau pukul lima petang." : "When? Say something like in thirty minutes, or at five p m.";
  return { state: { ...state, turns: state.turns + 1, pending: { kind: "remind_when", what: ask.what, remind: ask.kind }, lastSaid: say }, say, expect: "any" };
}

// NHR: five words or more that make a sentence of their own are taken as they are
const isRemarkable = (x: string): boolean => tidy(x).split(" ").length >= 5 && isRemark(x);

// NHR: something told, not something asked for: "we are playing with Ali today" is kept, "roll the big dice" is not
const isRemark = (x: string): boolean => {
  const t = tidy(direct(x));
  return t.split(" ").length >= 3 && !isQuestion(t) && /^(i|we|my|our|the|he|she|they|it|this|that|there|today|yesterday|last|next|just|note|on|at|in|hole|ball|green|ali|\p{L}+ (is|was|has|had|hit|won|lost|and|will))\b/u.test(t) && !/^(i|we) (need|want|would|d|wanna|wish|am trying|am looking|am needing) /.test(t) && !/^(the|my) (volume|music|phone|alarm|timer)\b/.test(t);
};

// NHR: a sentence without the caddy's name in front
export const withoutName = (text: string, caddyName: string): string => {
  const x = text.replace(new RegExp(`^(?:hey |hi |ok |okay |yo |hello )?(?:${caddyName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|caddy|kedi)(?![\\p{L}])[\\s,.!?:]*`, "iu"), "").trim();
  return x || text;
};

// NHR: an injury gets first aid for that injury, before anything else; an emergency goes to the emergency page instead
const PART = "back|neck|knee|wrist|elbow|shoulder|ankle|arm|leg|hip|foot|hand|finger|toe|rib|ribs|eye";
const INJURED = new RegExp(`\\bmy (?:left |right |lower |upper )?(?:${PART}) (?:is |really |so |still |a bit )*(?:hurts?|hurting|aches?|aching|sore|broken|killing me|swollen|sprained)\\b|\\b(?:hurt|broke|broken|twisted|sprained|pulled) (?:my|his|her|their) (?:left |right )?(?:${PART})\\b`);
const URGENT = /\bbleeding (a lot|badly|heavily)\b|\bwon t stop bleeding\b|\bchest\b|\bbreath|\bunconscious\b/;
function hurt(state: DialogState, t: string, c: DialogContext): Turn | null {
  if (URGENT.test(t)) return null;
  const ms = c.lang === "ms", bleeding = /\bbleeding\b|\bi (?:have |ve )?(?:just )?cut my\b/.test(t);
  if (!bleeding && !INJURED.test(t)) return null;
  const text = bleeding
    ? ms ? "Tekan luka dengan kain bersih dan terus tekan. Jika darah tidak berhenti atau anda rasa mahu pengsan, hubungi 999." : "Press on it firmly with something clean, and keep pressing. If it doesn't stop in ten minutes, or you feel faint, call 999."
    : ms ? "Berhenti dahulu dan jangan hayun menahan sakit. Rehatkan dan sejukkan. Jika anda tidak boleh menggerakkannya atau berdiri, dapatkan bantuan atau hubungi 999." : "Stop there, and don't swing through pain. Rest it and cool it. If you can't move it, can't stand on it, or it looks out of shape, get help or call 999.";
  return { state: { ...state, turns: state.turns + 1, wit: null, lastSaid: text }, say: text, expect: "any" };
}

// NHR: words that mean nothing as written may still sound like a request the speech engine half caught
function answer(state: DialogState, raw: string, plain: string, c: DialogContext): Turn {
  // NHR: a restart comes before everything, even an open question; that question is dropped and nothing of it is saved
  if (wantsRestart(plain, calledFirst(raw, c.caddyName) || (state.turns > 0 && !state.pending))) return { state: fresh(), command: { do: "restart" }, expect: "any" };
  const said = tidy(plain);
  const asked = said ? [...(state.asked ?? []), plain].slice(-6) : state.asked;
  // NHR: "is any group looking for a player" is about golfers, not about a music player, so it goes first
  const club = state.pending ? null : groupAct(tidy(plain));
  if (club && ["find", "open", "close", "ask"].includes(club.act)) return groupTurn(club, { ...state, turns: state.turns + 1, asked }, c);
  const w = hurt(state, said, c) ?? witty(state, plain, c);
  let t = w ?? byGolf({ ...state, wit: null }, raw, plain, c);
  // NHR: nothing fitted the words, but they may sound like something people often ask; no request is ever carried out this way
  if (!w && !t.command && !t.control && !state.pending && c.lang === "en" && (!t.state.pending || ["did_you_mean", "sounded_like", "teach"].includes(t.state.pending.kind)) && !t.gate) {
    const like = SAFETY.test(said) || isCrisis(said) ? null : oftenLike(plain);
    const found = like?.sure ? witty(state, like.text, c) : null;
    if (found && !found.command) t = found;
    else if (like && t.open) {
      const q = `Did you say, ${like.text}?`;
      t = { state: { ...state, turns: state.turns + 1, pending: { kind: "sounded_like", text: like.text }, lastSaid: q }, say: q, expect: "yes_no" };
    }
  }
  // NHR: a long sentence with "why" in it is about the last club only when it speaks of golf
  if (t.command?.do === "why" && said.split(" ").length > 4 && !GOLFY.test(said) && !/\b(that|this|it)$/.test(said)) t = notLearned(plain, { ...state, turns: state.turns + 1 }, c);
  return t.control ? t : { ...t, state: { ...t.state, asked } };
}

const JOKE = /\b(jokes?|make me laugh|something funny|lawak|jenaka)\b/;
const ANOTHER = /^(?:(?:tell|give|ask) me )?(?:another|one more|next one)(?: one| joke| riddle| question)?(?: please)?$|^(?:satu )?lagi$/;
const GIVE_UP = /\b(don t know|no idea|give up|tell me|what is it|skip|pass|not sure|answer|who knows|surrender)\b/;

// NHR: everything that is not golf but still deserves a good answer: tricks, teasing, sums, facts, riddles. Safety, open questions and what the golfer taught come first
function witty(state: DialogState, said: string, c: DialogContext): Turn | null {
  // NHR: "I'd like to know what your name is" is "what is your name"
  const core = direct(said);
  if (core !== said) {
    const x = witty(state, core, c);
    if (x) return x;
  }
  const t = tidy(said).replace(/^(?:hey |hi |ok |okay )?(?:mango|caddy) /, "");
  if (!t || SAFETY.test(t) || isCrisis(t)) return null;
  // NHR: two questions in one breath are both answered, if both can be
  const two = !state.pending ? said.match(/^(.{6,}?)[,?.]? and (?:also )?((?:what|who|how|when|where|which|why|is|are|can|tell|spell|flip|roll)\b.{5,})$/i) : null;
  if (two) {
    const a = witty(state, two[1]!, c), b = a && !a.command && !a.state.pending ? witty(a.state, two[2]!, c) : null;
    if (a && b && !b.command && !b.state.pending) return { ...b, state: { ...b.state, turns: state.turns + 1, lastSaid: `${a.say} ${b.say}` }, say: `${a.say} ${b.say}` };
    // NHR: one part is golf: it is done as usual, with the other answer beside it
    const other = a && !a.command && !a.state.pending ? "first" : witty({ ...state }, two[2]!, c);
    const side = other === "first" ? a!.say : other && !other.command && !other.state.pending ? other.say : undefined;
    if (side) {
      const part = other === "first" ? two[2]! : two[1]!, g = byGolf({ ...state, wit: null }, part, tidy(part), c);
      if ((g.command || g.say) && !g.open && !g.state.pending) return { ...g, ...(other === "first" ? { first: side } : { after: side }) };
    }
  }
  const ms = c.lang === "ms";
  const s: DialogState = { ...state, turns: state.turns + 1 };
  const told = state.told ?? { joke: 0, riddle: 0, quiz: 0, fun: 0, last: null };
  const say = (text: string, patch: Partial<DialogState> = {}): Turn => ({ state: { ...s, ...patch, lastSaid: text }, say: text, expect: "any" });
  const english = (text: string) => (ms ? `Saya hanya ada ini dalam bahasa Inggeris. ${text}` : text);
  const p = state.pending;
  if (p?.kind === "riddle" && !controlIn(said, false)) {
    const r = (p.from === "quiz" ? QUIZ : RIDDLES)[p.i]!;
    const right = r.a.some((a) => ` ${t} `.includes(` ${a} `));
    if (right || GIVE_UP.test(t) || !isQuestion(said)) return say(`${right ? "Correct. " : GIVE_UP.test(t) ? "" : "Not quite. "}${r.say}`, { pending: null });
  }
  if (p?.kind === "knock") return p.step === 1 ? say(`${t[0]!.toUpperCase()}${t.slice(1)} who?`, { pending: { kind: "knock", step: 2, who: t } }) : say("Good one. I'm keeping that for the back nine.", { pending: null });
  // NHR: an open question about a score, a round or a request keeps its place; only a real question gets an answer in between
  if (p && (p.kind === "teach" ? !isQuestion(said) && (/^(i don t know|dunno|not sure|maybe|sorry)$/.test(t) || !banter(said, { lang: c.lang, turns: s.turns })) : !isQuestion(said) || p.kind === "did_you_mean")) return null;
  if (c.memory?.taught.length && taughtFor(c.memory, said, brain())) return null;
  const free = p && p.kind !== "teach" ? {} : { pending: null };

  if (/^(?:no )?(?:you|that|it|this) (?:are|re|is|s|was) (?:totally |completely |just |so )?(?:wrong|incorrect|not (?:right|correct|true))$/.test(t) && !p) return wrongAnswer(s, c);
  if (/^knock knock$/.test(t)) return say("Who's there?", { pending: { kind: "knock", step: 1, who: "" } });
  const again = ANOTHER.test(t) ? told.last ?? (/^tell me another( one)?$/.test(t) ? "joke" : null) : null;
  if ((JOKE.test(t) && !/\b(professors?|lecturers?|teachers?|not|bad|terrible|worst|you are|this is|it is|that is)\b/.test(t)) || again === "joke") {
    if (!ms) return say(JOKES[told.joke % JOKES.length]!, { ...free, told: { ...told, joke: told.joke + 1, last: "joke" } });
  }
  if (!ms && (/\b(fun|golf|random|interesting|cool|amazing|weird) facts?\b|\btell me (a fact|something (interesting|new|cool|funny|i don t know|amazing|i do not know))\b|^(surprise|amaze|entertain) me$|\bmake me smile\b|\bdid you know\b/.test(t) || again === "fun")) return say(FUN[told.fun % FUN.length]!, { ...free, told: { ...told, fun: told.fun + 1, last: "fun" } });
  if (/\b(riddles?|brain ?teasers?)\b/.test(t) || again === "riddle") return say(english(RIDDLES[told.riddle % RIDDLES.length]!.q), { pending: { kind: "riddle", from: "riddle", i: told.riddle % RIDDLES.length }, told: { ...told, riddle: told.riddle + 1, last: "riddle" } });
  if (/\b(quiz|trivia)\b|\b(test|ask) me (something|a question|a golf question|on golf|on the rules|about golf)\b|^test me$/.test(t) || again === "quiz") return say(english(QUIZ[told.quiz % QUIZ.length]!.q), { pending: { kind: "riddle", from: "quiz", i: told.quiz % QUIZ.length }, told: { ...told, quiz: told.quiz + 1, last: "quiz" } });

  // NHR: what was said in this talk, and who the golfer is
  if (/\b(what|which) (did i|was i|have i) (just |last )?(ask|asked|say|said)( you)?( just now| before| earlier)?$|\bwhat was my last question\b/.test(t)) return state.asked?.length ? say(`You said: "${state.asked[state.asked.length - 1]}".`, free) : null;
  if (/\bwhat was (my|the) first (question|thing i (said|asked))\b/.test(t)) return state.asked?.length ? say(`The earliest I still have in mind is: "${state.asked[0]}".`, free) : null;
  if (/^(what is|what s|do you know|tell me|say) my name$|^who am i( to you)?$/.test(t) && !/^who am i$/.test(t)) {
    const name = (c.memory ? factOf(c.memory, "name") : null) ?? c.players.find((x) => x.me && !/^you$/i.test(x.name))?.name;
    return say(name ? (ms ? `Anda ${name}.` : `You're ${name}.`) : ms ? 'Anda belum beritahu. Kata "nama saya" dan nama anda.' : 'You haven\'t told me yet. Say "my name is", and then your name.', free);
  }

  const n = figures(t).match(/\d+(?:\.\d+)?/);
  // NHR: how the group stands is on the card; alone, the answer is easy
  if (/\bwho( s| is)? (winning|leading|ahead|in the lead)\b|\bwhat (did|has|is) \p{L}+( s)? (score|scored|get|got|score so far)\b/u.test(t) && c.inRound && !/\b(i|you|the)\b/.test(t.replace(/^who/, ""))) return c.players.length > 1 ? { state: { ...s, ...free }, command: { do: "go", tab: "play", view: "scorecard" }, expect: "any" } : say(ms ? "Cuma anda di sini, jadi andalah yang mendahului." : "It's only you out here, so you are.", free);
  const no = impossible(t, n ? Number(n[0]) : null);
  if (no) return say(english(no), free);
  const facts = { now: c.now ?? Date.now(), name: c.caddyName, par: c.par };
  const numberOf = (x: string) => { const v = x.match(/^(?:Minus )?[\d,.]*\d(?=\.|$)/)?.[0]; return v ? { num: Number(v.replace("Minus ", "-").replace(/,/g, "")) } : {}; };
  // NHR: "times two" and "divide that by four" go on from the last number
  const on = state.wit?.num !== undefined && !p ? t.match(/^(?:and |now |then )*(?:(?:multiply|divide|times|double|square|halve|half)\b.*|(?:plus|minus|add|subtract|divided by|multiplied by|take away) .+)$/) : null;
  if (on) {
    const last = plainNumber(state.wit!.num!), f = figures(t).replace(/^(?:and |now |then )+/, "").replace(/ (?:that|it|this)\b/g, "").replace(/ to$/, "");
    const x = /^double$/.test(f) ? `${last} times 2` : /^(halve|half)$/.test(f) ? `${last} over 2` : /^square$/.test(f) ? `${last} squared` : `${last} ${f.replace(/^multiply by|^multiplied by/, "times").replace(/^divide by|^divided by/, "over").replace(/^add/, "plus").replace(/^(subtract|take away)/, "minus")}`;
    const more = general(x, facts);
    if (more) return say(english(more), { ...free, wit: numberOf(more) });
  }
  const out = general(said, facts);
  if (out) return say(english(out), { ...free, wit: numberOf(out) });
  if (state.wit?.capital) {
    const k = t.match(/^(?:and |what about |how about |and what about |ok |now )+(?:of |for |in )?(?:the )?([a-z ]{3,30})$/)?.[1];
    const next = k ? worldAnswer(`what is the capital of ${k}`) : null;
    if (next) return say(english(next), { ...free, wit: { capital: true } });
  }
  if (state.wit && /^(?:are you (?:really |very |absolutely )?(?:sure|certain)|is that (?:right|true|correct|a fact)|how do you know( that)?|says who|who told you( that)?)$/.test(t)) return say(ms ? "Ya. Itu dikira atau disemak sebelum saya dibawa ke padang. Kalau anda tahu yang lebih tepat, kata \"itu salah\"." : "Yes. I either worked it out just now, or it was checked before I left the clubhouse. If you know better, say \"that was wrong\".", { ...free, wit: state.wit });
  const b = banter(said, { lang: c.lang, turns: s.turns });
  if (b) return say(b, free);
  const hello = otherTongue(said);
  if (hello) return say(hello, free);
  const known = worldAnswer(said);
  if (known) return say(english(known), { ...free, wit: { capital: /\bcapital\b/.test(t) } });
  // NHR: a sum with a number lost on the way: ask for it again rather than say sums were not learned
  if (!p && !ms && /^(?:what is |what s |whats |calculate )?(?:a |an )?\S+(?: \S+){0,3} (?:times|plus|minus|divided by|multiplied by|percent of)(?: \S+){1,3}$/.test(figures(t)) && /\d/.test(figures(t)) && !/\b(i|my|ball|club|score|par|hole)\b/.test(t)) return say("I missed a number there. Say the sum once more?", free);
  if (NEWS.test(t)) return { ...say(english(CHANGED[s.turns % CHANGED.length]!), free), open: said };
  if (OTHER_APPS.test(t)) {
    const job = phoneJob(t, s.turns);
    if (job) return say(english(job), free);
  }
  return null;
}
// NHR: clearly about today's world, not about this round
const plainNumber = (n: number): string => String(n).replace(/e\+?/, " times 10 to the power of ");
const NEWS = /\bwho is (the )?(current |new )?(president|prime minister|king|queen|sultan|agong|ceo|minister|governor|mayor|richest|world number one|number one golfer)\b|\b(stock|share|bitcoin|gold|petrol|house) prices?\b|\b(price|value) of (bitcoin|gold|apple|tesla|a |the )|\b(latest|today s|the) news\b|\bwho won (the |last |yesterday)(?!.*\b(19|20)\d\d\b)|\bwho is winning\b|\bexchange rate\b/;
const OTHER_APPS = /\b(music|songs?|playlist|track|youtube|spotify|whatsapp|instagram|facebook|tiktok|netflix|google|chrome|pizza|food|lunch|dinner|taxi|uber|alarm|timer|lights?|email|flight|ticket|hotel|restaurant|photo|picture|selfie|camera|mom|mum|dad|mother|father|wife|husband|brother|sister|boss|bluetooth|wifi|torch|flashlight|calculator|calendar|appointment|meeting)\b/;

function byGolf(state: DialogState, raw: string, plain: string, c: DialogContext): Turn {
  const r = asWritten(state, raw, plain, c);
  const lost = r.open || r.asked || r.state.pending?.kind === "did_you_mean";
  // NHR: a sentence that is clearly about something else is not bent into a request
  // NHR: a golf answer or a note is given up only for a request that sounds nearly the same
  const loose = !lost && !!r.gate && !r.command;
  if (!(lost || loose) || c.lang !== "en") return r;
  const like = soundsLike(plain);
  if (loose) {
    const better = like?.sure && tidy(like.text) !== tidy(plain) ? asWritten(state, like.text, like.text, c) : null;
    return better?.command ? better : r;
  }
  if (!like || tidy(like.text) === tidy(plain)) return r.state.pending?.kind === "did_you_mean" && offTopic(plain) ? unanswered(r, state, plain, c) : r;
  if (like.sure) return asWritten(state, like.text, like.text, c);
  if (offTopic(plain) || phoneJob(tidy(plain), 0)) return unanswered(r, state, plain, c);
  const q = `Did you say, ${like.text}?`;
  return { state: { ...state, turns: state.turns + 1, pending: { kind: "sounded_like", text: like.text }, lastSaid: q }, say: q, expect: "yes_no" };
}

// NHR: what golfers ask the person carrying their bag, in the ways they ask it; each is the whole sentence, so nothing else is bent into one
const LEAD = "(?:(?:so|ok|okay|right|and|now|please|well|alright|mango|caddy) )*";
const HERE = "(?: (?:here|now|from here|next|on this (?:hole|one|shot)|with this(?: one| shot)?))?";
const PLAN_ASK = new RegExp(`^${LEAD}(?:how (?:do|should|would|can|must) (?:i|you|we) (?:play|attack|approach) (?:this|the|it)(?: hole| one)?|(?:what s|what is|whats|tell me|give me)(?: the| your| our| a| my)? (?:game |hole )?plan(?: for (?:this|the)(?: hole| one)?)?|(?:hole|game) plan|plan (?:this|the) hole(?: for me)?|walk me through (?:this|the) hole|talk me through (?:this|the|it)(?: hole)?|(?:macam mana|bagaimana) (?:nak |saya )?main lubang ini|apa pelan(?:nya)?)${HERE}$`);
const CALL_ASK = new RegExp(`^${LEAD}(?:(?:what s|what is|whats|give me|tell me|show me)(?: the| my| your)? (?:best |smart |smartest |right |next |safe |safest )?(?:shot|play|call|line|target|advice)|what (?:do|should|would|can|must) (?:i|you|we) (?:do|play|hit|use|take)|where (?:do|should|must|would) (?:i|you|we) (?:aim|hit (?:it|this)|miss(?: it)?|land (?:it|this)|point)|(?:which|what) (?:side|way)(?: is| s| do i aim| should i aim)?(?: the)?(?: safe| safest| best)?(?: side| miss)?|where(?: is| s) (?:the )?(?:safe|safest|best) (?:side|miss|place|spot)|help me (?:with|on) (?:this|my|the) (?:shot|one)|how (?:do|can|should|would) (?:i|you|we) (?:get (?:it|this|the ball|my ball) (?:in|into|to|in to|close to|close|near|onto|on)(?: the| to the)?(?: hole| pin| flag| green| cup)?|hit this(?: one)?|play this shot|putt this(?: one)?)|i m on (?:the|this) (?:green|tee|fairway)|(?:should|can|could) i go for (?:it|the green|the pin|the flag)|read (?:this|the|my) putt(?: for me)?|what do you (?:recommend|suggest)|what now|(?:sasar|tuju) mana|nak pukul apa|apa patut saya pukul)${HERE}$`);
const LEADERS_ASK = /^(?:(?:so|ok|okay|mango|caddy) )*(?:who (?:is|s) (?:winning|leading|ahead|in (?:the lead|front)|first)|(?:show |read |what s |tell me |open )*(?:me )?(?:the )?(?:leader ?board|standings|leaders|positions|tokens)|how many tokens.*|who (?:has|have) (?:the most |how many |any )?tokens.*|what s the (?:score|match) (?:between us|now)|siapa (?:mendahului|menang|di hadapan)|papan pendahulu)(?: now| so far| please)?$/;
// NHR: the ground's height is not in the map, so the caddy says so and never guesses
const SLOPE_ASK = /^(?:(?:so|ok|okay|and|mango|caddy) )*(?:is (?:it|this|that|the) ?(?:hole|green|shot|putt|fairway|one)? (?:uphill|downhill|up ?hill|down ?hill|flat|sloping|sloped)(?: .{0,24})?|(?:which|what) way (?:does|do|is|will|s) (?:it|this|the) ?(?:hole|green|putt|ground|fairway|slope|land)? ?(?:sloping|slope|break|breaking|breaks|run|fall|go|tilt)?|(?:what s|what is|how much|how steep is|how big is) (?:the |is the |is )?(?:slope|elevation|height|break|incline)(?: (?:here|change|of|on|to)\b.*)?|how (?:steep|high) is (?:it|this|the (?:hole|green|hill))|(?:berapa |macam mana )?(?:cerun|naik bukit|turun bukit).{0,20})$/;
// NHR: a plan for the hole, or the call for this shot; only during a round, when there is something to answer with
export function caddieAsk(t: string, c: DialogContext): Command | null {
  if (!c.inRound) return null;
  if (LEADERS_ASK.test(t)) return { do: "leaders" };
  // NHR: about the caddy, not about the shot
  if (/\bwhat (?:can|could|do) you do$/.test(t)) return null;
  return PLAN_ASK.test(t) ? { do: "holePlan" } : CALL_ASK.test(t) ? { do: "club" } : null;
}

function asWritten(state: DialogState, raw: string, plain: string, c: DialogContext): Turn {
  const asks0 = caddieAsk(tidy(plain), c);
  if (asks0) return { state: { ...state, turns: state.turns + 1, pending: null, topic: "club" }, command: asks0, expect: "any" };
  const base = keywordTurn(state, raw, c);
  const t = tidy(plain);
  const said = plain.replace(/[’‘]/g, "'").trim();
  if (t.split(" ").length < 5 || SAFETY.test(t) || NOT_KNOWLEDGE.test(t) || SAFETY_FIRST(base) || !(base.soft || offTopic(said, 0.09) || (base.command && (WEAK.has(base.command.do) || (base.command.do === "set" && /^(why|how|what|when|who)\b/.test(t)))))) return base;
  const s: DialogState = { ...state, turns: state.turns + 1 };
  // NHR: "play the next song" holds a request's key word, but the sentence as a whole is about something else
  const taken = base.command && !SAID_FREELY.has(base.command.do);
  const asks = base.state.pending !== state.pending && ["confirm_score", "who_for", "confirm_online"].includes(base.state.pending?.kind ?? "");
  const n = t.split(" ").length;
  const wide = asks && n >= 7 && (base.state.pending?.kind === "confirm_online" ? !/\b(turn|switch|go|enable|allow)\b/.test(t) : isQuestion(said));
  if (wide || ((taken || asks) && offTopic(said, 0.09))) return notLearned(said, s, c);
  const d = think(said);
  const doing = (id: string) => id.startsWith("r:") && ASKS[id.slice(2)]!.command.do === base.command?.do;
  if (d.kind === "sure") return doing(d.id) ? base : act(d.id, said, others(said, d.id), s, c);
  if (base.soft) return base;
  if (d.kind === "maybe") {
    if (d.ids.some(doing)) return base;
    const q = offerText(d.ids, c.lang === "ms");
    return { state: { ...s, pending: { kind: "did_you_mean", text: said, ids: d.ids }, lastSaid: q }, say: q, expect: "yes_no" };
  }
  // NHR: "my sister is getting married next month" holds the word next, and is not about the next hole
  if (t.split(" ").length >= 6 && (base.command?.do === "hole" || base.command?.do === "speech" || base.command?.do === "quiet")) return notLearned(said, s, c);
  if (base.command?.do === "set") return notLearned(said, s, c);
  const top = brain().guess(said, 1)[0];
  // NHR: a long question with one familiar word in it, and nothing like it learned: say so rather than answer something else
  if (isQuestion(said) && t.split(" ").length >= 8 && (top?.score ?? 0) < SURE.score) return notLearned(said, s, c);
  return top?.id === "none" && top.score >= 0.6 ? notLearned(said, s, c) : base;
}

// NHR: what the caddy does when it is told to stop, wait, repeat and so on
function steered(k: Control, before: DialogState, s: DialogState, c: DialogContext): Turn | null {
  const ms = c.lang === "ms";
  const last = before.lastSaid;
  // NHR: the last answer itself stays the last answer, so "repeat" works again after "stop"
  const say = (text: string, state = s): Turn => ({ state, say: text, control: k, expect: "any" });
  if (k === "stop") {
    const p = before.pending;
    // NHR: "stop" to an open question is a no, in that question's own words
    if (p && p.kind !== "did_you_mean" && p.kind !== "who_for") return { ...keywordTurn(before, ms ? "tidak" : "no", c), control: k };
    return say(ms ? "Baik." : "Okay.", { ...s, pending: null });
  }
  if (k === "wait") return say(ms ? "Baik, saya tunggu." : "Okay, take your time.");
  if (k === "louder") return say(ms ? "Tekan butang kelantangan di sisi telefon. Saya tak boleh ubahnya sendiri." : "Press the volume button on the side of the phone. I can't change it myself.");
  if (!last) return say(ms ? "Belum ada apa-apa untuk diulang." : "Nothing to repeat yet.");
  if (k === "slower") return { state: s, command: { do: "speech", rate: "slower", again: last }, control: k, expect: "any" };
  return say(k === "shorter" ? inShort(last) : last);
}

function keywordTurn(state: DialogState, raw: string, c: DialogContext): Turn {
  const strip = (x: string) => x.replace(new RegExp(`^(?:hey |hi |ok |okay |yo |hello )?${tidy(c.caddyName)}(?![\\p{L}])[\\s,.!?]*`, "iu"), "").replace(/^(?:hey |hi |ok |okay |yo |hello )?(?:caddy|kedi)\b[\s,.!?]*/i, "").trim();
  const said = strip(raw.replace(/[’‘]/g, "'").trim());
  const t = strip(tidy(raw));
  const s: DialogState = { ...state, turns: state.turns + 1 };
  const ms = c.lang === "ms";
  const done = (say: string, patch: Partial<DialogState> = {}): Turn => ({ state: { ...s, ...patch, lastSaid: say }, say, expect: "any" });

  if (!t) return done(ms ? "Ya?" : "Yes?");

  // NHR: someone in danger is answered before anything else, and nothing is kept or sent
  if (isCrisis(t)) return done(crisisText(c.lang), { pending: null, topic: null });

  // NHR: stop, wait, repeat and the like steer the talk itself, also in the middle of a question
  const steer = controlIn(said, state.turns > 0);
  if (steer) {
    const r = steered(steer, state, s, c);
    if (r) return r;
  }

  // NHR: answers to an open question come first
  const p = state.pending;
  if (p?.kind === "confirm_score") {
    if (YES.test(t)) return { state: { ...s, pending: null, saved: { playerId: p.playerId, name: p.name, hole: p.hole ?? c.hole, strokes: p.strokes, back: c.onCard?.(p.playerId, p.hole ?? c.hole) ?? null, at: c.now ?? 0 } }, command: { do: "score", playerId: p.playerId, name: p.name, strokes: p.strokes, ...(p.hole ? { hole: p.hole } : {}) }, expect: "any" };
    if (NO.test(t) && numberIn(t) === null) return done(ms ? "Dibatalkan. Tiada yang disimpan." : "Cancelled. Nothing saved.", { pending: null });
    const n = numberIn(t) ?? relativeScore(t, (p.hole && c.pars?.[p.hole]) || c.par);
    if (n !== null && n >= 1 && n <= 20 && !understandsAsCommand(t, c)) {
      const q = readBack(p.name, n, p.hole ?? c.hole, c.lang, false);
      return { state: { ...s, pending: { ...p, strokes: n, low: false }, lastSaid: q }, say: q, expect: "yes_no" };
    }
  }
  if (p?.kind === "confirm_scores") {
    if (YES.test(t)) return { state: { ...s, pending: null }, command: { do: "scores", hole: p.hole, list: p.list }, expect: "any" };
    if (NO.test(t) && t.split(" ").length <= 3) return done(ms ? "Dibatalkan. Tiada yang disimpan." : "Cancelled. Nothing saved.", { pending: null });
  }
  // NHR: "Ali five, Ben six, me four" scores the whole group in one breath, for the hole asked about or the one being played
  const many = c.inRound && c.players.length > 1 ? groupScores(t, c.players, (p?.kind === "hole_score" ? c.pars?.[p.hole] : undefined) ?? c.par) : null;
  if (many) {
    const hole = p?.kind === "hole_score" || p?.kind === "confirm_scores" ? p.hole : c.hole;
    const list = many.map((x) => ({ playerId: x.id, name: x.me ? label({ id: x.id, name: x.name, me: true }, c.lang) : x.name, strokes: x.strokes }));
    const q = `${list.map((x) => `${x.name} ${x.strokes}`).join(", ")}, ${ms ? `lubang ${hole}. Simpan?` : `on hole ${hole}. Save it?`}`;
    return { state: { ...s, pending: { kind: "confirm_scores", hole, list }, lastSaid: q }, say: q, expect: "yes_no" };
  }
  if (p?.kind === "hole_score") {
    if (/^(no|nope|skip( it)?|later|not (now|yet)|never ?mind|i (don t|do not) know|pass|leave it|tidak|nanti|langkau|tak tahu)$/.test(t)) return done(ms ? `Baik. Lubang ${p.hole} kosong dahulu.` : `Okay. Hole ${p.hole} stays empty for now.`, { pending: null });
    // NHR: a bare "for" or "fire" is a number here, because a number was asked for; it is read back like every score
    const plain = t.replace(/^(?:i (?:just )?(?:got|made|had|took|scored|shot)|it was|it s|is|was|that was|just|my score is|saya dapat) /, "").replace(/^(?:a|an) /, "");
    const n = plain.split(" ").length <= 3 ? relativeScore(plain, c.pars?.[p.hole] ?? 4) ?? numberIn(plain) ?? numberIn(tidy(unmishear(`i got a ${plain}`))) : null;
    const who = c.players.find((x) => (p.playerId ? x.id === p.playerId : x.me));
    // NHR: the hole and the golfer were in the question, so a plain number is the whole answer
    if (who && n !== null && n >= 1 && n <= 20) return keepScore(who, n, p.hole, plain.split(" ").every((w) => /^\d+$/.test(w) || w in NUMBER_WORDS) || relativeScore(plain, 4) !== null, s, c);
  }
  if (p?.kind === "who_for") {
    const who = c.players.find((x) => t === x.name.toLowerCase() || t.startsWith(x.name.toLowerCase()) || (x.me && SELF.test(t)));
    if (who) {
      const q = readBack(label(who, c.lang), p.strokes, c.hole, c.lang, p.low);
      return { state: { ...s, pending: { kind: "confirm_score", playerId: who.id, name: label(who, c.lang), strokes: p.strokes, low: p.low }, lastSaid: q }, say: q, expect: "yes_no" };
    }
    if (NO.test(t)) return done(ms ? "Dibatalkan." : "Cancelled.", { pending: null });
  }
  if (p?.kind === "let_in") {
    if (YES.test(t) || /^(let|allow|approve|accept|admit|sure|ok|okay|benarkan|terima)\b/.test(t)) return { state: { ...s, pending: null }, command: { do: "group", act: "let", playerId: p.playerId, name: p.name }, expect: "any" };
    if (NO.test(t) || /^(reject|decline|deny|refuse|don t let|do not let|tolak)\b/.test(t)) return { state: { ...s, pending: null }, command: { do: "group", act: "deny", playerId: p.playerId, name: p.name }, expect: "any" };
  }
  if (p?.kind === "join_code") {
    if (NO.test(t)) return done(ms ? "Dibatalkan." : "Cancelled.", { pending: null });
    const code = spokenCode(t.replace(/^(the )?(code|kod)( is| ialah)? /, ""));
    if (code) return askJoin(code, s, c);
    if (!understandsAsCommand(t, c)) return done(ms ? "Saya tak dapat kod itu. Sebut enam aksara satu demi satu." : "I didn't get six characters. Say them one at a time.", { pending: p });
  }
  if (p?.kind === "confirm_group") {
    if (YES.test(t)) return { state: { ...s, pending: null }, command: p.act === "join" ? { do: "group", act: "join", code: p.code!, agreed: true } : p.act === "ask" ? { do: "group", act: "ask", name: p.name!, agreed: true } : { do: "group", act: p.act, agreed: true }, expect: "any" };
    if (NO.test(t)) return done(ms ? "Baik, tak jadi." : "Okay, I won't.", { pending: null });
  }
  if (p?.kind === "confirm_end") {
    if (YES.test(t)) return { state: { ...s, pending: null }, command: { do: "endRound" }, expect: "any" };
    if (NO.test(t)) return done(ms ? "Baik, teruskan bermain." : "Okay, carry on.", { pending: null });
  }

  if (p?.kind === "confirm_forget") {
    if (YES.test(t)) return { state: { ...s, pending: null }, command: { do: "forget", what: "all", q: "" }, expect: "any" };
    if (NO.test(t)) return done(ms ? "Baik, saya simpan semuanya." : "Okay, I'll keep everything.", { pending: null });
  }
  if (p?.kind === "confirm_online") {
    if (YES.test(t)) return { state: { ...s, pending: null }, command: { do: "online", on: true }, expect: "any" };
    if (NO.test(t)) return done(ms ? "Baik, kita kekal luar talian." : "Okay, we stay offline.", { pending: null });
  }

  if (p?.kind === "sounded_like") {
    if (YES.test(t)) return asWritten({ ...state, pending: null }, p.text, p.text, c);
    if (NO.test(t)) return done(ms ? "Baik. Cuba sebut sekali lagi." : "Okay. Say it once more, a little slower.", { pending: null });
  }
  if (p?.kind === "did_you_mean") {
    const n = /\b(second|two|latter|other|kedua)\b/.test(t) ? 1 : YES.test(t) || /\b(first|one|former|pertama)\b/.test(t) ? 0 : p.ids.findIndex((i) => t === tidy(offer(i)));
    const id = p.ids[n];
    if (id) return { ...act(id, p.text, [], s, c), learned: { text: p.text, id } };
    if (NO.test(t) || /^neither\b/.test(t)) return notLearned(p.text, s, c);
  }
  if (p?.kind === "confirm_teach") {
    if (YES.test(t)) return keepAnswer(p.q, p.a, s, c);
    if (NO.test(t)) return done(ms ? "Baik, tak jadi. Apa jawapan yang betul?" : "Okay, not that. What's the right answer?", { pending: { kind: "teach", q: p.q, at: c.now ?? Date.now() } });
  }
  const inOne = c.memory ? taughtInOne(said) : null;
  if (inOne) return keepAnswer(inOne.q, inOne.a, s, c);
  if (p?.kind === "teach" && (c.now ?? Date.now()) - p.at < TEACH_MS) {
    if (NO.test(t) || /^(i )?(do not|don t|dont) know|^(later|never ?mind|not sure|skip|nanti|tak tahu|tak pasti)\b/.test(t)) return done(ms ? "Tak apa. Saya simpan soalan itu. Beritahu saya bila-bila masa." : "No problem. I've kept the question, so tell me any time.", { pending: null });
    // NHR: a question or a request is not an answer; a remark is, but it is read back before it is kept
    const answers = /^(i (found out|think|believe|heard)|(the answer is|it s|it is|that s|because|jawapannya|ialah)\b)/.test(t);
    if (answers || (!isQuestion(said) && !isRequest(t) && think(said).kind !== "sure" && !understandsAsCommand(t, c) && !widerRequest(said, t, c, state))) {
      const a = bareAnswer(said);
      if (a) {
        const q = ms ? `Jadi jawapannya: ${a}. Simpan?` : `So the answer is: ${a}. Shall I remember that?`;
        return { state: { ...s, pending: { kind: "confirm_teach", q: p.q, a }, lastSaid: q }, say: q, expect: "yes_no" };
      }
    }
  }

  // NHR: closing and greeting
  if (/^(stop listening|mic(rophone)? off|(turn|switch) (off )?(the )?mic(rophone)?( off)?|stop the mic(rophone)?|berhenti (men)?dengar|tutup mikrofon|matikan mikrofon)$/.test(t)) {
    const say = ms ? "Mikrofon dimatikan." : "Microphone off.";
    return { state: { ...fresh(), lastSaid: say }, say, expect: "any", end: true, micOff: true };
  }
  if (/^(thanks?( you)?|thank you|cheers|that s all|that is all|goodbye|bye|stop listening|terima kasih|ok thanks)\b/.test(t)) {
    const say = /\b(bye|goodbye)\b/.test(t) && !/thank/.test(t) ? (ms ? "Jumpa lagi, dan main dengan baik." : "Goodbye, and play well. Call me when you need me.") : ms ? "Sama-sama. Panggil saya bila perlu." : "You're welcome. Call me when you need me.";
    return { state: { ...fresh(), lastSaid: say }, say, expect: "any", end: true };
  }
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|hai|helo|selamat)\b/.test(t) && t.split(" ").length <= 4) {
    const who = c.speaker && c.speaker.confidence >= SPEAKER_TRUST ? `, ${c.speaker.name}` : "";
    return done(greeting({ lang: c.lang, caddyName: c.caddyName, now: c.now ?? Date.now(), turns: s.turns, memory: c.memory }, who ? who.slice(2) : null), { pending: null });
  }

  // NHR: what the golfer taught comes first, then a sentence the model knows well; safety words always go to the safety rules
  const words = t.split(" ").length;
  if (!SAFETY.test(t)) {
    const own = c.memory?.taught.length ? taughtFor(c.memory, said, brain()) : null;
    if (own) {
      const say = ms ? `Anda ajar saya ini: ${own.a}.` : `You taught me this one: ${own.a}.`;
      return { state: { ...s, pending: null, guess: { text: said, ids: [] }, lastSaid: say }, say, gate: own.topic === "golf" ? "golf_note" : "small_talk", expect: "any" };
    }
    const id = c.memory?.phrases.length ? phraseFor(c.memory, said, brain()) : null;
    if (id && (id.startsWith("k:") ? ENTRIES[id.slice(2)] : ASKS[id.slice(2)])) return act(id, said, [], s, c);
    if (words >= 4 && !NOT_KNOWLEDGE.test(t)) {
      const g = brain().guess(said, 3);
      const top = g[0]!;
      if (top.id.startsWith("k:") && top.score >= 0.84 && top.cover >= 0.6 && top.rank - (g[1]?.rank ?? 0) >= 0.08) return act(top.id, said, others(said, top.id), s, c);
    }
  }

  // NHR: group rounds, calls and messages, the log, and scores on another hole
  const other = otherRequest(t, s, c);
  if (other) return other;

  // NHR: memory, forecast, settings and moving around, then Rules facts, then everyday talk
  const wide = widerRequest(said, t, c, state);
  if (wide) {
    if (wide.do === "forget" && wide.what === "all") {
      const q = ms ? "Lupakan semua yang anda beritahu saya?" : "Forget everything you've told me?";
      return { state: { ...s, pending: { kind: "confirm_forget" }, lastSaid: q }, say: q, expect: "yes_no" };
    }
    if (wide.do === "online" && wide.on) {
      const q = onlineAsk(c.lang);
      return { state: { ...s, pending: { kind: "confirm_online" }, lastSaid: q }, say: q, expect: "yes_no" };
    }
    if (wide.do === "startRound" && c.inRound) return done(ms ? 'Pusingan sedang berjalan. Kata "tamatkan pusingan" dahulu.' : 'A round is already going. Say "end the round" first.', { pending: null });
    if (wide.do === "note" && refuseToKeep(wide.text)) return done(notKept(refuseToKeep(wide.text)!, c.lang), { pending: null });
    return { state: { ...s, pending: null }, command: wide, expect: "any" };
  }
  if (!SAFETY.test(t)) {
    const fact = ruleAnswer(t, c.lang) ?? smallTalk(t, { lang: c.lang, caddyName: c.caddyName, now: c.now ?? Date.now(), turns: s.turns, memory: c.memory });
    if (fact) return { ...done(fact, { pending: null }), soft: true };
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
  // NHR: longer sentences that only happen to hold a number are left to the model
  const wordy = words >= 5 && spokenScore(t, c).kind !== "score" && think(said).kind !== "unknown";
  if (!REQUESTS.includes(it.kind) && !wordy) {
    const sc = spokenScore(t, c, it.kind === "score" ? it.parsed.confidence === "low" : false);
    if (sc.kind === "unknown_name" && t.split(" ").length <= 4) return done(ms ? "Saya tidak kenal nama itu. Siapa?" : "I do not know that name. Who was it?", { pending: { kind: "who_for", strokes: sc.strokes, low: sc.low } });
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
      // NHR: the golfer's own words for a request, taught or picked up from use
      const mine = c.memory ? meaningOf(c.memory, t) : null;
      if (mine && tidy(mine) !== t) return turn(state, mine, { ...c, memory: null });
      // NHR: health, secrets and beliefs are answered here and never offered to the internet
      const secret = refuseToKeep(said);
      if (secret) return done(notKept(secret, c.lang), { pending: null });
      if (c.memory && /^(where|when|what|which|who|how|mana|bila|apa)\b.*\b(i|my|saya)\b/.test(t) && recall(c.memory, t, 1).length) return { state: { ...s, pending: null }, command: { do: "recall", q: t }, expect: "any" };
      const d: Decision = think(said);
      if (d.kind === "sure") return act(d.id, said, others(said, d.id), s, c);
      if (d.kind === "maybe") {
        const q = offerText(d.ids, ms);
        return { state: { ...s, pending: { kind: "did_you_mean", text: said, ids: d.ids }, lastSaid: q }, say: q, expect: "yes_no" };
      }
      const look = said.match(LOOK_UP);
      if (look && c.online !== false && !/\b(my|your|our|this|that|it)\b/i.test(look[1]!)) return { state: { ...s, pending: null }, command: { do: "lookup", q: look[1]! }, expect: "any" };
      if (it.kind === "unknown" && it.scoreProblem === "no_player" && words <= 4) return { open: said, ...done(ms ? 'Saya tidak kenal nama itu. Cuba "saya dapat empat".' : 'I do not know that name. Try "I got a four".') };
      return notLearned(said, s, c);
    }
  }
}

// NHR: how long the caddy waits for the answer to a question it could not answer
export const TEACH_MS = 45_000;
// NHR: scores, memory and settings hold words such as "bogey" too, and are not questions about golf
const NOT_KNOWLEDGE = /^(the )?pin (is )?(at |in )?(the )?(front|back|middle|centre|center)$|^(i (got|made|had|scored|took)|remember|note|forget|when i say|my (goal|name|favou?rite)|call me|use|switch|change|set|turn (on|off)|start (a|the)|log|record)\b/;

// NHR: commands that carry the golfer's own words, which may be about anything
const SAID_FREELY = new Set<Command["do"]>(["note", "fact", "recall", "teach", "safety", "lookup", "forget", "foundAnswer", "teachAnswer", "startRound", "group", "wipe", "export"]);
const SAFETY_FIRST = (t: Turn) => t.command?.do === "safety";
// NHR: true when the nearest thing the model knows is ordinary talk, and nothing about golf comes close
function offTopic(said: string, by = 0.04): boolean {
  const g = brain().guess(said, 6);
  const talk = (x: { id: string }) => x.id === "none" || x.id === "b:phone";
  const none = g.find(talk), golf = g.find((x) => !talk(x) && !x.id.startsWith("b:"));
  return !!none && none.score >= 0.55 && (!golf || none.score - golf.score > by);
}
// NHR: an answer that did not fit becomes an honest "I don't know"
const unanswered = (r: Turn, state: DialogState, said: string, c: DialogContext): Turn => (r.open && r.state.pending?.kind !== "did_you_mean" ? r : notLearned(said, { ...state, pending: null, turns: state.turns + 1 }, c));

// NHR: an honest "I don't know", with a way to teach the answer; a remark that is not a question only gets a short reply
function notLearned(said: string, s: DialogState, c: DialogContext): Turn {
  const ms = c.lang === "ms";
  const missed = (s.missed ?? 0) + 1;
  const t = tidy(said);
  const job = phoneJob(t, s.turns);
  if (job && !ms) return { state: { ...s, pending: null, lastSaid: job }, say: job, open: said, expect: "any" };
  if (!isQuestion(said) || t.split(" ").length < 3) {
    const say = ms ? 'Maaf, saya tidak faham. Cuba "berapa jauh", "kayu apa" atau "tolong".' : missed % 3 === 0 ? `I keep missing you. Say "refresh", and I'll restart my ears.` : NOT_CAUGHT[(missed - 1) % NOT_CAUGHT.length]!;
    return { state: { ...s, missed, pending: null, lastSaid: say }, say, open: said, expect: "any" };
  }
  const near = c.memory?.taught.length ? taughtFor(c.memory, said, brain(), NEAR_AT) : null;
  if (near) {
    const say = ms ? `Yang paling hampir anda ajar saya: "${near.q}". Jawapannya: ${near.a}.` : `The closest thing you taught me is "${near.q}". The answer was: ${near.a}.`;
    return { state: { ...s, pending: null, lastSaid: say }, say, gate: near.topic === "golf" ? "golf_note" : "small_talk", expect: "any" };
  }
  if (!ms && mayHaveChanged(said)) {
    const say = CHANGED[s.turns % CHANGED.length]!;
    return { state: { ...s, missed, pending: null, lastSaid: say }, say, open: said, expect: "any" };
  }
  // NHR: the first time it asks to be taught; after that it stays honest in other words, and a remark is not taken for an answer
  if (missed > 1 && !ms) {
    const say = DONT_KNOW[(missed - 2) % DONT_KNOW.length]!;
    return { state: { ...s, missed, pending: /tell me the answer/.test(say) && c.memory ? { kind: "teach", q: said, at: c.now ?? Date.now() } : null, lastSaid: say }, say, open: said, asked: c.memory ? said : undefined, expect: "any" };
  }
  const say = c.memory
    ? ms ? "Saya belum belajar yang itu. Kalau anda tahu jawapannya, beritahu saya, dan saya akan ingat." : "I haven't learned that yet. When you find out, tell me the answer and I'll remember it."
    : ms ? "Saya belum belajar yang itu." : "I haven't learned that yet.";
  return { state: { ...s, missed, pending: c.memory ? { kind: "teach", q: said, at: c.now ?? Date.now() } : null, lastSaid: say }, say, open: said, asked: c.memory ? said : undefined, expect: "any" };
}

const LOOK_UP = /^(?:who (?:is|was|are|were)|what (?:is|are|was|were)|tell me about|look up|search(?: for)?|google|siapa(?: itu)?|apa itu|cari)\s+(?:an? |the )?(.{2,80}?)[?.!]*$/i;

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

// NHR: said before anything goes online for the first time, so a spoken yes is an informed one
export const onlineAsk = (lang: "en" | "ms"): string =>
  lang === "ms"
    ? "Jawapan dalam talian menghantar soalan anda, tanpa nama atau lokasi, ke perkhidmatan cuaca, ensiklopedia dan perbualan di internet. Skor kekal di telefon. Hidupkan?"
    : "Online answers send your question, without your name or location, to weather, encyclopedia and conversation services on the internet. Your scores stay on this phone. Turn it on?";

// NHR: why something was not kept, in plain words
export function notKept(why: "secret" | "health" | "private", lang: "en" | "ms"): string {
  if (lang === "ms") return why === "secret" ? "Itu nampak seperti maklumat rahsia, jadi saya tidak simpan." : why === "health" ? "Saya tidak menyimpan butiran kesihatan. Beritahu rakan bermain anda jika penting." : "Itu perkara peribadi, jadi saya tidak simpan.";
  return why === "secret" ? "That looks like something secret, so I won't keep it." : why === "health" ? "I don't keep health details. If it matters today, tell someone you're playing with." : "That's personal, so I won't keep it.";
}

// NHR: a full list of what can be said, for the help answer and the help screen
export function voiceHelp(lang: "en" | "ms", caddyName: string): string[] {
  if (lang === "ms") return [`"${caddyName}, berapa jauh"`, `"${caddyName}, mula semula" jika saya tak dengar dengan baik`, '"kayu apa", "dan kayu 3?"', '"bahaya", "kenapa"', '"saya lima", "Ayham empat"', '"kad skor", "latihan", "tetapan"', '"lubang seterusnya", "lubang 5"', '"saya nampak kilat", "guruh"', '"diam", "cakap semula", "ulang"', '"terima kasih" untuk tamat', '"macam mana cuaca", "esok?"', '"ingat saya letak kereta di B2", "apa saya cakap tentang kereta"', '"mula pusingan dengan Ali", "skor saya berapa"', '"tukar ke ela", "tulisan besar", "skrol bawah", "tutup"', '"peraturan bola hilang", "lawak"', '"matikan mikrofon"'];
  return [`"${caddyName}, how far?"`, `"${caddyName}, refresh" if I am not hearing you well`, '"What club?", "and the 3 wood?"', '"Any hazards?", "Why?", "Lay up?"', '"I scored four on this hole", "five for Ali on hole 3", "undo that"', '"Open the scorecard", "go to my bag", "practice", "past rounds", "settings"', '"Next hole", "go to hole 5", "pin is at the back"', '"Log my 7 iron", "my ball is here"', '"I saw a flash", "thunder", "I feel unwell"', '"Competition mode", "be brief", "speak slower", "say that again"', '"Start here", "turn left", "auto walk on" (demo walk)', '"Who am I?" (voice ID)', '"How is the weather?", "will it rain tomorrow?"', '"Remember I parked at B2", "what did I say about parking?"', '"I like badminton", "what do you know about me?"', '"When I say rocket I mean what club"', '"Start a round with Ali and Ben", "how am I doing?"', '"Use yards", "bigger text", "change the look", "scroll down", "close"', '"I lost my ball, what is the rule?", "tell me a joke"', '"How do I stop slicing?", "what is a dogleg?", "how do I play in wind?"', '"How far do I hit my 7 iron?", "what should I work on?"', '"I found the answer", "what have you not learned?"', '"Thanks" to finish, "mic off" to stop listening'];
}
