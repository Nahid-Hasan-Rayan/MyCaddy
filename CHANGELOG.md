# Changelog

MyCaddy, by Nahid Hasan Rayan. Newest first.

## v0.26.2: small corrections

- The cards for reminders had a Malay button, "Batal", on an English page. They now follow the language of the app.
- The library that carries the group server's messages is updated, because of a new advisory (`ws` 8.23.4).
- Four tests for places where a random change to the code had gone unnoticed: the chance of water under "Why?", the range of the next round, how often the forecast is asked for, and "siren" for "thunder" in Malay.
- What the recording of 31 December showed, counted request by request, is in `docs/evidence/phone.md`.

## v0.26.1: tested in my room

I recorded ten minutes of use on the M62 on 31 December and fixed what went wrong.

- **Listening could die until a restart.** The app asked Android for the microphone permission before every listen, although it had it. One lost answer blocked every later one. It is now asked once. A second check notices when nothing is listening for words and opens the ears again.
- **Reminders, timers and alarms.** "Remind me in 30 minutes about this", "set a timer for 10 minutes", "remind me on hole 5 to drink water". They are said aloud in the app and come as a notification when it is closed. After a phone restart, open the app once.
- **More is said aloud.** Saved scores, changes, pages, modes, the time, the date, sunset and the forecast, in English and Malay.
- **The dark screen.** "Turn off the screen" also works from the chat, and talking keeps the screen on.
- **Misheard words from the recording** now work: "darn on the screen", "Bahasa Malai", "call triple me". "What is a body" explains birdie and bogey.
- "Yes" goes on with the story after a sentence I did not follow, and "what is my score on hole one" answers for that hole.

## Website, 30 December 2026

- The browser app no longer says that voice is not working. It has no microphone.
- The demo walk stops at the green, and the page fits narrow phones.

## v0.26.0: a caddy that knows its game

**It can present itself**
- "Introduce yourself", "explain the app", "what makes it unique", "why is it reliable", "how were you built" and "what can't you do" have proper answers, in English and Malay. "Tell me more" and "yes" go on with the next part. The first and the last scene of the demo use them.

**It knows more golf**
- 93 new answers, matched by the words of the question before anything is guessed: how to start, breaking 100, 90 and 80, draw, fade, spin, low and high shots, every kind of club, handicap sums, strokes gained, launch numbers, etiquette, the majors, the tours and the Ryder Cup. Of 135 common golf questions tried on the version before, about a third went to a wrong page, a wrong answer or a strange "did you mean".
- Advice among them stays behind the Rules gate in Competition.

**Heard on a real phone on 27 December, and put right**
- "Tell me about the app" gave a rule about distance devices. "Tell me the time" and "check the time" were not understood. "Lap shot", "two short lab" and "triad option" open the Shot Lab. "Why driver" is the question why. "I am not playing now" no longer reads out the score.

**The repository**
- The full README is back, with the swinging golfer on top, and with the browser version and the self-running demo added.
- The website is published with current versions of the Pages actions. The old ones could no longer hand over the finished site.

## v0.25.0: calm

A recording of the whole demo on the Galaxy M62 was gone through second by second. Six layers were stacked on the hole screen, and the map had a fifth of it.

**A quieter app**
- **The map comes first.** The demo is one line, the microphone is one line, and the hole's name, par and length share one. In the demo about twice as much of the map is visible as before.
- **One place for the microphone,** the bar at the bottom, on every page. The copies at the top and beside "What club?" are gone.
- **Softer woods.** Fewer and paler trees, so the hole and the numbers stand out. Red is kept for danger, the flag and "stop".
- **Improve has three parts:** Simulate, My game and Practice. No more row of seven buttons that runs off the screen.
- **A short first screen:** course, expected score, weather, who is playing, tee off. Everything else is under "Round options".
- Long explanations in the Shot Lab fold away, and rehearsing has one switch for the hole.

