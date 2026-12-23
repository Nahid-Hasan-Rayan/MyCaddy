// NHR - Nahid Hasan Rayan
// mishear.ts: puts right golf words that phones often mishear, only where the words around them leave no doubt

const FIXES: [RegExp, string][] = [
  // NHR: "no, I asked should I ..." is the question again, not an answer to one
  [/^(?:no,? )?i (?:asked|said|meant)(?: you)?,? (?=(?:should|how|what|why|when|where|which|can|do|is)\b)/i, ""],
  [/\b(?:heat|heed|eat|hid) (the|my|a|this) (ball|driver|iron|wedge|shot)\b/gi, "hit $1 $2"],
  [/\b(hit|swing)\b(.*)\bnot or soft\b/i, "$1$2hard or soft"],
  [/\bhard or salt\b/i, "hard or soft"],
  [/\b(what|which) (?:clap|crab|cloud)\b/gi, "$1 club"],
  [/\b(three|four|five|six|seven|eight|nine|[3-9]) (?:iran|irene|ion)\b/gi, "$1 iron"],
  [/\bpitching which\b/gi, "pitching wedge"],
  [/\bsand which\b/gi, "sand wedge"],
  [/\bhow (?:for|fire) (is it|to the (?:pin|green|flag))\b/gi, "how far $1"],
];

// NHR: how a phone writes each letter when it takes N, H and R for words
const N = "(?:n|en|an|and|in|any|end|m|em|hen)";
const H = "(?:h|aitch|haitch|hatch|age|each|itch|edge|eight|hey)";
const R = "(?:r|are|our|ar|or|hour|ah)";
const HI = "(?:(?:hey|hi|ok|okay|yo|hello)[ ,]+)?";
// NHR: spellings that can be nothing else, wherever they stand in a sentence
const CLEAR = String.raw`(?:n\.? ?h\.? ?r|en ?h\.? ?r|n ?hr|n ?(?:aitch|haitch) ?${R}|(?:and|in|an|any|end|en) hr|nhra)`;
// NHR: spellings that could also be ordinary words, so they count only at the start of what was said
const LOOSE = String.raw`(?:${CLEAR}|${N} (?:h|aitch|haitch|age|each) (?:r|are|our|ar)|n ?${H} ?${R}|nh ${R}|nh|nhl|nhs|hr|h r)`;
const START = new RegExp(String.raw`^(${HI})${LOOSE}\b\.?(?!'s)`, "i");
const ANYWHERE = new RegExp(String.raw`\b${CLEAR}\b\.?(?!'s)`, "i");

const flat = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
let own: string[] = [];
// NHR: the spellings this phone gave when this golfer said the name; learned once, in Me, Voice
export const knowCalls = (calls: string[]): void => void (own = calls.map(flat).filter(Boolean).sort((a, b) => b.length - a.length));
// NHR: where a learned spelling starts and ends; atStart looks only at the beginning
function ownAt(text: string, atStart: boolean): [number, number] | null {
  for (const c of own) {
    const m = new RegExp(`${atStart ? `^(?:${HI})` : "(?<![\\p{L}\\p{N}])"}(${c.split(" ").join("[^\\p{L}\\p{N}]+")})(?![\\p{L}\\p{N}])\\.?`, "iu").exec(text);
    if (m) return [m.index + m[0].toLowerCase().lastIndexOf(m[1]!.toLowerCase()), m.index + m[0].length];
  }
  return null;
}
const isNhr = (name: string) => name.trim().toUpperCase() === "NHR";

// NHR: write the caddy's name the way it is spelled when it was heard as something else at the start
export function nameHeard(text: string, caddyName: string): string {
  const t = text.trim();
  const o = ownAt(t, true);
  if (o) return `${t.slice(0, o[0])}${caddyName}${t.slice(o[1])}`;
  return isNhr(caddyName) ? t.replace(START, "$1NHR") : text;
}

// NHR: while waiting for the name: what was said from the name on, or null. Talk before the name is dropped
export function calledIn(text: string, caddyName: string): string | null {
  const t = nameHeard(text, caddyName).trim();
  const exact = new RegExp(`(?<![\\p{L}\\p{N}])(?:${caddyName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|caddy|kedi)(?![\\p{L}\\p{N}])`, "iu").exec(t);
  if (exact) return `${caddyName}${t.slice(exact.index + exact[0].length)}`;
  const o = ownAt(t, false);
  if (o) return `${caddyName}${t.slice(o[1])}`;
  const m = isNhr(caddyName) ? ANYWHERE.exec(t) : null;
  return m ? `${caddyName}${t.slice(m.index + m[0].length)}` : null;
}

// NHR: the words as they were most likely said
export const unmishear = (text: string): string => FIXES.reduce((t, [re, to]) => t.replace(re, to), text);
