# Reading a paper scorecard

**Method.** The network was trained on 400,000 made-up boxes: real handwritten digits (MNIST training set) with thin and thick pens, pencil, grid lines, circles, squares, dots, shadows, blur, and lines placed a little wrong. `tools/card/cards.py` then drew whole cards as photos with slant, shade and corners up to 7% of a box off, using digits by other writers (MNIST test set). `tools/card/measure.ts` read them with the app's own code.

| 300 made-up cards, 6,570 boxes | |
|---|---|
| Read right without asking | 81.8% |
| Shown to the golfer to check | 18.1% (its guess was right in two thirds) |
| **Wrong without asking** | **0.1% (6 boxes)** |
| Cards with no silent mistake | 294 of 300 |

So a card of 18 boxes has about three to check, and roughly one card in fifty hides a mistake. The total beside each player is there to catch it: compare it with the total on the paper.

**Speed.** About 0.1 s a card on a server. Not measured on the M62.

**Limits.** No real scorecard has been read yet. MNIST was written by Americans, and Malaysian handwriting, crossed sevens and a 1 with a long flag may do worse. Scores of 10 and more are always shown to the golfer. Try five real cards and note the boxes that were wrong without a red frame.
