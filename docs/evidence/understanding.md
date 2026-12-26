# Understanding half-heard words

Checked on 26 December 2026 for v0.21.0. Nothing here was measured on the M62.

## The problem

On a real round the phone wrote down 14 requests. Many had a wrong word: "go to hold two", "I scored four on this whole", "check the weather for tunda". v0.20.1 did the right thing for four of them. All 14 are now tests, and all are answered as they were meant (`app/test/golfAsk.test.ts`).

## A bigger speech model was tried and left out

Share of sentences written down with every word right, 55 golf requests in 8 computer-made voices:

| Speech model | Clear | Some noise | Far and noisy |
|---|---|---|---|
| The present one | 68% | 60% | 30% |
| The present one with a golf word list | 67% | 61% | 33% |
| 110M, first kind | 74% | 56% | 15% |
| 110M, second kind | 76% | 63% | 20% |

No model was clearly better where it matters, with noise. So the caddy now makes sense of imperfect words instead (`app/src/core/golfAsk.ts`). It knows which golf words are mistaken for which others, and believes that only where the golf word belongs: "hold" is a hole in "go to hold two", and not in "hold on".

## What it gained

Share of requests that led to the right action, or for a score the right read-back:

| Sentences | Sound | v0.20.1 | v0.21.0 |
|---|---|---|---|
| 44 new requests, 8 new voices, **not seen while building** | clear | 55% | 81% |
| the same | some noise | 52% | **77%** |
| the same | far and noisy | 33% | 52% |
| 55 requests used while building | some noise | 52% | 90% |

77% is the fair figure. After it was taken, the misses in the new set were looked at and some were fixed, which brings that set to 89%, but it is no longer unseen.

A wrong action with some noise happened in 3% of the unseen requests. Far from the phone about half still fails, mostly because the words are lost altogether.

## Thinking pauses

A golfer says "my score for this hole is", counts, and says "four". Six such sentences in four voices, with a pause of 0.9 seconds: before, about 10 of 24 came through whole. Now 23 of 24 do. The caddy waits up to a second and a half longer, only when the sentence is clearly not over (`Pause.kt`).

## Limits

- The voices are made by a computer. Real golfers, wind and the M62's microphone may do better or worse.
- One person wrote the sentences. Other golfers will find wordings that are not covered.
- A number guessed from its sound is always asked about, so a very unclear score still takes a yes.
