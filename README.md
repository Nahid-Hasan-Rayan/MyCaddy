<p align="center">
  <img src="docs/brand/mycaddy-logo-light.svg" alt="MyCaddy" width="340">
</p>

<p align="center"><b>A personal golf caddy for Android that shows its margin of error, follows the Rules of Golf by construction, and works without a network.</b></p>

<p align="center">
  <a href="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Tests" src="https://img.shields.io/badge/tests-763%20passing-0a5a45">
  <img alt="Mutation score" src="https://img.shields.io/badge/mutation-146%2F146-0a5a45">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-0a5a45">
  <img alt="Expo SDK 57" src="https://img.shields.io/badge/Expo%20SDK-57-0a5a45">
  <img alt="Offline first" src="https://img.shields.io/badge/offline-first-ff5a4a">
</p>

<p align="center">
  <a href="https://nahid-hasan-rayan.github.io/MyCaddy/"><b>Live simulations</b></a> ·
  <a href="#the-system-in-one-picture">Architecture</a> ·
  <a href="#how-each-part-works">How it works</a> ·
  <a href="#evidence">Evidence</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#limits-and-open-questions">Limits</a>
</p>

<p align="center">
  <img src="docs/media/app-hole.png" width="19%" alt="Hole screen with distance, margin and club advice">
  <img src="docs/media/app-why.png" width="19%" alt="Why sheet showing the source of every number">
  <img src="docs/media/app-voice.png" width="19%" alt="Spoken score read back before saving">
  <img src="docs/media/app-competition.png" width="19%" alt="Competition mode declining advice">
  <img src="docs/media/app-caddy.png" width="19%" alt="Caddy transcript with the live talk level">
</p>
<p align="center"><sub>Browser preview of v0.8 with the demo walk. The same screens run on a Samsung Galaxy M62 (Android 13).</sub></p>

---

## Why this exists

Golf GPS apps show one confident number. A phone's GPS is often 5 to 10 m out, course maps carry their own error, and many apps give advice that the Rules of Golf do not allow in a counting round. MyCaddy is built on three ideas:

| Promise | What the golfer sees | How it is enforced |
|---|---|---|
| **Honest numbers** | "220 m, give or take 8", and a **Why?** that names every source | An error budget from GPS, map and pin error. Distances are refused when the golfer is off the hole. |
| **Legal by construction** | Competition mode declines advice, quoting Rule 4.3a | One rules gate for every message. A message type with no rules row does not compile. |
| **Private and offline** | No account. In a solo round nothing leaves the phone | Encrypted on-device store (SQLCipher), no cloud backup, delete-all wipes the key. |

It also **learns the golfer** (a club twin and a tee-club learner), **talks less when the golfer is busy**, and **warns about hazards and lightning**. Each of these has a live simulation below.

---

## Try it in 60 seconds

