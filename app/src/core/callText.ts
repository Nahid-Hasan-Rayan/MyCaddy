// NHR - Nahid Hasan Rayan
// callText.ts: puts the caddy's call into the words a caddie would use, with the numbers behind it
import type { Call } from "./shot";
import type { Message } from "./outbox";
import type { Reading } from "./distance";
import type { ClubModel } from "./twin";
import { PHRASES } from "./phrases";
import { show, type Settings } from "./settings";

// NHR: closer than this to the pin line, or to the middle of the fairway, there is no need to aim off it (proposals)
const STRAIGHT_M = 3;
const MIDDLE_M = 5;
// NHR: when two clubs differ by less than this many strokes, either is fine
const LEVEL = 0.02;
// NHR: a named club this much worse than the best is worth a word
export const WORSE = 0.12;

const WORD = { en: { water: "water", ob: "out of bounds", bunker: "sand", left: "left", right: "right" }, ms: { water: "air", ob: "luar sempadan", bunker: "pasir", left: "kiri", right: "kanan" } } as const;

// NHR: where to aim, in one short sentence, and the number in it if there is one
export function aimText(c: Call, s: Pick<Settings, "units" | "lang">): { text: string; facts: number[] } {
  const ms = s.lang === "ms";
  const w = WORD[s.lang];
  const side = c.right < 0 ? w.left : w.right;
  if (c.kind === "approach") {
    const n = show(Math.abs(c.right), s.units);
    const u = s.units === "yd" ? (ms ? "ela" : n === 1 ? "yard" : "yards") : ms ? "meter" : n === 1 ? "metre" : "metres";
    if (Math.abs(c.right) < STRAIGHT_M) return { text: ms ? "Sasar bendera." : "Aim at the pin.", facts: [] };
    return { text: ms ? `Sasar ${n} ${u} ke ${side} bendera.` : `Aim ${n} ${u} ${side} of the pin.`, facts: [n] };
  }
  if (c.kind === "position") return { text: Math.abs(c.right) < MIDDLE_M ? (ms ? "Sasar tengah fairway." : "Aim down the middle.") : ms ? `Sasar sebelah ${side} fairway.` : `Aim down the ${side} side.`, facts: [] };
  return { text: "", facts: [] };
}

// NHR: where a miss does least harm
export function missText(c: Call, s: Pick<Settings, "lang">): string {
  if (!c.miss) return "";
  const w = WORD[s.lang];
  const other = c.miss === "left" ? w.right : w.left;
  if (s.lang === "ms") return c.danger ? `Jika tersasar, biar ke ${w[c.miss]}. Ada ${w[c.danger]} di ${other}.` : `Jika tersasar, biar ke ${w[c.miss]}.`;
  return c.danger ? `If you miss, miss ${c.miss}. There's ${w[c.danger]} on the ${other}.` : `If you miss, miss ${c.miss}.`;
}

// NHR: why this club, against the next best one: strokes saved as shots, since nobody plays a tenth of a stroke
export function whyCall(c: Call, s: Pick<Settings, "lang">): string | null {
  const [a, b] = c.options;
  if (!a || !b) return null;
  const gain = b.strokes - a.strokes;
  const pc = (x: number) => Math.round(x * 100);
  const wet = pc(a.water) || pc(b.water) ? (s.lang === "ms" ? ` Air atau luar sempadan: ${pc(a.water)}% berbanding ${pc(b.water)}%.` : ` Water or out of bounds: ${pc(a.water)}% against ${pc(b.water)}%.`) : "";
  if (gain < LEVEL) return s.lang === "ms" ? `Dibandingkan dengan ${b.club}: hampir sama, jadi mana-mana pun boleh.${wet}` : `Compared with your ${b.club}: nearly the same, so either is fine.${wet}`;
  const n = Math.max(1, Math.round(1 / gain));
  return s.lang === "ms" ? `Dibandingkan dengan ${b.club}: jimat lebih kurang satu pukulan setiap ${n} kali.${wet}` : n === 1 ? `Compared with your ${b.club}: it saves about a stroke.${wet}` : `Compared with your ${b.club}: it saves about one stroke in every ${n} shots like this.${wet}`;
}

