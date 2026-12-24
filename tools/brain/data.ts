// NHR - Nahid Hasan Rayan
// data.ts: turns the knowledge and request lists into labelled training sentences
import { KNOWLEDGE } from "../../app/src/brain/knowledge";
import { MORE } from "./more";
import { REQUESTS } from "./requests";
import CHAT from "./chat.json";
import OFF from "./offtopic.json";

// NHR: one labelled sentence
export interface Example {
  text: string;
  label: string;
}

// NHR: every sentence a pattern with {a|b|} choices stands for, up to a limit spread evenly over them
export function expand(pattern: string, max = 60): string[] {
  const parts = pattern.split(/\{([^}]*)\}/);
  const choices = parts.map((p, i) => (i % 2 ? p.split("|") : [p]));
  const total = choices.reduce((n, c) => n * c.length, 1);
  const out = new Set<string>();
  const step = Math.max(1, total / max);
  for (let k = 0; k < total; k += step) {
    let n = Math.floor(k);
    out.add(choices.map((c) => { const v = c[n % c.length]!; n = Math.floor(n / c.length); return v; }).join("").replace(/\s+/g, " ").trim());
  }
  return [...out].filter(Boolean);
}

const TERM = ["what is X", "what is a X", "what does X mean", "explain X", "explain X to me", "define X", "tell me about X", "what is the meaning of X", "X", "can you explain X", "what do they mean by X", "how does X work", "i do not understand X"];

// NHR: all examples, with a weight so that long lists do not drown short ones
export function examples(): Example[] {
  const out: Example[] = [];
  for (const line of KNOWLEDGE.trim().split("\n")) {
    const [id, , terms, asks] = line.split("|") as [string, string, string, string];
    for (const t of terms.split(";").filter(Boolean)) for (const f of TERM) out.push({ text: f.replace("X", t), label: `k:${id}` });
    for (const q of asks.split(";").filter(Boolean)) out.push({ text: q, label: `k:${id}` });
  }
  for (const line of MORE.trim().split("\n")) {
    const [id, asks] = line.split("|") as [string, string];
    for (const q of asks.split(";").filter(Boolean)) out.push({ text: q, label: `k:${id}` });
  }
  for (const [id, ps] of Object.entries(REQUESTS)) for (const p of ps.split(";")) for (const t of expand(p)) out.push({ text: t, label: id === "none" ? "none" : `r:${id}` });
  // NHR: what people ask an assistant that has nothing to do with golf, from the CLINC150 study (CC BY 3.0)
  for (const [id, l] of Object.entries(CHAT)) for (const q of l) out.push({ text: q, label: `b:${id}` });
  for (const q of OFF) out.push({ text: q, label: "none" });
  return out;
}
