// NHR - Nahid Hasan Rayan
// golfAsk.ts: understands what a golfer asks for during a round, also when some words were written down wrong; it runs before the general rules
import { tidy } from "./assistant";
import { distance, soundsOf } from "./soundalike";
import type { Command } from "./dialog";
import type { Player } from "./round";

// NHR: what was understood. exact is false when a number was only guessed from its sound, so it is asked before anything is stored
export type Asked =
  | { kind: "do"; command: Command }
  | { kind: "score"; strokes: number; hole: number | null; who: string | null; exact: boolean; self: boolean }
  // NHR: a score was meant but the number did not come through
  | { kind: "need"; what: "score"; hole: number | null; who: string | null }
  | { kind: "need"; what: "hole" | "screen" }
  | { kind: "end" };

export interface AskContext {
  players: Player[];
  par: number;
  hole: number;
  pars?: Record<number, number>;
  inRound: boolean;
}

const WORDS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen".split(" ");
// NHR: numbers as the engine writes them when it did not catch them; only believed where a number belongs
const LIKE: Record<string, number> = {
  won: 1, wan: 1, to: 2, too: 2, tool: 2, tu: 2, who: 2, do: 2, tree: 3, free: 3, thee: 3, "the re": 3, for: 4, fore: 4, full: 4, fall: 4, fold: 4, foe: 4, ford: 4, far: 4, phone: 4, floor: 4, fur: 4, fo: 4, thor: 4, fort: 4, forward: 4, foal: 4, forth: 4, fourth: 4, false: 4, foreign: 4, fife: 5, files: 5, file: 5, fine: 5, fire: 5, fight: 5, hive: 5, find: 5, vibe: 5,
  sicks: 6, sick: 6, sex: 6, thicks: 6, sics: 6, sit: 6, sixth: 6, sax: 6, sticks: 6, seeks: 6, zig: 6, zigs: 6, rigs: 6, vig: 6, several: 7, savan: 7, heaven: 7, sevens: 7, sven: 7, vii: 7, ate: 8, hate: 8, aid: 8, hey: 8, eight: 8, line: 9, nigh: 9, night: 9, nice: 9, mine: 9, tent: 10, then: 10, time: 10, thing: 10, tan: 10, tends: 10, tense: 10, tens: 10, tenth: 10, fifth: 5, faith: 5, seventh: 7, second: 2, third: 3, first: 1, ninth: 9, eighth: 8,
};
const REL: [RegExp, number][] = [
  [/^(?:a )?(?:double|dabble|double a|devil) (?:bogey|bogeys|boge|bogie|body|boogie|bugle|bulge|buggy)$/, 2], [/^(?:a )?(?:triple|tripple) (?:bogey|boge|bogie|body|boogie|buggy)$/, 3], [/^(?:an? )?(?:eagle|eagles)$/, -2],
  [/^(?:a )?(?:birdie|birdy|birdies|bertie)$/, -1], [/^(?:a )?(?:bogey|bogeys|bogie|boge|boogie|bogy|boggy)$/, 1], [/^(?:a )?(?:par|pars)$/, 0], [/^(?:an? )?albatross$/, -3],
];
// NHR: "I got by" and "made a bulge" are asked about, never stored as they are
const UNSURE: [RegExp, number][] = [[/^(?:a )?(?:pa|bar|part|pie|by|hard|pot|per|pass|paa)$/, 0], [/^(?:a )?(?:bulge|bulgy|bogi|bougie|buggy|boogies|bugie|bouge|bogus|vogue|bogey s|bokeh|body)$/, 1], [/^(?:a )?(?:birthday|bird|burgie|burdie|purdy|birdly)$/, -1]];
const NUM = `(?:\\d{1,2}|${[...WORDS, ...Object.keys(LIKE)].sort((a, b) => b.length - a.length).join("|")})`;
const VERY = `(?:\\d{1,2}|${WORDS.join("|")})`;

