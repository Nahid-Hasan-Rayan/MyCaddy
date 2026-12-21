// NHR - Nahid Hasan Rayan
// attention.ts: live behaviour signals for the load score, and the reasons shown to the golfer
import { loadScore, talkLevel, type LoadInput, type TalkLevel } from "../engine";
import type { StoredEvent } from "../ports";

// NHR: how far back each signal looks, in milliseconds
export const IGNORE_WINDOW = 10 * 60_000;
// NHR: pace window
export const PACE_WINDOW = 15 * 60_000;

// NHR: attention input type; only behaviour, never heart rate or anything about the body
export interface AttentionInput {
  now: number;
  ignoredAt: number[];
  quietRequests: number;
  events: StoredEvent[];
  shotTimes: number[];
  gateBlocks: boolean;
}

// NHR: attention type
export interface Attention {
  input: LoadInput;
  score: number | null;
  level: TalkLevel;
  reasons: string[];
}

// NHR: the four signals from what the golfer did, then the engine's score and talk level
export function attention(a: AttentionInput): Attention {
  const ignoredRecent = a.ignoredAt.filter((t) => a.now - t <= IGNORE_WINDOW).length;
  const holes = new Set(a.events.filter((e) => e.kind !== "correction" && a.now - e.ts <= PACE_WINDOW).map((e) => e.hole));
  const recentHoles = holes.size;
  const last = Math.max(0, ...a.shotTimes, ...a.events.map((e) => e.ts));
  const secsSinceStroke = last ? Math.max(0, (a.now - last) / 1000) : 600;
  const input: LoadInput = { ignoredRecent, quietRequests: a.quietRequests, recentHoles, secsSinceStroke, gateBlocksMessages: a.gateBlocks };
  const score = loadScore(input);
  const level = talkLevel(score);
  const reasons: string[] = [];
  if (a.gateBlocks) reasons.push("The rules gate blocks advice in this round, so talk level does not apply.");
  else {
    if (ignoredRecent) reasons.push(`You closed ${ignoredRecent} ${ignoredRecent === 1 ? "answer" : "answers"} quickly in the last 10 minutes.`);
    if (a.quietRequests) reasons.push(`You asked for quiet ${a.quietRequests} ${a.quietRequests === 1 ? "time" : "times"}.`);
    if (recentHoles > 3) reasons.push(`You played ${recentHoles} holes in the last 15 minutes, a quick pace.`);
    if (secsSinceStroke < 90) reasons.push(`Your last shot or score was ${Math.round(secsSinceStroke)} seconds ago.`);
    if (!reasons.length) reasons.push("Nothing suggests you are busy, so the caddy talks in full.");
  }
  return { input, score, level, reasons };
}