**A better demo**
- **It can run by itself,** all sixteen scenes in about three minutes, with a button or "play the demo by itself". "Pause" holds it.
- The notes for the presenter open with a tap, and the question to ask is shown in the microphone's own line.
- "End the round", "finish" and "I'm done" end the demo. Before, they ended the round and left the demo standing.
- Requests to join are announced only in the lobby scene, and an alert no longer lies under the bar.

**What was misheard, and is now understood**
- "How far do I heat my 7 item" is a 7 iron, and never a score of seven. A club on its own is an answer to "which club?"
- "Joy and Farid" and "join me lean" are Farid and Mei Ling, found by sound among the groups in the demo's lobby.
- "Who is winning" opens the leaders from any page. The microphone can be called back by name after it was turned off in the demo.

**The repository**
- A shorter README, the long version in `docs/ENGINEERING.md`, the measurements and limits in `docs/EVIDENCE.md`, and forms for problems and pull requests.
- **The app runs in the browser** at nahid-hasan-rayan.github.io/MyCaddy/try.html.

## v0.24.1: steady

**Faults seen on the Galaxy M62, and what caused them**
- **The caddy's voice broke up.** On every doubtful "stop" or name it paused and started again. It now talks on without a break, and ends when you say it clearly, or twice.
- **"Finding you" that never ended, also in the demo.** The simulated position waited for the step counter and the compass. It starts at once now, and they join in when they are ready.
- **A plain, white map.** It was drawn plainly on a warm phone and with battery saver. The full map is always shown now.
- **Stuck while walking.** The best club was worked out again at every step. It is worked out when you stand still, and the trees of a hole are placed once.
- **The caddy was deaf in the demo.** The microphone was off. It is on from the first scene.

**New**
- **You are always on the course.** Without GPS after six seconds, or far from Bukit Jalil, you start on the tee and your steps and compass move you. The page says that the position is simulated, a round far away never counts, and shots without a position are not measured. The real position takes over by itself.
- **The demo by voice.** "Next", "back", "scene five", "start the demo", "end the demo", also while the caddy talks.
- **The screen by voice.** "Turn on the screen", "turn off the screen". Asking for a page wakes the dark screen too.
- "Home", "my rounds" and "go to Mango" open their pages, and "hit it again" and "hit the shot" work in the simulator.

## v0.24.0: a demo that runs itself, and a caddy that finishes its sentences

**Faults found by testing, and what caused them**
- **The caddy stopped itself in the middle of a sentence.** Other people talking were taken for "stop". In a simulated room full of talk that ended one sentence in five. A doubtful "stop" now only holds the sentence for a moment, and it goes on, half a second back, when nothing confirms it: one in twenty-five. The price: over the caddy's own voice, "stop" once is enough about half of the time instead of two thirds, and the second one ends it.
- **"Hit it again" did nothing.** On a warm phone, or with battery saver, all movement was switched off, also what the golfer had just asked for. What is tapped now always plays.
- **The simulations were locked during a demo,** because a demo round looked like a real one. Demo rounds are now their own kind, and never count.
- **Distances fell behind a walking golfer, by up to forty metres.** The average did not notice a slow walk. It does now.
- **The position could freeze.** A phone that goes quiet is asked again by itself, also after the app was in the background.
- Four golf answers that leaned towards advice in Competition, and two that described an older version, were put right.

**New**
- **Demo mode.** Sixteen scenes with one arrow, from the first screen. A group that fills up, a forecast, a golfer with a history, and everything of yours back at the end.
- **A map that looks like the course:** mown fairways, shaded water and sand, woods, a golfer who glides instead of jumping, and a close view. The trees are drawn for looks, and the app says so.
- **Precise position,** by a button on the map or "refresh the GPS".
- **Weather.** The next hours on a card, and a warning before rain, a storm or strong wind. Off until you turn it on.
- "Next scene", "previous scene" and "finish the demo" by voice.

