// NHR - Nahid Hasan Rayan
// voiceSettings.ts: every setting that can be changed by speaking, from words to one checked change
import { THEMES, type Settings } from "./settings";

// NHR: one spoken change: how to apply it and what to say
export interface SpokenSetting {
  patch(s: Settings): Partial<Settings>;
  say: [string, string];
  // NHR: demo data is loaded, not just switched, so the app handles it apart
  demoData?: boolean;
}

const ON = /\b(on|enable|start|hidupkan|buka)\b/;
const OFF = /\b(off|disable|stop|no|matikan|tutup)\b/;
const onOff = (t: string): boolean | null => (OFF.test(t) ? false : ON.test(t) ? true : null);
const word = (v: boolean): [string, string] => (v ? ["on", "dihidupkan"] : ["off", "dimatikan"]);

type Switch = [RegExp, string, string, (s: Settings, v: boolean) => Partial<Settings>];
const SWITCHES: Switch[] = [
  [/\b(hands ?free|bebas tangan)\b/, "Hands-free", "Bebas tangan", (s, v) => ({ voice: { ...s.voice, handsFree: v } })],
  [/\b(always listen\w*|stay on|always on)\b/, "Always listening", "Sentiasa mendengar", (s, v) => ({ voice: { ...s.voice, stayOn: v } })],
  [/\b(battery saver|saver mode|jimat bateri)\b/, "Battery saver", "Jimat bateri", (_s, v) => ({ saver: v })],
  [/\b(pre ?shot|routine( cue)?)\b/, "The pre-shot cue", "Isyarat rutin", (_s, v) => ({ routine: v })],
  [/\b(calls?|messages?|phone|notifications?) (notes?|noting|log|alerts?)\b|\bnote (down )?(my |the )?(calls?|messages?)\b|\bnotifications?\b|\bnota panggilan\b/, "Call and message notes", "Nota panggilan dan mesej", (_s, v) => ({ notices: v })],
  [/\b(pace( of play)?( reminders?| alerts?)?)\b/, "Pace reminders", "Peringatan rentak", (s, v) => ({ alerts: { ...s.alerts, pace: v } })],
  [/\b(insights?)\b/, "Insights", "Pandangan", (s, v) => ({ alerts: { ...s.alerts, insights: v } })],
  [/\b((thunder|siren|storm)( and siren)? (listening|alerts?|warnings?|watch)|(listen\w*) for (thunder|sirens?|storms?))\b/, "Listening for thunder and sirens", "Mendengar guruh dan siren", (s, v) => ({ alerts: { ...s.alerts, sky: v } })],
  [/\b((water|drink\w*|hydration) (reminders?|alerts?)|remind\w* me to drink|peringatan (air|minum))\b/, "Water reminders", "Peringatan minum", (s, v) => ({ alerts: { ...s.alerts, water: v } })],
  [/\b(monkeys?|wildlife|kera)\b/, "The monkey reminder", "Peringatan kera", (s, v) => ({ alerts: { ...s.alerts, wildlife: v } })],
  [/\b(demo walk|jalan demo)\b/, "The demo walk", "Jalan demo", (_s, v) => ({ demoGps: v })],
  [/\b(memory|remembering|ingatan)\b/, "Memory", "Ingatan", (_s, v) => ({ memory: v })],
  [/\b(voice|speaking|speech|suara)\b/, "My voice", "Suara saya", (_s, v) => ({ speak: v })],
];

const THEME_WORDS: Record<string, (typeof THEMES)[number]> = { fairway: "fairway", clubhouse: "clubhouse", monsoon: "monsoon", aurora: "aurora", night: "aurora", bungaraya: "bungaraya", hibiscus: "bungaraya", "bunga raya": "bungaraya", contrast: "contrast" };

