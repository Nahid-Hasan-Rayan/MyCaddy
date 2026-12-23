# How the caddy understands and learns

Everything here runs on the phone. No question, answer or shot is sent anywhere.

## What happens to a sentence

```mermaid
flowchart TD
  S[Words from the phone's recogniser] --> X{In danger, or a storm?}
  X -->|yes| A[Safety rules, always first]
  X -->|no| K{Short request?}
  K -->|yes| C[Key words: how far, what club, next hole]
  K -->|no| T{Taught by this golfer?}
  T -->|yes| Y[You taught me this one]
  T -->|no| M[Model: compare with every example]
  M -->|sure| R[Answer or carry out]
  M -->|close call| Q[Did you mean this, or that?]
  M -->|no match| N[I haven't learned that yet]
  Q -->|yes| L[The wording is learned]
  N -->|golfer tells it| L2[The answer is learned]
  R --> G[Rules gate: advice stays silent in Competition]
```

## The model

| Part | What it is |
|---|---|
| Method | Each word is a list of 128 numbers. A sentence is the sum of its words, made length 1. The closest learned example decides the meaning (nearest neighbour, cosine). |
| Start | Public word vectors, potion-base-8M (MIT licence), reduced from 256 to 128 numbers |
| Training | The numbers are adjusted so that sentences with the same meaning land together. A larger sentence model, all-MiniLM-L6-v2 (Apache 2.0), checks how alike sentences are. It is used on the laptop only. |
| Examples | 7,543 sentences for 266 meanings: 228 golf answers, 38 requests, and everyday talk that is not for the caddy |
| Size and speed | 1.8 MB; one sentence takes about a millisecond on a laptop. Speed on the phone is still to be measured. |
| Files | `app/src/brain/` runs it, `tools/brain/` trains and measures it |

## How well it understands

Measured on 107 golf questions and 20 everyday remarks that were written after training and never used in it.

| | v0.12.1 | v0.13.0 |
|---|---|---|
| Right at once | 7 | 79 |
| Right meaning offered in "did you mean" | 0 | 17 |
| Wrong answer or wrong offer | 19 | 8 |
| Said it did not know | 81 | 3 |
| Everyday remarks answered by mistake, of 20 | 2 | 1 |

**Limits of this test.** The same person wrote the training and the test sentences, so real golfers will score lower. The test uses typed words, so mistakes by the speech recogniser are not in it. The honest next step is to collect questions from five golfers and measure again. Run it with `npm run brain:measure`.

## How it learns from one golfer

| What | How | Undo |
|---|---|---|
| A new answer | "I haven't learned that yet", then the golfer tells it, it reads the answer back, and keeps it after a yes | "Forget ...", or the list under **See what I remember** |
| A new wording | A yes to "did you mean" makes that sentence one more example | "That's not what I asked" |
| A missing answer | Kept under **Not learned yet**, where it can be typed later | Minus button |
| Real distances | Every logged shot moves the club's average and spread | Delete data |

Not learned, on purpose: safety advice, passwords, health details, and anything said by another golfer when voice ID is on. A taught answer is always introduced as the golfer's own, because the caddy cannot check it. Golf answers stay silent in Competition.

## Choosing a club

The four clubs nearest to the distance are weighed. Cost in strokes = average miss / 45 m + chance of water x 1.4 + out of bounds x 2 + sand x 0.6, plus 0.08 if the club is short on average. The average miss combines the club's own error, its spread, its side spread and the give or take. These weights are proposals, not measured values. "Why" shows the comparison.

## The voice

A blend of three stock voices of Kokoro 82M (Apache 2.0), recorded ahead of time and kept in the app as one file. It copies no real person. Replies are joined from recorded pieces, so nothing is computed on the phone. A reply with a word that was never recorded, such as a name or a taught answer, uses the clearest voice installed on the phone instead, and never one that needs the internet. Malay always uses the phone's voice.

## Rebuild

The steps are at the top of `tools/brain/train.py` and `tools/voice/speak.py`. After a new answer is added to `knowledge.ts`, run both, then `npm run brain:measure`.

## Adding wordings without training again

Add the wording to `tools/brain/more.ts`, then run `npx tsx tools/brain/list.ts sentences.json` and `npx tsx tools/brain/refresh.ts sentences.json`. It stops if a word is new to the model, because then `train.py` must be run. v0.13.1 added seven wordings of "should I hit it hard or soft?" this way, after the phone showed that question got the answer about golf balls.
