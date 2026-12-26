// NHR - Nahid Hasan Rayan
// measure.ts: how well the app reads whole scorecard photos made by cards.py; run: npx tsx tools/card/measure.ts <folder>
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { CardNet, readBoxes, toFound, toGrey, type CardModel, type Quad } from "../../app/src/core/cardRead";

// NHR: one made-up card and what was written on it
export interface MadeCard {
  file: string;
  rows: number;
  holes: number[];
  quad: Quad;
  truth: (number | null)[][];
}
const PARS = [4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 5, 4, 3, 4, 4, 3, 5, 4];
type Decode = (d: Uint8Array, o: { useTArray: true }) => { width: number; height: number; data: Uint8Array };

// NHR: counts over all cards: right without asking, asked, and the one that matters, wrong without asking
export function measure(folder: string, cards: MadeCard[]) {
  const { decode } = createRequire(new URL("../../app/package.json", import.meta.url))("jpeg-js") as { decode: Decode };
  const net = new CardNet(JSON.parse(readFileSync(new URL("../../app/src/brain/card.json", import.meta.url), "utf8")) as CardModel);
  const n = { boxes: 0, right: 0, asked: 0, askedRight: 0, wrong: 0, cardsClean: 0 };
  const wrong: string[] = [];
  let ms = 0;
  for (const c of cards) {
    const img = decode(readFileSync(`${folder}/${c.file}`), { useTArray: true });
    const t = performance.now();
    const found = toFound(readBoxes(toGrey(img.data, img.width, img.height), c.quad, 9, c.rows, net), c.holes.map((h) => ({ n: h, par: PARS[h - 1]! })), c.truth.map((_, i) => `p${i}`), false);
    ms += performance.now() - t;
    const before = n.wrong;
    found.forEach((f, i) => {
      const is = c.truth[Math.floor(i / 9)]![i % 9]!;
      n.boxes++;
      if (f.look) (n.asked++, (n.askedRight += Number(f.strokes === is)));
      else if (f.strokes === is) n.right++;
      else (n.wrong++, wrong.push(`${c.file} hole ${f.hole}: ${is} read as ${f.strokes}`));
    });
    if (n.wrong === before) n.cardsClean++;
  }
  return { ...n, cards: cards.length, msPerCard: ms / cards.length, list: wrong };
}

const folder = process.argv[2];
if (folder && process.argv[1]?.endsWith("measure.ts")) {
  const r = measure(folder, JSON.parse(readFileSync(`${folder}/cards.json`, "utf8")) as MadeCard[]);
  const pc = (x: number) => `${((100 * x) / r.boxes).toFixed(1)}%`;
  console.log(`${r.cards} cards, ${r.boxes} boxes, ${r.msPerCard.toFixed(0)} ms a card`);
  console.log(`right without asking ${pc(r.right)}, asked ${pc(r.asked)} (its guess was right in ${r.askedRight}), wrong without asking ${pc(r.wrong)}`);
  console.log(`cards with no silent mistake ${r.cardsClean} of ${r.cards}`);
  console.log(r.list.slice(0, 12).join("\n"));
}