## v0.23.0: one voice, a cooler phone, and nothing forgotten

Two days on a Galaxy M62, and what they showed.

**The voice**
- **One calm voice, always.** The phone's own voices are gone from the app. A name that was never recorded is left out, a sentence that would lose its number is not said, and the words are on the screen.
- **It no longer goes faint in the middle of a sentence.** The caddy lowered its own voice whenever it thought it might have been called, and its own voice was setting that off.
- **It hears "stop" while it talks.** The app knows which sound it is playing, so it takes that sound out of the microphone. In simulated rooms "stop" is heard on the first try about twice as often as before.
- **English and Malay, back and forth, in the same voice.** "Speak Malay", "cakap bahasa Inggeris". More than a hundred golf answers now exist in Malay.

**The conversation**
- **Nothing is lost when you scroll up.** The whole conversation is there, by day, kept encrypted on the phone until you delete it.
- A quieter screen: three quick questions, one line to type in, and nothing else in the way.

**A cooler phone**
- **A dark resting screen.** After 45 seconds without a touch: black, with the distance and the time. The caddy goes on listening.
- The microphone's rings rest while it only listens, and the app does less when the phone says that it is getting warm.

**Looks**
- The swing is now a lit, solid golfer at tour tempo, with motion blur. The ball trail is one smooth ribbon over a fuller landscape.
- Warmer colours, softer shapes, and terms you can take in at a glance.

**From the first phone test**
- **"Call triple nine" opens the emergency page,** with the call buttons at the top, also when it is written as "called triple nine", "nine nine nine", "one one two" or "call people now".
- **"I don't feel good" is taken seriously.** It was kept as a note.
- **"Turn it on?" "Turn it on."** A yes in the question's own words now counts.
- **New answers:** how long you have been playing, what score to aim for, the rules in short, what par means, and how to use the app.
- **Shot Lab and rehearsal by voice,** also when they are misheard. During a round it says why they are locked.
- **Half-heard words are not guessed at.** "One" alone is no longer offered as a hole in one, and "top" is "stop".

## v0.22.0: a twin you can practise with

- **Shot Lab.** A ball flight worked out from gravity, drag, spin and wind, shown as a television tracer with live numbers, or from the side and from above. Ten shots to try, five dials for the swing, and wind, temperature, ground and lie.
- **How to hit it.** For each club at your own speed: set up, swing, strike and face, with a swing that plays at tour tempo or slowed down three times.
- **Read it.** See a flight, name the cause. A small learner picks the next question from what you miss, and lets old answers fade.
- **Rehearse a hole** before the round, on the real map. Up to three ways to play each shot with their expected strokes, your own idea judged by the same rule, and at the end what every shot cost.
- **Your twin, or a changed one.** Distance, spread, usual miss and shape, on a good day or a bad one.
- **The twin learns faster.** Clubs teach each other, and old shots fade. For simulated golfers the whole bag was 5.0 m off after nine shots, against 8.9 m before.
- **Less battery.** In a quiet place the listening does about 98% less work. GPS slows down while you stand still.
- **"I think I heard thunder."** During a round the caddy listens for thunder and sirens, says where to go, and carries on when you say "all good". A second one with no answer stops play. Thunder with no flash now stops play too.
- **Water, by the forecast.** With online answers on, it tells you how hot the course is, speaks up when it gets hotter, and reminds you to drink every 15 to 30 minutes. Say "I drank some water" to start the time again.
- **Rehearsing is quicker.** A page that used to stop a slow phone for two seconds now takes a fifth of one.
- **A calmer Improve page,** switches that glide, starters on the Caddy page, and a credit line on every page.

## v0.21.0: say it your way, once

