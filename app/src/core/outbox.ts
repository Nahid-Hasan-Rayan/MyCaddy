// NHR - Nahid Hasan Rayan
// outbox.ts: the only route from the app to the golfer; rules gate, quiet, talk level, number guard
import { effectiveMode, guard, isAllowed, numbersIn, type MessageType, type Mode } from "../engine";
import type { Clock, Speaker } from "../ports";

// NHR: context type
export interface Context {
  mode: Mode;
  handicapRound: boolean;
  organiserLock: boolean;
  distanceAllowed: boolean;
  quiet: boolean;
  talk: "full" | "brief" | "silent" | "inactive";
  insights: boolean;
  paceAlerts: boolean;
  speak: boolean;
  lang: "en" | "ms";
}

// NHR: message type
export interface Message {
  type: MessageType;
  text: string;
  facts: number[];
  names?: string[];
  asked?: boolean;
  why?: string[];
}

// NHR: result type
export type Result = "sent" | "held" | "blocked" | "guarded";
// NHR: log line type
export interface LogLine {
  ts: number;
  type: MessageType;
  mode: string;
  result: Result;
  why: string;
}
// NHR: line type
export interface Line {
  ts: number;
  who: "caddy" | "me" | "system";
  text: string;
  type: string;
}

const NEVER_HELD: MessageType[] = ["safety_alert", "scoring"];
const INSIGHTS: MessageType[] = ["tee_insight", "twin_insight", "strategy"];

// NHR: running totals for the whole round, saved with it, so the rules receipt survives a restart and a long round
export interface RoundTally {
  roundId: string;
  sent: number;
  blocked: number;
  held: number;
  guarded: number;
  blockedTypes: string[];
  modes: string[];
}
// NHR: totals at the start of a round
export const newTally = (roundId: string): RoundTally => ({ roundId, sent: 0, blocked: 0, held: 0, guarded: 0, blockedTypes: [], modes: [] });

const add = (list: string[], x: string) => (list.includes(x) ? list : [...list, x].sort());

// NHR: decide, record, then speak; screens never speak on their own
export class Outbox {
  log: LogLine[] = [];
  transcript: Line[] = [];
  // NHR: while a voice conversation answers, it speaks the reply itself so nothing is said twice
  mute = false;
  held: Message[] = [];
  lastWhy: string[] = [];
  tally: RoundTally | null = null;
  onTally: ((t: RoundTally) => void) | null = null;
  // NHR: told after each line or decision, so only what shows them redraws
  onChange: (() => void) | null = null;

  constructor(private speaker: Speaker, private clock: Clock) {}

  private note(m: Message, mode: string, result: Result, why: string) {
    this.log.unshift({ ts: this.clock.now(), type: m.type, mode, result, why });
    this.log.length = Math.min(this.log.length, 60);
    this.onChange?.();
    if (!this.tally) return;
    const t = this.tally;
    this.tally = { ...t, [result]: t[result] + 1, modes: add(t.modes, mode), blockedTypes: result === "blocked" ? add(t.blockedTypes, m.type) : t.blockedTypes };
    this.onTally?.(this.tally);
  }

  say(who: Line["who"], text: string, type: string) {
    this.transcript.push({ ts: this.clock.now(), who, text, type });
    if (this.transcript.length > 200) this.transcript.shift();
    this.onChange?.();
  }

  // NHR: returns what happened so the caller can show a decline or the why
  send(m: Message, c: Context): Result {
    const mode = effectiveMode(c.mode, c.handicapRound, c.organiserLock);
    const label = mode === "competition" && !c.distanceAllowed ? "competition_banned" : mode;
    if (!isAllowed(m.type, mode, { distanceAllowed: c.distanceAllowed }, { requested: !!m.asked })) {
      this.note(m, label, "blocked", `rules matrix: ${m.type} not allowed in ${label}`);
      return "blocked";
    }
    const g = guard(m.text, [...m.facts, ...(m.names ?? []).flatMap(numbersIn)], 0.5);
    if (!g.ok) {
      this.note(m, label, "guarded", `invented numbers ${g.invented.join(", ")}`);
      return "guarded";
    }
    const always = NEVER_HELD.includes(m.type);
    const off = (INSIGHTS.includes(m.type) && !c.insights && !m.asked) || (m.type === "pace" && !c.paceAlerts);
    const silent = (c.quiet || c.talk === "silent") && !m.asked && !always;
    if (off || silent) {
      this.held.push(m);
      this.note(m, label, "held", off ? "category switched off" : c.quiet ? "golfer asked for quiet" : "talk level: only when asked");
      return "held";
    }
    this.note(m, label, "sent", "allowed; numbers checked");
    this.say("caddy", m.text, m.type);
    if (m.why) this.lastWhy = m.why;
    if (c.speak && !this.mute) this.speaker.say(m.text, c.lang);
    return "sent";
  }
}