// NHR: a number in its place, and whether it was written as one
function value(t: string): { n: number; exact: boolean } | null {
  if (/^\d{1,2}$/.test(t)) return { n: Number(t), exact: true };
  const w = WORDS.indexOf(t);
  if (w >= 0) return { n: w, exact: true };
  return t in LIKE ? { n: LIKE[t]!, exact: false } : null;
}

// NHR: "you" is a two only right after the word hole
const HNUM = `(?:you|${NUM})`;
const holeNo = (x: string) => (x === "you" ? 2 : value(x)?.n ?? 0);
const HOLISH = "(?:hole|holes|hold|holds|whole|wholes|hall|halls|home|haul|hull|hul|huld|hold a|holl|howl|whose|wholl|hoe|hoes|haw|hal|hos|pole|pol|pull|unhole|uphold|holy|hope)";
// NHR: "on this whole", "go to hold two", "whole whole one" and "next home" all speak of a hole
export function holes(t: string): string {
  return t
    .replace(new RegExp(`\\b${HOLISH}(?: ${HOLISH})+(?= ${NUM}\\b|$)`, "g"), "hole")
    .replace(new RegExp(`\\b(this|that|the|next|previous|last|on|a|his|each|every|current) ${HOLISH}(?= (?:is|was|i|my|it|please|now|and|with|for|${NUM})\\b|$)`, "g"), "$1 hole")
    .replace(new RegExp(`^${HOLISH}(?= ${NUM}\\b)`), "hole")
    .replace(new RegExp(`^all (?=${NUM} (?:my|i)\\b)`), "hole ")
    .replace(new RegExp(`\\b(the|on|to) ${HOLISH}(?= ${HNUM}\\b)`, "g"), "$1 hole")
    .replace(new RegExp(`\\b(to|for|on|open|at|in|or|of|number|play|show|me|from|start) ${HOLISH}(?= ${NUM}\\b)`, "g"), "$1 hole")
    .replace(new RegExp(`\\b(${VERY}|score|scored|bogey|par|birdie|eagle) (?:or|to|on|for|at) ${HOLISH}\\b`, "g"), "$1 on hole")
    .replace(/\b(on|for|at|in|or) his hole\b/g, "$1 this hole");
}

const LEAD = /^(?:(?:so|ok|okay|and|now|well|right|alright|please|um|uh|oh|yes|yeah|hey|hi|hello|mango|caddy|kedi|just|actually) )+/;
const WANT = /^(?:(?:can|could|will|would) you (?:please )?|(?:can|could|may) i (?:please )?|i (?:want|need|would like|d like|wanna) (?:you )?(?:to )?|let s |let us |i am going to |help me (?:to )?)/;
// NHR: the caddy's name, politeness and filler taken off; the name may be said twice
export function core(heard: string, caddyName: string): string {
  const me = tidy(caddyName);
  // NHR: "so my scorecard" is "show my scorecard" with its end cut off
  let t = tidy(heard).replace(/\bii\b/g, "two").replace(/\biii\b/g, "three").replace(/\bso (?=(?:my|me the|the score) )/, "show "), was = "";
  while (t !== was) {
    was = t;
    t = t.replace(LEAD, "").replace(WANT, "");
    if (me && (t === me || t.startsWith(`${me} `))) t = t.slice(me.length).trim();
    if (/^(?:hey|hi|ok|okay|mango|caddy|please|so)$/.test(t)) t = "";
  }
  return t.replace(/ (?:please|now|mango|caddy|thanks|thank you|for me)$/, "").trim();
}

