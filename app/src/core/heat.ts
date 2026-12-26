// NHR - Nahid Hasan Rayan
// heat.ts: when to remind the golfer to drink, from the forecast for the course and how hot it feels
import { heatBand, heatIndexC, type HeatBand } from "../engine";
import type { Forecast } from "./online";

type Lang = "en" | "ms";
// NHR: the heat as it is known: from the forecast, from the values the golfer set, or only from the time of day
export interface Heat {
  from: "forecast" | "golfer" | "clock";
  band: HeatBand;
  temp?: number;
  feels?: number;
  // NHR: the hottest hour still to come, when it is clearly hotter than now
  peak?: { feels: number; hour: number };
}

// NHR: this much hotter counts as rising (proposal)
export const RISE_C = 2;
// NHR: minutes between drinks. US worker safety advice (NIOSH, OSHA) is a cup every 15 to 20 minutes in the heat; the milder steps are proposals
export const DRINK_MIN: Record<HeatBand, number | null> = { normal: null, caution: 30, extreme_caution: 20, danger: 15, extreme_danger: 15 };
const ORDER: HeatBand[] = ["normal", "caution", "extreme_caution", "danger", "extreme_danger"];
// NHR: without any reading, these hours are taken as hot in Kuala Lumpur (proposal)
const HOT_FROM = 11, HOT_TO = 17;

// NHR: the best that is known about the heat now
export function heatNow(f: Forecast | null, set: { temp: number; rh: number }, hour: number): Heat {
  if (f) {
    const c = f.current, feels = Math.round(c.apparent_temperature);
    let peak: Heat["peak"];
    (f.hourly.apparent_temperature ?? []).forEach((v, i) => {
      const h = Number(f.hourly.time[i]?.split("T")[1]?.split(":")[0]);
      if (v !== null && Number.isFinite(h) && h > hour && Math.round(v) >= feels + RISE_C && (!peak || v > peak.feels)) peak = { feels: Math.round(v), hour: h };
    });
    return { from: "forecast", band: heatBand(heatIndexC(c.temperature_2m, c.relative_humidity_2m)), temp: Math.round(c.temperature_2m), feels, ...(peak ? { peak } : {}) };
  }
  if (set.temp > 0 && set.rh > 0) {
    const hi = heatIndexC(set.temp, set.rh);
    return { from: "golfer", band: heatBand(hi), temp: set.temp, feels: Math.round(hi) };
  }
  return { from: "clock", band: hour >= HOT_FROM && hour < HOT_TO ? "caution" : "normal" };
}

// NHR: what the reminder remembers during a round
export interface Drinks {
  // NHR: when the golfer last drank or was last reminded
  at: number;
  told: { band: HeatBand; feels: number | null } | null;
  n: number;
}
// NHR: a round begins; nobody is thirsty yet
export const freshDrinks = (now: number): Drinks => ({ at: now, told: null, n: 0 });

// NHR: "Bukit Jalil Golf & Country Resort" is said as "Bukit Jalil"
export const shortCourse = (name: string): string => name.replace(/\s+(golf|country|resort|club)\b.*$/i, "") || name;
const clock = (h: number, lang: Lang) => (lang === "ms" ? `pukul ${h > 12 ? h - 12 : h}` : `${h > 12 ? h - 12 : h} ${h >= 12 ? "pm" : "am"}`);
const LINES = ["Time for some water. A few good sips.", "Water break. Don't wait until you're thirsty.", "A quick drink before the next shot.", "Drink a little now, and stand in the shade if you can."];
const LINES_MS = ["Masa untuk minum air.", "Minum dahulu, jangan tunggu haus.", "Minum sedikit sebelum pukulan seterusnya.", "Minum air dan cari tempat teduh."];

// NHR: what to say now, if anything: once when it is hot or getting hotter, then a drink every so often
export function onHeat(d: Drinks, h: Heat, now: number, course: string, lang: Lang): { state: Drinks; say: string | null; facts: number[] } {
  const ms = lang === "ms", every = DRINK_MIN[h.band], place = shortCourse(course);
  if (every === null) return { state: d, say: null, facts: [] };
  const up = !d.told || ORDER.indexOf(h.band) > ORDER.indexOf(d.told.band) || (h.feels !== undefined && d.told.feels !== null && h.feels >= d.told.feels + RISE_C);
  const danger = ORDER.indexOf(h.band) >= 3;
  if (up && h.feels !== undefined) {
    const rising = !!d.told, facts = [h.temp!, h.feels, every, ...(h.peak ? [h.peak.feels, h.peak.hour > 12 ? h.peak.hour - 12 : h.peak.hour] : [])];
    const where = h.from === "forecast" ? (ms ? `Ramalan untuk ${place}: ` : `The forecast for ${place} says `) : ms ? "Dengan nilai yang anda beri: " : "By the values you set, it's ";
    const text = ms
      ? `${rising ? "Semakin panas. " : ""}${where}${h.temp} darjah, terasa seperti ${h.feels}${h.peak ? `, naik ke ${h.peak.feels} ${clock(h.peak.hour, lang)}` : ""}. Minum air selalu. Saya ingatkan setiap ${every} minit.${danger ? " Berehat di tempat teduh antara pukulan." : ""}`
      : `${rising ? "It's getting hotter. " : ""}${where}${h.temp} degrees, feels like ${h.feels}${h.peak ? `, climbing to ${h.peak.feels} by ${clock(h.peak.hour, lang)}` : ""}. Drink often. I'll remind you every ${every} minutes.${danger ? " Stay in the shade between shots, and stop if you feel dizzy." : ""}`;
    return { state: { at: now, told: { band: h.band, feels: h.feels }, n: d.n }, say: text, facts };
  }
  const told = d.told ?? { band: h.band, feels: null };
  if (now - d.at < every * 60_000) return { state: d.told ? d : { ...d, told }, say: null, facts: [] };
  const line = (ms ? LINES_MS : LINES)[d.n % LINES.length]!;
  return { state: { at: now, told, n: d.n + 1 }, say: line, facts: [] };
}

// NHR: the golfer has just had a drink
export const drank = (d: Drinks, now: number): Drinks => ({ ...d, at: now });
