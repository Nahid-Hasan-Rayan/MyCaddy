// NHR - Nahid Hasan Rayan
// voice.ts: turn "Ahmad lima" or "me four" into a score to read back; never saves on its own
import type { Player } from "./round";

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, lapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, "dua belas": 12,
};
const SELF = new Set(["me", "i", "my", "saya", "aku", "mine"]);
// NHR: Malay number words that sound like English ones are read back with lower confidence
const CLOSE_CALLS = new Set(["lima", "empat", "enam", "tujuh"]);

// NHR: parsed type
export type Parsed =
  | { ok: true; playerId: string; strokes: number; confidence: "high" | "low"; heard: string }
  | { ok: false; reason: "no_number" | "no_player" | "ambiguous" | "out_of_range"; heard: string };

// NHR: parse score
export function parseScore(heard: string, players: Player[]): Parsed {
  const t = heard.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  let n: number | null = null;
  let word = "";
  const twelve = t.match(/\bdua belas\b/);
  if (twelve) (n = 12), (word = "dua belas");
  for (const tok of t.split(" ")) {
    if (n !== null) break;
    if (/^\d{1,2}$/.test(tok)) (n = Number(tok)), (word = tok);
    else if (tok in WORDS) (n = WORDS[tok]!), (word = tok);
  }
  if (n === null) return { ok: false, reason: "no_number", heard };
  if (n < 1 || n > 20) return { ok: false, reason: "out_of_range", heard };
  const name = t.replace(word, " ").replace(/\s+/g, " ").trim();
  let matches: Player[];
  if (!name || SELF.has(name)) matches = players.filter((p) => p.me);
  else {
    const exact = players.filter((p) => p.name.toLowerCase() === name);
    matches = exact.length ? exact : players.filter((p) => p.name.toLowerCase().startsWith(name) || name.startsWith(p.name.toLowerCase()));
  }
  if (matches.length === 0) return { ok: false, reason: "no_player", heard };
  if (matches.length > 1) return { ok: false, reason: "ambiguous", heard };
  return { ok: true, playerId: matches[0]!.id, strokes: n, confidence: CLOSE_CALLS.has(word) ? "low" : "high", heard };
}
