# Cutting in: when is "stop" really "stop"?

On the M62 the caddy sometimes stopped in the middle of a sentence although nobody had asked it to. This page is how that was reproduced and what was changed in v0.24.0.

**The test.** The app's own Android code (`Session.kt`, `Wake.kt`, `Echo.kt`) ran on a computer with a pretend microphone. The caddy's sentence came through a small, distorted loudspeaker, with room echo and noise.

- *Room:* 80 sentences with other people talking over them, 12 and 6 dB quieter than the caddy and as loud as it. Nobody says "stop", "wait" or the name. 240 recordings.
- *Golfer:* 11 sentences with one golfer saying "stop" over them, from 12 dB quieter to 6 dB louder. 44 recordings.

| | v0.23.0 | v0.24.0 |
|---|---|---|
| Room: the sentence was ended by mistake | 20% | 4% |
| Room: the sentence was held for a moment, then went on | - | 19 holds in 100 recordings |
| Golfer: one "stop" ended it | 68% | 52% |
| Golfer: a second "stop" within 8 seconds | not counted | ends it, whatever the ears were sure of |

**What changed in v0.24.0.** `core/cutting.ts` asks how sure the ears were. At 0.9 and above the sentence ends. Below that it is held, and ends only if the written words agree, also nearly ("stuff", "stub"), or if it is said again. After 1.4 seconds with no second sign it goes on from half a second before. Words alone count only when they are nothing but the request. The name works the same way: something like it, followed by words the caddy can do nothing with, no longer ends the answer.

**Limits.** All voices are computer-made, and the 0.9 and the 1.4 seconds were chosen on these same recordings, so expect a little less. The Stop button is still the sure way.

**v0.24.1.** On the phone the holds themselves were heard as a broken voice. A doubtful "stop" or name no longer pauses anything: the sentence goes on, and the second sign, within 8 seconds, ends it. What counts as sure did not change, so the 4% and 52% above should hold; they were not measured again.

**The position.** 60 simulated walks, with errors that last 5 seconds, as the GPS model assumes:

| Speed, phone accuracy | Behind before | Behind now |
|---|---|---|
| 1.4 m/s, 4 m | 38.2 m | 3.8 m |
| 1.4 m/s, 8 m | 36.3 m | 4.7 m |
| 1.4 m/s, 15 m | 32.7 m | 5.4 m |
| Standing still, 4 m | 1.4 m off | 1.4 m off |
| Standing still, 12 m | 4.5 m off | 7.8 m off |

Under trees, standing still, it is now less steady, because a slow walk and a wandering signal look alike. The give-or-take is wider there and says so.
