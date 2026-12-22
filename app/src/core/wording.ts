// NHR - Nahid Hasan Rayan
// wording.ts: optional online wording; off by default, never in Competition, every number checked again on the phone
import { ProxyRes, type ProxyReq } from "../../../contracts/src/proxy";
import { guard } from "../engine";

// NHR: net port; the only way the app makes an HTTP request
export interface Net {
  post(url: string, body: unknown, timeoutMs: number): Promise<unknown>;
  // NHR: used only for the forecast and the encyclopedia, when online answers are on
  get?(url: string, timeoutMs: number): Promise<unknown>;
}

// NHR: wording result type; local means the phone's own phrase bank was used
export interface Worded {
  text: string;
  source: "model" | "fixed" | "cache" | "local";
}

// NHR: word options type
export interface WordOptions {
  enabled: boolean;
  url: string;
  mode: "learn" | "relax" | "play" | "practice" | "competition";
  lang: "en" | "ms";
  facts: ProxyReq["facts"];
  local: string;
  timeoutMs?: number;
}

// NHR: numbers the online wording may contain
function allowed(f: ProxyReq["facts"]): number[] {
  const out = [f.distance, f.plusMinus].filter((n): n is number => n !== undefined);
  for (const m of (f.club ?? "").match(/\d+/g) ?? []) out.push(Number(m));
  return out;
}

// NHR: ask the proxy for wording, or keep the phone's phrase; any doubt keeps the phone's phrase
export async function word(net: Net, o: WordOptions): Promise<Worded> {
  const local: Worded = { text: o.local, source: "local" };
  if (!o.enabled || o.mode === "competition" || !o.url.startsWith("https://")) return local;
  try {
    const raw = await net.post(o.url, { facts: o.facts, lang: o.lang, mode: o.mode }, o.timeoutMs ?? 2500);
    const r = ProxyRes.safeParse(raw);
    if (!r.success || !guard(r.data.text, allowed(o.facts)).ok) return local;
    return r.data;
  } catch {
    return local;
  }
}
