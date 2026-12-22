# How a good caddy talks, and what MyCaddy does about it

Author: Nahid Hasan Rayan (NHR). December 2026. Re-check every source before citing it in a graded report.

## 1. What the research says

| Finding | Source | In the app |
|---|---|---|
| Knowing the player tells a caddie when to speak and when to say nothing | Donald and Winter, interviews with seven professional caddies | Talk level, and an always-on microphone that ignores talk not meant for it |
| Talk about other things between shots helps a player relax and refocus | Donald and Winter; Caddie Network interviews | Small talk, and memory of what the golfer likes |
| After a bad shot, put it in proportion and return to the routine | Donald and Winter | Short replies to "bad shot" that never analyse the swing |
| What helps one player irritates another | Donald and Winter | Learns each golfer's words, likes and most common request |
| Caddies help golfers pick targets, stay focused and keep confidence after setbacks | Lincoln, Leeds Beckett, St Mary's and Canberra study on flow | Routine cue, calm wording |
| Two-way communication keeps the partnership healthy | Loughborough report for HSBC, 2014 | Follow-up questions, "why?", corrections before saving |

These are small interview studies of professional golf. They guided the design. They do not prove that MyCaddy helps club golfers, which still needs testing.

## 2. What the Rules allow during a round

Rule 4.3a, as published by The R&A:

- A weather forecast, including its wind speed, is allowed. Measuring wind on the course is not.
- Audio unrelated to the competition is allowed. Audio used to block distractions or help tempo is not.
- Information gathered before the round may be used. Interpreting this round's playing information is not allowed.

In Competition the app gives the forecast, small talk, Rules facts, distances and scores. Open online answers and the golfer's own golf notes are blocked. That is stricter than the Rules need. A referee should confirm it.

## 3. Earbuds, watches and glasses

| Device | With the Android app today | What full support needs |
|---|---|---|
| Any Bluetooth earbuds or headset, AirPods included | Paired as normal audio, the caddy should be heard in them. The microphone used is normally the phone's own. Not yet tested on a phone | A small native Android module that routes the headset microphone |
| Apple Watch | No. It pairs only with an iPhone | An iPhone build, a Mac and a separate watch app |
| Wear OS and Galaxy Watch | No watch app | A separate Wear OS app |
| Ray-Ban Meta and Oakley Meta glasses | As Bluetooth audio, the same as earbuds | Meta's Wearables Device Access Toolkit. Its microphone uses the hands-free profile, 8 kHz mono. Country availability and publishing need checking first |

## 4. Limits

- The microphone works while the app is on screen. The screen is kept awake, which uses battery. Measure it.
- Speech must be installed offline for the chosen language in the phone's speech settings.
- Memory uses clear rules and word matching. It can be read, checked and deleted, and it can miss things said in unusual ways.
- The list that spots health details and secrets works on words, so it will not catch everything.
- Online answers can be wrong. They are free services with daily limits.

## Sources

- Donald and Winter, caddies' perceptions of their role in golfers' performance, St Mary's University repository, research.stmarys.ac.uk/id/eprint/5037
- University of Lincoln, how caddies help elite golfers, internalcommunications.blogs.lincoln.ac.uk
- Loughborough University, golf caddie report, July 2014, lboro.ac.uk
- The Caddie Network, taking on a new bag, thecaddienetwork.com
- The R&A, Rule 4, randa.org
- Open-Meteo documentation and terms, open-meteo.com (CC BY 4.0, non-commercial use up to 10,000 calls a day)
- MediaWiki REST API and access policy, mediawiki.org (Wikipedia text is CC BY-SA)
- Meta Wearables Device Access Toolkit, developers.meta.com/wearables
- Befrienders Kuala Lumpur, befrienders.org.my
