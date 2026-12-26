# The digital twin: how it was checked

26 December 2026, for v0.22.0. Everything here was measured on a computer. Nothing was measured with a launch monitor or by a golfer.

## Ball flight

Source tables, read on 26 December 2026: Trackman PGA Tour averages (support.trackmangolf.com, attachment 7349802113051), LPGA Tour averages (attachment 7349801987483) and the face-to-path examples (trackman.com/blog/face-to-path). They are copied in `tools/flight/tour.ts`.

| | Fitted: PGA Tour, 12 clubs | Not fitted: LPGA Tour, 11 clubs |
|---|---|---|
| Carry | 2.0% off, 9 m at worst | 1.6% off, 7 m at worst |
| Height | 1.5 m off | 1.1 m off |
| Landing angle | 4.3 degrees off | 3.9 degrees off |

Four numbers were fitted. Three forms of the model were compared on both tables before this one was chosen, so the second column is not completely blind. The landing is a little too flat, which is known and left as it is.

Curve, in yards, for a centred strike. None of these was used to set any number:

| Tour, club, face to path | Published | Worked out |
|---|---|---|
| PGA driver, -2 and +5 | -19, 44 | -18.0, 40.7 |
| PGA 6-iron, +2 and -5 | 8, -20 | 8.5, -20.4 |
| LPGA driver, +2 and -5 | 14, -32 | 14.5, -31.8 |
| LPGA 6-iron, -2 and +5 | -6, 14 | -5.7, 13.9 |

Run it again: `npx tsx tools/flight/fit.ts`.

**Rough rules, not measured:** what a strike off the middle costs, how the toe and heel spin the ball, rough and sand, bounce and roll, and the angles of the animated swing. Its tempo, three parts back to one part down, is the one often reported for tour players.

## Learning the bag together

1,500 simulated golfers whose real distances differ from what they say, by a common factor and a little more for each club:

| Logged shots | Clubs used | Each club alone, whole bag off by | Bag together |
|---|---|---|---|
| 3 | 3 | 9.6 m | 6.6 m |
| 9 | 3 | 8.9 m | 5.0 m |
| 50 | 5 | 6.9 m | 3.3 m |
| 200 | 10 | 2.7 m | 1.9 m |

A golfer who gained 10% a year ago: 5.1 m off when all shots count the same, 3.2 m when old ones fade. The gain depends on the assumption that a golfer is short or long with all clubs alike. Run it again: `npx tsx tools/evidence/learn-eval.ts`.

## Does the advice lower the score?

The first version of the rehearsal did not: its suggestions scored the same as aiming at every flag, 76.8 against 76.6, and an 18 handicap went round in 77. The simulated golfer was too good. Poor strikes, blocked shots from trees and wilder swings from bad lies were added until the scores looked like the handicaps. Then, over two sets of 20 rounds each on the 18 mapped holes:

| Handicap | First suggestion | Always at the flag | Least trouble |
|---|---|---|---|
| 5 | 77.1 | 79.8 | 78.7 |
| 18 | 86.3 | 88.6 | 95.8 |
| 28 | 94.6 | 97.3 | 109.3 |

The strokes still needed from each place were then learned from 1,080 rehearsed holes, because the first guess was up to half a stroke too hopeful near the green. That made the numbers on the screen more honest. It did not change the scores. The advice during a real round still uses the first guess and was not changed.

Playing always safe costs an ordinary golfer more than it saves. That holds for these simulated golfers on this course. Run it again: `npx tsx tools/evidence/rehearse-eval.ts`.

## The tutor

A test with a simulated golfer who misreads two of eight causes: more than half of 200 questions went to those two, and none was left out. Whether golfers learn faster this way has not been tested.
