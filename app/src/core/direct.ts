// NHR - Nahid Hasan Rayan
// direct.ts: takes the polite wrapping off a question, so "could you tell me what your name is" becomes "what is your name"

const START = /^(?:(?:hey|hi|so|well|um|uh|please|okay|ok|now|also|and|but|then|actually|just|mango|caddy)[, ]+)+/i;
const WRAP = /^(?:(?:can|could|would|will) you (?:please |kindly |possibly )?(?:tell|let|give|inform|show|explain to) (?:me|us)(?: know)?|(?:i|we)(?: am|'m| do|'d| would)? ?(?:just )?(?:need|want|like|love|wanna|trying|needing|curious|wondering|wonder|was wondering)(?: you)?(?:(?: to)? (?:tell me|know|find out|hear|understand|ask you|ask))?(?: about)?|tell me|let me know|(?:do|would) you (?:happen to )?know|do you have any idea|any idea|inform me|help me (?:to )?(?:find out|understand|know)|may i (?:know|ask)(?: you)?|can i (?:know|ask)(?: you)?|provide me with|is it possible to know|what i want to know is) (?=(?:what|who|which|where|when|how|why|if|whether)\b)/i;
const TELL = /^(?:(?:can|could|would|will) you (?:please |kindly )?|(?:i|we) (?:need|want|would like|'d like) (?:you )?to |please )(?=(?:roll|flip|toss|spell|count|convert|calculate|add|divide|multiply|tell|say|pick|choose|give|define|explain|sing|repeat|recite)\b)/i;

// NHR: the question itself
export function direct(said: string): string {
  let x = said.trim().replace(START, "");
  const w = x.replace(WRAP, "");
  if (w !== x) {
    // NHR: words inside a wrapped question stand the other way round
    x = w.replace(/^(?:if|whether) (you|he|she|it|they|i|we|this|that|there) (are|is|was|were|can|do|does|have|has|will|would|could|should)\b/i, "$2 $1").replace(/^(?:if|whether) your? (?:a|an)\b/i, "are you a").replace(/^(?:if|whether) (you|they|we|i) /i, "do $1 ")
      .replace(/^((?:what|who|where|when|why|how(?! many| much)(?: \w+)?|which \w+|what (?:kind|type|sort)s? of \w+|what time|what day)) (.+?) (is|are|was|were)( (?:now|today|tomorrow|yesterday|called|right now|in .+|at .+|on .+))?([?.!]*)$/i, "$1 $3 $2$4$5");
  }
  x = x.replace(TELL, "").replace(/,? (?:for me|to me|please|if you can|if you don't mind|if you know|exactly|by the way|then)([?.!]*)$/i, "$1").trim();
  return x || said;
}

// NHR: other ways golfers say things, each with the plain request it stands for
const MEANS: [RegExp, string][] = [
  [/^(?:should|shall|can|could) (?:i|we) go for (?:it|the green)(?: here| in two| from here)?$/, "can i reach the green"],
  [/^(?:what (?:if|happens if) i (?:hit|use|take|used|took)|can i (?:use|hit|take)|should i (?:use|hit|take)) (?:a |an |the |my )?((?:\w+ )?(?:iron|wood|wedge|driver|hybrid))(?: instead| here| from here| then| work| reach| get there)*$/, "should i hit my $1"],
  [/^what (?:is|s) (?:behind|around|beside|in front of|short of|past|over|next to|left of|right of) the green$/, "any hazards"],
  [/^(?:i |my ball )?(?:just )?(?:hit it|went|hit one|put it|knocked it) (?:in|into|in to) the (?:water|lake|pond|drink|river)(?: what now| what do i do(?: now)?| now what)?$/, "my ball is in the water"],
  [/^(?:put|mark|write|chalk|note) me(?: down)?(?: for| with| as)? an? (\w+)$/, "i got a $1"],
  [/^(?:change|correct|fix|make) (?:my|the)(?: last)? score (?:to|into) (?:an? )?(\w+)$/, "i got a $1"],
  [/^(?:give me |tell me |what is |what s )(?:the |a |your )?(?:plan|strategy|game plan) (?:for|on) (?:this|the) hole$/, "how should i play this hole"],
  [/^(?:am i allowed to|can i|may i|is it legal to|is it ok to) use a (?:distance|laser|golf|gps|range) ?(?:meter|metre|finder|watch|device|app)?(?: in (?:a )?(?:competition|tournament))?$/, "can i use a rangefinder"],
  [/^what (?:did|have) i (?:shoot|shot|score|scored)(?: so far| today)?$/, "what is my score"],
  [/^what would (?!i\b|you\b)(?:\w+ ){1,3}(?:hit|use|play)(?: here| from here)?$/, "what club"],
  [/^(?:is|are) (?:this|it|we) (?:uphill|downhill|up hill|down hill)(?: here)?$/, "what is slope"],
];
// NHR: the plain request behind what was said, or the words themselves
export function meant(said: string): string {
  const t = said.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/'/g, " ").replace(/\s+/g, " ").trim();
  for (const [re, to] of MEANS) if (re.test(t)) return t.replace(re, to);
  return said;
}
