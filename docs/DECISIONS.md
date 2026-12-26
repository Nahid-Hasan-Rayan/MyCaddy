# Decisions

## D1. GPS accuracy is a 68% radius, not a sigma
Android reports accuracy as a radius that holds 68% of fixes. The hazard model needs a one-axis sigma, which is the radius divided by about 1.51 (`gpsSigmaFromRadius68`). Using the raw radius overstates GPS error by about 50%. Effect on risk is small (1 to 4 points in `tools/evidence/sensitivity.ts`), so this is a correctness fix, not a big lever. iOS does not state the confidence level, so it is treated the same until measured.

## D2. The club spread prior is the main lever
Moving the spread prior for a 7-iron from 8 m to 25 m changes a water hazard from 7% (low) to 16% (tight), and a bunker in the landing zone from 52% (high) to 23% (tight). The prior has to be checked against measured shots before any band is shown to a player. Until then the app should use the player's own shots as soon as there are about 5, and show the "learning" label.

## D3. Hazards need carry, advice needs total
Water and bunkers are cleared in the air, so hazard risk should use the carry distribution. Club choice and landing position use total distance. The engine takes one mean and spread per call, so the app passes carry stats for hazards and total stats for advice. Club priors that only give total distance need a carry estimate before hazard warnings go live.

## D4. Spread priors come from the within-5-yard rate
A published Shot Scope statistic says 14% of a 15 handicap's 7-iron shots finish within 5 yards of that player's own average (18.5% for scratch, about 12.5% for a 25). Fitting a normal curve gives a spread of about 28 yards (26 m) at 15. The figure includes wind, lies and elevation and a normal fit ignores heavy tails, so it is an upper-side prior. `spreadPrior` scales it with club distance and the twin replaces it with the player's own shots. A two-part mix of good strikes and misses needs real shot data to fit.

## D5. Rules check against Rule 4.3
Rule 4.3a(1) allows distance and direction information and bans elevation and interpreting that information (club or line advice). The USGA device guide also allows a chart of average club distances from prior rounds and weather or lightning alerts. So `club_chart` is allowed in Competition only when built from prior rounds, and the "devices banned" column matches a Local Rule that prohibits distance devices. Processed data from the current round stays blocked.

## D6. Hazard risk is two-dimensional
`assessHazards` now integrates the along and sideways spread over the hazard polygon, so side hazards count. `club.across` sets the sideways spread and defaults to the along spread. The depth-only value stays in `pDepth`.

## D7. The call is the option with the fewest expected strokes
`app/src/core/shot.ts` stands a grid of 91 landing points in for each club's spread and adds up what each would cost: a simple strokes-to-finish line by distance and handicap, plus a price for rough, trees, sand, water and out of bounds. The line and the prices are proposals, set so the calls look sensible on 18 real holes. They are not fitted to real rounds, and the "Why?" sheet says so. An aim leaves the straight line only when it saves 0.02 strokes or more, because smaller differences are noise. Published advice agrees that most missed greens are short, so a club that stops short pays a little for each metre.

## D8. Tokens
One token for each hole. The lowest score alone takes it, and a tie carries it to the next hole. Holes count in playing order and only when everyone has a score. Scores are gross, because partners have only a name in the app. Tokens are points, not money. The rule is ours and may change when the stakeholder confirms theirs (`playTokens`).

## D9. No slope, and ratings of mood only outside play
The course map has no heights, so the caddy says the data is missing. Rule 4.3a also bars elevation and a player's physical or mental state from devices during a round. Ratings of focus, confidence, stress and tiredness are therefore optional, off until agreed to, and asked for only before and after a round. They are not shown during play, never change a score, and are not used in advice or in the score estimate. A pattern is mentioned only after 10 rounds and always as a pattern, not a cause. `trial` in `app/src/core/checkin.ts` tests on later rounds whether a rating would have improved the estimate, and shows both errors.

## D10. No accounts and no server for scores
Rounds, statistics and estimates are worked out on the phone. A group plays on one phone, or on several through the relay, which keeps nothing.

## D11. Expected strokes instead of a trained shot policy
A deep Q-network needs many recorded or simulated shots from this golfer, which do not exist yet. The caddy's call compares a small set of clubs and aims by expected strokes on the map, which can be checked by hand and explained. Its spread for each club already comes from the golfer's own shots. The same states, actions and costs could later serve as a simulator and as the baseline a trained policy has to beat.

