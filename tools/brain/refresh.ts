// NHR - Nahid Hasan Rayan
// refresh.ts: puts newly added wordings into the saved model without teaching the word numbers again; run: npx tsx tools/brain/refresh.ts sentences.json
import { readFileSync, writeFileSync } from "node:fs";

const target = new URL("../../app/src/brain/model.json", import.meta.url);
const m = JSON.parse(readFileSync(target, "utf8")) as { labels: string[]; examples: string[]; words: string };
const { train } = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as { train: [string, string][] };
const known = new Set(m.words.split(" "));
let added = 0;
// NHR: a new kind of talk gets a place of its own; it is made of words the model already has numbers for
for (const l of new Set(train.map(([, x]) => x))) if (!m.labels.includes(l)) (m.labels.push(l), m.examples.push(""));
const talk = (l: string) => l === "none" || l.startsWith("b:");
m.examples = m.labels.map((l, i) => {
  const all = m.examples[i]!.split(";").filter(Boolean);
  // NHR: ordinary talk may hold names the model has no numbers for; those words are left out
  const fresh = [...new Set(train.filter(([, x]) => x === l).map(([t]) => (talk(l) ? t.split(" ").filter((w) => known.has(w)).join(" ") : t)))].filter((t) => !all.includes(t) && t.split(" ").length > 1);
  for (const t of fresh) for (const w of t.split(" ")) if (!known.has(w)) throw new Error(`"${w}" is a new word, so the model must be trained again`);
  added += fresh.length;
  return [...all, ...fresh].join(";");
});
writeFileSync(target, JSON.stringify(m));
console.log(`${added} wordings added`);
