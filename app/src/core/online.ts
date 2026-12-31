// NHR - Nahid Hasan Rayan
// online.ts: forecast, encyclopedia and open answers from the internet; off by default, the least possible is sent, every reply is checked
import { z } from "zod";
import { chatProblem, numbersIn, redact } from "../engine";
import { ChatRes, type ChatReq } from "../../../contracts/src/chat";
import type { Net } from "./wording";

type Lang = "en" | "ms";
const TIMEOUT = 6000;
const num = z.number().finite();

// NHR: the parts of a forecast the caddy uses; anything else in the reply is dropped
const Forecast = z.object({
  current: z.object({ temperature_2m: num, apparent_temperature: num, relative_humidity_2m: num, weather_code: num, wind_speed_10m: num, wind_direction_10m: num }),
  hourly: z.object({ time: z.array(z.string()), precipitation_probability: z.array(num.nullable()), weather_code: z.array(num), apparent_temperature: z.array(num.nullable()).optional() }),
  daily: z.object({ weather_code: z.array(num), temperature_2m_max: z.array(num), temperature_2m_min: z.array(num), precipitation_probability_max: z.array(num.nullable()), sunset: z.array(z.string()) }),
});
// NHR: forecast type, with the time it was fetched
export type Forecast = z.infer<typeof Forecast> & { at: number };

// NHR: a forecast is asked for once in this long at most
export const FORECAST_MS = 15 * 60_000;

// NHR: the forecast address; the course's own position is used, so the golfer's position is never sent
export function forecastUrl(course: { lat: number; lng: number }): string {
  const q = [
    `latitude=${course.lat.toFixed(2)}`, `longitude=${course.lng.toFixed(2)}`,
    "current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m",
    "hourly=precipitation_probability,weather_code,apparent_temperature", "forecast_hours=6",
    "daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset", "forecast_days=2", "timezone=auto",
  ];
  return `https://api.open-meteo.com/v1/forecast?${q.join("&")}`;
}

// NHR: fetch and check a forecast; null when it cannot be had or does not look right
export async function fetchForecast(net: Net, course: { lat: number; lng: number }, now: number): Promise<Forecast | null> {
  if (!net.get) return null;
  try {
    const r = Forecast.safeParse(await net.get(forecastUrl(course), TIMEOUT));
    return r.success ? { ...r.data, at: now } : null;
  } catch {
    return null;
  }
}

const SKY: [number[], string, string][] = [
  [[0, 1], "clear", "cerah"], [[2], "partly cloudy", "separa berawan"], [[3], "cloudy", "mendung"], [[45, 48], "foggy", "berkabus"],
  [[51, 53, 55, 56, 57], "drizzling", "renyai"], [[61, 80], "light rain", "hujan ringan"], [[63, 81, 66], "rain", "hujan"], [[65, 67, 82], "heavy rain", "hujan lebat"], [[95, 96, 97, 99], "thunderstorms", "ribut petir"],
];
const sky = (code: number, lang: Lang) => {
  const s = SKY.find(([c]) => c.includes(code));
  return s ? s[lang === "ms" ? 2 : 1] : lang === "ms" ? "berubah-ubah" : "mixed";
};
const COMPASS = [["north", "utara"], ["north-east", "timur laut"], ["east", "timur"], ["south-east", "tenggara"], ["south", "selatan"], ["south-west", "barat daya"], ["west", "barat"], ["north-west", "barat laut"]] as const;
const storm = (c: number) => c >= 95;

// NHR: whether storms are in the forecast now or in the next hours
export const stormAhead = (f: Forecast | null): boolean => !!f && (storm(f.current.weather_code) || f.hourly.weather_code.slice(0, 4).some(storm));

// NHR: the part of the weather a question is about
export type WeatherPart = "heat" | "wind" | "rain";