// NHR: the whole call as one message; better is the club the caddy would rather hit when the golfer named another
export function callMessage(c: Call, rd: Reading, models: ClubModel[], s: Settings, o: { better?: string | null; brief?: boolean } = {}): Message {
  const u = s.units;
  const ms = s.lang === "ms";
  const d = show(rd.pin, u), g = show(rd.giveOrTake, u);
  const facts: number[] = [];
  const parts: string[] = [];
  const far = () => {
    parts.push(PHRASES[s.lang].advice(c.club, d, g, u));
    facts.push(d, g);
  };
  if (c.kind === "putt") parts.push(ms ? "Putter. Lihat cerun dari belakang bola. Kelajuan lebih penting daripada garisan. Tinggalkan putt pendek yang mudah." : "Putter. Look from behind the ball for the slope. Speed matters more than line. Leave yourself an easy tap in.");
  else if (c.kind === "chip") {
    far();
    parts.push(ms ? "Cip rendah. Jatuhkan bola di tepi green dan biar ia bergolek." : "Chip it low. Land it just on the green and let it roll.");
  } else if (c.kind === "pitch") {
    far();
    parts.push(ms ? "Hayunan separuh, tempo lancar." : "A part swing, smooth tempo, and land it on the front of the green.");
  } else if (c.kind === "approach") {
    far();
    const a = aimText(c, s);
    parts.push(a.text);
    facts.push(...a.facts);
  } else {
    parts.push(`${c.club}.`, aimText(c, s).text);
    const left = show(Math.round(c.leave / 5) * 5, u);
    facts.push(left);
    parts.push(ms ? `Tinggal lebih kurang ${left} ${u}${c.next && !o.brief ? `, untuk ${c.next}` : ""}.` : `That leaves about ${left} ${u}${c.next && !o.brief ? `, ${/^8/.test(c.next) ? "an" : "a"} ${c.next}` : ""}.`);
  }
  if (!o.brief) parts.push(missText(c, s));
  if (o.better) parts.push(ms ? `Saya lebih suka ${o.better} di sini.` : `I like the ${o.better} better here.`);
  const m = models.find((x) => x.club === c.club);
  const compared = whyCall(c, s);
  const why = [
    ...(compared ? [compared] : []),
    `To the pin: ${d} ${u}, give or take ${g} (GPS ${rd.gps.toFixed(1)} m from ${rd.fixes} fixes worth ${rd.effective.toFixed(1)} independent readings, map ${rd.map} m).`,
    ...(m ? [`Your ${m.club}: ${show(m.mean, u)} ${u} average, length spread ${show(m.sd, u)}, side spread ${show(m.across, u)}, from ${m.count} shots (${m.quality}). You said ${show(m.stated, u)}.`] : []),
    ...(c.options.length > 1 ? [`Strokes to finish from here, on this hole's map: ${c.options.map((x) => `${x.club} ${x.strokes.toFixed(2)}`).join(", ")}. These come from a simple scoring model, not from your own rounds.`] : []),
    "No elevation, slope, measured wind or body data used (Rule 4.3a).",
  ];
  return { type: "club_advice", text: parts.filter(Boolean).join(" "), facts, names: [c.club, ...(c.next ? [c.next] : []), ...(o.better ? [o.better] : [])], asked: true, why };
}

// NHR: arriving at a hole: its number, par and length, then how to play the first shot
export function holeStart(n: number, par: number, length: number | null, s: Pick<Settings, "units" | "lang">): { text: string; facts: number[] } {
  const ms = s.lang === "ms";
  if (!length) return { text: ms ? `Lubang ${n}, par ${par}.` : `Hole ${n}, par ${par}.`, facts: [n, par] };
  const l = show(length, s.units);
  const u = s.units === "yd" ? (ms ? "ela" : "yards") : ms ? "meter" : "metres";
  return { text: ms ? `Lubang ${n}, par ${par}, ${l} ${u}.` : `Hole ${n}, par ${par}, ${l} ${u}.`, facts: [n, par, l] };
}

// NHR: the question after a hole with no score, in the caddy's words
export const askScore = (hole: number, lang: "en" | "ms", group = false): string => (group ? (lang === "ms" ? `Berapa skor semua di lubang ${hole}?` : `What did everyone make on hole ${hole}?`) : lang === "ms" ? `Berapa skor anda di lubang ${hole}?` : `What did you make on hole ${hole}?`);
