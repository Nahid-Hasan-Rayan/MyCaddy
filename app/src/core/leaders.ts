// NHR - Nahid Hasan Rayan
// leaders.ts: a group on one phone: who leads, who won which hole, and the result to share
import type { Player } from "./round";

// NHR: one line of the board; place is shared on a tie
export interface Standing {
  id: string;
  name: string;
  me: boolean;
  holes: number;
  strokes: number;
  toPar: number;
  place: number | null;
  tied: boolean;
  tokens: number;
}

// NHR: the tokens game: how many each player holds, who won each hole, and what is still to be won
export interface Tokens {
  won: Record<string, number>;
  holes: { hole: number; winner: string | null; worth: number }[];
  carried: number;
}

type Strokes = (playerId: string, hole: number) => number | null;

// NHR: every hole puts one token in; the lowest score alone takes all that is there, and a tie leaves it for the next hole.
// NHR: holes count in playing order and only once everyone has a score, so the board never changes its mind about a finished hole
export function playTokens(players: Player[], order: number[], strokes: Strokes): Tokens {
  const won: Record<string, number> = Object.fromEntries(players.map((p) => [p.id, 0]));
  const holes: Tokens["holes"] = [];
  let carried = 0;
  if (players.length < 2) return { won, holes, carried };
  for (const hole of order) {
    const s = players.map((p) => ({ id: p.id, n: strokes(p.id, hole) }));
    if (s.some((x) => x.n == null)) break;
    carried++;
    const low = Math.min(...s.map((x) => x.n!));
    const best = s.filter((x) => x.n === low);
    if (best.length > 1) {
      holes.push({ hole, winner: null, worth: carried });
      continue;
    }
    won[best[0]!.id]! += carried;
    holes.push({ hole, winner: best[0]!.id, worth: carried });
    carried = 0;
  }
  return { won, holes, carried };
}

// NHR: the running board by strokes against par, so players who have finished different numbers of holes compare fairly
export function standings(players: Player[], order: number[], par: (hole: number) => number, strokes: Strokes): Standing[] {
  const tokens = playTokens(players, order, strokes).won;
  const rows = players.map((p) => {
    const played = order.filter((h) => strokes(p.id, h) != null);
    const total = played.reduce((a, h) => a + strokes(p.id, h)!, 0);
    return { id: p.id, name: p.name, me: p.me, holes: played.length, strokes: total, toPar: total - played.reduce((a, h) => a + par(h), 0), place: null as number | null, tied: false, tokens: tokens[p.id] ?? 0 };
  });
  const on = rows.filter((r) => r.holes).sort((a, b) => a.toPar - b.toPar || b.holes - a.holes);
  for (const r of on) {
    r.place = 1 + on.filter((x) => x.toPar < r.toPar).length;
    r.tied = on.filter((x) => x.toPar === r.toPar).length > 1;
  }
  return [...on, ...rows.filter((r) => !r.holes)];
}

// NHR: score against par, the way boards show it
export const parText = (n: number): string => (n === 0 ? "E" : n > 0 ? `+${n}` : `−${-n}`);
const said = (n: number, ms: boolean) => (n === 0 ? (ms ? "sama par" : "level par") : `${Math.abs(n)} ${n > 0 ? (ms ? "lebih par" : "over") : ms ? "bawah par" : "under"}`);
const who = (r: { name: string; me: boolean }, ms: boolean) => (r.me ? (ms ? "Anda" : "You") : r.name);

