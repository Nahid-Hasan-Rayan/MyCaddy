// NHR - Nahid Hasan Rayan
// fit.ts: fits the drag and lift numbers to the PGA Tour averages, then tests them on the LPGA Tour, which the fit never saw
import { AERO, fly, MPH, TUNNEL, type Aero } from "../../engine/src/flight";
import { LPGA, PGA, type Row } from "./tour";

const KEYS = ["drag", "dragSpin", "lift", "liftPower"] as const;
const shot = (r: Row, aero: Aero) => fly({ speed: r[1] * MPH, up: r[2], side: 0, spin: r[3], axis: 0 }, { aero });

// NHR: average miss in carry (m), height (m) and landing angle (deg)
export function misses(rows: Row[], aero: Aero = AERO) {
  const all = rows.map((r) => ({ r, f: shot(r, aero) }));
  const mean = (g: (x: (typeof all)[number]) => number) => all.reduce((a, x) => a + Math.abs(g(x)), 0) / all.length;
  return { carry: mean((x) => x.f.carry - x.r[6]), worst: Math.max(...all.map((x) => Math.abs(x.f.carry - x.r[6]))), height: mean((x) => x.f.height - x.r[4]), land: mean((x) => x.f.land - x.r[5]), percent: 100 * mean((x) => x.f.carry / x.r[6] - 1) };
}

const cost = (v: number[]): number => {
  if (v.some((x) => x < 0)) return 1e9;
  const aero = Object.fromEntries(KEYS.map((k, i) => [k, v[i]!])) as unknown as Aero;
  return PGA.reduce((a, r) => { const f = shot(r, aero); return a + ((f.carry - r[6]) / 3) ** 2 + ((f.height - r[4]) / 2) ** 2 + ((f.land - r[5]) / 3) ** 2; }, 0);
};

// NHR: a plain downhill search on the corners of a simplex
function search(start: number[], rounds = 600): number[] {
  let s = [start, ...start.map((_, i) => start.map((x, j) => (i === j ? x * 1.25 + 0.01 : x)))].map((v) => ({ v, c: cost(v) }));
  for (let n = 0; n < rounds; n++) {
    s = s.sort((a, b) => a.c - b.c);
    const worst = s[s.length - 1]!, mid = start.map((_, i) => s.slice(0, -1).reduce((a, x) => a + x.v[i]!, 0) / start.length);
    const at = (k: number) => { const v = mid.map((m, i) => m + k * (worst.v[i]! - m)); return { v, c: cost(v) }; };
    const r = at(-1), next = r.c < s[0]!.c ? [at(-2), r].sort((a, b) => a.c - b.c)[0]! : r.c < s[s.length - 2]!.c ? r : at(0.5);
    if (next.c < worst.c) s[s.length - 1] = next;
    else s = s.map((x) => { const v = x.v.map((y, i) => (y + s[0]!.v[i]!) / 2); return { v, c: cost(v) }; });
  }
  return s.sort((a, b) => a.c - b.c)[0]!.v;
}

if (process.argv[1]?.endsWith("fit.ts")) {
  const v = search(search(KEYS.map((k) => TUNNEL[k])));
  const aero = Object.fromEntries(KEYS.map((k, i) => [k, Number(v[i]!.toFixed(4))])) as unknown as Aero;
  console.log(JSON.stringify(aero), "cost", cost(v).toFixed(1));
  console.log("published numbers", misses(PGA, TUNNEL).carry, misses(LPGA, TUNNEL).carry);
  for (const [name, rows] of [["PGA, fitted", PGA], ["LPGA, not seen", LPGA]] as const) {
    console.log(name, misses(rows, aero));
    for (const r of rows) { const f = shot(r, aero); console.log("  ", r[0].padEnd(8), `carry ${f.carry.toFixed(0)}/${r[6]}  height ${f.height.toFixed(0)}/${r[4]}  land ${f.land.toFixed(0)}/${r[5]}  total ${f.total.toFixed(0)}`); }
  }
}