// NHR: said about a score. "Squad", "school" and "scott" are how the engine writes it when it does not catch it
const VERB = "(?:scored|score|scores|squad|squared|scott|skor|got|gotta|get|made|make|had|have|shot|took|take|taken|finished with|finish with|finished on|finished in|ended with|end with|carded|did|done in|played|played it in|completed in|hold out in|holed out in|holed in|dropped)";
const FOR_HOLE = `(?:(?:on|for|at|in|to|of|or) )?(?:the hole ${HNUM}|this hole ${HNUM}|this hole|that hole|the hole|this one|this|here|hole ${HNUM}|hole)`;
const VAL = `(?:(?:a|an|the|it) )?(${NUM}|pa|bar|part|pie|by|hard|pot|per|pass|bulge|bulgy|bogi|bougie|buggy|bogus|vogue|bokeh|birthday|bird|body|burgie|burdie|purdy|(?:double|triple|dabble|tripple|devil) [a-z]+|[a-z]*(?:bogey|boge|bogie|boogie|bogy|boggy|birdie|birdy|eagle)s?|bertie|par|pars|albatross)`;
const TAIL = "(?: (?:strokes?|shots?|points?|only|again|today|this time|and|it|that s it))*";
const NOT_SCORE = /\b(iron|irons|wood|wedge|driver|hybrid|putter|club|metres?|meters?|yards?|feet|foot|degrees?|percent|minutes?|hours?|holes left|kids|balls?|putts?|handicap|index|players?|golfers?|round|friends?|times|o clock)\b|^(?:what|how|why|when|where|who|which|did|do|does|is|are|was|were|can|could|should|if|tell)\b/;

function holeOf(t: string): number | null {
  const m = t.match(new RegExp(`\\bhole (${HNUM})\\b`));
  // NHR: in "for this hole for" and "hole is" there is no hole number
  const n = m && !/^(?:for|to|do|fine|nice|mine|then|by)$/.test(m[1]!) ? holeNo(m[1]!) : 0;
  return n >= 1 && n <= 18 ? n : null;
}

function strokesOf(x: string, par: number): { n: number; exact: boolean } | null {
  for (const [re, d] of REL) if (re.test(x)) return { n: Math.max(1, par + d), exact: true };
  for (const [re, d] of UNSURE) if (re.test(x)) return { n: Math.max(1, par + d), exact: false };
  const v = value(x);
  return v && v.n >= 1 && v.n <= 15 ? v : null;
}

// NHR: whose score it is, taken out of the sentence: "Ali got a five", "five for Ali", "put Ali down for six"
function owner(t: string, players: Player[]): { t: string; who: string | null } {
  for (const p of players) {
    if (p.me) continue;
    const n = tidy(p.name);
    if (!n) continue;
    if (t.startsWith(`${n} s score`)) return { t: `my score${t.slice(n.length + 8)}`, who: p.id };
    if (t.startsWith(`${n} `)) return { t: `i ${t.slice(n.length + 1)}`, who: p.id };
    if (t.endsWith(` for ${n}`)) return { t: t.slice(0, -n.length - 5), who: p.id };
    if (new RegExp(`\\b(?:put|mark|give) ${n} (?:down )?`).test(t)) return { t: t.replace(new RegExp(`\\b${n}\\b`), "me"), who: p.id };
  }
  return { t, who: null };
}

