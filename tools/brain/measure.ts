// NHR - Nahid Hasan Rayan
// measure.ts: how much the model understands on sentences it never saw; run with: npm run brain:measure
import { readFileSync } from "node:fs";
import { Understanding } from "../../app/src/brain/model";
import { decide } from "../../app/src/brain/think";
import { FINAL, HELDOUT, SECOND } from "./heldout";

const t0 = performance.now();
const m = new Understanding(JSON.parse(readFileSync(new URL("../../app/src/brain/model.json", import.meta.url), "utf8")));
const load = performance.now() - t0;

// NHR: count right, offered, wrong and silent answers for one list
export function measure(set: Record<string, string>) {
  const r = { golf: 0, right: 0, offered: 0, wrong: 0, silent: 0, other: 0, otherAnswered: 0, first: 0, misses: [] as string[] };
  for (const [label, l] of Object.entries(set)) for (const text of l.split(";")) {
    const g = m.guess(text, 4);
    const d = decide(g);
    if (label === "none") {
      r.other++;
      if (d.kind === "sure") (r.otherAnswered++, r.misses.push(`none | ${text} | ${d.id}`));
      continue;
    }
    r.golf++;
    if (g[0]!.id === label) r.first++;
    if (d.kind === "sure") d.id === label ? r.right++ : r.wrong++;
    else if (d.kind === "maybe" && d.ids.includes(label)) r.offered++;
    else r.silent++;
    if (!(d.kind === "sure" && d.id === label)) r.misses.push(`${label} | ${text} | ${d.kind} | ${g.map((x) => `${x.id} ${x.score.toFixed(2)}/${x.cover.toFixed(2)}`).join("  ")}`);
  }
  return r;
}

for (const [name, set] of [["learned lists", { ...SECOND, ...HELDOUT }], ["final, never seen", FINAL]] as const) {
  if (!Object.keys(set).length) continue;
  const { misses, ...r } = measure(set);
  console.log(name, JSON.stringify(r));
  if (process.argv.includes("--show")) console.log(misses.join("\n"));
}
const t1 = performance.now();
for (let i = 0; i < 50; i++) m.guess("how do i get out of this bunker");
console.log(`load ${load.toFixed(0)} ms, one sentence ${((performance.now() - t1) / 50).toFixed(1)} ms`);
