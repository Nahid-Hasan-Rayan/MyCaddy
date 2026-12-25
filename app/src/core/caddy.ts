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

// NHR: "what club?" by distance alone, for a hole with no map to weigh aims on
export function clubAdvice(reading: Reading, models: ClubModel[], s: Settings, chosen?: string): Message | null {
  const m = models.find((x) => x.club === chosen) ?? pickClub(models, reading.pin);
  if (!m) return null;
  const u = s.units;
  const d = show(reading.pin, u);
  const g = show(reading.giveOrTake, u);
  const water = reading.hazards.find((h) => h.hazard.type === "water" && h.p >= 0.01);
  const why = [
    `To the pin: ${d} ${u}, give or take ${g} (GPS ${reading.gps.toFixed(1)} m from ${reading.fixes} fixes worth ${reading.effective.toFixed(1)} independent readings, map ${reading.map} m).`,
    `Your ${m.club}: ${show(m.mean, u)} ${u} average, length spread ${show(m.sd, u)}, side spread ${show(m.across, u)}, from ${m.count} shots (${m.quality}). You said ${show(m.stated, u)}.`,
    water ? `Water: ${r(water.p * 100)}% chance with this club (${band(shownRisk(water.p))}).` : "No water in range with this club.",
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
  return two ? two : why.slice(0, 2).map(plain).join(" ");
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