const SCORE = "(?:score|scores|school|squad|scope|store|skor|point|points|result|total)";
const SHAPES: RegExp[] = [
  // NHR: "on hole two I scored five", "hole five my score is six", "this hole was a bogey"
  new RegExp(`^(?:(?:on|at|for|in) )?(?:(?:this |the )?hole ${HNUM}|this hole|the hole)(?: (?:i|we|you|he|she|it|my ${SCORE}|the ${SCORE}|was|is|just|only|have|ve|${VERB}|with|a))* ${VAL}${TAIL}$`),
  // NHR: "I just scored four on this", "I got a five", "made a bogey on this hole", "it was a six"
  new RegExp(`^(?:(?:i|we|it|you|that)(?: (?:ve|was|is|s|have|just|only|think|thought|finally|also))* )?(?:${VERB}|was|is)(?: (?:myself|me|just|only|exactly|about))* ${VAL}${TAIL}(?: ${FOR_HOLE})?${TAIL}$`),
  // NHR: "my score for this hole is four", "my point is six"
  new RegExp(`^(?:my|the|our) ${SCORE}(?: ${FOR_HOLE})?(?: (?:is|was|s|equals|it s|should be|as|of))* ${VAL}${TAIL}(?: ${FOR_HOLE})?$`),
  // NHR: "save my score five", "put me down for a six", "write down five for hole three"
  new RegExp(`^(?:save|safe|gave|put|write|mark|record|recorded|note|enter|add|log|set|give|store|change|make|update|correct|fix|register|key in)(?: (?:down|me|in|it|my|the|a|${SCORE}|as|is|to|of|for|${FOR_HOLE}))*? ${VAL}${TAIL}(?: ${FOR_HOLE})?${TAIL}$`),
  new RegExp(`^(?:\\S+ )?me down (?:for|as|with) ${VAL}${TAIL}(?: ${FOR_HOLE})?$`),
  // NHR: "five on this hole", "a bogey for hole three", "six strokes"
  new RegExp(`^${VAL}${TAIL} ${FOR_HOLE}$`), new RegExp(`^${VAL} (?:strokes|shots)$`),
];
const MAYBE = /\b(need|needed|want|wanted|hope|hoping|would|could|might|maybe|if|should|gonna|going to|trying|almost|nearly|never|didn t|did not|not|don t|used to|yesterday|last (?:week|time|year|month))\b/;
const LONELY = new RegExp(`^(?:(?:save|safe|put|write|mark|record|note|enter|add|log|set|store|change|update|key in|register)(?: (?:down|in|me))* )?(?:(?:my|the|a) )?${SCORE}(?: ${FOR_HOLE})?(?: (?:is|was|s|a|an|the|to))*$`);
const CUT = new RegExp(`^(?:(?:on|for) (?:this hole|hole ${NUM}) )?i (?:just |only |have |ve )*(?:scored|squad|finished with|made|shot|got|took)(?: (?:a|an|the))?(?: ${FOR_HOLE})?$`);
const OVER = new RegExp(`^(?:(?:i|we|it) )?(?:(?:was|am|s|${VERB}) )?(one|two|three|four|1|2|3|4) (over|under)(?: par)?(?: ${FOR_HOLE})?$`);

// NHR: a score said in an everyday way, or null
export function scoreIn(text: string, c: AskContext): Asked | null {
  const own = owner(text, c.players);
  const t = own.t;
  const self = own.who === null && /\b(i|my|me|mine)\b/.test(t);
  const h = holeOf(t);
  const par = h ? c.pars?.[h] ?? 4 : c.par;
  if (!/^(?:what|show|tell|how|read|see|check|open)\b/.test(t) && (LONELY.test(t) && /\b(my|save|put|write|mark|record|enter|add|log|store|change|update|key|register)\b/.test(t) || CUT.test(t))) return { kind: "need", what: "score", hole: h, who: own.who };
  const over = t.match(OVER);
  if (over) {
    const d = value(over[1]!)!.n * (over[2] === "over" ? 1 : -1);
    if (par + d >= 1) return { kind: "score", strokes: par + d, hole: h, who: own.who, exact: true, self };
  }
  const bare = t.replace(/\b(?:round|times)\b/g, "");
  if (!NOT_SCORE.test(bare)) {
    for (const re of SHAPES) {
      const m = t.match(re);
      const v = m ? strokesOf(m[1]!, par) : null;
      // NHR: "save my score for", "I scored for": a small word at the very end is a number only when a verb asks for one
      if (v) return { kind: "score", strokes: v.n, hole: h, who: own.who, exact: v.exact, self };
    }
  }
  return null;
}

