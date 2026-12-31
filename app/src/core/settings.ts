// NHR - Nahid Hasan Rayan
// settings.ts: the golfer's settings, validated on every load so a bad record never crashes the app
import { MOST, Reminder } from "./reminders";
import { z } from "zod";

// NHR: clubs
export const CLUBS = ["Driver", "3-wood", "Hybrid", "5-iron", "6-iron", "7-iron", "8-iron", "9-iron", "PW", "SW"] as const;
// NHR: club type
export type Club = (typeof CLUBS)[number];
// NHR: default stated
export const DEFAULT_STATED: Record<Club, number> = { Driver: 205, "3-wood": 185, Hybrid: 170, "5-iron": 158, "6-iron": 148, "7-iron": 138, "8-iron": 128, "9-iron": 117, PW: 104, SW: 82 };

// NHR: themes
export const THEMES = ["fairway", "clubhouse", "monsoon", "bungaraya", "aurora", "contrast"] as const;
// NHR: theme name type
export type ThemeName = (typeof THEMES)[number];

// NHR: the caddy's name; fixed, because the app's ears are trained on the sound of "Hey Mango" (docs/evidence/wake.md)
export const CADDY_NAME = "Mango";

// NHR: one schema; defaults fill anything missing from an older record
export const Settings = z.object({
  onboarded: z.boolean().default(false),
  // NHR: whatever an older record says, the name is the same for everyone
  caddyName: z.string().catch(CADDY_NAME).default(CADDY_NAME).transform((): string => CADDY_NAME),
  // NHR: what the golfer calls it on screen; the word that wakes it stays the same
  caddyAlias: z.string().max(16).catch("").default(""),
  lang: z.enum(["en", "ms"]).default("en"),
  caddieLang: z.enum(["en", "ms"]).default("ms"),
  talk: z.enum(["auto", "full", "brief", "silent"]).default("auto"),
  speak: z.boolean().default(true),
  mode: z.enum(["play", "learn", "relax", "practice", "competition"]).default("play"),
  pace: z.enum(["relaxed", "standard", "brisk"]).default("standard"),
  alerts: z.object({ pace: z.boolean().default(true), insights: z.boolean().default(true), wildlife: z.boolean().default(true), sky: z.boolean().default(true), water: z.boolean().default(true), rain: z.boolean().default(true) }).prefault({}),
  units: z.enum(["m", "yd"]).default("m"),
  tee: z.string().min(1).max(16).default("white"),
  handicapIndex: z.number().min(-10).max(54).default(18),
  // NHR: which hand the golfer plays with; it turns the names of shots around
  hand: z.enum(["right", "left"]).default("right"),
  theme: z.enum(THEMES).default("fairway"),
  textScale: z.number().min(1).max(1.4).default(1),
  saver: z.boolean().default(false),
  // NHR: a dark screen with one number while nobody touches the phone
  restScreen: z.boolean().default(true),
  routine: z.boolean().default(true),
  demoGps: z.boolean().default(false),
  // NHR: sample golfer for demos; stored apart from the golfer's own data and never mixed with it
  demoData: z.boolean().default(false),
  // NHR: voice: stay on after one tap until switched off, keep listening after each answer, hands-free with the caddy's name, speaking speed, voice ID, and the caddy's own calm voice
  voice: z.object({ conversation: z.boolean().default(true), stayOn: z.boolean().default(true), handsFree: z.boolean().default(false), wakeAsked: z.boolean().default(false), heardAs: z.array(z.string().max(40)).max(8).catch([]).default([]), rate: z.number().min(0.6).max(1.4).default(1), voiceId: z.boolean().default(false) }).prefault({}),
  // NHR: demo walk: where movement comes from, and how many real metres reach the green (0 is real size)
  walk: z.enum(["steps", "gps", "slider"]).default("steps"),
  walkSpace: z.number().min(0).max(500).default(12),
  distanceAllowed: z.boolean().default(true),
  // NHR: optional online wording, off by default; never used in Competition
  onlineWording: z.boolean().default(false),
  // NHR: forecast, look-ups and open conversation from the internet; weather is the course forecast alone, for which only the course's place is sent; about also sends likes and goals, never a name
  online: z.object({ answers: z.boolean().default(false), about: z.boolean().default(false), weather: z.boolean().default(false) }).prefault({}),
  // NHR: ask how the golfer feels before and after a round; off until agreed to, and never asked during play
  checkins: z.boolean().default(false),
  // NHR: keep what the golfer tells the caddy, encrypted on this phone
  memory: z.boolean().default(true),
  // NHR: reminders, timers and alarms still to come
  reminders: z.array(Reminder).max(MOST).catch([]).default([]),
  // NHR: note who called or wrote during a round; off until the golfer turns it on and allows it on the phone
  notices: z.boolean().default(false),
  stated: z.record(z.string(), z.number().min(30).max(350)).default(DEFAULT_STATED),
  consent: z.object({ core: z.boolean().default(false), lobby: z.boolean().default(false), at: z.number().nullable().default(null) }).prefault({}),
  // NHR: which terms and privacy notice versions the golfer accepted, and when; null means never
  legal: z.object({ terms: z.string().nullable().default(null), privacy: z.string().nullable().default(null), at: z.number().nullable().default(null) }).prefault({}),
  identity: z.object({ real: z.string().max(24).default(""), alias: z.string().max(24).default(""), useAlias: z.boolean().default(true), team: z.string().max(30).default("") }).prefault({}),
});
// NHR: settings type
export type Settings = z.infer<typeof Settings>;

// NHR: parse whatever is stored; anything invalid falls back to defaults instead of crashing
export function readSettings(raw: unknown): Settings {
  const r = Settings.safeParse(raw ?? {});
  return r.success ? r.data : Settings.parse({});
}

// NHR: the name other people see; an empty choice is never replaced by the other name
export function shownName(s: Settings): string {
  return (s.identity.useAlias ? s.identity.alias : s.identity.real).trim() || "You";
}

// NHR: the caddy's name on screen: the golfer's own choice, or Mango
export const caddyLabel = (s: Pick<Settings, "caddyAlias">): string => s.caddyAlias.trim() || CADDY_NAME;

// NHR: the name a group sees; "You" means something else on another golfer's phone
export const groupName = (s: Settings): string => (shownName(s) === "You" ? "Golfer" : shownName(s));

// NHR: metres or yards for display only; everything is stored in metres
export function show(m: number, units: Settings["units"]): number {
  return Math.round(units === "yd" ? m * 1.0936 : m);
}