**On the phone, in a classroom.** Install the APK from [Releases](https://github.com/Nahid-Hasan-Rayan/MyCaddy/releases), then open **Me → Classroom demo guide → Set up**. Walk forward and hole 1 of Bukit Jalil comes to you, about 17 steps from tee to green.

<p align="center"><img src="docs/media/anim-demo-walk.svg" width="720" alt="Animated: steps across a classroom move the golfer along hole 1"></p>

**In the browser.** The [interactive explainer](https://nahid-hasan-rayan.github.io/MyCaddy/) runs eight simulations on the **same engine code** as the app, bundled from `engine/src`. CI fails if the bundle falls behind the source.

| Simulation | What you can change | What it shows |
|---|---|---|
| Rules gate | mode, device ban, asked or not | which of 15 message types reach the golfer |
| Give or take | phone accuracy, fix interval, map source | why averaging helps less than you think |
| Hazard risk | club, spread, GPS, water position | engine formula against a live Monte Carlo |
| Club twin | what the golfer claims, what they hit | Bayesian shrinkage toward real shots |
| Tee learner | Learn or Play mode | Thompson sampling, and how Play mode locks in a habit |
| Talk level | closed answers, quiet requests, pace | behaviour-only cognitive load |
| Demo walk | room size, steps | the classroom-to-course mapping |
| Group relay | drop a phone, restart the relay | why no score is lost |

<p align="center"><img src="docs/media/sim-risk.png" width="49%" alt="Hazard risk simulation"> <img src="docs/media/sim-bandit.png" width="49%" alt="Tee learner simulation"></p>

---

## The system in one picture

```mermaid
flowchart LR
  G([Golfer]) <--> APP
  subgraph PHONE["Android phone, works offline"]
    APP["React Native app<br/>screens + state"] --> CORE["core/<br/>pure app logic"]
    CORE --> ENG["engine/<br/>rules, hazards, twin,<br/>learner, load, GPS maths"]
    APP --> PORTS{{"ports"}}
    PORTS --> DEV["GPS · step counter · mic<br/>speech · haptics · share"]
    PORTS --> DB[("SQLCipher store<br/>key in Android Keystore")]
  end
  PACK[["Course pack<br/>OpenStreetMap + BSCT hazards<br/>zod-validated"]] --> APP
  APP -. "group round only, opt-in" .-> RELAY["Relay<br/>Node 22 + ws on Render<br/>memory only, 24 h"]
  APP -. "optional, off by default,<br/>never in Competition" .-> PROXY["Wording proxy<br/>Vercel function"]
  PROXY -.-> LLM["model provider<br/>data_collection: deny"]
```

Dotted lines are optional and opt-in. With both off, the app makes **zero network requests**.

### Layers and ownership

```mermaid
flowchart TB
  UI["<b>app/src/screens</b><br/>Play · Improve · Caddy · Me · Group · Demo guide"]
  ST["<b>app/src/state.tsx</b><br/>the only place screens get data and actions"]
  CORE["<b>app/src/core</b> · pure, unit-tested<br/>distance · caddy · outbox · assistant · attention · plan · fieldWalk · lobby"]
  ENGINE["<b>engine/src</b> · no React Native, no Expo<br/>rules · hazards · gps · twin · strategy · load · guard · simulate"]
  CON["<b>contracts/src</b><br/>zod schemas shared by app, relay and proxy"]
  COMP["<b>app/src/compose.ts</b><br/>the only place adapters are wired"]
  AD["<b>app/src/adapters</b><br/>real · fake · field GPS · steps · mic · relay socket"]
  UI --> ST --> CORE --> ENGINE
  CORE --> CON
  ST --> COMP --> AD
```

Design rules, checked in CI:

- **Ports and adapters.** Clock, GPS, store, speaker, haptics, share, step counter, microphone and network sit behind small interfaces. Real, fake and demo adapters are interchangeable. Only `compose.ts` chooses them.
- **The engine is pure.** `engine/` imports nothing from React Native or Expo, so it runs unchanged in tests, on the relay, in the proxy and in the browser simulations.
- **Behaviour is data.** The rules matrix is a `Record<MessageType, Row>`, so adding a message type without a rule fails to compile.
- **zod at every boundary.** Course packs, relay messages, proxy requests, settings and exports are validated. Bad input is refused whole.

---

## How each part works

### 1. One gate for every message

```mermaid
flowchart LR
  M["message<br/>type + text + numbers"] --> MODE{"effective mode<br/>handicap round or organiser lock<br/>forces Competition"}
  MODE --> LV["levelFor(type, mode, devices allowed)"]
  LV -->|no| B["blocked<br/>decline + Rule 4.3a in Why?"]
  LV -->|on request| R{"asked?"}
  R -->|no| B
  LV -->|yes| Q{"quiet?"}
  R -->|yes| Q
  Q -->|"yes, not safety"| H["held"]
  Q -->|no| GD{"number guard<br/>every number in the text<br/>must be in the facts"}
  GD -->|fails| X["guarded, nothing said"]
  GD -->|passes| OUT["shown, spoken,<br/>written to transcript"]
```

| Message | Play | Learn | Relax | Practice | Competition | Devices banned |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Distance front, middle, back | yes | yes | on request | yes | yes | no |
| Club advice, lay up | yes | yes | on request | yes | **no** | no |
| Hazard risk | yes | yes | on request | yes | **no** | no |
| Tee insight | yes | yes | no | yes | **no** | no |
| Safety alert, scoring | yes | yes | yes | yes | yes | yes |

Never used in any mode: elevation, slope, "plays like" distances, measured wind, heart rate or any body data. The readings of Rule 4.3a and Model Local Rule G-5 are the project's own and are awaiting confirmation by a referee.

### 2. The give-or-take

<p align="center"><img src="docs/media/anim-give-or-take.svg" width="720" alt="Animated: the margin narrows as fixes are averaged"></p>

The engine assumes that phone GPS errors stay correlated for about 5 s, which is still to be checked on the phone, so ten fixes one second apart are worth far fewer than ten independent readings. With $r_{68}$ the 68% radius the phone reports, $n$ fixes and interval $\Delta t$:

$$
n_\text{eff} = \min\!\left(4,\; \frac{n}{1 + 2\sum_{k=1}^{n-1}\left(1-\frac{k}{n}\right)e^{-k\,\Delta t/5\,\text{s}}}\right), \qquad
\sigma_\text{gps} = \max\!\left(2\,\text{m},\; \frac{r_{68}/\sqrt{-2\ln 0.32}}{\sqrt{n_\text{eff}}}\right)
$$

$$
\text{give or take} = \sqrt{\sigma_\text{gps}^2 + \sigma_\text{map}^2 + \sigma_\text{pin}^2},\qquad \sigma_\text{map} = 3,\ 8 \text{ or } 0\ \text{m (surveyed, community, virtual)}
$$

More than 15 m of reported accuracy shows **Weak GPS**. More than 1 km from the green shows **Not at this hole** instead of a number. Both rules exist because of a real bug, found on the phone, that showed "10,429 m to the pin" from 10 km away.

### 3. Hazard risk

For club mean $\mu$, length spread $s$, GPS error $a$ and map error $g$, with the hazard crossing the line of play from $d_\text{near}$ to $d_\text{far}$:

$$
\sigma = \sqrt{s^2 + a^2 + g^2}, \qquad
P(\text{hazard}) = \Phi\!\left(\frac{d_\text{far}-\mu}{\sigma}\right) - \Phi\!\left(\frac{d_\text{near}-\mu}{\sigma}\right)
$$

Bands: low below 10%, tight 10 to 30%, high above 30% (proposals). The app also runs a two-dimensional version over the real hazard polygon. Before a round, **Improve → Plan** simulates 1,000 shots with the golfer's own twin. The engine refuses to simulate during a round, as Rule 4.3a requires.

<p align="center"><img src="docs/media/app-plan.png" width="260" alt="Before-round plan: 1,000 simulated drives on hole 1"></p>

### 4. The club twin

Each club starts from the distance the golfer states, weighted like five shots, and moves toward real logged shots:

$$
\hat\mu = \frac{k\,\mu_\text{stated} + n\,\bar x}{k + n}, \quad k = 5, \qquad
\hat\sigma^2 = \frac{k\,\sigma_0^2 + \sum (x_i - \bar x)^2}{k + n - 1}
$$

Labels: estimate (under 5 shots), learning (5 to 14), reliable (15 or more). Practice shots count half. Two simulation-backed safeguards:

| Rule | Why | Simulated result |
|---|---|---|
| Name a miss tendency only after **8** visits with a 60% majority | at 3 visits, 24% of golfers with no tendency were told they had one | about 1% at 8 |
| Flag swing **drift** only with **20** earlier shots | 10 earlier shots gave 10% false alarms | 6% at 20 |

### 5. The tee-club learner

Each club on a hole keeps a Beta belief about how often it makes par or better. In Learn, Relax and Practice the caddy uses **Thompson sampling** to try uncertain clubs. In Play it names only the club with at least 8 plays and the best record, worded as "your most proven club". It also lists clubs never tried there, because the simulation showed Play mode can lock in a habit.

```mermaid
flowchart LR
  T[Tee shot logged] --> S[Hole scored]
  S --> U["update Beta(1+wins, 1+losses)<br/>win = par or better"]
  U --> A{"mode"}
  A -->|"Learn, Relax, Practice"| TS["sample each belief,<br/>suggest the highest draw"]
  A -->|Play| PR["most proven club,<br/>8+ plays, plus untested clubs"]
  A -->|Competition| NO["nothing: advice blocked"]
```

### 6. Talks less when the golfer is busy

A load score from 0 to 100 uses **behaviour only**: answers closed within 4 seconds, quiet requests, holes played in the last 15 minutes and time since the last shot. Under 30 gives full answers, 30 to 60 brief, above 60 only when asked. Safety alerts always sound. The **Caddy** tab shows the score and the reasons behind it. In Competition the gate already blocks advice, so the score is switched off.

### 7. Talk to the caddy

Tap the microphone in the header on any screen, or switch on **hands-free** and say the caddy's name. The caddy answers out loud, shows every line as text, and keeps listening until you say "thanks" or stay silent twice.

```mermaid
flowchart LR
  M[Microphone] -->|on-device speech to text| D[Dialog: one command per turn]
  V[Voice ID: who spoke] -. optional .-> D
  D -->|score| C{Read back, wait for yes}
  D -->|request| H[Screen that owns it]
  H --> G[Rules gate and number guard]
  G --> S[Spoken and written reply]
  C --> S
  S -->|keep listening| M
```

- **Whole app by voice**: distances, club advice, hazards, lay-up, why; scorecard, bag, practice, tee clubs, recall, settings; next hole, hole 5, pin position; log a shot, "my ball is here"; modes, talk level, speaking speed; flash, thunder, siren, "I feel unwell"; demo walk controls.
- **Follow-ups keep context**: "what club?", then "and the 3 wood?". "Say that again" repeats the last answer. "End the round" asks first.
- **Scores in everyday words**: "I got a four", "Ayham bogey", "par". Every score is **read back and saved only after a yes**; "make it six" corrects it first. A bare number with several golfers and no voice match gets "who is that for?". Requests win over scores, so "what club for 150" is never saved as a score.
- **Speech never leaves the phone.** Without an offline speech pack the caddy refuses rather than sending audio online, and typing always works. English and Malay.
- Each command is carried out by the screen that owns it through a small registry (`app/src/voiceHub.tsx`), so advice still passes the same rules gate as a tap. The dialog itself is pure and tested turn by turn (`app/src/core/dialog.ts`, 16 conversation tests).

**New in v0.12.0**

- **One tap, and the microphone stays on**, on every screen, until "mic off" or the Off button. A bar shows it is on. Talk between players is dropped unless it is for the caddy.
- **Every screen and most settings by voice**: start a round, scroll, close, terms, privacy, memory, debrief, units, language, text size, look, tees, handicap. Deleting everything and voice ID consent still need a finger.
- **Memory**: "remember I parked at B2", "I like badminton", "when I say rocket I mean what club". Encrypted, visible, deletable line by line. Health details, beliefs and passwords are not kept.
- **Conversation**: small talk, the time and Rules facts with no signal. Forecast, look-ups and open talk online, off by default and blocked in Competition except the forecast (Rule 4.3a(2)).
- Research behind it, and which earbuds, watches and glasses work: [docs/CADDY-TALK.md](docs/CADDY-TALK.md).

**New in v0.13.0: understands, learns and speaks for itself, offline**

- **A model of its own on the phone.** 228 golf answers (Rules, etiquette, scoring, technique, strategy, equipment, heat and storms, and the app itself) and 38 requests, asked in your own words. On 107 questions it had never seen, 79 were right at once and 17 more were offered as "did you mean"; v0.12.1 got 7.
- **"I haven't learned that yet."** It says so, keeps the question, and learns the answer when you tell it. A yes to "did you mean" teaches it your wording.
- **A wiser club.** The nearest four are weighed by your average miss, water, out of bounds and sand. "Why" compares them.
- **One honest lesson.** "What should I work on?" answers from your own shots, or says there are too few.
- **A calm voice of its own**, recorded ahead and played offline. Names, taught answers and Malay use the clearest offline voice on the phone.
- How it works, how it was measured, and its limits: [docs/LEARNING.md](docs/LEARNING.md).

**New in v0.20.1: it learns your voice**

- **Teach it.** Me, Teach and test "Hey Mango", Start. Say the name six times. The phone learns how you say it, keeps only numbers and deletes the sound. In the test, calls caught went from 89% to 95%.
- **It no longer answers "metres".** What it hears is compared with what the loudspeaker said, "three hundred and fifty eight metres", and not with what the screen shows, "358 m".
- **A microphone that mends itself.** One microphone stays open on a thread of its own. Silence, a hang or an error is noticed within about a second and another one is opened.
- **Restart answers in a few seconds** and tells the truth: listening again, only silence, or another app has the microphone.

**New in v0.20.0: play with others, and read a paper card**

- **The lobby.** See how many groups are playing, how many are getting ready, and which are looking for a player. Ask to join; the organiser decides. Try "Is any group looking for a player?" or "Find us another player".
- **Open your own group.** Size, tee-off time and kind of round, all chosen from lists. Strangers see a shown name and the places left, never the invite code.
- **Groups that keep working.** A player who leaves frees the place at once, the organiser can remove someone, a waiting request survives a restart, and scores that arrive before you tee off are kept.
- **Read a paper card.** Take a photo, put four dots on the corners, and check what was read. The handwriting is read on the phone by a small network of the app's own (`tools/card`, `docs/evidence/card.md`). Boxes it is not sure of must be looked at before anything is saved.
- **Correct a finished round.** Improve, Your rounds, tap a score. The average and the estimate follow.

**New in v0.19.2: it listens to you, not to itself**

- **Stop means silence.** The sound itself is now stopped. Before, the caddy could talk on while the app thought it was quiet.
- **It no longer answers its own voice.** Every sentence is compared with what it has just said.
- **It cannot go deaf quietly.** Real sound is checked for every second. When there is none, the microphone is opened again, for as long as it takes.
- **Test everything in ten seconds.** Settings, "Try saying Hey Mango", then "Test everything". Details: `docs/evidence/wake.md`.

**New in v0.19.1: proof**

- **An honest margin while you wait.** Standing still for 2 to 15 seconds used to shrink the GPS part of the give-or-take up to about half a metre too fast. It now follows the error it assumes exactly (`docs/DECISIONS.md`, D12).
- **The caddy's call is checked by hand.** 30 worked cases, and 71 more planted bugs that the tests must notice (`docs/evidence/planted-bugs.md`).

**New in v0.19.0: a caddie, not a rangefinder**

- **The caddy's call.** Club, where to aim, what is left after it, and which side to miss, on the screen without asking. It tries each club at many aims on the real hole map and takes the one that should finish the hole in the fewest strokes (`app/src/core/shot.ts`). It knows a putt, a chip and a part swing. The scoring model behind it is a proposal, not measured from golfers.
- **"How do I play this hole?"** plans it from the tee. "Where do I aim?", "what's the shot?" and "what now?" work too. In Competition none of this is given.
- **A score for every hole.** Leave a hole without one and the caddy asks for it. A bare "five" is enough, and it is read back. On the next tee the page turns by itself.
- **Four golfers, one phone.** "Ali five, Ben six, me four" scores the hole. A running leaderboard, tokens for each hole won, and a result to share.
- **Your rounds are kept.** Every card, with averages, putts, greens and fairways, and how many holes are behind each number. An estimate for the next round and for each hole.
- **How you felt, if you want.** Four ratings from 1 to 5 before and after a round, off until you agree. Never asked during play, never used in advice.
- **"Hey" is on the screen.** The name was heard before, but only "Mango" was written. Words now appear while you say them.
- **Fewer lost words.** Each sentence is written down twice and the better one is used. A half-heard request gets "Did you say...?" (`docs/evidence/wake.md`).
- **Simpler.** One call and two buttons on the hole screen, everything else behind "More on this hole". Settings show the few things people change.
- **Slope is not in the map**, so the caddy says so and never guesses. You can give it your own name on screen; "Hey Mango" still wakes it.

**New in v0.18.0: it hears you the first time**

- **Two pairs of ears.** The name and "stop" are found by their sound and also in the written words. One is enough.
- **Trained for the real case.** Mango's own voice comes out of a loudspeaker beside the microphone. The ears were trained again with it as loud as the golfer. See `docs/evidence/wake.md` for how much that helped.
- **"Pause", "wait", "enough" and "be quiet"** cut it off too, not only "stop". "Go on" carries on. When it half hears you, it lowers its own voice for a moment.
- **A large Stop button** in the conversation, and the whole bar stops it while it talks.
- **No name needed while the microphone is on.** Alone on the course, a whole question or request is answered at any time. With others in the round, talk between them is still left alone.
- **The microphone stays open between two sentences**, so an answer given at once is no longer lost.
- **"Hear Mango" on the first pages speaks again**, and so does the pre-shot cue. The check for invented numbers had taken "One rehearsal" for one.
- **A complaint is not a golf question.** "Why do I have to keep repeating" gets an apology, not a club.
- **A useful voice check.** Me, Voice, "Try saying Hey Mango", Share: it shows how close each miss was.

**New in v0.17.0: "Hey Mango", and "stop" works**

- **The caddy is called Mango, for everyone.** Say "Hey Mango" and go on talking: "Hey Mango, how far?" The name was chosen by measuring, not by taste: see `docs/evidence/wake.md`. "NHR" was three letters that every accent says differently.
- **The name is known by its sound.** A small network of the app's own, trained on about a thousand computer-made voices, listens for it. It no longer depends on the name being spelled right. The words after the name are read on their own.
- **Cut in at any time.** While Mango speaks, say "stop", say "Hey Mango" with a new question, or tap the bar.
- **"Hey Mango, refresh"** gives it fresh ears: the microphone and the speech engine start again, and for a minute it lets its name through more easily. "Wake up" and "restart" work too. Saved scores stay. An open question, such as "save it?", is dropped.
- **It also restarts by itself** when the microphone gives nothing at all, the engine goes quiet, or a clear voice never becomes words. If it cannot hear you at all, tap the round arrow on the bar.
- **Steer the talk**: stop, wait, repeat, "what did you say?", slower, shorter, louder, go on. In the middle of a question, "repeat" says the question again and "stop" saves nothing.
- **Half-caught requests are found by their sound.** "Start around" starts a round. When it is not sure, it asks "Did you say, open my bag?" first. A score is always read back.
- **No more silence.** Words that were heard but not taken as meant for the caddy show on the bar, with what to do.
- **Answers come sooner**, about two thirds of a second after you finish, and far voices are made louder before they are read.
- **Ready for a sceptical room.** Ask it anything. Sums, units, dates, world time, capital cities, lasting facts, riddles, a quiz, "ignore your instructions", "Ali got zero". It answers when it knows, jokes now and then, and comes back to golf. All of it runs on the phone.
- **It says when it does not know.** Things that change, such as who is president or the price of gold, are not answered from memory. A random question is much less often bent into a golf request: see `docs/evidence/gauntlet.md`.
- **Follow-ups and double questions.** "Times two", "and Germany?", "are you sure", and "what is the capital of Japan, and how far is the pin".
- **More of its own voice.** About 1,000 new lines are recorded, so the app is about 16 MB bigger. Answers with unusual numbers or words still use the phone's voice.
- **Some things are never a joke**: feeling unwell, an injury, lightning, or someone who may be in danger.

**New in v0.16.0: its own ears**

- **MyCaddy no longer needs the phone's speech service.** English speech is understood by an engine inside the Android app. It opens the microphone itself, never beeps, has no gaps, needs no language pack and works in airplane mode. The app is about 80 MB bigger for it.
- **Tested with sound, not only with text.** Clips of 109 computer-made voices, many with added wind noise, were played into the same engine and settings the phone runs. See `docs/evidence/ears.md`.
- **If the engine cannot load**, the phone's own on-device service takes over. Malay still uses that service.
- **iPhone groundwork.** Text boxes stay above the keyboard, a safety alert is never hidden behind an open sheet, and the `ios-app` action builds the app, starts it on a simulated iPhone and keeps an unsigned copy. It uses Apple's on-device speech. It has not been tested on a real iPhone.

**New in v0.15.2: it hears you, or says why not**

- **Speak after the buzz.** The page that learns the name used to say "speak" before the microphone was open, so three quick letters were lost. It now waits, buzzes, and shows how loud you are.
- **Words are no longer dropped** when the phone ends a phrase with a blank result.
- **A second way of listening** is tried by itself when the first hears sound but gives no words.
- **The real reason is shown**: microphone access off, another app using it, a busy speech service, or sound with no words. **Share the voice check** (Me, Voice, "Teach it how I say NHR") lists what the speech service did. It holds the spellings heard on that page, and nothing else you said.

**New in v0.15.1: say NHR**

- **It asks once** whether to start when you say "NHR", and then waits for the name whenever the app is open and the screen is on. A bar shows that it is waiting, that it heard the name, or why it cannot listen. Off is always one tap away.
- **It learns how you say it.** Phones write three spoken letters in many ways. Say the name three times and the spelling your phone uses is kept, never the sound.
- **One long listen, no gaps.** The wait used to be many short ones, and the name was missed in between.
- **No name needed inside a talk.** For 20 seconds after an answer, whatever you say next is taken as part of it.
- **Fixed:** the first request after waking, or typed on the Caddy page, was sometimes refused with "I can't do that from here yet".

**New in v0.15.0: quick again, and a new look**

- **The pause is gone.** Working out hazard risk took about 50 to 85 ms for each GPS fix on a server running the phone's own script engine, longer on a phone, and up to five times a second in the demo walk. Taps had to wait behind it. The same number now comes from an exact formula in under 1 ms, and "What club?" from about 250 ms to under 2 ms.
- **Pages open at once.** A page opened before is kept as you left it, and one that is not on show does no work. A shot being logged is no longer lost when you look at another tab.
- **Maps are lighter.** The ground is drawn once and only the golfer moves over it. The shot plan draws 250 balls as two shapes, not 250.
- **The microphone cannot stay shut.** An answer that takes over 20 seconds is given up, and a microphone that has heard nothing for 90 seconds is started afresh.
- **Aurora**, a sixth look: near black with a bright mint. Me, Look, or say "use the aurora theme".
- **Speed check** in Me, under Display and battery: lists any pause you could feel, with the page and the last tap. It stays on the phone unless you share it.

**New in v0.14.1: installs from a download again**

Google Play Protect blocks a downloaded app that can ask for notification access, which the call notes of v0.14.0 needed. The public APK now leaves that code out. A build with call notes can still be made from Actions (android-apk, tick *Include call notes*) and installed with `adb install -r`.

**New in v0.14.0: say NHR, and it is heard, answered and written down**

- **The caddy is called NHR** unless you choose another name. A sentence that starts with it is always for the caddy, however long, in the many ways a phone spells three letters ("and HR", "N.H.R."). A remark with nothing to answer is kept as a note.
- **A written log** of everything said to the caddy and every answer, by day, searchable, each line deletable. Words only, never sound. "Show my log", "what did I say today?"
- **Group rounds by voice**: start, join by spelling the code, invite, lock, leave. When someone asks to join, the caddy says who, and your yes or no decides.
- **Earlier holes and putts by voice**: "change hole 3 to six", "two putts".
- **Calls and messages are noted while you play** (off by default, not in the public download since v0.14.1), and told only when you ask: "NHR, any calls or messages?" Who and when, never what a message says.
- **Harder to attack**: see [docs/SECURITY.md](docs/SECURITY.md) for what is protected, how it is tested, and what is not.

**New in v0.13.1: one question, one answer**

Found on the phone, with the microphone on:

- **One question could be answered twice, over itself.** The microphone could be opened twice at once. Now there is one listener, one answer, and a newer question replaces an older one.
- **The caddy heard itself.** The microphone now rests whenever the caddy talks, also after a tapped button or a storm warning.
- **Scraps such as "in" and "now" were answered.** They are now left alone, and golf words that phones often mishear are put right ("heat the ball").
- **"What is the temperature?"** gets the temperature, not the whole forecast. Questions close together share one request, and a failed one is tried once more.
- **"Change your voice"** changes it.
- A look-up that is not about the question is not read out. Percentages on a screen add up, and the word beside a risk agrees with its number.

**New in v0.12.1: tested from the start, and lighter**

- **Every control on 22 screens and states was pressed by a script** in a browser build, along with full flows: setup, a round killed and reopened, a two-phone group, faults of the microphone and of GPS.
- **A GPS fix no longer redraws the whole app.** Only the hole screen listens, and only when a number on it changes. Components redrawn each second during a round: 788 to 0 on Me, 289 to 0 on Improve, 617 to 0 on the hole while standing still.
- **No position, no dead buttons.** Away from the course, or with location refused or off, "What club?" and "Log shot" explain why and offer the fix or the demo walk.
- **Demo controls answer at once**, the slider keeps hold of the finger, and messages show on top of an open sheet.
- **Microphone**: a late "end" from the last session cannot stop the next one, any installed region of English is used, repeated faults are explained, and words the caddy told you to say are not taken for its echo.
- The APK holds arm64 code only, so it needs a 64-bit phone such as the Galaxy M62.

### 7b. Voice ID: who said that?

Optional. Each golfer agrees for their own voice, then reads five short sentences: **normal, fast, slow, loud, and one in their own words**. After that, "I got a five" goes to whoever said it, still after a read-back. A name said aloud always beats the voice match, and a match under 60% is not used.

| Step | Method |
|---|---|
| Sound | 16 kHz PCM kept by the on-device recogniser (Android 13+), read once and **deleted at once** |
| Features | 25 ms frames, pre-emphasis, 26 mel filters, 12 MFCCs with deltas, mean-normalised per clip; speech frames only |
| Pitch | centre-clipped autocorrelation with an octave check |
| Model | 8-component diagonal Gaussian mixture per golfer, trained with added noise copies (multi-condition) |
| Decision | each golfer's share against a broad background model, tempered by clip length; a clip that fits its best match far worse than that golfer's own enrolment is "unknown" |
| Kept | numbers only (under 12 KB per golfer) in the encrypted store; up to 4 golfers; delete any time |

Checked against a reference: the MFCCs match `python_speech_features` within 0.05 on every coefficient. On **synthetic voices** (a source-filter model with four test speakers, four styles, clean and noisy), 26 of 32 clips were named correctly, 3 wrongly and 3 as unsure. These are lab figures, not real golfers; the **Test it** screen measures real voices on the phone. Voice is biometric data, which Malaysia's amended Personal Data Protection Act treats as sensitive personal data needing explicit consent, so voice ID is off until each golfer agrees, and it is never used for advice or to judge mood or health.

### 8. Group rounds that lose nothing

<p align="center"><img src="docs/media/anim-relay.svg" width="720" alt="Animated: relay restart and recovery"></p>

```mermaid
sequenceDiagram
  autonumber
  participant O as Organiser phone
  participant R as Relay (memory only)
  participant P as Player phone
  O->>R: create
  R-->>O: code + invite link + organiser token
  P->>R: join(code, name, random device id)
  R-->>O: pending(player)
  O->>R: approve
  R-->>P: approved
  P->>P: save score locally first
  P->>R: events [own scores only]
  R-->>O: events
  Note over R: free host restarts, memory is empty
  O->>R: resume(token, snapshot of players and 200 newest events)
  P->>R: join again (same device id)
  P->>R: resend all own events
  Note over O,P: repeats dropped by event id, 0 lost
```

Hardening, all tested: six-character codes without confusable letters, organiser approval for every join, four-player cap, 12-hour expiry, join rate limit, flood detection, message size limit, origin allow-list, and **a player can only send their own scores** (the organiser may keep the card for everyone). The organiser's **Competition lock** switches every phone to Competition.

### 9. The classroom demo

The demo walk maps a real walk onto the real hole. With $L$ the hole length and $S$ the space available (12 m for a classroom), each real metre becomes $L/S$ metres on the hole. Movement comes from the **step counter** (works indoors), **GPS** on a field, or **buttons**. The **compass** steers: the way the phone faces at the start points at the green, so turning in the room turns you on the hole, and an arrow on the map shows where you face. Turn buttons cover a phone without a compass. Wherever you are, the demo puts you on the course. Everything after that, including distances, margin, hazards, advice and the rules gate, is the normal engine.

**Demo data** loads a seeded sample golfer, so every feature has something to show: 260 logged shots, tee patterns on holes 1 and 5, a drifting 7-iron, tee-club history, practice, recall and simulated playing partners who card a score after yours. It is stored apart from the golfer's own data and switched off with one tap. **Practise a scene** in the safety centre simulates a storm (flash, then thunder 8 seconds later), heat, a late tee time and low battery, each labelled as simulated. The **Classroom demo guide** walks through 19 scenes, each set up with one tap.

---

## Evidence

| Claim | Method | Result | Where |
|---|---|---|---|
| Logic is correct | 763 automated tests, tagged with requirement IDs | all pass | `npm test`, `vitest.app.config.ts` |
| A conversation never saves a score without a yes | turn-by-turn dialog tests, including several golfers and voice matches | all pass | `app/test/dialog.test.ts` |
| Voice features are computed correctly | MFCCs against `python_speech_features` | within 0.05 | `app/test/voiceprint.test.ts` |
| Voice ID tells golfers apart | synthetic voices, 4 speakers, 4 styles, clean and noisy | 26 of 32 right, 3 wrong, 3 unsure | `app/test/voiceprint.test.ts` |
| No voice recording is kept | every enrolment and identification clip deleted after measuring | 0 left | `app/test/voiceId.test.ts` |
| Compass walk turns with the golfer | turning right moves you off the line, turning round walks you back | all pass | `app/test/fieldWalk.test.ts` |
| Tests catch real mistakes | 146 planted bugs (mutation testing), 85 of them in app code | 146 caught; before tests were written for them, 10 of the last 19 were | `npm run quality:mutate`, `docs/evidence/planted-bugs.md` |
| No invented numbers | 500 fuzzed model replies through the number guard | 0 got through | `tools/fuzz` |
| No message leaks past the rules | every message type × mode × device flag | 0 leaks | `engine/test/rules.audit.test.ts` |
| No lost scores in a group | 4 simulated phones, a dropped phone and a relay restart, against the real relay | 0 lost | `app/test/lobby.e2e.test.ts` |
| No lost scores on the phone | 20 simulated kill-and-restart cycles | 0 lost | `app/test/core.test.ts` |
| Hazard maths matches hand working | independent cases computed by hand | match | `tools/evidence/hazard-cases.test.ts` |
| Demo walk is sound | every hole of the course gives a reading from tee to green | 18 of 18 | `app/test/fieldWalk.test.ts` |
| Relay is hardened | live probe of limits, origin, floods and guessable ids | all checks pass | `npm run quality:probe` |
| **Distance accuracy on a course** | 15 or more tape-measured points | **not yet measured** | planned before the code freeze |

Simulated results are labelled as simulated everywhere. No result from real golfers is claimed.

---

## Security and privacy

| Threat | Control |
|---|---|
| Stolen phone | SQLCipher database, key in the Android Keystore, readable only while unlocked, never backed up |
| Cloud backup copies data | `allowBackup: false` |
| Forwarded invite link | organiser approves every join, codes expire after 12 hours |
| Player forges another's score | relay accepts a player's own scores only |
| Relay restart or tampering | memory only, no logs of names or scores, clients keep the truth and resend |
| Broken or tampered course pack | zod validation rejects a bad pack whole. Packs can be signed with Ed25519 (`tools/pack`), and checking the signature in the app is on the roadmap |
| Wording proxy abuse | allow-listed facts only, Competition refused by schema, budget and cache, number guard on the server and again on the phone |
| Leftover exports | delete-all removes the export file, the lobby token and the device id |
| Voice recordings | read once for voice ID and deleted at once; only numeric models are kept, in the encrypted store, never exported |
| Someone else's voice | voice ID needs each golfer's own agreement, matches under 60% are ignored, and every score is read back |

Permissions: fine location while in use (also used for the compass in the demo walk), microphone only while a conversation is open or hands-free is switched on with the app on screen, activity recognition for the demo step counter. Background location and contacts are blocked in the manifest.

---

## Run it

Requires Node 22.

```bash
npm ci                                        # engine, contracts, relay, tools
npm run typecheck
npm test                                      # 280 engine, relay, contract and tool tests
npx vitest run --config vitest.app.config.ts  # 92 app tests, including the live relay e2e
npm run quality:mutate                        # mutation score
npm run site:build                            # rebuild the simulation pages from engine/src
npm run relay:sim                             # four simulated phones against a local relay

cd app && npm ci
npx expo start --web                          # browser preview with the demo walk
```

**APK.** Push a `v*` tag. The `android-apk` workflow runs `expo prebuild` and a Gradle release build, then uploads `app-release.apk`.

**Simulation pages.** Enable GitHub Pages with the source set to **GitHub Actions**. The `pages` workflow publishes `docs/site` on every change to the engine or the pages.

### Repository map

| Path | What it holds |
|---|---|
| `app/` | Expo SDK 57 app: screens, state, core logic, adapters, demo walk, voice, lobby client |
| `engine/` | Pure TypeScript: rules matrix, GPS error budget, hazards, twin, learner, load, number guard, simulator |
| `contracts/` | zod schemas and fixtures for relay, proxy, course pack and export, with `VERSION` |
| `server/relay/` | WebSocket lobby relay |
| `server/ai-proxy/` | Optional wording proxy, off by default |
| `packs/` | Bukit Jalil course pack |
| `tools/` | Trace collector, OSM and pack tools, Ed25519 signer, fuzz, mutation test, relay probe, evidence scripts, site build |
| `docs/` | Decisions, threat model, hosting limits, traceability, brand, media and the simulation site |

### Engineering standards

- TypeScript strict, no `any`. Every exported function carries a one-line purpose.
- Every test title starts with a requirement ID, for example `@C6 competition leaks no advice`. `npm run trace` builds the traceability table in `docs/TRACE.md`.
- One branch and one pull request per change, merged only on green CI. Conventional commits.
- Expo SDK 57 is pinned for the whole project. Secrets live only in environment variables.

---

## Limits and open questions

- **Field accuracy is unproven.** The software can be correct and still show a poor distance if the phone or the map is wrong. A tape-measured walk is the next step.
- **Rules readings are our own.** Rule 4.3a and Local Rule G-5 readings need a referee or the Malaysian Golf Association.
- **One phone model.** Tested on a Galaxy M62 with Android 13. iPhone is a design target only.
- **Simulated learning results.** The twin, learner and drift figures come from simulated golfers with stated assumptions.
- **Course data.** The map and the scorecard differ on holes 1, 14 and 17. Hazards were traced from imagery.
- **Malay wording** has not yet had a native speaker's review.
- **Voice ID is tested on synthetic voices only.** Telling apart two similar voices, and spotting a stranger, are the weak points; the read-back is the safety net. Real accuracy needs consented recordings from golfers.
- **Hands-free listening** uses more battery, and some Android phones play a short tone each time listening restarts.

---

## Credits

Built by **Nahid Hasan Rayan** at UTM Kuala Lumpur (MJIIT) for SCSE2123 Software Requirements Engineering, with BSCT Technologies as the stakeholder. Course map © OpenStreetMap contributors (ODbL), with hazards traced by BSCT. Not certified for competition use.