type Go = [RegExp, Command][];
const TO = "(?:(?:go|jump|move|take me|bring me|switch|skip|open|show|show me|see|display|bring up|get|get me|give me|load|view|visit|pull up|let me see|navigate|head|return|turn)(?: (?:back|to|on|the|up|me|into|in|of|over|my|a|your|at))*)";
// NHR: screens by the names golfers give them
const SCREENS: [string[], Command][] = [
  [["scorecard", "score card", "score sheet", "card", "scores", "car", "god", "cart"], { do: "go", tab: "play", view: "scorecard" }],
  [["leaderboard", "leader board", "standings", "ranking", "leaders"], { do: "leaders" }],
  [["play", "play tab", "map", "ma", "mac", "mat", "hole map", "hole view", "main", "main page", "home page", "home screen", "hole screen", "game"], { do: "go", tab: "play", view: "hole" }],
  [["improve", "improve tab", "improvement", "my game", "progress"], { do: "go", tab: "improve" }],
  [["caddy", "caddy tab", "chat", "conversation", "transcript", "messages with you"], { do: "go", tab: "caddy" }],
  [["settings", "setting", "me", "me tab", "profile", "my profile", "options", "preferences"], { do: "go", tab: "me" }],
  [["bag", "golf bag", "clubs", "club", "club distances", "club list"], { do: "go", tab: "improve", view: "bag" }],
  [["practice", "drills", "training", "practice page"], { do: "go", tab: "improve", view: "practice" }],
  [["tees", "tee clubs", "tee club"], { do: "go", tab: "improve", view: "tees" }],
  [["shot lab", "lab", "simulator", "simulation", "swing lab", "digital twin", "my twin"], { do: "go", tab: "improve", view: "lab" }],
  [["recall", "quiz"], { do: "go", tab: "improve", view: "recall" }],
  [["plan", "shot plan", "shot planner", "rehearse", "rehearsal", "rehearse a hole"], { do: "go", tab: "improve", view: "plan" }],
  [["rounds", "past rounds", "past round", "old rounds", "previous rounds", "last rounds", "round history", "history", "stats", "statistics", "averages"], { do: "go", tab: "improve", view: "rounds" }],
  [["safety", "safety centre", "safety center", "safety page"], { do: "open", what: "safety" }],
  [["group", "groups", "group round", "group page"], { do: "open", what: "group" }],
  [["guide", "demo guide", "classroom guide"], { do: "open", what: "guide" }],
  [["voice id", "voice setup", "voice settings"], { do: "open", what: "voice" }],
  [["memory", "notes about me"], { do: "open", what: "memory" }],
  [["terms", "terms of use"], { do: "open", what: "terms" }],
  [["privacy", "privacy notice"], { do: "open", what: "privacy" }],
  [["debrief", "round summary", "summary"], { do: "open", what: "debrief" }],
];
let screens: { sounds: string; name: string; command: Command }[] | null = null;
const screenList = () => (screens ??= SCREENS.flatMap(([names, command]) => names.map((name) => ({ name, sounds: soundsOf(name), command }))));

// NHR: how near a screen's name must sound after "open" or "go to"; the next screen must be clearly further away (proposals, set on spoken clips)
const NEAR_SCREEN = 0.25;
const APART = 0.06;
function screenIn(t: string): Command | null {
  const m = t.match(new RegExp(`^${TO} (.+)$`));
  if (!m) return null;
  // NHR: "me" is a screen of its own here, and not the golfer it is shown to
  if (/ me (?:tab|screen|page)$/.test(t)) return { do: "go", tab: "me" };
  const x = m[1]!.replace(/ (?:screens?|page|tab|section|view|menu|and|the|button)(?: (?:and|the))?$/, "").replace(/^(?:my|the|your) /, "");
  if (!x || x.split(" ").length > 4) return null;
  const same = screenList().find((s) => s.name === x);
  if (same) return same.command;
  const s = soundsOf(x);
  if (s.length < 3) return null;
  const by = new Map<Command, number>();
  // NHR: a very short name sounds like too many other words, so it has to be exact
  for (const y of screenList()) if (y.sounds.length >= 4) by.set(y.command, Math.min(by.get(y.command) ?? 9, distance(s, y.sounds)));
  const [a, b] = [...by].sort((p, q) => p[1] - q[1]);
  return a && a[1] <= NEAR_SCREEN && (!b || b[1] - a[1] >= APART) ? a[0] : null;
}

