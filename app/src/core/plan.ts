// NHR - Nahid Hasan Rayan
// plan.ts: test a tee shot before the round by simulating it many times on the real hole map
import { fromMeters, seeded, simulate, toMeters, type LatLng } from "../engine";
import type { PackHole } from "./course";
import type { ClubModel } from "./twin";

// NHR: where one simulated ball finished
export type Where = "green" | "water" | "bunker" | "ob" | "clear";

// NHR: plan result type
export interface PlanResult {
  shots: number;
  share: Record<Where, number>;
  dots: { at: LatLng; where: Where }[];
  carry: number;
}

type XY = { x: number; y: number };

function inside(pt: XY, poly: XY[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

// NHR: simulate many shots from a spot toward an aim; the engine refuses this during a round (Rule 4.3a)
export function planShot(hole: PackHole, from: LatLng, aim: LatLng, m: Pick<ClubModel, "mean" | "sd" | "across" | "bias">, shots = 1000, seed = 7): PlanResult {
  const a = toMeters(from, aim);
  const n = Math.hypot(a.x, a.y) || 1;
  const dir = { x: a.x / n, y: a.y / n };
  const right = { x: dir.y, y: -dir.x };
  const bearingDeg = (Math.atan2(dir.x, dir.y) * 180) / Math.PI;
  const sim = simulate({ bearingDeg, mean: m.mean, sdLength: m.sd, sdSide: m.across, sideBias: m.bias, aimOffset: 0, wind: null, shots, duringRound: false }, seeded(seed));
  const green = hole.green.map((p) => toMeters(from, p));
  const hz = hole.hazards.map((h) => ({ type: h.type as Where, poly: h.polygon.map((p) => toMeters(from, p)) }));
  const count: Record<Where, number> = { green: 0, water: 0, bunker: 0, ob: 0, clear: 0 };
  const dots: PlanResult["dots"] = [];
  sim.landings.forEach((l, i) => {
    const pt = { x: dir.x * l.along + right.x * l.side, y: dir.y * l.along + right.y * l.side };
    const hit = hz.find((h) => inside(pt, h.poly));
    const where: Where = hit ? hit.type : inside(pt, green) ? "green" : "clear";
    count[where]++;
    if (i < 250) dots.push({ at: fromMeters(from, pt.x, pt.y), where });
  });
  const share = Object.fromEntries(Object.entries(count).map(([k, v]) => [k, v / shots])) as Record<Where, number>;
  return { shots, share, dots, carry: sim.carry };
}
