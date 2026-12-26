# Thunder and sirens: what the phone can hear

**What it is.** While the microphone is on during a round, `Sky.kt` looks at the last five seconds of sound every two and a half seconds, on a slow thread of its own. A small sound model inside the app (CED-tiny, 6 MB) says how much it is like thunder or a siren. Only that number reaches the app. No sound is kept, and nothing leaves the phone.

**Method.** The real `Sky.kt` and the real model file, run on a computer. 2,000 recordings from ESC-50 in 50 kinds of sound, 150 clips of speech and 100 of made wind. Each clip was put at a random loudness, down to about 30 times quieter, into 11 seconds of faint background noise. The recordings were used for measuring only. Nothing from them is in the app.

| | Heard | Wrong calls in 6.6 hours of other sounds |
|---|---|---|
| Thunder, usual limit 0.35 | 40 of 40 | 3 (wind twice, waves once) |
| Thunder, limit 0.20 when storms are in the forecast | 40 of 40 | 14 |
| Siren, limit 0.35 | 38 of 40 | 1 (a chainsaw) |

With wind as loud as the thunder itself, about 8 in 10 were still heard at a limit of 0.25.

**A first try that did not work.** Ten hand-made rules on loudness, pitch and rhythm found about 3 in 10 thunder clips, so they were dropped.

**What this does not show.**
- The limits were chosen on these same recordings, so results on new sound will be somewhat lower.
- Nothing was measured on the phone, outdoors, or in a pocket or bag.
- The siren clips are mostly emergency vehicles. Computer-made air horns were often missed, so a hand-held horn at a club may be missed too. Short blasts are not counted, and the caddy does not claim to know which signal it was.
- Distant thunder is often lower than a phone microphone picks up. It is a second pair of ears, never a storm detector, and the club siren always decides.

**What the caddy does with it.** It says that it *thinks* it heard something, where to go, and "say, all good" if it was something else. After "all good" it needs a clearer sound, twice, for ten minutes. A second sound with no answer stops play. Once thunder is confirmed, "all good" does not cut the 30 minute wait short; only "all clear" does.

## Heat and water

The forecast is for the course, not for the golfer's position, and only with online answers switched on. When it is hot, or 2 degrees hotter than last told, the caddy says so and then reminds: every 15 minutes in danger, 20 in extreme caution, 30 in caution (NOAA heat index bands). US worker safety advice (NIOSH and OSHA) is a cup of water every 15 to 20 minutes in the heat; the 30 minute step is a proposal. Without a forecast it uses the values set in Safety, and without those only the time of day, and then it gives no numbers.