// NHR: the setting asked for, or null; t is already tidy
export function spokenSetting(t: string, tees: string[], number: (t: string) => number | null): SpokenSetting | null {
  if (/\bdemo data\b|\bdata demo\b/.test(t)) {
    const v = onOff(t);
    return v === null ? null : { patch: () => ({ demoData: v }), say: [`Demo data ${word(v)[0]}.`, `Data demo ${word(v)[1]}.`], demoData: v };
  }
  for (const [re, en, ms, make] of SWITCHES) {
    if (!re.test(t)) continue;
    const v = onOff(t);
    if (v !== null) return { patch: (s) => make(s, v), say: [`${en} ${word(v)[0]}.`, `${ms} ${word(v)[1]}.`] };
  }
  if (/\b(use|in|switch to|change to|tukar ke|guna)\b.*\b(metres?|meters?|meter)\b/.test(t)) return { patch: () => ({ units: "m" }), say: ["Distances in metres.", "Jarak dalam meter."] };
  if (/\b(use|in|switch to|change to|tukar ke|guna)\b.*\b(yards?|ela)\b/.test(t)) return { patch: () => ({ units: "yd" }), say: ["Distances in yards.", "Jarak dalam ela."] };
  // NHR: English first, because "bahasa Inggeris" holds the word for language too; alone, the name of the language is enough
  if (/\b(speak|talk|switch|change|use|go back|back|cakap|tukar|guna|dalam|balik|kembali|spik)\b.*\b(english|inggeris|inggris|inggelis|ingris)\b|^(?:in )?(?:english|bahasa inggeris|inggeris)(?: please)?$/.test(t)) return { patch: () => ({ lang: "en" }), say: ["Okay, English it is.", "Okay, English it is."] };
  if (/\b(speak|talk|switch|change|use|go back|back|cakap|tukar|guna|dalam|balik|kembali)\b.*\b(malay|malaysian|bahasa|melayu|malays|my lay)\b|^(?:in )?(?:malay|melayu|bahasa|bahasa melayu)(?: please)?$/.test(t)) return { patch: () => ({ lang: "ms" }), say: ["Baik, saya cakap Bahasa Melayu.", "Baik, saya cakap Bahasa Melayu."] };
  if (/\b(speak|talk|switch|change|use|cakap|tukar|guna)\b.*\b(mandarin|chinese|cina|tamil|bengali|bangla|hindi|arabic|japanese)\b/.test(t)) return { patch: () => ({}), say: ["I speak English and Malay for now.", "Buat masa ini saya cakap Bahasa Melayu dan Inggeris."] };
  if (/\b(text|letters|font|tulisan)\b/.test(t)) {
    const v = /\b(largest|larger|biggest|bigger|paling besar)\b/.test(t) ? 1.3 : /\b(large|big|besar)\b/.test(t) ? 1.15 : /\b(normal|small\w*|biasa|kecil)\b/.test(t) ? 1 : null;
    if (v !== null) return { patch: () => ({ textScale: v }), say: ["Text size changed.", "Saiz tulisan ditukar."] };
  }
  const h = t.match(/\bhandicap\b.*\b(?:to|is|ke|ialah)\b (.+)$/);
  if (h) {
    const n = number(h[1]!);
    if (n !== null && n <= 54) return { patch: () => ({ handicapIndex: n }), say: [`Handicap index ${n}.`, `Indeks handicap ${n}.`] };
  }
  if (/\b(look|theme|colou?rs?|tema|warna)\b/.test(t)) {
    const k = Object.keys(THEME_WORDS).find((w) => t.includes(w));
    if (k) return { patch: () => ({ theme: THEME_WORDS[k]! }), say: THEME_WORDS[k] === "aurora" ? ["How about this look?", "Bagaimana dengan tema ini?"] : [`${k[0]!.toUpperCase()}${k.slice(1)} look.`, `Tema ${k}.`] };
    if (/\b(next|change|another|tukar|lain)\b/.test(t)) return { patch: (s) => ({ theme: THEMES[(THEMES.indexOf(s.theme) + 1) % THEMES.length]! }), say: ["How about this look?", "Bagaimana dengan tema ini?"] };
  }
  const tee = tees.find((x) => new RegExp(`\\b(play|use|from|guna)\\b.*\\b${x.toLowerCase()}\\b tees?\\b`).test(t));
  if (tee) return { patch: () => ({ tee }), say: [`The ${tee} tees, from your next round.`, `Tee ${tee}, mulai pusingan seterusnya.`] };
  if (/^(?:i will call you|call yourself|your name is|change your name(?: to)?|nama awak)(?: \p{L}{2,20})?$/u.test(t)) return { patch: () => ({}), say: ["My name stays the same, so I always know when you call me.", "Nama saya tetap sama, supaya saya sentiasa tahu bila anda panggil."] };
  return null;
}
