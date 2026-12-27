# Evidence and limits

MyCaddy, by Nahid Hasan Rayan. What is claimed, how it was checked, and what is still open.

## Evidence

| Claim | Method | Result | Where |
|---|---|---|---|
| Logic is correct | 898 automated tests, tagged with requirement IDs | all pass | `npm test`, `vitest.app.config.ts` |
| A conversation never stores a doubtful score, or replaces one, without a yes | turn-by-turn dialog tests, including several golfers and voice matches | all pass | `app/test/dialog.test.ts`, `app/test/golfAsk.test.ts` |
| Voice features are computed correctly | MFCCs against `python_speech_features` | within 0.05 | `app/test/voiceprint.test.ts` |
| Voice ID tells golfers apart | synthetic voices, 4 speakers, 4 styles, clean and noisy | 26 of 32 right, 3 wrong, 3 unsure | `app/test/voiceprint.test.ts` |
| No voice recording is kept | every enrolment and identification clip deleted after measuring | 0 left | `app/test/voiceId.test.ts` |
| Compass walk turns with the golfer | turning right moves you off the line, turning round walks you back | all pass | `app/test/fieldWalk.test.ts` |
| Tests catch real mistakes | 207 planted bugs (mutation testing), 136 of them in app code | 207 caught; before tests were written for them, some were not, and the page says which | `npm run quality:mutate`, `docs/evidence/planted-bugs.md` |
| The ball flies like a real one | 11 published tour averages and 8 curve examples not used in the fit | carry 1.6% off, curve 0.8 yards off | `engine/test/flight.test.ts`, `docs/evidence/twin.md` |
| The suggestions lower the score | 40 simulated rounds of 18 real holes for each of 3 handicaps | 2.3 to 2.7 strokes lower than aiming at the flag. In a longer run, no better than sensibly aiming down the middle | `tools/evidence/rehearse-eval.ts` |
| Listening costs little in a quiet place | the phone's own code on a computer, 40 s of quiet | 100 ms of work, 4,820 before; same words written down | `docs/evidence/BATTERY.md` |
| No invented numbers | 500 fuzzed model replies through the number guard | 0 got through | `tools/fuzz` |
| No message leaks past the rules | every message type × mode × device flag | 0 leaks | `engine/test/rules.audit.test.ts` |
| No lost scores in a group | 4 simulated phones, a dropped phone and a relay restart, against the real relay | 0 lost | `app/test/lobby.e2e.test.ts` |
| No lost scores on the phone | 20 simulated kill-and-restart cycles | 0 lost | `app/test/core.test.ts` |
| Hazard maths matches hand working | independent cases computed by hand | match | `tools/evidence/hazard-cases.test.ts` |
| Demo walk is sound | every hole of the course gives a reading from tee to green | 18 of 18 | `app/test/fieldWalk.test.ts` |
| Relay is hardened | live probe of limits, origin, floods and guessable ids | all checks pass | `npm run quality:probe` |
| **Distance accuracy on a course** | 15 or more tape-measured points | **not yet measured** | planned before the code freeze |

Simulated results are labelled as simulated everywhere. No result from real golfers is claimed.


## Limits and open questions

- **Field accuracy is unproven.** The software can be correct and still show a poor distance if the phone or the map is wrong. A tape-measured walk is the next step.
- **Rules readings are our own.** Rule 4.3a and Local Rule G-5 readings need a referee or the Malaysian Golf Association.
- **One phone model.** Tested on a Galaxy M62 with Android 13. iPhone is a design target only.
- **Simulated learning results.** The twin, learner and drift figures come from simulated golfers with stated assumptions.
- **Course data.** The map and the scorecard differ on holes 1, 14 and 17. Hazards were traced from imagery.
- **Malay wording** has not yet had a native speaker's review.
- **Thunder and sirens were tested on recordings, not on a course.** 40 of 40 thunder clips and 38 of 40 sirens were heard, with 4 wrong calls in 6.6 hours of other sounds (`docs/evidence/sky.md`). A hand-held air horn may be missed. It is a second pair of ears, not a storm detector.
- **Voice ID is tested on synthetic voices only.** Telling apart two similar voices, and spotting a stranger, are the weak points; the read-back is the safety net. Real accuracy needs consented recordings from golfers.
- **The twin is simulated evidence.** The flight matches published averages, but the off-centre, lie, bounce and mishit rules are proposals, and no launch monitor has been used.
- **Hands-free listening** uses more battery, and some Android phones play a short tone each time listening restarts.

