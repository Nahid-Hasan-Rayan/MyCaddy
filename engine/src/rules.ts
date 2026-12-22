// NHR - Nahid Hasan Rayan
// rules.ts: rules matrix (R2) as data, plus the always-banned inputs
export const MODES = ["play", "learn", "relax", "practice", "competition"] as const;
// NHR: mode type
export type Mode = (typeof MODES)[number];

// NHR: message types
export const MESSAGE_TYPES = [
  "distance",
  "hazard_distance",
  "club_advice",
  "hazard_warning",
  "tee_insight",
  "twin_insight",
  "game_plan",
  "debrief",
  "club_chart",
  "strategy",
  "layup",
  "routine",
  "pace",
  "safety_alert",
  "scoring",
  "small_talk",
  "weather",
  "golf_note",
  "open_chat",
] as const;
// NHR: message type type
export type MessageType = (typeof MESSAGE_TYPES)[number];

// NHR: level type
export type Level = "yes" | "request" | "no" | "before_round" | "prior_rounds";
// NHR: column type
export type Column = Mode | "competition_banned";

// NHR: flags type
export interface Flags {
  distanceAllowed: boolean;
}

// NHR: ask type
export interface Ask {
  requested?: boolean;
  madeBeforeRound?: boolean;
  priorRoundsOnly?: boolean;
}

type Row = Record<Column, Level>;

const row = (play: Level, learn: Level, relax: Level, practice: Level, competition: Level, banned: Level): Row => ({
  play,
  learn,
  relax,
  practice,
  competition,
  competition_banned: banned,
});

// NHR: matrix
export const MATRIX: Record<MessageType, Row> = {
  distance: row("yes", "yes", "request", "yes", "yes", "no"),
  hazard_distance: row("yes", "yes", "request", "yes", "yes", "no"),
  club_advice: row("yes", "yes", "request", "yes", "no", "no"),
  hazard_warning: row("yes", "yes", "request", "yes", "no", "no"),
  tee_insight: row("yes", "yes", "no", "yes", "no", "no"),
  twin_insight: row("yes", "yes", "no", "yes", "no", "no"),
  game_plan: row("yes", "yes", "yes", "yes", "before_round", "no"),
  debrief: row("yes", "yes", "yes", "yes", "no", "no"),
  club_chart: row("yes", "yes", "yes", "yes", "prior_rounds", "no"),
  strategy: row("yes", "yes", "request", "yes", "no", "no"),
  layup: row("yes", "yes", "request", "yes", "no", "no"),
  routine: row("yes", "yes", "yes", "yes", "yes", "no"),
  pace: row("yes", "yes", "yes", "yes", "yes", "no"),
  safety_alert: row("yes", "yes", "yes", "yes", "yes", "yes"),
  scoring: row("yes", "yes", "yes", "yes", "yes", "yes"),
  // NHR: talk with no playing information in it: greetings, the time, Rules facts, the golfer's own likes
  small_talk: row("yes", "yes", "yes", "yes", "yes", "yes"),
  // NHR: a published forecast is allowed by Rule 4.3a(2); wind is never measured on the course
  weather: row("yes", "yes", "yes", "yes", "yes", "no"),
  // NHR: the golfer's own golf notes; stricter than the Rules need, so nothing in them can act as advice
  golf_note: row("yes", "yes", "yes", "yes", "no", "no"),
  // NHR: open answers from the internet cannot be checked, so none are given in Competition
  open_chat: row("yes", "yes", "yes", "yes", "no", "no"),
};

// NHR: always on
export const ALWAYS_ON: MessageType[] = ["safety_alert", "scoring", "small_talk"];
// NHR: learn with why
export const LEARN_WITH_WHY: MessageType[] = ["club_advice"];

// NHR: banned inputs
export const BANNED_INPUTS = ["elevation", "slope", "plays_like", "heart_rate", "mental_state"] as const;

// NHR: is banned input
export function isBannedInput(name: string): boolean {
  const n = name.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return (BANNED_INPUTS as readonly string[]).includes(n);
}

// NHR: the mode actually enforced; a handicap round or an organiser lock means competition rules
export function effectiveMode(chosen: Mode, handicapRound: boolean, organiserLock: boolean): Mode {
  return handicapRound || organiserLock ? "competition" : chosen;
}

// NHR: column
export function column(mode: Mode, flags: Flags): Column {
  if (mode === "competition" && !flags.distanceAllowed) return "competition_banned";
  return mode;
}

// NHR: level for
export function levelFor(type: MessageType, mode: Mode, flags: Flags): Level {
  return MATRIX[type][column(mode, flags)];
}

// NHR: is allowed
export function isAllowed(type: MessageType, mode: Mode, flags: Flags, ask: Ask = {}): boolean {
  const level = levelFor(type, mode, flags);
  if (level === "yes") return true;
  if (level === "request") return ask.requested === true;
  if (level === "before_round") return ask.madeBeforeRound === true;
  if (level === "prior_rounds") return ask.priorRoundsOnly === true;
  return false;
}

// NHR: needs why
export function needsWhy(type: MessageType, mode: Mode): boolean {
  return mode === "learn" && LEARN_WITH_WHY.includes(type);
}