- **Scores by voice, stored at once.** "I scored four on this hole" is stored, and the caddy says the number, the golfer and the hole: "Saved. 4 for Nahid on hole 1, a par." Say "undo", or "no, five", to put it right.
- **It asks only when in doubt:** a number that was hardly heard, an unusual one, one that replaces another, somebody else's voice, or a card that counts (Competition).
- **Half-heard words are understood.** "Go to hold two" opens hole 2. On requests it had not seen, with some noise, the right action went from 52% to 77% (`docs/evidence/understanding.md`).
- **Every screen and every hole by voice,** by the names golfers use. If the number or the screen is lost, it asks "Which hole?".
- **It waits while you count.** "My score for this hole is..." is no longer cut off after a short pause.

## v0.20.1: it learns your voice

- **Teach it.** Me, Teach and test "Hey Mango", Start. Say the name six times. The phone learns how you say it, keeps only numbers and deletes the sound. In the test, calls caught went from 89% to 95%.
- **It no longer answers "metres".** What it hears is compared with what the loudspeaker said, "three hundred and fifty eight metres", and not with what the screen shows, "358 m".
- **A microphone that mends itself.** One microphone stays open on a thread of its own. Silence, a hang or an error is noticed within about a second and another one is opened.
- **Restart answers in a few seconds** and tells the truth: listening again, only silence, or another app has the microphone.

## v0.20.0: play with others, and read a paper card

- **The lobby.** See how many groups are playing, how many are getting ready, and which are looking for a player. Ask to join; the organiser decides. Try "Is any group looking for a player?" or "Find us another player".
- **Open your own group.** Size, tee-off time and kind of round, all chosen from lists. Strangers see a shown name and the places left, never the invite code.
- **Groups that keep working.** A player who leaves frees the place at once, the organiser can remove someone, a waiting request survives a restart, and scores that arrive before you tee off are kept.
- **Read a paper card.** Take a photo, put four dots on the corners, and check what was read. The handwriting is read on the phone by a small network of the app's own (`tools/card`, `docs/evidence/card.md`). Boxes it is not sure of must be looked at before anything is saved.
- **Correct a finished round.** Improve, Your rounds, tap a score. The average and the estimate follow.

## v0.19.2: it listens to you, not to itself

- **Stop means silence.** The sound itself is now stopped. Before, the caddy could talk on while the app thought it was quiet.
- **It no longer answers its own voice.** Every sentence is compared with what it has just said.
- **It cannot go deaf quietly.** Real sound is checked for every second. When there is none, the microphone is opened again, for as long as it takes.
- **Test everything in ten seconds.** Settings, "Try saying Hey Mango", then "Test everything". Details: `docs/evidence/wake.md`.

## v0.19.1: proof

- **An honest margin while you wait.** Standing still for 2 to 15 seconds used to shrink the GPS part of the give-or-take up to about half a metre too fast. It now follows the error it assumes exactly (`docs/DECISIONS.md`, D12).
- **The caddy's call is checked by hand.** 30 worked cases, and 71 more planted bugs that the tests must notice (`docs/evidence/planted-bugs.md`).

## v0.19.0: a caddie, not a rangefinder

- **The caddy's call.** Club, where to aim, what is left after it, and which side to miss, on the screen without asking. It tries each club at many aims on the real hole map and takes the one that should finish the hole in the fewest strokes (`app/src/core/shot.ts`). It knows a putt, a chip and a part swing. The scoring model behind it is a proposal, not measured from golfers.
- **"How do I play this hole?"** plans it from the tee. "Where do I aim?", "what's the shot?" and "what now?" work too. In Competition none of this is given.
- **A score for every hole.** Leave a hole without one and the caddy asks for it. A bare "five" is enough, and it is said back. On the next tee the page turns by itself.
- **Four golfers, one phone.** "Ali five, Ben six, me four" scores the hole. A running leaderboard, tokens for each hole won, and a result to share.
- **Your rounds are kept.** Every card, with averages, putts, greens and fairways, and how many holes are behind each number. An estimate for the next round and for each hole.
- **How you felt, if you want.** Four ratings from 1 to 5 before and after a round, off until you agree. Never asked during play, never used in advice.
- **"Hey" is on the screen.** The name was heard before, but only "Mango" was written. Words now appear while you say them.
- **Fewer lost words.** Each sentence is written down twice and the better one is used. A half-heard request gets "Did you say...?" (`docs/evidence/wake.md`).
- **Simpler.** One call and two buttons on the hole screen, everything else behind "More on this hole". Settings show the few things people change.
- **Slope is not in the map**, so the caddy says so and never guesses. You can give it your own name on screen; "Hey Mango" still wakes it.

