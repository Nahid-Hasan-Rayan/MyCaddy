// NHR - Nahid Hasan Rayan
// caddy.ts: builds the caddy's messages from engine facts, with the "why" behind each one
import { adviseTee, band, seeded, type HoleArms, type Mode } from "../engine";
import { PHRASES, type Lang } from "./phrases";
import type { Message } from "./outbox";
import type { Reading } from "./distance";
import { pickClub, type ClubModel } from "./twin";
import { show, type Settings } from "./settings";

const r = (x: number) => Math.round(x);

// NHR: a risk as it is shown, in whole percent, so "10%" and the word beside it always agree
export const shownRisk = (p: number): number => Math.round(p * 100) / 100;

// NHR: one club weighed for this shot: strokes it is expected to cost from the miss, the water and the sand
export interface Choice {
  model: ClubModel;
  reading: Reading;
  cost: number;
  wet: number;
  sand: number;
}
// NHR: proposals, not measured values: metres of miss worth one stroke, and the cost of water, out of bounds and sand
export const MISS_PER_STROKE = 45;
// NHR: cost of
export const COST_OF = { water: 1.4, ob: 2, bunker: 0.6 } as const;

// NHR: what one club is expected to cost: its average miss from the pin plus each hazard's chance times its price
export function clubCost(m: ClubModel, r: Reading): Choice {
  const miss = Math.sqrt((m.mean - r.pin) ** 2 + m.sd ** 2 + m.across ** 2 + r.giveOrTake ** 2);
  let hazard = 0, wet = 0, sand = 0;
  for (const h of r.hazards) {
    hazard += h.p * COST_OF[h.hazard.type];
    if (h.hazard.type === "bunker") sand += h.p;
    else wet += h.p;
  }
  // NHR: short is the common miss, so a club that does not reach on average costs a little more
  return { model: m, reading: r, cost: miss / MISS_PER_STROKE + hazard + (m.mean < r.pin ? 0.08 : 0), wet: Math.min(1, wet), sand: Math.min(1, sand) };
}

// NHR: the clubs that could play this shot, cheapest first; read gives the hazards for each club from the same spot
export function weighClubs(models: ClubModel[], pin: number, read: (m: ClubModel) => Reading | null): Choice[] {
  const near = [...models].sort((a, b) => Math.abs(a.mean - pin) - Math.abs(b.mean - pin)).slice(0, 4);
  return near.map((m) => { const r = read(m); return r ? clubCost(m, r) : null; }).filter((x): x is Choice => !!x).sort((a, b) => a.cost - b.cost);
}

// NHR: why this club and not the nearest other one, in the golfer's own numbers
function weighed(club: string, choices: Choice[], u: Settings["units"]): string[] {
  const a = choices.find((c) => c.model.club === club);
  const b = choices.find((c) => c.model.club !== club);
  if (!a || !b) return [];
  const say = (c: Choice) => `${c.model.club}: ${show(c.model.mean, u)} ${u} average, ${r(c.wet * 100)}% water or out of bounds, ${r(c.sand * 100)}% sand`;
  return [`Compared ${say(a)}. ${say(b)}. The first costs fewer strokes on average.`];
}

// NHR: "what club?" with the fact chain behind it
export function clubAdvice(reading: Reading, models: ClubModel[], s: Settings, chosen?: string, choices: Choice[] = []): Message | null {
  const m = models.find((x) => x.club === chosen) ?? choices[0]?.model ?? pickClub(models, reading.pin);
  if (!m) return null;
  const u = s.units;
  const d = show(reading.pin, u);
  const g = show(reading.giveOrTake, u);
  const water = reading.hazards.find((h) => h.hazard.type === "water" && h.p >= 0.01);
  const why = [
    `To the pin: ${d} ${u}, give or take ${g} (GPS ${reading.gps.toFixed(1)} m from ${reading.fixes} fixes worth ${reading.effective.toFixed(1)} independent readings, map ${reading.map} m).`,
    `Your ${m.club}: ${show(m.mean, u)} ${u} average, length spread ${show(m.sd, u)}, side spread ${show(m.across, u)}, from ${m.count} shots (${m.quality}). You said ${show(m.stated, u)}.`,
    water ? `Water: ${r(water.p * 100)}% chance with this club (${band(shownRisk(water.p))}).` : "No water in range with this club.",
    ...weighed(m.club, choices, u),
    "No elevation, slope, measured wind or body data used (Rule 4.3a).",
  ];
  return { type: "club_advice", text: PHRASES[s.lang].advice(m.club, d, g, u), facts: [d, g], names: [m.club], asked: true, why };
}

