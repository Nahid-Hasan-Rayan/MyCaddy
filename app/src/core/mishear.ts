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
  // NHR: how the app's own engine writes golf words it did not catch cleanly
  [/^(nhr|caddy)[ ,]*(?:how )?(?:for|far|fur|have|have a|have far|how fall|hawfa|haffa|hafa|huffa|huffle|huff|hoffer|halfa)$/i, "$1 how far"],
  [/^(?:how for|how fur|hawfa|haffa|huffle)$/i, "how far"],
  [/\b(double|triple|a) (?:bog[iy]e?|bugie|bugy|boogey|boogie|boge|bugger|body|boggy|bogy|bogie)\b/gi, "$1 bogey"],
  [/\b(?:school|score|goal) ?(?:card|kad|kart|car|coat|curd|cart|guard|code|cord)s?\b/gi, "scorecard"],
  [/\b(what|which|that|this) (?:clutch|clip|cup|culture|cub|plub)\b/gi, "$1 club"],
  [/\b(got|made|had) (?:day|they|the) (three|four|five|six|seven|eight|nine)\b/gi, "$1 a $2"],
  [/\b(round|start(?:ed)?) (?:a )?(?:run|around)$/i, "start a round"],
  [/\b(nhr,? )started (?:a )?round\b/i, "$1start a round"],
  [/\b(?:witch|which) ?(?:club|clip|clop|clap|col|help|clubs)\b/gi, "which club"],
  [/\b(what(?:'s| is|'s) (?:a|an|he,?)|made a|got a|for a) (?:buddy|baby|baddie|bertie|birdy|body)\b/gi, "$1 birdie"],
  [/\bhit (?:a ?dr(?:il|o|aw|all|awer)|a drawer)\b/gi, "hit a draw"],
  [/\b(?:i've )?open(?:ed)? my back\b/gi, "open my bag"],
  [/\bhow (?:dry|do you i) (hit|play|get)\b/gi, "how do i $1"],
  [/\bis (?:it|a|the) (?:a )?going to (?:rain|reign|ring|rein|re|read|ray|run)$/i, "is it going to rain"],
  [/\bnext (?:toll|hall|tool|whole)\b/gi, "next hole"],
  [/\bhow (?:for|fire) (is it|to the (?:pin|green|flag))\b/gi, "how far $1"],
];

// NHR: how a phone writes each letter when it takes N, H and R for words
const N = "(?:n|en|an|and|in|any|end|m|em|hen)";
const H = "(?:h|aitch|haitch|hatch|age|each|itch|edge|eight|hey)";
const R = "(?:r|are|our|ar|or|hour|ah)";
const HI = "(?:(?:hey|hi|ok|okay|yo|hello)[ ,]+)?";
// NHR: spellings that can be nothing else, wherever they stand in a sentence
const CLEAR = String.raw`(?:n\.? ?h\.? ?r|en ?h\.? ?r|n ?hr|n ?(?:aitch|haitch) ?${R}|(?:and|in|an|any|end|en) hr|[a-z]{0,2}[nmd]hr[a-z]?|[ie]n ?har)`;
// NHR: spellings that could also be ordinary words, so they count only at the start of what was said
const LOOSE = String.raw`(?:${CLEAR}|${N} (?:h|aitch|haitch|age|each) (?:r|are|our|ar)|n ?${H} ?${R}|nh ${R}|(?:in|an|and) each (?:of|al|all|are|our)(?! (?:the|these|those|them|us|my|our|you|your|of)\b)|nh|nhl|nhs|hr|h r)`;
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
// NHR: the name said alone, taken for a word
const ALONE = /^(?:(?:and|an|a|in) (?:nature|nateshaw)|energ|enhance)[.?!]*$/i;
const isNhr = (name: string) => name.trim().toUpperCase() === "NHR";

// NHR: write the caddy's name the way it is spelled when it was heard as something else at the start
export function nameHeard(text: string, caddyName: string): string {
  const t = text.trim();
  const o = ownAt(t, true);
  if (o) return `${t.slice(0, o[0])}${caddyName}${t.slice(o[1])}`;
  if (isNhr(caddyName) && ALONE.test(t)) return caddyName;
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
