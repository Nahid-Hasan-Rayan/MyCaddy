# Planted bugs: would the tests notice?

`npm run quality:mutate` breaks one line at a time, runs the matching tests and expects them to fail. A mistake counts as caught only when the same tests pass without it. The run takes about five minutes.

## Result for v0.19.1

| Where | Planted | Caught in v0.19.0 | Caught in v0.19.1 |
|---|---|---|---|
| Engine, relay, contracts and pack tools | 55 | 54 of 54 | 55 |
| App, first batch | 35 | 23 | 35 |
| App, second batch | 16 | see below | 16 |
| App, third batch | 19 | see below | 19 |
| **All** | **125** | | **125** |

The one new engine mistake puts the old GPS formula back.

## The fairer number

125 of 125 looks better than it is, because each test was written after its bug was known. The second and third batches were therefore chosen and run before any test was written for them:

| Batch | Tests at that moment | Caught unseen |
|---|---|---|
| Second | v0.19.0 plus a test for each miss in the first batch | 7 of 16 |
| Third | the above plus a test for each miss in the second batch | 10 of 19 |

So a new mistake of this kind in this code had about an even chance of being noticed. The misses in the third batch have tests too now, but no fourth batch has been run, so today's unseen rate is not known.

## What is checked now

`app/test/worked.test.ts` holds 30 small cases with the answer worked out by hand: the price of each lie, the width of the fairway, out of bounds, GPS error in the call, a golfer's usual miss, part swings, the weights in averages, practice shots, and the leaderboard. They check that the code does what it says. They do not show that the prices themselves are right for real golfers.

## v0.19.2

Five more were planted in the code that keeps the caddy from answering itself and from going deaf. All five are caught, which makes 130.

Twelve more were planted in the group lobby and the card reader. Eleven were caught at once. The twelfth, a rude name shown on the public board, was not, so a test was written for it. That makes 142. The last full run of the list was for v0.19.1. The 17 added since were run on their own.

v0.20.1 adds four, in what the caddy compares with its own voice and in teaching it a voice. All four were caught when run on their own. That makes 146.
