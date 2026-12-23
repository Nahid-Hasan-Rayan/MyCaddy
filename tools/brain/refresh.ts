// NHR - Nahid Hasan Rayan
// refresh.ts: puts newly added wordings into the saved model without teaching the word numbers again; run: npx tsx tools/brain/refresh.ts sentences.json
import { readFileSync, writeFileSync } from "node:fs";

const target = new URL("../../app/src/brain/model.json", import.meta.url);
const m = JSON.parse(readFileSync(target, "utf8")) as { labels: string[]; examples: string[]; words: string };
const { train } = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as { train: [string, string][] };
const known = new Set(m.words.split(" "));
let added = 0;
m.examples = m.labels.map((l, i) => {
  const all = m.examples[i]!.split(";");
  const fresh = train.filter(([t, x]) => x === l && !all.includes(t)).map(([t]) => t);
  for (const t of fresh) for (const w of t.split(" ")) if (!known.has(w)) throw new Error(`"${w}" is a new word, so the model must be trained again`);
  added += fresh.length;
  return [...all, ...fresh].join(";");
});
writeFileSync(target, JSON.stringify(m));
console.log(`${added} wordings added`);
