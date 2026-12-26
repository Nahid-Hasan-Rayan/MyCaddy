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

**Cutting in, with the real Android code** (`Session.kt`, `Wake.kt`, `Level.kt`) run on a computer with a pretend microphone, 100 clips each, the caddy's voice left in at 6 to 20 dB under the golfer: "stop" 82, "Hey Mango" 95. (On a real phone the caddy's voice is much louder than that, so these two numbers were too kind. See the last part of this page.) The caddy's voice alone cut itself off in 4 of 100 long answers. The Stop button always works.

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

## v0.18.0: tested the hard way

On the M62 the name was often missed and "stop" hardly worked. The first test had mixed the caddy's voice in 6 to 20 dB under the golfer. From a loudspeaker beside the microphone it is about as loud as the golfer. The test was made again with new clips: 370 spoken by computer-made voices not tuned on, half accented, made higher or lower, with echo, thin microphones, noise and quiet recordings. The real Android code ran on them.

| | v0.17.0 | v0.18.0 |
|---|---|---|
| Name, said as "Hey Mango", "Mango", "Hi Mango" or "Okay Mango", first try, 160 clips | 81% | 99% |
| Cutting in with "stop", "pause", "wait", "enough" or the name, the caddy 14 dB quieter, 50 clips | 64% | 84% |
| The caddy 6 dB quieter, 50 clips | 40% | 76% |
| The caddy 3 dB louder, 50 clips | 18% | 48% |
| The caddy cuts itself off, 60 of its own lines | 0% | 10% |
| Other sentences taken for the name, 300, many chosen to sound alike | 2% | 6% |

What changed: the ears were trained again with the caddy's voice from 20 dB under to 9 dB over the golfer, with "pause", "wait" and "enough" as well as "stop"; the written words are searched too; and each of the caddy's recordings was played to its own ears once, so a line that sounds like "stop" makes them ask for more while it is said.

**The cost.** It now stops itself now and then, and "hey man" can wake it. "Go on" carries on with the answer.

**Limits.** The v0.17.0 and v0.18.0 columns use the same clips. The thresholds were chosen on them, so expect a little less. How well the M62 takes the caddy's voice out of the microphone is not known, so which of the three rows applies is not known either. Earphones avoid the problem. No real person has been measured.

## v0.19.0: "Hey", and the words after it

On the M62 the app seemed to hear only "Mango". On the 160 clips above, the detector caught "Hey Mango" 56 times of 56, but "Hey" was never written on the screen, because the app filled in the bare name. It now writes "Hey Mango" whenever the name wakes it by sound, also when only "Mango" was said.

The words after the name were the real loss. Two new sets of 200 spoken golf requests (20 wordings, half accented, with noise and echo, all computer-made voices) went through the real Android code. The second set was made after the last change to the rules and was not tuned on.

| | v0.18.0 | v0.19.0 |
|---|---|---|
| Set 1, understood | 50% | 68% |
| Set 1, asked back "Did you say...?" | 12% | 13% |
| Set 2, understood | 54% | 74% |
| Set 2, asked back | 13% | 10% |
| Set 2, a wrong action | 5% | 6% |

"Understood" is the right request, or for a score the right read-back. Part of the gain is that questions such as "how do I play this hole?" had no answer before. A wrong action is mostly a score read back wrongly, which is not saved without a yes.

What changed: after the name, two streams write the sentence, one from the name on and one that never stopped, and the one that means something is used. This doubles the work for the few seconds after the name. The effect on the M62's battery and speed has not been measured.

## v0.19.2: it answered itself, and then went deaf

On 25 December the M62 showed the caddy's own sentence as if the golfer had said it, and answered it. Four faults were behind it.

| Fault | What it did | Now |
|---|---|---|
| The sound player was let go without being paused, and letting go alone does not stop the sound | "Stop" ended the answer only inside the app. The caddy talked on, and the microphone opened while it did | Paused first, then let go |
| Words after the name were never checked for echo, and echoes under four words were let through | "Hey Mango, people will argue about the best forever" and "remember that" were answered | Every sentence is compared with what the caddy has just said (`echo.ts`). What the golfer adds after the echo is kept |
| The microphone opened 0.08 s after the last word | It caught the tail of the sentence | 0.35 s |
| A dead microphone was looked for after 10 to 15 s, and after one failed restart only after 60 s, then 5 minutes | It seemed to have stopped listening for good | Real sound is checked for every second. No sound for 4 s opens it again, the third try restarts the engine, and it never gives up (`keeper.ts`) |

A name known only by its sound while the caddy speaks now holds the sentence. If nobody goes on, the caddy finishes it.

**Before and after.** The whole app ran in a browser with a pretend microphone and the same random faults for both: dead microphone, engine errors, its own voice, a doubled name.

| 40 rounds | v0.19.1 | v0.19.2 |
|---|---|---|
| Answered its own words | 6 | 0 |
| Answered the next question in the end | 40 | 40 |

The screenshot's two mistakes were played to both versions: v0.19.1 made both, v0.19.2 neither. In the Android code, cutting in works as often as before (47 of 75, 30 of its own lines, 3 false).

**Test it on the phone.** Settings, "Try saying Hey Mango", "Test everything" plays a line, checks that the microphone heard it, and checks that the sound really stops. Run it before a round or a demo.

**Limits.** None of this has run on the M62 yet. Cutting in over a loud caddy still works only about half the time, so the Stop button is the sure way. No real voice has been used in training.

## v0.20.1: it learns the golfer's own voice

On 26 December the M62 showed four things: the name was missed, the microphone gave only silence, "Restart" gave up after 20 seconds, and the caddy answered its own "meters" and "three".

**Learning a voice.** The golfer says "Hey Mango" six times. Each recording is played to the detector four times with different noise. A small set of weights over the middle of the network learns to tell those moments from 3,000 moments of other people's talk (`Mine.kt`, `tools/wake/own.py`). It counts only where the general detector already half agrees, so it widens the net for one voice and not for everything.

Measured with the real Android code on 15 computer-made voices, each once as it is and once much higher or lower and through a poor microphone. 20 of these 30 were run, 24 calls each, in noise:

| | Not taught | Taught |
|---|---|---|
| Calls caught, first try | 89% | 95% |
| The hardest voice | 71% | 79% |
| Other talk taken for the name, many sentences chosen to sound alike | 5.7% | 7.2% |

Six recordings of other sentences were refused. When two of six were something else, those two were left out.

**A mistake found on the way.** The first version took 36% of other talk for the name. The recordings began in perfect silence, so "sound begins" had been learned as part of the name. They now begin with two seconds of noise.

**The microphone** (`Mic.kt`). It was opened and closed for every sentence, and one that never answered blocked everything after it. Now one thread owns it and nobody waits for it. In the pretend phone it was heard again on the first try after each of these: a read that never returns, perfect silence from one source, a dead object, a refused source, every second microphone silent. A restart took 0.1 to 0.6 s, also with a hung microphone.

**Its own words.** The two mistakes in the screenshots were played to both versions in a browser. v0.20.0 made both, v0.20.1 neither. In 40 rounds with random faults it answered itself 0 times and answered the golfer 40 times.

**Limits.** Which of the microphone faults the M62 had is not known, so all of them are handled. "Share the voice check" now says how often the microphone was mended and whether another app had it. No real voice has been measured yet.
