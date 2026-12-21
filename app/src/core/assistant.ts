// NHR - Nahid Hasan Rayan
// assistant.ts: what a spoken or typed request means; answers still go through the rules gate
import { parseScore, type Parsed } from "./voice";
import type { Player } from "./round";

// NHR: intent type; score keeps the parse so it can be read back before saving
export type Intent =
  | { kind: "club" }
  | { kind: "distance" }
  | { kind: "why" }
  | { kind: "layup" }
  | { kind: "hazards" }
  | { kind: "quiet" }
  | { kind: "resume" }
  | { kind: "next" }
  | { kind: "previous" }
  | { kind: "help" }
  | { kind: "score"; parsed: Extract<Parsed, { ok: true }> }
  | { kind: "unknown"; heard: string; scoreProblem?: Extract<Parsed, { ok: false }>["reason"] };

const RULES: [Intent["kind"], RegExp][] = [
  ["quiet", /\b(quiet|stop talking|be quiet|shush|diam|senyap)\b/],
  ["resume", /\b(resume|talk again|start talking|cakap semula|teruskan)\b/],
  ["why", /\b(why|explain|kenapa|mengapa)\b/],
  ["help", /\b(help|what can you do|tolong|bantuan)\b/],
  ["next", /\b(next hole|hole seterusnya|lubang seterusnya|next)\b/],
  ["previous", /\b(previous hole|last hole|go back|lubang sebelum)\b/],
  ["layup", /\b(lay ?up|layup|lay it up)\b/],
  ["club", /\b(what club|which club|club for|what should i hit|which iron|kayu apa|kayu mana|club)\b/],
  ["hazards", /\b(hazards?|water|bunkers?|sand|bahaya|air|pasir)\b/],
  ["distance", /\b(how far|distance|yardage|to the pin|to the green|front|back|jarak|berapa jauh)\b/],
];

// NHR: tidy a phrase before matching: lower case, letters, digits and spaces only
export const tidy = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

// NHR: commands win over scores, so "what club for 7 iron" is never saved as a 7
export function understand(text: string, players: Player[]): Intent {
  const t = tidy(text);
  for (const [kind, re] of RULES) if (re.test(t)) return { kind } as Intent;
  const p = parseScore(t, players);
  if (p.ok) return { kind: "score", parsed: p };
  return { kind: "unknown", heard: text, scoreProblem: /\d|one|two|three|four|five|six|seven|eight|nine|ten|satu|dua|tiga|empat|lima|enam|tujuh|lapan|sembilan|sepuluh/.test(t) ? p.reason : undefined };
}

// NHR: what to say back when a request is not understood
export function helpText(lang: "en" | "ms"): string {
  return lang === "ms"
    ? 'Cuba: "berapa jauh", "kayu apa", "kenapa", "bahaya", "diam", atau skor seperti "saya lima".'
    : 'Try: "how far", "what club", "why", "hazards", "lay up", "next hole", "quiet", or a score like "me five".';
}

// NHR: a score read back in words before it is saved
export function readBack(playerName: string, strokes: number, hole: number, lang: "en" | "ms"): string {
  return lang === "ms" ? `${playerName}, ${strokes} untuk lubang ${hole}. Simpan?` : `${playerName}, ${strokes} on hole ${hole}. Save it?`;
}
