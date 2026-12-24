# How well the app's own ears hear

**Method.** `sherpa-onnx` 1.12.26 with the Kroko streaming English model, set as in `Engine.kt`: 16 kHz, 100 ms blocks, a sentence ends after 0.5 s of quiet. Clips were made with the VITS VCTK voices (109 speakers), at three speeds, each played once clean and once with wind-like (pink) noise at 10 dB. The words were then given to the app's own code (`calledIn`, `turn`). A request counts as understood when it leads to the same action as the right text would.

| Set | Woke on NHR | Woke by mistake | Understood |
|---|---|---|---|
| 1, before any change | 115 of 126 (91%) | 0 of 88 | 171 of 200 (86%) |
| 2, new clips, after fixes from set 1 | 111 of 126 (88%) | 0 of 88 | 182 of 200 (91%) |
| 3, new clips and new sentences, after fixes from sets 1 and 2 | 159 of 168 (95%) | 0 of 96 | 181 of 240 (75%) |

In set 3 most misses were two words: "which club" written as "witchclub", and "birdie" as "buddy". They were fixed afterwards, so set 3 no longer counts as unseen.

**Speed.** The answer to "has the sentence ended" comes about 1.4 s after the last word (median). Decoding takes about 3% of real time on one server core. The time on the M62 has not been measured.

**The Android code itself** (`Session.kt`, `EarsModule.kt`) was run on a computer with the real engine and a pretend microphone: a long session, a single recorded phrase, ten quick restarts (never more than one microphone open), silence, a refused speech source, and no microphone.

**Later finding (24 December).** These voices were mostly native speakers, so the table is too kind. With accented voices the name was heard in about half the clips. See `wake.md`, which replaces the first column.

**Limits.** The voices are made by a computer. Real golfers, real wind, distance from the phone and accents such as Bangladeshi or Malaysian English have not been measured. A field test with real people is still needed.