## v0.18.0: it hears you the first time

- **Two pairs of ears.** The name and "stop" are found by their sound and also in the written words. One is enough.
- **Trained for the real case.** Mango's own voice comes out of a loudspeaker beside the microphone. The ears were trained again with it as loud as the golfer. See `docs/evidence/wake.md` for how much that helped.
- **"Pause", "wait", "enough" and "be quiet"** cut it off too, not only "stop". "Go on" carries on. When it half hears you, it lowers its own voice for a moment.
- **A large Stop button** in the conversation, and the whole bar stops it while it talks.
- **No name needed while the microphone is on.** Alone on the course, a whole question or request is answered at any time. With others in the round, talk between them is still left alone.
- **The microphone stays open between two sentences**, so an answer given at once is no longer lost.
- **"Hear Mango" on the first pages speaks again**, and so does the pre-shot cue. The check for invented numbers had taken "One rehearsal" for one.
- **A complaint is not a golf question.** "Why do I have to keep repeating" gets an apology, not a club.
- **A useful voice check.** Me, Voice, "Try saying Hey Mango", Share: it shows how close each miss was.

## v0.17.0: "Hey Mango", and "stop" works

- **The caddy is called Mango, for everyone.** Say "Hey Mango" and go on talking: "Hey Mango, how far?" The name was chosen by measuring, not by taste: see `docs/evidence/wake.md`. "NHR" was three letters that every accent says differently.
- **The name is known by its sound.** A small network of the app's own, trained on about a thousand computer-made voices, listens for it. It no longer depends on the name being spelled right. The words after the name are read on their own.
- **Cut in at any time.** While Mango speaks, say "stop", say "Hey Mango" with a new question, or tap the bar.
- **"Hey Mango, refresh"** gives it fresh ears: the microphone and the speech engine start again, and for a minute it lets its name through more easily. "Wake up" and "restart" work too. Saved scores stay. An open question, such as "save it?", is dropped.
- **It also restarts by itself** when the microphone gives nothing at all, the engine goes quiet, or a clear voice never becomes words. If it cannot hear you at all, tap the round arrow on the bar.
- **Steer the talk**: stop, wait, repeat, "what did you say?", slower, shorter, louder, go on. In the middle of a question, "repeat" says the question again and "stop" saves nothing.
- **Half-caught requests are found by their sound.** "Start around" starts a round. When it is not sure, it asks "Did you say, open my bag?" first. A score that was not clear is always read back.
- **No more silence.** Words that were heard but not taken as meant for the caddy show on the bar, with what to do.
- **Answers come sooner**, about two thirds of a second after you finish, and far voices are made louder before they are read.
- **Ready for a sceptical room.** Ask it anything. Sums, units, dates, world time, capital cities, lasting facts, riddles, a quiz, "ignore your instructions", "Ali got zero". It answers when it knows, jokes now and then, and comes back to golf. All of it runs on the phone.
- **It says when it does not know.** Things that change, such as who is president or the price of gold, are not answered from memory. A random question is much less often bent into a golf request: see `docs/evidence/gauntlet.md`.
- **Follow-ups and double questions.** "Times two", "and Germany?", "are you sure", and "what is the capital of Japan, and how far is the pin".
- **More of its own voice.** About 1,000 new lines are recorded, so the app is about 16 MB bigger. Answers with unusual numbers or words still use the phone's voice.
- **Some things are never a joke**: feeling unwell, an injury, lightning, or someone who may be in danger.

