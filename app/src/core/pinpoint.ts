// NHR - Nahid Hasan Rayan
// pinpoint.ts: when a fresh, precise position is good enough, and when the phone's position has gone quiet and must be asked again
import { averagedGpsSigma } from "../engine";

// NHR: readings that are enough, the longest wait, and the shortest look (proposals)
export const ENOUGH = 8;
export const LONGEST_MS = 12_000;
const GIVE_UP_MS = 25_000;
// NHR: no reading for this long means that the phone has gone quiet; standing still it reports every 4 seconds
export const QUIET_MS = 13_000;

// NHR: what the button and the map show while fresh readings are being taken
export interface Pin {
  n: number;
  // NHR: how far off the GPS part may be, in metres, or null before the first reading
  within: number | null;
  state: "looking" | "done" | "none";
}

// NHR: how things stand after some readings; radius is the phone's own accuracy figure
export function pinState(n: number, radius: number | null, intervalS: number, tookMs: number): Pin {
  const within = n && radius !== null ? averagedGpsSigma(radius, n, intervalS) : null;
  const state = n >= ENOUGH || (n > 0 && tookMs >= LONGEST_MS) ? "done" : tookMs >= GIVE_UP_MS ? "none" : "looking";
  return { n, within, state };
}

// NHR: whether to ask the phone for its position again; each try that brings nothing waits longer, so a phone in a cellar is not worn out
export const goneQuiet = (sinceMs: number, tries: number): boolean => sinceMs > QUIET_MS * Math.min(8, 2 ** tries);
