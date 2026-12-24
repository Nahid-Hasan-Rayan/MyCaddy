// NHR - Nahid Hasan Rayan
// think.ts: turns the model's guess into something useful: an answer, a request for the app, a question back, or "I haven't learned that"
import type { Command } from "../core/dialog";
import { KNOWLEDGE } from "./knowledge";
import { Understanding, type Guess, type SavedModel } from "./model";

// NHR: how sure the caddy must be: answer above the first, ask "did you mean" above the second, otherwise say it does not know
export const SURE = { score: 0.6, margin: 0.08, cover: 0.3, clear: 0.9 };
// NHR: maybe
export const MAYBE = { score: 0.52, cover: 0.3 };

// NHR: words of the game and of this app; without one of them a half-sure guess is not worth asking about
export const GOLFY = /\b(golf\w*|clubs?|iron|irons|woods?|driver|drives?|driving|hybrids?|wedges?|putt\w*|putters?|chips?|chipp\w*|pitch\w*|swing\w*|hit|hitting|hits|shots?|strok\w*|scor\w*|holes?|tees?|teed|teeing|greens?|fairways?|rough|bunkers?|sand|traps?|water|lake|pond|river|penalt\w*|drop\w*|reliefs?|balls?|flag\w*|pins?|stakes?|par|pars|birdie\w*|bog\w*|eagles?|albatross|handicaps?|index|rounds?|courses?|cadd\w*|kedi|bag|carry|roll|rolls|slic\w*|hook\w*|draw|fade|shank\w*|topp\w*|duff\w*|thin|fat|grip|stance|aim\w*|alignment|backswing|downswing|tempo|distances?|yard\w*|metres?|meters?|far|further|farther|wind\w*|rain\w*|storm\w*|heat|hot|lightning|thunder|siren|practi[cs]\w*|range|lessons?|coach|drills?|warm up|warmup|routine|nerv\w*|focus|pressure|confiden\w*|tournaments?|competitions?|match|stableford|skins|nassau|scramble|foursomes|buggy|buggies|cart|path|divots?|rakes?|raking|mark|marker|marshal|lay up|layup|lie|lies|unplayable|provisional|bounds|ob|dogleg|links|loft|bounce|shafts?|gloves?|shoes?|spikes?|dress|wear|monkeys?|macaques?|snakes?|cobra|python|bees?|hornets?|wasps?|ants?|scorpions?|animals?|dogs?|birds?|sting|stung|trees?|branch\w*|roots?|leaf|leaves|grass|bermuda|opponent|partner|gps|laser|rangefinder|watch|earbuds|headphones|app|mode|battery|voice|slow play|pace|group|play|played|playing|player|players|rules?|allowed|committee|mulligan|gimme|concede|yips|fried egg|slope|break|breaks|reads?|uphill|downhill|save|card|card|scorecard|weather|forecast|sunset|dark)\b/i;

// NHR: what to do with a guess
export type Decision = { kind: "sure"; id: string } | { kind: "maybe"; ids: string[] } | { kind: "unknown" };

// NHR: decide from the best few guesses; close calls are asked back rather than guessed
export function decide(all: Guess[]): Decision {
  // NHR: an emergency needs a clear match, so "who designed this clubhouse" never opens the emergency screen; plain words such as "collapsed" are caught before this
  const g = all.filter((x) => (x.id !== "r:emergency" && x.id !== "r:unwell") || x.score >= 0.72);
  const a = g[0];
  if (!a || a.id === "none") return { kind: "unknown" };
  const next = g[1]?.rank ?? 0;
  if (a.score >= SURE.clear || (a.score >= SURE.score && a.rank - next >= SURE.margin && a.cover >= SURE.cover)) return { kind: "sure", id: a.id };
  const ids = g.filter((x) => x.id !== "none" && x.score >= MAYBE.score && a.rank - x.rank < 0.15 && x.cover >= MAYBE.cover).slice(0, 2).map((x) => x.id);
  return ids.length ? { kind: "maybe", ids } : { kind: "unknown" };
}

// NHR: rule, manners, term, score, app and life may be said in any mode; the others are advice and stay silent in Competition
export type Topic = "rule" | "manners" | "term" | "score" | "app" | "life" | "swing" | "plan" | "gear" | "mind";
// NHR: one thing the caddy knows
export interface Entry {
  id: string;
  topic: Topic;
  ask: string;
  answer: string;
}

// NHR: knowledge by id
export const ENTRIES: Record<string, Entry> = Object.fromEntries(
  KNOWLEDGE.trim().split("\n").map((line) => {
    const [id, topic, terms, asks, answer] = line.split("|") as [string, Topic, string, string, string];
    const term = topic === "term" || topic === "score" ? terms.split(";")[0] : "";
    return [id, { id, topic, ask: term ? `what ${term} ${/s$/.test(term) && !/ss$/.test(term) ? "mean" : "means"}` : asks.split(";")[0]!, answer }];
  }),
);

// NHR: advice, as the Rules of Golf see it
export const isAdvice = (t: Topic) => t === "swing" || t === "plan" || t === "gear" || t === "mind";

