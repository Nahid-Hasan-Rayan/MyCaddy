// NHR - Nahid Hasan Rayan
// word.ts: rewords caddy facts into one sentence; refuses Competition, checks every number, falls back to fixed wording
import { createHash } from "node:crypto";
import { ProxyReq, type ProxyRes } from "../../../contracts/src/proxy";
import { guard } from "../../../engine/src/guard";

// NHR: word deps type
export interface WordDeps {
  apiKey: string | undefined;
  model: string | undefined;
  call: typeof fetch;
  now(): number;
  dailyBudget?: number;
  timeoutMs?: number;
}

// NHR: what the handler answers with
export interface Answer {
  status: number;
  body: ProxyRes | { error: string };
}

type Facts = ProxyReq["facts"];

const CACHE_MAX = 500;
const MAX_CHARS = 240;

// NHR: fixed wording, used whenever the model is off, over budget, slow, or invents a number
export function fixed(f: Facts, lang: "en" | "ms"): string {
  const pm = f.plusMinus !== undefined ? (lang === "ms" ? `, lebih kurang ${f.plusMinus}` : `, give or take ${f.plusMinus}`) : "";
  const d = f.distance !== undefined ? `${f.distance}${lang === "ms" ? " meter" : " metres"}${pm}.` : "";
  const gps = f.poorGps ? (lang === "ms" ? " Isyarat GPS lemah." : " GPS is weak.") : "";
  if (f.kind === "club_advice") return `${d}${f.club ? (lang === "ms" ? ` Cuba ${f.club}.` : ` Try the ${f.club}.`) : ""}${gps}`.trim();
  if (f.kind === "hazard_warning") return `${lang === "ms" ? "Awas bahaya." : "Hazard ahead."} ${d}${gps}`.trim();
  return `${f.club ? (lang === "ms" ? `Kayu paling terbukti anda: ${f.club}.` : `Your most proven club here: ${f.club}.`) : ""} ${d}`.trim();
}

// NHR: numbers the wording may use: the facts and any digits in the club name
export function allowedNumbers(f: Facts): number[] {
  const out: number[] = [];
  if (f.distance !== undefined) out.push(f.distance);
  if (f.plusMinus !== undefined) out.push(f.plusMinus);
  for (const m of (f.club ?? "").match(/\d+/g) ?? []) out.push(Number(m));
  return out;
}

// NHR: the request sent to the model holds only the allowlisted facts, never names, places or scores
export function prompt(r: ProxyReq): { system: string; user: string } {
  const lang = r.lang === "ms" ? "Malay" : "English";
  return {
    system: `You word golf caddy messages. Write one short sentence in ${lang}, under 25 words. Use only the numbers in the facts, written as digits. Do not add advice, numbers, slopes, wind or reasons that are not in the facts.`,
    user: JSON.stringify(r.facts),
  };
}

// NHR: word service; one instance per server process, so budget and cache are per instance
export class WordService {
  private cache = new Map<string, string>();
  private day = "";
  private used = 0;

  constructor(private d: WordDeps) {}

  private key(r: ProxyReq) {
    return createHash("sha256").update(JSON.stringify([r.facts, r.lang, r.mode])).digest("hex");
  }

  private spend(): boolean {
    const today = new Date(this.d.now()).toISOString().slice(0, 10);
    if (today !== this.day) (this.day = today), (this.used = 0);
    if (this.used >= (this.d.dailyBudget ?? 40)) return false;
    this.used++;
    return true;
  }

  async handle(raw: unknown): Promise<Answer> {
    const parsed = ProxyReq.safeParse(raw);
    // NHR: Competition is not in the request schema, so a Competition request is refused here as well as on the phone
    if (!parsed.success) return { status: 400, body: { error: "bad request" } };
    const r = parsed.data;
    const k = this.key(r);
    const hit = this.cache.get(k);
    if (hit) return { status: 200, body: { text: hit, source: "cache" } };
    const fallback: Answer = { status: 200, body: { text: fixed(r.facts, r.lang), source: "fixed" } };
    if (!this.d.apiKey || !this.d.model || !this.spend()) return fallback;
    const text = await this.ask(r);
    if (!text || text.length > MAX_CHARS || !guard(text, allowedNumbers(r.facts)).ok) return fallback;
    if (this.cache.size >= CACHE_MAX) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(k, text);
    return { status: 200, body: { text, source: "model" } };
  }

  private async ask(r: ProxyReq): Promise<string | null> {
    const p = prompt(r);
    try {
      const res = await this.d.call("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { authorization: `Bearer ${this.d.apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: this.d.model,
          max_tokens: 80,
          temperature: 0.4,
          // NHR: ask providers not to keep or train on the request
          provider: { data_collection: "deny" },
          messages: [{ role: "system", content: p.system }, { role: "user", content: p.user }],
        }),
        signal: AbortSignal.timeout(this.d.timeoutMs ?? 4000),
      });
      if (!res.ok) return null;
      const j = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
      const c = j.choices?.[0]?.message?.content;
      return typeof c === "string" ? c.replace(/\s+/g, " ").trim() : null;
    } catch {
      return null;
    }
  }
}