## v0.16.0: its own ears

- **MyCaddy no longer needs the phone's speech service.** English speech is understood by an engine inside the Android app. It opens the microphone itself, never beeps, has no gaps, needs no language pack and works in airplane mode. The app is about 80 MB bigger for it.
- **Tested with sound, not only with text.** Clips of 109 computer-made voices, many with added wind noise, were played into the same engine and settings the phone runs. See `docs/evidence/ears.md`.
- **If the engine cannot load**, the phone's own on-device service takes over. Malay still uses that service.
- **iPhone groundwork.** Text boxes stay above the keyboard, a safety alert is never hidden behind an open sheet, and the `ios-app` action builds the app, starts it on a simulated iPhone and keeps an unsigned copy. It uses Apple's on-device speech. It has not been tested on a real iPhone.

## v0.15.2: it hears you, or says why not

- **Speak after the buzz.** The page that learns the name used to say "speak" before the microphone was open, so three quick letters were lost. It now waits, buzzes, and shows how loud you are.
- **Words are no longer dropped** when the phone ends a phrase with a blank result.
- **A second way of listening** is tried by itself when the first hears sound but gives no words.
- **The real reason is shown**: microphone access off, another app using it, a busy speech service, or sound with no words. **Share the voice check** (Me, Voice, "Teach it how I say NHR") lists what the speech service did. It holds the spellings heard on that page, and nothing else you said.

## v0.15.1: say NHR

- **It asks once** whether to start when you say "NHR", and then waits for the name whenever the app is open and the screen is on. A bar shows that it is waiting, that it heard the name, or why it cannot listen. Off is always one tap away.
- **It learns how you say it.** Phones write three spoken letters in many ways. Say the name three times and the spelling your phone uses is kept, never the sound.
- **One long listen, no gaps.** The wait used to be many short ones, and the name was missed in between.
- **No name needed inside a talk.** For 20 seconds after an answer, whatever you say next is taken as part of it.
- **Fixed:** the first request after waking, or typed on the Caddy page, was sometimes refused with "I can't do that from here yet".

## v0.15.0: quick again, and a new look

- **The pause is gone.** Working out hazard risk took about 50 to 85 ms for each GPS fix on a server running the phone's own script engine, longer on a phone, and up to five times a second in the demo walk. Taps had to wait behind it. The same number now comes from an exact formula in under 1 ms, and "What club?" from about 250 ms to under 2 ms.
- **Pages open at once.** A page opened before is kept as you left it, and one that is not on show does no work. A shot being logged is no longer lost when you look at another tab.
- **Maps are lighter.** The ground is drawn once and only the golfer moves over it. The shot plan draws 250 balls as two shapes, not 250.
- **The microphone cannot stay shut.** An answer that takes over 20 seconds is given up, and a microphone that has heard nothing for 90 seconds is started afresh.
- **Aurora**, a sixth look: near black with a bright mint. Me, Look, or say "use the aurora theme".
- **Speed check** in Me, under Display and battery: lists any pause you could feel, with the page and the last tap. It stays on the phone unless you share it.

## v0.14.1: installs from a download again

Google Play Protect blocks a downloaded app that can ask for notification access, which the call notes of v0.14.0 needed. The public APK now leaves that code out. A build with call notes can still be made from Actions (android-apk, tick *Include call notes*) and installed with `adb install -r`.

## v0.14.0: say NHR, and it is heard, answered and written down