// NHR: the board out loud: the leader or leaders, where the golfer stands, and the tokens
export function sayLeaders(rows: Standing[], t: Tokens, lang: "en" | "ms"): string {
  const ms = lang === "ms";
  const on = rows.filter((r) => r.place != null);
  if (rows.length < 2) return ms ? "Hanya anda dalam pusingan ini." : "You're the only one in this round.";
  if (!on.length) return ms ? "Belum ada skor." : "No scores yet.";
  const top = on.filter((r) => r.place === 1);
  const all = top.map((r) => who(r, ms));
  const names = all.length > 1 ? `${all.slice(0, -1).join(", ")} ${ms ? "dan" : "and"} ${all[all.length - 1]}` : all[0]!;
  const lead = top.length > 1 ? (ms ? `${names} seri di hadapan, ${said(top[0]!.toPar, ms)}.` : `${names} are tied for the lead at ${said(top[0]!.toPar, ms)}.`) : ms ? `${names} mendahului, ${said(top[0]!.toPar, ms)}.` : `${names} ${top[0]!.me ? "lead" : "leads"} at ${said(top[0]!.toPar, ms)}.`;
  const me = on.find((r) => r.me);
  const back = me && me.place !== 1 ? me.toPar - top[0]!.toPar : 0;
  const mine = back ? (ms ? ` Anda ${back} di belakang.` : ` You're ${back} back.`) : "";
  const held = rows.filter((r) => r.tokens).map((r) => `${who(r, ms)} ${r.tokens}`).join(", ");
  const tokens = held ? ` ${ms ? "Token" : "Tokens"}: ${held}.` : "";
  const open = t.carried ? (ms ? ` Lubang seterusnya bernilai ${t.carried + 1}.` : ` The next hole is worth ${t.carried + 1}.`) : "";
  return lead + mine + tokens + open;
}

// NHR: the result as plain text, ready for any message app; nothing but names and scores is in it
export function resultText(course: string, rows: Standing[], t: Tokens): string {
  const lines = rows.map((r) => (r.place == null ? `-  ${r.name}: no scores` : `${r.tied ? "T" : ""}${r.place}  ${r.name}: ${r.strokes} (${parText(r.toPar)}) after ${r.holes}${rows.length > 1 ? `, ${r.tokens} ${r.tokens === 1 ? "token" : "tokens"}` : ""}`));
  return [`MyCaddy result, ${course}`, ...lines, ...(rows.length > 1 ? [`Tokens: the lowest score alone wins the hole, a tie carries over.${t.carried ? ` ${t.carried} not won.` : ""}`] : [])].join("\n");
}

const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, lapan: 8, sembilan: 9, sepuluh: 10, for: 4, fore: 4, to: 2, too: 2, ate: 8 };
const AGAINST: Record<string, number> = { eagle: -2, birdie: -1, par: 0, bogey: 1, double: 2, triple: 3 };
const FILL = new Set(["got", "a", "an", "made", "had", "took", "and", "with", "is", "was", "on", "scored", "dapat", "dan", "shot", "the", "bogey"]);

// NHR: "Ali five, Ben six, me four": each name and the number after it; null unless at least two players are named and every word is accounted for
export function groupScores(t: string, players: Player[], par: number): { id: string; name: string; me: boolean; strokes: number }[] | null {
  const words = t.split(" ").filter(Boolean);
  const names = players.map((p) => ({ p, w: p.name.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean) }));
  const out: { id: string; name: string; me: boolean; strokes: number }[] = [];
  let now: Player | null = null;
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const hit = names.find((n) => (n.w.length && n.w.every((x, k) => words[i + k] === x)) || (n.p.me && ["i", "me", "myself", "saya", "aku"].includes(w)));
    if (hit) {
      if (now || out.some((o) => o.id === hit.p.id)) return null;
      now = hit.p;
      if (hit.w.every((x, k) => words[i + k] === x)) i += Math.max(0, hit.w.length - 1);
      continue;
    }
    const n = /^\d{1,2}$/.test(w) ? Number(w) : w in AGAINST ? par + AGAINST[w]! : NUMBER[w];
    if (n !== undefined && now) {
      if (n < 1 || n > 20) return null;
      out.push({ id: now.id, name: now.name, me: now.me, strokes: n });
      now = null;
    } else if (!FILL.has(w)) return null;
  }
  return !now && out.length >= 2 ? out : null;
}
