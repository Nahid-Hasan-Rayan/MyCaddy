// NHR - Nahid Hasan Rayan
// soundalike.ts: finds the request that sounds most like what was written down, for words the speech engine half caught
import { tidy } from "./assistant";

// NHR: spelling to sound, longest pieces first; capital letters are sounds of two letters
const SOUNDS: [RegExp, string][] = [
  [/\bone\b/g, "wan"], [/\beight\b/g, "et"], [/\btwo\b/g, "tu"], [/\bwhat\b/g, "wot"], [/\bwas\b/g, "woz"], [/\biron\b/g, "ain"], [/\bheard\b/g, "herd"], [/\bagain\b/g, "agen"], [/\broute\b/g, "rut"], [/\bwh(?=o)/g, "h"],
  [/tion|sion/g, "Sn"], [/ough\b/g, "o"], [/igh/g, "ai"], [/augh|ough/g, "of"], [/dge/g, "J"], [/tch/g, "C"], [/ph/g, "f"], [/ck/g, "k"], [/sh/g, "S"], [/ch/g, "C"], [/th/g, "T"], [/wh/g, "w"], [/\bkn/g, "n"], [/\bwr/g, "r"], [/ng\b/g, "N"], [/qu/g, "kw"], [/x/g, "ks"],
  [/c(?=[eiy])/g, "s"], [/c/g, "k"], [/q/g, "k"], [/\bj|g(?=[ei])(?!et|ir|iv)/g, "J"], [/j/g, "J"],
  [/([a-z])\1/g, "$1"], [/(?<=[a-z][^aeiou ])e\b/g, ""], [/ee|ea|ie|ey|y\b/g, "i"], [/oo|ou|ow|ew/g, "u"], [/ai|ay|ei/g, "e"], [/oa|au|aw/g, "o"], [/y/g, "i"], [/ar\b/g, "a"], [/er\b|or\b|ur\b|re\b/g, "a"],
];
const DIGITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
// NHR: a phrase as sounds, without the gaps, since the engine often puts the gaps in the wrong place
export const soundsOf = (text: string): string => SOUNDS.reduce((t, [re, to]) => t.replace(re, to), tidy(text).replace(/\d+/g, (n) => DIGITS[Number(n)] ?? n)).replace(/ /g, "");

const GROUPS = ["aeiou", "pb", "td", "kg", "fvT", "szSCJ", "mnN", "lr", "tdT", "bv", "wv", "iJ", "wuo"];
const VOWEL = "aeiou";
// NHR: how different two sounds are, 0 to 1
function apart(a: string, b: string): number {
  if (a === b) return 0;
  if (VOWEL.includes(a) && VOWEL.includes(b)) return 0.4;
  return GROUPS.some((g) => g.includes(a) && g.includes(b)) ? 0.45 : 1;
}
// NHR: a sound left out or put in; vowels, h and r go missing most easily
const lost = (x: string): number => (VOWEL.includes(x) ? 0.45 : "hrw".includes(x) ? 0.5 : 0.9);

// NHR: the distance between two phrases as sounds, as a share of the longer one
export function distance(a: string, b: string): number {
  let row = [0];
  for (let j = 0; j < b.length; j++) row.push(row[j]! + lost(b[j]!));
  for (const x of a) {
    const next = [row[0]! + lost(x)];
    for (let j = 0; j < b.length; j++) next.push(Math.min(row[j]! + apart(x, b[j]!), row[j + 1]! + lost(x), next[j]! + lost(b[j]!)));
    row = next;
  }
  return row[b.length]! / Math.max(a.length, b.length, 1);
}