// NHR: requests the model can recognise, with the short wording shown when the caddy asks "did you mean"
export const ASKS: Record<string, { say: string; command: Command }> = {
  distance: { say: "how far", command: { do: "distance" } },
  club: { say: "what club", command: { do: "club" } },
  hazards: { say: "any hazards", command: { do: "hazards" } },
  layup: { say: "where to lay up", command: { do: "layup" } },
  why: { say: "why that club", command: { do: "why" } },
  next_hole: { say: "next hole", command: { do: "hole", step: 1 } },
  prev_hole: { say: "previous hole", command: { do: "hole", step: -1 } },
  tally: { say: "my score so far", command: { do: "tally" } },
  where: { say: "about this hole", command: { do: "where" } },
  holes_left: { say: "how many holes are left", command: { do: "holesLeft" } },
  my_club: { say: "how far I hit a club", command: { do: "myClub" } },
  best_club: { say: "my steadiest club", command: { do: "bestClub" } },
  my_handicap: { say: "my handicap", command: { do: "myHandicap" } },
  lesson: { say: "what to work on", command: { do: "lesson" } },
  weather_now: { say: "the weather", command: { do: "weather", when: "now" } },
  weather_tomorrow: { say: "tomorrow's weather", command: { do: "weather", when: "tomorrow" } },
  sunset: { say: "when it gets dark", command: { do: "weather", when: "sunset" } },
  scorecard: { say: "show the scorecard", command: { do: "go", tab: "play", view: "scorecard" } },
  bag: { say: "show my bag", command: { do: "go", tab: "improve", view: "bag" } },
  practice_view: { say: "open practice", command: { do: "go", tab: "improve", view: "practice" } },
  plan_view: { say: "plan a shot", command: { do: "go", tab: "improve", view: "plan" } },
  group: { say: "a group round", command: { do: "open", what: "group" } },
  start_round: { say: "start a round", command: { do: "startRound", holes: 18, start: 1, handicapRound: false, others: [] } },
  end_round: { say: "end the round", command: { do: "endRound" } },
  log_shot: { say: "log a shot", command: { do: "logShot" } },
  ball_here: { say: "my ball is here", command: { do: "ballHere" } },
  quiet: { say: "be quiet", command: { do: "quiet" } },
  resume: { say: "talk again", command: { do: "resume" } },
  slower: { say: "speak slower", command: { do: "speech", rate: "slower" } },
  faster: { say: "speak faster", command: { do: "speech", rate: "faster" } },
  repeat: { say: "say that again", command: { do: "repeat" } },
  help: { say: "what I can do", command: { do: "help" } },
  memory: { say: "what I remember", command: { do: "open", what: "memory" } },
  to_learn: { say: "what I have not learned", command: { do: "toLearn" } },
  found_answer: { say: "teach me an answer", command: { do: "foundAnswer" } },
  wrong: { say: "that was wrong", command: { do: "wrong" } },
  emergency: { say: "emergency help", command: { do: "safety", event: "emergency" } },
  unwell: { say: "you feel unwell", command: { do: "safety", event: "unwell" } },
};

// NHR: everyday talk the model can recognise in many wordings; each is answered as if the plain question had been asked
export const CHATS: Record<string, string> = {
  human: "are you real", age: "how old are you", hobbies: "what are your hobbies", pets: "do you have a pet", home: "where are you from", boss: "who is your boss", maker: "who made you", name: "what is your name", my_name: "what is my name", joke: "tell me a joke", coin: "flip a coin",
  meaning: "what is the meaning of life", help: "what can you do", date: "what day is it", how: "how are you", bye: "goodbye", volume: "louder", phone: "call my mom", rename: "call yourself bob", language: "speak in french",
};

// NHR: the words used to offer a meaning back to the golfer
export const offer = (id: string): string => (id.startsWith("b:") ? CHATS[id.slice(2)]! : id.startsWith("k:") ? ENTRIES[id.slice(2)]!.ask : ASKS[id.slice(2)]!.say);

let model: Understanding | null = null;
// NHR: the model is built once, at the first question
export function brain(): Understanding {
  return (model ??= new Understanding(require("./model.json") as SavedModel));
}

// NHR: get the model ready a little at a time, leaving room for the screen between steps
export async function warm(): Promise<void> {
  while (!brain().build(6)) await new Promise((r) => setTimeout(r, 12));
}

// NHR: what a sentence most likely means
export const think = (text: string): Decision => {
  // NHR: "define" and "meaning of" are about life only when life is mentioned
  const g = brain().guess(text, 4).filter((x) => x.id !== "b:meaning" || /\b(life|exist\w*|universe|everything|living)\b/i.test(text)), d = decide(g);
  // NHR: chat is answered when it is the best match, but never offered as "did you mean"
  if (d.kind === "maybe") { const ids = d.ids.filter((x) => !x.startsWith("b:")); if (g[0]!.id.startsWith("b:") && !GOLFY.test(text) && g[0]!.score >= 0.62) return { kind: "sure", id: g[0]!.id }; if (!ids.length) return { kind: "unknown" }; if (GOLFY.test(text)) return { kind: "maybe", ids }; }
  if (d.kind === "unknown" || GOLFY.test(text)) return d;
  return d.kind === "sure" && (g[0]!.score >= 0.8 || g[0]!.cover >= 0.6) ? d : { kind: "unknown" };
};