const STORM = "(?:thunder ?storms?|thunders?|storms?|lightning|lightening|tundra|tunda|rain|raining|showers?)";
const RAINY: Command = { do: "weather", when: "now" };
const ROUND: Go = [
  [new RegExp(`^(?:${TO} )?(?:the )?next(?: (?:hole|one|tee))?$|^move on$|^(?:move|go|carry) on to the next(?: (?:hole|one))?$|^(?:i am |we are |i m |we re )?done(?: with| on)? this hole$`), { do: "hole", step: 1 }],
  [new RegExp(`^(?:${TO} )?(?:the )?(?:previous|last|earlier) (?:hole|one)$|^(?:go )?(?:back )?(?:one hole back|a hole back|back (?:one|a) hole)$|^(?:.{0,8} )?to the previous (?:hole|one)$`), { do: "hole", step: -1 }],
  [/\b(?:obstacles?|hazards?|has it|hazard s|dangers?|trouble)\b.{0,24}\b(?:ahead|here|front|hole|way|coming|there|around|up)\b|^(?:any|what|what are|what s|what is|are there|is there|where are|show|tell me)(?: me)?(?: any| the| some)* (?:obstacles?|hazards?|hazard|dangers?|trouble)(?: of| ahead of)?$|^(?:hazards?|obstacles?)$|^(?:is there|any|are there)(?: any)? (?:water|bunkers?|sand|lakes?|ponds?|trees)\b.{0,20}$|^(?:where|what) (?:is|are|s) the (?:water|bunkers?|sand|lakes?|ponds?|hazards?)$|^what(?: is| s) (?:ahead|in front)(?: of me)?$/, { do: "hazards" }],
  [/^(?:(?:in )?(?:which|each|what|switch|rich|witch|wich) (?:direction|directions|way|side|line)|(?:direction|where)) (?:should|do|shall|can|must|to|could|would)(?: (?:i|we|you))? ?(?:hit|heat|hear|head|eat|hate|had|aim|am|play|go|shoot|strike|swing|here|it|target|face|hits?)?(?: (?:it|the ball|to|at|from here|this|now))?$/, { do: "club" }],
  [/^(?:which|what|witch|switch) (?:club|clubs|clap|clip|cloud|crab|glove|klub)(?: (?:should|do|shall|can|to|would|is|for|must)(?: .{0,24})?)?$|^(?:recommend|suggest|give|pick|choose|tell)(?: me)?(?: a| the| which| best| right)* club$/, { do: "club" }],
  [/^how (?:far|for|fur|fire|much|long)(?: (?:away|more|is|it|to|am|i|from|the|this|that|a|s|left|of|green|grain|pin|pen|ping|bin|flag|hole|we|are|distance|here|go|yards?|metres?|meters?|there))*$|^(?:what(?: is| s)|tell me|give me|show|show me) (?:the |my )?(?:distances?|yardage|range)(?: .{0,24})?$|^distances?$/, { do: "distance" }],
  [/^who(?: is| s|se)? (?:winn?|winning|wins|leading|ahead|in (?:the )?(?:lead|leave|leader|light|led|lee|la|late|front)|on top|first)$/, { do: "leaders" }],
];
const ANYTIME: Go = [
  [new RegExp(`^(?:check |see |tell me |what about )?(?:if )?(?:there|is|are|will|any|does|do|can)\\b.*\\b${STORM}\\b.*$|^(?:check|show|tell me|get|see|give me|look at|read|open|what about|go check|how is|how s|what is|what s)(?: me| up)?(?: the| about| any| for| today s)* (?:weather|whether|forecast|foregas|forecasts?|for cast|four cast|broadcast|${STORM})\\b.*$|^(?:weather|forecast)$`), RAINY],
];
const TALLY = /^(?:(?:what|how)(?: is| s| was|s)?|tell me|show(?: me)?|so|see|read(?: me)?|give me|check)(?: (?:my|the|our|me))*(?: (?:total|current|overall))? (?:score|school|scores|skor|squad|total|toural|tot|toto|tutor)(?: (?:so far|now|right now|until now|total|today|is|and))*$/;