// NHR: the forecast in words, always called a forecast, with every number listed so the number guard can check it
export function forecastText(f: Forecast, when: "now" | "tomorrow" | "sunset", lang: Lang, about?: WeatherPart): { text: string; facts: number[] } {
  const ms = lang === "ms";
  const r = Math.round;
  const warn = ms ? " Ribut ada dalam ramalan. Saya tidak dapat mengesan kilat, jadi ikut siren kelab." : " Storms are in the forecast. I can't detect lightning, so follow the club siren.";
  if (when === "sunset") {
    const [h, m] = (f.daily.sunset[0] ?? "").split("T")[1]?.split(":").map(Number) ?? [];
    if (h === undefined || m === undefined) return { text: ms ? "Saya tiada waktu matahari terbenam." : "I don't have the sunset time.", facts: [] };
    const hm = `${h}:${String(m).padStart(2, "0")}`;
    return { text: ms ? `Matahari terbenam pukul ${hm}.` : `Sunset is at ${hm}.`, facts: numbersIn(hm) };
  }
  if (when === "tomorrow") {
    const hi = r(f.daily.temperature_2m_max[1] ?? NaN), lo = r(f.daily.temperature_2m_min[1] ?? NaN), rain = r(f.daily.precipitation_probability_max[1] ?? NaN), code = f.daily.weather_code[1];
    if (![hi, lo, rain].every(Number.isFinite) || code === undefined) return { text: ms ? "Saya tiada ramalan esok." : "I don't have tomorrow's forecast.", facts: [] };
    return { text: (ms ? `Ramalan esok: ${sky(code, lang)}, ${lo} hingga ${hi} darjah, ${rain} peratus kemungkinan hujan.` : `Tomorrow's forecast: ${sky(code, lang)}, ${lo} to ${hi} degrees, ${rain} percent chance of rain.`) + (storm(code) ? warn : ""), facts: [hi, lo, rain] };
  }
  const c = f.current;
  const t = r(c.temperature_2m), feels = r(c.apparent_temperature), w = r(c.wind_speed_10m);
  const dir = COMPASS[r(c.wind_direction_10m / 45) % 8]![ms ? 1 : 0];
  const next = f.hourly.precipitation_probability.slice(0, 4).filter((x): x is number => x !== null);
  const rain = next.length ? r(Math.max(...next)) : null;
  const stormy = stormAhead(f);
  // NHR: a breath of wind is said in words; "1 kilometres an hour" helps nobody
  const calm = w <= 2;
  const windy = calm ? (ms ? "Hampir tiada angin." : "Almost no wind.") : ms ? `Angin ${w} kilometer sejam dari ${dir}.` : `Wind ${w} kilometres an hour from the ${dir}.`;
  const wet = rain === null ? "" : ms ? ` ${rain} peratus kemungkinan hujan dalam beberapa jam lagi.` : ` ${rain} percent chance of rain in the next few hours.`;
  const now = sky(c.weather_code, lang);
  if (about === "heat") return { text: (ms ? `Ramalan kata ${t} darjah, terasa seperti ${feels}.` : `The forecast says ${t} degrees, feels like ${feels}.`) + (stormy ? warn : ""), facts: [t, feels] };
  if (about === "wind") return { text: (ms ? "Ini ramalan: " : "By the forecast: ") + windy.toLowerCase() + (stormy ? warn : ""), facts: calm ? [] : [w] };
  if (about === "rain") return { text: (ms ? `Ramalan kata ${now} sekarang.` : `The forecast says ${now} right now.`) + wet + (stormy ? warn : ""), facts: rain === null ? [] : [rain] };
  const text = ms
    ? `Ramalan padang: ${sky(c.weather_code, lang)}, ${t} darjah, terasa seperti ${feels}. ${windy}${wet}`
    : `The forecast for the course: ${sky(c.weather_code, lang)}, ${t} degrees, feels like ${feels}. ${windy}${wet}`;
  return { text: text + (stormy ? warn : ""), facts: [t, feels, ...(calm ? [] : [w]), ...(rain !== null ? [rain] : [])] };
}