// NHR: distances message
export function distancesMessage(reading: Reading, s: Settings): Message {
  const u = s.units;
  const f = show(reading.front, u);
  const m = show(reading.middle, u);
  const b = show(reading.back, u);
  return { type: "distance", text: PHRASES[s.lang].distances(f, m, b, u), facts: [f, m, b], asked: true };
}

// NHR: lay up to the steadiest short club's full distance
export function layupMessage(reading: Reading, models: ClubModel[], s: Settings): Message | null {
  const short = models.filter((m) => ["PW", "SW", "9-iron"].includes(m.club)).sort((a, b) => a.sd - b.sd)[0];
  if (!short || reading.pin < short.mean + 30) return null;
  const leave = show(short.mean, s.units);
  return { type: "layup", text: PHRASES[s.lang].layup(short.club, leave, s.units), facts: [leave], names: [short.club], asked: true, why: [`Steadiest short club: ${short.club}, spread ${show(short.sd, s.units)}.`, `Lay up about ${show(reading.pin - short.mean, s.units)} ${s.units} from here.`] };
}

// NHR: tee strategy from the learner; seeded per hole and day so it does not flicker
export function teeStrategy(arms: HoleArms | undefined, mode: Mode, allowed: boolean, hole: number, day: number) {
  if (!arms) return null;
  return adviseTee(arms, mode, allowed, seeded(hole * 1000 + day));
}

// NHR: says honestly whether the caddie card shows logged shots or the golfer's estimates
export function cardNote(models: ClubModel[], lang: Lang): string {
  const logged = models.filter((m) => m.count > 0).length;
  const b = PHRASES[lang];
  return logged === 0 ? b.cardStated : logged < models.length ? b.cardMixed : b.cardLogged;
}

// NHR: phrase
export function phrase(lang: Lang) {
  return PHRASES[lang];
}

// NHR: the reason in two short sentences for the ear; the full list with GPS details is on the screen
export function spokenWhy(why: string[]): string {
  const plain = (t: string) => t.replace(/\s*\([^)]*\)/g, "");
  const two = why.find((x) => x.startsWith("Compared"));
  // NHR: the distance was just heard and a chance of 0% says nothing, so both are left out
  return two ? two.replace(/, 0% (water or out of bounds|sand)/g, "") : why.slice(0, 2).map(plain).join(" ");
}

// NHR: raw distances to the nearest hazards; no risk or advice, so it is the same message in Competition
export function hazardsMessage(reading: Reading, s: Settings): Message | null {
  const near = reading.hazards.slice(0, 3);
  if (!near.length) return null;
  const u = s.units;
  const ms = s.lang === "ms";
  const facts: number[] = [];
  const parts = near.map((h) => {
    const a = show(h.near, u);
    const b = show(h.far, u);
    facts.push(a, b);
    const name = h.hazard.type === "water" ? (ms ? "Air" : "Water") : ms ? "Pasir" : "Bunker";
    return ms ? `${name}: ${a} untuk sampai, ${b} untuk melepasi` : `${name}: ${a} to reach, ${b} to carry`;
  });
  return { type: "distance", text: `${parts.join(". ")}.`, facts, asked: true };
}

// NHR: tee clubs with no plays on this hole; Play mode never tests them, so the golfer is told
export const TEE_CLUBS = ["Driver", "3-wood", "Hybrid", "5-iron"];
// NHR: untested tee
export function untestedTee(arms: Record<string, { wins: number; losses: number }> | undefined, bag: string[]): string[] {
  return TEE_CLUBS.filter((c) => bag.includes(c) && !((arms?.[c]?.wins ?? 0) + (arms?.[c]?.losses ?? 0)));
}
