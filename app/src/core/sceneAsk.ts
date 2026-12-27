// NHR - Nahid Hasan Rayan
// sceneAsk.ts: moving through the demo by voice; while it is open, a bare "next" or "back" is enough
import { SCENES } from "./tour";

// NHR: where to go: one on, one back, the end, the start, by itself, held, or a scene by its number, from 0
export type SceneTo = "start" | "auto" | "hold" | "next" | "back" | "end" | number;

const LEAD = "(?:(?:please|ok|okay|and|now|then|so|can you|could you|let s|lets|go|move|take me|show|show me|jump|skip|change|switch|to|on|the) )*";
const TAIL = "(?: (?:please|now|one|scene|seen|scenes|sin|step|slide|page|part|demo|mango|to|on))*";
const NEXT = new RegExp(`^${LEAD}(?:next|text|nest|forward|skip|move on|seterusnya)${TAIL}$`);
const BACK = new RegExp(`^${LEAD}(?:previous|previously|prev|back|before|backwards?|last scene|sebelum(?:nya)?|undur)${TAIL}$`);
const END = /^(?:(?:please|ok|okay|and|now|can you|could you|let s|lets|i want to) )*(?:finish|finished|end|and|stop|close|exit|quit|leave|turn off|tamatkan|henti)(?: (?:the|this|our))? (?:demo|demos|them all|demonstration|demo mode|presentation|tour|show)(?: (?:please|now|mango))*$/;
const START = /^(?:(?:please|ok|okay|now|can you|could you|let s|lets) )*(?:start|begin|run|play|open|launch|mulakan|mula)(?: (?:the|this|our|me|with))* (?:demo|demos|demonstration|demo mode|presentation|tour)(?: (?:please|now|mango))*$/;
const AUTO = /^(?:(?:please|ok|okay|now) )*(?:auto ?play|(?:play|run|show|start)(?: (?:the|this|whole|full|entire|demo|it|all|everything|me))* (?:by itself|on its own|automatically|alone))(?: (?:please|now|demo))*$/;
const HOLD = /^(?:(?:please|ok|okay|now) )*(?:pause|hold|wait|stay)(?: (?:the|this|here|demo|scene|it|on))*$/;
const DONE = /^(?:(?:please|ok|okay|now|mango) )*(?:(?:end|in|and|finish|stop|close)(?: (?:the|this|my))* round|finish(?:ed)?|the end|end(?: it| here)?|(?:i am|i m|im|we are|we re|all) (?:done|finished)|that s (?:it|all))(?: (?:please|now|mango))*$/;
const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
const NTH = new RegExp(`^${LEAD}(?:scene|seen|step|slide)(?: number)? (\\d{1,2}|${NUMBERS.join("|")})(?: (?:please|now))*$`);

// NHR: the wish in the words, or null; the words are already tidy, with the name taken off
export function sceneAsk(t: string, open: boolean): SceneTo | null {
  if (END.test(t)) return "end";
  if (START.test(t)) return "start";
  if (open && HOLD.test(t)) return "hold";
  if (AUTO.test(t) && (open || /\bdemo\b/.test(t))) return "auto";
  // NHR: in the demo, ending the round is ending the demo; the golfer's own round is not touched
  if (open && DONE.test(t)) return "end";
  // NHR: outside the demo "next" and "back" keep their other meanings, so the word "scene" is needed
  if (!open && !/\b(?:scene|scenes)\b/.test(t)) return null;
  if (NEXT.test(t)) return "next";
  if (BACK.test(t)) return "back";
  const m = NTH.exec(t);
  if (!m) return null;
  const n = (Number(m[1]) || NUMBERS.indexOf(m[1]!) + 1) - 1;
  return n >= 0 && n < SCENES.length ? n : null;
}
