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

v0.21.0 adds eight, in when a score may be stored without asking, how far "undo" reaches, and safety words. All eight were caught when run on their own. That makes 154.

v0.22.0 also adds nine around thunder, sirens and water. Eight were caught at once; the ninth, a caddy as jumpy after "all good" as before, needed one more check.

v0.22.0 adds sixteen, in the ball flight, the swing twin, the tutor, the bag that learns together, the pace of the GPS and the rehearsal. Fifteen were caught at once. One, left-handed golfers being told the opposite, was not, so a test was written for it. That made 170, and the nine above make 179. All 179 were run again for this version. One in the relay, the player cap, had pointed at code that changed in v0.20.0 and tested nothing since; it was put right and is caught. The additions were run on their own.

v0.23.0 adds fourteen, in calls for help, answers in the question's own words, what the one voice leaves out, the kept conversation, the Malay answers, and the resting screen. Twelve were caught at once. Two were not: a sentence made mostly of names, and the first Malay answer winning over the best. Each got a check of its own. That makes 193.

v0.24.0 adds fourteen, in the position that keeps up, a doubtful "stop", the weather warnings, the demo and three gaps that bugs chosen at random had shown in v0.23.0: water short of the landing spot, very humid air, and left and right of the middle. Twelve were caught at once. Two were not. One showed that a condition did nothing, so it was taken out and another planted in its place. The other, a simulated player scoring a hole twice, got a check of its own. That makes 207. All 207 were run for this version.

v0.26.2 adds five: thunder called a siren in Malay, a narrow range after uneven rounds, a chance of water that is always zero under "Why?", a forecast fetched at every look, and a Malay button on an English page. The first four had slipped past all tests when a script changed the code at random. All five are caught now. That makes 212. The five were run on their own.

**Chosen by dice.** A script picks a place in the engine or the core logic at random and changes one operator, sign or true-false value. On v0.23.0 58 of 90 were caught (64%). On v0.26.1, with a new seed, 68 of 100 (68%, 95% interval 58 to 76%). The two results cannot be told apart. About seven of the 32 misses change nothing that anybody would see.
