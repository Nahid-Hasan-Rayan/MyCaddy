// NHR - Nahid Hasan Rayan
// echo.ts: tells the golfer's words from the caddy's own, heard back from the loudspeaker
import { tidy } from "./assistant";
import { isScrap } from "./session";
import { spokenText } from "./voicePack";

// NHR: something the caddy said, and when the sound of it ended; while it is still speaking, that is now
export interface Said {
  text: string;
  until: number;
}

// NHR: words that begin later than this after the caddy has finished cannot be its echo, whatever they are
export const ECHO_MS = 1100;
// NHR: a quick answer to "Did you say, how far is it?" may use the same words; an echo comes sooner than this
const ANSWER_MS = 650;
// NHR: after its last word the caddy waits this long before it listens, while the loudspeaker and the room go quiet
export const TAIL_MS = 350;
// NHR: how many letters may be wrong for it to be the same words, as a share
const SLIPS = 0.25;
// NHR: fewer letters than this prove little, so they must be exactly how the caddy's sentence ended, or whole words of it heard while it was said or this soon after
const FEW = 9;
const SAME_BREATH_MS = 450;

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
// NHR: a number as it is said: 322 is three hundred and twenty two
export function numberSaid(n: number): string {
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10) - 2]! + (n % 10 ? ` ${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${numberSaid(n % 100)}` : ""}`;
  return `${numberSaid(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${numberSaid(n % 1000)}` : ""}`;
}
// NHR: a line as the loudspeaker says it, not as the screen writes it: "358 m" comes back into the microphone as "three hundred and fifty eight meters"
export const aloud = (text: string): string => tidy(spokenText(text)).replace(/\b\d{1,6}\b/g, (n) => numberSaid(Number(n))).replace(/\bmetre(s?)\b/g, "meter$1");
const squash = (t: string) => aloud(t).replace(/ /g, "");
// NHR: what a golfer says to a talking caddy; never dropped as an echo
const ALWAYS = new Set(["stop", "wait", "pause", "yes", "no", "yeah", "yep", "nope", "enough", "quiet", "goon", "repeat"]);

// NHR: the fewest letters to change so that part is found somewhere inside whole
export function slips(part: string, whole: string): number {
  let row = new Array<number>(whole.length + 1).fill(0);
  for (let i = 1; i <= part.length; i++) {
    const next = [i];
    for (let j = 1; j <= whole.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (part[i - 1] === whole[j - 1] ? 0 : 1));
    row = next;
  }
  return Math.min(...row);
}

// NHR: heard without the caddy's own words. An echo is always the start of what was heard, so a request said straight after it is kept.
// NHR: began is when the first of these words arrived
export function notMine(heard: string, said: Said[], began: number): string {
  const words = heard.split(/\s+/).filter(Boolean);
  if (!words.length || ALWAYS.has(squash(heard))) return heard;
  let cut = 0;
  for (const x of said) {
    const late = began - x.until;
    if (late > ECHO_MS) continue;
    if (late > ANSWER_MS && /\?\s*$/.test(x.text) && slips(squash(heard), squash(x.text)) === 0) continue;
    const line = squash(x.text);
    for (let k = words.length; k > cut; k--) {
      const spoken = aloud(words.slice(0, k).join(" "));
      const part = spoken.replace(/ /g, "");
      if (!part) continue;
      const mine = part.length >= FEW && k > 1 ? slips(part, line) <= part.length * SLIPS : part.length >= 3 && (line.endsWith(part) || (late <= SAME_BREATH_MS && ` ${aloud(x.text)} `.includes(` ${spoken} `)));
      if (!mine) continue;
      cut = k;
      break;
    }
  }
  // NHR: a slip or two in the echo may swallow the first word of the request; words that are not in the caddy's sentence at all are given back
  const lines = ` ${said.map((x) => aloud(x.text)).join(" ")} `;
  while (cut > 0 && cut < words.length && !lines.includes(` ${aloud(words[cut - 1]!)} `)) cut--;
  const rest = words.slice(cut).join(" ");
  return cut && isScrap(rest) ? "" : rest;
}
