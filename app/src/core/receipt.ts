// NHR - Nahid Hasan Rayan
// receipt.ts: a rules receipt, a plain record of what the caddy said and held back, to show a Committee
import type { LogLine, RoundTally } from "./outbox";

// NHR: what the receipt needs to know about the round
export interface ReceiptInfo {
  course: string;
  startedAt: number;
  mode: string;
  distanceAllowed: boolean;
  version: string;
  now: number;
}

// NHR: counts behind the receipt, kept apart so they can be tested
export interface ReceiptCounts {
  sent: number;
  blocked: number;
  held: number;
  guarded: number;
  blockedTypes: string[];
  modes: string[];
}

// NHR: count the gate decisions made since the round started
export function receiptCounts(log: LogLine[], since: number): ReceiptCounts {
  const lines = log.filter((l) => l.ts >= since);
  const n = (r: LogLine["result"]) => lines.filter((l) => l.result === r).length;
  return {
    sent: n("sent"),
    blocked: n("blocked"),
    held: n("held"),
    guarded: n("guarded"),
    blockedTypes: [...new Set(lines.filter((l) => l.result === "blocked").map((l) => l.type))].sort(),
    modes: [...new Set(lines.map((l) => l.mode))].sort(),
  };
}

// NHR: the receipt as text; it states only what the log shows and says plainly what it cannot prove
export function rulesReceipt(log: LogLine[], info: ReceiptInfo, tally?: RoundTally | null): string {
  const c: ReceiptCounts = tally ?? receiptCounts(log, info.startedAt);
  const fmt = (t: number) => new Date(t).toISOString().replace("T", " ").slice(0, 16) + " UTC";
  const setting = info.mode === "competition" ? (info.distanceAllowed ? "Competition: distance only (Rule 4.3a)" : "Competition: scoring only (distance devices banned by Local Rule)") : `${info.mode}: not set to Competition`;
  return [
    "MyCaddy rules receipt",
    `Course: ${info.course}`,
    `Round started: ${fmt(info.startedAt)}`,
    `Receipt made: ${fmt(info.now)}`,
    `Setting now: ${setting}`,
    `Modes seen in the log: ${c.modes.join(", ") || "none"}`,
    "",
    `Messages given: ${c.sent}`,
    `Held back by the rules gate: ${c.blocked}${c.blockedTypes.length ? ` (${c.blockedTypes.join(", ")})` : ""}`,
    `Held for quiet or talk level: ${c.held}`,
    `Stopped for an unchecked number: ${c.guarded}`,
    "",
    "Never available in any mode: slope or elevation, \"plays like\" distances, wind measurement, heart rate or any body data.",
    tally
      ? "These are totals for the whole round, kept by the app on this phone. It is a record, not a certification."
      : "This receipt comes from the app's own log on this phone, which keeps the latest 60 decisions since the app was opened. It is a record, not a certification.",
    `MyCaddy ${info.version}, by Nahid Hasan Rayan (NHR)`,
  ].join("\n");
}
