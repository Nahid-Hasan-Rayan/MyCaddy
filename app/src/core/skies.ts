// NHR - Nahid Hasan Rayan
// skies.ts: reads a forecast for a golfer: what the next hours bring, one warning at a time, and the hour strip on the weather page
import { heatBand, heatIndexC, type HeatBand } from "../engine";
import type { Forecast } from "./online";

type Lang = "en" | "ms";
// NHR: pictures for the sky
export type SkyPic = "sun" | "cloudsun" | "cloud" | "fog" | "rain" | "storm";
// NHR: what a warning is about, most serious first
export type WarnKind = "storm" | "rain" | "wind";

// NHR: rain counts as likely from this chance, and wind as strong from this many kilometres an hour (proposals)
export const RAIN_LIKELY = 60;
export const STRONG_WIND = 30;
// NHR: how far ahead rain is worth a word, and how long until the same thing may be said again
const AHEAD_H = 3;
export const AGAIN_MS = 75 * 60_000;

const isStorm = (c: number) => c >= 95;
const isWet = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || isStorm(c);

// NHR: the picture for a weather code
export const pic = (c: number): SkyPic => (isStorm(c) ? "storm" : isWet(c) ? "rain" : c === 45 || c === 48 ? "fog" : c === 3 ? "cloud" : c === 2 ? "cloudsun" : "sun");

// NHR: one hour on the strip
export interface Hour {
  h: number;
  pic: SkyPic;
  rain: number | null;
  feels: number | null;
}
// NHR: the next hours, starting with this one
export function hours(f: Forecast): Hour[] {
  return f.hourly.time.map((t, i) => ({ h: Number(t.split("T")[1]?.split(":")[0]), pic: pic(f.hourly.weather_code[i] ?? 0), rain: f.hourly.precipitation_probability[i] ?? null, feels: f.hourly.apparent_temperature?.[i] ?? null })).filter((x) => Number.isFinite(x.h));
}

// NHR: what the forecast means for a round
export interface Outlook {
  temp: number;
  feels: number;
  band: HeatBand;
  wind: number;
  pic: SkyPic;
  // NHR: hours from now until rain or a storm is likely, 0 for now, null when not in the next hours
  rainIn: number | null;
  stormIn: number | null;
  chance: number;
}
export function outlook(f: Forecast): Outlook {
  const c = f.current, h = f.hourly;
  const first = (test: (i: number) => boolean) => { const i = h.weather_code.findIndex((_, k) => k > 0 && k <= AHEAD_H && test(k)); return i < 0 ? null : i; };
  const chance = (i: number) => h.precipitation_probability[i] ?? 0;
  return {
    temp: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature), band: heatBand(heatIndexC(c.temperature_2m, c.relative_humidity_2m)), wind: Math.round(c.wind_speed_10m), pic: pic(c.weather_code),
    rainIn: isWet(c.weather_code) ? 0 : first((i) => chance(i) >= RAIN_LIKELY), stormIn: isStorm(c.weather_code) ? 0 : first((i) => isStorm(h.weather_code[i]!) && chance(i) >= 40),
    chance: Math.round(Math.max(0, ...h.precipitation_probability.slice(0, AHEAD_H + 1).map((x) => x ?? 0))),
  };
}

// NHR: when each kind was last said
export type Told = Partial<Record<WarnKind, number>>;

// NHR: hours in words, so "1 hours" is never said
const soon = (n: number, ms: boolean) => (n <= 1 ? (ms ? "dalam sejam" : "within the hour") : ms ? `dalam kira-kira ${n} jam` : `in about ${n} hours`);

