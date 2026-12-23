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

// NHR: three letters said aloud reach the caddy in many spellings; only the start of a sentence is read this way
const LETTERS = /^((?:hey|hi|ok|okay|yo|hello)[ ,]+)?(?:n\.? ?h\.? ?r|n ?(?:hr|age (?:are|our))|en ?h(?:r| ?r)|(?:and|in|an|any|end) h\.? ?r|(?:and|in|an|n|en) (?:aitch|age|each) (?:are|r|our)|nhra|nhl|nhs)\b\.?(?!'s)/i;
// NHR: write the caddy's name the way it is spelled when it was heard as loose letters
export const nameHeard = (text: string, caddyName: string): string => (caddyName.trim().toUpperCase() === "NHR" ? text.trim().replace(LETTERS, "$1NHR") : text);

// NHR: the words as they were most likely said
export const unmishear = (text: string): string => FIXES.reduce((t, [re, to]) => t.replace(re, to), text);