// NHR: what the golfer wants, or null when these are not words about golf that this file knows for certain
export function golfAsk(heard: string, caddyName: string, c: AskContext): Asked | null {
  const t = holes(core(heard, caddyName));
  if (!t || t === "go back") return null;
  if (/^(?:close|closed|shut|exit|leave|hide|dismiss)(?: (?:this|that|the|it))?(?: (?:page|stage|screen|window|panel|sheet|one|menu|tab|app))?$/.test(t)) return { kind: "do", command: { do: "close" } };
  const go = (command: Command): Asked => ({ kind: "do", command });
  const n = t.split(" ").length;
  if (n > 14) return null;
  // NHR: "I saw lightning" and "I heard thunder" are warnings, not questions, and belong to safety
  if (!/\b(saw|heard|hear|i see|flash|siren)\b/.test(t)) for (const [re, x] of ANYTIME) if (re.test(t)) return go(/\btomorrow\b/.test(t) ? { do: "weather", when: "tomorrow" } : /\brain/.test(t) ? { ...x, about: "rain" } as Command : x);
  if (c.inRound) {
    if (TALLY.test(t) && !holeOf(t)) return go({ do: "tally" });
    // NHR: "what is my score on hole one" asks for that one hole
    const oneHole = / (?:on|for|at|in|of) (?:the )?hole \S+$/;
    const which = oneHole.test(t) && TALLY.test(t.replace(oneHole, "")) ? holeOf(t) : null;
    if (which) return go({ do: "tally", hole: which });
    const putts = t.match(new RegExp(`^(?:(?:i|we) )?(?:just )?(?:(?:had|have|took|take|made|needed|need|with|used|got) )?(${VERY}|to|too|we do|do|a) (?:putts?|puts|butts?|but|pots?|pats?|puds?|buds|buts|box|parts?|pups|puths|puffs|pads|birds|paths?|boards|pets|put|pup|pud|cut|pot)(?: (?:on|for) (?:this|the) hole)?$`));
    const pn = putts ? (putts[1] === "a" ? 1 : /^(?:to|too|do|we do)$/.test(putts[1]!) ? 2 : value(putts[1]!)?.n ?? -1) : -1;
    if (pn >= 0 && pn <= 9) return go({ do: "putts", n: pn });
    const at = t.match(new RegExp(`^(?:${TO} )?(?:the )?hole(?: number)? (${HNUM})(?: (?:and|please|now))?$`));
    const hn = at ? holeNo(at[1]!) : 0;
    if (hn >= 1 && hn <= 18) return go({ do: "holeN", n: hn });
    if (new RegExp(`^(?:go|jump|move|take me|switch|skip)(?: (?:back|to|on|me))* ?(?:the |a )?(?:${HOLISH}|number)$`).test(t)) return { kind: "need", what: "hole" };
    for (const [re, x] of ROUND) if (re.test(t)) return go(x);
    // NHR: a hope, a doubt or something that did not happen is not a score
    const s = MAYBE.test(tidy(heard)) ? null : scoreIn(t, c);
    if (s) return s;
    if (/^(?:end|finish|stop|close|complete|in|and|end up)(?: (?:the|this|my))? ?(?:round|around|rounds|game)$/.test(t)) return { kind: "end" };
  }
  const where = screenIn(t);
  if (!where && new RegExp(`^${TO} (?:\\S+ ){1,3}(?:screen|page|tab)$`).test(t)) return { kind: "need", what: "screen" };
  return where ? go(where) : null;
}

const TO_PAR: Record<number, string> = { [-3]: "an albatross", [-2]: "an eagle", [-1]: "a birdie", 0: "a par", 1: "a bogey", 2: "a double bogey", 3: "a triple bogey" };
// NHR: said and shown after a score is stored: the number, the golfer and the hole, so a mistake is heard at once
export function savedLine(name: string, strokes: number, hole: number, par: number, lang: "en" | "ms"): string {
  if (lang === "ms") return `Disimpan. ${strokes} untuk ${name} di lubang ${hole}.`;
  const what = strokes === 1 ? "a hole in one" : TO_PAR[strokes - par];
  return `Saved. ${strokes} for ${name === "You" ? "you" : name} on hole ${hole}${what ? `, ${what}` : ""}.`;
}