const Found = z.object({ pages: z.array(z.object({ key: z.string(), title: z.string() })) });
const Summary = z.object({ title: z.string(), extract: z.string().min(1), type: z.string().optional() });

// NHR: the first sentences of a text, up to a length that is comfortable to listen to
export function firstSentences(text: string, max = 300): string {
  const flat = text.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  let out = "";
  for (const s of flat.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [flat]) {
    if (out && (out + s).length > max) break;
    out += s;
  }
  return out.length > max ? `${out.slice(0, max).replace(/\s\S*$/, "")}...` : out.trim();
}

const COMMON = new Set("a an the is are was were be do does did has have had i you he she it we they me my your of in on at to for from by with and or not no who what when where which why how can could should would will tell about look up search google please ask asked know there this that siapa apa bila mana yang itu ini di ke dan".split(" "));

// NHR: true when the page found is about what was asked: most of the telling words must be in it, or a misheard question gets a page about nothing
export function onTopic(query: string, page: string): boolean {
  const words = (t: string) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean);
  const want = [...new Set(words(query).filter((w) => !COMMON.has(w)))];
  const has = words(page);
  const found = want.filter((w) => has.some((h) => h === w || (w.length >= 5 && h.startsWith(w.slice(0, 5)))));
  return want.length > 0 && found.length / want.length >= 0.6;
}

// NHR: look something up in the free encyclopedia; only the search words are sent
export async function lookUp(net: Net, query: string, lang: Lang, names: string[]): Promise<{ title: string; text: string } | null> {
  const q = redact(query, names).slice(0, 80);
  if (!net.get || q.replace(/\[removed\]|a friend/g, "").trim().length < 2) return null;
  const host = `https://${lang === "ms" ? "ms" : "en"}.wikipedia.org`;
  try {
    const f = Found.safeParse(await net.get(`${host}/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=1`, TIMEOUT));
    const page = f.success ? f.data.pages[0] : undefined;
    if (!page) return null;
    const s = Summary.safeParse(await net.get(`${host}/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`, TIMEOUT));
    if (!s.success || s.data.type === "disambiguation" || !onTopic(q, `${s.data.title} ${s.data.extract}`)) return null;
    return { title: s.data.title, text: firstSentences(s.data.extract) };
  } catch {
    return null;
  }
}

// NHR: what an open question needs
export interface ChatOptions {
  url: string;
  mode: "learn" | "relax" | "play" | "practice" | "competition";
  lang: Lang;
  text: string;
  history: { who: "me" | "caddy"; text: string }[];
  about: string[];
  names: string[];
}

// NHR: the request that leaves the phone for an open question: cleaned words only, never a name, position or score record
export function chatRequest(o: ChatOptions): ChatReq | null {
  if (o.mode === "competition") return null;
  const clean = (t: string) => redact(t, o.names).slice(0, 300);
  const text = clean(o.text);
  if (!text) return null;
  return { text, lang: o.lang, mode: o.mode, history: o.history.slice(-6).map((h) => ({ who: h.who, text: clean(h.text) })).filter((h) => h.text), about: o.about.slice(0, 6).map((a) => redact(a, o.names).slice(0, 80)) };
}

// NHR: ask the open question; a golf number, a club or storm reassurance in the reply means it is not spoken
export async function askOnline(net: Net, o: ChatOptions): Promise<{ ok: true; text: string } | { ok: false; why: "off" | "failed" | "refused" | "budget" }> {
  const body = chatRequest(o);
  if (!body || !o.url.startsWith("https://")) return { ok: false, why: "off" };
  try {
    const r = ChatRes.safeParse(await net.post(o.url, body, 9000));
    if (!r.success) return { ok: false, why: "failed" };
    if (r.data.source !== "model") return { ok: false, why: r.data.source === "budget" ? "budget" : "refused" };
    return chatProblem(r.data.text) ? { ok: false, why: "refused" } : { ok: true, text: r.data.text };
  } catch {
    return { ok: false, why: "failed" };
  }
}
