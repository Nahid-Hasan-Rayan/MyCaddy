// NHR - Nahid Hasan Rayan
// rehearse-eval.ts: plays the whole course many times with one twin, by the app's suggestion and by two simple habits, to see which scores lower
import { readFileSync } from "node:fs";
import { centroidOf, seeded, toMeters } from "../../engine/src";
import { loadCourse } from "../../app/src/core/course";
import { teeSpot } from "../../app/src/core/shot";
import { playHole, plainRehearsal, type Stand, type Way } from "../../app/src/core/rehearse";
import { bagModels } from "../../app/src/core/twin";
import { DEFAULT_STATED } from "../../app/src/core/settings";

type Choose = (ways: Way[], s: Stand) => Pick<Way, "kind" | "club" | "angle">;
// NHR: average strokes over the course for one way of choosing
export function rounds(n: number, handicap: number, how: "suggested" | "pin" | "careful", seed = 5): number {
  const c = loadCourse(JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8"))), models = bagModels(DEFAULT_STATED, []).map((m) => ({ ...m, sd: m.sd * (0.45 + 0.015 * handicap), across: m.across * (0.6 + 0.02 * handicap) }));
  let total = 0;
  for (const h of c.pack.holes) {
    const pin = centroidOf(h.green), tee = teeSpot(h, h.lengths?.white ?? null)!, r = plainRehearsal(h, pin, models, handicap), rng = seeded(seed * 100 + h.n);
    // NHR: the habit of many golfers: the club that goes nearest, straight at the flag, whatever is in between
    const atFlag: Choose = (ways, s) => {
      if (ways[0]?.kind !== "full") return ways[0]!;
      const v = toMeters(s.at, pin), d = Math.hypot(v.x, v.y);
      const m = [...models].filter((x) => s.strokes === 0 || x.club !== "Driver").sort((a, b) => Math.abs(a.mean - d) - Math.abs(b.mean - d))[0]!;
      return { kind: "full", club: m.club, angle: Math.atan2(v.x, v.y) };
    };
    const choose: Choose = how === "suggested" ? (w) => w[0]! : how === "pin" ? atFlag : (w) => w.find((x) => x.name === "Least trouble") ?? w[0]!;
    for (let i = 0; i < n; i++) total += playHole(r, tee, rng, choose).at(-1)!.to.strokes;
  }
  return total / n;
}

if (process.argv[1]?.endsWith("rehearse-eval.ts")) for (const h of [10, 18, 28]) console.log(`handicap ${h}: suggested ${rounds(60, h, "suggested").toFixed(1)}, at the flag ${rounds(60, h, "pin").toFixed(1)}, least trouble ${rounds(60, h, "careful").toFixed(1)}`);
