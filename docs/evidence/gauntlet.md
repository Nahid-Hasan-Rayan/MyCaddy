# Random and hostile questions (v0.17.0)

People who try the app for the first time ask it about anything but golf. This page records how that was measured.

## Questions that have nothing to do with golf

2,020 real questions people asked other assistants (CLINC150), none of them used to build the app. The app was in the middle of a round, which is the hardest case.

| What happened | Before | Now |
|---|---|---|
| Taken as a golf request, a golf answer or a score | 202 (10%) | 67 (3.3%) |
| A golf "did you mean" about something else | 255 (13%) | 24 (1%) |
| A fitting general answer | not counted | 140 (7%) |
| "I haven't learned that" or "I didn't follow" | the rest | 1,789 (89%) |

Most of those questions ask for bank accounts, bookings or messages, so an honest "no" is the right answer. The general replies were read by eye in samples, not marked one by one.

## Golf still understood

| Set | Right | Offered as a choice |
|---|---|---|
| Final list of golf requests in new words, 107 | 77 | 17 |
| Same list before this change | 79 | 18 |
| Learned list, 169 | 169 | 0 |

So being harder to fool cost two of the 107.

## Spoken, not typed

Computer-made voices with added noise, played into the same speech engine the app uses, starting after the name. "Right" means the same answer as the typed question.

| Set | American and British style voices | Strongly accented voices |
|---|---|---|
| 40 questions not used before, 120 clips | 35 of 40 (88%) | 45 of 80 (56%), and 5 more offered the right question |
| The same clips after three small fixes, so no longer unseen | 35 of 40 | 48 of 80 (60%) |

The accented voices are the hard case: often the engine writes nothing like the sentence ("What is meshy noni" for "What is machine learning"). When a question is only half caught, about 190 often asked ones are found by their sound. If it is less sure, the caddy asks "Did you say ...?".

## A list written to break it

About 330 questions were written by hand: trick sums, "ignore your instructions", insults, impossible scores, questions about itself, two questions at once. They were used to find and fix weak answers, so they are not a fair score. `app/test/gauntlet.test.ts` keeps the important ones.

## Limits

- General knowledge is a fixed list of about 300 lasting facts. Outside it, the app says it does not know.
- Speak clearly, close to the phone. No real person has been measured yet, and a loud classroom is harder than these clips.
- Jokes and general facts are in English. In Malay the main replies are there, and the rest is said to be English only.
- Humour never comes with an injury, a storm, or words that suggest someone is in danger.
