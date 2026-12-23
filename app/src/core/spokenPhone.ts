// NHR - Nahid Hasan Rayan
// spokenPhone.ts: questions about calls and messages, and about the written log, in English and Malay
import type { MissedKind } from "./missed";

const CALL = "(?:missed calls?|calls?|panggilan)";
const TEXT = "(?:messages?|texts?|whats ?apps?|mesej)";
const ANY = `(?:${CALL}|${TEXT}|notifications?|notifikasi)`;
const ASKED = [
  new RegExp(`\\b(?:any|new|missed|unread|ada)\\b.*\\b${ANY}\\b`),
  new RegExp(`\\b(?:read|check|show|tell me|list|how many|baca|berapa)\\b.*\\b${ANY}\\b`),
  /\bwho (?:has |have |was |is |s )?(?:called|calling|call|rang|phoned|texted|messaged|wrote|text|message)\b/,
  /\b(?:did|has|have) (?:any ?(?:one|body)|some ?one|\w+) (?:just )?(?:call|called|ring|rung|rang|phone|phoned|text|texted|message|messaged|write to|written to)(?: me)?\b/,
  /\b(?:what|anything|calls?) (?:did|have|that|has)? ?i (?:have )?miss(?:ed)?$/, /\banything i missed\b/, /\bwhat happened (?:on|with) my phone\b/,
  /\bsiapa (?:yang )?(?:telefon|call|mesej|hubungi)\b/,
];
// NHR: words that make "call" mean something else: naming a thing, or calling for help
const NOT = /\b(what do (?:you|they) call|is it called|called (?:a|an|when|if)|roll call|provisional)\b|^(?:please )?call (?:me|yourself|you|it|for)\b/;

// NHR: which arrivals are asked about, or null; t is already tidy
export function askedMissed(t: string): MissedKind | null {
  if (NOT.test(t) || !ASKED.some((re) => re.test(t))) return null;
  const call = new RegExp(`\\b(?:${CALL}|called|calling|rang|ring|rung|phoned|phone|telefon|hubungi)\\b`).test(t);
  const text = new RegExp(`\\b(?:${TEXT}|texted|messaged|wrote|write)\\b`).test(t);
  return call === text ? "all" : call ? "call" : "message";
}

// NHR: true when the golfer wants the list of calls and messages gone
export const clearsMissed = (t: string): boolean => new RegExp(`^(?:please )?(?:clear|delete|forget|remove|padam)(?: all)?(?: (?:my|the))? (?:${ANY})(?: and (?:${ANY}))?$`).test(t);

// NHR: a question about the written log: open it, or read back the last few lines
export function askedLog(t: string): "open" | "read" | null {
  if (/^what (?:did|have) i (?:just )?(?:say|said|ask|asked)(?: you)?(?: today| last| just now| earlier| before)?$|^apa saya (?:cakap|tanya)(?: tadi| hari ini)?$/.test(t)) return "read";
  if (/\b(?:read)\b.*\b(?:log|journal|diary)\b/.test(t)) return "read";
  if (/\b(?:show|open|see|view|buka|tunjuk)\b.*\b(?:log|journal|diary|everything (?:i|we) said|what (?:i|we) said)\b|^(?:my |the )?(?:voice |talk |conversation )?(?:log|journal|diary)$/.test(t)) return "open";
  return null;
}
