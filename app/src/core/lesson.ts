// NHR - Nahid Hasan Rayan
// lesson.ts: one honest lesson from the golfer's own shots, and short answers about each club; plain arithmetic, no guesses
import { spreadPrior } from "../engine";
import type { ClubModel, Shot } from "./twin";
import { show, type Settings } from "./settings";

// NHR: a club needs this many shots before anything is said about it
export const LESSON_AT = 5;

// NHR: something worth working on: how much it costs (bigger is worse), what was seen, and one thing to practise
export interface Lesson {
  club: string;
  kind: "short" | "side" | "wild";
  cost: number;
  text: string;
  facts: number[];
}

const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / (x.length || 1);
const spread = (x: number[]) => Math.sqrt(mean(x.map((v) => (v - mean(x)) ** 2)));

// NHR: is a club getting steadier: the spread of the newest shots against the ones before
export function trend(lengths: number[]): "better" | "worse" | "same" | null {
  if (lengths.length < 12) return null;
  const late = spread(lengths.slice(-6)), early = spread(lengths.slice(0, -6));
  return late < early * 0.8 ? "better" : late > early * 1.25 ? "worse" : "same";
}

// NHR: the one lesson that matters most right now, or null when there are too few shots
export function lesson(shots: Shot[], s: Pick<Settings, "units" | "lang" | "handicapIndex" | "stated">): Lesson | null {
  const ms = s.lang === "ms";
  const u = ms ? (s.units === "yd" ? "ela" : "meter") : s.units === "yd" ? "yards" : "metres";
  const by = new Map<string, Shot[]>();
  for (const x of [...shots].sort((a, b) => a.ts - b.ts)) by.set(x.club, [...(by.get(x.club) ?? []), x]);
  const found: Lesson[] = [];
  for (const [club, all] of by) {
    const l = all.slice(-20);
    if (l.length < LESSON_AT) continue;
    const len = l.map((x) => x.length);
    const stated = s.stated[club];
    const under = stated ? len.filter((x) => x < stated - 5).length : 0;
    if (stated && under / l.length >= 0.6 && stated - mean(len) >= 6) {
      const gap = show(stated - mean(len), s.units);
      found.push({ club, kind: "short", cost: (stated - mean(len)) / 10, facts: [under, l.length, gap], text: ms
        ? `${club} anda pendek ${under} daripada ${l.length} kali, lebih kurang ${gap} ${u}. Percayai jarak sebenar, dan ambil satu kayu lebih panjang.`
        : `Your ${club} came up short ${under} times out of ${l.length}, by about ${gap} ${u}. Trust the real number, and take one more club.` });
    }
    const side = l.map((x) => x.side);
    const m = mean(side);
    const same = side.filter((x) => Math.sign(x) === Math.sign(m) && Math.abs(x) > 3).length;
    if (Math.abs(m) >= 5 && same / l.length >= 0.6) {
      const off = show(Math.abs(m), s.units);
      const right = m > 0;
      found.push({ club, kind: "side", cost: Math.abs(m) / 8, facts: [same, l.length, off], text: ms
        ? `${club} anda ke ${right ? "kanan" : "kiri"} ${same} daripada ${l.length} kali, lebih kurang ${off} ${u}. Latih sasaran: letak satu kayu di tanah menghala ke sasaran.`
        : `Your ${club} missed ${right ? "right" : "left"} ${same} times out of ${l.length}, by about ${off} ${u}. Practise your aim first: lay a club on the ground along the target line.` });
    }
    const sd = spread(len);
    const usual = spreadPrior(s.handicapIndex, mean(len));
    if (sd > usual * 1.3 && sd >= 8) {
      const lo = show(Math.min(...len), s.units), hi = show(Math.max(...len), s.units);
      found.push({ club, kind: "wild", cost: (sd - usual) / 8, facts: [lo, hi], text: ms
        ? `${club} anda berubah-ubah, dari ${lo} hingga ${hi} ${u}. Buat sepuluh hayunan perlahan dan cari sentuhan di tengah muka kayu.`
        : `Your ${club} varies a lot, from ${lo} to ${hi} ${u}. Hit ten smooth ones and look for the middle of the face.` });
    }
  }
  const top = found.sort((a, b) => b.cost - a.cost)[0];
  if (!top) return null;
  const t = trend(by.get(top.club)!.map((x) => x.length));
  const end = t === "better" ? (ms ? " Tapi ia semakin baik." : " It's getting steadier, though.") : t === "worse" ? (ms ? " Kebelakangan ini ia semakin kurang tetap." : " It's been less steady lately.") : "";
  return { ...top, text: top.text + end };
}

// NHR: the steadiest club among those with enough shots, compared with its own length
export function steadiest(models: ClubModel[]): ClubModel | null {
  return models.filter((m) => m.count >= LESSON_AT).sort((a, b) => a.sd / a.mean - b.sd / b.mean)[0] ?? null;
}
