// NHR - Nahid Hasan Rayan
// list.ts: writes the training and held-out sentences as plain words for train.py, checking that none is in both
import { writeFileSync } from "node:fs";
import { normal } from "../../app/src/brain/model";
import { examples } from "./data";
import { FINAL, HELDOUT, SECOND } from "./heldout";

const plain = (t: string) => normal(t).join(" ");
const list = (h: Record<string, string>) => Object.entries(h).flatMap(([l, t]) => t.split(";").map((x) => [plain(x), l] as const));
const held = [...list(HELDOUT), ...list(SECOND)], final = list(FINAL);
// NHR: with --tune the held-out sentences stay hidden, to choose settings; for the shipped model they are learned too, and only the final list is never seen
const tune = process.argv.includes("--tune");
const hidden = new Set([...(tune ? held : []), ...final].map(([t]) => t));
const train = [...new Map([...examples().map((e) => [plain(e.text), e.label] as const), ...(tune ? [] : held)].map(([t, l]) => [`${t}|${l}`, [t, l] as const])).values()].filter(([t]) => !hidden.has(t));
writeFileSync(process.argv[2] ?? "sentences.json", JSON.stringify({ train, held: tune ? held : [] }));
console.log(`${train.length} training sentences, ${tune ? held.length : 0} held out, ${final.length} kept for the final check`);