// NHR: the one warning worth giving now, or null. A forecast is always called one: the sky and the club's siren come first
export function warnNow(o: Outlook, told: Told, now: number, lang: Lang): { kind: WarnKind; text: string; facts: number[]; told: Told } | null {
  const ms = lang === "ms", may = (k: WarnKind) => now - (told[k] ?? -Infinity) >= AGAIN_MS;
  const give = (kind: WarnKind, text: string, facts: number[]) => ({ kind, text, facts, told: { ...told, [kind]: now, ...(kind === "storm" ? { rain: now } : {}) } });
  if (o.stormIn !== null && may("storm")) {
    const n = o.stormIn;
    return give("storm", n === 0
      ? ms ? "Ramalan menunjukkan ribut petir sekarang. Masuk ke tempat selamat jika nampak kilat atau dengar guruh." : "The forecast shows thunderstorms now. Go inside if you see lightning or hear thunder."
      : ms ? `Ribut petir dijangka ${soon(n, true)}. Rancang supaya dekat dengan rumah kelab.` : `Thunderstorms are likely ${soon(n, false)}. Plan to be near the clubhouse by then.`, n > 1 ? [n] : []);
  }
  if (o.rainIn !== null && may("rain")) {
    const n = o.rainIn;
    return give("rain", n === 0
      ? ms ? "Ramalan menunjukkan hujan sekarang. Pastikan pemegang kayu dan sarung tangan kering." : "The forecast shows rain now. Keep your grips and your glove dry."
      : ms ? `Hujan dijangka ${soon(n, true)}. Sediakan payung dan kain kering.` : `Rain is likely ${soon(n, false)}. Have your umbrella and a dry towel ready.`, n > 1 ? [n] : []);
  }
  if (o.wind >= STRONG_WIND && may("wind")) return give("wind", ms ? `Angin kuat dalam ramalan, ${o.wind} kilometer sejam. Jaga keseimbangan anda.` : `Strong wind in the forecast, ${o.wind} kilometres an hour. Keep your balance, and hold on to your hat.`, [o.wind]);
  return null;
}

// NHR: one line for the card on the start page and the hole page
export function headline(o: Outlook, lang: Lang): string {
  const ms = lang === "ms";
  if (o.stormIn !== null) return o.stormIn === 0 ? (ms ? "Ribut petir sekarang" : "Thunderstorms now") : ms ? `Ribut ${soon(o.stormIn, true)}` : `Storms ${soon(o.stormIn, false)}`;
  if (o.rainIn !== null) return o.rainIn === 0 ? (ms ? "Hujan sekarang" : "Rain now") : ms ? `Hujan ${soon(o.rainIn, true)}` : `Rain ${soon(o.rainIn, false)}`;
  if (o.band === "danger" || o.band === "extreme_danger") return ms ? "Panas berbahaya" : "Dangerous heat";
  if (o.band === "extreme_caution") return ms ? "Sangat panas, minum selalu" : "Very hot, drink often";
  if (o.wind >= STRONG_WIND) return ms ? "Angin kuat" : "Strong wind";
  return ms ? "Cuaca baik untuk bermain" : "Good to play";
}

// NHR: a made-up afternoon in Kuala Lumpur for the demo: hot now, rain in two hours and a storm in three; the screen always says that it is simulated
export function sampleForecast(now: number): Forecast {
  const d = new Date(now), h0 = d.getHours(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return {
    at: now,
    current: { temperature_2m: 33, apparent_temperature: 40, relative_humidity_2m: 66, weather_code: 2, wind_speed_10m: 9, wind_direction_10m: 225 },
    hourly: { time: Array.from({ length: 6 }, (_, i) => `${day}T${String((h0 + i) % 24).padStart(2, "0")}:00`), precipitation_probability: [10, 25, 65, 80, 75, 40], weather_code: [2, 3, 61, 95, 63, 3], apparent_temperature: [40, 41, 36, 31, 30, 30] },
    daily: { weather_code: [95, 80], temperature_2m_max: [34, 33], temperature_2m_min: [25, 24], precipitation_probability_max: [80, 60], sunset: [`${day}T19:16`, `${day}T19:16`] },
  };
}
