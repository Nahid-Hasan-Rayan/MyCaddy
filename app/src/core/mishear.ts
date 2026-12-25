// NHR - Nahid Hasan Rayan
// mishear.ts: puts right golf words that phones often mishear, only where the words around them leave no doubt

const FIXES: [RegExp, string][] = [
  [/^it'?s ((?:\w+ ){1,4})(?:a|the) prime number/i, "is $1a prime number"],
  [/\bhow many days (?:anto|into|and too|and to|on to|onto|to|in till|until the) (?=christmas|new year)/i, "how many days until "],
  [/^i (?:bought|brought|caught) (?:a|the) (two|three|four|five|six|seven|eight|nine)[.?!]?$/i, "i got a $1"],
  [/^(what(?:'s| is) my) school[.?!]?$/i, "$1 score"],
  [/^what (?:day )?is (?:it|a|the) tomorrow/i, "what day is it tomorrow"],
  [/\btiger ?(?:wolves|wolf|wolfs|wool|wools|woulds|wood|words)\b/gi, "tiger woods"],
  [/\bwrote (?:helmet|hamlets|hemlet|omelette)\b/gi, "wrote hamlet"],
  [/\bwhat should i (?:heat|have|hear|eat) from\b/gi, "what should i hit from"],
  [/^(?:under|and what|canvas|cover) (?=.+\bto (?:kilomet|met|mile|yard|feet|celsius|fahrenheit))/i, "convert "],
  // NHR: "no, I asked should I ..." is the question again, not an answer to one
  [/^(?:no,? )?i (?:asked|said|meant)(?: you)?,? (?=(?:should|how|what|why|when|where|which|can|do|is)\b)/i, ""],
  [/\b(?:heat|heed|eat|hid) (the|my|a|this) (ball|driver|iron|wedge|shot)\b/gi, "hit $1 $2"],
  [/\b(hit|swing)\b(.*)\bnot or soft\b/i, "$1$2hard or soft"],
  [/\bhard or salt\b/i, "hard or soft"],
  [/\b(what|which) (?:clap|crab|cloud)\b/gi, "$1 club"],
  [/\b(three|four|five|six|seven|eight|nine|[3-9]) (?:iran|irene|ion)\b/gi, "$1 iron"],
  // NHR: only a club is asked for this way, however the word itself was written
  [/^((?:so |ok |and )?)(?:of )?(?:what|which|whats|what's|watch|whatsapp)(?: (?!ball|tee|tees|shoes?|gloves?|grip|swing|putter|drill|mode|app|word|name|voice|hole|score|side|way|time|if)[a-z]+)? should (i) (use|hit|take|play)[.?!]*$/i, "$1what club should $2 $3"],
  [/^(?:fell|tell|sell|tel) me,? (?:a |an? ?)?(?:job|jo|jaw|jog|jock|ajolb|ajolk|ajarg|ajog|yoke|choke)[.,?!]*$/i, "tell me a joke"],
  [/\bwhere(?:'s| is| are)? the (?:walks?|wash|watch|what a|walter|waiter|wart|otter)(?: (?:are|on))?[.?!]*$/i, "where is the water"],
  [/\bpitching which\b/gi, "pitching wedge"],
  [/\bsand which\b/gi, "sand wedge"],
  // NHR: how the app's own engine writes golf words it did not catch cleanly
  [/^((?:hey )?(?:mango|caddy))[ ,]*(?:how )?(?:for|far|fur|have|have a|have far|how fall|hawfa|haffa|hafa|huffa|huffle|huff|hoffer|halfa)$/i, "$1 how far"],
  [/^(?:how for|how fur|hawfa|haffa|huffle)$/i, "how far"],
  [/\b(double|triple|a) (?:bog[iy]e?|bugie|bugy|boogey|boogie|boge|bugger|body|boggy|bogy|bogie)\b/gi, "$1 bogey"],
  [/\b(?:school|score|goal) ?(?:card|kad|kart|car|coat|curd|cart|guard|code|cord)s?\b/gi, "scorecard"],
  [/\b(what|which|that|this) (?:clutch|clip|cup|culture|cub|plub)\b/gi, "$1 club"],
  [/\b(got|made|had) (?:day|they|the) (three|four|five|six|seven|eight|nine)\b/gi, "$1 a $2"],
  [/\b(round|start(?:ed)?) (?:a )?(?:run|around)$/i, "start a round"],
  [/\b(mango,? )started (?:a )?round\b/i, "$1start a round"],
  [/\b(?:witch|which) ?(?:club|clip|clop|clap|col|help|clubs)\b/gi, "which club"],
  [/\b(what(?:'s| is|'s) (?:a|an|he,?)|made a|got a|for a) (?:buddy|baby|baddie|bertie|birdy|body)\b/gi, "$1 birdie"],
  [/\bhit (?:a ?dr(?:il|o|aw|all|awer)|a drawer)\b/gi, "hit a draw"],
  [/\b(?:i've )?open(?:ed)? my back\b/gi, "open my bag"],
  [/^(?:open|oppo|up on)(?: up)?(?: (?:my|mine|mind|me|the))? (?:back|bad|bug|big|beg|bank|dick|pack|buck|bark)[.?!]*$/i, "open my bag"],
  [/\bhow (?:dry|do you i) (hit|play|get)\b/gi, "how do i $1"],
  [/\bis (?:it|a|the) (?:a )?going to (?:rain|reign|ring|rein|re|read|ray|run)$/i, "is it going to rain"],
  // NHR: a score is always read back, so a number that only sounds right is safe to try
  [/\bi (?:got|gotta|get|made|had)(?: it| a| the| of)? (?:fine|fire|fight|file|fife|find|hive|sigh|thigh|fi|side|vibe)[.?!]?$/i, "i got a five"],
  [/\bi (?:got|gotta|get|made|had)(?: it| a| the| of)? (?:for|fore|floor|far|foe|fall)[.?!]?$/i, "i got a four"],
  [/\bi (?:got|gotta|get|made|had)(?: it| a| the| of)? (?:sex|sick|sicks|seats|sticks|sixth|sax)[.?!]?$/i, "i got a six"],
  [/\bi (?:got|gotta|get|made|had)(?: it| a| the| of)? (?:tree|free|the re|street)[.?!]?$/i, "i got a three"],
  [/\bi (?:got|gotta|get|made|had)(?: it| a| the| of)? (?:heaven|sibling|savan|selling)[.?!]?$/i, "i got a seven"],
  [/\b(open|show me|show|see)(?: the| this| a)? (?!scores?\b|screen|stat|storm|stroke|spin|swing|stance|scroll|sky|special|speed|start|still|step|story|star)(?:sc|sk|sp|squ|st)[a-z]*(?: ?(?:card|kad|part|ard|hard|heard|guard|court|cart|art|i|a|cap))?[.?!]?$/i, "$1 the scorecard"],
  [/\bnext (?:toll|hall|tool|whole)\b/gi, "next hole"],
  [/\bhow (?:for|fire) (is it|to the (?:pin|green|flag))\b/gi, "how far $1"],
];

// NHR: the name as phones write it when they do not catch it cleanly
const LOOSE = "(?:mango(?:e?s)?|mangle|mingo|mongo|mengo|mengeo|manga|man ?go|men ?go|mang)";
const HI = "(?:(?:hey|hay|he|hi|ok|okay|yo|hello|hallo|helo)[ ,]+)?";
// NHR: at the start of a sentence; "man go" may also be ordinary words, so further on it counts only after a greeting
const START = new RegExp(String.raw`^(${HI})${LOOSE}(?![\p{L}\p{N}])\.?(?!'s)`, "iu");
const ANYWHERE = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:(?:hey|hay|hi|ok|okay|hello)[ ,]+${LOOSE}|a ?men go(?= how| what|$))(?![\p{L}\p{N}])\.?(?!'s)`, "iu");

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
const isMango = (name: string) => name.trim().toLowerCase() === "mango";

// NHR: write the caddy's name the way it is spelled when it was heard as something else at the start
export function nameHeard(text: string, caddyName: string): string {
  const t = text.trim();
  const o = ownAt(t, true);
  if (o) return `${t.slice(0, o[0])}${caddyName}${t.slice(o[1])}`;
  if (!isMango(caddyName)) return text;
  return t.replace(START, (_, hi: string) => `${/^he[ ,]/i.test(hi) ? "Hey " : hi}${caddyName}`);
}

// NHR: while waiting for the name: what was said from the name on, or null. Talk before the name is dropped
export function calledIn(text: string, caddyName: string): string | null {
  const t = nameHeard(text, caddyName).trim();
  const exact = new RegExp(`(?<![\\p{L}\\p{N}])(?:${caddyName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|caddy|kedi)(?![\\p{L}\\p{N}])`, "iu").exec(t);
  if (exact) return `${caddyName}${t.slice(exact.index + exact[0].length)}`;
  const o = ownAt(t, false);
  if (o) return `${caddyName}${t.slice(o[1])}`;
  const m = isMango(caddyName) ? ANYWHERE.exec(t) : null;
  return m ? `${caddyName}${t.slice(m.index + m[0].length)}` : null;
}

// NHR: the words as they were most likely said
export const unmishear = (text: string): string => FIXES.reduce((t, [re, to]) => t.replace(re, to), text);
