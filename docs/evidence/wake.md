# "Hey Mango" and "stop": how the name was chosen and how well it is heard

**What went wrong before.** The earlier test (`ears.md`) used mostly native speakers. Played again with accented voices, "NHR" was written correctly in 18 of 32 clips close by and 7 of 32 far away. Three letters are short, and every accent says them differently.

**Choosing the name.** Small detectors were trained in the same way for three names and tried on 200 clips each from speakers they had never heard, with noise and echo. False alarms are out of 860 other sentences, many chosen to sound alike.

| Name | Caught | Accents only | False alarms |
|---|---|---|---|
| **Hey Mango** | 100% | 100% | 43 |
| Hey Sunny | 99% | 99% | 61 |
| Hey Caddy | 98% | 96% | 71 |

"Hey Mango" won on all three. It also is not a word golfers say on a course, and "caddy" is.

**The final detector.** Google's speech embedding with a small network on top, trained by `tools/wake/train.py` on about 1,000 computer-made voices, with outdoor sounds, echo, distance and the caddy's own voice mixed in. Two moments in a row must agree. Measured on held-out speakers, one try each:

| | "Hey Mango" | accents only | "Stop" | accents only |
|---|---|---|---|---|
| Ordinary noise | 96% of 300 | 93% of 120 | 96% of 249 | 92% of 100 |
| Far away, windy | 95% | 93% | 94% | 87% |
| 0.45 h of other talk | 4 false alarms | | 13 | |
| 2.2 h of recorded outdoor sounds | 8 false alarms | | 9 | |

"Stop" is listened for only while the caddy speaks. "Mango" without "Hey" is not picked up while waiting (2 of 100). In a talk that is already going it works. Words such as "hey man" and "hey Monica" can set it off. After a near miss, less is asked for a few seconds, so a second try is easier. That gain is not in the table.

**Cutting in, with the real Android code** (`Session.kt`, `Wake.kt`, `Level.kt`) run on a computer with a pretend microphone, 100 clips each, the caddy's voice left in at 6 to 20 dB under the golfer: "stop" 82, "Hey Mango" 95. The caddy's voice alone cut itself off in 4 of 100 long answers. The Stop button always works.

**After the name.** The same code, 310 clips of "Hey Mango" and a request, half of them accented, all with noise: the name was caught in 294, and the request led to the right action in 207 and to the right question ("Did you say...?") in 14 more. That is 67% right and 5% asked. **Understanding strong accents in noise is still the weakest part.** Three other free speech models were tried on the same clips and were not better.

**Matching by sound** (`soundalike.ts`): understood 106 of 150 noisy requests, against 94 without it. None of 524 unrelated sentences was turned into an action.

**Limits.** Every voice here is made by a computer, and the sounds are recordings. Real people, the M62's microphone, its echo removal and battery use have not been measured. The numbers are for comparing versions, not a promise. On iPhone the name is read from Apple's written words instead, and only the button stops the caddy.

## A word to restart it

Each word was spoken by 28 computer-made voices, half of them strongly accented, with noise, and read by the app's engine. "Understood" is after the usual misspellings were added, on voices not used to find them.

| Said after the name | Understood |
|---|---|
| wake up | 22 of 28 |
| refresh | 21 of 28 (26 after three more spellings from the same clips) |
| restart | 18 of 28 |

"Reset" and "reboot" were almost never written correctly, so the app does not suggest them.

**The Android code** was run on a computer with the real engine and a pretend microphone: 50 restarts in a row, some in the middle of a sentence and some with a new session started while the engine was loading. The name and the word after it were understood afterwards, never more than one microphone was open, and memory stayed at about 0.2 GB. A restart took about 3 seconds there. The time on the M62 has not been measured.

**Limits.** No word can reach a microphone that is dead, so the button and the self-check are there for that. When a phone call or another app holds the microphone, a restart cannot take it back. How long the self-check waits is a proposal, not yet tried on a course.
