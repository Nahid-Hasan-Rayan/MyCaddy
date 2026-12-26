// NHR - Nahid Hasan Rayan
// learn-eval.ts: simulated golfers whose real distances differ from what they say: how far off is the twin for the whole bag, learning each club alone and learning the bag together
import { normal, seeded } from "../../engine/src";
import { bagModels, clubModel, type Shot } from "../../app/src/core/twin";
import { DEFAULT_STATED } from "../../app/src/core/settings";

// NHR: average miss in metres over the bag after n shots with the first few clubs used
export function evaluate(golfers: number, perClub: number, used: number, seed = 1, change = 0): { alone: number; together: number } {
  const rng = seeded(seed), clubs = Object.keys(DEFAULT_STATED) as (keyof typeof DEFAULT_STATED)[];
  let a = 0, b = 0, n = 0;
  for (let g = 0; g < golfers; g++) {
    // NHR: most golfers think they hit it further than they do; each club is a little different again
    const all = Math.exp(-0.05 + 0.07 * normal(rng));
    const real = Object.fromEntries(clubs.map((c) => [c, DEFAULT_STATED[c] * all * Math.exp(0.03 * normal(rng))]));
    const pick = [...clubs].sort(() => rng() - 0.5).slice(0, used);
    const shots: Shot[] = [];
    // NHR: with a change, the older half of the shots is a year old and from before it
    for (let k = 0; k < perClub; k++) for (const c of pick) {
      const old = change !== 0 && k < perClub / 2;
      shots.push({ club: c, length: real[c]! * (old ? 1 - change : 1) * (1 + 0.09 * normal(rng)), side: 0, ts: old ? 1 : 365 * 86_400_000 + k });
    }
    const together = bagModels(DEFAULT_STATED, shots);
    for (const c of change ? pick : clubs) {
      a += Math.abs(clubModel(c, DEFAULT_STATED[c], change ? shots.map((s) => ({ ...s, ts: 1 })) : shots).mean - real[c]!);
      b += Math.abs(together.find((m) => m.club === c)!.mean - real[c]!);
      n++;
    }
  }
  return { alone: a / n, together: b / n };
}

if (process.argv[1]?.endsWith("learn-eval.ts")) {
  console.log("shots  clubs used  each club alone  bag together");
  for (const [k, u] of [[0, 0], [1, 3], [3, 3], [5, 4], [10, 5], [20, 10]] as const) { const r = evaluate(1500, k, u); console.log(String(k * u).padStart(5), String(u).padStart(8), `${r.alone.toFixed(1)} m`.padStart(14), `${r.together.toFixed(1)} m`.padStart(14)); }
  const c = evaluate(1500, 30, 4, 2, 0.1);
  console.log(`a golfer who gained 10% a year ago, used clubs: every shot equal ${c.alone.toFixed(1)} m, newer shots count more ${c.together.toFixed(1)} m`);
}