const NUMBERS = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
// NHR: what golfers ask most, one line for each meaning; the first wording is the one read back
const SAID: string[][] = [
  ["how far is it", "how far", "how far to the pin", "how far to the green", "what is the distance"],
  ["what club should I hit", "what club", "which club", "which club should I use", "what should I hit"],
  ["how do I play this hole", "what is the plan", "what is the plan for this hole", "how should I play this hole"],
  ["where should I aim", "where do I aim"], ["what is the best shot", "what is my best shot"],
  ["why that club", "why"],
  ["any hazards", "what are the hazards", "where is the water", "where are the bunkers", "is there water"],
  ["should I lay up", "lay up"],
  ["next hole", "go to the next hole"], ["previous hole", "go to the previous hole"],
  ["show me the scorecard", "scorecard", "open the scorecard", "show the scorecard"],
  ["open my bag", "my bag", "show my bag"], ["open practice"], ["open settings", "settings"], ["what do you remember about me"],
  ["what is the weather like", "how is the weather", "weather"], ["will it rain today", "is it going to rain"],
  ["how am I doing", "what is my score", "what's my score"],
  ["who is winning", "who is leading", "show me the leaderboard"],
  ["say that again", "repeat that", "repeat that please", "what did you say", "repeat"],
  ["stop", "please stop", "stop it", "stop talking"], ["never mind"],
  ["speak slower", "slower please"], ["speak faster"],
  ["start a round", "start a new round"], ["end the round", "finish the round"],
  ["competition mode"], ["practice mode"], ["learn mode"], ["relax mode"],
  ["my ball is here"], ["mic off", "stop listening"], ["scroll down"], ["scroll up"], ["go back", "close"],
  ["I heard thunder"], ["I saw lightning"], ["any calls or messages", "did anyone call me"],
  ["how do I stop slicing", "why do I slice"], ["how do I stop hooking"], ["how do I hit a draw"], ["how do I hit a fade"], ["how do I get out of a bunker"], ["how do I chip"], ["how do I putt better"],
  ["what is a dogleg"], ["what is a birdie"], ["what is a bogey"], ["what is an eagle"], ["what is a handicap"], ["I lost my ball what is the rule"], ["tell me a joke"], ["who are you"], ["what can I say", "help"], ["thank you", "thanks"],
  ...NUMBERS.map((n) => [`I got a ${n}`, `I made a ${n}`, `${n} strokes`]),
  ["I got a par", "I made a par"], ["I got a bogey", "I made a bogey"], ["I got a double bogey"], ["I got a birdie", "I made a birdie"],
  ...["three", "four", "five", "six", "seven", "eight", "nine"].flatMap((n) => [[`I hit my ${n} iron`], [`how far do I hit my ${n} iron`]]), ["I hit my driver"], ["I hit my pitching wedge"], ["I hit my sand wedge"],
];
// NHR: every wording the caddy may ask about, for the voice recordings
export const ASKED = SAID.map((x) => x[0]!);
let made: { meaning: number; text: string; first: string; sounds: string }[] | null = null;
const list = () => (made ??= SAID.flatMap((ws, meaning) => ws.map((text) => ({ meaning, text, first: ws[0]!, sounds: soundsOf(text) }))));

// NHR: below the first the request is carried out, below the second the golfer is asked; the next meaning must be clearly further away (proposals, set on spoken clips)
export const SAME = 0.2;
export const ALIKE = 0.36;
const CLEAR_BY = 0.05;

// NHR: said right after the caddy's name, a short phrase is nearly always a request, so a looser match is still worth asking about, never doing (proposal)
export const NEAR = 0.5;
const NEAR_BY = 0.02;
// NHR: the one request a half-heard phrase is nearest to, or null; d says how near, 0 is the same
export function nearest(text: string): { text: string; d: number } | null {
  const s = soundsOf(text);
  if (s.length < 3 || tidy(text).split(" ").length > 8) return null;
  const best = new Map<number, { d: number; first: string }>();
  for (const x of list()) {
    const d = distance(s, x.sounds);
    if (d < (best.get(x.meaning)?.d ?? 9)) best.set(x.meaning, { d, first: x.first });
  }
  const [a, b] = [...best.values()].sort((x, y) => x.d - y.d);
  return a && a.d <= NEAR && (!b || b.d - a.d >= NEAR_BY) ? { text: a.first, d: a.d } : null;
}

// NHR: the request a phrase sounds like: sure enough to do, worth asking about, or none
export function soundsLike(text: string): { text: string; sure: boolean } | null {
  const s = soundsOf(text);
  if (s.length < 3 || tidy(text).split(" ").length > 9) return null;
  const best = new Map<number, { d: number; text: string; first: string }>();
  for (const x of list()) {
    if (Math.abs(x.sounds.length - s.length) > Math.max(3, x.sounds.length * 0.5)) continue;
    const d = distance(s, x.sounds);
    const b = best.get(x.meaning);
    if (!b || d < b.d) best.set(x.meaning, { d, text: x.text, first: x.first });
  }
  const [a, b] = [...best.values()].sort((x, y) => x.d - y.d);
  if (!a || a.d > ALIKE || (b && b.d - a.d < CLEAR_BY && a.d > 0.08)) return null;
  // NHR: a very short request must match better, since many words are close to it
  const sure = a.d <= (soundsOf(a.text).length < 6 ? SAME * 0.6 : SAME);
  return { text: sure ? a.text : a.first, sure };
}