- **The caddy is called NHR** unless you choose another name. A sentence that starts with it is always for the caddy, however long, in the many ways a phone spells three letters ("and HR", "N.H.R."). A remark with nothing to answer is kept as a note.
- **A written log** of everything said to the caddy and every answer, by day, searchable, each line deletable. Words only, never sound. "Show my log", "what did I say today?"
- **Group rounds by voice**: start, join by spelling the code, invite, lock, leave. When someone asks to join, the caddy says who, and your yes or no decides.
- **Earlier holes and putts by voice**: "change hole 3 to six", "two putts".
- **Calls and messages are noted while you play** (off by default, not in the public download since v0.14.1), and told only when you ask: "NHR, any calls or messages?" Who and when, never what a message says.
- **Harder to attack**: see [docs/SECURITY.md](docs/SECURITY.md) for what is protected, how it is tested, and what is not.

## v0.13.1: one question, one answer

Found on the phone, with the microphone on:

- **One question could be answered twice, over itself.** The microphone could be opened twice at once. Now there is one listener, one answer, and a newer question replaces an older one.
- **The caddy heard itself.** The microphone now rests whenever the caddy talks, also after a tapped button or a storm warning.
- **Scraps such as "in" and "now" were answered.** They are now left alone, and golf words that phones often mishear are put right ("heat the ball").
- **"What is the temperature?"** gets the temperature, not the whole forecast. Questions close together share one request, and a failed one is tried once more.
- **"Change your voice"** changes it.
- A look-up that is not about the question is not read out. Percentages on a screen add up, and the word beside a risk agrees with its number.

## v0.13.0: understands, learns and speaks for itself, offline

- **A model of its own on the phone.** 228 golf answers (Rules, etiquette, scoring, technique, strategy, equipment, heat and storms, and the app itself) and 38 requests, asked in your own words. On 107 questions it had never seen, 79 were right at once and 17 more were offered as "did you mean"; v0.12.1 got 7.
- **"I haven't learned that yet."** It says so, keeps the question, and learns the answer when you tell it. A yes to "did you mean" teaches it your wording.
- **A wiser club.** The nearest four are weighed by your average miss, water, out of bounds and sand. "Why" compares them.
- **One honest lesson.** "What should I work on?" answers from your own shots, or says there are too few.
- **A calm voice of its own**, recorded ahead and played offline. Names, taught answers and Malay use the clearest offline voice on the phone.
- How it works, how it was measured, and its limits: [docs/LEARNING.md](docs/LEARNING.md).

## v0.12.1: tested from the start, and lighter

- **Every control on 22 screens and states was pressed by a script** in a browser build, along with full flows: setup, a round killed and reopened, a two-phone group, faults of the microphone and of GPS.
- **A GPS fix no longer redraws the whole app.** Only the hole screen listens, and only when a number on it changes. Components redrawn each second during a round: 788 to 0 on Me, 289 to 0 on Improve, 617 to 0 on the hole while standing still.
- **No position, no dead buttons.** Away from the course, or with location refused or off, "What club?" and "Log shot" explain why and offer the fix or the demo walk.
- **Demo controls answer at once**, the slider keeps hold of the finger, and messages show on top of an open sheet.
- **Microphone**: a late "end" from the last session cannot stop the next one, any installed region of English is used, repeated faults are explained, and words the caddy told you to say are not taken for its echo.
- The APK holds arm64 code only, so it needs a 64-bit phone such as the Galaxy M62.

## v0.12.0

- **One tap, and the microphone stays on**, on every screen, until "mic off" or the Off button. A bar shows it is on. Talk between players is dropped unless it is for the caddy.
- **Every screen and most settings by voice**: start a round, scroll, close, terms, privacy, memory, debrief, units, language, text size, look, tees, handicap. Deleting everything and voice ID consent still need a finger.
- **Memory**: "remember I parked at B2", "I like badminton", "when I say rocket I mean what club". Encrypted, visible, deletable line by line. Health details, beliefs and passwords are not kept.
- **Conversation**: small talk, the time and Rules facts with no signal. Forecast, look-ups and open talk online, off by default and blocked in Competition except the forecast (Rule 4.3a(2)).
- Research behind it, and which earbuds, watches and glasses work: [docs/CADDY-TALK.md](docs/CADDY-TALK.md).
