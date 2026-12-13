// NHR - Nahid Hasan Rayan
// simulate.ts: pre-round shot simulator with forecast wind (Monte Carlo)

import { normal, type Rng } from "./rng";

// NHR: carry loss per m/s of headwind and gain per m/s of tailwind (approximate)
export const HEAD_PER_MS = 0.022;
// NHR: tail per ms
export const TAIL_PER_MS = 0.011;
// NHR: sideways drift as a share of carry per m/s of crosswind (approximate)
export const CROSS_PER_MS = 0.012;

// NHR: wind type
export interface Wind {
  speed: number;
  fromDeg: number;
  source: "forecast";
}

// NHR: sim input type
export interface SimInput {
  bearingDeg: number;
  mean: number;
  sdLength: number;
  sdSide: number;
  sideBias: number;
  aimOffset: number;
  wind: Wind | null;
  shots: number;
  duringRound: boolean;
}

// NHR: landing type
export interface Landing {
  along: number;
  side: number;
}

// NHR: sim result type
export interface SimResult {
  carry: number;
  drift: number;
  head: number;
  cross: number;
  landings: Landing[];
}

// NHR: headwind and crosswind components for a shot bearing; positive cross pushes right
export function windComponents(bearingDeg: number, w: Wind): { head: number; cross: number } {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const rel = toRad(w.fromDeg - bearingDeg);
  return { head: w.speed * Math.cos(rel), cross: -w.speed * Math.sin(rel) };
}

// NHR: expected carry after wind, simulation only
export function windCarry(mean: number, head: number): number {
  return mean * (head >= 0 ? 1 - HEAD_PER_MS * head : 1 - TAIL_PER_MS * head);
}

// NHR: Rule 4.3a: no wind-adjusted numbers during a round, and wind must be a forecast
export function simulate(i: SimInput, rng: Rng): SimResult {
  if (i.duringRound) throw new Error("simulator is for planning before the round");
  if (i.wind && i.wind.source !== "forecast") throw new Error("wind must come from a forecast");
  if (i.shots < 1 || i.shots > 2000) throw new Error("shots out of range");
  if (!(i.mean > 0 && i.sdLength >= 0 && i.sdSide >= 0)) throw new Error("club numbers must be positive");
  if (i.wind && !(i.wind.speed >= 0 && i.wind.speed <= 30)) throw new Error("wind speed out of range");
  const { head, cross } = i.wind ? windComponents(i.bearingDeg, i.wind) : { head: 0, cross: 0 };
  const carry = windCarry(i.mean, head);
  const drift = carry * CROSS_PER_MS * cross;
  const landings: Landing[] = [];
  for (let k = 0; k < i.shots; k++)
    landings.push({ along: carry + normal(rng) * i.sdLength, side: i.aimOffset + i.sideBias + drift + normal(rng) * i.sdSide });
  return { carry, drift, head, cross, landings };
}

// NHR: share of landings that satisfy a test, for example inside a hazard
export function landingShare(landings: Landing[], test: (l: Landing) => boolean): number {
  return landings.length ? landings.filter(test).length / landings.length : 0;
}
