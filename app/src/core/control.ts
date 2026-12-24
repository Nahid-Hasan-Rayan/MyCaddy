// NHR - Nahid Hasan Rayan
// control.ts: short words that steer the talk itself: stop, wait, say it again, go on, shorter, louder
import { tidy } from "./assistant";

// NHR: what the golfer wants the caddy to do with its own talking
export type Control = "stop" | "wait" | "again" | "more" | "shorter" | "slower" | "louder";

const POLITE = "(?:(?:please|ok|okay|just|now|sorry|can you|could you|would you|will you|tolong|boleh) )*";
const END = "(?: (?:please|now|thanks|thank you|for me|ya|lah|mango|caddy))*";
const whole = (x: string) => new RegExp(`^${POLITE}(?:${x})${END}$`);

const WORDS: [Control, RegExp][] = [
  ["stop", whole("stop(?: (?:it|that|there|talking|speaking|here|right there))?|shut up|hush|zip it|enough(?: of that)?|(?:that s|that is|thats) enough|never ?mind|forget it|leave it|cancel(?: (?:that|it))?|no more|you can stop(?: now| talking)?|i (?:get|got) it|berhenti|cukup|tak apa|batal")],
  ["wait", whole("wait(?: a (?:minute|moment|second|sec|bit))?|hold on(?: a (?:minute|moment|second|sec))?|hang on|(?:one|a|just a) (?:moment|minute|second|sec)|give me a (?:moment|minute|second|sec)|pause|tunggu(?: (?:sekejap|dulu))?|sekejap|nanti dulu")],
  ["slower", whole("(?:say|repeat|tell me) (?:that|it|again)(?: again)? (?:more )?slow(?:er|ly)|(?:slow(?:er|ly)|slow down)(?: and)? (?:say (?:that|it) again|repeat(?: that| it)?)|(?:that was |you are |you re |too )*too (?:fast|quick)|ulang perlahan(?: lahan)?")],
  ["again", whole("(?:repeat|replay)(?: (?:that|it|again|yourself|the last one|what you (?:just )?said))*|say (?:that|it)(?: (?:one more time|once more|again))?|say again|(?:one more time|once more|come again|again)|what did you (?:just )?(?:say|tell me)|what was that(?: again)?|what were you saying|i (?:didn t|did not|couldn t|could not|can t|cannot|don t) (?:quite )?(?:hear|catch|get)(?: (?:that|you|it|what you said))?|i missed (?:that|it|what you said)|tell me (?:that )?again|(?:beg your |i beg your )?pardon(?: me)?|ulang(?: (?:semula|lagi|sekali))*|sekali lagi|cakap lagi sekali|(?:saya )?tak dengar|apa (?:awak|anda) (?:cakap|kata)(?: tadi)?")],
  ["more", whole("go on|carry on|continue|keep going|finish(?: (?:it|that|what you were saying))?|you can continue|and then|teruskan|sambung")],
  ["shorter", whole("(?:in )?short(?:er)?(?: version)?|(?:make|keep) it short(?:er)?|(?:say|tell me) (?:it|that) (?:in short|shorter|quickly)|too long|(?:that s|that is|that was) too long|summar(?:y|ise|ize)(?: (?:it|that))?|ringkas(?:kan)?")],
  ["louder", whole("(?:speak |talk |a bit |much )*(?:louder|up a bit)|speak up|(?:you are |you re )?too quiet|volume up|turn (?:it|the volume|the sound) up|kuat(?:kan)?(?: (?:sikit|lagi|suara))*")],
];
// NHR: these are also said between players, so they count only while a talk is going on
const LOOSE: [Control, RegExp][] = [["again", /^(?:what|sorry|huh|eh|hm|excuse me|apa|apa tadi|sorry what|what sorry)$/]];

// NHR: a fresh start of the caddy's ears. "Refresh" and "wake up" are the words the engine hears best, and "restart" is often written as "we start"
const RESTART = new RegExp(`^${POLITE}(?:(?:re ?start|re ?boot|re ?set|re ?fresh|refresher|refreshing)(?: (?:yourself|you|your (?:ears|hearing|mic|microphone)|the (?:mic|microphone)|mango|the caddy|listening))*|turn (?:yourself )?off and on(?: again)?|hidup semula)${END}$`);
// NHR: these, and the ways the engine writes "restart", are also said between players, so they count only right after the name or an answer
const WAKE = new RegExp(`^${POLITE}(?:wake(?: up)?|start (?:again|over|afresh)|listen (?:to me|properly|better|carefully|again)|start listening(?: again)?|(?:you are|you re|why are you|why aren t you) (?:not |even )*(?:listening|hearing me)(?: (?:to me|properly))*|(?:you (?:can t|don t|didn t)|can t you) hear me|(?:are you )?deaf|bangun|mula semula|dengar (?:betul betul|baik baik))${END}$`);
const NEARLY = /^(?:(?:we|you|he|they|the|we ll|his|this|be|de) ?starts?(?: yourself)?|(?:be|we re|the) fresh(?:man)?|refresh(?:ed|es|ment)|(?:start|destart) yourself|(?:wait|wipe|wake) (?:up|out)|restarted|the boot|rebuke|start attain|(?:\w+ )?refresh\w*(?: \w{1,4})?|(?:a|if|the|be|we re) fresh(?:er|man)?|way up|weight cup)$/;
export const wantsRestart = (text: string, near: boolean): boolean => {
  const t = once(tidy(text));
  return RESTART.test(t) || ((near || /\b(?:mango|caddy)\b/.test(t)) && (WAKE.test(t) || NEARLY.test(t)));
};

// NHR: "stop stop stop" is "stop"
const once = (t: string) => t.split(" ").filter((w, i, a) => w !== a[i - 1]).join(" ");

// NHR: the control in a phrase, if the phrase is nothing else; loose ones only when a talk is going on
export function controlIn(text: string, talking: boolean): Control | null {
  const t = once(tidy(text));
  if (!t || t.split(" ").length > 9) return null;
  return [...WORDS, ...(talking ? LOOSE : [])].find(([, re]) => re.test(t))?.[0] ?? null;
}

// NHR: while the caddy speaks: what the golfer cut in with, read from the written words. The caddy's own words are in there too, so words it is saying itself do not count
const CUT: ["stop" | "wait", string[]][] = [
  ["stop", ["stop", "stopp", "stopped", "stops", "enough", "quiet", "hush", "silence", "cancel", "shut up", "never mind", "nevermind", "be quiet", "berhenti", "cukup", "diam"]],
  ["wait", ["pause", "paused", "pauses", "wait", "hold on", "hang on", "tunggu", "sekejap"]],
];
export function cutIn(heard: string, line: string): "stop" | "wait" | null {
  const own = ` ${tidy(line)} `, t = ` ${tidy(heard)} `;
  // NHR: "don't stop" is not "stop"
  if (/ (don t|do not|never|didn t|not) (stop|wait|pause) /.test(t)) return null;
  for (const [k, words] of CUT) if (words.some((w) => t.includes(` ${w} `) && !own.includes(` ${w} `))) return k;
  return null;
}

// NHR: the first sentence of an answer; a number such as 4.5 does not end it
export const inShort = (text: string): string => text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