## D12. The margin shrinks only as fast as the error does
Averaging helps slowly, because one second's GPS error looks much like the next. Up to v0.19.0 the engine counted one more independent reading for every 5 s of standing still. For an error that fades with a 5 s time constant that is too generous: with 5 m reported accuracy, 10 s of waiting claimed 2.0 m when the error is really 2.45 m. `effectiveFixes` now uses the exact variance of a mean of such readings, and a test compares it with 20,000 simulated golfers (within 2%). On today's community map the whole give-or-take moves by about 0.1 m at most, because the map error of 8 m dominates. On a surveyed map it is up to about 0.3 m.

The 5 s itself is an assumption. If the M62's error fades more slowly, the margin is still too small, so the distance trial should log fixes at one marked point for ten minutes and measure it. The cap of four readings and the 2 m floor stay as a guard until then.

## D13. The app's own reader for paper cards
Google's ML Kit reads text on the phone, but its terms say that it sends usage metrics to Google, and it does not promise handwriting. That does not fit "nothing leaves the phone". The app therefore has a small network of its own (93 KB), trained on the MNIST digits drawn into scorecard boxes. The golfer marks four corners, which replaces the hardest and least reliable step, finding the table. A box below 90% certainty, or a score far from par, has to be looked at.

## D14. The lobby board holds no free text
Apple's and Google's rules for content from users ask for filtering, reporting, blocking and terms. The board avoids most of that by offering choices only: course, time, size, kind of round. The one free part, the shown name, is reduced to letters and checked against a short word list. Golfers can hide a group, organisers can turn away and remove. There is no way to report someone to us yet, which a public release in a store would need.

## D15. Asking takes no seat
Before v0.20.0 a waiting request took one of the four seats, so three strangers could have blocked a group. Now only players who were let in take a seat, six can wait, and the board gives a reference that works only while the group is open. The invite code reaches a golfer from the lobby only with the organiser's yes. Each group gets a new device id, so two organisers cannot tell that the same phone was in both.

## D16. What the counts mean
"Playing now" counts groups connected through the relay with at least one score and a phone heard in the last 20 minutes. Groups on one phone never touch the server, so they are not counted, and the screen says so.

## D17. The phone learns one voice; the shared detector is not retrained
Retraining the detector for one golfer needs a computer and that golfer's recordings. Learning a small layer on the phone needs neither, keeps the sound on the phone, and can be undone with one tap. The cost is a few more false calls.

## D18. A clear score is stored first and corrected afterwards
Until v0.20.1 every spoken score needed a yes. On a real round that made two turns out of one, eighteen times. Now a score is stored at once when the number, the hole and the golfer are clear, and the caddy says all three aloud. The event store keeps the history, so "undo" loses nothing. The yes stays for a guessed number, a score more than five over par, one that replaces another, another golfer's voice, and Competition.

## D19. Better understanding instead of a bigger speech model
Two larger models were compared with the present one. They were a little better on clear speech and worse far from the phone. Rules that know which golf words are mistaken for which others raised the right action from 52% to 77% on requests they had not seen, cost no download and run at once (`docs/evidence/understanding.md`).

## D20. A ball flight of the app's own
Launch monitor apps need a device. The twin needs only the distances and spreads the app already keeps: it finds the speed and the face spread that would leave the same pattern, then flies the ball. Four numbers, fitted to published averages and tested on others, are easy to check and explain (`docs/evidence/twin.md`).

## D21. Reinforcement learning where it can be checked
Three small learners fit a phone and a student project better than a deep network: Thompson sampling chooses the next question in the lab, Thompson sampling compares tee clubs, and the strokes needed from each place were learned from rehearsed holes. Each can be compared with a simple rule, and D11 still explains why a deep Q-network waits for real data.

## D22. The lab and the rehearsal are locked during a round
Rule 4.3a does not allow a simulation to help with a shot during a round. A changed twin is used in the rehearsal only. Advice on the course always uses the logged one.

## D23. Rest in silence
Most of a round is quiet. The listening now sleeps through it and wakes on any sound a little louder than the background, set low on purpose, because missing a golfer is worse than a little more battery.

## D24. A second pair of ears for thunder and sirens, never a storm detector
The microphone is already open for the caddy's name, so the same sound can be checked for thunder and sirens at little cost. A ready sound model was chosen over rules of our own after measuring both (`docs/evidence/sky.md`). It can be wrong, so it asks instead of ordering, and the golfer can say "all good". It cannot cut a confirmed 30 minute wait short, because a tired golfer is not a good judge of lightning. It listens only during a round, only while the microphone is on, and can be switched off.
